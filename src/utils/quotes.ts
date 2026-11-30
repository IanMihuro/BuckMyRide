import type { CurrencyCode, PriceQuote } from '../types/models';
import { formatMoney } from './currency';

/**
 * Returns a Set of quote IDs that represent the lowest price within their currency
 * (only when comparing 2+ quotes in the same currency).
 */
export function findBestPriceQuoteIds(quotes: PriceQuote[]): Set<string> {
  const byCurrency = new Map<CurrencyCode, PriceQuote[]>();
  for (const q of quotes) {
    const list = byCurrency.get(q.currency) ?? [];
    list.push(q);
    byCurrency.set(q.currency, list);
  }

  const bestIds = new Set<string>();
  for (const group of byCurrency.values()) {
    if (group.length < 2) continue;
    let minPrice = Infinity;
    for (const q of group) {
      if (q.price < minPrice) minPrice = q.price;
    }
    for (const q of group) {
      if (q.price === minPrice) bestIds.add(q.id);
    }
  }

  return bestIds;
}

/**
 * Sorts quotes by currency and ascending price so cheapest options appear first.
 */
export function sortQuotes(quotes: PriceQuote[]): PriceQuote[] {
  return [...quotes].sort(
    (a, b) => a.currency.localeCompare(b.currency) || a.price - b.price
  );
}

/**
 * Formats a concise header label for comparing quotes on a To-Do item.
 * - Same currency: "$420 – $580" (or "$420" if 1 quote or equal)
 * - Mixed currencies: "3 quotes"
 */
export function formatQuoteRange(quotes: PriceQuote[]): {
  primary: string;
  sublabel: string;
} | null {
  if (quotes.length === 0) return null;

  const currencies = new Set(quotes.map((q) => q.currency));
  if (currencies.size === 1) {
    const currency = quotes[0].currency;
    const prices = quotes.map((q) => q.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return {
      primary:
        min === max
          ? formatMoney(min, currency)
          : `${formatMoney(min, currency)} – ${formatMoney(max, currency)}`,
      sublabel: `${quotes.length} ${quotes.length === 1 ? 'quote' : 'quotes'} · ${currency}`,
    };
  }

  const sorted = sortQuotes(quotes);
  return {
    primary: `${quotes.length} quotes`,
    sublabel: `e.g. ${formatMoney(sorted[0].price, sorted[0].currency)}`,
  };
}

/**
 * Picks the lowest-priced quote (preferring fallbackCurrency when present) to use
 * as the estimated entry price while the item is still in To-Do status.
 */
export function getLowestQuoteEstimate(
  quotes: PriceQuote[],
  preferredCurrency: CurrencyCode
): { price: number; currency: CurrencyCode } | null {
  if (quotes.length === 0) return null;
  const preferredGroup = quotes.filter((q) => q.currency === preferredCurrency);
  const pool = preferredGroup.length > 0 ? preferredGroup : quotes;
  const cheapest = pool.reduce((best, cur) => (cur.price < best.price ? cur : best), pool[0]);
  return { price: cheapest.price, currency: cheapest.currency };
}
