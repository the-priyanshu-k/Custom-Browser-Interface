import type { GamingFeedSource } from './gamingNewsParser';

export interface NewsCountryOption {
  code: string;
  name: string;
}

export const SUPPORTED_NEWS_COUNTRIES: readonly NewsCountryOption[] = [
  { code: 'IN', name: 'India' },
  { code: 'US', name: 'United States' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'JP', name: 'Japan' },
  { code: 'KR', name: 'South Korea' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'ES', name: 'Spain' },
  { code: 'IT', name: 'Italy' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'PL', name: 'Poland' },
  { code: 'SE', name: 'Sweden' },
  { code: 'TR', name: 'Turkey' },
  { code: 'BR', name: 'Brazil' },
  { code: 'MX', name: 'Mexico' },
  { code: 'SG', name: 'Singapore' },
  { code: 'MY', name: 'Malaysia' },
  { code: 'PH', name: 'Philippines' },
  { code: 'ID', name: 'Indonesia' },
  { code: 'TH', name: 'Thailand' },
  { code: 'AE', name: 'United Arab Emirates' },
  { code: 'SA', name: 'Saudi Arabia' },
  { code: 'PK', name: 'Pakistan' },
  { code: 'BD', name: 'Bangladesh' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'NZ', name: 'New Zealand' },
];

const COUNTRY_NAME_FALLBACK: Record<string, string> = Object.fromEntries(
  SUPPORTED_NEWS_COUNTRIES.map((c) => [c.code, c.name]),
);

const SHORT_COUNTRY_LABELS: Record<string, string> = {
  US: 'USA',
  GB: 'UK',
  AE: 'UAE',
  SA: 'Saudi',
  ZA: 'S. Africa',
  NZ: 'NZ',
  KR: 'S. Korea',
  NL: 'Dutch',
  PH: 'PH',
};

const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Phoenix': 'US',
  'America/Anchorage': 'US',
  'Pacific/Honolulu': 'US',
  'America/Detroit': 'US',
  'America/Indiana/Indianapolis': 'US',
  'Europe/London': 'GB',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'America/Edmonton': 'CA',
  'America/Winnipeg': 'CA',
  'America/Halifax': 'CA',
  'America/Montreal': 'CA',
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Australia/Brisbane': 'AU',
  'Australia/Perth': 'AU',
  'Australia/Adelaide': 'AU',
  'Asia/Tokyo': 'JP',
  'Asia/Seoul': 'KR',
  'Europe/Berlin': 'DE',
  'Europe/Paris': 'FR',
  'Europe/Madrid': 'ES',
  'Europe/Rome': 'IT',
  'Europe/Amsterdam': 'NL',
  'Europe/Warsaw': 'PL',
  'Europe/Stockholm': 'SE',
  'Europe/Istanbul': 'TR',
  'America/Sao_Paulo': 'BR',
  'America/Recife': 'BR',
  'America/Manaus': 'BR',
  'America/Mexico_City': 'MX',
  'America/Monterrey': 'MX',
  'America/Tijuana': 'MX',
  'Asia/Singapore': 'SG',
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Manila': 'PH',
  'Asia/Jakarta': 'ID',
  'Asia/Makassar': 'ID',
  'Asia/Bangkok': 'TH',
  'Asia/Dubai': 'AE',
  'Asia/Riyadh': 'SA',
  'Asia/Karachi': 'PK',
  'Asia/Dhaka': 'BD',
  'Africa/Johannesburg': 'ZA',
  'Pacific/Auckland': 'NZ',
  'Europe/Dublin': 'IE',
  'Europe/Zurich': 'CH',
  'Europe/Vienna': 'AT',
  'Europe/Brussels': 'BE',
  'Europe/Lisbon': 'PT',
  'Europe/Oslo': 'NO',
  'Europe/Copenhagen': 'DK',
  'Europe/Helsinki': 'FI',
  'Europe/Prague': 'CZ',
  'Europe/Athens': 'GR',
  'Asia/Hong_Kong': 'HK',
  'Asia/Taipei': 'TW',
  'Asia/Ho_Chi_Minh': 'VN',
  'Asia/Saigon': 'VN',
  'America/Argentina/Buenos_Aires': 'AR',
  'America/Bogota': 'CO',
  'America/Santiago': 'CL',
  'Africa/Lagos': 'NG',
  'Africa/Cairo': 'EG',
  'Africa/Nairobi': 'KE',
};

const CURATED_LOCAL_FEEDS: Record<string, readonly Omit<GamingFeedSource, 'region' | 'countryCode'>[]> = {
  IN: [
    {
      name: 'IGN India',
      url: 'https://in.ign.com/feed.xml',
      defaultCategory: 'launches',
    },
  ],
  GB: [
    {
      name: 'VGC',
      url: 'https://www.videogameschronicle.com/feed/',
      defaultCategory: 'industry',
    },
  ],
  JP: [
    {
      name: 'Gematsu',
      url: 'https://www.gematsu.com/feed',
      defaultCategory: 'launches',
    },
    {
      name: 'Automaton',
      url: 'https://automaton-media.com/en/feed/',
      defaultCategory: 'industry',
    },
  ],
  AU: [
    {
      name: 'Press Start AU',
      url: 'https://press-start.com.au/feed/',
      defaultCategory: 'launches',
    },
  ],
  CA: [
    {
      name: 'MobileSyrup',
      url: 'https://mobilesyrup.com/category/gaming/feed/',
      defaultCategory: 'launches',
    },
  ],
};

export function normalizeCountryCode(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(cleaned)) return null;
  if (cleaned === 'XX' || cleaned === 'ZZ' || cleaned === 'T1') return null;
  return cleaned;
}

export function getCountryDisplayName(countryCode: string): string {
  const code = normalizeCountryCode(countryCode) ?? 'US';
  if (COUNTRY_NAME_FALLBACK[code]) {
    return COUNTRY_NAME_FALLBACK[code];
  }
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
      const display = new Intl.DisplayNames(['en'], { type: 'region' });
      const resolved = display.of(code);
      if (resolved && resolved !== code) return resolved;
    }
  } catch {
    // Fall back to code
  }
  return code;
}

export function getShortCountryLabel(countryCode: string): string {
  const code = normalizeCountryCode(countryCode) ?? 'US';
  if (SHORT_COUNTRY_LABELS[code]) return SHORT_COUNTRY_LABELS[code];
  const full = getCountryDisplayName(code);
  return full.length <= 10 ? full : code;
}

export function detectCountryCodeFromLocaleAndTimezone(
  timeZone?: string | null,
  languages?: readonly string[],
): string {
  // 1. Prefer OS IANA timezone (accurately identifies country even when browser UI language is en-US)
  if (timeZone && typeof timeZone === 'string') {
    const exact = TIMEZONE_TO_COUNTRY[timeZone.trim()];
    if (exact) return exact;
  }

  // 2. Fall back to browser locale region subtag (e.g. en-IN, en-GB, ja-JP, pt-BR)
  if (Array.isArray(languages)) {
    for (const lang of languages) {
      if (typeof lang !== 'string') continue;
      const parts = lang.trim().replace(/_/g, '-').split('-');
      for (let i = 1; i < parts.length; i += 1) {
        const candidate = normalizeCountryCode(parts[i]);
        if (candidate) return candidate;
      }
    }
  }

  return 'US';
}

export function detectBrowserCountryCode(): string {
  if (typeof window === 'undefined') return 'US';
  let tz: string | undefined;
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    tz = undefined;
  }
  const langs: string[] = [];
  if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages)) {
      langs.push(...navigator.languages);
    }
    if (navigator.language) {
      langs.push(navigator.language);
    }
  }
  return detectCountryCodeFromLocaleAndTimezone(tz, langs);
}

export function buildCountryGamingNewsSources(countryCode: string): GamingFeedSource[] {
  const code = normalizeCountryCode(countryCode) ?? 'US';
  const countryName = getCountryDisplayName(code);
  const sources: GamingFeedSource[] = [];

  const curated = CURATED_LOCAL_FEEDS[code];
  if (curated) {
    for (const feed of curated) {
      sources.push({
        ...feed,
        region: 'local',
        countryCode: code,
      });
    }
  }

  // Universal live country-specific gaming & esports RSS via Google News regional edition
  const query = encodeURIComponent(`(gaming OR esports OR "video games") "${countryName}"`);
  sources.push({
    name: `${countryName} Gaming`,
    url: `https://news.google.com/rss/search?q=${query}&hl=en-${code}&gl=${code}&ceid=${code}:en`,
    defaultCategory: 'events',
    region: 'local',
    countryCode: code,
    isGoogleNews: true,
  });

  return sources;
}
