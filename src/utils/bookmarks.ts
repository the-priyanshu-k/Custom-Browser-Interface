import type { BookmarkItem } from '../types/dashboard';
import { normalizeUrl } from './search';

interface ChromeBookmarkNode {
  id: string;
  title: string;
  url?: string;
  children?: ChromeBookmarkNode[];
}

interface ChromeBookmarkEvent {
  addListener: (cb: () => void) => void;
  removeListener: (cb: () => void) => void;
}

interface ChromeBookmarksApi {
  getTree: (callback: (nodes: ChromeBookmarkNode[]) => void) => void;
  create: (
    bookmark: { parentId?: string; title: string; url: string },
    callback?: (result: ChromeBookmarkNode) => void,
  ) => void;
  remove: (id: string, callback?: () => void) => void;
  onCreated?: ChromeBookmarkEvent;
  onRemoved?: ChromeBookmarkEvent;
  onChanged?: ChromeBookmarkEvent;
  onMoved?: ChromeBookmarkEvent;
}

interface ChromeBookmarksGlobal {
  bookmarks?: ChromeBookmarksApi;
  runtime?: {
    lastError?: { message?: string };
  };
}

function getChromeBookmarksGlobal(): ChromeBookmarksGlobal | null {
  if (typeof globalThis === 'undefined') return null;
  const maybeChrome = (globalThis as { chrome?: ChromeBookmarksGlobal }).chrome;
  if (maybeChrome?.bookmarks?.getTree) {
    return maybeChrome;
  }
  return null;
}

function getChromeBookmarksApi(): ChromeBookmarksApi | null {
  return getChromeBookmarksGlobal()?.bookmarks ?? null;
}

export function isChromeBookmarksAvailable(): boolean {
  return getChromeBookmarksApi() !== null;
}

function flattenBookmarkNodes(nodes: ChromeBookmarkNode[], limit = 24): BookmarkItem[] {
  const results: BookmarkItem[] = [];
  const walk = (items: ChromeBookmarkNode[]) => {
    for (const node of items) {
      if (results.length >= limit) return;
      if (node.url) {
        results.push({
          id: node.id,
          title: node.title || node.url,
          url: node.url,
          fromChrome: true,
        });
      }
      if (node.children?.length) {
        walk(node.children);
      }
    }
  };
  walk(nodes);
  return results;
}

export async function fetchChromeBookmarks(): Promise<BookmarkItem[] | null> {
  const chromeGlobal = getChromeBookmarksGlobal();
  const api = chromeGlobal?.bookmarks;
  if (!api) return null;

  return new Promise((resolve) => {
    try {
      api.getTree((tree) => {
        if (chromeGlobal?.runtime?.lastError) {
          resolve(null);
          return;
        }
        const rootChildren = tree?.[0]?.children ?? [];
        // Prefer the Chrome Bookmarks Bar (usually node id "1" or first folder)
        const bookmarksBar = rootChildren.find((n) => n.id === '1') ?? rootChildren[0];
        const primary = bookmarksBar?.children ? flattenBookmarkNodes(bookmarksBar.children, 24) : [];
        if (primary.length > 0) {
          resolve(primary);
          return;
        }
        resolve(flattenBookmarkNodes(rootChildren, 24));
      });
    } catch {
      resolve(null);
    }
  });
}

async function resolveBookmarksBarParentId(): Promise<string | undefined> {
  const chromeGlobal = getChromeBookmarksGlobal();
  const api = chromeGlobal?.bookmarks;
  if (!api) return undefined;

  return new Promise((resolve) => {
    try {
      api.getTree((tree) => {
        if (chromeGlobal?.runtime?.lastError) {
          resolve(undefined);
          return;
        }
        const rootChildren = tree?.[0]?.children ?? [];
        const bar = rootChildren.find((n) => n.id === '1') ?? rootChildren[0];
        resolve(bar?.id);
      });
    } catch {
      resolve(undefined);
    }
  });
}

export async function createChromeBookmark(title: string, rawUrl: string): Promise<BookmarkItem | null> {
  const chromeGlobal = getChromeBookmarksGlobal();
  const api = chromeGlobal?.bookmarks;
  if (!api) return null;
  const url = normalizeUrl(rawUrl);
  const parentId = await resolveBookmarksBarParentId();

  return new Promise((resolve) => {
    try {
      const payload = parentId
        ? { parentId, title: title.trim(), url }
        : { title: title.trim(), url };
      api.create(payload, (created) => {
        if (chromeGlobal?.runtime?.lastError || !created?.id) {
          resolve(null);
          return;
        }
        resolve({
          id: created.id,
          title: created.title || title.trim(),
          url: created.url || url,
          fromChrome: true,
        });
      });
    } catch {
      resolve(null);
    }
  });
}

export async function removeChromeBookmark(id: string): Promise<boolean> {
  const chromeGlobal = getChromeBookmarksGlobal();
  const api = chromeGlobal?.bookmarks;
  if (!api) return false;
  return new Promise((resolve) => {
    try {
      api.remove(id, () => {
        resolve(!chromeGlobal?.runtime?.lastError);
      });
    } catch {
      resolve(false);
    }
  });
}

export function subscribeToChromeBookmarkChanges(onChange: () => void): () => void {
  const api = getChromeBookmarksApi();
  if (!api) return () => {};

  const events = [api.onCreated, api.onRemoved, api.onChanged, api.onMoved].filter(
    (evt): evt is ChromeBookmarkEvent => Boolean(evt?.addListener && evt?.removeListener),
  );

  for (const evt of events) {
    evt.addListener(onChange);
  }

  return () => {
    for (const evt of events) {
      evt.removeListener(onChange);
    }
  };
}
