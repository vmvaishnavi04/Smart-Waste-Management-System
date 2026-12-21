import React from 'react';
import type { DetectedObjectItem, WasteCategoryName } from '../types';
import { AuthImage } from './AuthImage';

export const CATEGORY_COLOR_MAP: Record<WasteCategoryName, string> = {
  Plastic: '#2563EB',
  Paper: '#0D9488',
  Cardboard: '#B45309',
  Glass: '#0284C7',
  Metal: '#475569',
  'Organic waste': '#16A34A',
  'E-waste': '#DC2626',
  'Textile waste': '#7C3AED',
  'Other / Unknown waste': '#64748B',
};

interface BoundingBoxOverlayProps {
  imageSrc: string;
  alt: string;
  objects: DetectedObjectItem[];
  selectedIndex: number | null;
  onSelectObject?: (index: number | null) => void;
  showLabels?: boolean;
}

export const BoundingBoxOverlay: React.FC<BoundingBoxOverlayProps> = ({
  imageSrc,
  alt,
  objects,
  selectedIndex,
  onSelectObject,
  showLabels = true,
}) => {
  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-[#DCE7E0] dark:border-[#1F372B] bg-[#EEF4F0] dark:bg-[#0D1B14]">
      <div className="relative w-full">
        <AuthImage
          src={imageSrc}
          alt={alt}
          className="w-full h-auto max-h-[540px] object-contain block mx-auto"
        />

        {/* Overlay bounding boxes matching image container coordinates */}
        <div className="absolute inset-0 pointer-events-none">
          {objects.map((obj, idx) => {
            const color = CATEGORY_COLOR_MAP[obj.category] || '#15803D';
            const isSelected = selectedIndex === idx;
            const isDimmed = selectedIndex !== null && selectedIndex !== idx;

            return (
              <button
                key={`${obj.object_name}-${idx}`}
                type="button"
                onClick={() => onSelectObject?.(isSelected ? null : idx)}
                onMouseEnter={() => onSelectObject?.(idx)}
                onMouseLeave={() => onSelectObject?.(null)}
                style={{
                  left: `${obj.bbox.x}%`,
                  top: `${obj.bbox.y}%`,
                  width: `${obj.bbox.width}%`,
                  height: `${obj.bbox.height}%`,
                  borderColor: color,
                  backgroundColor: isSelected ? `${color}28` : `${color}10`,
                  opacity: isDimmed ? 0.35 : 1,
                }}
                className="absolute pointer-events-auto border-2 rounded-sm transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                aria-label={`${obj.object_name} classified as ${obj.category} with ${Math.round(
                  obj.confidence * 100
                )}% confidence`}
              >
                {showLabels && (
                  <span
                    style={{ backgroundColor: color }}
                    className="absolute left-0 -top-6 px-1.5 py-0.5 text-[11px] font-medium text-white rounded-sm whitespace-nowrap shadow-sm font-mono-tabular"
                  >
                    #{idx + 1} {obj.category} {(obj.confidence * 100).toFixed(0)}%
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
