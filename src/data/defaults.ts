import wallpaperAuroraPeaks from '../assets/images/wallpaper_aurora_peaks_1796787579125.jpg';
import wallpaperLunarHorizon from '../assets/images/wallpaper_lunar_horizon_1796787577449.jpg';
import wallpaperMidnightSkyline from '../assets/images/wallpaper_midnight_skyline_1796787577169.jpg';
import wallpaperRainObservatory from '../assets/images/wallpaper_rain_observatory_1796787579147.jpg';
import type {
  BackgroundSettings,
  BookmarkItem,
  DashboardSettings,
  ModeThemeMeta,
  ShortcutItem,
  WallpaperPreset,
  WorkspaceMode,
} from '../types/dashboard';
import { BASE_MODE_THEMES } from '../utils/modeTheme';
import { createDefaultInterfaceLayoutsByMode } from '../utils/layoutCustomization';
import { createDefaultWidgetsByMode } from '../utils/widgets';

export const BUILT_IN_WALLPAPERS: WallpaperPreset[] = [
  {
    id: 'midnight-skyline',
    name: 'Midnight Skyline',
    subtitle: 'Comets over city lights',
    src: wallpaperMidnightSkyline,
  },
  {
    id: 'lunar-horizon',
    name: 'Lunar Horizon',
    subtitle: 'Calm obsidian seascape',
    src: wallpaperLunarHorizon,
  },
  {
    id: 'rain-observatory',
    name: 'Rain Observatory',
    subtitle: 'After-rain rooftop mist',
    src: wallpaperRainObservatory,
  },
  {
    id: 'aurora-peaks',
    name: 'Aurora Peaks',
    subtitle: 'Glacial alpine night',
    src: wallpaperAuroraPeaks,
  },
];

export const MODE_ORDER: WorkspaceMode[] = ['working', 'gaming', 'chill'];

export const MODE_THEMES: Record<WorkspaceMode, ModeThemeMeta> = BASE_MODE_THEMES;

export const DEFAULT_SHORTCUTS_BY_MODE: Record<WorkspaceMode, ShortcutItem[]> = {
  working: [
    {
      id: 'work-chatgpt',
      name: 'ChatGPT',
      url: 'https://chatgpt.com',
      glyph: 'sparkles',
      accent: '#38bdf8',
    },
    {
      id: 'work-ai-ppt',
      name: 'AI PPT',
      url: '',
      glyph: 'presentation',
      accent: '#a78bfa',
    },
    {
      id: 'work-i-am-neo',
      name: 'I am Neo',
      url: '',
      glyph: 'graduation',
      accent: '#e2e8f0',
    },
    {
      id: 'work-gmail',
      name: 'Gmail',
      url: 'https://mail.google.com',
      glyph: 'mail',
      accent: '#f87171',
    },
    {
      id: 'work-github',
      name: 'GitHub',
      url: 'https://github.com',
      glyph: 'code',
      accent: '#cbd5e1',
    },
    {
      id: 'work-drive',
      name: 'Google Drive',
      url: 'https://drive.google.com',
      glyph: 'folder',
      accent: '#60a5fa',
    },
    {
      id: 'work-notion',
      name: 'Notion',
      url: 'https://www.notion.so',
      glyph: 'book',
      accent: '#e2e8f0',
    },
    {
      id: 'work-amazon',
      name: 'Amazon',
      url: 'https://www.amazon.in',
      glyph: 'shopping',
      accent: '#f59e0b',
    },
  ],
  gaming: [
    {
      id: 'game-steam',
      name: 'Steam',
      url: 'https://store.steampowered.com',
      glyph: 'gamepad',
      accent: '#38bdf8',
    },
    {
      id: 'game-discord',
      name: 'Discord',
      url: 'https://discord.com/app',
      glyph: 'message',
      accent: '#818cf8',
    },
    {
      id: 'game-twitch',
      name: 'Twitch',
      url: 'https://www.twitch.tv',
      glyph: 'tv',
      accent: '#a78bfa',
    },
    {
      id: 'game-youtube',
      name: 'YouTube',
      url: 'https://www.youtube.com',
      glyph: 'play',
      accent: '#ef4444',
    },
    {
      id: 'game-epic',
      name: 'Epic Games',
      url: 'https://store.epicgames.com',
      glyph: 'gamepad',
      accent: '#e2e8f0',
    },
    {
      id: 'game-ign',
      name: 'IGN',
      url: 'https://www.ign.com',
      glyph: 'crosshair',
      accent: '#f87171',
    },
  ],
  chill: [
    {
      id: 'chill-youtube',
      name: 'YouTube',
      url: 'https://www.youtube.com',
      glyph: 'play',
      accent: '#ef4444',
    },
    {
      id: 'chill-netflix',
      name: 'Netflix',
      url: 'https://www.netflix.com',
      glyph: 'film',
      accent: '#f87171',
    },
    {
      id: 'chill-prime',
      name: 'Prime Video',
      url: 'https://www.primevideo.com',
      glyph: 'tv',
      accent: '#38bdf8',
    },
    {
      id: 'chill-spotify',
      name: 'Spotify',
      url: 'https://open.spotify.com',
      glyph: 'music',
      accent: '#4ade80',
    },
    {
      id: 'chill-amazon',
      name: 'Amazon',
      url: 'https://www.amazon.in',
      glyph: 'shopping',
      accent: '#f59e0b',
    },
    {
      id: 'chill-imdb',
      name: 'IMDb',
      url: 'https://www.imdb.com',
      glyph: 'film',
      accent: '#fbbf24',
    },
    {
      id: 'chill-letterboxd',
      name: 'Letterboxd',
      url: 'https://letterboxd.com',
      glyph: 'film',
      accent: '#60a5fa',
    },
    {
      id: 'chill-crunchyroll',
      name: 'Crunchyroll',
      url: 'https://www.crunchyroll.com',
      glyph: 'tv',
      accent: '#fb923c',
    },
    {
      id: 'chill-reddit',
      name: 'Reddit',
      url: 'https://www.reddit.com',
      glyph: 'globe',
      accent: '#fb7185',
    },
  ],
};

export const DEFAULT_BOOKMARKS_BY_MODE: Record<WorkspaceMode, BookmarkItem[]> = {
  working: [
    { id: 'bm-work-docs', title: 'Google Docs', url: 'https://docs.google.com' },
    { id: 'bm-work-cal', title: 'Calendar', url: 'https://calendar.google.com' },
    { id: 'bm-work-mdn', title: 'MDN Docs', url: 'https://developer.mozilla.org' },
    { id: 'bm-work-figma', title: 'Figma', url: 'https://www.figma.com' },
    { id: 'bm-work-linkedin', title: 'LinkedIn', url: 'https://www.linkedin.com' },
  ],
  gaming: [
    { id: 'bm-game-steamdb', title: 'SteamDB', url: 'https://steamdb.info' },
    { id: 'bm-game-nexus', title: 'Nexus Mods', url: 'https://www.nexusmods.com' },
    { id: 'bm-game-hltb', title: 'HowLongToBeat', url: 'https://howlongtobeat.com' },
    { id: 'bm-game-pcgw', title: 'PCGamingWiki', url: 'https://www.pcgamingwiki.com' },
    { id: 'bm-game-protondb', title: 'ProtonDB', url: 'https://www.protondb.com' },
  ],
  chill: [
    { id: 'bm-chill-justwatch', title: 'JustWatch', url: 'https://www.justwatch.com' },
    { id: 'bm-chill-rt', title: 'Rotten Tomatoes', url: 'https://www.rottentomatoes.com' },
    { id: 'bm-chill-trakt', title: 'Trakt', url: 'https://trakt.tv' },
    { id: 'bm-chill-soundcloud', title: 'SoundCloud', url: 'https://soundcloud.com' },
    { id: 'bm-chill-goodreads', title: 'Goodreads', url: 'https://www.goodreads.com' },
  ],
};

export const DEFAULT_BACKGROUNDS_BY_MODE: Record<WorkspaceMode, BackgroundSettings> = {
  working: {
    mode: 'live',
    liveSceneId: 'evening-tree',
    presetId: 'midnight-skyline',
    brightness: 100,
    blur: 0,
    overlayOpacity: 14,
  },
  gaming: {
    mode: 'preset',
    liveSceneId: 'gaming-arena',
    presetId: 'aurora-peaks',
    brightness: 92,
    blur: 0,
    overlayOpacity: 24,
  },
  chill: {
    mode: 'preset',
    liveSceneId: 'chill-lofi',
    presetId: 'lunar-horizon',
    brightness: 92,
    blur: 0,
    overlayOpacity: 24,
  },
};

export const DEFAULT_SETTINGS: DashboardSettings = {
  activeMode: 'working',
  userName: '',
  showShortcuts: true,
  showBookmarks: false,
  showWeather: false,
  showAiDock: true,
  showClock: true,
  showGamingNews: true,
  showRecentSites: true,
  showClipboardHistory: true,
  showSeconds: true,
  clockStyle: 'flip-glass',
  focusMode: false,
  temperatureUnit: 'C',
  backgroundsByMode: DEFAULT_BACKGROUNDS_BY_MODE,
  savedModeVideos: {},
  modeThemeColors: {},
  clockColorsByMode: {},
  weatherLocation: null,
  searchEngineId: 'auto',
  customSearchEngines: [],
  customAiTools: [],
  widgetsByMode: createDefaultWidgetsByMode(),
  widgetData: {
    notepadText: '',
    notepadTint: 'glass',
    todos: [
      { id: 'todo-1', text: 'Review today’s top 3 priorities', done: false },
      { id: 'todo-2', text: 'Clear inbox & messages', done: false },
    ],
    habits: [
      { id: 'hab-1', label: 'Drink water', done: false },
      { id: 'hab-2', label: '45m deep focus', done: false },
      { id: 'hab-3', label: 'Read 15 pages', done: false },
      { id: 'hab-4', label: 'Stretch & walk', done: false },
    ],
    countdownTitle: 'New Year',
    countdownDate: '2027-01-01',
    quoteIndex: 0,
    customQuote: '',
  },
  interfaceLayoutsByMode: createDefaultInterfaceLayoutsByMode(),
  syncLayoutAcrossModes: false,
};
