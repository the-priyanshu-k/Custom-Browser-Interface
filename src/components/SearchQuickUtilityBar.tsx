import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ClipboardList,
  ClipboardPaste,
  Copy,
  Globe,
  History,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MODE_THEMES } from '../data/defaults';
import type {
  ClipboardEntry,
  ModeThemeMeta,
  RecentSiteItem,
  WorkspaceMode,
} from '../types/dashboard';
import {
  MAX_RECENT_SITES,
  formatCompactTimestamp,
} from '../utils/quickHistory';
import { getFaviconUrl, navigateToUrl } from '../utils/search';
import { isChromeExtensionStorageAvailable } from '../utils/storage';

interface SearchQuickUtilityBarProps {
  activeMode: WorkspaceMode;
  theme?: ModeThemeMeta;
  customizeMode?: boolean;
  showRecentSites: boolean;
  showClipboardHistory: boolean;
  recentSites: RecentSiteItem[];
  clipboardHistory: ClipboardEntry[];
  onVisitSite: (site: { title: string; url: string }) => void;
  onClearRecentSites: () => void;
  onSaveClipboardText: (text: string, options?: { manual?: boolean }) => void;
  onClearClipboardHistory: () => void;
}

type OpenPanel = 'recent' | 'clipboard' | null;

async function copyTextToSystemClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    if (typeof document !== 'undefined') {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      textarea.style.pointerEvents = 'none';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    }
  } catch {
    // Ignore
  }
  return false;
}

export function SearchQuickUtilityBar({
  activeMode,
  theme: customTheme,
  customizeMode = false,
  showRecentSites,
  showClipboardHistory,
  recentSites,
  clipboardHistory,
  onVisitSite,
  onClearRecentSites,
  onSaveClipboardText,
  onClearClipboardHistory,
}: SearchQuickUtilityBarProps) {
  const [openPanel, setOpenPanel] = useState<OpenPanel>(null);
  const [panelLayout, setPanelLayout] = useState<{ maxHeight: number; openAbove: boolean }>({
    maxHeight: 256,
    openAbove: false,
  });
  const [failedFavicons, setFailedFavicons] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pasteHint, setPasteHint] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);

  const theme = customTheme ?? MODE_THEMES[activeMode];
  const openInNewTab = !isChromeExtensionStorageAvailable();

  const recomputePanelLayout = () => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || typeof window === 'undefined') return;
    const margin = 20;
    const gap = 10;
    const spaceBelow = Math.floor(window.innerHeight - rect.bottom - gap - margin);
    const spaceAbove = Math.floor(rect.top - gap - margin);
    const openAbove = spaceBelow < 210 && spaceAbove > spaceBelow;
    const available = openAbove ? spaceAbove : spaceBelow;
    setPanelLayout({
      maxHeight: Math.max(185, Math.min(340, available)),
      openAbove,
    });
  };

  useEffect(() => {
    if (!openPanel) return;
    recomputePanelLayout();
    window.addEventListener('resize', recomputePanelLayout);
    return () => window.removeEventListener('resize', recomputePanelLayout);
  }, [openPanel]);

  // Close panels cleanly when entering customize mode or when a pill is disabled in settings
  useEffect(() => {
    if (customizeMode) {
      setOpenPanel(null);
    }
  }, [customizeMode]);

  useEffect(() => {
    if (openPanel === 'recent' && !showRecentSites) {
      setOpenPanel(null);
    }
    if (openPanel === 'clipboard' && !showClipboardHistory) {
      setOpenPanel(null);
    }
  }, [openPanel, showRecentSites, showClipboardHistory]);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    if (!openPanel) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpenPanel(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenPanel(null);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openPanel]);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    };
  }, []);

  if (!showRecentSites && !showClipboardHistory) {
    return null;
  }

  const showTemporaryHint = (message: string) => {
    setPasteHint(message);
    if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setPasteHint(null), 2600);
  };

  const pullSystemClipboard = async (notifyOnDenied: boolean) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim().length > 0) {
          onSaveClipboardText(text, { manual: notifyOnDenied });
          setPasteHint(null);
          return;
        }
        if (notifyOnDenied) {
          showTemporaryHint('Clipboard is empty');
        }
        return;
      }
    } catch {
      if (notifyOnDenied) {
        showTemporaryHint('Press Ctrl+V to save copied text');
      }
    }
  };

  const handleToggleRecent = () => {
    setOpenPanel((prev) => (prev === 'recent' ? null : 'recent'));
  };

  const handleToggleClipboard = () => {
    setOpenPanel((prev) => {
      const next = prev === 'clipboard' ? null : 'clipboard';
      if (next === 'clipboard') {
        void pullSystemClipboard(false);
      }
      return next;
    });
  };

  const handleCopyEntry = async (entry: ClipboardEntry) => {
    await copyTextToSystemClipboard(entry.text);
    setCopiedId(entry.id);
    if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = window.setTimeout(() => setCopiedId(null), 1500);
  };

  const visibleCount = (showRecentSites ? 1 : 0) + (showClipboardHistory ? 1 : 0);

  return (
    <div
      ref={containerRef}
      data-testid="search-quick-utility-bar"
      className="font-google-sans relative mt-3 flex w-full flex-col items-center"
    >
      {/* Compact Rounded-Rectangle Utility Row */}
      <div
        className={
          visibleCount === 2
            ? 'grid w-full max-w-[448px] grid-cols-2 gap-4 sm:gap-5'
            : 'flex w-full max-w-[214px] justify-center'
        }
      >
        {showRecentSites && (
          <button
            type="button"
            data-testid="recent-sites-pill"
            aria-haspopup="dialog"
            aria-expanded={openPanel === 'recent'}
            onClick={handleToggleRecent}
            className="glass-search group flex h-[46px] w-full items-center justify-between gap-2.5 rounded-[14px] px-4 text-[13px] font-medium text-white/95 transition-all duration-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            style={{
              boxShadow:
                openPanel === 'recent'
                  ? `inset 0 1px 0 rgba(255, 255, 255, 0.34), inset 0 -1px 0 rgba(255, 255, 255, 0.08), 0 0 0 1px ${theme.accentBorder}, 0 10px 28px rgba(0, 0, 0, 0.32)`
                  : 'inset 0 1px 0 rgba(255, 255, 255, 0.26), inset 0 -1px 0 rgba(255, 255, 255, 0.06), 0 8px 22px rgba(0, 0, 0, 0.24)',
            }}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <History className="h-4 w-4 shrink-0 text-white/85" aria-hidden="true" />
              <span className="truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]">
                Recently visited
              </span>
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 text-white/65 transition-transform duration-150 ${
                openPanel === 'recent' ? 'rotate-180 text-white' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        )}

        {showClipboardHistory && (
          <button
            type="button"
            data-testid="clipboard-pill"
            aria-haspopup="dialog"
            aria-expanded={openPanel === 'clipboard'}
            onClick={handleToggleClipboard}
            className="glass-search group flex h-[46px] w-full items-center justify-between gap-2.5 rounded-[14px] px-4 text-[13px] font-medium text-white/95 transition-all duration-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            style={{
              boxShadow:
                openPanel === 'clipboard'
                  ? `inset 0 1px 0 rgba(255, 255, 255, 0.34), inset 0 -1px 0 rgba(255, 255, 255, 0.08), 0 0 0 1px ${theme.accentBorder}, 0 10px 28px rgba(0, 0, 0, 0.32)`
                  : 'inset 0 1px 0 rgba(255, 255, 255, 0.26), inset 0 -1px 0 rgba(255, 255, 255, 0.06), 0 8px 22px rgba(0, 0, 0, 0.24)',
            }}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <ClipboardList className="h-4 w-4 shrink-0 text-white/85" aria-hidden="true" />
              <span className="truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]">Clipboard</span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              {clipboardHistory.length > 0 && (
                <span className="text-[11px] text-white/60 tabular-nums">
                  {clipboardHistory.length}
                </span>
              )}
              <ChevronDown
                className={`h-3.5 w-3.5 text-white/65 transition-transform duration-150 ${
                  openPanel === 'clipboard' ? 'rotate-180 text-white' : ''
                }`}
                aria-hidden="true"
              />
            </span>
          </button>
        )}
      </div>

      {/* PANEL 1: Mode-Specific Recently Visited Sites (Up to 11) */}
      {openPanel === 'recent' && showRecentSites && (
        <div
          role="dialog"
          aria-label={`${theme.label} mode recently visited sites`}
          data-testid="recent-sites-panel"
          className={`glass-panel absolute z-50 flex w-full max-w-[440px] flex-col overflow-hidden rounded-2xl border border-white/[0.14] shadow-[0_24px_60px_rgba(0,0,0,0.68)] ${
            panelLayout.openAbove ? 'bottom-full mb-2.5' : 'top-full mt-2.5'
          }`}
          style={{ maxHeight: `${panelLayout.maxHeight}px` }}
        >
          <div className="flex shrink-0 items-center border-b border-white/[0.08] px-4 py-2">
            <div className="flex items-center gap-2">
              <History className="h-3.5 w-3.5 text-white/80" aria-hidden="true" />
              <span className="text-xs font-semibold text-white">Recently visited</span>
              <span className="text-[11px] text-slate-400">· {theme.label} mode</span>
            </div>
          </div>

          {recentSites.length === 0 ? (
            <div className="px-4 py-6 text-center">
              <p className="text-xs font-medium text-slate-200">
                No recently visited sites in {theme.label} mode
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Sites opened from search, shortcuts, or bookmarks appear here.
              </p>
            </div>
          ) : (
            <ul className="nocturne-scroll min-h-0 flex-1 divide-y divide-white/[0.06] overflow-y-auto">
              {recentSites.slice(0, MAX_RECENT_SITES).map((site) => {
                const favicon = getFaviconUrl(site.url, 64);
                const showFavicon = Boolean(favicon && !failedFavicons[site.id]);
                return (
                  <li key={site.id} data-testid="recent-site-item">
                    <a
                      href={site.url}
                      target={openInNewTab ? '_blank' : '_self'}
                      rel="noopener noreferrer"
                      onClick={(event) => {
                        onVisitSite({ title: site.title, url: site.url });
                        if (!openInNewTab) {
                          event.preventDefault();
                          navigateToUrl(site.url);
                        }
                      }}
                      className="group flex items-center gap-3 px-4 py-2 transition-colors hover:bg-white/[0.07] focus-visible:bg-white/[0.08] focus-visible:outline-none"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.06]">
                        {showFavicon ? (
                          <img
                            src={favicon!}
                            alt=""
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedFavicons((prev) => ({
                                ...prev,
                                [site.id]: true,
                              }))
                            }
                            className="h-4 w-4 rounded-sm object-contain"
                          />
                        ) : (
                          <Globe className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-white/95">
                          {site.title}
                        </p>
                        <p className="truncate text-[11px] text-slate-400">
                          {site.hostname} · {formatCompactTimestamp(site.visitedAt)}
                        </p>
                      </div>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 shrink-0 text-slate-500 transition-all duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Footer Clear Button */}
          <div className="flex shrink-0 items-center justify-end border-t border-white/[0.08] bg-black/25 px-3.5 py-2">
            <button
              type="button"
              data-testid="recent-sites-clear-btn"
              disabled={recentSites.length === 0}
              onClick={onClearRecentSites}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-rose-500/20 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-200"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        </div>
      )}

      {/* PANEL 2: Shared Cross-Mode Clipboard History (Scrollable) */}
      {openPanel === 'clipboard' && showClipboardHistory && (
        <div
          role="dialog"
          aria-label="Clipboard history"
          data-testid="clipboard-panel"
          className={`glass-panel absolute z-50 flex w-full max-w-[440px] flex-col overflow-hidden rounded-2xl border border-white/[0.14] shadow-[0_24px_60px_rgba(0,0,0,0.68)] ${
            panelLayout.openAbove ? 'bottom-full mb-2.5' : 'top-full mt-2.5'
          }`}
          style={{ maxHeight: `${panelLayout.maxHeight}px` }}
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <ClipboardList className="h-3.5 w-3.5 shrink-0 text-white/80" aria-hidden="true" />
              <span className="text-xs font-semibold text-white">Clipboard</span>
              <span className="truncate text-[11px] text-slate-400">· All modes</span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {pasteHint && (
                <span className="text-[10.5px] text-slate-300">{pasteHint}</span>
              )}
              <button
                type="button"
                data-testid="clipboard-paste-btn"
                onClick={() => void pullSystemClipboard(true)}
                title="Save current clipboard text"
                className="inline-flex items-center gap-1 rounded-lg border border-white/[0.12] bg-white/[0.06] px-2 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:bg-white/[0.14] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              >
                <ClipboardPaste className="h-3 w-3" aria-hidden="true" />
                <span>Paste</span>
              </button>
            </div>
          </div>

          {clipboardHistory.length === 0 ? (
            <div className="px-4 py-6 text-center">
              <p className="text-xs font-medium text-slate-200">No copied text yet</p>
              <p className="mt-1 text-[11px] text-slate-400">
                Copy text anywhere here, click Paste, or press Ctrl+V to save it across all modes.
              </p>
            </div>
          ) : (
            <ul
              data-testid="clipboard-scroll-list"
              className="nocturne-scroll min-h-0 flex-1 divide-y divide-white/[0.06] overflow-y-auto"
            >
              {clipboardHistory.map((entry) => {
                const isCopied = copiedId === entry.id;
                return (
                  <li
                    key={entry.id}
                    data-testid="clipboard-entry"
                    className="group flex items-start gap-3 px-3.5 py-2 transition-colors hover:bg-white/[0.06]"
                  >
                    {/* Copy symbol directly in front of every copied text */}
                    <button
                      type="button"
                      data-testid="clipboard-copy-btn"
                      onClick={() => void handleCopyEntry(entry)}
                      aria-label={isCopied ? 'Copied text' : `Copy "${entry.text.slice(0, 32)}"`}
                      title={isCopied ? 'Copied!' : 'Copy again'}
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
                        isCopied
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                          : 'border-white/[0.12] bg-white/[0.06] text-slate-200 hover:border-white/30 hover:bg-white/[0.15] hover:text-white'
                      }`}
                    >
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 break-words text-[13px] leading-snug text-white/95">
                        {entry.text}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-slate-400">
                        {isCopied ? 'Copied to clipboard' : formatCompactTimestamp(entry.copiedAt)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Footer Clear Button */}
          <div className="flex shrink-0 items-center justify-between border-t border-white/[0.08] bg-black/25 px-3.5 py-2">
            <span className="text-[11px] text-slate-400 tabular-nums">
              {clipboardHistory.length} {clipboardHistory.length === 1 ? 'item' : 'items'}
            </span>
            <button
              type="button"
              data-testid="clipboard-clear-btn"
              disabled={clipboardHistory.length === 0}
              onClick={onClearClipboardHistory}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-rose-500/20 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-200"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
