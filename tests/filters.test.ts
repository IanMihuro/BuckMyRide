import { describe, expect, it } from 'vitest';
import type { ModEntry } from '../src/types/models';
import { formatMoney, summarizeSpendByCurrency } from '../src/utils/currency';
import {
  DEFAULT_FILTER_STATE,
  filterAndSortEntries,
  getUniqueGarages,
} from '../src/utils/filters';
import { findBestPriceQuoteIds, formatQuoteRange } from '../src/utils/quotes';

const SAMPLE_ENTRIES: ModEntry[] = [
  {
    id: '1',
    vehicleId: 'v1',
    userId: 'u1',
    title: 'Coilover Suspension',
    kind: 'modification',
    category: 'part',
    status: 'done',
    price: 1150,
    currency: 'USD',
    garage: 'Apex Motorsport',
    parts: ['BC Racing Coilovers', 'Sway Bar Links'],
    notes: 'Lowered 1.2 inches',
    date: '2026-10-15',
    quotes: [],
    selectedQuoteId: null,
    createdAt: '2026-10-15T10:00:00Z',
    updatedAt: '2026-10-15T10:00:00Z',
  },
  {
    id: '2',
    vehicleId: 'v1',
    userId: 'u1',
    title: 'Major 100k Service',
    kind: 'repair',
    category: 'labour',
    status: 'in-progress',
    price: 38000,
    currency: 'KES',
    garage: 'Westlands Auto Garage',
    parts: ['NGK Spark Plugs', 'Synthetic Oil', 'Oil Filter'],
    notes: 'Waiting on cabin filter',
    date: '2026-11-20',
    quotes: [],
    selectedQuoteId: null,
    createdAt: '2026-11-20T10:00:00Z',
    updatedAt: '2026-11-20T10:00:00Z',
  },
  {
    id: '3',
    vehicleId: 'v1',
    userId: 'u1',
    title: 'Brake Upgrade',
    kind: 'modification',
    category: 'other',
    status: 'to-do',
    price: 450,
    currency: 'USD',
    garage: 'DIY Home Garage',
    parts: ['Brembo Pads', 'Braided Brake Lines'],
    notes: 'Order stainless lines',
    date: '2026-11-25',
    quotes: [
      { id: 'q1', vendor: 'Trackside Brakes', price: 450, currency: 'USD' },
      { id: 'q2', vendor: 'SpeedShop Pro', price: 590, currency: 'USD' },
    ],
    selectedQuoteId: null,
    createdAt: '2026-11-25T10:00:00Z',
    updatedAt: '2026-11-25T10:00:00Z',
  },
];

describe('filterAndSortEntries', () => {
  it('filters by price range', () => {
    const res = filterAndSortEntries(SAMPLE_ENTRIES, {
      ...DEFAULT_FILTER_STATE,
      minPrice: '400',
      maxPrice: '1200',
    });
    expect(res.map((e) => e.id)).toEqual(['3', '1']);
  });

  it('filters by garage name (case-insensitive)', () => {
    const res = filterAndSortEntries(SAMPLE_ENTRIES, {
      ...DEFAULT_FILTER_STATE,
      garage: 'westlands',
    });
    expect(res.map((e) => e.id)).toEqual(['2']);
  });

  it('filters by parts', () => {
    const res = filterAndSortEntries(SAMPLE_ENTRIES, {
      ...DEFAULT_FILTER_STATE,
      partQuery: 'brembo',
    });
    expect(res.map((e) => e.id)).toEqual(['3']);
  });

  it('filters by status and sorts by price ascending', () => {
    const res = filterAndSortEntries(SAMPLE_ENTRIES, {
      ...DEFAULT_FILTER_STATE,
      currency: 'USD',
      sortBy: 'price-asc',
    });
    expect(res.map((e) => e.id)).toEqual(['3', '1']);
  });
  it('matches quoted vendor garages and includes them in unique garages', () => {
    const res = filterAndSortEntries(SAMPLE_ENTRIES, {
      ...DEFAULT_FILTER_STATE,
      garage: 'speedshop',
    });
    expect(res.map((e) => e.id)).toEqual(['3']);
    expect(getUniqueGarages(SAMPLE_ENTRIES)).toContain('SpeedShop Pro');
  });

  it('filters by item category (part, labour, other)', () => {
    const partsOnly = filterAndSortEntries(SAMPLE_ENTRIES, {
      ...DEFAULT_FILTER_STATE,
      category: 'part',
    });
    expect(partsOnly.map((e) => e.id)).toEqual(['1']);

    const labourOnly = filterAndSortEntries(SAMPLE_ENTRIES, {
      ...DEFAULT_FILTER_STATE,
      category: 'labour',
    });
    expect(labourOnly.map((e) => e.id)).toEqual(['2']);

    const otherOnly = filterAndSortEntries(SAMPLE_ENTRIES, {
      ...DEFAULT_FILTER_STATE,
      category: 'other',
    });
    expect(otherOnly.map((e) => e.id)).toEqual(['3']);
  });
});

describe('quote comparison utilities', () => {
  it('identifies lowest price quote and formats single-currency ranges', () => {
    const quotes = SAMPLE_ENTRIES[2].quotes;
    const best = findBestPriceQuoteIds(quotes);
    expect(best.has('q1')).toBe(true);
    expect(best.has('q2')).toBe(false);

    expect(formatQuoteRange(quotes)).toEqual({
      primary: '$450 – $590',
      sublabel: '2 quotes · USD',
    });
  });
});

describe('currency formatting & summaries', () => {
  it('formats USD, KES, GBP, and EUR clearly', () => {
    expect(formatMoney(450, 'USD')).toBe('$450');
    expect(formatMoney(450.5, 'USD')).toBe('$450.50');
    expect(formatMoney(38000, 'KES')).toBe('KSh 38,000');
    expect(formatMoney(299, 'GBP')).toBe('£299');
    expect(formatMoney(199.99, 'EUR')).toBe('€199.99');
  });

  it('groups multi-currency totals with USD & KES first', () => {
    const summary = summarizeSpendByCurrency(SAMPLE_ENTRIES);
    expect(summary).toEqual([
      { currency: 'USD', total: 1600, formatted: '$1,600' },
      { currency: 'KES', total: 38000, formatted: 'KSh 38,000' },
    ]);
  });
});
