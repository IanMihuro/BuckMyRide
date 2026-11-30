import { FEATURED_CURRENCIES, OTHER_CURRENCIES } from '../../utils/currency';
import type { CurrencyCode } from '../../types/models';

interface CurrencySelectProps {
  value: CurrencyCode;
  onChange: (code: CurrencyCode) => void;
  showQuickPills?: boolean;
  id?: string;
  compact?: boolean;
}

export function CurrencySelect({
  value,
  onChange,
  showQuickPills = true,
  id,
  compact = false,
}: CurrencySelectProps) {
  return (
    <div className="space-y-2">
      {showQuickPills && (
        <div className="flex flex-wrap gap-1.5">
          {FEATURED_CURRENCIES.map((cur) => {
            const active = value === cur.code;
            return (
              <button
                key={cur.code}
                type="button"
                onClick={() => onChange(cur.code)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  active
                    ? 'border-amber-400/70 bg-amber-500/20 text-amber-200 shadow-sm shadow-amber-500/10'
                    : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20 hover:text-white'
                }`}
              >
                <span className="font-mono text-amber-400">{cur.symbol}</span>
                <span>{cur.code}</span>
              </button>
            );
          })}
          {(['GBP', 'EUR'] as CurrencyCode[]).map((code) => {
            const cur = OTHER_CURRENCIES.find((c) => c.code === code)!;
            const active = value === cur.code;
            return (
              <button
                key={cur.code}
                type="button"
                onClick={() => onChange(cur.code)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition ${
                  active
                    ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                    : 'border-white/10 bg-white/[0.02] text-slate-400 hover:border-white/20 hover:text-slate-200'
                }`}
              >
                <span>{cur.symbol}</span>
                <span>{cur.code}</span>
              </button>
            );
          })}
        </div>
      )}

      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as CurrencyCode)}
        className={`w-full rounded-xl border border-white/10 bg-[#0d111b] text-slate-100 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20 ${
          compact ? 'px-2.5 py-2 text-sm' : 'px-3.5 py-2.5 text-sm'
        }`}
      >
        <optgroup label="Featured Currencies">
          {FEATURED_CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} ({c.symbol}) — {c.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="Major Currencies">
          {OTHER_CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} ({c.symbol}) — {c.name}
            </option>
          ))}
        </optgroup>
      </select>
    </div>
  );
}
