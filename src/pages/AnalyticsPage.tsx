import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { AlertCircle, ScanSearch } from 'lucide-react';
import type { AnalyticsSummary } from '../types';
import type { NavPageId } from '../components/Sidebar';
import { api } from '../services/api';

interface AnalyticsPageProps {
  refreshTrigger: number;
  onNavigate: (page: NavPageId) => void;
}

type TimeRange = 'today' | '7d' | '30d' | 'all';

const RANGE_OPTIONS: Array<{ id: TimeRange; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: 'all', label: 'All time' },
];

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({ refreshTrigger, onNavigate }) => {
  const [range, setRange] = useState<TimeRange>('all');
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getAnalyticsSummary(range)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to fetch analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [range, refreshTrigger]);

  const nonZeroCategories = (data?.category_distribution || []).filter((c) => c.count > 0);
  const nonZeroGroups = (data?.group_distribution || []).filter((g) => g.value > 0);

  return (
    <div className="space-y-6">
      {/* Header + Time Range Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0F2419] dark:text-white">
            Category-Wise Analytics &amp; Reports
          </h2>
          <p className="text-sm text-[#4C6658] dark:text-[#9AB3A4] mt-1">
            All charts and percentages are calculated live from your saved SQLite detection records.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#E9F2EC] dark:bg-[#14291F] self-start"
          role="group"
          aria-label="Filter analytics by time range"
        >
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                range === opt.id
                  ? 'bg-white dark:bg-[#1E3B2D] text-[#0F2419] dark:text-white shadow-sm'
                  : 'text-[#466253] dark:text-[#96B3A2] hover:text-[#0F2419] dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-200 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Images Analyzed', value: data?.total_images_analyzed ?? 0 },
          { label: 'Total Detected Objects', value: data?.total_objects_detected ?? 0 },
          {
            label: 'Divertible Rate',
            value: `${data?.recyclable_rate ?? 0}%`,
          },
          {
            label: 'Top Category',
            value: data?.most_common_waste || 'None',
            isText: true,
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-4"
          >
            <p className="text-xs text-[#4C6658] dark:text-[#96B3A2]">{item.label}</p>
            {loading ? (
              <div className="h-7 w-20 mt-2 rounded bg-[#E7F0EA] dark:bg-[#1A3025] animate-pulse" />
            ) : (
              <p
                className={`mt-1.5 font-display font-bold text-[#0F2419] dark:text-white ${
                  item.isText ? 'text-lg truncate' : 'text-2xl font-mono-tabular'
                }`}
              >
                {item.value}
              </p>
            )}
          </div>
        ))}
      </section>

      {/* Empty state if no records in selected range */}
      {!loading && data && data.total_objects_detected === 0 ? (
        <section className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-12 text-center">
          <ScanSearch className="w-10 h-10 text-[#15803D] dark:text-[#4ADE80] mx-auto mb-3 opacity-80" />
          <h3 className="font-display text-lg font-semibold text-[#0F2419] dark:text-white">
            No detection records found for this period
          </h3>
          <p className="text-sm text-[#4C6658] dark:text-[#96B3A2] mt-1.5 max-w-md mx-auto">
            Analyze a waste image or switch the filter to All time to inspect your category-wise
            pie, bar, line, and doughnut charts.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('detection')}
            className="mt-5 px-4 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Go to Waste Detection
          </button>
        </section>
      ) : (
        <>
          {/* Charts Grid: A (Pie), B (Bar), C (Line), D (Doughnut) */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* A. Pie Chart: Percentage distribution of all detected waste categories */}
            <div className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6">
              <h3 className="font-display text-base font-semibold text-[#0F2419] dark:text-white">
                Category Percentage Distribution (Pie Chart)
              </h3>
              <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-0.5 mb-4">
                Share of every detected waste category in the selected period
              </p>
              <div className="h-72 w-full">
                {loading ? (
                  <div className="h-full rounded-xl bg-[#EFF5F1] dark:bg-[#152920] animate-pulse" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={nonZeroCategories}
                        dataKey="count"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        outerRadius={95}
                        label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                        labelLine={false}
                      >
                        {nonZeroCategories.map((entry) => (
                          <Cell key={entry.category} fill={entry.color_hex} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val, name) => [`${val ?? 0} objects`, String(name ?? '')]}
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #234132',
                          backgroundColor: '#0F2419',
                          color: '#FFFFFF',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* B. Bar Chart: Total objects detected in each category */}
            <div className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6">
              <h3 className="font-display text-base font-semibold text-[#0F2419] dark:text-white">
                Total Objects by Category (Bar Chart)
              </h3>
              <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-0.5 mb-4">
                Absolute count of individually segregated objects across all 9 categories
              </p>
              <div className="h-72 w-full">
                {loading ? (
                  <div className="h-full rounded-xl bg-[#EFF5F1] dark:bg-[#152920] animate-pulse" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data?.category_distribution || []}
                      margin={{ top: 8, right: 12, left: -14, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,130,115,0.18)" />
                      <XAxis
                        dataKey="category"
                        tick={{ fontSize: 10, fill: 'currentColor' }}
                        interval={0}
                        angle={-25}
                        textAnchor="end"
                        height={60}
                      />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'currentColor' }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #234132',
                          backgroundColor: '#0F2419',
                          color: '#FFFFFF',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" name="Objects" radius={[5, 5, 0, 0]}>
                        {(data?.category_distribution || []).map((entry) => (
                          <Cell key={entry.category} fill={entry.color_hex} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* C. Line Chart: Waste detection activity over time */}
            <div className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6">
              <h3 className="font-display text-base font-semibold text-[#0F2419] dark:text-white">
                Waste Detection Activity Over Time (Line Chart)
              </h3>
              <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-0.5 mb-4">
                Daily trend of analyzed images and total objects segregated
              </p>
              <div className="h-72 w-full">
                {loading ? (
                  <div className="h-full rounded-xl bg-[#EFF5F1] dark:bg-[#152920] animate-pulse" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={data?.activity_over_time || []}
                      margin={{ top: 8, right: 16, left: -14, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,130,115,0.18)" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'currentColor' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'currentColor' }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #234132',
                          backgroundColor: '#0F2419',
                          color: '#FFFFFF',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Line
                        type="monotone"
                        dataKey="objects"
                        name="Objects Detected"
                        stroke="#15803D"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="images"
                        name="Images Analyzed"
                        stroke="#0284C7"
                        strokeWidth={2}
                        dot={{ r: 3.5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* D. Doughnut Chart: Recyclable vs Biodegradable vs Non-recyclable */}
            <div className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6">
              <h3 className="font-display text-base font-semibold text-[#0F2419] dark:text-white">
                Recyclable vs. Biodegradable vs. Non-Recyclable (Doughnut Chart)
              </h3>
              <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-0.5 mb-4">
                Recovery stream classification across all detected items
              </p>
              <div className="h-72 w-full">
                {loading ? (
                  <div className="h-full rounded-xl bg-[#EFF5F1] dark:bg-[#152920] animate-pulse" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={nonZeroGroups}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={95}
                        paddingAngle={3}
                      >
                        {nonZeroGroups.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val, name) => [`${val ?? 0} objects`, String(name ?? '')]}
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #234132',
                          backgroundColor: '#0F2419',
                          color: '#FFFFFF',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </section>

          {/* E. Category Statistics Table */}
          <section className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6">
            <div className="mb-4">
              <h3 className="font-display text-lg font-semibold text-[#0F2419] dark:text-white">
                Category-Wise Percentage Statistics
              </h3>
              <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-0.5">
                Formula: Category Percentage = (Objects in Category ÷ Total Detected Objects) × 100
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE7E0] dark:border-[#1E352A] text-left text-xs font-semibold text-[#4C6658] dark:text-[#96B3A2]">
                    <th className="py-2.5 pr-4">Waste Category</th>
                    <th className="py-2.5 px-4">Recovery Stream</th>
                    <th className="py-2.5 px-4 text-right">Objects Detected</th>
                    <th className="py-2.5 px-4 text-right">Category Share</th>
                    <th className="py-2.5 pl-4 w-48">Distribution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAF1EC] dark:divide-[#1A2F24]">
                  {(data?.category_distribution || []).map((row) => (
                    <tr
                      key={row.category}
                      className="hover:bg-[#F7FBF8] dark:hover:bg-[#14281E] transition-colors"
                    >
                      <td className="py-3 pr-4 font-medium text-[#0F2419] dark:text-white">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: row.color_hex }}
                          />
                          {row.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#4C6658] dark:text-[#96B3A2]">
                        {row.classification_group}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-[#0F2419] dark:text-white">
                        {row.count}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-[#15803D] dark:text-[#4ADE80]">
                        {row.percentage.toFixed(1)}%
                      </td>
                      <td className="py-3 pl-4">
                        <div className="w-full h-2 rounded-full bg-[#E6EFE9] dark:bg-[#1A3025] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${row.percentage}%`,
                              backgroundColor: row.color_hex,
                            }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
