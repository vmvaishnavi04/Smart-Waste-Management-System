import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import type { BoundingBox, DetectedObjectItem, WasteCategoryName } from '../src/types.ts';
import { CATEGORY_MAP, WASTE_CATEGORY_NAMES, normalizeWasteCategory } from './wasteData.ts';

export const DEFAULT_CONFIDENCE_THRESHOLD = 0.35;
export const UNCERTAIN_CATEGORY_THRESHOLD = 0.48;
export const NMS_IOU_THRESHOLD = 0.5;

interface RawDetection {
  object_name: string;
  category: string;
  confidence: number;
  box_2d: [number, number, number, number]; // [ymin, xmin, ymax, xmax] in 0..1000
}

export interface DetectionPipelineResult {
  objects: DetectedObjectItem[];
  inference_engine: string;
  summary_note: string;
}

const DETECTION_JSON_SCHEMA = {
  type: 'object',
  properties: {
    objects: {
      type: 'array',
      description:
        'List of every distinct waste or discarded item independently detected in the image. Return an empty array if no waste or recyclable/disposable objects are visible.',
      items: {
        type: 'object',
        properties: {
          object_name: {
            type: 'string',
            description:
              'Specific name of the individual object, e.g., "Clear PET Plastic Water Bottle", "Corrugated Cardboard Box", "Crumpled White Office Paper", "Banana Peel", "Aluminum Soda Can", "Glass Jar", "USB Charging Cable".',
          },
          category: {
            type: 'string',
            enum: WASTE_CATEGORY_NAMES,
            description:
              'Strict waste category matching the actual physical material of the object. Use "Other / Unknown waste" if uncertain.',
          },
          confidence: {
            type: 'number',
            description:
              'Calibrated detection confidence score between 0.0 and 1.0 reflecting visual certainty.',
          },
          box_2d: {
            type: 'array',
            items: { type: 'number' },
            description:
              'Tight 2D bounding box around this single object as [ymin, xmin, ymax, xmax] normalized on a 0 to 1000 integer scale.',
          },
        },
        required: ['object_name', 'category', 'confidence', 'box_2d'],
      },
    },
    summary_note: {
      type: 'string',
      description:
        'Brief factual observation of the detected items or why no recognizable waste items were found.',
    },
  },
  required: ['objects', 'summary_note'],
};

function computeIoU(a: BoundingBox, b: BoundingBox): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);

  const interW = Math.max(0, x2 - x1);
  const interH = Math.max(0, y2 - y1);
  const interArea = interW * interH;
  if (interArea <= 0) return 0;

  const areaA = a.width * a.height;
  const areaB = b.width * b.height;
  const unionArea = areaA + areaB - interArea;
  return unionArea > 0 ? interArea / unionArea : 0;
}

function applyNMS<T extends { bbox: BoundingBox; confidence: number; category: WasteCategoryName }>(
  items: T[],
  iouThreshold: number
): T[] {
  const sorted = [...items].sort((a, b) => b.confidence - a.confidence);
  const kept: T[] = [];

  for (const candidate of sorted) {
    let suppressed = false;
    for (const existing of kept) {
      const iou = computeIoU(candidate.bbox, existing.bbox);
      // Suppress duplicate overlapping detections of the same region
      if (iou > iouThreshold && (candidate.category === existing.category || iou > 0.78)) {
        suppressed = true;
        break;
      }
    }
    if (!suppressed) {
      kept.push(candidate);
    }
  }
  return kept;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function enrichDetectedObject(
  raw: RawDetection,
  confidenceThreshold: number
): DetectedObjectItem | null {
  const confidence = clamp(Number(raw.confidence) || 0, 0, 1);
  if (confidence < confidenceThreshold) {
    return null;
  }

  if (!Array.isArray(raw.box_2d) || raw.box_2d.length !== 4) {
    return null;
  }

  const [rawYmin, rawXmin, rawYmax, rawXmax] = raw.box_2d.map((n) => Number(n));
  if ([rawYmin, rawXmin, rawYmax, rawXmax].some((n) => Number.isNaN(n))) {
    return null;
  }

  // Handle either 0..1000 or 0..1 coordinates defensively
  const isNormalizedUnit =
    Math.max(rawYmin, rawXmin, rawYmax, rawXmax) <= 1.0 &&
    Math.min(rawYmin, rawXmin, rawYmax, rawXmax) >= 0;
  const scale = isNormalizedUnit ? 100 : 0.1;

  const ymin = clamp(Math.min(rawYmin, rawYmax) * scale, 0, 99);
  const ymax = clamp(Math.max(rawYmin, rawYmax) * scale, ymin + 1, 100);
  const xmin = clamp(Math.min(rawXmin, rawXmax) * scale, 0, 99);
  const xmax = clamp(Math.max(rawXmin, rawXmax) * scale, xmin + 1, 100);

  const width = Math.max(2, xmax - xmin);
  const height = Math.max(2, ymax - ymin);

  let category = normalizeWasteCategory(raw.category);
  // If model confidence is low/uncertain, classify conservatively as Unknown instead of guessing wrong
  if (confidence < UNCERTAIN_CATEGORY_THRESHOLD) {
    category = 'Other / Unknown waste';
  }

  const catInfo = CATEGORY_MAP[category];
  const objectName =
    typeof raw.object_name === 'string' && raw.object_name.trim().length > 0
      ? raw.object_name.trim().slice(0, 120)
      : `${category} item`;

  return {
    object_name: objectName,
    category,
    classification_group: catInfo.classification_group,
    confidence: Math.round(confidence * 1000) / 1000,
    bbox: {
      x: Math.round(xmin * 100) / 100,
      y: Math.round(ymin * 100) / 100,
      width: Math.round(width * 100) / 100,
      height: Math.round(height * 100) / 100,
    },
    decomposition_estimate: catInfo.decomposition_range,
    decomposition_factors: catInfo.decomposition_factors,
    environmental_impact: catInfo.environmental_impact,
    recycling_possibility: catInfo.recycling_possibility,
    preparation_method: catInfo.preparation_method,
    recycling_method: catInfo.disposal_method,
    recycling_instructions: catInfo.recycling_instructions,
    reuse_suggestions: catInfo.reuse_suggestions,
    environmental_benefit: catInfo.environmental_benefit,
    reference_source: catInfo.reference_source,
  };
}

function getValidPythonBridgeUrl(): URL | null {
  const raw = (process.env.PYTHON_ML_URL || '').trim();
  if (!raw || !/^https?:\/\//i.test(raw)) {
    return null;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function getConfiguredGeminiKey(): string | null {
  const raw = (process.env.GEMINI_API_KEY || '').trim();
  if (!raw || raw === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return raw;
}

export function getMLPipelineStatus() {
  const weightsPath = path.resolve(process.cwd(), 'backend/ml_model/weights/best.pt');
  const yoloWeightsPresent = fs.existsSync(weightsPath);
  const pythonBridgeUrl = getValidPythonBridgeUrl();
  const hasGeminiKey = Boolean(getConfiguredGeminiKey());

  let activeEngine = 'Server Vision Object Detector (Unconfigured)';
  if (pythonBridgeUrl && yoloWeightsPresent) {
    activeEngine = 'Custom Trained YOLOv8 (Python Flask Bridge)';
  } else if (hasGeminiKey) {
    activeEngine = 'Multimodal Vision Object Detector (Server-Side)';
  }

  return {
    active_engine: activeEngine,
    yolo_weights_present: yoloWeightsPresent,
    yolo_weights_path: 'backend/ml_model/weights/best.pt',
    python_bridge_configured: Boolean(pythonBridgeUrl),
    confidence_threshold_default: DEFAULT_CONFIDENCE_THRESHOLD,
    nms_iou_threshold: NMS_IOU_THRESHOLD,
    categories: WASTE_CATEGORY_NAMES,
    training_pipeline_steps: [
      {
        stage: '01',
        title: 'Dataset Preparation & Split',
        description:
          'Organize annotated waste datasets (e.g., TACO, TrashNet, or custom 9-class waste photos) into 70% train, 20% validation, and 10% test splits in YOLO bounding-box format.',
        script_path: 'backend/ml_model/dataset.yaml',
      },
      {
        stage: '02',
        title: 'YOLOv8 Model Training',
        description:
          'Fine-tune Ultralytics YOLOv8 (yolov8s.pt) with mosaic augmentation, cosine learning rate scheduling, and early stopping to produce verified weights at weights/best.pt.',
        script_path: 'backend/ml_model/train.py',
      },
      {
        stage: '03',
        title: 'Quantitative Evaluation',
        description:
          'Evaluate trained weights on the held-out test split to compute real mAP@50, mAP@50-95, per-class precision, recall, and confusion matrices.',
        script_path: 'backend/ml_model/evaluate.py',
      },
      {
        stage: '04',
        title: 'Inference, Thresholding & NMS',
        description:
          'Run object-level prediction with confidence thresholding, IoU Non-Maximum Suppression (NMS), OpenCV bounding-box rendering, and Unknown fallback for low-confidence detections.',
        script_path: 'backend/ml_model/predict.py',
      },
    ],
  };
}

export async function detectWasteObjects(
  imageBuffer: Buffer,
  mimeType: string,
  confidenceThreshold = DEFAULT_CONFIDENCE_THRESHOLD
): Promise<DetectionPipelineResult> {
  const safeThreshold = clamp(confidenceThreshold, 0.15, 0.95);

  // Optional: If user configured a valid local Python Flask YOLOv8 server URL, try it first
  const pythonBridgeUrl = getValidPythonBridgeUrl();
  if (pythonBridgeUrl) {
    try {
      const form = new FormData();
      const blob = new Blob([new Uint8Array(imageBuffer)], { type: mimeType });
      form.append('image', blob, 'capture.jpg');
      form.append('conf', String(safeThreshold));

      const bridgeRes = await fetch(new URL('/predict', pythonBridgeUrl).toString(), {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(3000),
      });
      if (bridgeRes.ok) {
        const bridgeJson = (await bridgeRes.json()) as {
          objects?: RawDetection[];
          summary_note?: string;
        };
        if (Array.isArray(bridgeJson.objects)) {
          const enriched = bridgeJson.objects
            .map((obj) => enrichDetectedObject(obj, safeThreshold))
            .filter((item): item is DetectedObjectItem => item !== null);
          const filtered = applyNMS(enriched, NMS_IOU_THRESHOLD);
          return {
            objects: filtered,
            inference_engine: 'Custom Trained YOLOv8 (Python Flask)',
            summary_note:
              bridgeJson.summary_note ||
              (filtered.length > 0
                ? `Detected ${filtered.length} object(s) using trained YOLOv8 weights.`
                : 'No recognizable waste objects detected above the confidence threshold.'),
          };
        }
      }
    } catch {
      // Fall through to built-in server-side multimodal detector if local Python bridge is unreachable
    }
  }

  const apiKey = getConfiguredGeminiKey();
  if (!apiKey) {
    throw new Error(
      'Vision detection API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets, or start the trained local Python YOLOv8 service.'
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const base64Data = imageBuffer.toString('base64');

  const systemInstruction = `You are a high-precision computer vision object detector specialized in Mixed Waste Segregation and Recycling Analysis.
Your task is to locate and classify EVERY individual visible waste, packaging, recyclable, organic, electronic, or textile object in the image independently.

STRICT RULES:
1. Perform object-level detection: if an image contains 5 items (e.g., 2 plastic bottles, 1 cardboard box, 1 banana peel, 1 metal can), output 5 separate entries with tight, accurate 2D bounding boxes [ymin, xmin, ymax, xmax] on a 0..1000 scale.
2. NEVER assume an image contains only one category. Mixed waste MUST be separated into individual object bounding boxes.
3. Classify strictly by actual visual material into one of these exact 9 categories:
   - "Plastic" (PET/HDPE bottles, plastic cups, bags, food containers, caps, wrappers)
   - "Paper" (office sheets, crumpled paper, newspapers, magazines, paper bags)
   - "Cardboard" (corrugated boxes, shipping cartons, paperboard boxes, egg cartons)
   - "Glass" (glass bottles, jars, drinkware)
   - "Metal" (aluminum beverage cans, tin/steel food cans, foil, metal caps)
   - "Organic waste" (fruits, banana peels, apple cores, vegetables, food scraps, leaves, coffee grounds)
   - "E-waste" (phones, batteries, cables, chargers, circuit boards, keyboards, bulbs, small electronics)
   - "Textile waste" (clothing, shirts, shoes, towels, fabric scraps)
   - "Other / Unknown waste" (multi-layer pouches, ceramics, styrofoam, or genuinely uncertain items)
4. NEVER misclassify fruits/organic matter as plastic, and NEVER misclassify plastic bottles as cardboard.
5. If an object's material is genuinely ambiguous or occluded, give it a lower confidence (< 0.45) and assign "Other / Unknown waste".
6. If the image contains NO waste or recyclable/disposable objects (e.g., an empty table, blank wall, landscape scenery, or portrait with no waste items), return an empty "objects": [] array and explain clearly in summary_note. Never hallucinate objects that are not visibly present.
7. Bounding boxes must tightly enclose each distinct object in [ymin, xmin, ymax, xmax] order (values between 0 and 1000).`;

  let interaction;
  const maxAttempts = 2;
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: systemInstruction,
        input: [
          {
            type: 'image',
            mime_type: mimeType as 'image/jpeg' | 'image/png' | 'image/webp',
            data: base64Data,
          },
          {
            type: 'text',
            text: 'Detect all individual waste and recyclable/organic objects in this image. Return tight [ymin, xmin, ymax, xmax] bounding boxes (0 to 1000 scale), specific object names, exact waste categories, and calibrated confidence scores.',
          },
        ],
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: DETECTION_JSON_SCHEMA,
        },
        store: false,
      });
      break;
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      if (attempt < maxAttempts && (!status || status >= 500 || status === 429)) {
        await new Promise((r) => setTimeout(r, 800 * attempt));
        continue;
      }
      throw err;
    }
  }
  if (!interaction) {
    throw lastError instanceof Error
      ? lastError
      : new Error('Unable to reach the vision detection service.');
  }

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('The detection model returned an empty response. Please try again.');
  }

  let parsed: { objects?: RawDetection[]; summary_note?: string };
  try {
    parsed = JSON.parse(rawText) as { objects?: RawDetection[]; summary_note?: string };
  } catch {
    throw new Error('Failed to parse structured detection predictions from the vision engine.');
  }

  const rawObjects = Array.isArray(parsed.objects) ? parsed.objects : [];
  const enriched = rawObjects
    .map((obj) => enrichDetectedObject(obj, safeThreshold))
    .filter((item): item is DetectedObjectItem => item !== null);

  const nmsFiltered = applyNMS(enriched, NMS_IOU_THRESHOLD);

  return {
    objects: nmsFiltered,
    inference_engine: 'Multimodal Vision Object Detector (NMS + Threshold Verified)',
    summary_note:
      typeof parsed.summary_note === 'string' && parsed.summary_note.trim()
        ? parsed.summary_note.trim()
        : nmsFiltered.length > 0
          ? `Successfully segregated ${nmsFiltered.length} individual waste object(s).`
          : 'No recognizable waste objects were detected in this image.',
  };
}
