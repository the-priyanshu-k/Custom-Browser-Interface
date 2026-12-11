export interface SearchResolution {
  kind: 'url' | 'search';
  targetUrl: string;
  displayHost?: string;
}

const PROTOCOL_REGEX = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//;
const LOCALHOST_REGEX = /^localhost(?::\d{1,5})?(?:\/.*)?$/i;
const IPV4_REGEX = /^(?:\d{1,3}\.){3}\d{1,3}(?::\d{1,5})?(?:\/.*)?$/;
const DOMAIN_REGEX =
  /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,24}(?::\d{1,5})?(?:[/?#].*)?$/;

export function isLikelyUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) {
    return false;
  }

  if (PROTOCOL_REGEX.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }

  return LOCALHOST_REGEX.test(trimmed) || IPV4_REGEX.test(trimmed) || DOMAIN_REGEX.test(trimmed);
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (PROTOCOL_REGEX.test(trimmed)) {
    return trimmed;
  }
  const protocol = LOCALHOST_REGEX.test(trimmed) || IPV4_REGEX.test(trimmed) ? 'http://' : 'https://';
  return `${protocol}${trimmed}`;
}

export function extractHostname(rawUrl: string): string | null {
  if (!rawUrl.trim()) return null;
  try {
    const parsed = new URL(normalizeUrl(rawUrl));
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return null;
  }
}

export function getFaviconUrl(rawUrl: string, size = 128): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(normalizeUrl(trimmed));
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return null;
    }
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=${size}`;
  } catch {
    return null;
  }
}

export function resolveSearchAction(
  rawInput: string,
  searchUrlTemplate = 'https://www.google.com/search?q={query}',
): SearchResolution | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (isLikelyUrl(trimmed)) {
    const targetUrl = normalizeUrl(trimmed);
    const displayHost = extractHostname(targetUrl) ?? targetUrl;
    return {
      kind: 'url',
      targetUrl,
      displayHost,
    };
  }

  const encoded = encodeURIComponent(trimmed);
  const targetUrl = /\{query\}|%s/i.test(searchUrlTemplate)
    ? searchUrlTemplate.replace(/\{query\}|%s/gi, encoded)
    : `${searchUrlTemplate}${searchUrlTemplate.includes('?') ? '&' : '?'}q=${encoded}`;

  return {
    kind: 'search',
    targetUrl,
  };
}

export function isEmbeddedInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function navigateToUrl(targetUrl: string): void {
  if (typeof document === 'undefined' || !targetUrl) return;
  const openInNewTab = isEmbeddedInIframe();
  if (!openInNewTab) {
    window.location.assign(targetUrl);
    return;
  }

  const anchor = document.createElement('a');
  anchor.href = targetUrl;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

interface ChromeWindowsApi {
  windows?: {
    create?: (
      createData: { url: string; incognito: boolean; focused?: boolean },
      callback?: () => void,
    ) => void;
  };
  runtime?: {
    lastError?: { message?: string };
  };
}

/**
 * Opens a URL in Chrome Incognito when running inside the extension with incognito access,
 * or falls back to a zero-referrer private tab without writing to app history.
 */
export function navigateToShadowUrl(targetUrl: string): Promise<'incognito' | 'private-tab'> {
  if (!targetUrl || typeof document === 'undefined') {
    return Promise.resolve('private-tab');
  }

  const chromeGlobal = (globalThis as { chrome?: ChromeWindowsApi }).chrome;
  if (chromeGlobal?.windows?.create) {
    return new Promise((resolve) => {
      try {
        chromeGlobal.windows!.create!(
          { url: targetUrl, incognito: true, focused: true },
          () => {
            if (chromeGlobal.runtime?.lastError) {
              openPrivateFallbackAnchor(targetUrl);
              resolve('private-tab');
            } else {
              resolve('incognito');
            }
          },
        );
      } catch {
        openPrivateFallbackAnchor(targetUrl);
        resolve('private-tab');
      }
    });
  }

  openPrivateFallbackAnchor(targetUrl);
  return Promise.resolve('private-tab');
}

function openPrivateFallbackAnchor(targetUrl: string): void {
  const anchor = document.createElement('a');
  anchor.href = targetUrl;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.referrerPolicy = 'no-referrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}
