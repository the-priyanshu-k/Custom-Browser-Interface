import type { ShortcutItem, WorkspaceMode } from '../types/dashboard';
import type { GamingNewsFeedResponse } from './gamingNewsParser';
import { extractHostname, normalizeUrl } from './search';
import { createShortcutItem } from './shortcuts';

const EXTENSION_MODE_ORDER: readonly WorkspaceMode[] = ['working', 'gaming', 'chill'];

export type ExtensionMessageRequest =
  | {
      type: 'NOCTURNE_FETCH_GAMING_NEWS';
      countryCode: string;
      forceRefresh?: boolean;
    }
  | {
      type: 'NOCTURNE_OPEN_SHADOW_URL';
      url: string;
    }
  | {
      type: 'NOCTURNE_SWITCH_MODE';
      mode: WorkspaceMode;
    }
  | {
      type: 'NOCTURNE_OPEN_NEW_TAB';
    };

export type ExtensionMessageResponse<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export interface ChromeTabSnapshot {
  id?: number;
  title?: string;
  url?: string;
  favIconUrl?: string;
}

interface ChromeExtensionApi {
  runtime?: {
    id?: string;
    lastError?: { message?: string };
    sendMessage?: (
      message: ExtensionMessageRequest,
      callback: (response: ExtensionMessageResponse) => void,
    ) => void;
    getURL?: (path: string) => string;
  };
  tabs?: {
    create?: (createProperties: { url?: string; active?: boolean }, callback?: () => void) => void;
    query?: (
      queryInfo: { active?: boolean; currentWindow?: boolean },
      callback: (tabs: ChromeTabSnapshot[]) => void,
    ) => void;
  };
}

function getChromeExtensionApi(): ChromeExtensionApi | null {
  if (typeof globalThis === 'undefined') return null;
  const candidate = (globalThis as { chrome?: ChromeExtensionApi }).chrome;
  if (candidate?.runtime?.id) {
    return candidate;
  }
  return null;
}

/**
 * True only when executing inside an installed Chrome Extension page
 * (chrome-extension://<id>/...) rather than a standard localhost / web preview.
 */
export function isChromeExtensionRuntime(): boolean {
  return getChromeExtensionApi() !== null;
}

export function sendExtensionMessage<T = unknown>(
  message: ExtensionMessageRequest,
): Promise<ExtensionMessageResponse<T>> {
  const api = getChromeExtensionApi();
  if (!api?.runtime?.sendMessage) {
    return Promise.resolve({ ok: false, error: 'Chrome extension runtime unavailable.' });
  }

  return new Promise((resolve) => {
    try {
      api.runtime!.sendMessage!(message, (response) => {
        const lastError = api.runtime?.lastError?.message;
        if (lastError) {
          resolve({ ok: false, error: lastError });
          return;
        }
        if (!response || typeof response !== 'object') {
          resolve({ ok: false, error: 'No response from extension service worker.' });
          return;
        }
        resolve(response as ExtensionMessageResponse<T>);
      });
    } catch (err) {
      resolve({
        ok: false,
        error: err instanceof Error ? err.message : 'Extension message failed.',
      });
    }
  });
}

export async function fetchGamingNewsViaExtension(
  countryCode: string,
  forceRefresh = false,
): Promise<GamingNewsFeedResponse> {
  const result = await sendExtensionMessage<GamingNewsFeedResponse>({
    type: 'NOCTURNE_FETCH_GAMING_NEWS',
    countryCode,
    forceRefresh,
  });
  if (!result.ok) {
    throw new Error(result.error || 'Unable to fetch gaming news from extension worker.');
  }
  return result.data;
}

export function getNextWorkspaceMode(current: WorkspaceMode): WorkspaceMode {
  const idx = EXTENSION_MODE_ORDER.indexOf(current);
  if (idx === -1) return EXTENSION_MODE_ORDER[0];
  return EXTENSION_MODE_ORDER[(idx + 1) % EXTENSION_MODE_ORDER.length];
}

export function isSaveableTabUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function createShortcutFromChromeTab(tab: ChromeTabSnapshot): ShortcutItem | null {
  if (!isSaveableTabUrl(tab.url)) return null;
  const url = normalizeUrl(tab.url!);
  const host = extractHostname(url) ?? url;
  const rawTitle = (tab.title ?? '').trim();
  const cleanName = rawTitle
    ? rawTitle.replace(/\s[-|–—·]\s.*$/, '').trim().slice(0, 32) || host
    : host;
  return createShortcutItem({
    name: cleanName,
    url,
  });
}

export function queryActiveChromeTab(): Promise<ChromeTabSnapshot | null> {
  const api = getChromeExtensionApi();
  if (!api?.tabs?.query) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      api.tabs!.query!({ active: true, currentWindow: true }, (tabs) => {
        if (api.runtime?.lastError) {
          resolve(null);
          return;
        }
        resolve(Array.isArray(tabs) && tabs.length > 0 ? tabs[0] : null);
      });
    } catch {
      resolve(null);
    }
  });
}

export function openChromeNewTab(): Promise<boolean> {
  const api = getChromeExtensionApi();
  if (api?.tabs?.create) {
    return new Promise((resolve) => {
      try {
        api.tabs!.create!({ url: 'chrome://newtab', active: true }, () => {
          resolve(!api.runtime?.lastError);
        });
      } catch {
        resolve(false);
      }
    });
  }
  if (typeof window !== 'undefined') {
    window.location.assign('./index.html');
    return Promise.resolve(true);
  }
  return Promise.resolve(false);
}
