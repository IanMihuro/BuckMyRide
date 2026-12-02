import { ArrowLeft, Car, Edit3, Plus, Trash2, Wrench } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ModEntry, ModFilterState, ModStatus, PriceQuote, Vehicle } from '../../types/models';
import { summarizeSpendByCurrency } from '../../utils/currency';
import {
  DEFAULT_FILTER_STATE,
  filterAndSortEntries,
  getUniqueGarages,
  getUniqueParts,
} from '../../utils/filters';
import { FilterBar } from './FilterBar';
import { ModCard } from './ModCard';
import { ModDetailModal } from './ModDetailModal';

interface VehicleDetailViewProps {
  vehicle: Vehicle;
  entries: ModEntry[];
  knownGarages: string[];
  onBack: () => void;
  onEditVehicle: () => void;
  onRemoveVehicle: () => void;
  onAddEntry: () => void;
  onEditEntry: (entry: ModEntry) => void;
  onDeleteEntry: (entry: ModEntry) => void;
  onStatusChange: (entry: ModEntry, status: ModStatus) => Promise<void>;
  onRequestSelectQuote: (entry: ModEntry, targetStatus: Exclude<ModStatus, 'to-do'>) => void;
  onUpdateQuotes: (entry: ModEntry, quotes: PriceQuote[]) => Promise<void>;
  onSaveNotes: (entry: ModEntry, notes: string) => Promise<void>;
}

export function VehicleDetailView({
  vehicle,
  entries,
  knownGarages,
  onBack,
  onEditVehicle,
  onRemoveVehicle,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
  onStatusChange,
  onRequestSelectQuote,
  onUpdateQuotes,
  onSaveNotes,
}: VehicleDetailViewProps) {
  const [filters, setFilters] = useState<ModFilterState>(DEFAULT_FILTER_STATE);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);

  const selectedEntry = useMemo(
    () => (selectedEntryId ? entries.find((e) => e.id === selectedEntryId) ?? null : null),
    [entries, selectedEntryId]
  );

  const filteredEntries = useMemo(
    () => filterAndSortEntries(entries, filters),
    [entries, filters]
  );

  const garages = useMemo(() => getUniqueGarages(entries), [entries]);
  const parts = useMemo(() => getUniqueParts(entries), [entries]);

  const statusCounts = useMemo(
    () => ({
      all: entries.length,
      'to-do': entries.filter((e) => e.status === 'to-do').length,
      'in-progress': entries.filter((e) => e.status === 'in-progress').length,
      done: entries.filter((e) => e.status === 'done').length,
    }),
    [entries]
  );

  const totalSpend = useMemo(() => summarizeSpendByCurrency(entries), [entries]);
  const filteredSpend = useMemo(() => summarizeSpendByCurrency(filteredEntries), [filteredEntries]);
  const completionPct =
    entries.length > 0 ? Math.round((statusCounts.done / entries.length) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Back button */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-xl px-2 py-1 text-sm font-semibold text-slate-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Garage
      </button>

      {/* Vehicle Background Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#111520] shadow-2xl">
        <div className="relative min-h-[230px] sm:min-h-[260px]">
          {vehicle.imageDataUrl ? (
            <img
              src={vehicle.imageDataUrl}
              alt={vehicle.name}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-800 via-[#151c2c] to-[#090b10]">
              <Car className="h-28 w-28 text-amber-400/20" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d111a] via-[#0d111a]/65 to-black/35" />

          {/* Top Controls */}
          <div className="relative z-10 flex items-center justify-between p-4 sm:p-5">
            <span className="rounded-xl bg-black/60 px-3 py-1 text-xs font-bold text-amber-300 backdrop-blur">
              {vehicle.year} {vehicle.make}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onEditVehicle}
                className="inline-flex items-center gap-1.5 rounded-xl bg-black/60 px-3 py-2 text-xs font-semibold text-slate-200 backdrop-blur transition hover:bg-black/85 hover:text-amber-300"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Ride
              </button>
              <button
                type="button"
                onClick={onRemoveVehicle}
                className="inline-flex items-center gap-1.5 rounded-xl bg-black/60 px-3 py-2 text-xs font-semibold text-rose-300 backdrop-blur transition hover:bg-rose-600 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Remove</span>
              </button>
            </div>
          </div>

          {/* Bottom Vehicle Title & Primary Action */}
          <div className="relative z-10 flex flex-col gap-4 px-4 pb-5 pt-10 sm:flex-row sm:items-end sm:justify-between sm:px-6">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {vehicle.name}
              </h2>
              <p className="mt-0.5 text-sm font-medium text-slate-300">
                {vehicle.year} {vehicle.make} {vehicle.model}
              </p>
            </div>

            <button
              type="button"
              onClick={onAddEntry}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/25 transition hover:bg-amber-400 active:scale-[0.98]"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              Add Repair / Mod
            </button>
          </div>
        </div>

        {/* Summary & Progress Strip */}
        <div className="grid grid-cols-1 gap-4 border-t border-white/10 bg-[#0d111a]/95 p-4 sm:grid-cols-3 sm:px-6">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Total Vehicle Spend
            </span>
            <div className="mt-1 flex flex-wrap gap-x-2.5 text-base font-extrabold text-amber-300">
              {totalSpend.length > 0 ? (
                totalSpend.map((s) => <span key={s.currency}>{s.formatted}</span>)
              ) : (
                <span className="text-slate-500">No spend logged</span>
              )}
            </div>
          </div>

          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Build Progress
            </span>
            <div className="mt-1.5 flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <span className="text-xs font-bold text-slate-200">{completionPct}%</span>
            </div>
          </div>

          <div className="sm:text-right">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Showing Entries
            </span>
            <p className="mt-1 text-sm font-semibold text-slate-200">
              {filteredEntries.length} of {entries.length}
              {filteredEntries.length !== entries.length && filteredSpend.length > 0 && (
                <span className="ml-2 text-xs text-amber-300">
                  ({filteredSpend.map((s) => s.formatted).join(' · ')})
                </span>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <FilterBar
        filters={filters}
        onChange={setFilters}
        garages={garages}
        parts={parts}
        statusCounts={statusCounts}
      />

      {/* Saved Entries List */}
      {entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#111520]/60 px-6 py-14 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400">
            <Wrench className="h-7 w-7" />
          </div>
          <h3 className="text-base font-bold text-white">No repairs or mods yet</h3>
          <p className="mt-1 max-w-sm text-sm text-slate-400">
            Start building your log for {vehicle.name}. Track prices in USD, KES or other
            currencies, parts, garages, notes, and status.
          </p>
          <button
            type="button"
            onClick={onAddEntry}
            className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Log First Repair / Mod
          </button>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-[#111520] px-6 py-12 text-center">
          <p className="text-sm font-semibold text-slate-200">
            No entries match your current filters.
          </p>
          <button
            type="button"
            onClick={() => setFilters(DEFAULT_FILTER_STATE)}
            className="mt-3 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-amber-300 hover:bg-white/15"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEntries.map((entry) => (
            <ModCard
              key={entry.id}
              entry={entry}
              knownGarages={knownGarages}
              onSelect={(selected) => setSelectedEntryId(selected.id)}
              onStatusChange={onStatusChange}
              onRequestSelectQuote={onRequestSelectQuote}
              onUpdateQuotes={onUpdateQuotes}
              onSaveNotes={onSaveNotes}
              onEdit={onEditEntry}
              onDelete={onDeleteEntry}
            />
          ))}
        </div>
      )}

      <ModDetailModal
        entry={selectedEntry}
        onClose={() => setSelectedEntryId(null)}
        onEdit={onEditEntry}
        onDelete={onDeleteEntry}
        onStatusChange={onStatusChange}
        onRequestSelectQuote={onRequestSelectQuote}
      />
    </div>
  );
}
