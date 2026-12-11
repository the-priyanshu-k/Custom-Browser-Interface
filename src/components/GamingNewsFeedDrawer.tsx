import {
  ArrowUpRight,
  ChevronDown,
  Cpu,
  Gamepad2,
  LayoutGrid,
  MapPin,
  Radio,
  RefreshCw,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { GamingNewsCountryPreference } from '../utils/gamingNews';
import {
  SUPPORTED_NEWS_COUNTRIES,
  getCountryDisplayName,
  getShortCountryLabel,
} from '../utils/gamingNewsCountry';
import {
  GAMING_NEWS_CATEGORY_LABELS,
  type GamingNewsCategory,
  type GamingNewsItem,
  formatRelativeNewsTime,
} from '../utils/gamingNewsParser';
import { GamingNewsLogo } from './GamingNewsSection';

type CategoryFilter = 'all' | 'local' | GamingNewsCategory;

interface RailCategory {
  id: CategoryFilter;
  label: string;
  icon: typeof LayoutGrid;
}

const STATIC_RAIL_CATEGORIES: readonly RailCategory[] = [
  { id: 'launches', label: 'Launches', icon: Gamepad2 },
  { id: 'events', label: 'Events', icon: Trophy },
  { id: 'creators', label: 'Creators', icon: Radio },
  { id: 'industry', label: 'Industry', icon: Cpu },
];

function EditorialPhoto({
  imageUrl,
  title,
  source,
  category,
  className = '',
  eager = false,
}: {
  imageUrl: string | null;
  title: string;
  source: string;
  category: GamingNewsCategory;
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  const showImg = Boolean(imageUrl && !failed);
  const CategoryIcon =
    STATIC_RAIL_CATEGORIES.find((cat) => cat.id === category)?.icon ?? Gamepad2;

  if (showImg) {
    return (
      <img
        src={imageUrl!}
        alt={title}
        loading={eager ? 'eager' : 'lazy'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035] ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center px-2.5 text-center ${className}`}
      style={{
        background:
          'radial-gradient(circle at 25% 22%, rgba(255, 255, 255, 0.08) 0%, transparent 56%), linear-gradient(145deg, #181a20 0%, #0d0e12 100%)',
      }}
    >
      <CategoryIcon
        className="h-6 w-6 text-white/30"
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <span className="mt-1.5 max-w-full truncate px-1 font-display text-[10px] font-semibold tracking-[0.1em] text-white/45 uppercase">
        {source}
      </span>
    </div>
  );
}

interface GamingNewsFeedDrawerProps {
  open: boolean;
  items: GamingNewsItem[];
  fetchedAt: string | null;
  sources: string[];
  countryPreference: GamingNewsCountryPreference;
  detectedCountryCode: string;
  activeCountryCode: string;
  activeCountryName: string;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  onClose: () => void;
  onRefresh: () => void;
  onChangeCountry: (pref: GamingNewsCountryPreference) => void;
  onVisitSite?: (site: { title: string; url: string }) => void;
}

export function GamingNewsFeedDrawer({
  open,
  items,
  fetchedAt,
  sources,
  countryPreference,
  detectedCountryCode,
  activeCountryCode,
  activeCountryName,
  loading,
  refreshing,
  error,
  onClose,
  onRefresh,
  onChangeCountry,
  onVisitSite,
}: GamingNewsFeedDrawerProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const railCategories = useMemo<readonly RailCategory[]>(
    () => [
      { id: 'all', label: 'All', icon: LayoutGrid },
      { id: 'local', label: getShortCountryLabel(activeCountryCode), icon: MapPin },
      ...STATIC_RAIL_CATEGORIES,
    ],
    [activeCountryCode],
  );

  const localStoriesCount = useMemo(
    () => items.filter((item) => item.region === 'local').length,
    [items],
  );

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory === 'local') {
        if (item.region !== 'local') return false;
      } else if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (!query) return true;
      return (
        item.title.toLowerCase().includes(query) ||
        item.summary.toLowerCase().includes(query) ||
        item.source.toLowerCase().includes(query) ||
        (item.region === 'local' && activeCountryName.toLowerCase().includes(query)) ||
        GAMING_NEWS_CATEGORY_LABELS[item.category].toLowerCase().includes(query)
      );
    });
  }, [items, selectedCategory, searchQuery, activeCountryName]);

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      }),
    [],
  );

  if (!open) return null;

  const hasSearch = searchQuery.trim().length > 0;
  const showEditorialHeroSplit = !hasSearch && filteredItems.length >= 3;
  const leadStory = showEditorialHeroSplit ? filteredItems[0] : null;
  const sidePicks = showEditorialHeroSplit ? filteredItems.slice(1, 3) : [];
  const remainingStories = showEditorialHeroSplit ? filteredItems.slice(3) : filteredItems;

  return (
    <div
      data-testid="gaming-news-feed-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gaming-news-feed-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-stretch justify-start bg-black/58 p-2.5 backdrop-blur-[4px] sm:p-4"
    >
      {/* Left-docked smoked-obsidian editorial board (unified monochrome palette) */}
      <section
        data-testid="gaming-news-feed-panel"
        className="flex h-full w-full max-w-[1120px] overflow-hidden rounded-[26px] border border-white/[0.11] bg-[#0b0c0f]/94 text-neutral-100 shadow-[0_32px_96px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-3xl"
      >
        {/* Slim Monochrome Left Navigation Rail */}
        <nav
          aria-label="Gaming news categories"
          className="flex w-[68px] shrink-0 flex-col items-center justify-between border-r border-white/[0.07] bg-white/[0.02] px-2 py-4 sm:w-[76px]"
        >
          <div className="flex w-full flex-col items-center gap-2.5">
            {/* Brand Emblem */}
            <div
              className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.14] bg-white/[0.08] text-white"
              title="Gaming World"
            >
              <GamingNewsLogo className="h-[19px] w-[19px]" />
            </div>

            {railCategories.map((category) => {
              const Icon = category.icon;
              const active = selectedCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  data-testid={`gaming-news-cat-${category.id}`}
                  aria-pressed={active}
                  title={
                    category.id === 'local'
                      ? `${activeCountryName} gaming news`
                      : category.label
                  }
                  onClick={() => setSelectedCategory(category.id)}
                  className="group flex w-full flex-col items-center gap-1.5 rounded-xl py-1 text-[10.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-200 ${
                      active
                        ? 'bg-white text-[#0b0c0f] shadow-[0_6px_18px_rgba(255,255,255,0.2)]'
                        : 'bg-transparent text-neutral-400 group-hover:bg-white/[0.08] group-hover:text-white'
                    }`}
                  >
                    <Icon className="h-[17px] w-[17px]" aria-hidden="true" />
                  </span>
                  <span
                    className={`max-w-full truncate px-0.5 leading-none transition-colors ${
                      active ? 'text-white' : 'text-neutral-400 group-hover:text-neutral-200'
                    }`}
                  >
                    {category.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Bottom Utility Controls */}
          <div className="flex w-full flex-col items-center gap-2 border-t border-white/[0.07] pt-3.5">
            <button
              type="button"
              data-testid="gaming-news-refresh-button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="Refresh gaming news"
              title="Refresh feed"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-transparent text-neutral-400 transition-colors hover:border-white/10 hover:bg-white/[0.08] hover:text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close gaming news feed"
              title="Close"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-transparent text-neutral-400 transition-colors hover:border-white/10 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </nav>

        {/* Main Editorial Reading Canvas */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Masthead Header */}
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] px-6 py-4 sm:px-8">
            <div className="min-w-0">
              <div className="flex items-baseline gap-3">
                <h2
                  id="gaming-news-feed-title"
                  className="font-display text-xl font-semibold tracking-tight text-white sm:text-[22px]"
                >
                  Gaming World
                </h2>
                <span className="hidden text-xs text-neutral-400 sm:inline">
                  {todayFormatted}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-neutral-400">
                {selectedCategory === 'local'
                  ? `${activeCountryName} gaming news · ${filteredItems.length} ${
                      filteredItems.length === 1 ? 'story' : 'stories'
                    }`
                  : fetchedAt
                    ? `Updated ${formatRelativeNewsTime(fetchedAt)} · ${filteredItems.length} stories · Global & ${activeCountryName}${
                        localStoriesCount > 0 ? ` (${Math.max(1, sources.length)} outlets)` : ''
                      }`
                    : `Global & ${activeCountryName} launches, tournaments, and industry dispatches`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Country-specific news region selector */}
              <div className="relative flex items-center">
                <MapPin
                  className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-neutral-300"
                  aria-hidden="true"
                />
                <select
                  data-testid="gaming-news-country-select"
                  aria-label="Country for regional gaming news"
                  value={countryPreference}
                  onChange={(e) => onChangeCountry(e.target.value)}
                  className="appearance-none rounded-full border border-white/[0.12] bg-white/[0.05] py-2 pr-7 pl-8 text-xs font-medium text-neutral-100 transition-colors hover:border-white/25 hover:bg-white/[0.09] focus:border-white/35 focus:bg-white/[0.09] focus:outline-none"
                >
                  <option value="auto" className="bg-[#101218] text-white">
                    Auto ({getCountryDisplayName(detectedCountryCode)})
                  </option>
                  {SUPPORTED_NEWS_COUNTRIES.map((country) => (
                    <option
                      key={country.code}
                      value={country.code}
                      className="bg-[#101218] text-white"
                    >
                      {country.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 h-3 w-3 text-neutral-400"
                  aria-hidden="true"
                />
              </div>

              <div className="relative w-44 sm:w-56">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  data-testid="gaming-news-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search stories…"
                  aria-label="Search gaming news stories"
                  className="w-full rounded-full border border-white/[0.1] bg-white/[0.05] py-2 pr-3.5 pl-9 text-xs text-white placeholder:text-neutral-400 transition-colors focus:border-white/30 focus:bg-white/[0.08] focus:outline-none"
                />
              </div>

              <button
                type="button"
                data-testid="gaming-news-close-button"
                onClick={onClose}
                aria-label="Close gaming news"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.04] text-neutral-300 transition-colors hover:bg-white hover:text-[#0b0c0f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          {/* Scrollable Editorial Feed */}
          <div className="nocturne-scroll flex-1 overflow-y-auto px-6 py-6 sm:px-8">
            {loading && items.length === 0 ? (
              <div className="space-y-8">
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  <div className="h-[380px] animate-pulse rounded-[20px] bg-white/[0.05] lg:col-span-7" />
                  <div className="flex flex-col gap-4 lg:col-span-5">
                    <div className="h-[182px] animate-pulse rounded-[18px] bg-white/[0.05]" />
                    <div className="h-[182px] animate-pulse rounded-[18px] bg-white/[0.05]" />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <div key={idx} className="space-y-3">
                      <div className="aspect-[16/10] w-full animate-pulse rounded-[16px] bg-white/[0.05]" />
                      <div className="h-3 w-28 animate-pulse rounded bg-white/[0.08]" />
                      <div className="h-4 w-11/12 animate-pulse rounded bg-white/[0.1]" />
                      <div className="h-3 w-full animate-pulse rounded bg-white/[0.06]" />
                    </div>
                  ))}
                </div>
              </div>
            ) : error && items.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.02] px-6 py-16 text-center">
                <GamingNewsLogo className="h-9 w-9 text-neutral-300" />
                <p className="mt-4 font-display text-base font-semibold text-white">
                  Unable to reach gaming news feeds
                </p>
                <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-neutral-400">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0b0c0f] transition-colors hover:bg-neutral-200"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Try again</span>
                </button>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.02] px-6 py-16 text-center">
                <p className="font-display text-base font-semibold text-white">
                  No matching stories in this view
                </p>
                <p className="mt-1 text-xs text-neutral-400">
                  Switch back to All or clear your search filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSearchQuery('');
                  }}
                  className="mt-4 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0b0c0f] transition-colors hover:bg-neutral-200"
                >
                  Show all stories
                </button>
              </div>
            ) : (
              <div data-testid="gaming-news-grid" className="space-y-8">
                {/* TIER 1 + TIER 2: Full-Bleed Lead Hero + Flush Right 2-Story Editorial Stack */}
                {leadStory && (
                  <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
                    {/* Lead Hero Story (7 cols) */}
                    <a
                      href={leadStory.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onVisitSite?.({ title: leadStory.title, url: leadStory.url })}
                      data-testid="gaming-news-card"
                      className="group relative flex min-h-[360px] flex-col justify-end overflow-hidden rounded-[20px] bg-[#12141a] ring-1 ring-inset ring-white/[0.1] transition-all duration-200 hover:ring-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white lg:col-span-7 lg:min-h-[410px]"
                    >
                      <div className="absolute inset-0">
                        <EditorialPhoto
                          imageUrl={leadStory.imageUrl}
                          title={leadStory.title}
                          source={leadStory.source}
                          category={leadStory.category}
                          eager
                        />
                        {/* Measured cinematic contrast scrim for >=4.5:1 legibility */}
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#08090c] via-[#08090c]/80 via-42% to-black/15"
                        />
                      </div>

                      <div className="relative z-10 p-6 sm:p-7">
                        <div className="flex items-center justify-between gap-3 text-[11.5px] font-medium text-neutral-300">
                          <p>
                            <span className="font-semibold text-white">{leadStory.source}</span>
                            {leadStory.region === 'local' && (
                              <>
                                <span aria-hidden="true" className="mx-1.5 text-neutral-400">
                                  ·
                                </span>
                                <span className="font-medium text-neutral-100">
                                  {activeCountryName}
                                </span>
                              </>
                            )}
                            <span aria-hidden="true" className="mx-1.5 text-neutral-400">
                              ·
                            </span>
                            <span>{GAMING_NEWS_CATEGORY_LABELS[leadStory.category]}</span>
                            <span aria-hidden="true" className="mx-1.5 text-neutral-400">
                              ·
                            </span>
                            <span className="font-mono text-[10.5px] text-neutral-300 tabular-nums">
                              {formatRelativeNewsTime(leadStory.publishedAt)}
                            </span>
                          </p>
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/12 text-white backdrop-blur-md transition-all duration-200 group-hover:bg-white group-hover:text-[#0b0c0f]">
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        </div>

                        <h3 className="mt-2.5 font-display text-[22px] font-semibold leading-[1.2] tracking-[-0.015em] text-white text-balance sm:text-[26px]">
                          {leadStory.title}
                        </h3>

                        <p
                          data-testid="gaming-news-card-summary"
                          className="mt-2.5 line-clamp-3 max-w-xl text-[13.5px] leading-[1.6] text-neutral-200/90"
                        >
                          {leadStory.summary}
                        </p>
                      </div>
                    </a>

                    {/* Secondary Top Picks Stack (5 cols, aligned flush top-to-bottom with Lead Hero) */}
                    <div className="flex flex-col gap-4 lg:col-span-5">
                      {sidePicks.map((story) => (
                        <a
                          key={story.id}
                          href={story.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onVisitSite?.({ title: story.title, url: story.url })}
                          data-testid="gaming-news-card"
                          className="group flex flex-1 flex-col justify-between overflow-hidden rounded-[18px] bg-white/[0.035] p-4 ring-1 ring-inset ring-white/[0.08] transition-all duration-200 hover:bg-white/[0.06] hover:ring-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                        >
                          <div className="flex items-start gap-3.5">
                            <div className="h-[88px] w-[118px] shrink-0 overflow-hidden rounded-[12px] bg-[#12141a] ring-1 ring-inset ring-white/[0.08]">
                              <EditorialPhoto
                                imageUrl={story.imageUrl}
                                title={story.title}
                                source={story.source}
                                category={story.category}
                                eager
                              />
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-400">
                                <p className="truncate">
                                  <span className="font-semibold text-neutral-200">
                                    {story.source}
                                  </span>
                                  {story.region === 'local' && (
                                    <>
                                      <span aria-hidden="true" className="mx-1.5 text-neutral-500">
                                        ·
                                      </span>
                                      <span className="text-neutral-200">{activeCountryName}</span>
                                    </>
                                  )}
                                  <span aria-hidden="true" className="mx-1.5 text-neutral-500">
                                    ·
                                  </span>
                                  <span className="font-mono text-[10px] tabular-nums">
                                    {formatRelativeNewsTime(story.publishedAt)}
                                  </span>
                                </p>
                                <ArrowUpRight
                                  className="h-3.5 w-3.5 shrink-0 text-neutral-500 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                                  aria-hidden="true"
                                />
                              </div>

                              <h3 className="mt-1.5 line-clamp-2 font-display text-[15px] font-semibold leading-[1.3] text-white text-balance">
                                {story.title}
                              </h3>
                            </div>
                          </div>

                          <p
                            data-testid="gaming-news-card-summary"
                            className="mt-3 line-clamp-3 text-[12.5px] leading-[1.58] text-neutral-300/80"
                          >
                            {story.summary}
                          </p>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* TIER 3: Airy Borderless 3-Column Magazine Grid */}
                {remainingStories.length > 0 && (
                  <div className={leadStory ? 'border-t border-white/[0.08] pt-6' : ''}>
                    {leadStory && (
                      <div className="mb-5 flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-sm font-semibold tracking-tight text-white">
                          Latest dispatches
                        </h3>
                        <span className="font-mono text-[11px] text-neutral-500 tabular-nums">
                          {remainingStories.length} more stories
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-x-5 gap-y-7 md:grid-cols-2 lg:grid-cols-3">
                      {remainingStories.map((story) => (
                        <a
                          key={story.id}
                          href={story.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onVisitSite?.({ title: story.title, url: story.url })}
                          data-testid="gaming-news-card"
                          className="group flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-[16px]"
                        >
                          <div className="aspect-[16/10] w-full overflow-hidden rounded-[16px] bg-[#14161c] ring-1 ring-inset ring-white/[0.08] transition-all duration-200 group-hover:ring-white/25">
                            <EditorialPhoto
                              imageUrl={story.imageUrl}
                              title={story.title}
                              source={story.source}
                              category={story.category}
                            />
                          </div>

                          <div className="flex flex-1 flex-col pt-3.5">
                            <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-400">
                              <p className="truncate">
                                <span className="font-semibold text-neutral-200">
                                  {story.source}
                                </span>
                                {story.region === 'local' && (
                                  <>
                                    <span aria-hidden="true" className="mx-1.5 text-neutral-600">
                                      ·
                                    </span>
                                    <span className="text-neutral-200">{activeCountryName}</span>
                                  </>
                                )}
                                <span aria-hidden="true" className="mx-1.5 text-neutral-600">
                                  ·
                                </span>
                                <span>{GAMING_NEWS_CATEGORY_LABELS[story.category]}</span>
                                <span aria-hidden="true" className="mx-1.5 text-neutral-600">
                                  ·
                                </span>
                                <span className="font-mono text-[10px] tabular-nums">
                                  {formatRelativeNewsTime(story.publishedAt)}
                                </span>
                              </p>
                              <ArrowUpRight
                                className="h-3.5 w-3.5 shrink-0 text-neutral-500 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                                aria-hidden="true"
                              />
                            </div>

                            <h3 className="mt-1.5 line-clamp-2 font-display text-[15.5px] font-semibold leading-[1.3] text-white text-balance transition-colors group-hover:text-neutral-200">
                              {story.title}
                            </h3>

                            <p
                              data-testid="gaming-news-card-summary"
                              className="mt-2 line-clamp-3 text-[12.5px] leading-[1.6] text-neutral-400"
                            >
                              {story.summary}
                            </p>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
