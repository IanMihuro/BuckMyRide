import {
  Calendar,
  CheckCircle2,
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
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { generateId } from '../../storage/crypto';
import type {
  CreateModEntryInput,
  CurrencyCode,
  EntryCategory,
  EntryKind,
  ModEntry,
  ModStatus,
  PriceQuote,
} from '../../types/models';
import { formatMoney } from '../../utils/currency';
import {
  findBestPriceQuoteIds,
  getLowestQuoteEstimate,
  sortQuotes,
} from '../../utils/quotes';
import { CurrencySelect } from '../common/CurrencySelect';

interface ModFormModalProps {
  open: boolean;
  vehicleId: string;
  defaultCurrency: CurrencyCode;
  editingEntry?: ModEntry | null;
  knownGarages: string[];
  knownParts: string[];
  onClose: () => void;
  onSubmit: (data: CreateModEntryInput) => Promise<void>;
}

const STATUS_OPTIONS: { value: ModStatus; label: string; activeClass: string }[] = [
  {
    value: 'to-do',
    label: 'To-Do',
    activeClass: 'border-amber-400/70 bg-amber-500/20 text-amber-200',
  },
  {
    value: 'in-progress',
    label: 'In-Progress',
    activeClass: 'border-sky-400/70 bg-sky-500/20 text-sky-200',
  },
  {
    value: 'done',
    label: 'Done',
    activeClass: 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200',
  },
];

const CATEGORY_OPTIONS: {
  value: EntryCategory;
  label: string;
  icon: typeof Package;
  activeClass: string;
}[] = [
  {
    value: 'part',
    label: 'Part',
    icon: Package,
    activeClass: 'border-violet-400/70 bg-violet-500/20 text-violet-200',
  },
  {
    value: 'labour',
    label: 'Labour',
    icon: Hammer,
    activeClass: 'border-teal-400/70 bg-teal-500/20 text-teal-200',
  },
  {
    value: 'other',
    label: 'Other',
    icon: Layers,
    activeClass: 'border-slate-400/70 bg-slate-500/20 text-slate-200',
  },
];

export function ModFormModal({
  open,
  vehicleId,
  defaultCurrency,
  editingEntry,
  knownGarages,
  knownParts,
  onClose,
  onSubmit,
}: ModFormModalProps) {
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<EntryKind>('modification');
  const [category, setCategory] = useState<EntryCategory>('part');
  const [status, setStatus] = useState<ModStatus>('to-do');
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency);
  const [garage, setGarage] = useState('');
  const [parts, setParts] = useState<string[]>([]);
  const [partInput, setPartInput] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Quote comparison state (for To-Do items & selecting winner when moving to In-Progress/Done)
  const [quotes, setQuotes] = useState<PriceQuote[]>([]);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);
  const [quoteVendor, setQuoteVendor] = useState('');
  const [quotePrice, setQuotePrice] = useState('');
  const [quoteCurrency, setQuoteCurrency] = useState<CurrencyCode>(defaultCurrency);
  const [quoteNote, setQuoteNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingEntry) {
      setTitle(editingEntry.title);
      setKind(editingEntry.kind);
      setCategory(editingEntry.category ?? 'other');
      setStatus(editingEntry.status);
      setPrice(editingEntry.price > 0 ? String(editingEntry.price) : '');
      setCurrency(editingEntry.currency);
      setGarage(editingEntry.garage);
      setParts(editingEntry.parts);
      setNotes(editingEntry.notes);
      setDate(editingEntry.date);
      setQuotes(editingEntry.quotes ?? []);
      setSelectedQuoteId(editingEntry.selectedQuoteId ?? null);
      setQuoteCurrency(editingEntry.currency);
    } else {
      setTitle('');
      setKind('modification');
      setCategory('part');
      setStatus('to-do');
      setPrice('');
      setCurrency(defaultCurrency);
      setGarage('');
      setParts([]);
      setNotes('');
      setDate(new Date().toISOString().slice(0, 10));
      setQuotes([]);
      setSelectedQuoteId(null);
      setQuoteCurrency(defaultCurrency);
    }
    setPartInput('');
    setQuoteVendor('');
    setQuotePrice('');
    setQuoteNote('');
    setError(null);
  }, [open, editingEntry, defaultCurrency]);

  if (!open) return null;

  const addPart = (raw?: string) => {
    const candidate = (raw ?? partInput).trim();
    if (!candidate) return;
    const exists = parts.some((p) => p.toLowerCase() === candidate.toLowerCase());
    if (!exists) {
      setParts((prev) => [...prev, candidate]);
    }
    setPartInput('');
  };

  const removePart = (partToRemove: string) => {
    setParts((prev) => prev.filter((p) => p !== partToRemove));
  };

  const addQuote = () => {
    const vendor = quoteVendor.trim();
    const numericPrice = Number(quotePrice);
    if (!vendor) {
      setError('Enter a vendor or garage name for the quote.');
      return;
    }
    if (quotePrice.trim() === '' || Number.isNaN(numericPrice) || numericPrice < 0) {
      setError('Enter a valid price (0 or greater) for the quote.');
      return;
    }

    setError(null);
    const nextQuote: PriceQuote = {
      id: generateId(),
      vendor,
      price: numericPrice,
      currency: quoteCurrency,
      note: quoteNote.trim() || undefined,
    };

    setQuotes((prev) => [...prev, nextQuote]);
    setQuoteVendor('');
    setQuotePrice('');
    setQuoteNote('');
  };

  const removeQuote = (quoteId: string) => {
    setQuotes((prev) => prev.filter((q) => q.id !== quoteId));
    if (selectedQuoteId === quoteId) {
      setSelectedQuoteId(null);
    }
  };

  const selectWinningQuote = (quote: PriceQuote) => {
    setSelectedQuoteId(quote.id);
    setPrice(String(quote.price));
    setCurrency(quote.currency);
    setGarage(quote.vendor);
    setError(null);
  };

  const handleStatusChange = (nextStatus: ModStatus) => {
    setStatus(nextStatus);
    setError(null);
    if (nextStatus === 'to-do') {
      setSelectedQuoteId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Please enter a title for this repair or modification.');
      return;
    }

    // Automatically include any typed part that wasn't explicitly clicked with "Add"
    const finalParts = [...parts];
    const pendingPart = partInput.trim();
    if (
      pendingPart &&
      !finalParts.some((p) => p.toLowerCase() === pendingPart.toLowerCase())
    ) {
      finalParts.push(pendingPart);
    }

    // Automatically include an unsaved draft quote if user typed both vendor and price on a To-Do item
    const finalQuotes = [...quotes];
    if (
      status === 'to-do' &&
      quoteVendor.trim() &&
      quotePrice.trim() !== '' &&
      !Number.isNaN(Number(quotePrice)) &&
      Number(quotePrice) >= 0
    ) {
      finalQuotes.push({
        id: generateId(),
        vendor: quoteVendor.trim(),
        price: Number(quotePrice),
        currency: quoteCurrency,
        note: quoteNote.trim() || undefined,
      });
    }

    // If moving to In-Progress or Done while quotes are present, require selecting a winning quote
    if (status !== 'to-do' && finalQuotes.length > 0) {
      const winner = finalQuotes.find((q) => q.id === selectedQuoteId);
      if (!winner) {
        setError(
          'Please select one of your listed vendor/price quotes before saving as In-Progress or Done.'
        );
        return;
      }
    }

    const parsedPrice = price.trim() === '' ? 0 : Number(price);
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError('Price must be 0 or greater.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        vehicleId,
        title: title.trim(),
        kind,
        category,
        status,
        price: parsedPrice,
        currency,
        garage: garage.trim(),
        parts: finalParts,
        notes: notes.trim(),
        date,
        quotes: finalQuotes,
        selectedQuoteId: status === 'to-do' ? null : selectedQuoteId,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save entry.');
    } finally {
      setSubmitting(false);
    }
  };

  const suggestedParts = knownParts
    .filter((kp) => !parts.some((p) => p.toLowerCase() === kp.toLowerCase()))
    .slice(0, 6);

  const sortedQuotes = sortQuotes(quotes);
  const bestQuoteIds = findBestPriceQuoteIds(quotes);
  const lowestEstimate = getLowestQuoteEstimate(quotes, currency);
  const hasQuotes = quotes.length > 0;
  const requiresWinnerChoice = status !== 'to-do' && hasQuotes;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto overflow-x-hidden rounded-t-3xl border border-white/10 bg-[#111520] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#111520]/95 px-5 py-4 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {editingEntry ? 'Edit Entry' : 'Log Repair or Modification'}
              </h2>
              <p className="text-xs text-slate-400">
                Track cost, compare vendor quotes, parts, progress &amp; notes
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Kind Switcher */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-[#090b10] p-1">
            <button
              type="button"
              onClick={() => setKind('modification')}
              className={`rounded-xl py-2 text-xs font-bold uppercase tracking-wider transition ${
                kind === 'modification'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Modification
            </button>
            <button
              type="button"
              onClick={() => setKind('repair')}
              className={`rounded-xl py-2 text-xs font-bold uppercase tracking-wider transition ${
                kind === 'repair'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Repair / Service
            </button>
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="mod-title"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
            >
              Title *
            </label>
            <input
              id="mod-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                kind === 'modification'
                  ? 'e.g. BC Racing Coilover Install, Stage 1 Tune'
                  : 'e.g. Timing Belt & Water Pump Replacement'
              }
              className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          {/* Item Category Selector (Part / Labour / Other) */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Item Category
            </span>
            <div className="grid grid-cols-3 gap-2">
              {CATEGORY_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = category === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCategory(opt.value)}
                    aria-pressed={active}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      active
                        ? opt.activeClass
                        : 'border-white/10 bg-[#090b10] text-slate-400 hover:border-white/20 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status Selector */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Status
            </span>
            <div className="grid grid-cols-3 gap-2">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleStatusChange(opt.value)}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    status === opt.value
                      ? opt.activeClass
                      : 'border-white/10 bg-[#090b10] text-slate-400 hover:border-white/20 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Vendor / Price Quote Comparison Section (To-Do) OR Winner Picker (In-Progress / Done) */}
          {status === 'to-do' ? (
            <div className="space-y-3 rounded-2xl border border-amber-500/25 bg-amber-500/[0.04] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Scale className="h-4 w-4 text-amber-400" />
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-amber-200">
                      Compare Vendor / Garage Prices
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Add multiple quotes for this To-Do item. You&apos;ll pick the winner when it
                      moves to In-Progress or Done.
                    </p>
                  </div>
                </div>
              </div>

              {/* Existing Quotes List */}
              {sortedQuotes.length > 0 && (
                <div className="space-y-2">
                  {sortedQuotes.map((q) => {
                    const isBest = bestQuoteIds.has(q.id);
                    return (
                      <div
                        key={q.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#090b10] px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-bold text-white">{q.vendor}</span>
                            {isBest && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                                <Trophy className="h-2.5 w-2.5" />
                                Best Price
                              </span>
                            )}
                          </div>
                          {q.note && (
                            <p className="truncate text-[11px] text-slate-400">{q.note}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-amber-300">
                            {formatMoney(q.price, q.currency)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeQuote(q.id)}
                            className="rounded-lg p-1 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                            aria-label={`Remove quote from ${q.vendor}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Add New Quote Inputs */}
              <div className="space-y-2 rounded-xl border border-white/10 bg-[#090b10]/80 p-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    list="known-garages-list"
                    value={quoteVendor}
                    onChange={(e) => setQuoteVendor(e.target.value)}
                    placeholder="Vendor / Garage name"
                    aria-label="Quote vendor or garage"
                    className="rounded-xl border border-white/10 bg-[#0d111b] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-500/70"
                  />
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={quotePrice}
                    onChange={(e) => setQuotePrice(e.target.value)}
                    placeholder="Quoted price"
                    aria-label="Quoted price"
                    className="rounded-xl border border-white/10 bg-[#0d111b] px-3 py-2 text-xs font-semibold text-white placeholder-slate-500 outline-none focus:border-amber-500/70"
                  />
                </div>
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
                        addQuote();
                      }
                    }}
                    placeholder="Optional note (e.g. includes alignment, OEM parts)"
                    aria-label="Quote note"
                    className="flex-1 rounded-xl border border-white/10 bg-[#0d111b] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-500/70"
                  />
                  <button
                    type="button"
                    onClick={addQuote}
                    className="inline-flex items-center gap-1 rounded-xl bg-amber-500/20 px-3 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500 hover:text-slate-950"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Quote
                  </button>
                </div>
              </div>
            </div>
          ) : requiresWinnerChoice ? (
            <div className="space-y-2.5 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-amber-300" />
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-200">
                    Select Winning Vendor &amp; Price *
                  </h3>
                  <p className="text-[11px] text-amber-100/75">
                    Pick the vendor you chose from your saved quotes to lock in price and garage.
                  </p>
                </div>
              </div>
              <div className="space-y-1.5">
                {sortedQuotes.map((q) => {
                  const chosen = selectedQuoteId === q.id;
                  const isBest = bestQuoteIds.has(q.id);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => selectWinningQuote(q)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                        chosen
                          ? 'border-amber-400 bg-amber-500/20 text-white'
                          : 'border-white/10 bg-[#090b10] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold">{q.vendor}</span>
                          {isBest && (
                            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                              Lowest
                            </span>
                          )}
                        </div>
                        {q.note && (
                          <p className="truncate text-[11px] text-slate-400">{q.note}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-amber-300">
                          {formatMoney(q.price, q.currency)}
                        </span>
                        <CheckCircle2
                          className={`h-4 w-4 ${chosen ? 'text-amber-300' : 'text-slate-600'}`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Price / Budget, Date & Currency (always visible) */}
          <div className="space-y-3 rounded-2xl border border-white/10 bg-[#090b10]/70 p-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <label
                  htmlFor="mod-price"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
                >
                  Price / Budget
                </label>
                <input
                  id="mod-price"
                  type="number"
                  min={0}
                  step="any"
                  value={price}
                  disabled={requiresWinnerChoice}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder={
                    status === 'to-do' && lowestEstimate ? String(lowestEstimate.price) : '0'
                  }
                  className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0d111b] px-3.5 py-2 text-sm font-semibold text-white placeholder-slate-500 outline-none transition focus:border-amber-500/70 disabled:opacity-60"
                />
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="mod-date"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
                >
                  {status === 'to-do' && hasQuotes ? 'Target Date' : 'Date'}
                </label>
                <div className="relative min-w-0 overflow-hidden rounded-xl">
                  <Calendar className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="mod-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="block min-h-[38px] w-full min-w-0 max-w-full appearance-none rounded-xl border border-white/10 bg-[#0d111b] py-2 pl-9 pr-3 text-sm text-white outline-none transition focus:border-amber-500/70"
                  />
                </div>
              </div>
            </div>

            {status === 'to-do' && hasQuotes && lowestEstimate && (
              <p className="text-[11px] text-slate-400">
                Enter an optional target budget, or leave blank to use your lowest quote (
                <span className="font-semibold text-amber-300">
                  {formatMoney(lowestEstimate.price, lowestEstimate.currency)}
                </span>
                ).
              </p>
            )}

            {!requiresWinnerChoice && (
              <div>
                <label
                  htmlFor="mod-currency"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
                >
                  Currency
                </label>
                <CurrencySelect
                  id="mod-currency"
                  value={currency}
                  onChange={setCurrency}
                  compact
                />
              </div>
            )}
          </div>

          {/* Garage / Shop (only shown when not overridden by quotes) */}
          {!(status === 'to-do' && hasQuotes) && (
            <div>
              <label
                htmlFor="mod-garage"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Garage / Workshop
              </label>
              <div className="relative">
                <Store className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="mod-garage"
                  type="text"
                  list="known-garages-list"
                  value={garage}
                  disabled={requiresWinnerChoice}
                  onChange={(e) => setGarage(e.target.value)}
                  placeholder="e.g. DIY Home Garage, AutoXpress, Apex Tuning"
                  className="w-full rounded-xl border border-white/10 bg-[#090b10] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20 disabled:opacity-60"
                />
              </div>
            </div>
          )}

          <datalist id="known-garages-list">
            {knownGarages.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>

          {/* Parts Tag Input */}
          <div>
            <label
              htmlFor="mod-part-input"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
            >
              Parts Used / Needed
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="mod-part-input"
                  type="text"
                  value={partInput}
                  onChange={(e) => setPartInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      addPart();
                    }
                  }}
                  placeholder="Type a part and press Enter (e.g. Brembo Pads)"
                  className="w-full rounded-xl border border-white/10 bg-[#090b10] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-500/70"
                />
              </div>
              <button
                type="button"
                onClick={() => addPart()}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3.5 text-xs font-semibold text-white transition hover:border-amber-500/50 hover:bg-amber-500/15 hover:text-amber-200"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>

            {parts.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {parts.map((part) => (
                  <span
                    key={part}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-200"
                  >
                    {part}
                    <button
                      type="button"
                      onClick={() => removePart(part)}
                      className="rounded text-amber-300/70 hover:text-white"
                      aria-label={`Remove part ${part}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {suggestedParts.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-500">Quick add:</span>
                {suggestedParts.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => addPart(sp)}
                    className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] text-slate-400 transition hover:border-white/25 hover:text-slate-200"
                  >
                    + {sp}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Additional Notes */}
          <div>
            <label
              htmlFor="mod-notes"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400"
            >
              <StickyNote className="h-3.5 w-3.5" />
              Additional Notes
            </label>
            <textarea
              id="mod-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Torque specs, part numbers, warranty details, mechanic contact, or follow-up reminders..."
              className="w-full resize-y rounded-xl border border-white/10 bg-[#090b10] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : editingEntry ? 'Update Entry' : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
