import { CheckCircle2, Scale, Store, Trophy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ModEntry, ModStatus } from '../../types/models';
import { formatMoney } from '../../utils/currency';
import { findBestPriceQuoteIds, sortQuotes } from '../../utils/quotes';

interface SelectQuoteModalProps {
  open: boolean;
  entry: ModEntry | null;
  targetStatus: Exclude<ModStatus, 'to-do'>;
  onConfirm: (entry: ModEntry, targetStatus: Exclude<ModStatus, 'to-do'>, quoteId: string) => Promise<void>;
  onCancel: () => void;
}

export function SelectQuoteModal({
  open,
  entry,
  targetStatus,
  onConfirm,
  onCancel,
}: SelectQuoteModalProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open && entry) {
      setSelectedId(entry.selectedQuoteId ?? null);
    }
  }, [open, entry]);

  if (!open || !entry) return null;

  const sortedQuotes = sortQuotes(entry.quotes);
  const bestIds = findBestPriceQuoteIds(entry.quotes);
  const targetLabel = targetStatus === 'done' ? 'Done' : 'In-Progress';

  const handleConfirm = async () => {
    if (!selectedId || busy) return;
    setBusy(true);
    try {
      await onConfirm(entry, targetStatus, selectedId);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-[#111520] p-5 shadow-2xl sm:rounded-3xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Choose Winning Vendor / Price</h3>
              <p className="text-xs text-slate-400">
                Select which quote you went with to move{' '}
                <span className="font-semibold text-slate-200">{entry.title}</span> to{' '}
                <span className="font-semibold text-amber-300">{targetLabel}</span>.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/5 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-2.5">
          {sortedQuotes.map((quote) => {
            const isSelected = selectedId === quote.id;
            const isBest = bestIds.has(quote.id);
            return (
              <button
                key={quote.id}
                type="button"
                onClick={() => setSelectedId(quote.id)}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                  isSelected
                    ? 'border-amber-400 bg-amber-500/15 ring-2 ring-amber-500/20'
                    : 'border-white/10 bg-[#090b10] hover:border-white/25'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                      <Store className="h-3.5 w-3.5 text-amber-400" />
                      {quote.vendor}
                    </span>
                    {isBest && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                        <Trophy className="h-2.5 w-2.5" />
                        Lowest
                      </span>
                    )}
                  </div>
                  {quote.note && (
                    <p className="mt-1 truncate text-xs text-slate-400">{quote.note}</p>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="text-right">
                    <span className="block text-sm font-extrabold text-amber-300">
                      {formatMoney(quote.price, quote.currency)}
                    </span>
                    <span className="block text-[10px] text-slate-500">{quote.currency}</span>
                  </div>
                  <div
                    className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                      isSelected
                        ? 'border-amber-400 bg-amber-400 text-slate-950'
                        : 'border-white/20 bg-transparent'
                    }`}
                  >
                    {isSelected && <CheckCircle2 className="h-3.5 w-3.5" />}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={!selectedId || busy}
            className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? 'Updating...' : `Confirm & Mark ${targetLabel}`}
          </button>
        </div>
      </div>
    </div>
  );
}
