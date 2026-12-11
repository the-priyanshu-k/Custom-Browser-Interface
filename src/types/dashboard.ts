export type WorkspaceMode = 'working' | 'gaming' | 'chill';

export type ShortcutGlyphId =
  | 'globe'
  | 'shopping'
  | 'wrench'
  | 'sparkles'
  | 'play'
  | 'presentation'
  | 'crosshair'
  | 'gamepad'
  | 'graduation'
  | 'box'
  | 'film'
  | 'music'
  | 'mail'
  | 'code'
  | 'folder'
  | 'book'
  | 'tv'
  | 'message';

export interface ShortcutItem {
  id: string;
  name: string;
  url: string;
  customIcon?: string;
  glyph?: ShortcutGlyphId;
  accent?: string;
  pinnedOrder?: number;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  fromChrome?: boolean;
}

export type LiveSceneId = 'evening-tree' | 'gaming-arena' | 'chill-lofi';

export interface WallpaperPreset {
  id: string;
  name: string;
  subtitle: string;
  src: string;
}

export interface SavedModeVideo {
  customVideoId?: string;
  customVideoUrl?: string;
  customVideoName?: string;
  customImageDataUrl?: string;
  customImageUrl?: string;
  customImageName?: string;
}

export interface BackgroundSettings {
  mode: 'live' | 'preset' | 'custom' | 'video';
  liveSceneId?: LiveSceneId;
  presetId: string;
  customImageDataUrl?: string;
  customImageUrl?: string;
  customVideoId?: string;
  customVideoName?: string;
  customVideoUrl?: string;
  brightness: number; // 30 to 130 (%)
  blur: number; // 0 to 24 (px)
  overlayOpacity: number; // 0 to 85 (%)
}

export interface WeatherLocation {
  name: string;
  region?: string;
  country?: string;
  latitude: number;
  longitude: number;
  source: 'manual' | 'geolocation';
}

export interface WeatherData {
  temperatureC: number;
  apparentTemperatureC: number;
  weatherCode: number;
  isDay: boolean;
  windSpeedKmh: number;
  humidity: number;
  locationName: string;
  fetchedAt: number;
}

export type TemperatureUnit = 'C' | 'F';

export interface ModeThemeMeta {
  id: WorkspaceMode;
  label: string;
  tagline: string;
  searchPlaceholder: string;
  accentHex: string;
  accentGlowRgba: string;
  accentSoftBg: string;
  accentBorder: string;
  defaultPresetId: string;
}

export interface CustomSearchEngine {
  id: string;
  name: string;
  homepageUrl: string;
  searchUrlTemplate: string;
  faviconUrl?: string | null;
  accentHex?: string;
}

export interface CustomAiTool {
  id: string;
  name: string;
  url: string;
  faviconUrl?: string | null;
  accentHex?: string;
}

export type ClockStyle =
  | 'flip-glass'
  | 'orbital-analog'
  | 'editorial-sweep'
  | 'classic-minimal'
  | 'pure-analog'
  | 'neon-pulse'
  | 'stacked-bold'
  | 'word-clock'
  | 'radial-orbit'
  | 'day-arc';

export type WidgetId = 'notepad' | 'todo' | 'pomodoro' | 'habits' | 'countdown' | 'quote';

export type NotepadTint = 'glass' | 'amber' | 'sky' | 'rose' | 'mint';

export interface WidgetPlacement {
  enabled: boolean;
  x: number;
  y: number;
  width?: number;
  minimized?: boolean;
}

export type InterfaceElementId =
  | 'clock'
  | 'search'
  | 'modeSwitcher'
  | 'bookmarks'
  | 'aiDock'
  | 'shortcuts'
  | 'settingsButton'
  | 'gamingNews';

export interface ElementTransform {
  dx: number;
  dy: number;
  scale: number;
}

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

export interface HabitItem {
  id: string;
  label: string;
  done: boolean;
}

export interface WidgetDataState {
  notepadText: string;
  notepadTint: NotepadTint;
  todos: TodoItem[];
  habits: HabitItem[];
  countdownTitle: string;
  countdownDate: string; // YYYY-MM-DD
  quoteIndex: number;
  customQuote: string;
}

export interface DashboardSettings {
  activeMode: WorkspaceMode;
  userName: string;
  showShortcuts: boolean;
  showBookmarks: boolean;
  showWeather: boolean;
  showAiDock: boolean;
  showClock: boolean;
  showGamingNews: boolean;
  showRecentSites: boolean;
  showClipboardHistory: boolean;
  showSeconds: boolean;
  clockStyle: ClockStyle;
  focusMode: boolean;
  temperatureUnit: TemperatureUnit;
  backgroundsByMode: Record<WorkspaceMode, BackgroundSettings>;
  savedModeVideos: Partial<Record<WorkspaceMode, SavedModeVideo>>;
  modeThemeColors?: Partial<Record<WorkspaceMode, string>>;
  clockColorsByMode?: Partial<Record<WorkspaceMode, string>>;
  weatherLocation: WeatherLocation | null;
  searchEngineId: string;
  customSearchEngines: CustomSearchEngine[];
  customAiTools: CustomAiTool[];
  widgetsByMode: Record<WorkspaceMode, Record<WidgetId, WidgetPlacement>>;
  widgetData: WidgetDataState;
  interfaceLayoutsByMode: Record<WorkspaceMode, Record<InterfaceElementId, ElementTransform>>;
  syncLayoutAcrossModes: boolean;
}

export interface RecentSiteItem {
  id: string;
  title: string;
  url: string;
  hostname: string;
  visitedAt: number;
}

export interface ClipboardEntry {
  id: string;
  text: string;
  copiedAt: number;
}

export interface StoredDashboardState {
  shortcutsByMode: Record<WorkspaceMode, ShortcutItem[]>;
  bookmarksByMode: Record<WorkspaceMode, BookmarkItem[]>;
  recentSitesByMode: Record<WorkspaceMode, RecentSiteItem[]>;
  clipboardHistory: ClipboardEntry[];
  settings: DashboardSettings;
  cachedWeather: WeatherData | null;
}
