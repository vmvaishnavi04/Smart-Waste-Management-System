export type WasteCategoryName =
  | 'Plastic'
  | 'Paper'
  | 'Cardboard'
  | 'Glass'
  | 'Metal'
  | 'Organic waste'
  | 'E-waste'
  | 'Textile waste'
  | 'Other / Unknown waste';

export type ClassificationGroup = 'Recyclable' | 'Biodegradable' | 'Non-recyclable';

export interface UserProfile {
  id: number;
  full_name: string;
  email: string;
  username: string;
  theme_preference: 'light' | 'dark';
  notifications_enabled: boolean;
  created_at: string;
  total_detections?: number;
  total_objects_detected?: number;
  most_common_category?: string | null;
}

export interface WasteCategoryInfo {
  id: number;
  category_name: WasteCategoryName;
  classification_group: ClassificationGroup;
  description: string;
  common_examples: string[];
  decomposition_range: string;
  decomposition_factors: string;
  environmental_impact: string;
  recycling_possibility: string;
  preparation_method: string;
  recycling_instructions: string[];
  reuse_suggestions: string[];
  environmental_benefit: string;
  disposal_method: string;
  reference_source: string;
  color_hex: string;
}

export interface BoundingBox {
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  width: number; // percentage 0..100
  height: number; // percentage 0..100
}

export interface DetectedObjectItem {
  id?: number;
  detection_id?: number;
  object_name: string;
  category: WasteCategoryName;
  classification_group: ClassificationGroup;
  confidence: number; // 0..1
  bbox: BoundingBox;
  decomposition_estimate: string;
  decomposition_factors: string;
  environmental_impact: string;
  recycling_possibility: string;
  preparation_method: string;
  recycling_method: string;
  recycling_instructions: string[];
  reuse_suggestions: string[];
  environmental_benefit: string;
  reference_source: string;
}

export interface CategoryDistributionItem {
  category: WasteCategoryName;
  count: number;
  percentage: number;
  classification_group: ClassificationGroup;
  color_hex: string;
}

export interface DetectionRecord {
  id: number;
  user_id: number;
  image_path: string;
  source_type: 'upload' | 'camera';
  detection_date: string;
  total_objects: number;
  inference_engine: string;
  created_at: string;
  detected_objects: DetectedObjectItem[];
  category_distribution: CategoryDistributionItem[];
  summary_note?: string;
}

export interface AnalyticsSummary {
  range: 'today' | '7d' | '30d' | 'all';
  total_images_analyzed: number;
  total_objects_detected: number;
  total_recyclable: number;
  total_biodegradable: number;
  total_non_recyclable: number;
  most_common_waste: string | null;
  most_common_count: number;
  recyclable_rate: number;
  category_distribution: CategoryDistributionItem[];
  group_distribution: Array<{
    name: ClassificationGroup;
    value: number;
    percentage: number;
    color: string;
  }>;
  activity_over_time: Array<{
    date: string;
    images: number;
    objects: number;
    recyclable: number;
    biodegradable: number;
    non_recyclable: number;
  }>;
  recent_detections: DetectionRecord[];
}

export interface MLPipelineInfo {
  active_engine: string;
  yolo_weights_present: boolean;
  yolo_weights_path: string;
  python_bridge_configured: boolean;
  confidence_threshold_default: number;
  nms_iou_threshold: number;
  categories: WasteCategoryName[];
  training_pipeline_steps: Array<{
    stage: string;
    title: string;
    description: string;
    script_path: string;
  }>;
}
