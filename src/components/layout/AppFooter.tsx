import { ArrowUp, Code2, ExternalLink } from 'lucide-react';

interface AppFooterProps {
  showBackToTop?: boolean;
}

const PORTFOLIO_URL = 'https://ianmihuro.github.io/karega_dev/';

export function AppFooter({ showBackToTop = true }: AppFooterProps) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="mt-auto border-t border-white/10 bg-[#090b10]/60">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-slate-400 sm:px-6">
        <div className="flex items-center gap-2">
          <Code2 className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            &copy; {new Date().getFullYear()} BuckMyRide &middot; Built by{' '}
            <a
              href={PORTFOLIO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-slate-200 underline decoration-amber-400/50 underline-offset-4 transition hover:text-amber-300 hover:decoration-amber-300"
            >
              Ian Karega Mihuro
            </a>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={PORTFOLIO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] font-semibold text-slate-200 transition hover:border-amber-500/40 hover:bg-amber-500/10 hover:text-amber-300"
          >
            <span>karega_dev</span>
            <ExternalLink className="h-3 w-3" />
          </a>

          {showBackToTop && (
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] font-semibold text-slate-300 transition hover:border-white/25 hover:text-white"
            >
              <span>Back to top</span>
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
