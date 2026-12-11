import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  buildCountryGamingNewsSources,
  getCountryDisplayName,
  normalizeCountryCode,
} from './src/utils/gamingNewsCountry.ts';
import {
  GAMING_NEWS_SOURCES,
  mergeAndRankGamingNews,
  parseRssFeedXml,
  type GamingFeedSource,
  type GamingNewsFeedResponse,
  type GamingNewsItem,
} from './src/utils/gamingNewsParser.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const CACHE_TTL_MS = 10 * 60 * 1000; // Refresh automatically every 10 minutes
const MANUAL_REFRESH_COOLDOWN_MS = 15 * 1000; // Guard against rapid refresh spam
const MAX_CACHED_COUNTRIES = 24;

interface CountryFeedCacheEntry {
  feed: GamingNewsFeedResponse;
  cachedAtMs: number;
}

const countryFeedCache = new Map<string, CountryFeedCacheEntry>();
const inFlightByCountry = new Map<string, Promise<GamingNewsFeedResponse>>();

function resolveRequestCountryCode(req: express.Request): string {
  const rawQuery = typeof req.query.country === 'string' ? req.query.country : '';
  const fromQuery = normalizeCountryCode(rawQuery);
  if (fromQuery) return fromQuery;

  const geoHeaders = [
    'x-appengine-country',
    'cf-ipcountry',
    'x-vercel-ip-country',
    'x-country-code',
    'x-geo-country',
  ];
  for (const header of geoHeaders) {
    const raw = req.headers[header];
    const value = Array.isArray(raw) ? raw[0] : raw;
    const parsed = normalizeCountryCode(value);
    if (parsed) return parsed;
  }

  return 'US';
}

async function fetchSingleFeed(source: GamingFeedSource): Promise<GamingNewsItem[]> {
  try {
    const response = await fetch(source.url, {
      headers: {
        'User-Agent': 'NocturneGamingNews/1.0 (+https://nocturne.newtab)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      },
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return [];
    const xml = await response.text();
    const maxItems = source.region === 'local' ? 16 : 12;
    return parseRssFeedXml(xml, source.name, source.defaultCategory, maxItems, {
      region: source.region ?? 'global',
      countryCode: source.countryCode,
      isGoogleNews: source.isGoogleNews,
    });
  } catch {
    return [];
  }
}

async function fetchLiveGamingNews(countryCode: string): Promise<GamingNewsFeedResponse> {
  const localSources = buildCountryGamingNewsSources(countryCode);
  const allSources: GamingFeedSource[] = [...GAMING_NEWS_SOURCES, ...localSources];
  const batches = await Promise.all(allSources.map((src) => fetchSingleFeed(src)));
  const items = mergeAndRankGamingNews(batches, 52);
  const activeSources = Array.from(new Set(items.map((item) => item.source)));

  return {
    items,
    fetchedAt: new Date().toISOString(),
    sources: activeSources,
    countryCode,
    countryName: getCountryDisplayName(countryCode),
  };
}

async function getGamingNews(
  countryCode: string,
  forceRefresh: boolean,
): Promise<GamingNewsFeedResponse> {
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

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/gaming-news', async (req, res) => {
    const countryCode = resolveRequestCountryCode(req);
    try {
      const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
      const data = await getGamingNews(countryCode, forceRefresh);
      res.setHeader('Cache-Control', 'public, max-age=120');
      res.json(data);
    } catch {
      const cached = countryFeedCache.get(countryCode)?.feed;
      res.status(502).json({
        items: cached?.items ?? [],
        fetchedAt: cached?.fetchedAt ?? new Date().toISOString(),
        sources: cached?.sources ?? [],
        countryCode,
        countryName: getCountryDisplayName(countryCode),
        error: 'Unable to fetch gaming news right now.',
      });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nocturne server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
