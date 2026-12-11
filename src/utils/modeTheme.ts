import type { ModeThemeMeta, WorkspaceMode } from '../types/dashboard';

export const BASE_MODE_THEMES: Record<WorkspaceMode, ModeThemeMeta> = {
  working: {
    id: 'working',
    label: 'Working',
    tagline: 'Focus & productivity',
    searchPlaceholder: 'Hi Boss, Search for Notes',
    accentHex: '#222226',
    accentGlowRgba: 'rgba(34, 34, 38, 0.44)',
    accentSoftBg: 'rgba(34, 34, 38, 0.28)',
    accentBorder: 'rgba(255, 255, 255, 0.26)',
    defaultPresetId: 'midnight-skyline',
  },
  gaming: {
    id: 'gaming',
    label: 'Gaming',
    tagline: 'Play, mods & streams',
    searchPlaceholder: 'Hi Boss, Search for Steam',
    accentHex: '#ef4444',
    accentGlowRgba: 'rgba(239, 68, 68, 0.28)',
    accentSoftBg: 'rgba(239, 68, 68, 0.16)',
    accentBorder: 'rgba(248, 113, 113, 0.45)',
    defaultPresetId: 'aurora-peaks',
  },
  chill: {
    id: 'chill',
    label: 'Chill',
    tagline: 'Movies, shows & music',
    searchPlaceholder: 'Hi Boss, Search for Movies',
    accentHex: '#60a5fa',
    accentGlowRgba: 'rgba(96, 165, 250, 0.24)',
    accentSoftBg: 'rgba(96, 165, 250, 0.14)',
    accentBorder: 'rgba(147, 197, 253, 0.38)',
    defaultPresetId: 'lunar-horizon',
  },
};

export interface ThemeColorPreset {
  id: string;
  name: string;
  hex: string;
}

export const MODE_THEME_PRESET_COLORS: ThemeColorPreset[] = [
  { id: 'black', name: 'Black', hex: '#222226' },
  { id: 'white', name: 'White', hex: '#ffffff' },
  { id: 'yellow', name: 'Yellow', hex: '#facc15' },
  { id: 'amber', name: 'Amber', hex: '#f59e0b' },
  { id: 'orange', name: 'Orange', hex: '#fb923c' },
  { id: 'red', name: 'Red', hex: '#ef4444' },
  { id: 'rose', name: 'Rose', hex: '#fb7185' },
  { id: 'sky', name: 'Sky Blue', hex: '#38bdf8' },
  { id: 'blue', name: 'Blue', hex: '#60a5fa' },
  { id: 'cyan', name: 'Cyan', hex: '#22d3ee' },
  { id: 'emerald', name: 'Green', hex: '#34d399' },
  { id: 'violet', name: 'Purple', hex: '#a78bfa' },
];

const HEX_COLOR_REGEX = /^#[0-9a-f]{6}$/i;

export function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_REGEX.test(value.trim());
}

export function normalizeHexColor(value: string): string | null {
  const trimmed = value.trim();
  if (HEX_COLOR_REGEX.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  const shortMatch = /^#([0-9a-f]{3})$/i.exec(trimmed);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return null;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = normalizeHexColor(hex) ?? '#000000';
  const num = parseInt(normalized.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function isDarkAccentColor(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.26;
}

/**
 * Picks high-contrast foreground text ('#000000' or '#ffffff') for solid buttons
 * using a given background hex color.
 */
export function getContrastTextHex(hex: string): '#000000' | '#ffffff' {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.58 ? '#000000' : '#ffffff';
}

export function getPresetColorName(hex: string): string {
  const normalized = normalizeHexColor(hex);
  if (!normalized) return hex.toUpperCase();
  const match = MODE_THEME_PRESET_COLORS.find((preset) => preset.hex === normalized);
  return match ? match.name : normalized.toUpperCase();
}

export function resolveModeTheme(
  mode: WorkspaceMode,
  customColors?: Partial<Record<WorkspaceMode, string>>,
): ModeThemeMeta {
  const base = BASE_MODE_THEMES[mode];
  const customHex = customColors?.[mode];
  const accentHex = isValidHexColor(customHex)
    ? customHex.trim().toLowerCase()
    : base.accentHex.toLowerCase();

  if (accentHex === base.accentHex.toLowerCase()) {
    return base;
  }

  const { r, g, b } = hexToRgb(accentHex);
  const isVeryDark = r + g + b < 90;

  return {
    ...base,
    accentHex,
    accentGlowRgba: isVeryDark
      ? `rgba(${r}, ${g}, ${b}, 0.44)`
      : `rgba(${r}, ${g}, ${b}, 0.28)`,
    accentSoftBg: isVeryDark
      ? `rgba(${r}, ${g}, ${b}, 0.24)`
      : `rgba(${r}, ${g}, ${b}, 0.16)`,
    accentBorder: isVeryDark
      ? `rgba(${r}, ${g}, ${b}, 0.58)`
      : `rgba(${r}, ${g}, ${b}, 0.48)`,
  };
}

export function resolveAllModeThemes(
  customColors?: Partial<Record<WorkspaceMode, string>>,
): Record<WorkspaceMode, ModeThemeMeta> {
  return {
    working: resolveModeTheme('working', customColors),
    gaming: resolveModeTheme('gaming', customColors),
    chill: resolveModeTheme('chill', customColors),
  };
}

export function resolveClockTheme(
  mode: WorkspaceMode,
  modeThemeColors?: Partial<Record<WorkspaceMode, string>>,
  clockColorsByMode?: Partial<Record<WorkspaceMode, string>>,
): ModeThemeMeta {
  const customClockHex = clockColorsByMode?.[mode];
  if (isValidHexColor(customClockHex)) {
    return resolveModeTheme(mode, { [mode]: customClockHex });
  }
  return resolveModeTheme(mode, modeThemeColors);
}
