import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ScanSearch,
  Camera,
  ArrowRight,
  AlertCircle,
  Sparkles,
  Leaf,
  Clock,
} from 'lucide-react';
import type { AnalyticsSummary, UserProfile } from '../types';
import type { NavPageId } from '../components/Sidebar';
import { api } from '../services/api';
import { AuthImage } from '../components/AuthImage';

interface DashboardPageProps {
  user: UserProfile;
  onNavigate: (page: NavPageId) => void;
  refreshTrigger: number;
}

const AWARENESS_TIPS = [
  'Empty and lightly rinse plastic and glass containers so food residue does not contaminate clean paper and cardboard bales.',
  'Never place lithium-ion batteries or small electronics in household bins—deliver them to certified e-waste drop-off centers.',
  'Flattening corrugated cardboard boxes cuts bin volume by more than half and improves collection efficiency.',
  'Diverting fruit peels and vegetable scraps into aerobic composting prevents methane generation in sealed landfills.',
];

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  onNavigate,
  refreshTrigger,
}) => {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getAnalyticsSummary('all')
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshTrigger]);

  const activeCategoryData = (summary?.category_distribution || []).filter((c) => c.count > 0);
  const tipIndex = new Date().getDate() % AWARENESS_TIPS.length;

  return (
    <div className="space-y-6">
      {/* Welcome hero band with editorial visual */}
      <section className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#15803D] dark:text-[#4ADE80]">
              Welcome back, {user.full_name}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2419] dark:text-white mt-1.5 leading-tight">
              Waste Intelligence &amp; Segregation Overview
            </h2>
            <p className="text-sm text-[#4C6658] dark:text-[#9AB3A4] mt-2.5 max-w-xl leading-relaxed">
              Upload mixed-waste photos or capture live camera frames to detect individual items,
              estimate decomposition ranges, and track recycling performance from your SQLite
              detection database.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-6">
            <button
              type="button"
              onClick={() => onNavigate('detection')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ScanSearch className="w-4 h-4" />
              <span>Analyze Waste Image</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('camera')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#C6D9CE] dark:border-[#274636] bg-white dark:bg-[#14291F] hover:bg-[#F0F7F2] dark:hover:bg-[#1B3528] text-[#0F2419] dark:text-[#ECF4EF] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>Open Live Camera</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[180px] bg-[#E8F2EC] dark:bg-[#13261D]">
          {!bannerError ? (
            <img
              src="/src/assets/images/dashboard_eco_banner_1797858306375.jpg"
              alt="Sorted circular economy raw materials including glass cullet, kraft paper fiber, brushed aluminum, and leaves"
              referrerPolicy="no-referrer"
              onError={() => setBannerError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-6 text-[#15803D] dark:text-[#4ADE80]">
              <Leaf className="w-12 h-12 opacity-60" />
            </div>
          )}
        </div>
      </section>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-200 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Primary KPI Grid (6 required dashboard metrics) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {[
          {
            label: 'Total Images Analyzed',
            value: summary?.total_images_analyzed ?? 0,
            sub: 'Saved to SQLite history',
          },
          {
            label: 'Total Waste Objects Detected',
            value: summary?.total_objects_detected ?? 0,
            sub: 'Individual segregated items',
          },
          {
            label: 'Total Recyclable Waste',
            value: summary?.total_recyclable ?? 0,
            sub: 'Plastic, Paper, Cardboard, Glass, Metal, Textile',
          },
          {
            label: 'Total Biodegradable Waste',
            value: summary?.total_biodegradable ?? 0,
            sub: 'Compostable organic food & plant matter',
          },
          {
            label: 'Total Non-Recyclable Waste',
            value: summary?.total_non_recyclable ?? 0,
            sub: 'E-waste & Other / Unknown items',
          },
          {
            label: 'Most Commonly Detected Waste',
            value: summary?.most_common_waste || 'No detections yet',
            sub:
              summary && summary.most_common_count > 0
                ? `${summary.most_common_count} detected item(s) · ${summary.recyclable_rate}% divertible`
                : 'Run your first analysis to calculate',
            isText: true,
          },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-5"
          >
            <p className="text-xs font-medium text-[#4C6658] dark:text-[#96B3A2]">{metric.label}</p>
            {loading ? (
              <div className="h-8 w-24 mt-2 rounded bg-[#E7F0EA] dark:bg-[#1A3025] animate-pulse" />
            ) : (
              <p
                className={`mt-2 font-display font-bold text-[#0F2419] dark:text-white ${
                  metric.isText ? 'text-xl truncate' : 'text-3xl font-mono-tabular'
                }`}
              >
                {metric.value}
              </p>
            )}
            <p className="text-xs text-[#5E7A6A] dark:text-[#84A190] mt-1.5">{metric.sub}</p>
          </div>
        ))}
      </section>

      {/* Charts Row: Waste Category Distribution + Recycling Statistics */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#0F2419] dark:text-white">
                Waste Category Distribution
              </h3>
              <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-0.5">
                Live counts from your persisted detection database
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D] dark:text-[#4ADE80] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Full Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="h-64 rounded-xl bg-[#EFF5F1] dark:bg-[#152920] animate-pulse" />
          ) : activeCategoryData.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center border border-dashed border-[#CBE0D3] dark:border-[#244032] rounded-xl p-6">
              <ScanSearch className="w-8 h-8 text-[#15803D] dark:text-[#4ADE80] mb-2 opacity-75" />
              <p className="text-sm font-medium text-[#0F2419] dark:text-white">
                No waste detection data recorded yet
              </p>
              <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-1 max-w-sm">
                Analyze an uploaded image or live camera capture to populate your real-time category
                charts.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('detection')}
                className="mt-4 px-3.5 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-medium transition-colors cursor-pointer"
              >
                Start First Detection
              </button>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activeCategoryData} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,130,115,0.18)" />
                  <XAxis
                    dataKey="category"
                    tick={{ fontSize: 11, fill: 'currentColor' }}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                    height={48}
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
                  <Bar dataKey="count" name="Detected Objects" radius={[6, 6, 0, 0]}>
                    {activeCategoryData.map((entry) => (
                      <Cell key={entry.category} fill={entry.color_hex} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6 flex flex-col">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#0F2419] dark:text-white">
              Recycling Statistics
            </h3>
            <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-0.5">
              Recyclable vs. Biodegradable vs. Non-Recyclable share
            </p>
          </div>

          {loading ? (
            <div className="flex-1 min-h-[220px] mt-4 rounded-xl bg-[#EFF5F1] dark:bg-[#152920] animate-pulse" />
          ) : !summary || summary.total_objects_detected === 0 ? (
            <div className="flex-1 min-h-[220px] mt-4 flex flex-col items-center justify-center text-center border border-dashed border-[#CBE0D3] dark:border-[#244032] rounded-xl p-6">
              <p className="text-sm font-medium text-[#0F2419] dark:text-white">
                Waiting for first analysis
              </p>
              <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-1">
                Diversion rate and material breakdown update automatically after every scan.
              </p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between mt-3">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary.group_distribution.filter((g) => g.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={2}
                    >
                      {summary.group_distribution
                        .filter((g) => g.value > 0)
                        .map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip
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
              </div>
              <div className="space-y-2 pt-3 border-t border-[#E6EFE9] dark:border-[#1D3328]">
                {summary.group_distribution.map((grp) => (
                  <div key={grp.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[#1C3829] dark:text-[#D5E6DC]">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: grp.color }}
                      />
                      {grp.name}
                    </span>
                    <span className="font-mono-tabular text-[#4C6658] dark:text-[#9AB3A4]">
                      {grp.value} ({grp.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Bottom Row: Recent Detection Activity + Environmental Awareness Tip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h3 className="font-display text-lg font-semibold text-[#0F2419] dark:text-white">
              Recent Detection Activity
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D] dark:text-[#4ADE80] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View All History</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-14 rounded-lg bg-[#EFF5F1] dark:bg-[#152920] animate-pulse" />
              ))}
            </div>
          ) : !summary || summary.recent_detections.length === 0 ? (
            <p className="text-sm text-[#4C6658] dark:text-[#96B3A2] py-6 text-center">
              No recent analyses yet. Upload a mixed-waste photo or capture one with your camera.
            </p>
          ) : (
            <div className="divide-y divide-[#E7EFEA] dark:divide-[#1D3328]">
              {summary.recent_detections.map((rec) => (
                <div
                  key={rec.id}
                  className="py-3 flex items-center justify-between gap-4 hover:bg-[#F7FBF8] dark:hover:bg-[#14281E] -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <AuthImage
                      src={rec.image_path}
                      alt={`Detection ${rec.id}`}
                      className="w-12 h-12 rounded-lg object-cover border border-[#DCE7E0] dark:border-[#244032] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F2419] dark:text-white truncate">
                        {rec.total_objects > 0
                          ? rec.category_distribution
                              .map((c) => `${c.category} (${c.count})`)
                              .join(' · ')
                          : 'No recognizable waste detected'}
                      </p>
                      <p className="text-xs text-[#547060] dark:text-[#8CA697] mt-0.5 flex items-center gap-1.5 font-mono-tabular">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{new Date(rec.detection_date).toLocaleString()}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rec.source_type === 'camera' ? 'Live Camera' : 'Image Upload'}</span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold font-mono-tabular text-[#15803D] dark:text-[#4ADE80]">
                      {rec.total_objects} {rec.total_objects === 1 ? 'object' : 'objects'}
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('history')}
                      className="text-xs text-[#4C6658] dark:text-[#96B3A2] hover:text-[#0F2419] dark:hover:text-white underline cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Environmental Awareness Card */}
        <div className="lg:col-span-4 rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-[#0C291C] text-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#86EFAC] text-xs font-medium">
              <Sparkles className="w-4 h-4" />
              <span>Environmental Awareness Tip</span>
            </div>
            <h3 className="font-display text-lg font-semibold mt-3 leading-snug">
              Cleaner Segregation Raises Recovery Rates
            </h3>
            <p className="text-sm text-[#C7E4D2] mt-3 leading-relaxed">
              {AWARENESS_TIPS[tipIndex]}
            </p>
          </div>
          <div className="mt-6 pt-4 border-t border-white/15 flex items-center justify-between text-xs">
            <span className="text-[#9AC5AB]">Need disposal rules?</span>
            <button
              type="button"
              onClick={() => onNavigate('guide')}
              className="text-white font-medium hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Recycling Guide</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
