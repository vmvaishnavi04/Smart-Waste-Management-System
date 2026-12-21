import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Package,
  FileText,
  Box,
  Wine,
  Wrench,
  Sprout,
  Cpu,
  Shirt,
  HelpCircle,
  Clock,
  Info,
  AlertCircle,
} from 'lucide-react';
import type { ClassificationGroup, WasteCategoryInfo, WasteCategoryName } from '../types';
import { api } from '../services/api';

const CATEGORY_ICONS: Record<WasteCategoryName, React.ComponentType<{ className?: string }>> = {
  Plastic: Package,
  Paper: FileText,
  Cardboard: Box,
  Glass: Wine,
  Metal: Wrench,
  'Organic waste': Sprout,
  'E-waste': Cpu,
  'Textile waste': Shirt,
  'Other / Unknown waste': HelpCircle,
};

export const WasteCategoriesPage: React.FC = () => {
  const [categories, setCategories] = useState<WasteCategoryInfo[]>([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<'All' | ClassificationGroup>('All');

  useEffect(() => {
    let active = true;
    api
      .getWasteCategories()
      .then((res) => {
        if (active) {
          setCategories(res.categories);
          setDisclaimer(res.disclaimer);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load waste categories.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((c) => {
      if (groupFilter !== 'All' && c.classification_group !== groupFilter) return false;
      if (!q) return true;
      return (
        c.category_name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.common_examples.some((ex) => ex.toLowerCase().includes(q))
      );
    });
  }, [categories, search, groupFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0F2419] dark:text-white">
            Waste Categories &amp; Decomposition Reference
          </h2>
          <p className="text-sm text-[#4C6658] dark:text-[#9AB3A4] mt-1">
            Explore all 9 supported waste classes, material examples, approximate decomposition
            estimates, environmental impact, and disposal guidelines.
          </p>
        </div>

        {/* Search & Stream Filter */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#5E7A6A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search material or example..."
              className="pl-9 pr-3.5 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-sm text-[#0F2419] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A] w-56"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#E9F2EC] dark:bg-[#14291F]">
            {(['All', 'Recyclable', 'Biodegradable', 'Non-recyclable'] as const).map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setGroupFilter(grp)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  groupFilter === grp
                    ? 'bg-white dark:bg-[#1E3B2D] text-[#0F2419] dark:text-white shadow-sm'
                    : 'text-[#466253] dark:text-[#96B3A2] hover:text-[#0F2419] dark:hover:text-white'
                }`}
              >
                {grp}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-200 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Scientific disclaimer callout */}
      {disclaimer && (
        <div className="rounded-xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-4 flex items-start gap-3 text-xs text-[#425D4E] dark:text-[#9DB6A7] leading-relaxed">
          <Info className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0 mt-0.5" />
          <p>
            <strong className="text-[#0F2419] dark:text-white">Estimate Methodology: </strong>
            {disclaimer}
          </p>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 rounded-2xl bg-[#E7F0EA] dark:bg-[#14261D] animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-10 text-center">
          <p className="text-sm font-medium text-[#0F2419] dark:text-white">
            No waste categories match your search filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.category_name] || Package;
            return (
              <article
                key={cat.id}
                className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Top icon & title */}
                  <div className="flex items-start gap-3.5">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-white"
                      style={{ backgroundColor: cat.color_hex }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-semibold text-[#0F2419] dark:text-white leading-snug">
                        {cat.category_name}
                      </h3>
                      <p className="text-xs text-[#547060] dark:text-[#8CA697] mt-0.5">
                        {cat.classification_group} Stream
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#395445] dark:text-[#B4CCB9] leading-relaxed">
                    {cat.description}
                  </p>

                  {/* Common examples */}
                  <div>
                    <p className="text-xs font-semibold text-[#0F2419] dark:text-white mb-1">
                      Common Examples
                    </p>
                    <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] leading-relaxed">
                      {cat.common_examples.join(' · ')}
                    </p>
                  </div>

                  {/* Decomposition Estimate */}
                  <div className="pt-3 border-t border-[#E8F0EB] dark:border-[#1C3227] space-y-2 text-xs">
                    <div>
                      <p className="font-semibold text-[#0F2419] dark:text-white flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                        <span>Decomposition Estimate</span>
                      </p>
                      <p className="text-[#15803D] dark:text-[#4ADE80] font-medium mt-0.5">
                        {cat.decomposition_range}
                      </p>
                      <p className="text-[#5E7A6A] dark:text-[#84A190] mt-1 leading-relaxed">
                        Affected by: {cat.decomposition_factors}
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-[#0F2419] dark:text-white">
                        Environmental Impact
                      </p>
                      <p className="text-[#4C6658] dark:text-[#96B3A2] mt-0.5 leading-relaxed">
                        {cat.environmental_impact}
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-[#0F2419] dark:text-white">
                        Recycling &amp; Disposal
                      </p>
                      <p className="text-[#4C6658] dark:text-[#96B3A2] mt-0.5 leading-relaxed">
                        {cat.recycling_possibility}
                      </p>
                      <p className="text-[#0F2419] dark:text-[#E0EFE6] font-medium mt-1">
                        Method: {cat.disposal_method}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-[#5E7A6A] dark:text-[#84A190] pt-4 mt-4 border-t border-[#ECF3EE] dark:border-[#1B3025]">
                  Reference: {cat.reference_source}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
