import { Filter, RotateCcw, Search, SlidersHorizontal, Store, Tag, X } from 'lucide-react';
import { useState } from 'react';
import type {
  CurrencyCode,
  EntryCategory,
  EntryKind,
  ModFilterState,
  ModStatus,
  SortOption,
} from '../../types/models';
import { CURRENCIES } from '../../utils/currency';
import { countActiveFilters, DEFAULT_FILTER_STATE } from '../../utils/filters';

interface FilterBarProps {
  filters: ModFilterState;
  onChange: (next: ModFilterState) => void;
  garages: string[];
  parts: string[];
  statusCounts: Record<ModStatus | 'all', number>;
}

const STATUS_TABS: { value: ModStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'to-do', label: 'To-Do' },
  { value: 'in-progress', label: 'In-Progress' },
  { value: 'done', label: 'Done' },
];

export function FilterBar({
  filters,
  onChange,
  garages,
  parts,
  statusCounts,
}: FilterBarProps) {
  const [expanded, setExpanded] = useState(false);
  const activeCount = countActiveFilters(filters);

  const patch = (partial: Partial<ModFilterState>) => {
    onChange({ ...filters, ...partial });
  };

  return (
    <div className="space-y-3 rounded-3xl border border-white/10 bg-[#111520] p-4 shadow-lg">
      {/* Status Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {STATUS_TABS.map((tab) => {
          const active = filters.status === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => patch({ status: tab.value })}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                  active ? 'bg-slate-950/20 text-slate-950' : 'bg-white/10 text-slate-400'
                }`}
              >
                {statusCounts[tab.value]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search + Filter Toggle Row */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={filters.searchQuery}
            onChange={(e) => patch({ searchQuery: e.target.value })}
            placeholder="Search title, garage, parts, or notes..."
            className="w-full rounded-xl border border-white/10 bg-[#090b10] py-2.5 pl-10 pr-9 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-500/70"
          />
          {filters.searchQuery && (
            <button
              type="button"
              onClick={() => patch({ searchQuery: '' })}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-white"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition sm:flex-none ${
              expanded || activeCount > 0
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                : 'border-white/10 bg-[#090b10] text-slate-300 hover:border-white/20 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Price · Garage · Parts</span>
            {activeCount > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                {activeCount}
              </span>
            )}
          </button>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={() => onChange({ ...DEFAULT_FILTER_STATE, sortBy: filters.sortBy })}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#090b10] px-3 py-2.5 text-xs font-semibold text-slate-300 transition hover:border-rose-500/40 hover:text-rose-300"
              title="Reset all filters"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Detailed Filters Panel */}
      {expanded && (
        <div className="space-y-4 border-t border-white/10 pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* Price Min / Max */}
            <div className="sm:col-span-2 lg:col-span-2">
              <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <Filter className="h-3 w-3 text-amber-400" />
                Price Range &amp; Currency
              </label>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={0}
                  value={filters.minPrice}
                  onChange={(e) => patch({ minPrice: e.target.value })}
                  placeholder="Min price"
                  aria-label="Minimum price"
                  className="rounded-xl border border-white/10 bg-[#090b10] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-500/70"
                />
                <input
                  type="number"
                  min={0}
                  value={filters.maxPrice}
                  onChange={(e) => patch({ maxPrice: e.target.value })}
                  placeholder="Max price"
                  aria-label="Maximum price"
                  className="rounded-xl border border-white/10 bg-[#090b10] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-500/70"
                />
                <select
                  value={filters.currency}
                  onChange={(e) =>
                    patch({ currency: e.target.value as CurrencyCode | 'all' })
                  }
                  aria-label="Filter by currency"
                  className="rounded-xl border border-white/10 bg-[#090b10] px-2.5 py-2 text-xs text-white outline-none focus:border-amber-500/70"
                >
                  <option value="all">All Currencies</option>
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Garage Filter */}
            <div>
              <label
                htmlFor="filter-garage"
                className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400"
              >
                <Store className="h-3 w-3 text-amber-400" />
                Garage
              </label>
              <input
                id="filter-garage"
                type="text"
                list="filter-garages-options"
                value={filters.garage}
                onChange={(e) => patch({ garage: e.target.value })}
                placeholder="Any garage..."
                className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-500/70"
              />
              <datalist id="filter-garages-options">
                {garages.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>

            {/* Parts Filter */}
            <div>
              <label
                htmlFor="filter-parts"
                className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400"
              >
                <Tag className="h-3 w-3 text-amber-400" />
                Parts
              </label>
              <input
                id="filter-parts"
                type="text"
                list="filter-parts-options"
                value={filters.partQuery}
                onChange={(e) => patch({ partQuery: e.target.value })}
                placeholder="Filter by part name..."
                className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-500/70"
              />
              <datalist id="filter-parts-options">
                {parts.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Quick-pick chips for existing garages & parts */}
          {(garages.length > 0 || parts.length > 0) && (
            <div className="flex flex-wrap gap-4 border-t border-white/5 pt-3">
              {garages.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-500">Garages:</span>
                  {garages.slice(0, 6).map((g) => {
                    const active = filters.garage.toLowerCase() === g.toLowerCase();
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => patch({ garage: active ? '' : g })}
                        className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                          active
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              )}

              {parts.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-500">Parts:</span>
                  {parts.slice(0, 8).map((p) => {
                    const active = filters.partQuery.toLowerCase() === p.toLowerCase();
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => patch({ partQuery: active ? '' : p })}
                        className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                          active
                            ? 'bg-sky-500 text-slate-950'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Type, Category & Sort Row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/5 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                {(['all', 'modification', 'repair'] as (EntryKind | 'all')[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => patch({ kind: k })}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition ${
                      filters.kind === k
                        ? 'bg-white/15 text-white'
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                    }`}
                  >
                    {k === 'all' ? 'All Types' : `${k}s`}
                  </button>
                ))}
              </div>

              <span className="hidden h-4 w-px bg-white/10 sm:inline-block" aria-hidden="true" />

              <div className="flex items-center gap-1">
                {(['all', 'part', 'labour', 'other'] as (EntryCategory | 'all')[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => patch({ category: cat })}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition ${
                      filters.category === cat
                        ? 'bg-violet-500/25 text-violet-200'
                        : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                    }`}
                  >
                    {cat === 'all' ? 'All Items' : cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="filter-sort" className="text-xs text-slate-400">
                Sort:
              </label>
              <select
                id="filter-sort"
                value={filters.sortBy}
                onChange={(e) => patch({ sortBy: e.target.value as SortOption })}
                className="rounded-xl border border-white/10 bg-[#090b10] px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-500/70"
              >
                <option value="date-desc">Newest First</option>
                <option value="date-asc">Oldest First</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="price-asc">Price: Low to High</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
