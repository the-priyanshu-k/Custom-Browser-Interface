import {
  ArrowRight,
  Check,
  ChevronDown,
  Globe,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { type FormEvent, type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { MODE_THEMES } from '../data/defaults';
import type { CustomSearchEngine, ModeThemeMeta, WorkspaceMode } from '../types/dashboard';
import {
  ALLOW_INCOGNITO_GUIDANCE,
  checkShadowIncognitoStatus,
  navigateToShadowUrl,
  navigateToUrl,
  resolveSearchAction,
  type ShadowIncognitoStatus,
} from '../utils/search';
import {
  AUTO_SEARCH_ENGINE_ID,
  SHADOW_MODE_ENGINE,
  SHADOW_MODE_ENGINE_ID,
  detectBrowserFromUrl,
  detectCurrentBrowser,
  detectCurrentBrowserAsync,
  getAllSearchEngines,
  resolveActiveSearchEngine,
  type DetectedBrowserInfo,
} from '../utils/searchEngines';
import {
  createInitialTypewriterState,
  formatSearchPrefix,
  getModeSearchWords,
  getTypewriterDelayMs,
  getTypewriterWordText,
  stepTypewriterState,
  type TypewriterState,
} from '../utils/searchPlaceholder';
import { SearchEngineIcon } from './SearchEngineIcon';

interface SearchBarProps {
  inputRef: RefObject<HTMLInputElement | null>;
  activeMode: WorkspaceMode;
  theme?: ModeThemeMeta;
  customizeMode?: boolean;
  userName?: string;
  selectedEngineId: string;
  customEngines: CustomSearchEngine[];
  onSelectEngine: (engineId: string) => void;
  onAddCustomEngine: (engine: CustomSearchEngine) => void;
  onRemoveCustomEngine: (engineId: string) => void;
  onVisitSite?: (site: { title: string; url: string }) => void;
}

export function SearchBar({
  inputRef,
  activeMode,
  theme: customTheme,
  customizeMode = false,
  userName,
  selectedEngineId,
  customEngines,
  onSelectEngine,
  onAddCustomEngine,
  onRemoveCustomEngine,
  onVisitSite,
}: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [addingCustom, setAddingCustom] = useState(false);
  const [customLinkInput, setCustomLinkInput] = useState('');
  const [customLinkError, setCustomLinkError] = useState<string | null>(null);
  const [shadowIncognitoStatus, setShadowIncognitoStatus] =
    useState<ShadowIncognitoStatus | null>(null);
  const [shadowNotice, setShadowNotice] = useState<string | null>(null);
  const [shadowNoticeDismissed, setShadowNoticeDismissed] = useState(false);
  const [shadowSubmitting, setShadowSubmitting] = useState(false);
  const [detectedBrowser, setDetectedBrowser] = useState<DetectedBrowserInfo>(() =>
    detectCurrentBrowser(),
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const customInputRef = useRef<HTMLInputElement>(null);

  const theme = customTheme ?? MODE_THEMES[activeMode];
  const searchPrefix = formatSearchPrefix(userName);
  const modeSearchWords = useMemo(() => getModeSearchWords(activeMode), [activeMode]);
  const [typewriter, setTypewriter] = useState<TypewriterState>(() =>
    createInitialTypewriterState(),
  );

  // Reset typewriter cleanly to the first word whenever the user switches workspace mode
  useEffect(() => {
    setTypewriter(createInitialTypewriterState());
  }, [activeMode]);

  // Drive smooth letter-by-letter typing and backspacing while input is empty
  useEffect(() => {
    if (query.length > 0) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setTypewriter({
        wordIndex: 0,
        charCount: modeSearchWords[0]?.length ?? 0,
        phase: 'holding',
      });
      return;
    }

    const delay = getTypewriterDelayMs(typewriter);
    const timer = window.setTimeout(() => {
      setTypewriter((prev) => stepTypewriterState(modeSearchWords, prev));
    }, delay);

    return () => window.clearTimeout(timer);
  }, [modeSearchWords, query.length, typewriter]);

  const animatedWord = getTypewriterWordText(modeSearchWords, typewriter);
  const animatedPlaceholderText = `${searchPrefix}${animatedWord}`;

  // Refine browser detection asynchronously (detects Brave via navigator.brave.isBrave())
  useEffect(() => {
    let active = true;
    void detectCurrentBrowserAsync().then((info) => {
      if (active) setDetectedBrowser(info);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (customizeMode) {
      setMenuOpen(false);
      setAddingCustom(false);
      setCustomLinkError(null);
      inputRef.current?.blur();
    }
  }, [customizeMode, inputRef]);

  // Close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
        setAddingCustom(false);
        setCustomLinkError(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setAddingCustom(false);
        setCustomLinkError(null);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  // Focus the custom URL input when "+ Add browser" expands
  useEffect(() => {
    if (addingCustom) {
      window.setTimeout(() => customInputRef.current?.focus(), 30);
    }
  }, [addingCustom]);

  const allEngines = useMemo(() => getAllSearchEngines(customEngines), [customEngines]);

  const { engine: activeEngine, isAuto, isShadow } = useMemo(
    () => resolveActiveSearchEngine(selectedEngineId, customEngines, detectedBrowser),
    [selectedEngineId, customEngines, detectedBrowser],
  );

  // Check Chrome "Allow in Incognito" status whenever Shadow Mode is active
  useEffect(() => {
    if (!isShadow) {
      setShadowIncognitoStatus(null);
      setShadowNotice(null);
      setShadowNoticeDismissed(false);
      setShadowSubmitting(false);
      return;
    }

    let active = true;
    setShadowNoticeDismissed(false);
    void checkShadowIncognitoStatus().then((status) => {
      if (!active) return;
      setShadowIncognitoStatus(status);
      if (status === 'disabled') {
        setShadowNotice(ALLOW_INCOGNITO_GUIDANCE);
      } else {
        setShadowNotice(null);
      }
    });

    return () => {
      active = false;
    };
  }, [isShadow]);

  const detectedCustomPreview = useMemo(
    () => detectBrowserFromUrl(customLinkInput),
    [customLinkInput],
  );

  const resolution = useMemo(
    () => resolveSearchAction(query, activeEngine.searchUrlTemplate),
    [query, activeEngine.searchUrlTemplate],
  );
  const isUrl = resolution?.kind === 'url';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const resolved = resolveSearchAction(query, activeEngine.searchUrlTemplate);
    if (!resolved) return;

    if (isShadow) {
      if (shadowSubmitting) return;
      // Shadow Mode never records in Recently Visited and never falls back to a regular window
      setShadowSubmitting(true);
      setShadowNoticeDismissed(false);
      try {
        const result = await navigateToShadowUrl(resolved.targetUrl);
        if (result.ok) {
          setQuery('');
          setShadowIncognitoStatus('allowed');
          setShadowNotice(null);
        } else {
          if (result.reason === 'incognito-disabled') {
            setShadowIncognitoStatus('disabled');
          } else if (result.reason === 'extension-unavailable') {
            setShadowIncognitoStatus('unavailable');
          }
          setShadowNotice(result.message);
        }
      } finally {
        setShadowSubmitting(false);
      }
      return;
    }

    const visitTitle =
      resolved.kind === 'url'
        ? resolved.displayHost || query.trim()
        : `${query.trim()} — ${activeEngine.name}`;
    onVisitSite?.({ title: visitTitle, url: resolved.targetUrl });
    navigateToUrl(resolved.targetUrl);
  };

  const handlePickEngine = (engineId: string) => {
    onSelectEngine(engineId);
    setMenuOpen(false);
    setAddingCustom(false);
    setCustomLinkError(null);
    inputRef.current?.focus();
  };

  const handleConfirmAddCustom = () => {
    const detected = detectBrowserFromUrl(customLinkInput);
    if (!detected) {
      setCustomLinkError('Enter a valid browser or website link (e.g. startpage.com or kagi.com).');
      return;
    }

    // Avoid duplicate entries for the same hostname; select existing if already present
    const existing = allEngines.find(
      (item) => item.homepageUrl.toLowerCase() === detected.homepageUrl.toLowerCase(),
    );
    if (existing) {
      handlePickEngine(existing.id);
      setCustomLinkInput('');
      return;
    }

    const newEngine: CustomSearchEngine = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: detected.name,
      homepageUrl: detected.homepageUrl,
      searchUrlTemplate: detected.searchUrlTemplate,
      faviconUrl: detected.faviconUrl,
      accentHex: detected.accentHex,
    };

    onAddCustomEngine(newEngine);
    onSelectEngine(newEngine.id);
    setCustomLinkInput('');
    setCustomLinkError(null);
    setAddingCustom(false);
    setMenuOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-[650px]">
      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label="Web search and URL bar"
        data-search-engine={activeEngine.id}
        data-search-auto={isAuto ? 'true' : 'false'}
        data-shadow-mode={isShadow ? 'true' : 'false'}
        data-resolved-url={resolution?.targetUrl ?? ''}
        className="w-full"
      >
        <div
          className="glass-search group relative flex items-center rounded-full px-3.5 py-2 transition-all duration-200 sm:px-4 sm:py-2.5"
          style={{
            background: isShadow
              ? 'linear-gradient(135deg, rgba(12, 13, 18, 0.84) 0%, rgba(18, 20, 27, 0.78) 100%)'
              : undefined,
            borderColor: isShadow ? 'rgba(255, 255, 255, 0.28)' : undefined,
            boxShadow: isShadow
              ? focused || menuOpen
                ? 'inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 0 0 1px rgba(228, 228, 231, 0.45), 0 14px 40px rgba(0, 0, 0, 0.55)'
                : 'inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 12px 34px rgba(0, 0, 0, 0.48)'
              : focused || menuOpen
                ? `inset 0 1px 0 rgba(255, 255, 255, 0.38), inset 0 -1px 0 rgba(255, 255, 255, 0.08), 0 0 0 1px ${theme.accentBorder}, 0 14px 40px rgba(0, 0, 0, 0.32), 0 0 28px ${theme.accentGlowRgba}`
                : 'inset 0 1px 0 rgba(255, 255, 255, 0.32), inset 0 -1px 0 rgba(255, 255, 255, 0.06), 0 12px 34px rgba(0, 0, 0, 0.28)',
          }}
        >
          {/* Search icon / Browser selector trigger */}
          <button
            type="button"
            onClick={() => {
              setMenuOpen((prev) => !prev);
              setAddingCustom(false);
              setCustomLinkError(null);
            }}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={
              isShadow
                ? 'Choose search browser (currently Shadow Mode incognito)'
                : isAuto
                  ? `Choose search browser (currently ${detectedBrowser.browserName} auto-detected)`
                  : `Choose search browser (currently ${activeEngine.name})`
            }
            title={
              isShadow
                ? 'Shadow Mode (Incognito · No history saved) — click to switch browser'
                : isAuto
                  ? `Searching with ${detectedBrowser.browserName} (Auto) — click to switch browser`
                  : `Searching with ${activeEngine.name} — click to switch browser`
            }
            className="flex h-9 shrink-0 items-center gap-1 rounded-full px-2 text-white/90 transition-all duration-150 hover:bg-white/[0.14] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
            style={
              isShadow
                ? { backgroundColor: 'rgba(255, 255, 255, 0.1)' }
                : isUrl
                  ? { color: theme.accentHex }
                  : menuOpen
                    ? { backgroundColor: 'rgba(255, 255, 255, 0.14)' }
                    : undefined
            }
          >
            {isShadow ? (
              <SearchEngineIcon engine={SHADOW_MODE_ENGINE} size={18} />
            ) : isUrl ? (
              <Globe className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : isAuto ? (
              <Search className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <SearchEngineIcon engine={activeEngine} size={18} />
            )}
            <ChevronDown
              className={`h-3 w-3 text-white/65 transition-transform duration-150 ${
                menuOpen ? 'rotate-180 text-white' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          <div className="relative min-w-0 flex-1">
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  if (menuOpen) {
                    setMenuOpen(false);
                  } else if (query) {
                    setQuery('');
                  } else {
                    inputRef.current?.blur();
                  }
                }
              }}
              placeholder=""
              aria-label={`Search with ${activeEngine.name} or enter a URL`}
              autoComplete="off"
              spellCheck={false}
              className="w-full bg-transparent px-2.5 py-1.5 text-[15px] font-normal tracking-[0.01em] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] focus:outline-none sm:px-3 sm:text-base"
            />
            {query.length === 0 && (
              <div
                aria-hidden="true"
                data-testid="search-animated-placeholder"
                data-placeholder-text={animatedPlaceholderText}
                data-placeholder-word={animatedWord}
                data-placeholder-phase={typewriter.phase}
                className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-nowrap px-2.5 py-1.5 text-[15px] font-normal tracking-[0.01em] text-white/75 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] select-none sm:px-3 sm:text-base"
              >
                <span className="whitespace-pre [word-spacing:0.16em]">
                  {`${searchPrefix.trimEnd()} ${animatedWord}`}
                </span>
                {!focused && (
                  <span
                    className={`ml-[2px] inline-block h-[1.08em] w-[1.5px] rounded-full bg-white/70 align-middle ${
                      typewriter.phase === 'holding' || typewriter.phase === 'gap'
                        ? 'search-caret-blink'
                        : 'opacity-75'
                    }`}
                  />
                )}
              </div>
            )}
          </div>

          {query ? (
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition-colors duration-150 hover:bg-white/[0.12] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="submit"
                aria-label={
                  isShadow
                    ? isUrl
                      ? 'Open website in Shadow Mode'
                      : 'Search privately in Shadow Mode'
                    : isUrl
                      ? 'Go to website'
                      : `Search on ${activeEngine.name}`
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-white transition-all duration-150 whitespace-nowrap shrink-0 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
                style={
                  isShadow
                    ? {
                        backgroundColor: 'rgba(255, 255, 255, 0.14)',
                        boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.28)',
                      }
                    : {
                        backgroundColor: theme.accentSoftBg,
                        boxShadow: `inset 0 0 0 1px ${theme.accentBorder}`,
                      }
                }
              >
                <span>
                  {isShadow
                    ? isUrl
                      ? 'Incognito'
                      : 'Shadow'
                    : isUrl
                      ? 'Open'
                      : isAuto
                        ? 'Search'
                        : activeEngine.name}
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <span
              aria-hidden="true"
              className="pointer-events-none hidden shrink-0 pr-2 font-mono text-xs text-white/60 sm:inline"
            >
              {isShadow ? 'Shadow' : '/'}
            </span>
          )}
        </div>

        {isShadow && shadowNotice && !shadowNoticeDismissed ? (
          <div
            role="alert"
            data-testid="shadow-incognito-notice"
            data-shadow-status={shadowIncognitoStatus ?? 'unknown'}
            className="mt-2.5 flex items-start gap-2.5 rounded-2xl border border-amber-300/30 bg-neutral-950/85 px-3.5 py-2.5 text-left text-xs text-slate-100 shadow-[0_14px_34px_rgba(0,0,0,0.52)] backdrop-blur-xl"
          >
            <ShieldAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1 leading-relaxed">
              <p className="font-semibold text-white">
                {shadowIncognitoStatus === 'disabled'
                  ? 'Allow in Incognito required'
                  : 'Incognito window unavailable'}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-300">{shadowNotice}</p>
            </div>
            <button
              type="button"
              onClick={() => setShadowNoticeDismissed(true)}
              aria-label="Dismiss Shadow Mode notice"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/[0.1] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : isUrl && resolution?.displayHost ? (
          <p className="mt-2 text-center text-xs text-slate-300/75">
            {isShadow ? 'Press Enter to open in Incognito: ' : 'Press Enter to open '}
            <span className="font-medium text-slate-100">{resolution.displayHost}</span>
          </p>
        ) : isShadow && focused ? (
          <p className="mt-2 text-center text-[11px] text-neutral-300/80">
            Shadow Mode active · Opens searches in a new Incognito window · Never saves to recently visited
          </p>
        ) : null}
      </form>

      {/* Browser / Search Engine Dropdown Menu */}
      {menuOpen && (
        <div
          role="menu"
          aria-label="Search browser options"
          className="glass-panel absolute left-0 top-full z-50 mt-2 w-[320px] overflow-hidden rounded-2xl border border-white/[0.14] p-2 shadow-[0_24px_60px_rgba(0,0,0,0.62)] sm:w-[448px]"
        >
          {/* Auto-detected Current Browser row */}
          <button
            type="button"
            role="menuitemradio"
            aria-checked={isAuto}
            onClick={() => handlePickEngine(AUTO_SEARCH_ENGINE_ID)}
            className={`mb-1.5 flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
              isAuto
                ? 'bg-white/[0.11] text-white'
                : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
            }`}
            style={
              isAuto
                ? {
                    boxShadow: `inset 0 0 0 1px ${theme.accentBorder}`,
                  }
                : undefined
            }
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/[0.08]">
                <SearchEngineIcon
                  engine={{
                    id:
                      detectedBrowser.browserName === 'Chrome'
                        ? 'chrome'
                        : detectedBrowser.browserName === 'Safari'
                          ? 'safari'
                          : detectedBrowser.engineId,
                    name: detectedBrowser.browserName,
                    accentHex: activeEngine.accentHex,
                  }}
                  size={16}
                />
              </span>
              <span className="flex min-w-0 items-baseline gap-1.5 truncate text-xs">
                <span className="truncate font-medium text-white">
                  {detectedBrowser.browserName}
                </span>
                <span className="shrink-0 text-[11px] text-slate-400">
                  · Current browser (Auto)
                </span>
              </span>
            </span>
            {isAuto && (
              <Check
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: theme.accentHex }}
                aria-hidden="true"
              />
            )}
          </button>

          {/* Shadow Mode (Incognito · Zero History) row */}
          <button
            type="button"
            role="menuitemradio"
            aria-checked={isShadow}
            data-testid="search-engine-shadow"
            onClick={() => handlePickEngine(SHADOW_MODE_ENGINE_ID)}
            className={`mb-2 flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
              isShadow
                ? 'bg-white/[0.13] text-white'
                : 'bg-black/30 text-slate-200 hover:bg-white/[0.08] hover:text-white'
            }`}
            style={
              isShadow
                ? {
                    boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.36)',
                  }
                : {
                    boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.08)',
                  }
            }
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-black/75">
                <SearchEngineIcon engine={SHADOW_MODE_ENGINE} size={15} />
              </span>
              <span className="flex min-w-0 items-baseline gap-1.5 truncate text-xs">
                <span className="truncate font-semibold text-white">Shadow Mode</span>
                <span className="shrink-0 text-[11px] text-slate-400">
                  · Incognito · No history saved
                </span>
              </span>
            </span>
            {isShadow && (
              <Check className="h-3.5 w-3.5 shrink-0 text-white" aria-hidden="true" />
            )}
          </button>

          {/* Built-in & Custom Browsers 3-Column Grid */}
          <div className="nocturne-scroll grid max-h-[168px] grid-cols-2 gap-1 overflow-y-auto pr-0.5 sm:grid-cols-3">
            {allEngines.map((engine) => {
              const isSelected = !isAuto && activeEngine.id === engine.id;
              return (
                <div key={engine.id} className="group/item relative flex items-center">
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onClick={() => handlePickEngine(engine.id)}
                    className={`flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                      isSelected
                        ? 'bg-white/[0.12] text-white'
                        : 'text-slate-200 hover:bg-white/[0.07] hover:text-white'
                    } ${engine.isCustom ? 'pr-6' : ''}`}
                    style={
                      isSelected
                        ? {
                            boxShadow: `inset 0 0 0 1px ${theme.accentBorder}`,
                          }
                        : undefined
                    }
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/[0.06]">
                      <SearchEngineIcon engine={engine} size={16} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-xs font-medium">
                      {engine.name}
                    </span>
                    {isSelected && (
                      <Check
                        className="h-3 w-3 shrink-0"
                        style={{ color: theme.accentHex }}
                        aria-hidden="true"
                      />
                    )}
                  </button>

                  {engine.isCustom && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveCustomEngine(engine.id);
                      }}
                      aria-label={`Remove ${engine.name}`}
                      title={`Remove ${engine.name}`}
                      className="absolute right-1 flex h-5 w-5 items-center justify-center rounded-md text-slate-400 opacity-75 transition-all duration-150 hover:bg-rose-500/20 hover:text-rose-300 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bottom Add Browser Option */}
          <div className="mt-2 border-t border-white/[0.08] pt-1.5">
            {!addingCustom ? (
              <button
                type="button"
                onClick={() => {
                  setAddingCustom(true);
                  setCustomLinkError(null);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add browser</span>
              </button>
            ) : (
              <div className="space-y-1.5 rounded-xl bg-white/[0.04] p-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="add-custom-browser-url"
                    className="text-[11px] font-medium text-slate-300"
                  >
                    Paste browser or search link
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingCustom(false);
                      setCustomLinkInput('');
                      setCustomLinkError(null);
                    }}
                    aria-label="Cancel adding browser"
                    className="flex h-5 w-5 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    id="add-custom-browser-url"
                    ref={customInputRef}
                    type="text"
                    value={customLinkInput}
                    onChange={(e) => {
                      setCustomLinkInput(e.target.value);
                      if (customLinkError) setCustomLinkError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleConfirmAddCustom();
                      }
                    }}
                    placeholder="e.g. startpage.com or kagi.com"
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full rounded-lg border border-white/[0.12] bg-slate-950/70 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleConfirmAddCustom}
                    className="inline-flex h-[30px] shrink-0 items-center justify-center rounded-lg px-3 text-xs font-medium text-white transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
                    style={{
                      backgroundColor: theme.accentSoftBg,
                      boxShadow: `inset 0 0 0 1px ${theme.accentBorder}`,
                    }}
                  >
                    Add
                  </button>
                </div>

                {/* Live auto-detected browser preview */}
                {detectedCustomPreview && (
                  <div className="flex items-center gap-2 rounded-lg bg-white/[0.05] px-2.5 py-1.5">
                    <SearchEngineIcon
                      engine={{
                        id: 'preview',
                        name: detectedCustomPreview.name,
                        accentHex: detectedCustomPreview.accentHex,
                        faviconUrl: detectedCustomPreview.faviconUrl,
                        isCustom: true,
                      }}
                      size={16}
                    />
                    <div className="flex min-w-0 flex-1 items-baseline gap-1.5">
                      <span className="truncate text-xs font-medium text-white">
                        {detectedCustomPreview.name}
                      </span>
                      <span className="truncate text-[10px] text-slate-400">
                        {detectedCustomPreview.hostname}
                      </span>
                    </div>
                    <Sparkles
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: theme.accentHex }}
                      aria-hidden="true"
                    />
                  </div>
                )}

                {customLinkError && (
                  <p className="text-[11px] text-rose-300" role="alert">
                    {customLinkError}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
