import { Settings } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AiLauncherDock } from './components/AiLauncherDock';
import { BackgroundLayer } from './components/BackgroundLayer';
import { BookmarksBar } from './components/BookmarksBar';
import { ClockHero } from './components/ClockHero';
import { CustomizableElement } from './components/CustomizableElement';
import { CustomizeToolbar } from './components/CustomizeToolbar';
import { GamingNewsFeedDrawer } from './components/GamingNewsFeedDrawer';
import { GamingNewsSection } from './components/GamingNewsSection';
import { ModeSwitcher } from './components/ModeSwitcher';
import { SearchBar } from './components/SearchBar';
import { SearchQuickUtilityBar } from './components/SearchQuickUtilityBar';
import { SettingsDrawer, type SettingsView } from './components/SettingsDrawer';
import { ShortcutModal } from './components/ShortcutModal';
import { ShortcutsPopout } from './components/ShortcutsPopout';
import { WidgetsCanvas } from './components/WidgetsCanvas';
import { getBundledSavedModeVideos } from './data/bundledVideos';
import {
  DEFAULT_BACKGROUNDS_BY_MODE,
  DEFAULT_BOOKMARKS_BY_MODE,
  DEFAULT_SETTINGS,
  DEFAULT_SHORTCUTS_BY_MODE,
  MODE_ORDER,
} from './data/defaults';
import type {
  BackgroundSettings,
  BookmarkItem,
  DashboardSettings,
  ElementTransform,
  InterfaceElementId,
  ShortcutItem,
  StoredDashboardState,
  WorkspaceMode,
} from './types/dashboard';
import {
  createChromeBookmark,
  fetchChromeBookmarks,
  isChromeBookmarksAvailable,
  removeChromeBookmark,
  subscribeToChromeBookmarkChanges,
} from './utils/bookmarks';
import { formatClock } from './utils/clock';
import {
  createDefaultInterfaceLayoutsByMode,
  hasCustomInterfaceLayout,
  resetModeInterfaceLayout,
  syncInterfaceLayoutsFromMode,
  updateModeElementTransform,
} from './utils/layoutCustomization';
import {
  createDefaultWidgetPlacements,
  createDefaultWidgetsByMode,
  syncWidgetsFromMode,
  updateModeWidgetPlacement,
} from './utils/widgets';
import {
  clearClipboardHistory,
  clearModeRecentSites,
  clearSuppressedClipboardTexts,
  createEmptyRecentSitesByMode,
  readClearedClipboardTexts,
  recordClipboardText,
  recordRecentSite,
  shouldAutoImportClipboardText,
  writeClearedClipboardTexts,
} from './utils/quickHistory';
import {
  createShortcutItem,
  removeShortcutItem,
  reorderShortcuts,
  toggleShortcutPin,
  updateShortcutItem,
} from './utils/shortcuts';
import {
  loadDashboardState,
  mergeDashboardState,
  saveDashboardState,
  subscribeToExternalStateChanges,
} from './utils/storage';
import {
  buildBackgroundPatchFromSavedModeMedia,
  hasSavedModeMedia,
  recoverModeVideosFromIndexedDb,
} from './utils/videoStorage';
import { resolveAllModeThemes, resolveClockTheme } from './utils/modeTheme';
import {
  fetchGamingNewsFeed,
  isGamingNewsCacheFresh,
  readCachedGamingNews,
  readGamingNewsCountryPreference,
  resolveEffectiveNewsCountry,
  writeGamingNewsCountryPreference,
  type GamingNewsCountryPreference,
} from './utils/gamingNews';
import {
  detectBrowserCountryCode,
  getCountryDisplayName,
} from './utils/gamingNewsCountry';
import type { GamingNewsItem } from './utils/gamingNewsParser';

function isTypingElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export default function App() {
  const [state, setState] = useState<StoredDashboardState>(() => mergeDashboardState(null));
  const [hydrated, setHydrated] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());

  // Chrome bookmarks when running as installed extension
  const [chromeBookmarks, setChromeBookmarks] = useState<BookmarkItem[] | null>(null);
  const usingChromeBookmarks = isChromeBookmarksAvailable() && chromeBookmarks !== null;

  // UI overlays
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsView, setSettingsView] = useState<SettingsView>('home');
  const [customizeMode, setCustomizeMode] = useState(false);
  const [gamingNewsFeedOpen, setGamingNewsFeedOpen] = useState(false);
  const [detectedNewsCountry] = useState<string>(() => detectBrowserCountryCode());
  const [gamingNewsCountryPref, setGamingNewsCountryPref] =
    useState<GamingNewsCountryPreference>(() => readGamingNewsCountryPreference());
  const activeNewsCountryCode = resolveEffectiveNewsCountry(gamingNewsCountryPref);
  const activeNewsCountryName = getCountryDisplayName(activeNewsCountryCode);
  const gamingNewsRequestSeqRef = useRef(0);
  const [gamingNewsItems, setGamingNewsItems] = useState<GamingNewsItem[]>(() => {
    const cached = readCachedGamingNews(activeNewsCountryCode);
    return cached?.items ?? [];
  });
  const [gamingNewsFetchedAt, setGamingNewsFetchedAt] = useState<string | null>(() => {
    const cached = readCachedGamingNews(activeNewsCountryCode);
    return cached?.fetchedAt ?? null;
  });
  const [gamingNewsSources, setGamingNewsSources] = useState<string[]>(() => {
    const cached = readCachedGamingNews(activeNewsCountryCode);
    return cached?.sources ?? [];
  });
  const [gamingNewsLoading, setGamingNewsLoading] = useState(false);
  const [gamingNewsRefreshing, setGamingNewsRefreshing] = useState(false);
  const [gamingNewsError, setGamingNewsError] = useState<string | null>(null);
  const [shortcutModal, setShortcutModal] = useState<{
    open: boolean;
    mode: 'add' | 'edit';
    target: ShortcutItem | null;
  }>({ open: false, mode: 'add', target: null });

  const openSettings = useCallback((view: SettingsView = 'home') => {
    setCustomizeMode(false);
    setGamingNewsFeedOpen(false);
    setSettingsView(view);
    setSettingsOpen(true);
  }, []);

  // Storage runtime state
  const [storageError, setStorageError] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Hydrate persisted state from chrome.storage.local or localStorage
  useEffect(() => {
    let active = true;
    loadDashboardState().then(async (loaded) => {
      if (!active) return;
      const { recovered, deadModes } = await recoverModeVideosFromIndexedDb(
        loaded.settings.savedModeVideos,
        loaded.settings.backgroundsByMode,
      );
      if (!active) return;
      const recoveredModes = Object.keys(recovered) as WorkspaceMode[];
      if (recoveredModes.length > 0 || deadModes.length > 0) {
        const nextSaved = { ...loaded.settings.savedModeVideos, ...recovered };
        const nextBackgrounds = { ...loaded.settings.backgroundsByMode };

        const bundledDefaults = getBundledSavedModeVideos();
        for (const deadMode of deadModes) {
          nextSaved[deadMode] = bundledDefaults[deadMode];
          if (nextBackgrounds[deadMode].customVideoId) {
            nextBackgrounds[deadMode] = {
              ...DEFAULT_BACKGROUNDS_BY_MODE[deadMode],
            };
          }
        }

        for (const mode of recoveredModes) {
          const entry = recovered[mode];
          const currentBg = nextBackgrounds[mode];
          if (
            entry &&
            currentBg.mode === 'video' &&
            currentBg.customVideoId &&
            currentBg.customVideoId !== entry.customVideoId
          ) {
            nextBackgrounds[mode] = {
              ...currentBg,
              mode: 'video',
              customVideoId: entry.customVideoId,
              customVideoUrl: entry.customVideoUrl,
              customVideoName: entry.customVideoName,
            };
          }
        }

        setState({
          ...loaded,
          settings: {
            ...loaded.settings,
            savedModeVideos: nextSaved,
            backgroundsByMode: nextBackgrounds,
          },
        });
      } else {
        setState(loaded);
      }
      setHydrated(true);
    });

    const unsubscribe = subscribeToExternalStateChanges((nextState) => {
      if (active) setState(nextState);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Load & live-sync Chrome Bookmarks when running inside Chrome Extension
  useEffect(() => {
    if (!isChromeBookmarksAvailable()) return;
    let active = true;
    const syncBookmarks = () => {
      void fetchChromeBookmarks().then((items) => {
        if (active && items) setChromeBookmarks(items);
      });
    };
    syncBookmarks();
    const unsubscribe = subscribeToChromeBookmarkChanges(syncBookmarks);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Persist changes back to chrome.storage.local / localStorage
  useEffect(() => {
    if (!hydrated) return;
    let active = true;
    saveDashboardState(state).then((result) => {
      if (!active) return;
      setStorageError(result.ok ? null : (result.error ?? 'Failed to save changes.'));
    });
    return () => {
      active = false;
    };
  }, [state, hydrated]);

  // Live 1-second clock timer
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Global keyboard shortcuts: Escape exits customize mode, '/' focuses search, Alt+1/2/3 switches modes
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && customizeMode) {
        setCustomizeMode(false);
        return;
      }

      if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (
          isTypingElement(event.target) ||
          settingsOpen ||
          shortcutModal.open ||
          customizeMode ||
          gamingNewsFeedOpen
        ) {
          return;
        }
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (event.altKey && !event.ctrlKey && !event.metaKey) {
        const index = Number(event.key) - 1;
        if (index >= 0 && index < MODE_ORDER.length) {
          event.preventDefault();
          const nextMode = MODE_ORDER[index];
          setState((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              activeMode: nextMode,
            },
          }));
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settingsOpen, shortcutModal.open, customizeMode, gamingNewsFeedOpen]);

  const handleChangeMode = useCallback((mode: WorkspaceMode) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        activeMode: mode,
      },
    }));
  }, []);

  const handleUpdateSettings = useCallback(
    (updater: (prev: DashboardSettings) => DashboardSettings) => {
      setState((prev) => ({
        ...prev,
        settings: updater(prev.settings),
      }));
    },
    [],
  );

  const handleUpdateElementTransform = useCallback(
    (id: InterfaceElementId, next: ElementTransform) => {
      handleUpdateSettings((prev) => ({
        ...prev,
        interfaceLayoutsByMode: updateModeElementTransform(
          prev.interfaceLayoutsByMode,
          prev.activeMode,
          id,
          next,
          prev.syncLayoutAcrossModes,
        ),
      }));
    },
    [handleUpdateSettings],
  );

  const handleResetInterfaceLayout = useCallback(() => {
    handleUpdateSettings((prev) => ({
      ...prev,
      interfaceLayoutsByMode: resetModeInterfaceLayout(
        prev.interfaceLayoutsByMode,
        prev.activeMode,
        prev.syncLayoutAcrossModes,
      ),
    }));
  }, [handleUpdateSettings]);

  const handleToggleSyncLayoutAcrossModes = useCallback(
    (nextEnabled: boolean) => {
      handleUpdateSettings((prev) => {
        if (!nextEnabled) {
          return {
            ...prev,
            syncLayoutAcrossModes: false,
          };
        }
        return {
          ...prev,
          syncLayoutAcrossModes: true,
          interfaceLayoutsByMode: syncInterfaceLayoutsFromMode(
            prev.interfaceLayoutsByMode,
            prev.activeMode,
          ),
          widgetsByMode: syncWidgetsFromMode(prev.widgetsByMode, prev.activeMode),
        };
      });
    },
    [handleUpdateSettings],
  );

  const activeMode = state.settings.activeMode;
  const activeBackground = state.settings.backgroundsByMode[activeMode];
  const activeShortcuts = state.shortcutsByMode[activeMode];
  const activeBookmarks = usingChromeBookmarks
    ? chromeBookmarks ?? []
    : state.bookmarksByMode[activeMode];
  const modeThemes = useMemo(
    () => resolveAllModeThemes(state.settings.modeThemeColors),
    [state.settings.modeThemeColors],
  );
  const theme = modeThemes[activeMode];
  const clockTheme = useMemo(
    () =>
      resolveClockTheme(
        activeMode,
        state.settings.modeThemeColors,
        state.settings.clockColorsByMode,
      ),
    [activeMode, state.settings.modeThemeColors, state.settings.clockColorsByMode],
  );
  const layout = state.settings.interfaceLayoutsByMode[activeMode];
  const activeWidgets = state.settings.widgetsByMode[activeMode];

  const clock = useMemo(
    () => formatClock(now, state.settings.userName),
    [now, state.settings.userName],
  );

  const isGamingNewsEnabled =
    activeMode === 'gaming' && state.settings.showGamingNews && !state.settings.focusMode;

  const loadGamingNews = useCallback(
    async (forceRefresh = false, countryOverride?: string) => {
      const targetCountry = countryOverride ?? activeNewsCountryCode;
      const reqId = ++gamingNewsRequestSeqRef.current;
      setGamingNewsError(null);
      if (forceRefresh) {
        setGamingNewsRefreshing(true);
      } else {
        setGamingNewsLoading(true);
      }
      try {
        const payload = await fetchGamingNewsFeed(forceRefresh, targetCountry);
        if (reqId !== gamingNewsRequestSeqRef.current) return;
        setGamingNewsItems(payload.items);
        setGamingNewsFetchedAt(payload.fetchedAt);
        setGamingNewsSources(payload.sources);
      } catch (err) {
        if (reqId !== gamingNewsRequestSeqRef.current) return;
        setGamingNewsError(
          err instanceof Error ? err.message : 'Unable to fetch latest gaming news right now.',
        );
      } finally {
        if (reqId === gamingNewsRequestSeqRef.current) {
          setGamingNewsLoading(false);
          setGamingNewsRefreshing(false);
        }
      }
    },
    [activeNewsCountryCode],
  );

  const handleChangeGamingNewsCountry = useCallback((nextPref: GamingNewsCountryPreference) => {
    writeGamingNewsCountryPreference(nextPref);
    setGamingNewsCountryPref(nextPref);
  }, []);

  // Auto-close feed overlay when leaving Gaming mode, disabling section, or entering customize/focus mode
  useEffect(() => {
    if (!isGamingNewsEnabled || customizeMode) {
      setGamingNewsFeedOpen(false);
    }
  }, [isGamingNewsEnabled, customizeMode]);

  // Fetch & auto-update live global + country-specific gaming news when in Gaming mode
  useEffect(() => {
    if (!isGamingNewsEnabled) return;

    const cached = readCachedGamingNews(activeNewsCountryCode);
    if (cached && cached.items.length > 0) {
      setGamingNewsItems(cached.items);
      setGamingNewsFetchedAt(cached.fetchedAt);
      setGamingNewsSources(cached.sources);
    } else {
      setGamingNewsItems([]);
      setGamingNewsFetchedAt(null);
      setGamingNewsSources([]);
    }

    if (!isGamingNewsCacheFresh(cached)) {
      void loadGamingNews(false, activeNewsCountryCode);
    }

    const intervalId = window.setInterval(() => {
      void loadGamingNews(false, activeNewsCountryCode);
    }, 15 * 60 * 1000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        const latestCache = readCachedGamingNews(activeNewsCountryCode);
        if (!isGamingNewsCacheFresh(latestCache)) {
          void loadGamingNews(false, activeNewsCountryCode);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isGamingNewsEnabled, activeNewsCountryCode, loadGamingNews]);

  const handleUpdateActiveBackground = (patch: Partial<BackgroundSettings>) => {
    setState((prev) => {
      const mode = prev.settings.activeMode;
      return {
        ...prev,
        settings: {
          ...prev.settings,
          backgroundsByMode: {
            ...prev.settings.backgroundsByMode,
            [mode]: {
              ...prev.settings.backgroundsByMode[mode],
              ...patch,
            },
          },
        },
      };
    });
  };

  const handleSaveShortcut = (payload: { name: string; url: string; customIcon?: string }) => {
    setState((prev) => {
      const mode = prev.settings.activeMode;
      const currentList = prev.shortcutsByMode[mode];
      const nextList =
        shortcutModal.mode === 'edit' && shortcutModal.target
          ? updateShortcutItem(currentList, shortcutModal.target.id, payload)
          : [...currentList, createShortcutItem(payload)];

      return {
        ...prev,
        shortcutsByMode: {
          ...prev.shortcutsByMode,
          [mode]: nextList,
        },
      };
    });
    setShortcutModal({ open: false, mode: 'add', target: null });
  };

  const handleDeleteShortcut = (shortcut: ShortcutItem) => {
    setState((prev) => {
      const mode = prev.settings.activeMode;
      return {
        ...prev,
        shortcutsByMode: {
          ...prev.shortcutsByMode,
          [mode]: removeShortcutItem(prev.shortcutsByMode[mode], shortcut.id),
        },
      };
    });
    if (shortcutModal.target?.id === shortcut.id) {
      setShortcutModal({ open: false, mode: 'add', target: null });
    }
  };

  const handleReorderShortcuts = (sourceId: string, targetId: string) => {
    setState((prev) => {
      const mode = prev.settings.activeMode;
      return {
        ...prev,
        shortcutsByMode: {
          ...prev.shortcutsByMode,
          [mode]: reorderShortcuts(prev.shortcutsByMode[mode], sourceId, targetId),
        },
      };
    });
  };

  const handleTogglePinShortcut = (shortcut: ShortcutItem) => {
    setState((prev) => {
      const mode = prev.settings.activeMode;
      return {
        ...prev,
        shortcutsByMode: {
          ...prev.shortcutsByMode,
          [mode]: toggleShortcutPin(prev.shortcutsByMode[mode], shortcut.id),
        },
      };
    });
  };

  const handleAddBookmark = async (title: string, url: string) => {
    if (usingChromeBookmarks) {
      const created = await createChromeBookmark(title, url);
      if (created) {
        setChromeBookmarks((prev) => [...(prev ?? []), created]);
        return;
      }
    }

    const item: BookmarkItem = {
      id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      url,
    };
    setState((prev) => {
      const mode = prev.settings.activeMode;
      return {
        ...prev,
        bookmarksByMode: {
          ...prev.bookmarksByMode,
          [mode]: [...prev.bookmarksByMode[mode], item],
        },
      };
    });
  };

  const handleRemoveBookmark = async (bookmark: BookmarkItem) => {
    if (bookmark.fromChrome) {
      await removeChromeBookmark(bookmark.id);
      setChromeBookmarks((prev) => (prev ?? []).filter((b) => b.id !== bookmark.id));
      return;
    }

    setState((prev) => {
      const mode = prev.settings.activeMode;
      return {
        ...prev,
        bookmarksByMode: {
          ...prev.bookmarksByMode,
          [mode]: prev.bookmarksByMode[mode].filter((b) => b.id !== bookmark.id),
        },
      };
    });
  };

  const handleVisitSite = useCallback((site: { title: string; url: string }) => {
    setState((prev) => ({
      ...prev,
      recentSitesByMode: recordRecentSite(
        prev.recentSitesByMode,
        prev.settings.activeMode,
        site,
      ),
    }));
  }, []);

  const handleClearRecentSites = useCallback(() => {
    setState((prev) => ({
      ...prev,
      recentSitesByMode: clearModeRecentSites(
        prev.recentSitesByMode,
        prev.settings.activeMode,
      ),
    }));
  }, []);

  const handleSaveClipboardText = useCallback(
    (text: string, options?: { manual?: boolean }) => {
      const isManual = options?.manual ?? false;
      if (!isManual) {
        const suppressed = readClearedClipboardTexts();
        if (!shouldAutoImportClipboardText(text, suppressed)) {
          return;
        }
      }
      clearSuppressedClipboardTexts();
      setState((prev) => {
        const next = recordClipboardText(prev.clipboardHistory, text);
        if (next === prev.clipboardHistory) return prev;
        return {
          ...prev,
          clipboardHistory: next,
        };
      });
    },
    [],
  );

  const handleClearClipboardHistory = useCallback(() => {
    setState((prev) => {
      const existingSuppressed = readClearedClipboardTexts();
      const clearedTexts = [
        ...existingSuppressed,
        ...prev.clipboardHistory.map((entry) => entry.text),
      ];
      writeClearedClipboardTexts(clearedTexts);

      if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
        void navigator.clipboard
          .readText()
          .then((currentSystemText) => {
            if (currentSystemText && currentSystemText.trim().length > 0) {
              writeClearedClipboardTexts([
                ...readClearedClipboardTexts(),
                currentSystemText,
              ]);
            }
          })
          .catch(() => {
            // Clipboard read not permitted; history entries are already suppressed
          });
      }

      return {
        ...prev,
        clipboardHistory: clearClipboardHistory(),
      };
    });
  }, []);

  // Capture copied, cut, and pasted text globally into shared cross-mode Clipboard history
  useEffect(() => {
    const readSelectedText = (): string => {
      const activeEl = document.activeElement;
      if (
        activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement
      ) {
        const start = activeEl.selectionStart ?? 0;
        const end = activeEl.selectionEnd ?? 0;
        if (end > start) {
          return activeEl.value.slice(start, end);
        }
      }
      return window.getSelection()?.toString() ?? '';
    };

    const handleCopyOrCut = (event: ClipboardEvent) => {
      const fromEvent = event.clipboardData?.getData('text/plain') ?? '';
      const text = fromEvent.trim() ? fromEvent : readSelectedText();
      if (text.trim().length > 0) {
        handleSaveClipboardText(text, { manual: true });
      }
    };

    const handlePaste = (event: ClipboardEvent) => {
      const text = event.clipboardData?.getData('text/plain') ?? '';
      if (text.trim().length > 0) {
        handleSaveClipboardText(text, { manual: true });
      }
    };

    const handleWindowFocus = () => {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.readText) return;
      void navigator.clipboard
        .readText()
        .then((text) => {
          if (text && text.trim().length > 0) {
            handleSaveClipboardText(text, { manual: false });
          }
        })
        .catch(() => {
          // Browser denied silent clipboard read; user can still copy/paste or click Paste
        });
    };

    window.addEventListener('copy', handleCopyOrCut);
    window.addEventListener('cut', handleCopyOrCut);
    window.addEventListener('paste', handlePaste);
    window.addEventListener('focus', handleWindowFocus);
    return () => {
      window.removeEventListener('copy', handleCopyOrCut);
      window.removeEventListener('cut', handleCopyOrCut);
      window.removeEventListener('paste', handlePaste);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [handleSaveClipboardText]);

  const handleResetCurrentMode = () => {
    setState((prev) => {
      const mode = prev.settings.activeMode;
      const savedMedia = prev.settings.savedModeVideos[mode];
      const defaultBgForMode: BackgroundSettings =
        savedMedia && hasSavedModeMedia(savedMedia)
          ? {
              ...DEFAULT_BACKGROUNDS_BY_MODE[mode],
              ...buildBackgroundPatchFromSavedModeMedia(savedMedia),
            }
          : { ...DEFAULT_BACKGROUNDS_BY_MODE[mode] };

      const nextModeThemeColors = { ...(prev.settings.modeThemeColors ?? {}) };
      delete nextModeThemeColors[mode];
      const nextClockColorsByMode = { ...(prev.settings.clockColorsByMode ?? {}) };
      delete nextClockColorsByMode[mode];

      return {
        ...prev,
        shortcutsByMode: {
          ...prev.shortcutsByMode,
          [mode]: [...DEFAULT_SHORTCUTS_BY_MODE[mode]],
        },
        bookmarksByMode: {
          ...prev.bookmarksByMode,
          [mode]: [...DEFAULT_BOOKMARKS_BY_MODE[mode]],
        },
        settings: {
          ...prev.settings,
          modeThemeColors: nextModeThemeColors,
          clockColorsByMode: nextClockColorsByMode,
          interfaceLayoutsByMode: resetModeInterfaceLayout(
            prev.settings.interfaceLayoutsByMode,
            mode,
            prev.settings.syncLayoutAcrossModes,
          ),
          widgetsByMode: prev.settings.syncLayoutAcrossModes
            ? createDefaultWidgetsByMode()
            : {
                ...prev.settings.widgetsByMode,
                [mode]: createDefaultWidgetPlacements(),
              },
          backgroundsByMode: {
            ...prev.settings.backgroundsByMode,
            [mode]: defaultBgForMode,
          },
        },
      };
    });
  };

  const handleResetAll = () => {
    setState((prev) => {
      const saved = prev.settings.savedModeVideos;
      const buildModeDefault = (mode: WorkspaceMode): BackgroundSettings => {
        const media = saved[mode];
        if (media && hasSavedModeMedia(media)) {
          return {
            ...DEFAULT_BACKGROUNDS_BY_MODE[mode],
            ...buildBackgroundPatchFromSavedModeMedia(media),
          };
        }
        return { ...DEFAULT_BACKGROUNDS_BY_MODE[mode] };
      };

      return {
        shortcutsByMode: {
          working: [...DEFAULT_SHORTCUTS_BY_MODE.working],
          gaming: [...DEFAULT_SHORTCUTS_BY_MODE.gaming],
          chill: [...DEFAULT_SHORTCUTS_BY_MODE.chill],
        },
        bookmarksByMode: {
          working: [...DEFAULT_BOOKMARKS_BY_MODE.working],
          gaming: [...DEFAULT_BOOKMARKS_BY_MODE.gaming],
          chill: [...DEFAULT_BOOKMARKS_BY_MODE.chill],
        },
        recentSitesByMode: createEmptyRecentSitesByMode(),
        clipboardHistory: [],
        settings: {
          ...DEFAULT_SETTINGS,
          savedModeVideos: saved,
          interfaceLayoutsByMode: createDefaultInterfaceLayoutsByMode(),
          widgetsByMode: createDefaultWidgetsByMode(),
          backgroundsByMode: {
            working: buildModeDefault('working'),
            gaming: buildModeDefault('gaming'),
            chill: buildModeDefault('chill'),
          },
        },
        cachedWeather: null,
      };
    });
  };

  const focusMode = state.settings.focusMode;

  return (
    <div
      data-mode={activeMode}
      data-focus-mode={focusMode ? 'on' : 'off'}
      data-customize-mode={customizeMode ? 'on' : 'off'}
      className="relative isolate flex min-h-screen w-full flex-col justify-between overflow-x-hidden text-slate-100"
    >
      <BackgroundLayer background={activeBackground} activeMode={activeMode} theme={theme} />

      {/* Live Customize Layout Floating Bar */}
      {customizeMode && (
        <CustomizeToolbar
          activeMode={activeMode}
          theme={theme}
          hasChanges={hasCustomInterfaceLayout(layout)}
          syncLayoutAcrossModes={state.settings.syncLayoutAcrossModes}
          onToggleSyncLayout={() =>
            handleToggleSyncLayoutAcrossModes(!state.settings.syncLayoutAcrossModes)
          }
          onResetAll={handleResetInterfaceLayout}
          onDone={() => setCustomizeMode(false)}
        />
      )}

      {/* TOP SECTION (pointer-events-none wrapper so dragged widgets never get trapped at top edge) */}
      <header className={`pointer-events-none relative ${customizeMode ? '' : 'z-30'} flex w-full flex-col items-center gap-3 px-5 pt-5 sm:px-8 sm:pt-6`}>
        <div className="flex w-full items-center justify-between gap-3">
          {/* Top-Left: Working / Gaming / Chill Mode Switcher */}
          <div className="pointer-events-auto flex items-center">
            {!focusMode && (
              <CustomizableElement
                id="modeSwitcher"
                customizeMode={customizeMode}
                transform={layout.modeSwitcher}
                accentHex={theme.accentHex}
                transformOrigin="top left"
                onChange={(next) => handleUpdateElementTransform('modeSwitcher', next)}
              >
                <ModeSwitcher
                  activeMode={activeMode}
                  modeThemes={modeThemes}
                  customizeMode={customizeMode}
                  onChangeMode={handleChangeMode}
                />
              </CustomizableElement>
            )}
          </div>
          <div className="pointer-events-auto flex items-center justify-end">
            {isGamingNewsEnabled && (
              <CustomizableElement
                id="gamingNews"
                customizeMode={customizeMode}
                transform={layout.gamingNews}
                accentHex={theme.accentHex}
                transformOrigin="top right"
                onChange={(next) => handleUpdateElementTransform('gamingNews', next)}
              >
                <GamingNewsSection
                  items={gamingNewsItems}
                  countryName={activeNewsCountryName}
                  loading={gamingNewsLoading}
                  error={gamingNewsError}
                  customizeMode={customizeMode}
                  feedOpen={gamingNewsFeedOpen}
                  onOpenFeed={() => setGamingNewsFeedOpen(true)}
                  onRetry={() => void loadGamingNews(true, activeNewsCountryCode)}
                />
              </CustomizableElement>
            )}
          </div>
        </div>

        {/* Optional Draggable & Resizable Bookmarks Bar */}
        {!focusMode && state.settings.showBookmarks && (
          <div className="pointer-events-none flex w-full justify-center pt-1">
            <CustomizableElement
              id="bookmarks"
              customizeMode={customizeMode}
              transform={layout.bookmarks}
              accentHex={theme.accentHex}
              transformOrigin="top center"
              className="pointer-events-auto max-w-[min(980px,calc(100vw-32px))]"
              directDragHandleSelector="[data-bookmarks-drag-handle]"
              onChange={(next) => handleUpdateElementTransform('bookmarks', next)}
            >
              <BookmarksBar
                bookmarks={activeBookmarks}
                activeMode={activeMode}
                theme={theme}
                customizeMode={customizeMode}
                isUsingChromeBookmarks={usingChromeBookmarks}
                onAddBookmark={handleAddBookmark}
                onRemoveBookmark={handleRemoveBookmark}
                onVisitSite={handleVisitSite}
              />
            </CustomizableElement>
          </div>
        )}
      </header>

      {/* CENTRE SECTION: Clean Clock + Search Bar */}
      <main className={`relative ${customizeMode ? '' : 'z-20'} mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 py-8 sm:px-8`}>
        {state.settings.showClock && (
          <CustomizableElement
            id="clock"
            customizeMode={customizeMode}
            transform={layout.clock}
            accentHex={theme.accentHex}
            onChange={(next) => handleUpdateElementTransform('clock', next)}
          >
            <ClockHero
              clock={clock}
              clockStyle={state.settings.clockStyle}
              showSeconds={state.settings.showSeconds}
              activeMode={activeMode}
              theme={clockTheme}
              focusMode={focusMode}
            />
          </CustomizableElement>
        )}

        <div className={`${state.settings.showClock ? 'mt-8' : ''} flex w-full justify-center`}>
          <CustomizableElement
            id="search"
            customizeMode={customizeMode}
            transform={layout.search}
            accentHex={theme.accentHex}
            className="w-full max-w-[640px]"
            onChange={(next) => handleUpdateElementTransform('search', next)}
          >
            <SearchBar
              inputRef={searchInputRef}
              activeMode={activeMode}
              theme={theme}
              customizeMode={customizeMode}
              userName={state.settings.userName}
              selectedEngineId={state.settings.searchEngineId}
              customEngines={state.settings.customSearchEngines}
              onSelectEngine={(engineId) =>
                handleUpdateSettings((prev) => ({
                  ...prev,
                  searchEngineId: engineId,
                }))
              }
              onAddCustomEngine={(engine) =>
                handleUpdateSettings((prev) => ({
                  ...prev,
                  customSearchEngines: [...prev.customSearchEngines, engine],
                }))
              }
              onRemoveCustomEngine={(engineId) =>
                handleUpdateSettings((prev) => ({
                  ...prev,
                  customSearchEngines: prev.customSearchEngines.filter((e) => e.id !== engineId),
                  searchEngineId:
                    prev.searchEngineId === engineId ? 'auto' : prev.searchEngineId,
                }))
              }
              onVisitSite={handleVisitSite}
            />
            {!focusMode && (
              <SearchQuickUtilityBar
                activeMode={activeMode}
                theme={theme}
                customizeMode={customizeMode}
                showRecentSites={state.settings.showRecentSites}
                showClipboardHistory={state.settings.showClipboardHistory}
                recentSites={state.recentSitesByMode[activeMode]}
                clipboardHistory={state.clipboardHistory}
                onVisitSite={handleVisitSite}
                onClearRecentSites={handleClearRecentSites}
                onSaveClipboardText={handleSaveClipboardText}
                onClearClipboardHistory={handleClearClipboardHistory}
              />
            )}
          </CustomizableElement>
        </div>
      </main>

      {/* BOTTOM SECTION: Spherical AI Launcher on Left, Circular Settings Button on Right */}
      <footer className={`pointer-events-none relative ${customizeMode ? '' : 'z-20'} flex w-full items-center justify-between gap-4 px-5 pb-5 sm:px-8 sm:pb-6`}>
        <div className="flex min-h-[44px] items-center">
          {!focusMode && state.settings.showAiDock && (
            <CustomizableElement
              id="aiDock"
              customizeMode={customizeMode}
              transform={layout.aiDock}
              accentHex={theme.accentHex}
              transformOrigin="bottom left"
              onChange={(next) => handleUpdateElementTransform('aiDock', next)}
            >
              <AiLauncherDock
                activeMode={activeMode}
                theme={theme}
                customizeMode={customizeMode}
                customAiTools={state.settings.customAiTools}
                onAddCustomAi={(tool) =>
                  handleUpdateSettings((prev) => ({
                    ...prev,
                    customAiTools: [...prev.customAiTools, tool],
                  }))
                }
                onRemoveCustomAi={(toolId) =>
                  handleUpdateSettings((prev) => ({
                    ...prev,
                    customAiTools: prev.customAiTools.filter((item) => item.id !== toolId),
                  }))
                }
                onVisitSite={handleVisitSite}
              />
            </CustomizableElement>
          )}
        </div>

        <div className="flex min-h-[44px] items-center">
          <CustomizableElement
            id="settingsButton"
            customizeMode={customizeMode}
            transform={layout.settingsButton}
            accentHex={theme.accentHex}
            transformOrigin="bottom right"
            onChange={(next) => handleUpdateElementTransform('settingsButton', next)}
          >
            <button
              type="button"
              data-testid="bottom-right-settings-button"
              onClick={() => {
                if (customizeMode) return;
                openSettings('home');
              }}
              aria-label="Open settings"
              title="Settings"
              className="glass-search pointer-events-auto group flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-100 shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-all duration-200 hover:scale-105 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              style={
                settingsOpen
                  ? {
                      borderColor: 'rgba(255, 255, 255, 0.7)',
                      boxShadow: '0 12px 32px rgba(0, 0, 0, 0.55)',
                      color: '#ffffff',
                    }
                  : undefined
              }
            >
              <Settings
                className="h-[19px] w-[19px] transition-transform duration-300 group-hover:rotate-45"
                aria-hidden="true"
              />
            </button>
          </CustomizableElement>
        </div>
      </footer>

      {/* Draggable & Resizable Floating Screen Widgets */}
      {!focusMode && (
        <WidgetsCanvas
          activeMode={activeMode}
          theme={theme}
          now={now}
          customizeMode={customizeMode}
          widgets={activeWidgets}
          widgetData={state.settings.widgetData}
          onUpdatePlacement={(id, patch) =>
            handleUpdateSettings((prev) => ({
              ...prev,
              widgetsByMode: updateModeWidgetPlacement(
                prev.widgetsByMode,
                prev.activeMode,
                id,
                patch,
                prev.syncLayoutAcrossModes,
              ),
            }))
          }
          onUpdateWidgetData={(updater) =>
            handleUpdateSettings((prev) => ({
              ...prev,
              widgetData: updater(prev.widgetData),
            }))
          }
        />
      )}

      {/* Left-Edge Circular Shortcuts Arrow & Pop-Out Drawer */}
      {!focusMode && state.settings.showShortcuts && (
        <ShortcutsPopout
          shortcuts={activeShortcuts}
          activeMode={activeMode}
          theme={theme}
          customizeMode={customizeMode}
          transform={layout.shortcuts}
          onChangeTransform={(next) => handleUpdateElementTransform('shortcuts', next)}
          onAddClick={() => setShortcutModal({ open: true, mode: 'add', target: null })}
          onEditClick={(item) => setShortcutModal({ open: true, mode: 'edit', target: item })}
          onDeleteClick={handleDeleteShortcut}
          onTogglePin={handleTogglePinShortcut}
          onReorder={handleReorderShortcuts}
          onVisitSite={handleVisitSite}
        />
      )}

      {/* Modals & Drawers */}
      <ShortcutModal
        open={shortcutModal.open}
        mode={shortcutModal.mode}
        activeWorkspaceMode={activeMode}
        theme={theme}
        initialShortcut={shortcutModal.target}
        onClose={() => setShortcutModal({ open: false, mode: 'add', target: null })}
        onSave={handleSaveShortcut}
        onDelete={handleDeleteShortcut}
      />

      <GamingNewsFeedDrawer
        open={gamingNewsFeedOpen && isGamingNewsEnabled}
        items={gamingNewsItems}
        fetchedAt={gamingNewsFetchedAt}
        sources={gamingNewsSources}
        countryPreference={gamingNewsCountryPref}
        detectedCountryCode={detectedNewsCountry}
        activeCountryCode={activeNewsCountryCode}
        activeCountryName={activeNewsCountryName}
        loading={gamingNewsLoading}
        refreshing={gamingNewsRefreshing}
        error={gamingNewsError}
        onClose={() => setGamingNewsFeedOpen(false)}
        onRefresh={() => void loadGamingNews(true, activeNewsCountryCode)}
        onChangeCountry={handleChangeGamingNewsCountry}
        onVisitSite={handleVisitSite}
      />

      <SettingsDrawer
        open={settingsOpen}
        initialView={settingsView}
        settings={state.settings}
        storageError={storageError}
        onClose={() => setSettingsOpen(false)}
        onEnterCustomizeMode={() => {
          setSettingsOpen(false);
          setCustomizeMode(true);
        }}
        onResetInterfaceLayout={handleResetInterfaceLayout}
        onToggleSyncLayoutAcrossModes={handleToggleSyncLayoutAcrossModes}
        onUpdateSettings={handleUpdateSettings}
        onUpdateActiveBackground={handleUpdateActiveBackground}
        onResetCurrentMode={handleResetCurrentMode}
        onResetAll={handleResetAll}
      />
    </div>
  );
}
