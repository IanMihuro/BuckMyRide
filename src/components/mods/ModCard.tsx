import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Edit3,
  Hammer,
  Layers,
  Package,
  Plus,
  Scale,
  StickyNote,
  Store,
  Tag,
  Trash2,
  Trophy,
  Wrench,
} from 'lucide-react';
import { useState } from 'react';
import { generateId } from '../../storage/crypto';
import type {
  CurrencyCode,
  EntryCategory,
  ModEntry,
  ModStatus,
  PriceQuote,
} from '../../types/models';
import { formatMoney } from '../../utils/currency';
import { findBestPriceQuoteIds, formatQuoteRange, sortQuotes } from '../../utils/quotes';
import { CurrencySelect } from '../common/CurrencySelect';

interface ModCardProps {
  entry: ModEntry;
  knownGarages: string[];
  onSelect: (entry: ModEntry) => void;
  onStatusChange: (entry: ModEntry, status: ModStatus) => Promise<void>;
  onRequestSelectQuote: (entry: ModEntry, targetStatus: Exclude<ModStatus, 'to-do'>) => void;
  onUpdateQuotes: (entry: ModEntry, quotes: PriceQuote[]) => Promise<void>;
  onSaveNotes: (entry: ModEntry, notes: string) => Promise<void>;
  onEdit: (entry: ModEntry) => void;
  onDelete: (entry: ModEntry) => void;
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
    badgeClass: 'bg-violet-500/15 text-violet-300',
    icon: Package,
  },
  labour: {
    label: 'Labour',
    badgeClass: 'bg-teal-500/15 text-teal-300',
    icon: Hammer,
  },
  other: {
    label: 'Other',
    badgeClass: 'bg-slate-500/20 text-slate-300',
    icon: Layers,
  },
};

export function ModCard({
  entry,
  knownGarages,
  onSelect,
  onStatusChange,
  onRequestSelectQuote,
  onUpdateQuotes,
  onSaveNotes,
  onEdit,
  onDelete,
}: ModCardProps) {
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState(entry.notes);
  const [savingNotes, setSavingNotes] = useState(false);

  // Quick inline quote addition for To-Do items
  const [addingQuote, setAddingQuote] = useState(false);
  const [quoteVendor, setQuoteVendor] = useState('');
  const [quotePrice, setQuotePrice] = useState('');
  const [quoteCurrency, setQuoteCurrency] = useState<CurrencyCode>(entry.currency);
  const [quoteNote, setQuoteNote] = useState('');
  const [savingQuote, setSavingQuote] = useState(false);
  const [showPastQuotes, setShowPastQuotes] = useState(false);

  const statusMeta = STATUS_META[entry.status];
  const categoryMeta = CATEGORY_META[entry.category ?? 'other'];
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

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      await onSaveNotes(entry, notesDraft);
      setEditingNotes(false);
    } finally {
      setSavingNotes(false);
    }
  };

  const handleAddInlineQuote = async () => {
    const vendor = quoteVendor.trim();
    const numericPrice = Number(quotePrice);
    if (!vendor || quotePrice.trim() === '' || Number.isNaN(numericPrice) || numericPrice < 0) {
      return;
    }

    setSavingQuote(true);
    try {
      const next: PriceQuote[] = [
        ...quotes,
        {
          id: generateId(),
          vendor,
          price: numericPrice,
          currency: quoteCurrency,
          note: quoteNote.trim() || undefined,
        },
      ];
      await onUpdateQuotes(entry, next);
      setQuoteVendor('');
      setQuotePrice('');
      setQuoteNote('');
      setAddingQuote(false);
    } finally {
      setSavingQuote(false);
    }
  };

  const handleRemoveInlineQuote = async (quoteId: string) => {
    const next = quotes.filter((q) => q.id !== quoteId);
    await onUpdateQuotes(entry, next);
  };

  return (
    <article
      onClick={() => onSelect(entry)}
      className="group cursor-pointer rounded-3xl border border-white/10 bg-[#111520] p-4 shadow-md transition hover:border-amber-500/35 sm:p-5"
    >
      {/* Top Row: Badges + Price + Actions */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                entry.kind === 'modification'
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'bg-sky-500/15 text-sky-300'
              }`}
            >
              {entry.kind}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${categoryMeta.badgeClass}`}
            >
              <CategoryIcon className="h-2.5 w-2.5" />
              {categoryMeta.label}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <Calendar className="h-3 w-3" />
              {entry.date}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(entry);
            }}
            className="flex items-center gap-1.5 text-left text-base font-bold text-white transition group-hover:text-amber-200 sm:text-lg"
          >
            <span>{entry.title}</span>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-amber-300" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-right">
            {quoteRange ? (
              <>
                <span className="block text-sm font-extrabold text-amber-300">
                  {quoteRange.primary}
                </span>
                <span className="block text-[10px] font-semibold text-amber-200/70">
                  {quoteRange.sublabel}
                </span>
              </>
            ) : (
              <>
                <span className="block text-sm font-extrabold text-amber-300">
                  {formatMoney(entry.price, entry.currency)}
                </span>
                <span className="block text-[10px] font-semibold text-amber-200/60">
                  {entry.currency}
                </span>
              </>
            )}
          </div>

          <div
            className="flex flex-col gap-1 sm:flex-row"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => onEdit(entry)}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-2 text-slate-300 transition hover:border-amber-500/40 hover:text-amber-300"
              title="Edit entry"
              aria-label={`Edit ${entry.title}`}
            >
              <Edit3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(entry)}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-2 text-slate-300 transition hover:border-rose-500/40 hover:text-rose-400"
              title="Delete entry"
              aria-label={`Delete ${entry.title}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Status Switcher Row */}
      <div
        className="mt-3.5 flex flex-wrap items-center gap-1.5"
        onClick={(e) => e.stopPropagation()}
      >
        {(['to-do', 'in-progress', 'done'] as ModStatus[]).map((st) => {
          const meta = STATUS_META[st];
          const Icon = meta.icon;
          const active = entry.status === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => handleStatusClick(st)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold transition ${
                active
                  ? meta.badgeClass
                  : 'border-white/5 bg-white/[0.02] text-slate-500 hover:border-white/15 hover:text-slate-300'
              }`}
              aria-pressed={active}
            >
              <Icon className="h-3.5 w-3.5" />
              {meta.label}
            </button>
          );
        })}
        <span className="sr-only">Current status: {statusMeta.label}</span>
      </div>

      {/* Price Comparison Panel (To-Do Items) */}
      {entry.status === 'to-do' && (
        <div
          className="mt-3.5 rounded-2xl border border-amber-500/20 bg-[#090b10]/90 p-3"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Scale className="h-3.5 w-3.5" />
              <span>
                {quotes.length > 0
                  ? `Vendor Price Comparison (${quotes.length})`
                  : 'Compare Vendor Prices'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setQuoteCurrency(entry.currency);
                setAddingQuote((prev) => !prev);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-200 transition hover:bg-amber-500 hover:text-slate-950"
            >
              <Plus className="h-3 w-3" />
              {addingQuote ? 'Close' : 'Add Quote'}
            </button>
          </div>

          {sortedQuotes.length > 0 && (
            <div className="mt-2.5 space-y-1.5">
              {sortedQuotes.map((q) => {
                const isBest = bestIds.has(q.id);
                return (
                  <div
                    key={q.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                      isBest
                        ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                        : 'border-white/5 bg-white/[0.02]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Store className="h-3 w-3 shrink-0 text-amber-400" />
                        <span className="font-semibold text-white">{q.vendor}</span>
                        {isBest && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                            <Trophy className="h-2.5 w-2.5" />
                            Best Price
                          </span>
                        )}
                      </div>
                      {q.note && (
                        <p className="mt-0.5 truncate text-[11px] text-slate-400">{q.note}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-amber-200">
                        {formatMoney(q.price, q.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleRemoveInlineQuote(q.id)}
                        className="rounded-md p-1 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                        aria-label={`Remove quote from ${q.vendor}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
              <p className="pt-1 text-[11px] text-slate-500">
                Switching to <strong className="text-slate-300">In-Progress</strong> or{' '}
                <strong className="text-slate-300">Done</strong> will prompt you to pick one of
                these quotes.
              </p>
            </div>
          )}

          {addingQuote && (
            <div className="mt-2.5 space-y-2 border-t border-white/10 pt-2.5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  list={`card-garages-${entry.id}`}
                  value={quoteVendor}
                  onChange={(e) => setQuoteVendor(e.target.value)}
                  placeholder="Vendor / Garage name"
                  className="rounded-xl border border-white/10 bg-[#111520] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-500/70"
                />
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={quotePrice}
                  onChange={(e) => setQuotePrice(e.target.value)}
                  placeholder="Quoted price"
                  className="rounded-xl border border-white/10 bg-[#111520] px-3 py-2 text-xs font-semibold text-white placeholder-slate-500 outline-none focus:border-amber-500/70"
                />
              </div>
              <datalist id={`card-garages-${entry.id}`}>
                {knownGarages.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
              <CurrencySelect
                value={quoteCurrency}
                onChange={setQuoteCurrency}
                compact
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={quoteNote}
                  onChange={(e) => setQuoteNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleAddInlineQuote();
                    }
                  }}
                  placeholder="Optional note (warranty, labor included...)"
                  className="flex-1 rounded-xl border border-white/10 bg-[#111520] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-500/70"
                />
                <button
                  type="button"
                  disabled={savingQuote || !quoteVendor.trim() || quotePrice.trim() === ''}
                  onClick={() => void handleAddInlineQuote()}
                  className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-40"
                >
                  {savingQuote ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Historical Quotes Summary (when In-Progress / Done had quotes compared) */}
      {entry.status !== 'to-do' && quotes.length > 0 && (
        <div
          className="mt-3 rounded-2xl border border-white/5 bg-[#090b10]/60 px-3 py-2"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setShowPastQuotes((prev) => !prev)}
            className="flex w-full items-center justify-between text-xs text-slate-400 hover:text-slate-200"
          >
            <span className="inline-flex items-center gap-1.5">
              <Scale className="h-3.5 w-3.5 text-emerald-400" />
              Selected from {quotes.length} compared {quotes.length === 1 ? 'quote' : 'quotes'}
            </span>
            {showPastQuotes ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
          {showPastQuotes && (
            <div className="mt-2 space-y-1 border-t border-white/5 pt-2">
              {sortedQuotes.map((q) => {
                const chosen = q.id === entry.selectedQuoteId;
                return (
                  <div
                    key={q.id}
                    className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                      chosen
                        ? 'bg-emerald-500/10 font-semibold text-emerald-200'
                        : 'text-slate-400'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      {chosen && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                      {q.vendor}
                      {q.note && <span className="text-[11px] text-slate-500">· {q.note}</span>}
                    </span>
                    <span className={chosen ? 'font-bold text-emerald-300' : ''}>
                      {formatMoney(q.price, q.currency)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Garage & Parts Metadata */}
      {((entry.garage && !(entry.status === 'to-do' && quotes.length > 0)) ||
        entry.parts.length > 0) && (
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-white/5 pt-3.5 text-xs">
          {entry.garage && !(entry.status === 'to-do' && quotes.length > 0) && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#090b10] px-2.5 py-1.5 font-medium text-slate-200">
              <Store className="h-3.5 w-3.5 text-amber-400" />
              {entry.garage}
            </span>
          )}
          {entry.parts.map((part) => (
            <span
              key={part}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-slate-300"
            >
              <Tag className="h-3 w-3 text-sky-400" />
              {part}
            </span>
          ))}
        </div>
      )}

      {/* Additional Notes Section */}
      <div
        className="mt-3.5 border-t border-white/5 pt-3"
        onClick={(e) => e.stopPropagation()}
      >
        {editingNotes ? (
          <div className="space-y-2">
            <textarea
              rows={3}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              placeholder="Add mechanic details, part numbers, warranty, or follow-up notes..."
              className="w-full rounded-xl border border-amber-500/40 bg-[#090b10] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:ring-2 focus:ring-amber-500/20"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setNotesDraft(entry.notes);
                  setEditingNotes(false);
                }}
                className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSaveNotes()}
                disabled={savingNotes}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" />
                {savingNotes ? 'Saving...' : 'Save Note'}
              </button>
            </div>
          </div>
        ) : entry.notes ? (
          <div className="flex items-start justify-between gap-3 rounded-2xl bg-[#090b10]/80 p-3">
            <div className="flex items-start gap-2 text-xs leading-relaxed text-slate-300">
              <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400/80" />
              <p className="whitespace-pre-wrap">{entry.notes}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setNotesDraft(entry.notes);
                setEditingNotes(true);
              }}
              className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-semibold text-amber-300/90 transition hover:bg-amber-500/10"
            >
              Edit note
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setNotesDraft('');
              setEditingNotes(true);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-amber-300"
          >
            <StickyNote className="h-3.5 w-3.5" />
            Add additional notes...
          </button>
        )}
      </div>
    </article>
  );
}
