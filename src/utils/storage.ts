import {
  DEFAULT_BACKGROUNDS_BY_MODE,
  DEFAULT_BOOKMARKS_BY_MODE,
  DEFAULT_SETTINGS,
  DEFAULT_SHORTCUTS_BY_MODE,
  MODE_ORDER,
} from '../data/defaults';
import type {
  BackgroundSettings,
  BookmarkItem,
  ClipboardEntry,
  DashboardSettings,
  ElementTransform,
  InterfaceElementId,
  RecentSiteItem,
  ShortcutItem,
  StoredDashboardState,
  WeatherData,
  WidgetId,
  WidgetPlacement,
  WorkspaceMode,
} from '../types/dashboard';
import { isValidClockStyle } from './clock';
import {
  INTERFACE_ELEMENT_IDS,
  clampElementScale,
  clampWidgetWidth,
  createDefaultInterfaceLayoutsByMode,
} from './layoutCustomization';
import {
  buildBackgroundPatchFromSavedModeMedia,
  hasSavedModeMedia,
  resolveSavedModeVideos,
} from './videoStorage';
import { isValidHexColor } from './modeTheme';
import { pruneRemovedDefaultShortcuts, sortShortcutsWithPins } from './shortcuts';
import {
  createEmptyRecentSitesByMode,
  sanitizeClipboardHistory,
  sanitizeRecentSitesList,
} from './quickHistory';
import {
  DEFAULT_WIDGET_DATA,
  DEFAULT_WIDGET_PLACEMENTS,
  WIDGET_IDS,
  createDefaultWidgetsByMode,
} from './widgets';

import { getBundledSavedModeVideos } from '../data/bundledVideos';

const STORAGE_KEY = 'nocturne_newtab_state_v5';
const LEGACY_STORAGE_KEY_V4 = 'nocturne_newtab_state_v4';
const LEGACY_STORAGE_KEY_V3 = 'nocturne_newtab_state_v3';
const LEGACY_STORAGE_KEY_V2 = 'nocturne_newtab_state_v2';

interface ChromeStorageArea {
  get: (
    keys: string | string[] | Record<string, unknown>,
    callback: (items: Record<string, unknown>) => void,
  ) => void;
  set: (items: Record<string, unknown>, callback?: () => void) => void;
}

interface ChromeRuntimeGlobal {
  storage?: {
    local?: ChromeStorageArea;
    onChanged?: {
      addListener: (
        callback: (
          changes: Record<string, { oldValue?: unknown; newValue?: unknown }>,
          areaName: string,
        ) => void,
      ) => void;
      removeListener: (
        callback: (
          changes: Record<string, { oldValue?: unknown; newValue?: unknown }>,
          areaName: string,
        ) => void,
      ) => void;
    };
  };
  runtime?: {
    lastError?: { message?: string };
  };
}

function getChromeGlobal(): ChromeRuntimeGlobal | null {
  if (typeof globalThis === 'undefined') return null;
  const maybeChrome = (globalThis as { chrome?: ChromeRuntimeGlobal }).chrome;
  if (maybeChrome?.storage?.local) {
    return maybeChrome;
  }
  return null;
}

export function isChromeExtensionStorageAvailable(): boolean {
  return getChromeGlobal() !== null;
}

function isValidMode(value: unknown): value is WorkspaceMode {
  return value === 'working' || value === 'gaming' || value === 'chill';
}

function sanitizeWidgetPlacements(
  source: Partial<Record<WidgetId, Partial<WidgetPlacement>>> | undefined,
): Record<WidgetId, WidgetPlacement> {
  return WIDGET_IDS.reduce(
    (acc, id) => {
      const incoming = source?.[id];
      const fallback = DEFAULT_WIDGET_PLACEMENTS[id];
      acc[id] = {
        enabled: typeof incoming?.enabled === 'boolean' ? incoming.enabled : fallback.enabled,
        x: typeof incoming?.x === 'number' && Number.isFinite(incoming.x) ? incoming.x : fallback.x,
        y: typeof incoming?.y === 'number' && Number.isFinite(incoming.y) ? incoming.y : fallback.y,
        width:
          typeof incoming?.width === 'number' && Number.isFinite(incoming.width)
            ? clampWidgetWidth(incoming.width)
            : undefined,
        minimized:
          typeof incoming?.minimized === 'boolean' ? incoming.minimized : fallback.minimized,
      };
      return acc;
    },
    {} as Record<WidgetId, WidgetPlacement>,
  );
}

function sanitizeInterfaceLayout(
  source: Partial<Record<InterfaceElementId, Partial<ElementTransform>>> | undefined,
): Record<InterfaceElementId, ElementTransform> {
  return INTERFACE_ELEMENT_IDS.reduce(
    (acc, id) => {
      const incoming = source?.[id];
      acc[id] = {
        dx:
          typeof incoming?.dx === 'number' && Number.isFinite(incoming.dx)
            ? Math.round(incoming.dx)
            : 0,
        dy:
          typeof incoming?.dy === 'number' && Number.isFinite(incoming.dy)
            ? Math.round(incoming.dy)
            : 0,
        scale:
          typeof incoming?.scale === 'number' && Number.isFinite(incoming.scale)
            ? clampElementScale(id, incoming.scale)
            : 1,
      };
      return acc;
    },
    {} as Record<InterfaceElementId, ElementTransform>,
  );
}

type LegacyDashboardSettingsInput = Partial<DashboardSettings> & {
  widgets?: Partial<Record<WidgetId, Partial<WidgetPlacement>>>;
  interfaceLayout?: Partial<Record<InterfaceElementId, Partial<ElementTransform>>>;
};

export function mergeDashboardState(
  raw: Partial<StoredDashboardState> | null | undefined,
): StoredDashboardState {
  if (!raw || typeof raw !== 'object') {
    return {
      shortcutsByMode: {
        working: [...DEFAULT_SHORTCUTS_BY_MODE.working],
        gaming: [...DEFAULT_SHORTCUTS_BY_MODE.gaming],
        chill: [...DEFAULT_SHORTCUTS_BY_MODE.chill],
      },
      bookmarksByMode: {
        working: [...DEFAULT_BOOKMARKS_BY_MODE.working],
        gaming: [...DEFAULT_BOOKMARKS_BY_MODE.gaming],
        chill: [...DEFAULT_BOOKMARKS_BY_MODE.chill],
      },
      recentSitesByMode: createEmptyRecentSitesByMode(),
      clipboardHistory: [],
      settings: {
        ...DEFAULT_SETTINGS,
        widgetsByMode: createDefaultWidgetsByMode(),
        interfaceLayoutsByMode: createDefaultInterfaceLayoutsByMode(),
        backgroundsByMode: {
          working: { ...DEFAULT_BACKGROUNDS_BY_MODE.working },
          gaming: { ...DEFAULT_BACKGROUNDS_BY_MODE.gaming },
          chill: { ...DEFAULT_BACKGROUNDS_BY_MODE.chill },
        },
      },
      cachedWeather: null,
    };
  }

  const rawSettings = (raw.settings ?? {}) as LegacyDashboardSettingsInput;
  const backgroundsByMode = {} as Record<WorkspaceMode, BackgroundSettings>;
  const shortcutsByMode = {} as Record<WorkspaceMode, ShortcutItem[]>;
  const bookmarksByMode = {} as Record<WorkspaceMode, BookmarkItem[]>;
  const recentSitesByMode = {} as Record<WorkspaceMode, RecentSiteItem[]>;
  const clipboardHistory: ClipboardEntry[] = sanitizeClipboardHistory(raw.clipboardHistory);

  for (const mode of MODE_ORDER) {
    const incomingBg = rawSettings.backgroundsByMode?.[mode] as
      | (Partial<BackgroundSettings> & { mode?: string; presetId?: string; liveSceneId?: string })
      | undefined;
    const isLegacyOrInvalidMode =
      !incomingBg || (incomingBg.mode !== 'video' && incomingBg.mode !== 'custom');

    let mergedBg: BackgroundSettings;
    if (isLegacyOrInvalidMode) {
      mergedBg = { ...DEFAULT_BACKGROUNDS_BY_MODE[mode] };
    } else {
      mergedBg = {
        ...DEFAULT_BACKGROUNDS_BY_MODE[mode],
        ...incomingBg,
        mode: incomingBg.mode === 'custom' ? 'custom' : 'video',
      };
      if (
        mergedBg.mode === 'custom' &&
        (!mergedBg.customImageDataUrl && !mergedBg.customImageUrl)
      ) {
        mergedBg = { ...DEFAULT_BACKGROUNDS_BY_MODE[mode] };
      }
      if (
        mergedBg.mode === 'video' &&
        (!mergedBg.customVideoId && !mergedBg.customVideoUrl)
      ) {
        mergedBg = { ...DEFAULT_BACKGROUNDS_BY_MODE[mode] };
      }
    }

    backgroundsByMode[mode] = mergedBg;
    shortcutsByMode[mode] = Array.isArray(raw.shortcutsByMode?.[mode])
      ? sortShortcutsWithPins(pruneRemovedDefaultShortcuts(raw.shortcutsByMode![mode]))
      : [...DEFAULT_SHORTCUTS_BY_MODE[mode]];
    bookmarksByMode[mode] = Array.isArray(raw.bookmarksByMode?.[mode])
      ? raw.bookmarksByMode![mode]
      : [...DEFAULT_BOOKMARKS_BY_MODE[mode]];
    recentSitesByMode[mode] = sanitizeRecentSitesList(raw.recentSitesByMode?.[mode]);
  }

  const savedModeVideos = resolveSavedModeVideos(
    backgroundsByMode,
    rawSettings.savedModeVideos,
  );

  for (const mode of MODE_ORDER) {
    const saved = savedModeVideos[mode];
    const bg = backgroundsByMode[mode];
    if (
      saved &&
      hasSavedModeMedia(saved) &&
      bg.mode === 'video' &&
      !bg.customVideoId &&
      !bg.customVideoUrl
    ) {
      backgroundsByMode[mode] = {
        ...bg,
        ...buildBackgroundPatchFromSavedModeMedia(saved),
      };
    }
  }

  const modeThemeColors: Partial<Record<WorkspaceMode, string>> = {};
  if (rawSettings.modeThemeColors && typeof rawSettings.modeThemeColors === 'object') {
    for (const mode of MODE_ORDER) {
      const hex = rawSettings.modeThemeColors[mode];
      if (isValidHexColor(hex)) {
        modeThemeColors[mode] = hex.trim().toLowerCase();
      }
    }
  }

  const clockColorsByMode: Partial<Record<WorkspaceMode, string>> = {};
  if (rawSettings.clockColorsByMode && typeof rawSettings.clockColorsByMode === 'object') {
    for (const mode of MODE_ORDER) {
      const hex = rawSettings.clockColorsByMode[mode];
      if (isValidHexColor(hex)) {
        clockColorsByMode[mode] = hex.trim().toLowerCase();
      }
    }
  }

  const mergedSettings: DashboardSettings = {
    ...DEFAULT_SETTINGS,
    ...rawSettings,
    activeMode: isValidMode(rawSettings.activeMode)
      ? rawSettings.activeMode
      : DEFAULT_SETTINGS.activeMode,
    backgroundsByMode,
    savedModeVideos,
    modeThemeColors,
    clockColorsByMode,
    weatherLocation:
      rawSettings.weatherLocation !== undefined
        ? rawSettings.weatherLocation
        : DEFAULT_SETTINGS.weatherLocation,
    searchEngineId:
      typeof rawSettings.searchEngineId === 'string' && rawSettings.searchEngineId.trim()
        ? rawSettings.searchEngineId
        : DEFAULT_SETTINGS.searchEngineId,
    customSearchEngines: Array.isArray(rawSettings.customSearchEngines)
      ? rawSettings.customSearchEngines
      : [],
    showAiDock:
      typeof rawSettings.showAiDock === 'boolean'
        ? rawSettings.showAiDock
        : DEFAULT_SETTINGS.showAiDock,
    showClock:
      typeof rawSettings.showClock === 'boolean'
        ? rawSettings.showClock
        : DEFAULT_SETTINGS.showClock,
    showGamingNews:
      typeof rawSettings.showGamingNews === 'boolean'
        ? rawSettings.showGamingNews
        : DEFAULT_SETTINGS.showGamingNews,
    showRecentSites:
      typeof rawSettings.showRecentSites === 'boolean'
        ? rawSettings.showRecentSites
        : DEFAULT_SETTINGS.showRecentSites,
    showClipboardHistory:
      typeof rawSettings.showClipboardHistory === 'boolean'
        ? rawSettings.showClipboardHistory
        : DEFAULT_SETTINGS.showClipboardHistory,
    clockStyle: isValidClockStyle(rawSettings.clockStyle)
      ? rawSettings.clockStyle
      : DEFAULT_SETTINGS.clockStyle,
    customAiTools: Array.isArray(rawSettings.customAiTools)
      ? rawSettings.customAiTools
      : [],
    widgetsByMode: MODE_ORDER.reduce(
      (acc, mode) => {
        const hasPerMode = Boolean(
          rawSettings.widgetsByMode && typeof rawSettings.widgetsByMode === 'object',
        );
        const source = hasPerMode ? rawSettings.widgetsByMode?.[mode] : rawSettings.widgets;
        acc[mode] = sanitizeWidgetPlacements(source);
        return acc;
      },
      {} as Record<WorkspaceMode, Record<WidgetId, WidgetPlacement>>,
    ),
    widgetData: {
      notepadText:
        typeof rawSettings.widgetData?.notepadText === 'string'
          ? rawSettings.widgetData.notepadText
          : DEFAULT_WIDGET_DATA.notepadText,
      notepadTint:
        rawSettings.widgetData?.notepadTint === 'glass' ||
        rawSettings.widgetData?.notepadTint === 'amber' ||
        rawSettings.widgetData?.notepadTint === 'sky' ||
        rawSettings.widgetData?.notepadTint === 'rose' ||
        rawSettings.widgetData?.notepadTint === 'mint'
          ? rawSettings.widgetData.notepadTint
          : DEFAULT_WIDGET_DATA.notepadTint,
      todos: Array.isArray(rawSettings.widgetData?.todos)
        ? rawSettings.widgetData.todos
        : [...DEFAULT_WIDGET_DATA.todos],
      habits: Array.isArray(rawSettings.widgetData?.habits)
        ? rawSettings.widgetData.habits
        : [...DEFAULT_WIDGET_DATA.habits],
      countdownTitle:
        typeof rawSettings.widgetData?.countdownTitle === 'string'
          ? rawSettings.widgetData.countdownTitle
          : DEFAULT_WIDGET_DATA.countdownTitle,
      countdownDate:
        typeof rawSettings.widgetData?.countdownDate === 'string'
          ? rawSettings.widgetData.countdownDate
          : DEFAULT_WIDGET_DATA.countdownDate,
      quoteIndex:
        typeof rawSettings.widgetData?.quoteIndex === 'number' &&
        Number.isFinite(rawSettings.widgetData.quoteIndex)
          ? rawSettings.widgetData.quoteIndex
          : DEFAULT_WIDGET_DATA.quoteIndex,
      customQuote:
        typeof rawSettings.widgetData?.customQuote === 'string'
          ? rawSettings.widgetData.customQuote
          : DEFAULT_WIDGET_DATA.customQuote,
    },
    interfaceLayoutsByMode: MODE_ORDER.reduce(
      (acc, mode) => {
        const hasPerMode = Boolean(
          rawSettings.interfaceLayoutsByMode &&
            typeof rawSettings.interfaceLayoutsByMode === 'object',
        );
        const source = hasPerMode
          ? rawSettings.interfaceLayoutsByMode?.[mode]
          : rawSettings.interfaceLayout;
        acc[mode] = sanitizeInterfaceLayout(source);
        return acc;
      },
      {} as Record<WorkspaceMode, Record<InterfaceElementId, ElementTransform>>,
    ),
    syncLayoutAcrossModes:
      typeof rawSettings.syncLayoutAcrossModes === 'boolean'
        ? rawSettings.syncLayoutAcrossModes
        : DEFAULT_SETTINGS.syncLayoutAcrossModes,
  };

  return {
    shortcutsByMode,
    bookmarksByMode,
    recentSitesByMode,
    clipboardHistory,
    settings: mergedSettings,
    cachedWeather: raw.cachedWeather ?? null,
  };
}

function migrateLegacyToV5(
  rawLegacy: Partial<StoredDashboardState>,
): Partial<StoredDashboardState> {
  return {
    ...rawLegacy,
    settings: {
      ...(rawLegacy.settings ?? DEFAULT_SETTINGS),
      clockStyle: 'classic-minimal',
      savedModeVideos: getBundledSavedModeVideos(),
      backgroundsByMode: {
        working: { ...DEFAULT_BACKGROUNDS_BY_MODE.working },
        gaming: { ...DEFAULT_BACKGROUNDS_BY_MODE.gaming },
        chill: { ...DEFAULT_BACKGROUNDS_BY_MODE.chill },
      },
    },
  };
}

export async function loadDashboardState(): Promise<StoredDashboardState> {
  const chromeGlobal = getChromeGlobal();
  if (chromeGlobal?.storage?.local) {
    return new Promise((resolve) => {
      try {
        chromeGlobal.storage!.local!.get(
          [STORAGE_KEY, LEGACY_STORAGE_KEY_V4, LEGACY_STORAGE_KEY_V3, LEGACY_STORAGE_KEY_V2],
          (result) => {
            if (chromeGlobal.runtime?.lastError) {
              resolve(mergeDashboardState(null));
              return;
            }
            const rawV5 = result?.[STORAGE_KEY] as Partial<StoredDashboardState> | undefined;
            if (rawV5) {
              resolve(mergeDashboardState(rawV5));
              return;
            }
            const rawLegacy = (result?.[LEGACY_STORAGE_KEY_V4] ??
              result?.[LEGACY_STORAGE_KEY_V3] ??
              result?.[LEGACY_STORAGE_KEY_V2]) as Partial<StoredDashboardState> | undefined;
            if (rawLegacy) {
              resolve(mergeDashboardState(migrateLegacyToV5(rawLegacy)));
              return;
            }
            resolve(mergeDashboardState(null));
          },
        );
      } catch {
        resolve(mergeDashboardState(null));
      }
    });
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const serialized = window.localStorage.getItem(STORAGE_KEY);
      if (serialized) {
        const parsed = JSON.parse(serialized) as Partial<StoredDashboardState>;
        return mergeDashboardState(parsed);
      }
      const legacySerialized =
        window.localStorage.getItem(LEGACY_STORAGE_KEY_V4) ??
        window.localStorage.getItem(LEGACY_STORAGE_KEY_V3) ??
        window.localStorage.getItem(LEGACY_STORAGE_KEY_V2);
      if (legacySerialized) {
        const parsedLegacy = JSON.parse(legacySerialized) as Partial<StoredDashboardState>;
        return mergeDashboardState(migrateLegacyToV5(parsedLegacy));
      }
    } catch {
      return mergeDashboardState(null);
    }
  }

  return mergeDashboardState(null);
}

export async function saveDashboardState(state: StoredDashboardState): Promise<{
  ok: boolean;
  error?: string;
}> {
  const chromeGlobal = getChromeGlobal();
  if (chromeGlobal?.storage?.local) {
    return new Promise((resolve) => {
      try {
        chromeGlobal.storage!.local!.set({ [STORAGE_KEY]: state }, () => {
          const err = chromeGlobal.runtime?.lastError?.message;
          resolve(err ? { ok: false, error: err } : { ok: true });
        });
      } catch (err) {
        resolve({
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to save extension settings.',
        });
      }
    });
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Storage limit reached. Try uploading a smaller image.',
      };
    }
  }

  return { ok: true };
}

export function subscribeToExternalStateChanges(
  onUpdate: (nextState: StoredDashboardState) => void,
): () => void {
  const chromeGlobal = getChromeGlobal();
  if (chromeGlobal?.storage?.onChanged) {
    const listener = (
      changes: Record<string, { oldValue?: unknown; newValue?: unknown }>,
      areaName: string,
    ) => {
      if (areaName === 'local' && changes[STORAGE_KEY]?.newValue) {
        onUpdate(
          mergeDashboardState(changes[STORAGE_KEY].newValue as Partial<StoredDashboardState>),
        );
      }
    };
    chromeGlobal.storage.onChanged.addListener(listener);
    return () => chromeGlobal.storage?.onChanged?.removeListener(listener);
  }

  if (typeof window !== 'undefined') {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue) as Partial<StoredDashboardState>;
          onUpdate(mergeDashboardState(parsed));
        } catch {
          // Ignore malformed updates
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }

  return () => {};
}

export async function compressImageFileToDataUrl(
  file: File,
  maxDimension: number,
  quality = 0.84,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WebP, or SVG).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read the selected image file.'));
    reader.onload = () => {
      const sourceUrl = String(reader.result ?? '');
      if (file.type === 'image/svg+xml') {
        resolve(sourceUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode the selected image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(sourceUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outputMime =
          file.type === 'image/png' && maxDimension <= 256 ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputMime, quality));
      };
      img.src = sourceUrl;
    };
    reader.readAsDataURL(file);
  });
}

export type WeatherCacheSnapshot = WeatherData | null;
