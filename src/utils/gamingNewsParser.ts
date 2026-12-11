export type GamingNewsCategory = 'launches' | 'events' | 'creators' | 'industry';

export type GamingNewsRegion = 'global' | 'local';

export interface GamingNewsItem {
  id: string;
  title: string;
  oneLiner: string;
  summary: string;
  url: string;
  imageUrl: string | null;
  source: string;
  category: GamingNewsCategory;
  publishedAt: string; // ISO timestamp
  region?: GamingNewsRegion;
  countryCode?: string;
}

export interface GamingNewsFeedResponse {
  items: GamingNewsItem[];
  fetchedAt: string;
  sources: string[];
  countryCode?: string;
  countryName?: string;
}

export interface GamingFeedSource {
  name: string;
  url: string;
  defaultCategory: GamingNewsCategory;
  region?: GamingNewsRegion;
  countryCode?: string;
  isGoogleNews?: boolean;
}

export const GAMING_NEWS_SOURCES: readonly GamingFeedSource[] = [
  {
    name: 'IGN',
    url: 'https://feeds.feedburner.com/ign/games-all',
    defaultCategory: 'launches',
  },
  {
    name: 'PC Gamer',
    url: 'https://www.pcgamer.com/rss/',
    defaultCategory: 'launches',
  },
  {
    name: 'GameSpot',
    url: 'https://www.gamespot.com/feeds/game-news/',
    defaultCategory: 'launches',
  },
  {
    name: 'Eurogamer',
    url: 'https://www.eurogamer.net/feed/news',
    defaultCategory: 'industry',
  },
  {
    name: 'Dexerto',
    url: 'https://www.dexerto.com/gaming/feed/',
    defaultCategory: 'creators',
  },
  {
    name: 'Polygon',
    url: 'https://www.polygon.com/rss/index.xml',
    defaultCategory: 'events',
  },
];

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  mdash: '—',
  ndash: '–',
  hellip: '…',
  copy: '©',
  reg: '®',
  trade: '™',
};

export function decodeHtmlEntities(input: string): string {
  if (!input) return '';
  return input
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&([a-z]+);/gi, (match, name: string) => {
      const mapped = NAMED_ENTITIES[name.toLowerCase()];
      return mapped ?? match;
    });
}

export function stripHtmlToText(raw: string): string {
  if (!raw) return '';
  const withoutCdata = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  // Decode once upfront so HTML-escaped Atom content (&lt;p&gt;...&lt;/p&gt;) is stripped cleanly
  const decoded = decodeHtmlEntities(withoutCdata);
  const withoutScripts = decoded
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<figcaption\b[^>]*>[\s\S]*?<\/figcaption>/gi, ' ');
  const withoutTags = withoutScripts.replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(withoutTags)
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .trim();
}

export function sanitizeExternalHttpUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = decodeHtmlEntities(rawUrl.trim());
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function isLikelyTrackingPixel(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.includes('feedburner') ||
    lower.includes('doubleclick') ||
    lower.includes('pixel') ||
    lower.includes('1x1') ||
    lower.includes('gravatar.com/avatar') ||
    lower.endsWith('.svg')
  );
}

function extractTagContent(block: string, tagName: string): string {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i');
  const match = regex.exec(block);
  if (!match) return '';
  return match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
}

function extractAtomLink(block: string): string {
  const altMatch =
    /<link\b[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i.exec(block) ??
    /<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']alternate["'][^>]*\/?>/i.exec(block) ??
    /<link\b[^>]*href=["']([^"']+)["'][^>]*\/?>/i.exec(block);
  if (altMatch?.[1]) return altMatch[1];
  return extractTagContent(block, 'link');
}

export function extractArticleImageUrl(block: string): string | null {
  const candidates: Array<{ url: string; priority: number }> = [];

  // 1. <media:content ... url="...">
  const mediaContentRegex = /<media:content\b([^>]*)\/?>/gi;
  let match: RegExpExecArray | null;
  while ((match = mediaContentRegex.exec(block)) !== null) {
    const attrs = match[1];
    const urlMatch = /\burl=["']([^"']+)["']/i.exec(attrs);
    const mediumMatch = /\bmedium=["']([^"']+)["']/i.exec(attrs);
    const typeMatch = /\btype=["']([^"']+)["']/i.exec(attrs);
    const widthMatch = /\bwidth=["'](\d+)["']/i.exec(attrs);
    const isVideo =
      mediumMatch?.[1]?.toLowerCase() === 'video' ||
      typeMatch?.[1]?.toLowerCase().startsWith('video/');
    if (urlMatch?.[1] && !isVideo) {
      const safe = sanitizeExternalHttpUrl(urlMatch[1]);
      if (safe && !isLikelyTrackingPixel(safe)) {
        const width = widthMatch ? Number(widthMatch[1]) : 800;
        candidates.push({ url: safe, priority: 3000 + Math.min(width, 2000) });
      }
    }
  }

  // 2. <enclosure ... url="..." type="image/...">
  const enclosureRegex = /<enclosure\b([^>]*)\/?>/gi;
  while ((match = enclosureRegex.exec(block)) !== null) {
    const attrs = match[1];
    const urlMatch = /\burl=["']([^"']+)["']/i.exec(attrs);
    const typeMatch = /\btype=["']([^"']+)["']/i.exec(attrs);
    if (urlMatch?.[1] && (!typeMatch || typeMatch[1].toLowerCase().startsWith('image/'))) {
      const safe = sanitizeExternalHttpUrl(urlMatch[1]);
      if (safe && !isLikelyTrackingPixel(safe)) {
        candidates.push({ url: safe, priority: 2600 });
      }
    }
  }

  // 3. <media:thumbnail ... url="...">
  const thumbRegex = /<media:thumbnail\b([^>]*)\/?>/gi;
  while ((match = thumbRegex.exec(block)) !== null) {
    const attrs = match[1];
    const urlMatch = /\burl=["']([^"']+)["']/i.exec(attrs);
    if (urlMatch?.[1]) {
      const safe = sanitizeExternalHttpUrl(urlMatch[1]);
      if (safe && !isLikelyTrackingPixel(safe)) {
        candidates.push({ url: safe, priority: 2200 });
      }
    }
  }

  // 4. <img src="..."> inside description or content:encoded (including HTML-encoded Atom content)
  const imgSearchText = block.includes('&lt;img') ? `${block}\n${decodeHtmlEntities(block)}` : block;
  const imgRegex = /<img\b[^>]*\b(?:src|data-src)=["']([^"']+)["'][^>]*>/gi;
  while ((match = imgRegex.exec(imgSearchText)) !== null) {
    const safe = sanitizeExternalHttpUrl(match[1]);
    if (safe && !isLikelyTrackingPixel(safe)) {
      candidates.push({ url: safe, priority: 1800 });
      break;
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.priority - a.priority);
  return candidates[0].url;
}

export function buildOneLinerSummary(title: string): string {
  const cleaned = title.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 108) return cleaned;
  const sliced = cleaned.slice(0, 105);
  const lastSpace = sliced.lastIndexOf(' ');
  const base = lastSpace > 65 ? sliced.slice(0, lastSpace) : sliced;
  return `${base.replace(/[,:;—–-]+$/, '')}…`;
}

export function buildFeedSummary(rawBody: string, title: string): string {
  const text = stripHtmlToText(rawBody)
    .replace(/\bThe post\b[\s\S]*?\bappeared first on\b.*$/i, '')
    .replace(/\bContinue reading\b.*$/i, '')
    .replace(/\bRead more\b.*$/i, '')
    .trim();

  if (!text || text.toLowerCase() === title.toLowerCase()) {
    return `${title} — read the full report for complete details, context, and official updates.`;
  }

  // Prefer 2–3 readable sentences (~190–290 chars) for the full feed cards
  if (text.length <= 285) {
    return text;
  }

  const sliced = text.slice(0, 285);
  const sentenceEnd = Math.max(
    sliced.lastIndexOf('. '),
    sliced.lastIndexOf('! '),
    sliced.lastIndexOf('? '),
  );
  if (sentenceEnd >= 135) {
    return sliced.slice(0, sentenceEnd + 1).trim();
  }
  const lastSpace = sliced.lastIndexOf(' ');
  const fallback = lastSpace > 160 ? sliced.slice(0, lastSpace) : sliced;
  return `${fallback.replace(/[,:;—–-]+$/, '')}…`;
}

export function classifyGamingCategory(
  title: string,
  summary: string,
  defaultCategory: GamingNewsCategory = 'launches',
): GamingNewsCategory {
  const combined = `${title} ${summary}`.toLowerCase();

  if (
    /\b(twitch|streamer|youtuber|youtube|creator|kick|influencer|speedrun|speedrunner|podcast|cosplay|mrbeast|kai cenat|shroud|xqc|pokimane|valkyrae|ludwig|pewdiepie|asmongold|drama|viral|modder|mods?)\b/.test(
      combined,
    )
  ) {
    return 'creators';
  }

  if (
    /\b(game awards|tga|showcase|summer game fest|gamescom|tokyo game show|state of play|nintendo direct|xbox showcase|esports|tournament|championship|vct|valorant|cs2|counter-strike|league of legends|dota|evo|major|playoffs|lan event|finals)\b/.test(
      combined,
    )
  ) {
    return 'events';
  }

  if (
    /\b(launch|launches|released|release date|trailer|gameplay|reveal|revealed|announced|announcement|patch|update|dlc|expansion|demo|beta|early access|review|steam|ps5|playstation|xbox|switch|nintendo|remake|sequel|pre-order)\b/.test(
      combined,
    )
  ) {
    return 'launches';
  }

  if (
    /\b(studio|layoff|layoffs|acquisition|ceo|earnings|sales|revenue|hardware|gpu|rtx|nvidia|amd|valve|sony|microsoft|ubisoft|ea|activision|gamestop|ai|developer)\b/.test(
      combined,
    )
  ) {
    return 'industry';
  }

  return defaultCategory;
}

function stableArticleId(source: string, url: string, title: string): string {
  const seed = `${source}|${url}|${title}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `gnews-${(hash >>> 0).toString(36)}`;
}

export interface ParseRssFeedOptions {
  region?: GamingNewsRegion;
  countryCode?: string;
  isGoogleNews?: boolean;
}

function stripGoogleNewsTitleSuffix(title: string, publisherName: string): string {
  if (!title || !publisherName) return title;
  const escaped = publisherName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stripped = title.replace(new RegExp(`\\s[-–—|]\\s*${escaped}\\s*$`, 'i'), '').trim();
  return stripped.length >= 16 ? stripped : title;
}

export function parseRssFeedXml(
  xml: string,
  sourceName: string,
  defaultCategory: GamingNewsCategory = 'launches',
  maxItems = 14,
  options?: ParseRssFeedOptions,
): GamingNewsItem[] {
  if (!xml || typeof xml !== 'string') return [];

  const itemRegex = /<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  const results: GamingNewsItem[] = [];
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null && results.length < maxItems) {
    const block = match[2];
    const rawTitle = extractTagContent(block, 'title');
    let title = stripHtmlToText(rawTitle);
    const rawLink = extractAtomLink(block);
    const safeUrl = sanitizeExternalHttpUrl(rawLink);
    if (!title || !safeUrl) continue;

    // Extract true outlet name from Google News <source> tag and strip trailing "- Publisher"
    let resolvedSource = sourceName;
    if (options?.isGoogleNews) {
      const embeddedSource = stripHtmlToText(extractTagContent(block, 'source'));
      if (embeddedSource) {
        resolvedSource = embeddedSource;
        title = stripGoogleNewsTitleSuffix(title, embeddedSource);
      }
    }

    const rawDesc =
      extractTagContent(block, 'description') ||
      extractTagContent(block, 'summary') ||
      extractTagContent(block, 'content:encoded') ||
      extractTagContent(block, 'dc:content') ||
      extractTagContent(block, 'content');
    const rawContent =
      extractTagContent(block, 'content:encoded') ||
      extractTagContent(block, 'dc:content') ||
      extractTagContent(block, 'content');

    // Prefer the richer text body for the longer feed summary
    const descText = stripHtmlToText(rawDesc);
    const contentText = stripHtmlToText(rawContent);
    const summarySource =
      descText.length >= 110 ? rawDesc : contentText.length > descText.length ? rawContent : rawDesc;

    let summary = buildFeedSummary(summarySource, title);
    // Google News descriptions often just mirror "Title Publisher"; provide a crisp editorial deck instead
    if (
      options?.isGoogleNews &&
      summary.toLowerCase().startsWith(title.toLowerCase().slice(0, Math.min(title.length, 32)))
    ) {
      summary = `${title} — reported by ${resolvedSource}. Open the full article for complete regional coverage and details.`;
    }
    const oneLiner = buildOneLinerSummary(title);
    const imageUrl = extractArticleImageUrl(block);

    const rawDate =
      extractTagContent(block, 'pubDate') ||
      extractTagContent(block, 'published') ||
      extractTagContent(block, 'updated') ||
      extractTagContent(block, 'dc:date');
    const parsedTime = rawDate ? Date.parse(rawDate) : NaN;
    const publishedAt = Number.isFinite(parsedTime)
      ? new Date(parsedTime).toISOString()
      : new Date().toISOString();

    results.push({
      id: stableArticleId(resolvedSource, safeUrl, title),
      title,
      oneLiner,
      summary,
      url: safeUrl,
      imageUrl,
      source: resolvedSource,
      category: classifyGamingCategory(title, summary, defaultCategory),
      publishedAt,
      region: options?.region ?? 'global',
      ...(options?.countryCode ? { countryCode: options.countryCode } : {}),
    });
  }

  return results;
}

export function mergeAndRankGamingNews(
  batches: GamingNewsItem[][],
  maxTotal = 42,
): GamingNewsItem[] {
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  const merged: GamingNewsItem[] = [];

  for (const batch of batches) {
    for (const item of batch) {
      const urlKey = item.url.replace(/\/+$/, '').toLowerCase();
      const titleKey = item.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
        .slice(0, 64);
      if (seenUrls.has(urlKey) || (titleKey && seenTitles.has(titleKey))) {
        continue;
      }
      seenUrls.add(urlKey);
      if (titleKey) seenTitles.add(titleKey);
      merged.push(item);
    }
  }

  // Sort newest-first, gently favoring stories that include article imagery when timestamps are within 45 min
  merged.sort((a, b) => {
    const timeA = Date.parse(a.publishedAt) || 0;
    const timeB = Date.parse(b.publishedAt) || 0;
    const bonusA = a.imageUrl ? 15 * 60 * 1000 : 0;
    const bonusB = b.imageUrl ? 15 * 60 * 1000 : 0;
    return timeB + bonusB - (timeA + bonusA);
  });

  // Ensure both global and local country stories are well-represented in the top ticker & full feed
  const localPool = merged.filter((item) => item.region === 'local');
  const globalPool = merged.filter((item) => item.region !== 'local');

  if (localPool.length > 0 && globalPool.length > 0) {
    const interleaved: GamingNewsItem[] = [];
    const remainingGlobal = [...globalPool];
    const remainingLocal = [...localPool];
    let lastSource = '';

    const pickNext = (list: GamingNewsItem[]): GamingNewsItem | null => {
      if (list.length === 0) return null;
      const idx = list.findIndex((item) => item.source !== lastSource);
      const chosenIdx = idx === -1 ? 0 : idx;
      const [chosen] = list.splice(chosenIdx, 1);
      lastSource = chosen.source;
      return chosen;
    };

    // Rhythm: 2 global stories, 1 local country story throughout the top feed so both stay prominent
    let step = 0;
    while (
      interleaved.length < maxTotal &&
      (remainingGlobal.length > 0 || remainingLocal.length > 0)
    ) {
      const preferLocal = step % 3 === 1;
      const chosen = preferLocal
        ? pickNext(remainingLocal) ?? pickNext(remainingGlobal)
        : pickNext(remainingGlobal) ?? pickNext(remainingLocal);
      if (!chosen) break;
      interleaved.push(chosen);
      step += 1;
    }

    return interleaved.slice(0, maxTotal);
  }

  // Fallback when all items are from a single region: interleave publications near the top
  const topPool = merged.slice(0, Math.min(merged.length, 24));
  const rest = merged.slice(topPool.length);
  const diversified: GamingNewsItem[] = [];
  const remaining = [...topPool];
  let lastSource = '';

  while (remaining.length > 0) {
    const nextIdx = remaining.findIndex((item) => item.source !== lastSource);
    const chosenIdx = nextIdx === -1 ? 0 : nextIdx;
    const [chosen] = remaining.splice(chosenIdx, 1);
    diversified.push(chosen);
    lastSource = chosen.source;
  }

  return [...diversified, ...rest].slice(0, maxTotal);
}

export function formatRelativeNewsTime(isoTimestamp: string, nowMs = Date.now()): string {
  const parsed = Date.parse(isoTimestamp);
  if (!Number.isFinite(parsed)) return 'Today';
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'Yesterday';
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(parsed).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export const GAMING_NEWS_CATEGORY_LABELS: Record<GamingNewsCategory, string> = {
  launches: 'Launches',
  events: 'Events',
  creators: 'Creators',
  industry: 'Industry',
};
