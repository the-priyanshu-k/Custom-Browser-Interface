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

export type ShadowLaunchReason =
  | 'incognito-disabled'
  | 'policy-disabled'
  | 'extension-unavailable'
  | 'window-error';

export type ShadowLaunchResult =
  | { ok: true; mode: 'incognito'; windowId?: number }
  | { ok: false; reason: ShadowLaunchReason; message: string };

export type ShadowIncognitoStatus = 'allowed' | 'disabled' | 'unavailable';

export const ALLOW_INCOGNITO_GUIDANCE =
  'Enable "Allow in Incognito" in chrome://extensions → Mochi-Custom Browser Interface → Details to open Shadow Mode searches directly in an Incognito window.';

interface ChromeCreatedWindow {
  id?: number;
  incognito?: boolean;
}

interface ChromeWindowsApi {
  extension?: {
    isAllowedIncognitoAccess?: (
      callback?: (isAllowedAccess: boolean) => void,
    ) => Promise<boolean> | void;
  };
  windows?: {
    create?: (
      createData: { url: string; incognito: boolean; focused?: boolean },
      callback?: (createdWindow?: ChromeCreatedWindow) => void,
    ) => Promise<ChromeCreatedWindow> | void;
  };
  runtime?: {
    lastError?: { message?: string };
  };
}

export function classifyIncognitoWindowError(
  rawError?: string,
): { reason: ShadowLaunchReason; message: string } {
  const msg = (rawError ?? '').trim();
  if (/policy|enterprise|administrator|incognito mode is disabled|disallowed by/i.test(msg)) {
    return {
      reason: 'policy-disabled',
      message:
        'Incognito mode is disabled by your browser or organization policy. Shadow Mode will not open in a regular window.',
    };
  }
  if (/not allowed|permission|incognito/i.test(msg)) {
    return {
      reason: 'incognito-disabled',
      message: ALLOW_INCOGNITO_GUIDANCE,
    };
  }
  return {
    reason: 'window-error',
    message: msg
      ? `Unable to open Incognito window (${msg}). Shadow Mode will not open in a regular window.`
      : 'Unable to open an Incognito window. Shadow Mode will not open in a regular window.',
  };
}

export async function checkShadowIncognitoStatus(): Promise<ShadowIncognitoStatus> {
  const chromeGlobal = (globalThis as { chrome?: ChromeWindowsApi }).chrome;
  if (!chromeGlobal?.windows?.create || !chromeGlobal?.extension?.isAllowedIncognitoAccess) {
    return 'unavailable';
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (status: ShadowIncognitoStatus) => {
      if (settled) return;
      settled = true;
      resolve(status);
    };

    try {
      const maybePromise = chromeGlobal.extension!.isAllowedIncognitoAccess!((allowed) => {
        if (chromeGlobal.runtime?.lastError) {
          finish('disabled');
          return;
        }
        finish(allowed ? 'allowed' : 'disabled');
      });

      if (maybePromise && typeof (maybePromise as Promise<boolean>).then === 'function') {
        (maybePromise as Promise<boolean>)
          .then((allowed) => finish(allowed ? 'allowed' : 'disabled'))
          .catch(() => finish('disabled'));
      }
    } catch {
      finish('disabled');
    }
  });
}

/**
 * Launches a Shadow Mode search or URL strictly in a brand-new Chrome Incognito window
 * via chrome.windows.create({ url, incognito: true }).
 *
 * Pre-checks chrome.extension.isAllowedIncognitoAccess() and NEVER silently falls back
 * to a regular browsing tab or window.
 */
export async function navigateToShadowUrl(targetUrl: string): Promise<ShadowLaunchResult> {
  const trimmed = targetUrl.trim();
  if (!trimmed) {
    return {
      ok: false,
      reason: 'window-error',
      message: 'Enter a search query or URL first.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      reason: 'window-error',
      message: 'Invalid Shadow Mode URL.',
    };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      ok: false,
      reason: 'window-error',
      message: 'Shadow Mode only opens http:// and https:// URLs.',
    };
  }

  const chromeGlobal = (globalThis as { chrome?: ChromeWindowsApi }).chrome;
  if (!chromeGlobal?.windows?.create || !chromeGlobal?.extension?.isAllowedIncognitoAccess) {
    return {
      ok: false,
      reason: 'extension-unavailable',
      message: `Shadow Mode Incognito requires the installed Mochi-Custom Browser Interface Chrome Extension. ${ALLOW_INCOGNITO_GUIDANCE}`,
    };
  }

  const status = await checkShadowIncognitoStatus();
  if (status !== 'allowed') {
    return {
      ok: false,
      reason: 'incognito-disabled',
      message: ALLOW_INCOGNITO_GUIDANCE,
    };
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: ShadowLaunchResult) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const handleCreatedWindow = (createdWindow?: ChromeCreatedWindow) => {
      const runtimeError = chromeGlobal.runtime?.lastError?.message;
      if (runtimeError) {
        const classified = classifyIncognitoWindowError(runtimeError);
        finish({ ok: false, ...classified });
        return;
      }
      if (createdWindow && createdWindow.incognito === false) {
        finish({
          ok: false,
          reason: 'policy-disabled',
          message:
            'Chrome did not create an Incognito window. Check your Incognito permission or browser policy.',
        });
        return;
      }
      finish({
        ok: true,
        mode: 'incognito',
        windowId: createdWindow?.id,
      });
    };

    try {
      const maybePromise = chromeGlobal.windows!.create!(
        { url: parsed.toString(), incognito: true, focused: true },
        handleCreatedWindow,
      );

      if (maybePromise && typeof (maybePromise as Promise<ChromeCreatedWindow>).then === 'function') {
        (maybePromise as Promise<ChromeCreatedWindow>)
          .then((createdWindow) => handleCreatedWindow(createdWindow))
          .catch((err) => {
            const classified = classifyIncognitoWindowError(
              err instanceof Error ? err.message : String(err ?? ''),
            );
            finish({ ok: false, ...classified });
          });
      }
    } catch (err) {
      const classified = classifyIncognitoWindowError(
        err instanceof Error ? err.message : undefined,
      );
      finish({ ok: false, ...classified });
    }
  });
}
