import type { CustomSearchEngine } from '../types/dashboard';
import { extractHostname, getFaviconUrl, isLikelyUrl, normalizeUrl } from './search';

export interface SearchEngineOption {
  id: string;
  name: string;
  searchUrlTemplate: string;
  homepageUrl: string;
  accentHex: string;
  subtitle?: string;
  isCustom?: boolean;
  isShadow?: boolean;
  faviconUrl?: string | null;
}

export interface DetectedBrowserInfo {
  engineId: string;
  browserName: string;
}

export const AUTO_SEARCH_ENGINE_ID = 'auto';
export const SHADOW_MODE_ENGINE_ID = 'shadow';

export const SHADOW_MODE_ENGINE: SearchEngineOption = {
  id: SHADOW_MODE_ENGINE_ID,
  name: 'Shadow Mode',
  subtitle: 'Incognito · No history',
  searchUrlTemplate: 'https://www.google.com/search?q={query}',
  homepageUrl: 'https://www.google.com',
  accentHex: '#a1a1aa',
  isShadow: true,
};

export const BUILT_IN_SEARCH_ENGINES: SearchEngineOption[] = [
  {
    id: 'google',
    name: 'Google',
    subtitle: 'Chrome default',
    searchUrlTemplate: 'https://www.google.com/search?q={query}',
    homepageUrl: 'https://www.google.com',
    accentHex: '#4285F4',
  },
  {
    id: 'brave',
    name: 'Brave',
    subtitle: 'Brave Search',
    searchUrlTemplate: 'https://search.brave.com/search?q={query}',
    homepageUrl: 'https://search.brave.com',
    accentHex: '#FB542B',
  },
  {
    id: 'firefox',
    name: 'Firefox',
    subtitle: 'Mozilla Firefox',
    searchUrlTemplate: 'https://www.google.com/search?client=firefox-b-d&q={query}',
    homepageUrl: 'https://www.mozilla.org/firefox',
    accentHex: '#FF7139',
  },
  {
    id: 'edge',
    name: 'Microsoft Edge',
    subtitle: 'Bing Search',
    searchUrlTemplate: 'https://www.bing.com/search?q={query}',
    homepageUrl: 'https://www.bing.com',
    accentHex: '#0078D7',
  },
  {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    subtitle: 'Private search',
    searchUrlTemplate: 'https://duckduckgo.com/?q={query}',
    homepageUrl: 'https://duckduckgo.com',
    accentHex: '#DE5833',
  },
  {
    id: 'opera',
    name: 'Opera',
    subtitle: 'Opera Search',
    searchUrlTemplate: 'https://www.google.com/search?client=opera&q={query}',
    homepageUrl: 'https://www.opera.com',
    accentHex: '#FF1B2D',
  },
  {
    id: 'yahoo',
    name: 'Yahoo',
    subtitle: 'Yahoo Search',
    searchUrlTemplate: 'https://search.yahoo.com/search?p={query}',
    homepageUrl: 'https://search.yahoo.com',
    accentHex: '#720E9E',
  },
  {
    id: 'ecosia',
    name: 'Ecosia',
    subtitle: 'Plant trees',
    searchUrlTemplate: 'https://www.ecosia.org/search?q={query}',
    homepageUrl: 'https://www.ecosia.org',
    accentHex: '#36ACB8',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    subtitle: 'Video search',
    searchUrlTemplate: 'https://www.youtube.com/results?search_query={query}',
    homepageUrl: 'https://www.youtube.com',
    accentHex: '#FF0000',
  },
];

interface KnownCustomProvider {
  match: RegExp;
  name: string;
  searchUrlTemplate: string;
  accentHex: string;
}

const KNOWN_CUSTOM_PROVIDERS: KnownCustomProvider[] = [
  {
    match: /(^|\.)startpage\.com$/i,
    name: 'Startpage',
    searchUrlTemplate: 'https://www.startpage.com/do/search?q={query}',
    accentHex: '#6573FF',
  },
  {
    match: /(^|\.)kagi\.com$/i,
    name: 'Kagi',
    searchUrlTemplate: 'https://kagi.com/search?q={query}',
    accentHex: '#FFB319',
  },
  {
    match: /(^|\.)bing\.com$/i,
    name: 'Bing',
    searchUrlTemplate: 'https://www.bing.com/search?q={query}',
    accentHex: '#008373',
  },
  {
    match: /(^|\.)yandex\.(com|ru|tr)$/i,
    name: 'Yandex',
    searchUrlTemplate: 'https://yandex.com/search/?text={query}',
    accentHex: '#FC3F1D',
  },
  {
    match: /(^|\.)qwant\.com$/i,
    name: 'Qwant',
    searchUrlTemplate: 'https://www.qwant.com/?q={query}',
    accentHex: '#5C97FF',
  },
  {
    match: /(^|\.)baidu\.com$/i,
    name: 'Baidu',
    searchUrlTemplate: 'https://www.baidu.com/s?wd={query}',
    accentHex: '#2932E1',
  },
  {
    match: /(^|\.)vivaldi\.com$/i,
    name: 'Vivaldi',
    searchUrlTemplate: 'https://duckduckgo.com/?q={query}',
    accentHex: '#EF3939',
  },
  {
    match: /(^|\.)arc\.net$/i,
    name: 'Arc',
    searchUrlTemplate: 'https://www.google.com/search?q={query}',
    accentHex: '#4F7CFF',
  },
  {
    match: /(^|\.)torproject\.org$/i,
    name: 'Tor Browser',
    searchUrlTemplate: 'https://duckduckgo.com/?q={query}',
    accentHex: '#7D4698',
  },
  {
    match: /(^|\.)apple\.com$/i,
    name: 'Safari',
    searchUrlTemplate: 'https://www.google.com/search?q={query}',
    accentHex: '#0EA5E9',
  },
  {
    match: /(^|\.)wikipedia\.org$/i,
    name: 'Wikipedia',
    searchUrlTemplate: 'https://en.wikipedia.org/w/index.php?search={query}',
    accentHex: '#CBD5E1',
  },
  {
    match: /(^|\.)github\.com$/i,
    name: 'GitHub',
    searchUrlTemplate: 'https://github.com/search?q={query}',
    accentHex: '#E2E8F0',
  },
  {
    match: /(^|\.)reddit\.com$/i,
    name: 'Reddit',
    searchUrlTemplate: 'https://www.reddit.com/search/?q={query}',
    accentHex: '#FF4500',
  },
  {
    match: /(^|\.)stackoverflow\.com$/i,
    name: 'Stack Overflow',
    searchUrlTemplate: 'https://stackoverflow.com/search?q={query}',
    accentHex: '#F48024',
  },
  {
    match: /(^|\.)wolframalpha\.com$/i,
    name: 'Wolfram Alpha',
    searchUrlTemplate: 'https://www.wolframalpha.com/input?i={query}',
    accentHex: '#DD1100',
  },
  {
    match: /(^|\.)chatgpt\.com$/i,
    name: 'ChatGPT',
    searchUrlTemplate: 'https://chatgpt.com/?q={query}',
    accentHex: '#10A37F',
  },
  {
    match: /(^|\.)mojeek\.com$/i,
    name: 'Mojeek',
    searchUrlTemplate: 'https://www.mojeek.com/search?q={query}',
    accentHex: '#4EA64E',
  },
  {
    match: /(^|\.)swisscows\.com$/i,
    name: 'Swisscows',
    searchUrlTemplate: 'https://swisscows.com/en/web?query={query}',
    accentHex: '#DF5D5D',
  },
  {
    match: /(^|\.)naver\.com$/i,
    name: 'Naver',
    searchUrlTemplate: 'https://search.naver.com/search.naver?query={query}',
    accentHex: '#03C75A',
  },
  {
    match: /(^|\.)amazon\.in$/i,
    name: 'Amazon India',
    searchUrlTemplate: 'https://www.amazon.in/s?k={query}',
    accentHex: '#FF9900',
  },
  {
    match: /(^|\.)amazon\.com$/i,
    name: 'Amazon',
    searchUrlTemplate: 'https://www.amazon.com/s?k={query}',
    accentHex: '#FF9900',
  },
  {
    match: /(^|\.)google\.[a-z.]+$/i,
    name: 'Google',
    searchUrlTemplate: 'https://www.google.com/search?q={query}',
    accentHex: '#4285F4',
  },
  {
    match: /(^|\.)brave\.com$/i,
    name: 'Brave',
    searchUrlTemplate: 'https://search.brave.com/search?q={query}',
    accentHex: '#FB542B',
  },
  {
    match: /(^|\.)duckduckgo\.com$/i,
    name: 'DuckDuckGo',
    searchUrlTemplate: 'https://duckduckgo.com/?q={query}',
    accentHex: '#DE5833',
  },
  {
    match: /(^|\.)mozilla\.org$/i,
    name: 'Firefox',
    searchUrlTemplate: 'https://www.google.com/search?client=firefox-b-d&q={query}',
    accentHex: '#FF7139',
  },
  {
    match: /(^|\.)opera\.com$/i,
    name: 'Opera',
    searchUrlTemplate: 'https://www.google.com/search?client=opera&q={query}',
    accentHex: '#FF1B2D',
  },
  {
    match: /(^|\.)ecosia\.org$/i,
    name: 'Ecosia',
    searchUrlTemplate: 'https://www.ecosia.org/search?q={query}',
    accentHex: '#36ACB8',
  },
  {
    match: /(^|\.)perplexity\.ai$/i,
    name: 'Perplexity',
    searchUrlTemplate: 'https://www.perplexity.ai/search?q={query}',
    accentHex: '#20B8CD',
  },
  {
    match: /(^|\.)yahoo\.com$/i,
    name: 'Yahoo',
    searchUrlTemplate: 'https://search.yahoo.com/search?p={query}',
    accentHex: '#720E9E',
  },
];

export function detectCurrentBrowser(
  userAgent?: string,
  isBraveFlag?: boolean,
): DetectedBrowserInfo {
  const ua =
    userAgent ??
    (typeof navigator !== 'undefined' ? navigator.userAgent : '');

  if (isBraveFlag || /\bBrave\b/i.test(ua)) {
    return { engineId: 'brave', browserName: 'Brave' };
  }
  if (/\bEdg(?:A|iOS)?\//i.test(ua)) {
    return { engineId: 'edge', browserName: 'Microsoft Edge' };
  }
  if (/\bOPR\/|\bOpera\b/i.test(ua)) {
    return { engineId: 'opera', browserName: 'Opera' };
  }
  if (/\bFirefox\/|\bFxiOS\//i.test(ua)) {
    return { engineId: 'firefox', browserName: 'Firefox' };
  }
  if (/\bDuckDuckGo\//i.test(ua)) {
    return { engineId: 'duckduckgo', browserName: 'DuckDuckGo' };
  }
  if (/\bSafari\//i.test(ua) && !/(?:Chrome|Chromium|CriOS)\//i.test(ua)) {
    return { engineId: 'google', browserName: 'Safari' };
  }
  return { engineId: 'google', browserName: 'Chrome' };
}

export async function detectCurrentBrowserAsync(): Promise<DetectedBrowserInfo> {
  if (typeof navigator === 'undefined') {
    return { engineId: 'google', browserName: 'Chrome' };
  }
  let isBrave = false;
  try {
    const braveObj = (navigator as Navigator & { brave?: { isBrave?: () => Promise<boolean> } })
      .brave;
    if (braveObj && typeof braveObj.isBrave === 'function') {
      isBrave = Boolean(await braveObj.isBrave());
    }
  } catch {
    isBrave = false;
  }
  return detectCurrentBrowser(navigator.userAgent, isBrave);
}

function titleCaseDomainSegment(hostname: string): string {
  const cleaned = hostname.replace(/^www\./i, '').replace(/^search\./i, '');
  const parts = cleaned.split('.').filter(Boolean);
  const core = parts.length >= 2 ? parts[0] : cleaned;
  return core
    .split(/[-_]+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase())
    .join(' ');
}

export interface DetectedCustomBrowser {
  name: string;
  homepageUrl: string;
  searchUrlTemplate: string;
  faviconUrl: string | null;
  hostname: string;
  accentHex: string;
}

const COMMON_QUERY_PARAMS = ['q', 'query', 'p', 'search_query', 'text', 'wd', 'search', 's', 'k', 'i'];

export function detectBrowserFromUrl(rawInput: string): DetectedCustomBrowser | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Allow template placeholders like %s or {query} while validating the URL structure
  const sanitizedForCheck = trimmed.replace(/\{query\}|%s/gi, 'test');
  if (!isLikelyUrl(sanitizedForCheck)) {
    return null;
  }

  const normalizedCheck = normalizeUrl(sanitizedForCheck);
  let parsed: URL;
  try {
    parsed = new URL(normalizedCheck);
  } catch {
    return null;
  }

  const hostname = extractHostname(normalizedCheck) ?? parsed.hostname.replace(/^www\./i, '');
  if (!hostname || !hostname.includes('.')) {
    return null;
  }

  const homepageUrl = `${parsed.protocol}//${parsed.hostname}`;
  const faviconUrl = getFaviconUrl(homepageUrl, 64);

  const known = KNOWN_CUSTOM_PROVIDERS.find((provider) => provider.match.test(hostname));
  const name = known?.name ?? (titleCaseDomainSegment(hostname) || hostname);
  const accentHex = known?.accentHex ?? '#38bdf8';

  // Build search URL template
  let searchUrlTemplate: string;

  if (/\{query\}|%s/i.test(trimmed)) {
    searchUrlTemplate = normalizeUrl(trimmed).replace(/%s|\{query\}/gi, '{query}');
  } else {
    // Check if the pasted URL already contains a search query parameter like ?q=anything
    let foundParam: string | null = null;
    for (const param of COMMON_QUERY_PARAMS) {
      if (parsed.searchParams.has(param)) {
        foundParam = param;
        break;
      }
    }

    if (foundParam) {
      const templateUrl = new URL(parsed.toString());
      templateUrl.searchParams.set(foundParam, '__QUERY_PLACEHOLDER__');
      searchUrlTemplate = templateUrl.toString().replace('__QUERY_PLACEHOLDER__', '{query}');
    } else if (known) {
      searchUrlTemplate = known.searchUrlTemplate;
    } else {
      searchUrlTemplate = `${homepageUrl}/search?q={query}`;
    }
  }

  return {
    name,
    homepageUrl,
    searchUrlTemplate,
    faviconUrl,
    hostname,
    accentHex,
  };
}

export function buildSearchUrl(searchUrlTemplate: string, query: string): string {
  const encoded = encodeURIComponent(query);
  if (/\{query\}|%s/i.test(searchUrlTemplate)) {
    return searchUrlTemplate.replace(/\{query\}|%s/gi, encoded);
  }
  const separator = searchUrlTemplate.includes('?') ? '&' : '?';
  return `${searchUrlTemplate}${separator}q=${encoded}`;
}

export function getAllSearchEngines(customEngines: CustomSearchEngine[]): SearchEngineOption[] {
  const customOptions: SearchEngineOption[] = customEngines.map((item) => ({
    id: item.id,
    name: item.name,
    subtitle: extractHostname(item.homepageUrl) ?? 'Custom search',
    searchUrlTemplate: item.searchUrlTemplate,
    homepageUrl: item.homepageUrl,
    accentHex: item.accentHex ?? '#38bdf8',
    isCustom: true,
    faviconUrl: item.faviconUrl ?? getFaviconUrl(item.homepageUrl, 64),
  }));

  return [...BUILT_IN_SEARCH_ENGINES, ...customOptions];
}

export function resolveActiveSearchEngine(
  selectedEngineId: string | undefined,
  customEngines: CustomSearchEngine[],
  detected: DetectedBrowserInfo,
): { engine: SearchEngineOption; isAuto: boolean; isShadow: boolean } {
  if (selectedEngineId === SHADOW_MODE_ENGINE_ID) {
    return { engine: SHADOW_MODE_ENGINE, isAuto: false, isShadow: true };
  }

  const all = getAllSearchEngines(customEngines);
  if (!selectedEngineId || selectedEngineId === AUTO_SEARCH_ENGINE_ID) {
    const autoEngine =
      all.find((item) => item.id === detected.engineId) ?? BUILT_IN_SEARCH_ENGINES[0];
    return { engine: autoEngine, isAuto: true, isShadow: false };
  }

  const matched = all.find((item) => item.id === selectedEngineId);
  if (matched) {
    return { engine: matched, isAuto: false, isShadow: false };
  }

  const fallback =
    all.find((item) => item.id === detected.engineId) ?? BUILT_IN_SEARCH_ENGINES[0];
  return { engine: fallback, isAuto: true, isShadow: false };
}
