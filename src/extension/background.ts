import {
  buildCountryGamingNewsSources,
  getCountryDisplayName,
  normalizeCountryCode,
} from '../utils/gamingNewsCountry';
import {
  GAMING_NEWS_SOURCES,
  mergeAndRankGamingNews,
  parseRssFeedXml,
  type GamingFeedSource,
  type GamingNewsFeedResponse,
  type GamingNewsItem,
} from '../utils/gamingNewsParser';
import {
  createShortcutFromChromeTab,
  getNextWorkspaceMode,
  type ExtensionMessageRequest,
  type ExtensionMessageResponse,
} from '../utils/extensionBridge';
import { recordClipboardText } from '../utils/quickHistory';
import { navigateToShadowUrl } from '../utils/search';
import { loadDashboardState, saveDashboardState } from '../utils/storage';
import type { WorkspaceMode } from '../types/dashboard';

interface ChromeServiceWorkerApi {
  runtime?: {
    lastError?: { message?: string };
    onInstalled?: {
      addListener: (cb: () => void) => void;
    };
    onStartup?: {
      addListener: (cb: () => void) => void;
    };
    onMessage?: {
      addListener: (
        cb: (
          message: ExtensionMessageRequest,
          sender: unknown,
          sendResponse: (response: ExtensionMessageResponse) => void,
        ) => boolean | void,
      ) => void;
    };
  };
  extension?: {
    isAllowedIncognitoAccess?: (cb: (allowed: boolean) => void) => void;
  };
  commands?: {
    onCommand?: {
      addListener: (cb: (command: string) => void) => void;
    };
  };
  contextMenus?: {
    removeAll?: (cb?: () => void) => void;
    create?: (
      props: {
        id: string;
        title: string;
        contexts: string[];
      },
      cb?: () => void,
    ) => void;
    onClicked?: {
      addListener: (
        cb: (
          info: { menuItemId: string | number; selectionText?: string; pageUrl?: string },
          tab?: { id?: number; title?: string; url?: string },
        ) => void,
      ) => void;
    };
  };
  tabs?: {
    create?: (props: { url?: string; active?: boolean }, cb?: () => void) => void;
  };
  windows?: {
    create?: (
      props: { url: string; incognito: boolean; focused?: boolean },
      cb?: () => void,
    ) => void;
  };
}

const chromeApi = (globalThis as { chrome?: ChromeServiceWorkerApi }).chrome;

const CACHE_TTL_MS = 10 * 60 * 1000;
const MANUAL_REFRESH_COOLDOWN_MS = 15 * 1000;
const MAX_CACHED_COUNTRIES = 16;

const MENU_SAVE_CLIPBOARD = 'nocturne-save-clipboard';
const MENU_SAVE_SHORTCUT = 'nocturne-save-shortcut';

interface CountryFeedCacheEntry {
  feed: GamingNewsFeedResponse;
  cachedAtMs: number;
}

const countryFeedCache = new Map<string, CountryFeedCacheEntry>();
const inFlightByCountry = new Map<string, Promise<GamingNewsFeedResponse>>();

async function fetchSingleFeed(source: GamingFeedSource): Promise<GamingNewsItem[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7500);
    try {
      const response = await fetch(source.url, {
        headers: {
          Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
        },
        signal: controller.signal,
      });
      if (!response.ok) return [];
      const xml = await response.text();
      const maxItems = source.region === 'local' ? 16 : 12;
      return parseRssFeedXml(xml, source.name, source.defaultCategory, maxItems, {
        region: source.region ?? 'global',
        countryCode: source.countryCode,
        isGoogleNews: source.isGoogleNews,
      });
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return [];
  }
}

async function fetchLiveGamingNews(countryCode: string): Promise<GamingNewsFeedResponse> {
  const normalized = normalizeCountryCode(countryCode) ?? 'US';
  const localSources = buildCountryGamingNewsSources(normalized);
  const allSources: GamingFeedSource[] = [...GAMING_NEWS_SOURCES, ...localSources];
  const batches = await Promise.all(allSources.map((src) => fetchSingleFeed(src)));
  const items = mergeAndRankGamingNews(batches, 52);
  const activeSources = Array.from(new Set(items.map((item) => item.source)));

  return {
    items,
    fetchedAt: new Date().toISOString(),
    sources: activeSources,
    countryCode: normalized,
    countryName: getCountryDisplayName(normalized),
  };
}

async function getGamingNews(
  rawCountryCode: string,
  forceRefresh: boolean,
): Promise<GamingNewsFeedResponse> {
  const countryCode = normalizeCountryCode(rawCountryCode) ?? 'US';
  const now = Date.now();
  const cached = countryFeedCache.get(countryCode);

  if (cached && cached.feed.items.length > 0) {
    const cacheAge = now - cached.cachedAtMs;
    if (!forceRefresh && cacheAge < CACHE_TTL_MS) {
      return cached.feed;
    }
    if (forceRefresh && cacheAge < MANUAL_REFRESH_COOLDOWN_MS) {
      return cached.feed;
    }
  }

  let pending = inFlightByCountry.get(countryCode);
  if (!pending) {
    pending = fetchLiveGamingNews(countryCode)
      .then((fresh) => {
        if (fresh.items.length > 0) {
          if (countryFeedCache.size >= MAX_CACHED_COUNTRIES && !countryFeedCache.has(countryCode)) {
            const oldestKey = countryFeedCache.keys().next().value;
            if (oldestKey) countryFeedCache.delete(oldestKey);
          }
          countryFeedCache.set(countryCode, {
            feed: fresh,
            cachedAtMs: Date.now(),
          });
        }
        return countryFeedCache.get(countryCode)?.feed ?? fresh;
      })
      .finally(() => {
        inFlightByCountry.delete(countryCode);
      });
    inFlightByCountry.set(countryCode, pending);
  }

  return pending;
}

async function switchWorkspaceModeInStorage(nextMode?: WorkspaceMode): Promise<WorkspaceMode> {
  const state = await loadDashboardState();
  const targetMode = nextMode ?? getNextWorkspaceMode(state.settings.activeMode);
  await saveDashboardState({
    ...state,
    settings: {
      ...state.settings,
      activeMode: targetMode,
    },
  });
  return targetMode;
}

function registerContextMenus(): void {
  if (!chromeApi?.contextMenus?.removeAll || !chromeApi?.contextMenus?.create) return;
  chromeApi.contextMenus.removeAll(() => {
    // Read lastError to avoid unchecked runtime errors
    void chromeApi.runtime?.lastError;
    chromeApi.contextMenus?.create?.(
      {
        id: MENU_SAVE_CLIPBOARD,
        title: 'Save selection to Mochi Clipboard',
        contexts: ['selection'],
      },
      () => void chromeApi.runtime?.lastError,
    );
    chromeApi.contextMenus?.create?.(
      {
        id: MENU_SAVE_SHORTCUT,
        title: 'Add page to Mochi Shortcuts',
        contexts: ['page'],
      },
      () => void chromeApi.runtime?.lastError,
    );
  });
}

chromeApi?.runtime?.onInstalled?.addListener(() => {
  registerContextMenus();
});

chromeApi?.runtime?.onStartup?.addListener(() => {
  registerContextMenus();
});

chromeApi?.contextMenus?.onClicked?.addListener((info, tab) => {
  if (info.menuItemId === MENU_SAVE_CLIPBOARD && info.selectionText?.trim()) {
    void loadDashboardState()
      .then((state) => {
        const nextClipboard = recordClipboardText(state.clipboardHistory, info.selectionText!);
        if (nextClipboard === state.clipboardHistory) return;
        return saveDashboardState({
          ...state,
          clipboardHistory: nextClipboard,
        });
      })
      .catch(() => {
        // Guard against unhandled promise rejections in MV3 service worker
      });
    return;
  }

  if (info.menuItemId === MENU_SAVE_SHORTCUT) {
    const shortcut = createShortcutFromChromeTab({
      title: tab?.title,
      url: tab?.url ?? info.pageUrl,
    });
    if (!shortcut) return;
    void loadDashboardState()
      .then((state) => {
        const mode = state.settings.activeMode;
        const existing = state.shortcutsByMode[mode];
        if (existing.some((item) => item.url === shortcut.url)) return;
        return saveDashboardState({
          ...state,
          shortcutsByMode: {
            ...state.shortcutsByMode,
            [mode]: [...existing, shortcut],
          },
        });
      })
      .catch(() => {
        // Guard against unhandled promise rejections in MV3 service worker
      });
  }
});

chromeApi?.commands?.onCommand?.addListener((command) => {
  if (command === 'cycle-workspace-mode') {
    void switchWorkspaceModeInStorage().catch(() => {});
  } else if (command === 'open-mochi-tab' || command === 'open-nocturne-tab') {
    chromeApi.tabs?.create?.({ url: 'chrome://newtab', active: true }, () => {
      void chromeApi.runtime?.lastError;
    });
  }
});

chromeApi?.runtime?.onMessage?.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message !== 'object') return false;

  if (message.type === 'NOCTURNE_FETCH_GAMING_NEWS') {
    void getGamingNews(message.countryCode, Boolean(message.forceRefresh))
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) =>
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to fetch gaming news.',
        }),
      );
    return true;
  }

  if (message.type === 'NOCTURNE_SWITCH_MODE') {
    void switchWorkspaceModeInStorage(message.mode)
      .then((activeMode) => sendResponse({ ok: true, data: { activeMode } }))
      .catch((err) =>
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to switch mode.',
        }),
      );
    return true;
  }

  if (message.type === 'NOCTURNE_OPEN_NEW_TAB') {
    if (chromeApi.tabs?.create) {
      chromeApi.tabs.create({ url: 'chrome://newtab', active: true }, () => {
        const err = chromeApi.runtime?.lastError?.message;
        sendResponse(err ? { ok: false, error: err } : { ok: true, data: { opened: true } });
      });
      return true;
    }
    sendResponse({ ok: false, error: 'Chrome tabs API unavailable.' });
    return false;
  }

  if (message.type === 'NOCTURNE_OPEN_SHADOW_URL') {
    void navigateToShadowUrl(message.url)
      .then((result) => {
        if (result.ok) {
          sendResponse({ ok: true, data: { mode: 'incognito', windowId: result.windowId } });
        } else {
          sendResponse({ ok: false, error: result.message });
        }
      })
      .catch((err) =>
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to open Incognito window.',
        }),
      );
    return true;
  }

  return false;
});
