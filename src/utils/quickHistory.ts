import type {
  ClipboardEntry,
  RecentSiteItem,
  WorkspaceMode,
} from '../types/dashboard';

export const MAX_RECENT_SITES = 11;
export const MAX_CLIPBOARD_ENTRIES = 50;
const MAX_CLIPBOARD_TEXT_LENGTH = 10_000;

export function createEmptyRecentSitesByMode(): Record<WorkspaceMode, RecentSiteItem[]> {
  return {
    working: [],
    gaming: [],
    chill: [],
  };
}

function normalizeHttpUrl(rawUrl: string): { url: string; hostname: string; key: string } | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const cleanHost = parsed.hostname.replace(/^www\./i, '');
    const normalizedPath = parsed.pathname.replace(/\/+$/, '') || '';
    const key = `${parsed.origin.toLowerCase()}${normalizedPath}${parsed.search}`;
    return {
      url: parsed.toString(),
      hostname: cleanHost || parsed.hostname,
      key,
    };
  } catch {
    return null;
  }
}

export function recordRecentSite(
  recentByMode: Record<WorkspaceMode, RecentSiteItem[]>,
  mode: WorkspaceMode,
  input: { title?: string; url: string },
  now = Date.now(),
): Record<WorkspaceMode, RecentSiteItem[]> {
  const normalized = normalizeHttpUrl(input.url);
  if (!normalized) return recentByMode;

  const existing = recentByMode[mode] ?? [];
  const label = input.title?.trim() || normalized.hostname;

  const filtered = existing.filter((item) => {
    const itemNorm = normalizeHttpUrl(item.url);
    return itemNorm ? itemNorm.key !== normalized.key : item.url !== normalized.url;
  });

  const nextEntry: RecentSiteItem = {
    id: `rs-${now}-${Math.random().toString(36).slice(2, 7)}`,
    title: label.slice(0, 120),
    url: normalized.url,
    hostname: normalized.hostname,
    visitedAt: now,
  };

  return {
    ...recentByMode,
    [mode]: [nextEntry, ...filtered].slice(0, MAX_RECENT_SITES),
  };
}

export function clearModeRecentSites(
  recentByMode: Record<WorkspaceMode, RecentSiteItem[]>,
  mode: WorkspaceMode,
): Record<WorkspaceMode, RecentSiteItem[]> {
  return {
    ...recentByMode,
    [mode]: [],
  };
}

export function sanitizeRecentSitesList(raw: unknown): RecentSiteItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: RecentSiteItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<RecentSiteItem>;
    if (typeof candidate.url !== 'string') continue;
    const normalized = normalizeHttpUrl(candidate.url);
    if (!normalized || seen.has(normalized.key)) continue;
    seen.add(normalized.key);
    result.push({
      id:
        typeof candidate.id === 'string' && candidate.id.trim()
          ? candidate.id
          : `rs-${result.length}-${Date.now()}`,
      title:
        typeof candidate.title === 'string' && candidate.title.trim()
          ? candidate.title.trim().slice(0, 120)
          : normalized.hostname,
      url: normalized.url,
      hostname:
        typeof candidate.hostname === 'string' && candidate.hostname.trim()
          ? candidate.hostname.trim()
          : normalized.hostname,
      visitedAt:
        typeof candidate.visitedAt === 'number' && Number.isFinite(candidate.visitedAt)
          ? candidate.visitedAt
          : Date.now(),
    });
    if (result.length >= MAX_RECENT_SITES) break;
  }
  return result;
}

export function recordClipboardText(
  history: ClipboardEntry[],
  rawText: string,
  now = Date.now(),
): ClipboardEntry[] {
  if (typeof rawText !== 'string') return history;
  if (rawText.trim().length === 0) return history;

  const text = rawText.slice(0, MAX_CLIPBOARD_TEXT_LENGTH);

  // If the exact text is already the newest entry, avoid redundant churn
  if (history.length > 0 && history[0].text === text) {
    return history;
  }

  const filtered = history.filter((entry) => entry.text !== text);
  const nextEntry: ClipboardEntry = {
    id: `cb-${now}-${Math.random().toString(36).slice(2, 7)}`,
    text,
    copiedAt: now,
  };

  return [nextEntry, ...filtered].slice(0, MAX_CLIPBOARD_ENTRIES);
}

export function clearClipboardHistory(): ClipboardEntry[] {
  return [];
}

const CLEARED_CLIPBOARD_STORAGE_KEY = 'nocturne_cleared_clipboard_v1';

export function normalizeClipboardKey(rawText: string): string {
  return rawText.slice(0, MAX_CLIPBOARD_TEXT_LENGTH).trim();
}

export function shouldAutoImportClipboardText(
  rawText: string,
  clearedTexts: readonly string[],
): boolean {
  if (typeof rawText !== 'string') return false;
  const key = normalizeClipboardKey(rawText);
  if (!key) return false;
  if (clearedTexts.length === 0) return true;
  return !clearedTexts.includes(key);
}

export function readClearedClipboardTexts(): string[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(CLEARED_CLIPBOARD_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string' && item.length > 0)
      : [];
  } catch {
    return [];
  }
}

export function writeClearedClipboardTexts(texts: readonly string[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const unique = Array.from(
      new Set(texts.map((t) => normalizeClipboardKey(t)).filter(Boolean)),
    ).slice(0, MAX_CLIPBOARD_ENTRIES + 2);
    if (unique.length === 0) {
      window.localStorage.removeItem(CLEARED_CLIPBOARD_STORAGE_KEY);
    } else {
      window.localStorage.setItem(CLEARED_CLIPBOARD_STORAGE_KEY, JSON.stringify(unique));
    }
  } catch {
    // Ignore storage write errors
  }
}

export function clearSuppressedClipboardTexts(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(CLEARED_CLIPBOARD_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function sanitizeClipboardHistory(raw: unknown): ClipboardEntry[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: ClipboardEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<ClipboardEntry>;
    if (typeof candidate.text !== 'string' || candidate.text.trim().length === 0) continue;
    const text = candidate.text.slice(0, MAX_CLIPBOARD_TEXT_LENGTH);
    if (seen.has(text)) continue;
    seen.add(text);
    result.push({
      id:
        typeof candidate.id === 'string' && candidate.id.trim()
          ? candidate.id
          : `cb-${result.length}-${Date.now()}`,
      text,
      copiedAt:
        typeof candidate.copiedAt === 'number' && Number.isFinite(candidate.copiedAt)
          ? candidate.copiedAt
          : Date.now(),
    });
    if (result.length >= MAX_CLIPBOARD_ENTRIES) break;
  }
  return result;
}

export function formatCompactTimestamp(timestampMs: number, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  const date = new Date(timestampMs);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
