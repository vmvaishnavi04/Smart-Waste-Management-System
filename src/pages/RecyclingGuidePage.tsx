import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Recycle,
  Leaf,
  AlertCircle,
  Lightbulb,
  BookOpen,
} from 'lucide-react';
import type { WasteCategoryInfo } from '../types';
import { api } from '../services/api';

export const RecyclingGuidePage: React.FC = () => {
  const [guides, setGuides] = useState<WasteCategoryInfo[]>([]);
  const [tips, setTips] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [heroError, setHeroError] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .getRecyclingGuide()
      .then((res) => {
        if (active) {
          setGuides(res.guides);
          setTips(res.waste_reduction_tips);
          if (res.guides.length > 0) {
            setSelectedId(res.guides[0].id);
          }
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load recycling guide.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeGuide = guides.find((g) => g.id === selectedId) || guides[0] || null;

  return (
    <div className="space-y-6">
      {/* Editorial Hero Banner */}
      <section className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <p className="text-xs font-medium text-[#15803D] dark:text-[#4ADE80]">
            Material Recovery &amp; Disposal Standards
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2419] dark:text-white mt-1.5">
            Recycling &amp; Disposal Action Guide
          </h2>
          <p className="text-sm text-[#4C6658] dark:text-[#9AB3A4] mt-2.5 leading-relaxed max-w-xl">
            Proper preparation before placing items in collection bins prevents batch contamination,
            protects municipal sorting facilities, and maximizes material recovery.
          </p>
        </div>
        <div className="lg:col-span-5 min-h-[180px] bg-[#E8F2EC] dark:bg-[#14271E]">
          {!heroError ? (
            <img
              src="/src/assets/images/recycling_guide_hero_1797858308761.jpg"
              alt="Modern clean environmental recycling facility sorting bays"
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-6 text-[#15803D] dark:text-[#4ADE80]">
              <Recycle className="w-12 h-12 opacity-60" />
            </div>
          )}
        </div>
      </section>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-200 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Interactive Category Selector + Detailed Guidance */}
      {loading ? (
        <div className="h-96 rounded-2xl bg-[#E7F0EA] dark:bg-[#14261D] animate-pulse" />
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Category selection rail */}
          <div className="lg:col-span-4 rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-3 space-y-1">
            {guides.map((g) => {
              const isSelected = activeGuide?.id === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedId(g.id)}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left text-sm transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#15803D] text-white font-medium'
                      : 'text-[#1C3829] dark:text-[#D5E6DC] hover:bg-[#F0F7F2] dark:hover:bg-[#162D22]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: isSelected ? '#FFFFFF' : g.color_hex }}
                    />
                    <span className="truncate">{g.category_name}</span>
                  </span>
                  <span
                    className={`text-xs shrink-0 ${
                      isSelected ? 'text-[#C6F6D5]' : 'text-[#5E7A6A] dark:text-[#84A190]'
                    }`}
                  >
                    {g.classification_group}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Material Instructions */}
          {activeGuide && (
            <div className="lg:col-span-8 rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6 sm:p-7 space-y-6">
              <div className="pb-4 border-b border-[#E5EFE8] dark:border-[#1D3328]">
                <p className="text-xs font-medium text-[#547060] dark:text-[#8CA697]">
                  {activeGuide.classification_group} Recovery Protocol
                </p>
                <h3 className="font-display text-2xl font-bold text-[#0F2419] dark:text-white mt-1">
                  {activeGuide.category_name}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div>
                  <h4 className="font-display text-sm font-semibold text-[#0F2419] dark:text-white mb-1.5">
                    Recommended Disposal Method
                  </h4>
                  <p className="text-[#15803D] dark:text-[#4ADE80] font-medium leading-relaxed">
                    {activeGuide.disposal_method}
                  </p>
                </div>
                <div>
                  <h4 className="font-display text-sm font-semibold text-[#0F2419] dark:text-white mb-1.5">
                    Recycling Eligibility
                  </h4>
                  <p className="text-[#395445] dark:text-[#B4CCB9] leading-relaxed">
                    {activeGuide.recycling_possibility}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E5EFE8] dark:border-[#1D3328]">
                <h4 className="font-display text-sm font-semibold text-[#0F2419] dark:text-white mb-1.5">
                  Preparation Instructions Before Recycling
                </h4>
                <p className="text-sm text-[#395445] dark:text-[#B4CCB9] leading-relaxed">
                  {activeGuide.preparation_method}
                </p>
              </div>

              <div className="pt-4 border-t border-[#E5EFE8] dark:border-[#1D3328]">
                <h4 className="font-display text-sm font-semibold text-[#0F2419] dark:text-white mb-3">
                  Step-by-Step Sorting &amp; Recycling Checklist
                </h4>
                <ul className="space-y-2.5 text-sm text-[#2A4637] dark:text-[#C5DDD0]">
                  {activeGuide.recycling_instructions.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0 mt-0.5" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#E5EFE8] dark:border-[#1D3328]">
                <div>
                  <h4 className="font-display text-sm font-semibold text-[#0F2419] dark:text-white flex items-center gap-1.5 mb-2">
                    <Lightbulb className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" />
                    <span>Reuse Suggestions</span>
                  </h4>
                  <ul className="space-y-1.5 text-xs text-[#395445] dark:text-[#B4CCB9] leading-relaxed">
                    {activeGuide.reuse_suggestions.map((tip, idx) => (
                      <li key={idx}>• {tip}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="font-display text-sm font-semibold text-[#0F2419] dark:text-white flex items-center gap-1.5 mb-2">
                    <Leaf className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" />
                    <span>Environmental Benefit</span>
                  </h4>
                  <p className="text-xs text-[#395445] dark:text-[#B4CCB9] leading-relaxed">
                    {activeGuide.environmental_benefit}
                  </p>
                  <p className="text-[11px] text-[#5E7A6A] dark:text-[#84A190] mt-2">
                    Source: {activeGuide.reference_source}
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Practical Waste Reduction Section */}
      {tips.length > 0 && (
        <section className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6">
          <div className="flex items-center gap-2 mb-4">
            <BookOpen className="w-5 h-5 text-[#15803D] dark:text-[#4ADE80]" />
            <h3 className="font-display text-lg font-semibold text-[#0F2419] dark:text-white">
              Waste Reduction &amp; Zero-Contamination Habits
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tips.map((tip, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-[#F5F9F6] dark:bg-[#0D1B14] border border-[#E2ECE5] dark:border-[#1C3328] text-xs text-[#2E4A3B] dark:text-[#BFD8CA] leading-relaxed"
              >
                <p className="font-mono-tabular font-semibold text-[#15803D] dark:text-[#4ADE80] mb-1">
                  0{idx + 1}.
                </p>
                <p>{tip}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
