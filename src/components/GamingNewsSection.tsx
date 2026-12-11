import { ArrowUpRight, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  type GamingNewsItem,
  formatRelativeNewsTime,
} from '../utils/gamingNewsParser';

const TICKER_INTERVAL_MS = 5000;

export function GamingNewsLogo({
  className = 'h-5 w-5',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Clean geometric broadsheet / editorial wire emblem */}
      <rect
        x="3"
        y="4"
        width="14.5"
        height="16"
        rx="2.6"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M17.5 8.5H19.4C20.28 8.5 21 9.22 21 10.1V17.4C21 18.84 19.84 20 18.4 20H16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      {/* Crisp masthead block */}
      <rect x="6" y="7.2" width="8.5" height="3.2" rx="0.9" fill="currentColor" />
      {/* Editorial text strokes */}
      <path
        d="M6.2 13.4H14.3M6.2 16.4H11.6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity="0.82"
      />
    </svg>
  );
}

interface GamingNewsSectionProps {
  items: GamingNewsItem[];
  countryName?: string;
  loading: boolean;
  error: string | null;
  customizeMode: boolean;
  feedOpen: boolean;
  onOpenFeed: () => void;
  onRetry: () => void;
}

export function GamingNewsSection({
  items,
  countryName,
  loading,
  error,
  customizeMode,
  feedOpen,
  onOpenFeed,
  onRetry,
}: GamingNewsSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // Keep index safely inside items bounds when refreshed
  useEffect(() => {
    if (items.length === 0) {
      setActiveIndex(0);
      return;
    }
    setActiveIndex((prev) => (prev >= items.length ? 0 : prev));
  }, [items.length]);

  // Rotate one headline every 5 seconds unless hovered/focused/feed open/customizing
  useEffect(() => {
    if (items.length <= 1 || paused || feedOpen || customizeMode) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, TICKER_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [items.length, paused, feedOpen, customizeMode]);

  const currentItem = items[activeIndex] ?? null;

  const handleOpenClick = () => {
    if (customizeMode) return;
    if (error && items.length === 0) {
      onRetry();
      return;
    }
    onOpenFeed();
  };

  return (
    <div
      data-testid="gaming-news-ticker"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="pointer-events-auto relative w-[min(430px,calc(100vw-130px))] sm:w-[430px]"
    >
      <button
        type="button"
        data-testid="gaming-news-ticker-button"
        onClick={handleOpenClick}
        aria-label={
          currentItem
            ? `Gaming news: ${currentItem.oneLiner}. Open full gaming news feed`
            : 'Open gaming news feed'
        }
        aria-expanded={feedOpen}
        title="Open Gaming World news feed"
        className="group relative flex h-[54px] w-full items-center gap-3 overflow-hidden rounded-full border border-white/[0.19] bg-[#13151b]/78 px-2.5 pr-3 text-left text-neutral-100 shadow-[0_14px_38px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-2xl transition-all duration-200 hover:border-white/35 hover:bg-[#191c24]/88 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
      >
        {/* Circular News Emblem — unified monochrome obsidian & white */}
        <span
          data-testid="gaming-news-logo"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.14] bg-white/[0.1] text-white transition-all duration-200 group-hover:bg-white group-hover:text-[#0b0c0f]"
        >
          <GamingNewsLogo className="h-[18px] w-[18px]" />
        </span>

        {/* Fixed-size single-story headline slot */}
        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="h-[19px] overflow-hidden">
            {currentItem ? (
              <p
                key={currentItem.id}
                data-testid="gaming-news-headline"
                data-news-id={currentItem.id}
                className="gaming-ticker-enter truncate text-[13px] font-medium leading-[19px] tracking-[-0.005em] text-white"
              >
                {currentItem.oneLiner}
              </p>
            ) : loading ? (
              <div className="mt-1 h-3 w-56 max-w-full animate-pulse rounded-full bg-white/15" />
            ) : error ? (
              <p className="flex items-center gap-1.5 truncate text-[12.5px] font-medium leading-[19px] text-neutral-200">
                <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Couldn&apos;t load news — click to retry</span>
              </p>
            ) : (
              <p className="truncate text-[13px] font-medium leading-[19px] text-neutral-200">
                Latest headlines from the gaming world
              </p>
            )}
          </div>

          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] leading-none text-neutral-400">
            {currentItem ? (
              <>
                <span className="truncate font-medium text-neutral-300">
                  {currentItem.source}
                </span>
                {currentItem.region === 'local' && countryName && (
                  <>
                    <span aria-hidden="true" className="text-neutral-500">
                      ·
                    </span>
                    <span className="shrink-0 font-medium text-neutral-200">
                      {countryName}
                    </span>
                  </>
                )}
                <span aria-hidden="true" className="text-neutral-500">
                  ·
                </span>
                <span className="shrink-0 font-mono text-[10px] text-neutral-400 tabular-nums">
                  {formatRelativeNewsTime(currentItem.publishedAt)}
                </span>
              </>
            ) : (
              <span>Gaming World</span>
            )}
          </div>
        </div>

        {/* Clean circular open affordance */}
        <span
          aria-hidden="true"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-neutral-300 transition-all duration-200 group-hover:bg-white/16 group-hover:text-white"
        >
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </button>
    </div>
  );
}
