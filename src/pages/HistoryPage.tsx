import React, { useCallback, useEffect, useState } from 'react';
import {
  Search,
  Trash2,
  Eye,
  FileDown,
  FileSpreadsheet,
  GitCompareArrows,
  X,
  AlertCircle,
  Calendar,
  ScanSearch,
} from 'lucide-react';
import type { DetectionRecord, UserProfile } from '../types';
import type { NavPageId } from '../components/Sidebar';
import { api } from '../services/api';
import { AuthImage } from '../components/AuthImage';
import { DetectionResultPanel } from '../components/DetectionResultPanel';
import {
  exportDetectionToCSV,
  exportDetectionToPDF,
  exportHistoryListToCSV,
} from '../utils/exportReports';

interface HistoryPageProps {
  user: UserProfile;
  refreshTrigger: number;
  onHistoryChanged: () => void;
  onNavigate: (page: NavPageId) => void;
}

const FILTER_CATEGORIES = [
  'All',
  'Plastic',
  'Paper',
  'Cardboard',
  'Glass',
  'Metal',
  'Organic waste',
  'E-waste',
  'Textile waste',
  'Other / Unknown waste',
];

export const HistoryPage: React.FC<HistoryPageProps> = ({
  user,
  refreshTrigger,
  onHistoryChanged,
  onNavigate,
}) => {
  const [history, setHistory] = useState<DetectionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [activeDetail, setActiveDetail] = useState<DetectionRecord | null>(null);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [clearingAll, setClearingAll] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getHistory({ category, search, dateFrom, dateTo });
      setHistory(res.history);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load detection history.');
    } finally {
      setLoading(false);
    }
  }, [category, search, dateFrom, dateTo]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory, refreshTrigger]);

  const handleDeleteRecord = async (id: number) => {
    setBusyId(id);
    setError(null);
    try {
      await api.deleteHistoryItem(id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      setCompareIds((prev) => prev.filter((cid) => cid !== id));
      if (activeDetail?.id === id) {
        setActiveDetail(null);
      }
      onHistoryChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete history record.');
    } finally {
      setBusyId(null);
    }
  };

  const handleClearAll = async () => {
    setClearingAll(true);
    setError(null);
    try {
      await api.clearHistory();
      setHistory([]);
      setCompareIds([]);
      setActiveDetail(null);
      setConfirmClearOpen(false);
      onHistoryChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not clear detection history.');
    } finally {
      setClearingAll(false);
    }
  };

  const toggleCompare = (id: number) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const comparedRecords = compareIds
    .map((id) => history.find((h) => h.id === id))
    .filter((item): item is DetectionRecord => Boolean(item));

  return (
    <div className="space-y-6">
      {/* Header & Top Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0F2419] dark:text-white">
            Saved Detection History
          </h2>
          <p className="text-sm text-[#4C6658] dark:text-[#9AB3A4] mt-1">
            Review past waste detections stored in your personal SQLite history, compare two scans,
            or download PDF and CSV reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {comparedRecords.length === 2 && (
            <button
              type="button"
              onClick={() => setShowCompareModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <GitCompareArrows className="w-3.5 h-3.5" />
              <span>Compare Selected (2)</span>
            </button>
          )}
          {history.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => exportHistoryListToCSV(history, user)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#C6D9CE] dark:border-[#274636] text-xs font-medium text-[#1C3829] dark:text-[#D5E6DC] hover:bg-[#F0F7F2] dark:hover:bg-[#173024] transition-colors whitespace-nowrap cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Export All CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-300 dark:border-red-900/70 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear History</span>
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-200 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <section className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-4">
          <label className="block text-xs font-medium text-[#4C6658] dark:text-[#96B3A2] mb-1">
            Search Objects or Notes
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#5E7A6A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="e.g. bottle, banana, cardboard..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-sm text-[#0F2419] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
            />
          </div>
        </div>

        <div className="md:col-span-3">
          <label className="block text-xs font-medium text-[#4C6658] dark:text-[#96B3A2] mb-1">
            Waste Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-sm text-[#0F2419] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
          >
            {FILTER_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-[#4C6658] dark:text-[#96B3A2] mb-1">
            From Date
          </label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full px-2.5 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-sm text-[#0F2419] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-[#4C6658] dark:text-[#96B3A2] mb-1">
            To Date
          </label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full px-2.5 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-sm text-[#0F2419] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
          />
        </div>

        <div className="md:col-span-1">
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setDateFrom('');
              setDateTo('');
            }}
            className="w-full py-2 px-2.5 rounded-lg border border-[#C6D9CE] dark:border-[#274636] text-xs font-medium text-[#4C6658] dark:text-[#96B3A2] hover:bg-[#F0F7F2] dark:hover:bg-[#173024] transition-colors cursor-pointer"
          >
            Reset
          </button>
        </div>
      </section>

      {/* History List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 rounded-2xl bg-[#E7F0EA] dark:bg-[#14261D] animate-pulse" />
          ))}
        </div>
      ) : history.length === 0 ? (
        <section className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-12 text-center">
          <ScanSearch className="w-10 h-10 text-[#15803D] dark:text-[#4ADE80] mx-auto mb-3 opacity-80" />
          <h3 className="font-display text-lg font-semibold text-[#0F2419] dark:text-white">
            No detection history records found
          </h3>
          <p className="text-sm text-[#4C6658] dark:text-[#96B3A2] mt-1.5 max-w-md mx-auto">
            Analyze an uploaded waste photo or live camera snapshot to automatically store your
            results here.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('detection')}
            className="mt-5 px-4 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Analyze Waste Image
          </button>
        </section>
      ) : (
        <section className="space-y-3">
          {history.map((rec) => {
            const isSelectedForCompare = compareIds.includes(rec.id);
            return (
              <article
                key={rec.id}
                className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start sm:items-center gap-4 min-w-0">
                  <AuthImage
                    src={rec.image_path}
                    alt={`Detection #${rec.id}`}
                    className="w-20 h-20 rounded-xl object-cover border border-[#DCE7E0] dark:border-[#244032] shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#547060] dark:text-[#8CA697] font-mono-tabular">
                      <span className="font-semibold text-[#0F2419] dark:text-white">
                        Record #{rec.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(rec.detection_date).toLocaleString()}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{rec.source_type === 'camera' ? 'Live Camera' : 'Image Upload'}</span>
                    </div>

                    <p className="font-display text-base font-semibold text-[#0F2419] dark:text-white">
                      {rec.total_objects} {rec.total_objects === 1 ? 'waste object' : 'waste objects'}{' '}
                      detected
                    </p>

                    <p className="text-xs text-[#395445] dark:text-[#B4CCB9] truncate">
                      {rec.category_distribution.length > 0
                        ? rec.category_distribution
                            .map((c) => `${c.category}: ${c.count} (${c.percentage}%)`)
                            .join('  ·  ')
                        : 'No recognizable waste objects found'}
                    </p>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleCompare(rec.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      isSelectedForCompare
                        ? 'border-[#15803D] bg-[#E8F7EE] dark:bg-[#173526] text-[#15803D] dark:text-[#4ADE80]'
                        : 'border-[#C6D9CE] dark:border-[#274636] text-[#1C3829] dark:text-[#D5E6DC] hover:bg-[#F0F7F2] dark:hover:bg-[#173024]'
                    }`}
                  >
                    <GitCompareArrows className="w-3.5 h-3.5" />
                    <span>{isSelectedForCompare ? 'Selected' : 'Compare'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveDetail(rec)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Details</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void exportDetectionToPDF(rec, user)}
                    title="Download PDF Report"
                    className="p-2 rounded-lg border border-[#C6D9CE] dark:border-[#274636] text-[#1C3829] dark:text-[#D5E6DC] hover:bg-[#F0F7F2] dark:hover:bg-[#173024] transition-colors cursor-pointer"
                    aria-label={`Download PDF report for record ${rec.id}`}
                  >
                    <FileDown className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => exportDetectionToCSV(rec, user)}
                    title="Export CSV"
                    className="p-2 rounded-lg border border-[#C6D9CE] dark:border-[#274636] text-[#1C3829] dark:text-[#D5E6DC] hover:bg-[#F0F7F2] dark:hover:bg-[#173024] transition-colors cursor-pointer"
                    aria-label={`Export CSV for record ${rec.id}`}
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    disabled={busyId === rec.id}
                    onClick={() => void handleDeleteRecord(rec.id)}
                    title="Delete Record"
                    className="p-2 rounded-lg border border-red-200 dark:border-red-900/70 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-50 transition-colors cursor-pointer"
                    aria-label={`Delete detection record ${rec.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Individual Detection Details Modal */}
      {activeDetail && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Detection record ${activeDetail.id} details`}
        >
          <div className="bg-white dark:bg-[#102019] border border-[#DCE7E0] dark:border-[#1E352A] rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto p-6 relative">
            <button
              type="button"
              onClick={() => setActiveDetail(null)}
              className="sticky top-0 float-right p-2 rounded-lg bg-[#EFF5F1] dark:bg-[#173024] text-[#0F2419] dark:text-white hover:bg-[#DFECE4] dark:hover:bg-[#1F3F2F] transition-colors cursor-pointer z-10"
              aria-label="Close detection details"
            >
              <X className="w-4 h-4" />
            </button>
            <DetectionResultPanel detection={activeDetail} user={user} />
          </div>
        </div>
      )}

      {/* Side-by-Side History Comparison Modal */}
      {showCompareModal && comparedRecords.length === 2 && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Compare two detection records"
        >
          <div className="bg-white dark:bg-[#102019] border border-[#DCE7E0] dark:border-[#1E352A] rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#DCE7E0] dark:border-[#1E352A] pb-4">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#0F2419] dark:text-white">
                  Detection History Comparison
                </h3>
                <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-0.5">
                  Comparing Record #{comparedRecords[0].id} vs. Record #{comparedRecords[1].id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                className="p-2 rounded-lg bg-[#EFF5F1] dark:bg-[#173024] text-[#0F2419] dark:text-white cursor-pointer"
                aria-label="Close comparison modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {comparedRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-xl border border-[#DCE7E0] dark:border-[#1E352A] p-4 space-y-4"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-tabular font-semibold text-[#0F2419] dark:text-white">
                      Record #{rec.id}
                    </span>
                    <span className="font-mono-tabular text-[#547060] dark:text-[#8CA697]">
                      {new Date(rec.detection_date).toLocaleString()}
                    </span>
                  </div>
                  <AuthImage
                    src={rec.image_path}
                    alt={`Compared detection #${rec.id}`}
                    className="w-full h-48 object-contain rounded-lg bg-[#EEF4F0] dark:bg-[#0D1B14]"
                  />
                  <div className="space-y-2 text-xs">
                    <p className="font-semibold text-[#0F2419] dark:text-white">
                      Total Objects: <span className="font-mono-tabular">{rec.total_objects}</span>
                    </p>
                    {rec.category_distribution.map((c) => (
                      <div key={c.category} className="flex items-center justify-between">
                        <span className="text-[#395445] dark:text-[#B4CCB9]">{c.category}</span>
                        <span className="font-mono-tabular font-medium text-[#0F2419] dark:text-white">
                          {c.count} ({c.percentage}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Clear All History Confirmation Modal */}
      {confirmClearOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm clear all history"
        >
          <div className="bg-white dark:bg-[#102019] border border-[#DCE7E0] dark:border-[#1E352A] rounded-2xl w-full max-w-md p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#0F2419] dark:text-white">
              Clear all detection history?
            </h3>
            <p className="text-sm text-[#4C6658] dark:text-[#96B3A2] leading-relaxed">
              This will permanently remove all {history.length} saved detection record(s), detected
              objects, and stored images associated with your account. This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#C6D9CE] dark:border-[#274636] text-sm font-medium text-[#1C3829] dark:text-[#D5E6DC] hover:bg-[#F0F7F2] dark:hover:bg-[#173024] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={clearingAll}
                onClick={() => void handleClearAll()}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
              >
                {clearingAll ? 'Clearing...' : 'Yes, Clear History'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
