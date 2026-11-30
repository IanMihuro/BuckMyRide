import type { CurrencyCode, ModEntry } from '../types/models';

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  name: string;
  featured?: boolean;
  zeroDecimal?: boolean;
}

export const CURRENCIES: CurrencyMeta[] = [
  // Highlighted currencies
  { code: 'USD', symbol: '$', name: 'US Dollar', featured: true },
  { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling', featured: true, zeroDecimal: true },
  // Major global & regional currencies
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', zeroDecimal: true },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand' },
  { code: 'UGX', symbol: 'USh', name: 'Ugandan Shilling', zeroDecimal: true },
  { code: 'TZS', symbol: 'TSh', name: 'Tanzanian Shilling', zeroDecimal: true },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira' },
  { code: 'AED', symbol: 'AED', name: 'UAE Dirham' },
];

export const FEATURED_CURRENCIES = CURRENCIES.filter((c) => c.featured);
export const OTHER_CURRENCIES = CURRENCIES.filter((c) => !c.featured);

const CURRENCY_MAP = new Map<CurrencyCode, CurrencyMeta>(
  CURRENCIES.map((c) => [c.code, c])
);

export function getCurrencyMeta(code: CurrencyCode): CurrencyMeta {
  return CURRENCY_MAP.get(code) ?? CURRENCIES[0];
}

export function formatMoney(amount: number, currencyCode: CurrencyCode): string {
  const meta = getCurrencyMeta(currencyCode);
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const hasFraction = !meta.zeroDecimal && Math.abs(safeAmount % 1) > 0.001;

  const formattedNum = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: meta.zeroDecimal ? 0 : 2,
  }).format(safeAmount);

  const needsSpace = meta.symbol.length > 1 && !meta.symbol.endsWith('$');
  return needsSpace ? `${meta.symbol} ${formattedNum}` : `${meta.symbol}${formattedNum}`;
}

export interface CurrencyTotal {
  currency: CurrencyCode;
  total: number;
  formatted: string;
}

/**
 * Groups spend totals by currency (USD & KES shown first when present).
 */
export function summarizeSpendByCurrency(entries: ModEntry[]): CurrencyTotal[] {
  const totals = new Map<CurrencyCode, number>();

  for (const entry of entries) {
    const prev = totals.get(entry.currency) ?? 0;
    totals.set(entry.currency, prev + (Number.isFinite(entry.price) ? entry.price : 0));
  }

  const order: CurrencyCode[] = CURRENCIES.map((c) => c.code);

  return Array.from(totals.entries())
    .sort(([a], [b]) => order.indexOf(a) - order.indexOf(b))
    .map(([currency, total]) => ({
      currency,
      total,
      formatted: formatMoney(total, currency),
    }));
}
