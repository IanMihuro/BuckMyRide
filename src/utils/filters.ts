import type { ModEntry, ModFilterState } from '../types/models';

export const DEFAULT_FILTER_STATE: ModFilterState = {
  status: 'all',
  kind: 'all',
  category: 'all',
  minPrice: '',
  maxPrice: '',
  currency: 'all',
  garage: '',
  partQuery: '',
  searchQuery: '',
  sortBy: 'date-desc',
};

export function filterAndSortEntries(
  entries: ModEntry[],
  filters: ModFilterState
): ModEntry[] {
  const minVal = filters.minPrice.trim() !== '' ? Number(filters.minPrice) : null;
  const maxVal = filters.maxPrice.trim() !== '' ? Number(filters.maxPrice) : null;
  const garageNorm = filters.garage.trim().toLowerCase();
  const partNorm = filters.partQuery.trim().toLowerCase();
  const searchNorm = filters.searchQuery.trim().toLowerCase();

  const filtered = entries.filter((entry) => {
    if (filters.status !== 'all' && entry.status !== filters.status) {
      return false;
    }

    if (filters.kind !== 'all' && entry.kind !== filters.kind) {
      return false;
    }

    if (filters.category !== 'all' && (entry.category ?? 'other') !== filters.category) {
      return false;
    }

    if (filters.currency !== 'all') {
      const matchesPrimary = entry.currency === filters.currency;
      const matchesQuote =
        entry.status === 'to-do' &&
        (entry.quotes ?? []).some((q) => q.currency === filters.currency);
      if (!matchesPrimary && !matchesQuote) {
        return false;
      }
    }

    if (minVal !== null && !Number.isNaN(minVal)) {
      const quotePrices =
        entry.status === 'to-do' && (entry.quotes ?? []).length > 0
          ? entry.quotes.map((q) => q.price)
          : [entry.price];
      if (!quotePrices.some((p) => p >= minVal)) {
        return false;
      }
    }

    if (maxVal !== null && !Number.isNaN(maxVal)) {
      const quotePrices =
        entry.status === 'to-do' && (entry.quotes ?? []).length > 0
          ? entry.quotes.map((q) => q.price)
          : [entry.price];
      if (!quotePrices.some((p) => p <= maxVal)) {
        return false;
      }
    }

    if (garageNorm !== '') {
      const matchesGarage = entry.garage.toLowerCase().includes(garageNorm);
      const matchesQuoteVendor = (entry.quotes ?? []).some((q) =>
        q.vendor.toLowerCase().includes(garageNorm)
      );
      if (!matchesGarage && !matchesQuoteVendor) {
        return false;
      }
    }

    if (partNorm !== '') {
      const hasMatchingPart = entry.parts.some((p) =>
        p.toLowerCase().includes(partNorm)
      );
      if (!hasMatchingPart) {
        return false;
      }
    }

    if (searchNorm !== '') {
      const haystack = [
        entry.title,
        entry.category ?? 'other',
        entry.garage,
        entry.notes,
        ...entry.parts,
        ...(entry.quotes ?? []).flatMap((q) => [q.vendor, q.note ?? '']),
      ]
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(searchNorm)) {
        return false;
      }
    }

    return true;
  });

  return filtered.sort((a, b) => {
    switch (filters.sortBy) {
      case 'date-asc':
        return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
      case 'price-desc':
        return b.price - a.price;
      case 'price-asc':
        return a.price - b.price;
      case 'date-desc':
      default:
        return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
    }
  });
}

export function getUniqueGarages(entries: ModEntry[]): string[] {
  const seen = new Map<string, string>();
  const addName = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, trimmed);
    }
  };

  for (const entry of entries) {
    addName(entry.garage);
    for (const quote of entry.quotes ?? []) {
      addName(quote.vendor);
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
}

export function getUniqueParts(entries: ModEntry[]): string[] {
  const seen = new Map<string, string>();
  for (const entry of entries) {
    for (const part of entry.parts) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, trimmed);
      }
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
}

export function countActiveFilters(filters: ModFilterState): number {
  let count = 0;
  if (filters.status !== 'all') count++;
  if (filters.kind !== 'all') count++;
  if (filters.category !== 'all') count++;
  if (filters.currency !== 'all') count++;
  if (filters.minPrice.trim() !== '' || filters.maxPrice.trim() !== '') count++;
  if (filters.garage.trim() !== '') count++;
  if (filters.partQuery.trim() !== '') count++;
  if (filters.searchQuery.trim() !== '') count++;
  return count;
}
