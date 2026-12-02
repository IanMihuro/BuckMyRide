import {
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Edit3,
  Hammer,
  Layers,
  Package,
  Scale,
  StickyNote,
  Store,
  Tag,
  Trash2,
  Trophy,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect } from 'react';
import type { EntryCategory, ModEntry, ModStatus } from '../../types/models';
import { formatMoney } from '../../utils/currency';
import { findBestPriceQuoteIds, formatQuoteRange, sortQuotes } from '../../utils/quotes';

interface ModDetailModalProps {
  entry: ModEntry | null;
  onClose: () => void;
  onEdit: (entry: ModEntry) => void;
  onDelete: (entry: ModEntry) => void;
  onStatusChange: (entry: ModEntry, status: ModStatus) => Promise<void>;
  onRequestSelectQuote: (entry: ModEntry, targetStatus: Exclude<ModStatus, 'to-do'>) => void;
}

const STATUS_META: Record<
  ModStatus,
  { label: string; badgeClass: string; icon: typeof Clock }
> = {
  'to-do': {
    label: 'To-Do',
    badgeClass: 'border-amber-500/35 bg-amber-500/15 text-amber-300',
    icon: Clock,
  },
  'in-progress': {
    label: 'In-Progress',
    badgeClass: 'border-sky-500/35 bg-sky-500/15 text-sky-300',
    icon: Wrench,
  },
  done: {
    label: 'Done',
    badgeClass: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
    icon: CheckCircle2,
  },
};

const CATEGORY_META: Record<
  EntryCategory,
  { label: string; badgeClass: string; icon: typeof Package }
> = {
  part: {
    label: 'Part',
    badgeClass: 'border-violet-500/30 bg-violet-500/15 text-violet-300',
    icon: Package,
  },
  labour: {
    label: 'Labour',
    badgeClass: 'border-teal-500/30 bg-teal-500/15 text-teal-300',
    icon: Hammer,
  },
  other: {
    label: 'Other',
    badgeClass: 'border-slate-500/30 bg-slate-500/15 text-slate-300',
    icon: Layers,
  },
};

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '—';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatTimestamp(iso: string): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function ModDetailModal({
  entry,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
  onRequestSelectQuote,
}: ModDetailModalProps) {
  useEffect(() => {
    if (!entry) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [entry, onClose]);

  if (!entry) return null;

  const category: EntryCategory = entry.category ?? 'other';
  const categoryMeta = CATEGORY_META[category];
  const CategoryIcon = categoryMeta.icon;
  const quotes = entry.quotes ?? [];
  const sortedQuotes = sortQuotes(quotes);
  const bestIds = findBestPriceQuoteIds(quotes);
  const quoteRange = entry.status === 'to-do' ? formatQuoteRange(quotes) : null;

  const handleStatusClick = (target: ModStatus) => {
    if (entry.status === target) return;
    if (entry.status === 'to-do' && target !== 'to-do' && quotes.length > 0) {
      onRequestSelectQuote(entry, target);
      return;
    }
    void onStatusChange(entry, target);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mod-detail-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto overflow-x-hidden rounded-t-3xl border border-white/10 bg-[#111520] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-white/10 bg-[#111520]/95 px-5 py-4 backdrop-blur-md">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  entry.kind === 'modification'
                    ? 'bg-amber-500/15 text-amber-300'
                    : 'bg-sky-500/15 text-sky-300'
                }`}
              >
                {entry.kind === 'modification' ? 'Modification' : 'Repair / Service'}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${categoryMeta.badgeClass}`}
              >
                <CategoryIcon className="h-3 w-3" />
                {categoryMeta.label}
              </span>
            </div>
            <h2
              id="mod-detail-title"
              className="break-words text-lg font-extrabold text-white sm:text-xl"
            >
              {entry.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-xl p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
            aria-label="Close entry details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-5">
          {/* Status Quick Switcher */}
          <div>
            <span className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Status
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['to-do', 'in-progress', 'done'] as ModStatus[]).map((st) => {
                const meta = STATUS_META[st];
                const Icon = meta.icon;
                const active = entry.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleStatusClick(st)}
                    aria-pressed={active}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      active
                        ? meta.badgeClass
                        : 'border-white/10 bg-[#090b10] text-slate-400 hover:border-white/20 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Core Details Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Price / Budget */}
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.06] p-3.5">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-200/75">
                <DollarSign className="h-3.5 w-3.5 text-amber-400" />
                {entry.status === 'to-do' ? 'Price / Budget' : 'Total Cost'}
              </span>
              <p className="mt-1.5 text-lg font-extrabold text-amber-300">
                {formatMoney(entry.price, entry.currency)}
                <span className="ml-1.5 text-xs font-semibold text-amber-200/70">
                  {entry.currency}
                </span>
              </p>
              {quoteRange && (
                <p className="mt-0.5 text-[11px] text-amber-200/75">
                  Quotes: {quoteRange.primary} ({quoteRange.sublabel})
                </p>
              )}
            </div>

            {/* Date */}
            <div className="rounded-2xl border border-white/10 bg-[#090b10]/80 p-3.5">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <Calendar className="h-3.5 w-3.5 text-amber-400" />
                {entry.status === 'to-do' ? 'Target Date' : 'Date'}
              </span>
              <p className="mt-1.5 text-base font-bold text-white">
                {formatDisplayDate(entry.date)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">{entry.date}</p>
            </div>

            {/* Item Category */}
            <div className="rounded-2xl border border-white/10 bg-[#090b10]/80 p-3.5">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <CategoryIcon className="h-3.5 w-3.5 text-violet-400" />
                Item Category
              </span>
              <p className="mt-1.5 text-sm font-bold text-white">{categoryMeta.label}</p>
            </div>

            {/* Garage / Workshop */}
            <div className="rounded-2xl border border-white/10 bg-[#090b10]/80 p-3.5">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <Store className="h-3.5 w-3.5 text-amber-400" />
                Garage / Workshop
              </span>
              <p className="mt-1.5 break-words text-sm font-bold text-white">
                {entry.garage ? (
                  entry.garage
                ) : (
                  <span className="font-normal text-slate-500">Not specified</span>
                )}
              </p>
            </div>
          </div>

          {/* Vendor Quotes */}
          {sortedQuotes.length > 0 && (
            <div className="space-y-2.5 rounded-2xl border border-amber-500/20 bg-[#090b10]/80 p-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                  <Scale className="h-3.5 w-3.5" />
                  Vendor / Garage Quotes ({sortedQuotes.length})
                </h3>
              </div>
              <div className="space-y-2">
                {sortedQuotes.map((q) => {
                  const isBest = bestIds.has(q.id);
                  const isSelected = q.id === entry.selectedQuoteId;
                  return (
                    <div
                      key={q.id}
                      className={`rounded-xl border p-3 text-xs ${
                        isSelected
                          ? 'border-emerald-400/50 bg-emerald-500/10'
                          : isBest
                            ? 'border-emerald-500/25 bg-emerald-500/[0.04]'
                            : 'border-white/10 bg-[#111520]/80'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Store className="h-3.5 w-3.5 text-amber-400" />
                          <span className="font-bold text-white">{q.vendor}</span>
                          {isSelected && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                              <CheckCircle2 className="h-2.5 w-2.5" />
                              Selected
                            </span>
                          )}
                          {isBest && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                              <Trophy className="h-2.5 w-2.5" />
                              Best Price
                            </span>
                          )}
                        </div>
                        <span className="font-extrabold text-amber-300">
                          {formatMoney(q.price, q.currency)}
                          <span className="ml-1 text-[10px] font-semibold text-slate-400">
                            {q.currency}
                          </span>
                        </span>
                      </div>
                      {q.note && (
                        <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-slate-300">
                          {q.note}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Parts Used / Needed */}
          <div className="rounded-2xl border border-white/10 bg-[#090b10]/80 p-4">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Tag className="h-3.5 w-3.5 text-sky-400" />
              Parts Used / Needed
            </h3>
            {entry.parts.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {entry.parts.map((part) => (
                  <span
                    key={part}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200"
                  >
                    <Tag className="h-3 w-3 text-sky-400" />
                    {part}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No parts listed.</p>
            )}
          </div>

          {/* Additional Notes */}
          <div className="rounded-2xl border border-white/10 bg-[#090b10]/80 p-4">
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <StickyNote className="h-3.5 w-3.5 text-amber-400" />
              Additional Notes
            </h3>
            {entry.notes ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                {entry.notes}
              </p>
            ) : (
              <p className="text-xs text-slate-500">No additional notes added.</p>
            )}
          </div>

          {/* Timestamps */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-slate-500">
            <span>Logged: {formatTimestamp(entry.createdAt)}</span>
            <span>Updated: {formatTimestamp(entry.updatedAt)}</span>
          </div>

          {/* Footer Actions */}
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => onDelete(entry)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-600 hover:text-white"
            >
              <Trash2 className="h-4 w-4" />
              Delete Entry
            </button>

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => onEdit(entry)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400"
              >
                <Edit3 className="h-4 w-4" />
                Edit Entry
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
