import React, { useRef, useState } from 'react';
import {
  Upload,
  ScanSearch,
  RefreshCw,
  AlertCircle,
  Camera,
  Sparkles,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import type { DetectionRecord, UserProfile } from '../types';
import type { NavPageId } from '../components/Sidebar';
import { api } from '../services/api';
import { DetectionResultPanel } from '../components/DetectionResultPanel';
import sampleMixedWasteUrl from '../assets/images/sample_mixed_waste_1797858308013.jpg';

interface WasteDetectionPageProps {
  user: UserProfile;
  onDetectionSaved: () => void;
  onNavigate: (page: NavPageId) => void;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

async function optimizeImageForDetection(file: File, maxDim = 1280): Promise<File> {
  if (file.size <= 350 * 1024 && file.type === 'image/jpeg') {
    return file;
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = objectUrl;
    });
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
    const targetH = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, targetW, targetH);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.86)
    );
    if (!blob) return file;
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'waste_capture';
    return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const WasteDetectionPage: React.FC<WasteDetectionPageProps> = ({
  user,
  onDetectionSaved,
  onNavigate,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.35);
  const [dragActive, setDragActive] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [progressStage, setProgressStage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DetectionRecord | null>(null);
  const [disclaimer, setDisclaimer] = useState<string>('');

  const handleFileSelection = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setResult(null);

    if (!ACCEPTED_TYPES.includes(file.type.toLowerCase())) {
      setError('Unsupported file format. Please upload a JPG, JPEG, PNG, or WEBP image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File size exceeds the 10 MB limit. Please select a smaller image.');
      return;
    }

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleLoadSampleMixedWaste = async () => {
    setError(null);
    setResult(null);
    try {
      const response = await fetch(sampleMixedWasteUrl);
      if (!response.ok) {
        throw new Error('Sample image could not be loaded.');
      }
      const blob = await response.blob();
      const sampleFile = new File([blob], 'sample_mixed_waste.jpg', { type: 'image/jpeg' });
      handleFileSelection(sampleFile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load sample mixed-waste photo.');
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError('Please upload or select a waste image first.');
      return;
    }

    setError(null);
    setAnalyzing(true);
    setProgressStage('Optimizing image & preparing inference payload...');

    const stageTimer1 = window.setTimeout(() => {
      setProgressStage('Running object-level detection & bounding-box localization...');
    }, 900);
    const stageTimer2 = window.setTimeout(() => {
      setProgressStage('Applying confidence thresholds, Non-Maximum Suppression & saving to SQLite...');
    }, 2200);

    try {
      const optimizedFile = await optimizeImageForDetection(selectedFile);
      const res = await api.detectUpload(optimizedFile, confidenceThreshold);
      setResult(res.detection);
      setDisclaimer(res.disclaimer);
      onDetectionSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Waste detection failed. Please try again.');
    } finally {
      window.clearTimeout(stageTimer1);
      window.clearTimeout(stageTimer2);
      setAnalyzing(false);
      setProgressStage('');
    }
  };

  const handleReset = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Page header & quick mode switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0F2419] dark:text-white">
            Waste Detection &amp; Mixed Segregation
          </h2>
          <p className="text-sm text-[#4C6658] dark:text-[#9AB3A4] mt-1">
            Upload single or mixed-waste photos to detect every object independently with bounding
            boxes, confidence scores, and disposal instructions.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#E9F2EC] dark:bg-[#14291F] shrink-0 self-start">
          <button
            type="button"
            className="px-3.5 py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#1E3B2D] text-[#0F2419] dark:text-white shadow-sm whitespace-nowrap"
          >
            Option A: Upload Image
          </button>
          <button
            type="button"
            onClick={() => onNavigate('camera')}
            className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#466253] dark:text-[#96B3A2] hover:text-[#0F2419] dark:hover:text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Option B: Live Camera</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-200 text-sm flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Upload & Controls Workspace */}
      <section className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6 space-y-5">
        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => handleFileSelection(e.target.files?.[0])}
        />

        {!previewUrl ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              handleFileSelection(e.dataTransfer.files?.[0]);
            }}
            className={`rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
              dragActive
                ? 'border-[#16A34A] bg-[#F0FBF4] dark:bg-[#132B20]'
                : 'border-[#C8DDD0] dark:border-[#244132] bg-[#F8FBF9] dark:bg-[#0D1B14]'
            }`}
          >
            <div className="w-12 h-12 rounded-xl bg-[#E6F4EB] dark:bg-[#173324] text-[#15803D] dark:text-[#4ADE80] flex items-center justify-center mx-auto mb-4">
              <Upload className="w-6 h-6" />
            </div>
            <h3 className="font-display text-lg font-semibold text-[#0F2419] dark:text-white">
              Drag &amp; drop a waste image or browse your device
            </h3>
            <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-1.5">
              Supports JPG, JPEG, PNG, and WEBP up to 10 MB · Detects multiple mixed waste items in
              a single frame
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                Select Image File
              </button>
              <button
                type="button"
                onClick={handleLoadSampleMixedWaste}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#C6D9CE] dark:border-[#274636] bg-white dark:bg-[#14291F] hover:bg-[#EEF6F1] dark:hover:bg-[#1B3528] text-[#0F2419] dark:text-[#ECF4EF] text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" />
                <span>Load Sample Mixed Waste Image</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Image preview */}
            <div className="lg:col-span-7">
              <div className="rounded-xl overflow-hidden border border-[#DCE7E0] dark:border-[#1E352A] bg-[#EEF4F0] dark:bg-[#0D1B14]">
                <img
                  src={previewUrl}
                  alt="Selected waste image preview"
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[380px] object-contain mx-auto block"
                />
              </div>
              <div className="flex items-center justify-between gap-3 mt-2.5 text-xs text-[#4C6658] dark:text-[#96B3A2]">
                <span className="truncate font-mono-tabular">
                  {selectedFile?.name} ({selectedFile ? (selectedFile.size / 1024).toFixed(1) : 0}{' '}
                  KB)
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={analyzing}
                  className="inline-flex items-center gap-1 font-medium text-[#15803D] dark:text-[#4ADE80] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Replace Image</span>
                </button>
              </div>
            </div>

            {/* Detection configuration & Analyze trigger */}
            <div className="lg:col-span-5 space-y-5">
              <div>
                <h3 className="font-display text-base font-semibold text-[#0F2419] dark:text-white">
                  Detection Parameters
                </h3>
                <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-1">
                  Detections below the threshold are filtered; low-certainty objects (&lt; 48%) are
                  labeled conservatively as Other / Unknown waste.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label
                    htmlFor="conf-slider"
                    className="font-medium text-[#1C3829] dark:text-[#D5E6DC]"
                  >
                    Confidence Threshold
                  </label>
                  <span className="font-mono-tabular font-semibold text-[#15803D] dark:text-[#4ADE80]">
                    {Math.round(confidenceThreshold * 100)}%
                  </span>
                </div>
                <input
                  id="conf-slider"
                  type="range"
                  min={0.2}
                  max={0.85}
                  step={0.05}
                  value={confidenceThreshold}
                  onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                  className="w-full accent-[#15803D]"
                />
                <div className="flex justify-between text-[11px] text-[#5E7A6A] dark:text-[#84A190] font-mono-tabular mt-1">
                  <span>20% (Sensitive)</span>
                  <span>50% (Balanced)</span>
                  <span>85% (Strict)</span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={handleAnalyze}
                  className="w-full py-3 px-4 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white font-medium text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Analyzing Waste Image...</span>
                    </>
                  ) : (
                    <>
                      <ScanSearch className="w-4 h-4" />
                      <span>Analyze Waste Objects</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={analyzing}
                  onClick={handleReset}
                  className="w-full py-2.5 px-4 rounded-lg border border-[#C6D9CE] dark:border-[#274636] text-sm font-medium text-[#1C3829] dark:text-[#D5E6DC] hover:bg-[#F0F7F2] dark:hover:bg-[#173024] transition-colors cursor-pointer"
                >
                  Clear Selection
                </button>
              </div>

              {analyzing && (
                <div className="rounded-xl bg-[#EEF7F1] dark:bg-[#13291E] border border-[#CBE0D3] dark:border-[#234132] p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#15803D] dark:text-[#4ADE80]">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Processing Pipeline Active</span>
                  </div>
                  <p className="text-xs text-[#395445] dark:text-[#B4CCB9]">{progressStage}</p>
                </div>
              )}

              {result && !analyzing && (
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3.5 text-xs text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Analysis saved automatically to your Detection History (Record #{result.id}).
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Full Detection Results Section */}
      {result && (
        <section className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6">
          <DetectionResultPanel
            detection={result}
            user={user}
            previewOverrideSrc={previewUrl || undefined}
            disclaimer={disclaimer}
          />
        </section>
      )}
    </div>
  );
};
