import {
  fetchGamingNewsViaExtension,
  isChromeExtensionRuntime,
} from './extensionBridge';
import {
  detectBrowserCountryCode,
  normalizeCountryCode,
} from './gamingNewsCountry';
import type { GamingNewsFeedResponse } from './gamingNewsParser';

const GAMING_NEWS_CACHE_PREFIX = 'nocturne_gaming_news_cache_v2_';
const GAMING_NEWS_COUNTRY_PREF_KEY = 'nocturne_gaming_news_country_v1';
const CLIENT_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

export type GamingNewsCountryPreference = 'auto' | string;

export function readGamingNewsCountryPreference(): GamingNewsCountryPreference {
  if (typeof window === 'undefined' || !window.localStorage) return 'auto';
  try {
    const raw = window.localStorage.getItem(GAMING_NEWS_COUNTRY_PREF_KEY);
    if (!raw || raw === 'auto') return 'auto';
    return normalizeCountryCode(raw) ?? 'auto';
  } catch {
    return 'auto';
  }
}

export function writeGamingNewsCountryPreference(pref: GamingNewsCountryPreference): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const clean = pref === 'auto' ? 'auto' : normalizeCountryCode(pref) ?? 'auto';
    window.localStorage.setItem(GAMING_NEWS_COUNTRY_PREF_KEY, clean);
  } catch {
    // Ignore quota errors
  }
}

export function resolveEffectiveNewsCountry(pref: GamingNewsCountryPreference): string {
  if (pref && pref !== 'auto') {
    const normalized = normalizeCountryCode(pref);
    if (normalized) return normalized;
  }
  return detectBrowserCountryCode();
}

function getCacheKeyForCountry(countryCode: string): string {
  const code = normalizeCountryCode(countryCode) ?? 'US';
  return `${GAMING_NEWS_CACHE_PREFIX}${code}`;
}

export function readCachedGamingNews(countryCode?: string): GamingNewsFeedResponse | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  const resolved = normalizeCountryCode(countryCode) ?? resolveEffectiveNewsCountry(readGamingNewsCountryPreference());
  try {
    const raw = window.localStorage.getItem(getCacheKeyForCountry(resolved));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GamingNewsFeedResponse;
    if (!Array.isArray(parsed?.items) || parsed.items.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedGamingNews(feed: GamingNewsFeedResponse, countryCode?: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const resolved =
    normalizeCountryCode(countryCode ?? feed.countryCode) ??
    resolveEffectiveNewsCountry(readGamingNewsCountryPreference());
  try {
    window.localStorage.setItem(getCacheKeyForCountry(resolved), JSON.stringify(feed));
  } catch {
    // Ignore quota errors
  }
}

export function isGamingNewsCacheFresh(
  feed: GamingNewsFeedResponse | null,
  nowMs = Date.now(),
): boolean {
  if (!feed || !feed.fetchedAt || feed.items.length === 0) return false;
  const fetchedMs = Date.parse(feed.fetchedAt);
  if (!Number.isFinite(fetchedMs)) return false;
  // Also invalidate whenever a new calendar day starts
  const cachedDate = new Date(fetchedMs).toDateString();
  const todayDate = new Date(nowMs).toDateString();
  if (cachedDate !== todayDate) return false;
  return nowMs - fetchedMs < CLIENT_CACHE_TTL_MS;
}

export async function fetchGamingNewsFeed(
  forceRefresh = false,
  countryCode?: string,
): Promise<GamingNewsFeedResponse> {
  const resolvedCountry =
    normalizeCountryCode(countryCode) ??
    resolveEffectiveNewsCountry(readGamingNewsCountryPreference());

  let payload: GamingNewsFeedResponse;
  if (isChromeExtensionRuntime()) {
    try {
      payload = await fetchGamingNewsViaExtension(resolvedCountry, forceRefresh);
    } catch {
      payload = await fetchGamingNewsViaExtension(resolvedCountry, forceRefresh);
    }
  } else {
    const params = new URLSearchParams();
    params.set('country', resolvedCountry);
    if (forceRefresh) params.set('refresh', '1');

    const response = await fetch(`/api/gaming-news?${params.toString()}`, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`Gaming news request failed (${response.status})`);
    }
    payload = (await response.json()) as GamingNewsFeedResponse;
  }

  if (!Array.isArray(payload?.items)) {
    throw new Error('Malformed gaming news payload');
  }
  if (payload.items.length > 0) {
    writeCachedGamingNews(payload, payload.countryCode ?? resolvedCountry);
  }
  return payload;
}
