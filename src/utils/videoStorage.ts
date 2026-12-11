import { BUNDLED_MODE_VIDEOS } from '../data/bundledVideos';
import type { BackgroundSettings, SavedModeVideo, WorkspaceMode } from '../types/dashboard';

const VIDEO_DB_NAME = 'nocturne_media_db';
const VIDEO_DB_VERSION = 1;
const VIDEO_STORE_NAME = 'videos';

const VIDEO_EXTENSION_REGEX = /\.(?:mp4|webm|mov|m4v|ogv|ogg)(?:[?#].*)?$/i;
const MODE_VIDEO_KEY_REGEX = /^video-(working|gaming|chill)-(\d+)$/;

export function isVideoUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (/^data:video\//i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`);
    return VIDEO_EXTENSION_REGEX.test(parsed.pathname);
  } catch {
    return VIDEO_EXTENSION_REGEX.test(trimmed);
  }
}

export function isSupportedVideoFile(file: { type?: string; name?: string }): boolean {
  if (file.type && file.type.toLowerCase().startsWith('video/')) {
    return true;
  }
  if (file.name && VIDEO_EXTENSION_REGEX.test(file.name)) {
    return true;
  }
  return false;
}

const ALL_MODES: readonly WorkspaceMode[] = ['working', 'gaming', 'chill'];

export function hasSavedModeMedia(entry: SavedModeVideo | null | undefined): boolean {
  if (!entry) return false;
  return Boolean(
    entry.customVideoId ||
      entry.customVideoUrl ||
      entry.customImageDataUrl ||
      entry.customImageUrl,
  );
}

export function isProtectedDefaultVideoId(
  videoId: string | undefined,
  savedModeVideos: Partial<Record<WorkspaceMode, SavedModeVideo>>,
): boolean {
  if (!videoId) return false;
  return ALL_MODES.some((mode) => savedModeVideos[mode]?.customVideoId === videoId);
}

export function isSameVideoSource(
  a: Pick<SavedModeVideo, 'customVideoId' | 'customVideoUrl'> | null | undefined,
  b: Pick<SavedModeVideo, 'customVideoId' | 'customVideoUrl'> | null | undefined,
): boolean {
  if (!a || !b) return false;
  if (a.customVideoId && b.customVideoId) {
    return a.customVideoId === b.customVideoId;
  }
  if (a.customVideoUrl && b.customVideoUrl) {
    return a.customVideoUrl === b.customVideoUrl;
  }
  return false;
}

export function isSameModeDefaultBackground(
  bg: BackgroundSettings,
  saved: SavedModeVideo | null | undefined,
): boolean {
  if (!saved) return false;
  if (bg.mode === 'video' && (saved.customVideoId || saved.customVideoUrl)) {
    return isSameVideoSource(bg, saved);
  }
  if (bg.mode === 'custom' && (saved.customImageDataUrl || saved.customImageUrl)) {
    if (bg.customImageDataUrl && saved.customImageDataUrl) {
      return bg.customImageDataUrl === saved.customImageDataUrl;
    }
    if (bg.customImageUrl && saved.customImageUrl) {
      return bg.customImageUrl === saved.customImageUrl;
    }
  }
  return false;
}

export function buildBackgroundPatchFromSavedModeMedia(
  saved: SavedModeVideo,
): Partial<BackgroundSettings> {
  if (saved.customVideoId || saved.customVideoUrl) {
    return {
      mode: 'video',
      customVideoId: saved.customVideoId,
      customVideoUrl: saved.customVideoUrl,
      customVideoName: saved.customVideoName,
      customImageDataUrl: undefined,
      customImageUrl: undefined,
    };
  }
  if (saved.customImageDataUrl || saved.customImageUrl) {
    return {
      mode: 'custom',
      customImageDataUrl: saved.customImageDataUrl,
      customImageUrl: saved.customImageUrl,
      customVideoId: undefined,
      customVideoUrl: undefined,
      customVideoName: undefined,
    };
  }
  return {};
}

export function resolveSavedModeVideos(
  backgroundsByMode: Record<WorkspaceMode, BackgroundSettings>,
  existingSaved?: Partial<Record<WorkspaceMode, SavedModeVideo>>,
): Partial<Record<WorkspaceMode, SavedModeVideo>> {
  const result: Partial<Record<WorkspaceMode, SavedModeVideo>> = {};
  for (const mode of ALL_MODES) {
    const saved = existingSaved?.[mode];
    const currentBg = backgroundsByMode[mode];
    if (hasSavedModeMedia(saved) && saved) {
      result[mode] = {
        customVideoId: saved.customVideoId,
        customVideoUrl: saved.customVideoUrl,
        customVideoName: saved.customVideoName,
        customImageDataUrl: saved.customImageDataUrl,
        customImageUrl: saved.customImageUrl,
        customImageName: saved.customImageName,
      };
    } else if (currentBg.mode === 'video' && (currentBg.customVideoId || currentBg.customVideoUrl)) {
      result[mode] = {
        customVideoId: currentBg.customVideoId,
        customVideoUrl: currentBg.customVideoUrl,
        customVideoName: currentBg.customVideoName,
      };
    } else if (
      currentBg.mode === 'custom' &&
      (currentBg.customImageDataUrl || currentBg.customImageUrl)
    ) {
      result[mode] = {
        customImageDataUrl: currentBg.customImageDataUrl,
        customImageUrl: currentBg.customImageUrl,
        customImageName: currentBg.customImageUrl ? undefined : `${mode[0].toUpperCase()}${mode.slice(1)} wallpaper`,
      };
    } else {
      const bundled = BUNDLED_MODE_VIDEOS[mode];
      result[mode] = {
        customVideoUrl: bundled.url,
        customVideoName: bundled.name,
      };
    }
  }
  return result;
}

/**
 * Determines whether the currently active background is a temporary uploaded override
 * (different from any of the 3 saved default mode wallpapers).
 */
export function isTemporaryUploadedBackground(
  activeBackground: BackgroundSettings,
  savedModeVideos: Partial<Record<WorkspaceMode, SavedModeVideo>>,
): boolean {
  const isUploadedMedia =
    (activeBackground.mode === 'custom' &&
      Boolean(activeBackground.customImageDataUrl || activeBackground.customImageUrl)) ||
    (activeBackground.mode === 'video' &&
      Boolean(activeBackground.customVideoId || activeBackground.customVideoUrl));
  if (!isUploadedMedia) return false;
  const matchesAnyModeDefault = ALL_MODES.some((mode) =>
    isSameModeDefaultBackground(activeBackground, savedModeVideos[mode]),
  );
  return !matchesAnyModeDefault;
}

/**
 * Computes the safe background patch when removing a temporary uploaded image/video.
 * Always restores the active mode's saved default wallpaper (never wipes saved defaults).
 */
export function resolveBackgroundAfterRemovingUpload(
  activeMode: WorkspaceMode,
  savedModeVideos: Partial<Record<WorkspaceMode, SavedModeVideo>>,
): Partial<BackgroundSettings> {
  const modeDefault = savedModeVideos[activeMode];
  if (modeDefault && hasSavedModeMedia(modeDefault)) {
    return buildBackgroundPatchFromSavedModeMedia(modeDefault);
  }
  const bundled = BUNDLED_MODE_VIDEOS[activeMode];
  return {
    mode: 'video',
    customVideoId: undefined,
    customVideoUrl: bundled.url,
    customVideoName: bundled.name,
    customImageDataUrl: undefined,
    customImageUrl: undefined,
  };
}

function openVideoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }

    const request = indexedDB.open(VIDEO_DB_NAME, VIDEO_DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(VIDEO_STORE_NAME)) {
        db.createObjectStore(VIDEO_STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open video storage.'));
  });
}

export async function saveCustomVideoBlob(key: string, blob: Blob): Promise<void> {
  const db = await openVideoDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(VIDEO_STORE_NAME, 'readwrite');
    tx.objectStore(VIDEO_STORE_NAME).put(blob, key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save video file.'));
    };
  });
}

export async function loadCustomVideoBlob(key: string): Promise<Blob | null> {
  try {
    const db = await openVideoDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(VIDEO_STORE_NAME, 'readonly');
      const req = tx.objectStore(VIDEO_STORE_NAME).get(key);
      req.onsuccess = () => {
        db.close();
        const result = req.result;
        resolve(result instanceof Blob ? result : null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error('Failed to read saved video.'));
      };
    });
  } catch {
    return null;
  }
}

export async function deleteCustomVideoBlob(key: string): Promise<void> {
  try {
    const db = await openVideoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(VIDEO_STORE_NAME, 'readwrite');
      tx.objectStore(VIDEO_STORE_NAME).delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Failed to remove saved video.'));
      };
    });
  } catch {
    // Ignore cleanup errors when IndexedDB is unavailable
  }
}

const FLEXIBLE_MODE_KEY_REGEX = /(working|gaming|chill)(?:[-_:](\d+))?/i;

export interface ModeVideoRecoveryResult {
  recovered: Partial<Record<WorkspaceMode, SavedModeVideo>>;
  deadModes: WorkspaceMode[];
}

/**
 * Pure matching helper that inspects all available IndexedDB video keys and assigns
 * valid recovery keys to any mode whose saved video is missing or points to a deleted key.
 */
export function matchRecoveredModeVideoKeys(
  availableKeys: string[],
  existingSaved: Partial<Record<WorkspaceMode, SavedModeVideo>>,
  backgroundsByMode?: Record<WorkspaceMode, BackgroundSettings>,
): ModeVideoRecoveryResult {
  const keySet = new Set(availableKeys);
  const usedKeys = new Set<string>();
  const modesNeedingRecovery: WorkspaceMode[] = [];

  for (const mode of ALL_MODES) {
    const saved = existingSaved[mode];
    const hasLiveSavedBlob = Boolean(saved?.customVideoId && keySet.has(saved.customVideoId));
    const hasLiveSavedUrl = Boolean(saved?.customVideoUrl);
    const hasLiveSavedImage = Boolean(saved?.customImageDataUrl || saved?.customImageUrl);
    if (hasLiveSavedBlob && saved?.customVideoId) {
      usedKeys.add(saved.customVideoId);
      continue;
    }
    if (hasLiveSavedUrl || hasLiveSavedImage) {
      continue;
    }
    const bg = backgroundsByMode?.[mode];
    if (bg?.mode === 'custom' && (bg.customImageDataUrl || bg.customImageUrl)) {
      continue;
    }
    // Check if backgroundsByMode[mode] itself points to a valid live key
    const bgId = backgroundsByMode?.[mode]?.customVideoId;
    if (bgId && keySet.has(bgId)) {
      usedKeys.add(bgId);
      modesNeedingRecovery.push(mode);
      continue;
    }
    modesNeedingRecovery.push(mode);
  }

  if (modesNeedingRecovery.length === 0) {
    return { recovered: {}, deadModes: [] };
  }

  const recovered: Partial<Record<WorkspaceMode, SavedModeVideo>> = {};

  // Pass 0: If backgroundsByMode[mode] directly references a live key in IndexedDB, promote it immediately
  for (const mode of modesNeedingRecovery) {
    const bg = backgroundsByMode?.[mode];
    if (bg?.customVideoId && keySet.has(bg.customVideoId)) {
      recovered[mode] = {
        customVideoId: bg.customVideoId,
        customVideoName: bg.customVideoName ?? `${mode[0].toUpperCase()}${mode.slice(1)} default video`,
      };
      usedKeys.add(bg.customVideoId);
    }
  }

  // Pass 1: Match keys containing the mode name (preferring `video-{mode}-*` over `temp-video-{mode}-*`, newest timestamp first)
  const candidatesByMode: Record<WorkspaceMode, Array<{ key: string; isPrimary: boolean; ts: number }>> = {
    working: [],
    gaming: [],
    chill: [],
  };

  for (const key of availableKeys) {
    if (usedKeys.has(key)) continue;
    const strict = MODE_VIDEO_KEY_REGEX.exec(key);
    if (strict) {
      const m = strict[1].toLowerCase() as WorkspaceMode;
      candidatesByMode[m].push({ key, isPrimary: true, ts: Number(strict[2]) || 0 });
      continue;
    }
    const flex = FLEXIBLE_MODE_KEY_REGEX.exec(key);
    if (flex) {
      const m = flex[1].toLowerCase() as WorkspaceMode;
      candidatesByMode[m].push({
        key,
        isPrimary: !key.toLowerCase().startsWith('temp-'),
        ts: Number(flex[2]) || 0,
      });
    }
  }

  for (const mode of modesNeedingRecovery) {
    if (recovered[mode]) continue;
    const list = candidatesByMode[mode];
    if (list.length > 0) {
      list.sort((a, b) => {
        if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
        return b.ts - a.ts;
      });
      const winner = list[0];
      recovered[mode] = {
        customVideoId: winner.key,
        customVideoName: `${mode[0].toUpperCase()}${mode.slice(1)} default video`,
      };
      usedKeys.add(winner.key);
    }
  }

  // Pass 2: Assign any remaining unreferenced IndexedDB keys (e.g., legacy keys without a mode name)
  const unreferencedKeys = availableKeys
    .filter((k) => !usedKeys.has(k))
    .sort((a, b) => {
      const tsA = Number(/(\d{10,})/.exec(a)?.[1] ?? 0);
      const tsB = Number(/(\d{10,})/.exec(b)?.[1] ?? 0);
      return tsB - tsA;
    });

  for (const mode of modesNeedingRecovery) {
    if (recovered[mode]) continue;
    const nextKey = unreferencedKeys.shift();
    if (nextKey) {
      recovered[mode] = {
        customVideoId: nextKey,
        customVideoName: `${mode[0].toUpperCase()}${mode.slice(1)} default video`,
      };
      usedKeys.add(nextKey);
    }
  }

  const deadModes = modesNeedingRecovery.filter(
    (mode) =>
      !recovered[mode] &&
      Boolean(existingSaved[mode]?.customVideoId || backgroundsByMode?.[mode]?.customVideoId),
  );

  return { recovered, deadModes };
}

/**
 * Scans IndexedDB for any saved video blobs to automatically restore missing or stale
 * default mode videos across Working, Gaming, and Chill.
 */
export async function recoverModeVideosFromIndexedDb(
  existingSaved: Partial<Record<WorkspaceMode, SavedModeVideo>>,
  backgroundsByMode?: Record<WorkspaceMode, BackgroundSettings>,
): Promise<ModeVideoRecoveryResult> {
  try {
    const db = await openVideoDb();
    const keys = await new Promise<string[]>((resolve, reject) => {
      const tx = db.transaction(VIDEO_STORE_NAME, 'readonly');
      const req = tx.objectStore(VIDEO_STORE_NAME).getAllKeys();
      req.onsuccess = () => {
        db.close();
        resolve((req.result ?? []).map((k) => String(k)));
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error('Failed to list saved video keys.'));
      };
    });

    return matchRecoveredModeVideoKeys(keys, existingSaved, backgroundsByMode);
  } catch {
    return { recovered: {}, deadModes: [] };
  }
}
