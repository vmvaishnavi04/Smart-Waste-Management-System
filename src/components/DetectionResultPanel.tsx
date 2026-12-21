import React, { useState } from 'react';
import {
  FileDown,
  FileSpreadsheet,
  Eye,
  EyeOff,
  Info,
  CheckCircle2,
  AlertTriangle,
  Recycle,
  Clock,
} from 'lucide-react';
import type { DetectionRecord, UserProfile } from '../types';
import { BoundingBoxOverlay, CATEGORY_COLOR_MAP } from './BoundingBoxOverlay';
import { exportDetectionToCSV, exportDetectionToPDF } from '../utils/exportReports';

interface DetectionResultPanelProps {
  detection: DetectionRecord;
  user: UserProfile;
  previewOverrideSrc?: string;
  disclaimer?: string;
}

export const DetectionResultPanel: React.FC<DetectionResultPanelProps> = ({
  detection,
  user,
  previewOverrideSrc,
  disclaimer,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [exportingPdf, setExportingPdf] = useState(false);

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      await exportDetectionToPDF(detection, user);
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header summary & report actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DCE7E0] dark:border-[#1E352A]">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#0F2419] dark:text-white">
            Segregation &amp; Object Detection Results
          </h3>
          <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-mono-tabular">Record #{detection.id}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{new Date(detection.detection_date).toLocaleString()}</span>
            <span aria-hidden="true">·</span>
            <span>{detection.inference_engine}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#C6D9CE] dark:border-[#274636] text-xs font-medium text-[#1C3829] dark:text-[#D5E6DC] hover:bg-[#F0F7F2] dark:hover:bg-[#173024] transition-colors whitespace-nowrap cursor-pointer"
          >
            {showLabels ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showLabels ? 'Hide Labels' : 'Show Labels'}</span>
          </button>
          <button
            type="button"
            onClick={() => exportDetectionToCSV(detection, user)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#C6D9CE] dark:border-[#274636] text-xs font-medium text-[#1C3829] dark:text-[#D5E6DC] hover:bg-[#F0F7F2] dark:hover:bg-[#173024] transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            disabled={exportingPdf}
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>{exportingPdf ? 'Generating PDF...' : 'Download PDF Report'}</span>
          </button>
        </div>
      </div>

      {/* Annotated Image + Mixed Waste Category Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-2">
          <BoundingBoxOverlay
            imageSrc={previewOverrideSrc || detection.image_path}
            alt={`Analyzed waste image #${detection.id}`}
            objects={detection.detected_objects}
            selectedIndex={selectedIdx}
            onSelectObject={setSelectedIdx}
            showLabels={showLabels}
          />
          {detection.summary_note && (
            <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] leading-relaxed">
              {detection.summary_note}
            </p>
          )}
        </div>

        {/* Category-wise counts & segregation breakdown */}
        <div className="lg:col-span-5 rounded-xl border border-[#DCE7E0] dark:border-[#1E352A] bg-[#F8FBF9] dark:bg-[#0D1B14] p-5 space-y-4">
          <div className="flex items-baseline justify-between">
            <h4 className="font-display text-base font-semibold text-[#0F2419] dark:text-white">
              Mixed Waste Breakdown
            </h4>
            <span className="font-mono-tabular text-sm font-semibold text-[#15803D] dark:text-[#4ADE80]">
              {detection.total_objects} {detection.total_objects === 1 ? 'Object' : 'Objects'}
            </span>
          </div>

          {detection.category_distribution.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <AlertTriangle className="w-7 h-7 text-amber-600 dark:text-amber-400 mx-auto" />
              <p className="text-sm font-medium text-[#0F2419] dark:text-white">
                No recognizable waste objects detected
              </p>
              <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] leading-relaxed">
                Ensure waste items are clearly visible, well-lit, and unobstructed, or lower the
                confidence threshold slightly and analyze again.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {detection.category_distribution.map((dist) => (
                <div key={dist.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#0F2419] dark:text-[#ECF4EF] flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: dist.color_hex }}
                      />
                      <span>{dist.category}</span>
                      <span className="text-[#5E7A6A] dark:text-[#84A190] font-normal">
                        · {dist.classification_group}
                      </span>
                    </span>
                    <span className="font-mono-tabular text-[#1C3829] dark:text-[#D5E6DC]">
                      {dist.count} ({dist.percentage}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#E3EDE7] dark:bg-[#1A3025] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(4, dist.percentage)}%`,
                        backgroundColor: dist.color_hex,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-[#DCE7E0] dark:border-[#1E352A] text-xs text-[#4C6658] dark:text-[#96B3A2] flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#15803D] dark:text-[#4ADE80]" />
            <span>
              Hover or click any bounding box on the image or result card below to highlight that
              individual waste object.
            </span>
          </div>
        </div>
      </div>

      {/* Individual Detected Object Cards */}
      {detection.detected_objects.length > 0 && (
        <div className="space-y-4">
          <h4 className="font-display text-lg font-semibold text-[#0F2419] dark:text-white">
            Detected Waste Objects ({detection.detected_objects.length})
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {detection.detected_objects.map((obj, idx) => {
              const color = CATEGORY_COLOR_MAP[obj.category] || '#15803D';
              const isSelected = selectedIdx === idx;
              const confPct = Math.round(obj.confidence * 100);

              return (
                <article
                  key={`${obj.object_name}-${idx}`}
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onMouseLeave={() => setSelectedIdx(null)}
                  onClick={() => setSelectedIdx(isSelected ? null : idx)}
                  className={`rounded-xl border p-5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#15803D] dark:border-[#22C55E] bg-[#F2FBF5] dark:bg-[#13291F]'
                      : 'border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] hover:border-[#A8C8B4] dark:hover:border-[#2B4F3D]'
                  }`}
                >
                  {/* Object title + unboxed metadata */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#547060] dark:text-[#8CA697] flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <span className="font-mono-tabular">Object #{idx + 1}</span>
                        <span aria-hidden="true">·</span>
                        <span style={{ color }} className="font-semibold">
                          {obj.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{obj.classification_group}</span>
                      </p>
                      <h5 className="font-display text-base font-semibold text-[#0F2419] dark:text-white mt-1">
                        {obj.object_name}
                      </h5>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono-tabular text-sm font-semibold text-[#0F2419] dark:text-white">
                        {confPct}%
                      </p>
                      <p className="text-[11px] text-[#5E7A6A] dark:text-[#84A190]">Confidence</p>
                    </div>
                  </div>

                  {/* Model confidence progress bar */}
                  <div className="mt-3">
                    <div className="w-full h-1.5 rounded-full bg-[#E6EFE9] dark:bg-[#1A3025] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${confPct}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>

                  {/* Decomposition & Disposal Details */}
                  <div className="mt-4 pt-4 border-t border-[#E7EFEA] dark:border-[#1D3328] space-y-3 text-xs">
                    <div>
                      <p className="font-semibold text-[#1C3829] dark:text-[#D5E6DC] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                        <span>Estimated Decomposition Time</span>
                      </p>
                      <p className="text-[#395445] dark:text-[#B4CCB9] mt-0.5 leading-relaxed">
                        {obj.decomposition_estimate}
                      </p>
                      <p className="text-[#5E7A6A] dark:text-[#84A190] mt-1 leading-relaxed">
                        Factors: {obj.decomposition_factors}
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-[#1C3829] dark:text-[#D5E6DC]">
                        Environmental Impact
                      </p>
                      <p className="text-[#395445] dark:text-[#B4CCB9] mt-0.5 leading-relaxed">
                        {obj.environmental_impact}
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-[#1C3829] dark:text-[#D5E6DC] flex items-center gap-1.5">
                        <Recycle className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                        <span>Recommended Disposal &amp; Preparation</span>
                      </p>
                      <p className="text-[#0F2419] dark:text-white font-medium mt-0.5">
                        {obj.recycling_method}
                      </p>
                      <p className="text-[#395445] dark:text-[#B4CCB9] mt-1 leading-relaxed">
                        Preparation: {obj.preparation_method}
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-[#1C3829] dark:text-[#D5E6DC]">
                        Recycling &amp; Reuse Steps
                      </p>
                      <ul className="mt-1 space-y-1 text-[#395445] dark:text-[#B4CCB9]">
                        {obj.recycling_instructions.slice(0, 3).map((step, sIdx) => (
                          <li key={sIdx} className="flex items-start gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80] shrink-0 mt-0.5" />
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <p className="text-[11px] text-[#5E7A6A] dark:text-[#84A190] pt-2 border-t border-[#EDF3EF] dark:border-[#1B3025]">
                      Source: {obj.reference_source}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Scientific estimate disclaimer */}
      <div className="rounded-xl border border-[#DCE7E0] dark:border-[#1E352A] bg-[#F5F9F6] dark:bg-[#0D1B14] p-4 text-xs text-[#4C6658] dark:text-[#96B3A2] leading-relaxed">
        <strong className="text-[#1C3829] dark:text-[#D5E6DC]">Scientific Note: </strong>
        {disclaimer ||
          'Decomposition times shown above are approximate environmental estimates (US EPA, NOAA Marine Debris Program, UNEP) and vary widely with temperature, moisture, oxygen, material composition, and disposal conditions. Decomposition time is distinct from recycling turnaround time.'}
      </div>
    </div>
  );
};
