import {
  CalendarClock,
  Check,
  CheckSquare,
  ChevronRight,
  ClipboardList,
  Clock3,
  Flame,
  History,
  Lock,
  Move,
  Newspaper,
  Palette,
  Quote,
  RotateCcw,
  SlidersHorizontal,
  StickyNote,
  Timer,
  Unlock,
} from 'lucide-react';
import { MODE_ORDER, MODE_THEMES } from '../data/defaults';
import type { ClockStyle, DashboardSettings, WidgetId } from '../types/dashboard';
import { CLOCK_STYLE_CATALOG } from '../utils/clock';
import { hasCustomInterfaceLayout } from '../utils/layoutCustomization';
import {
  MODE_THEME_PRESET_COLORS,
  getContrastTextHex,
  getPresetColorName,
  isValidHexColor,
  normalizeHexColor,
  resolveClockTheme,
  resolveModeTheme,
} from '../utils/modeTheme';
import {
  WIDGET_CATALOG,
  resetModeWidgetPositions,
  updateModeWidgetPlacement,
} from '../utils/widgets';
import { ModeLogoIcon } from './ModeLogoIcon';

const WIDGET_ICONS: Record<WidgetId, typeof StickyNote> = {
  notepad: StickyNote,
  todo: CheckSquare,
  pomodoro: Timer,
  habits: Flame,
  countdown: CalendarClock,
  quote: Quote,
};

function ClockStylePreview({ styleId }: { styleId: ClockStyle }) {
  switch (styleId) {
    case 'flip-glass':
      return (
        <div className="flex items-center justify-center gap-1">
          <span className="relative rounded-md border border-neutral-700 bg-[#1a1a1a] px-1.5 py-1 text-xs font-bold text-white">
            11
            <span className="absolute inset-x-0 top-1/2 h-px bg-black/70" />
          </span>
          <span className="text-[10px] font-bold text-neutral-300">:</span>
          <span className="relative rounded-md border border-neutral-700 bg-[#1a1a1a] px-1.5 py-1 text-xs font-bold text-white">
            28
            <span className="absolute inset-x-0 top-1/2 h-px bg-black/70" />
          </span>
          <span className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-neutral-500 text-[7px] font-bold text-white">
            44
          </span>
        </div>
      );
    case 'orbital-analog':
      return (
        <div className="flex items-center justify-center gap-2">
          <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
            <circle cx="16" cy="16" r="13" fill="#171717" stroke="#525252" strokeWidth="1.2" />
            <line x1="16" y1="16" x2="16" y2="9" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="16" y1="16" x2="22" y2="16" stroke="#a3a3a3" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <span className="text-xs font-bold text-white">11:28</span>
        </div>
      );
    case 'editorial-sweep':
      return (
        <div className="flex flex-col items-center">
          <span className="text-sm font-bold leading-none text-white">11:28</span>
          <div className="mt-1.5 h-[2px] w-14 overflow-hidden rounded-full bg-neutral-700">
            <div className="h-full w-9 rounded-full bg-white" />
          </div>
        </div>
      );
    case 'classic-minimal':
      return (
        <div className="flex items-baseline justify-center gap-1">
          <span className="text-sm font-light tracking-tight text-white">11:28</span>
          <span className="text-[9px] font-bold text-neutral-400">AM</span>
        </div>
      );
    case 'pure-analog':
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
          <circle cx="18" cy="18" r="15" fill="#171717" stroke="#525252" strokeWidth="1.2" />
          <line x1="18" y1="6" x2="18" y2="8.5" stroke="#ffffff" strokeWidth="1.2" />
          <line x1="18" y1="27.5" x2="18" y2="30" stroke="#ffffff" strokeWidth="1.2" />
          <line x1="6" y1="18" x2="8.5" y2="18" stroke="#ffffff" strokeWidth="1.2" />
          <line x1="27.5" y1="18" x2="30" y2="18" stroke="#ffffff" strokeWidth="1.2" />
          <line x1="18" y1="18" x2="18" y2="10.5" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="18" y1="18" x2="24" y2="15" stroke="#a3a3a3" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="18" cy="18" r="1.5" fill="#ffffff" />
        </svg>
      );
    case 'neon-pulse':
      return (
        <div className="rounded-lg border border-neutral-700 bg-black px-2.5 py-1 text-xs font-bold tracking-wider text-white">
          11<span className="text-neutral-400">:</span>28
        </div>
      );
    case 'stacked-bold':
      return (
        <div className="flex items-center gap-1.5">
          <div className="flex flex-col text-xs font-bold leading-[0.88]">
            <span className="text-white">11</span>
            <span className="text-neutral-400">28</span>
          </div>
          <span className="h-5 w-px bg-neutral-700" />
          <span className="text-[8px] font-bold text-neutral-400">AM</span>
        </div>
      );
    case 'word-clock':
      return (
        <div className="text-center text-[11px] font-bold leading-tight">
          <span className="text-white">Eleven </span>
          <span className="text-neutral-400">twenty-eight</span>
        </div>
      );
    case 'radial-orbit':
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
          <circle cx="18" cy="18" r="15" fill="none" stroke="#333333" strokeWidth="1.5" />
          <circle cx="18" cy="18" r="15" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="62 35" transform="rotate(-90 18 18)" />
          <circle cx="18" cy="18" r="11.5" fill="none" stroke="#a3a3a3" strokeWidth="1.5" strokeDasharray="44 30" transform="rotate(-90 18 18)" />
          <text x="18" y="20.5" textAnchor="middle" fill="#ffffff" fontSize="6.5" fontWeight="700">
            11:28
          </text>
        </svg>
      );
    case 'day-arc':
      return (
        <div className="flex w-16 flex-col items-center">
          <span className="text-xs font-bold leading-none text-white">11:28</span>
          <div className="relative mt-1.5 h-1 w-full rounded-full bg-neutral-700">
            <div className="h-full w-1/2 rounded-full bg-white" />
            <span className="absolute top-1/2 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-black bg-white" />
          </div>
        </div>
      );
  }
}

function ColorSwatchPicker({
  selectedHex,
  testIdPrefix,
  ariaTargetLabel,
  onSelectHex,
}: {
  selectedHex: string;
  testIdPrefix: string;
  ariaTargetLabel: string;
  onSelectHex: (hex: string) => void;
}) {
  const normalizedSelected = normalizeHexColor(selectedHex) ?? '#000000';

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-6 gap-2">
        {MODE_THEME_PRESET_COLORS.map((preset) => {
          const isSelected = normalizedSelected === preset.hex;
          const checkColor = getContrastTextHex(preset.hex);
          return (
            <button
              key={preset.id}
              type="button"
              data-testid={`${testIdPrefix}-swatch-${preset.id}`}
              aria-label={`Set ${ariaTargetLabel} to ${preset.name}`}
              aria-pressed={isSelected}
              title={preset.name}
              onClick={() => onSelectHex(preset.hex)}
              className={`relative flex h-9 w-full items-center justify-center rounded-xl border transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                isSelected
                  ? 'border-white ring-2 ring-white/40'
                  : 'border-neutral-600/80 hover:border-neutral-300'
              }`}
              style={{ backgroundColor: preset.hex }}
            >
              {isSelected && (
                <Check
                  className="h-4 w-4 stroke-[3]"
                  style={{ color: checkColor }}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-[#141414] px-3 py-2 transition-colors hover:border-neutral-600 hover:bg-[#1a1a1a]">
        <div className="flex items-center gap-2.5">
          <span
            className="h-5 w-5 shrink-0 rounded-full border border-neutral-500"
            style={{ backgroundColor: normalizedSelected }}
            aria-hidden="true"
          />
          <span className="text-xs font-bold text-white">Custom color</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] uppercase text-neutral-300">
            {normalizedSelected}
          </span>
          <input
            type="color"
            data-testid={`${testIdPrefix}-custom-input`}
            aria-label={`Custom ${ariaTargetLabel}`}
            value={normalizedSelected}
            onChange={(e) => {
              const next = normalizeHexColor(e.target.value);
              if (next) onSelectHex(next);
            }}
            className="h-6 w-8 cursor-pointer rounded border border-neutral-700 bg-transparent p-0"
          />
        </div>
      </label>
    </div>
  );
}

export function ModeThemeColorView({
  settings,
  onUpdateSettings,
}: {
  settings: DashboardSettings;
  onUpdateSettings: (updater: (prev: DashboardSettings) => DashboardSettings) => void;
}) {
  const activeMode = settings.activeMode;
  const baseTheme = MODE_THEMES[activeMode];
  const resolvedTheme = resolveModeTheme(activeMode, settings.modeThemeColors);
  const hasCustomModeColor =
    isValidHexColor(settings.modeThemeColors?.[activeMode]) &&
    resolvedTheme.accentHex.toLowerCase() !== baseTheme.accentHex.toLowerCase();
  const hasClockOverride = isValidHexColor(settings.clockColorsByMode?.[activeMode]);

  const handleSelectModeColor = (hex: string) => {
    onUpdateSettings((prev) => ({
      ...prev,
      modeThemeColors: {
        ...(prev.modeThemeColors ?? {}),
        [activeMode]: hex,
      },
    }));
  };

  const handleResetModeColor = () => {
    onUpdateSettings((prev) => {
      const next = { ...(prev.modeThemeColors ?? {}) };
      delete next[activeMode];
      return {
        ...prev,
        modeThemeColors: next,
      };
    });
  };

  return (
    <div className="mt-5 space-y-6 pb-6" data-testid="mode-theme-color-view">
      {/* Mode selector */}
      <section aria-labelledby="theme-color-mode-heading">
        <h3 id="theme-color-mode-heading" className="text-xs font-bold text-white">
          Select mode
        </h3>
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {MODE_ORDER.map((modeId) => {
            const meta = MODE_THEMES[modeId];
            const modeResolved = resolveModeTheme(modeId, settings.modeThemeColors);
            const selected = activeMode === modeId;
            return (
              <button
                key={modeId}
                type="button"
                onClick={() =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    activeMode: modeId,
                  }))
                }
                className={`flex flex-col items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                  selected
                    ? 'border-white bg-white text-black'
                    : 'border-neutral-800 bg-[#141414] text-neutral-300 hover:border-neutral-600 hover:bg-[#1c1c1c] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <ModeLogoIcon mode={modeId} className="h-4 w-4" />
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-neutral-500/80"
                    style={{ backgroundColor: modeResolved.accentHex }}
                    aria-hidden="true"
                  />
                </div>
                <span>{meta.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Theme color swatches */}
      <section aria-labelledby="theme-color-palette-heading" className="border-t border-neutral-800 pt-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 id="theme-color-palette-heading" className="text-xs font-bold text-white">
              {baseTheme.label} mode color
            </h3>
            <p className="mt-0.5 text-[11px] text-neutral-400">
              Changes logo, AM/PM, date, clock design & accents
            </p>
          </div>
          {hasCustomModeColor && (
            <button
              type="button"
              data-testid="reset-mode-color-button"
              onClick={handleResetModeColor}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-neutral-700 bg-[#181818] px-2 py-1 text-[11px] text-neutral-200 transition-colors hover:border-neutral-500 hover:bg-[#222222] hover:text-white"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Default</span>
            </button>
          )}
        </div>

        <div className="mt-3.5">
          <ColorSwatchPicker
            selectedHex={resolvedTheme.accentHex}
            testIdPrefix="mode-color"
            ariaTargetLabel={`${baseTheme.label} mode theme color`}
            onSelectHex={handleSelectModeColor}
          />
        </div>

        {hasClockOverride && (
          <div className="mt-3.5 flex items-center justify-between gap-2 rounded-xl border border-neutral-800 bg-[#141414] px-3 py-2">
            <p className="text-[11px] text-neutral-300">
              Custom clock color is active for {baseTheme.label} mode.
            </p>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings((prev) => {
                  const next = { ...(prev.clockColorsByMode ?? {}) };
                  delete next[activeMode];
                  return { ...prev, clockColorsByMode: next };
                })
              }
              className="shrink-0 rounded-md bg-white px-2 py-1 text-[10px] font-bold text-black hover:bg-neutral-200"
            >
              Sync clock
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

export function ClockSettingsView({
  settings,
  onUpdateSettings,
}: {
  settings: DashboardSettings;
  onUpdateSettings: (updater: (prev: DashboardSettings) => DashboardSettings) => void;
}) {
  const activeMode = settings.activeMode;
  const baseTheme = MODE_THEMES[activeMode];
  const modeResolved = resolveModeTheme(activeMode, settings.modeThemeColors);
  const clockResolved = resolveClockTheme(
    activeMode,
    settings.modeThemeColors,
    settings.clockColorsByMode,
  );
  const hasClockOverride = isValidHexColor(settings.clockColorsByMode?.[activeMode]);

  return (
    <div className="mt-5 space-y-5 pb-6">
      {/* Clock Visibility & Seconds Toggles */}
      <div className="divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-[#141414] px-3.5">
        <div className="flex items-center justify-between py-3">
          <div>
            <label htmlFor="widget-toggle-clock" className="block cursor-pointer text-xs font-bold text-white">
              Show main clock
            </label>
            <p className="text-[11px] text-neutral-400">Display the centerpiece clock on New Tab</p>
          </div>
          <button
            id="widget-toggle-clock"
            type="button"
            role="switch"
            aria-checked={settings.showClock}
            onClick={() => onUpdateSettings((prev) => ({ ...prev, showClock: !prev.showClock }))}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              settings.showClock
                ? 'border-white bg-white'
                : 'border-neutral-700 bg-[#262626]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full shadow transition-transform ${
                settings.showClock
                  ? 'translate-x-5.5 bg-black'
                  : 'translate-x-1 bg-white'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between py-3">
          <div>
            <label htmlFor="widget-toggle-seconds" className="block cursor-pointer text-xs font-bold text-white">
              Show ticking seconds
            </label>
            <p className="text-[11px] text-neutral-400">Include live seconds on supported clock faces</p>
          </div>
          <button
            id="widget-toggle-seconds"
            type="button"
            role="switch"
            aria-checked={settings.showSeconds}
            onClick={() =>
              onUpdateSettings((prev) => ({ ...prev, showSeconds: !prev.showSeconds }))
            }
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              settings.showSeconds
                ? 'border-white bg-white'
                : 'border-neutral-700 bg-[#262626]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full shadow transition-transform ${
                settings.showSeconds
                  ? 'translate-x-5.5 bg-black'
                  : 'translate-x-1 bg-white'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Independent Clock Color Picker */}
      <div
        data-testid="clock-color-section"
        className="rounded-xl border border-neutral-800 bg-[#141414] p-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-white">Clock color</h3>
            <p className="mt-0.5 text-[11px] text-neutral-400">
              {hasClockOverride
                ? `Custom for ${baseTheme.label} mode (${getPresetColorName(clockResolved.accentHex)})`
                : `Matches ${baseTheme.label} mode (${getPresetColorName(modeResolved.accentHex)})`}
            </p>
          </div>
          {hasClockOverride && (
            <button
              type="button"
              data-testid="reset-clock-color-button"
              onClick={() =>
                onUpdateSettings((prev) => {
                  const next = { ...(prev.clockColorsByMode ?? {}) };
                  delete next[activeMode];
                  return {
                    ...prev,
                    clockColorsByMode: next,
                  };
                })
              }
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-neutral-700 bg-[#1f1f1f] px-2 py-1 text-[11px] font-bold text-neutral-200 transition-colors hover:border-white hover:text-white"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Match mode</span>
            </button>
          )}
        </div>

        <div className="mt-3">
          <ColorSwatchPicker
            selectedHex={clockResolved.accentHex}
            testIdPrefix="clock-color"
            ariaTargetLabel={`${baseTheme.label} clock color`}
            onSelectHex={(hex) =>
              onUpdateSettings((prev) => ({
                ...prev,
                clockColorsByMode: {
                  ...(prev.clockColorsByMode ?? {}),
                  [activeMode]: hex,
                },
              }))
            }
          />
        </div>
      </div>

      {/* 10 Clock Design Cards */}
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-white">Clock interface</h3>
          <span className="text-[11px] tabular-nums text-neutral-400">
            {CLOCK_STYLE_CATALOG.length} designs
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Clock design">
          {CLOCK_STYLE_CATALOG.map((style) => {
            const selected = settings.clockStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    showClock: true,
                    clockStyle: style.id,
                  }))
                }
                className={`group relative flex flex-col justify-between rounded-xl border p-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  selected
                    ? 'border-white bg-[#1c1c1c] text-white'
                    : 'border-neutral-800 bg-[#141414] text-neutral-200 hover:border-neutral-600 hover:bg-[#191919]'
                }`}
              >
                <div className="flex h-10 w-full items-center justify-center rounded-lg bg-[#0a0a0a] px-2">
                  <ClockStylePreview styleId={style.id} />
                </div>

                <div className="mt-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-bold text-white">{style.name}</span>
                    {selected && (
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white text-black">
                        <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[10px] text-neutral-400">{style.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface SettingsHomeViewProps {
  settings: DashboardSettings;
  onUpdateSettings: (updater: (prev: DashboardSettings) => DashboardSettings) => void;
  onToggleSyncLayoutAcrossModes: (nextEnabled: boolean) => void;
  onOpenClockSettings: () => void;
  onOpenThemeColorSettings: () => void;
  onEnterCustomizeMode: () => void;
  onOpenAppearanceSettings: () => void;
  onResetInterfaceLayout: () => void;
}

export function SettingsHomeView({
  settings,
  onUpdateSettings,
  onToggleSyncLayoutAcrossModes,
  onOpenClockSettings,
  onOpenThemeColorSettings,
  onEnterCustomizeMode,
  onOpenAppearanceSettings,
  onResetInterfaceLayout,
}: SettingsHomeViewProps) {
  const activeMode = settings.activeMode;
  const theme = MODE_THEMES[activeMode];
  const resolvedModeTheme = resolveModeTheme(activeMode, settings.modeThemeColors);
  const activeClockMeta =
    CLOCK_STYLE_CATALOG.find((c) => c.id === settings.clockStyle) ?? CLOCK_STYLE_CATALOG[0];
  const activeWidgets = settings.widgetsByMode[activeMode];
  const activeLayout = settings.interfaceLayoutsByMode[activeMode];
  const activeWidgetsCount = Object.values(activeWidgets).filter((w) => w.enabled).length;
  const hasCustomLayout = hasCustomInterfaceLayout(activeLayout);
  const isLayoutSynced = settings.syncLayoutAcrossModes;

  const toggleWidget = (id: WidgetId) => {
    onUpdateSettings((prev) => ({
      ...prev,
      widgetsByMode: updateModeWidgetPlacement(
        prev.widgetsByMode,
        prev.activeMode,
        id,
        {
          enabled: !prev.widgetsByMode[prev.activeMode][id].enabled,
          minimized: false,
        },
        prev.syncLayoutAcrossModes,
      ),
    }));
  };

  const resetWidgetPositions = () => {
    onUpdateSettings((prev) => ({
      ...prev,
      widgetsByMode: resetModeWidgetPositions(
        prev.widgetsByMode,
        prev.activeMode,
        prev.syncLayoutAcrossModes,
      ),
    }));
  };

  return (
    <div className="mt-5 space-y-6 pb-6">
      {/* 1. CLOCK SETTINGS & MODE THEME COLOR */}
      <section aria-label="Clock and mode color settings" className="space-y-2.5">
        <button
          type="button"
          data-testid="open-clock-settings-button"
          onClick={onOpenClockSettings}
          className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-neutral-800 bg-[#141414] p-3.5 text-left transition-colors hover:border-neutral-600 hover:bg-[#1b1b1b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neutral-700 bg-[#1f1f1f] text-white">
              <Clock3 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white">Clock settings</p>
              <p className="mt-0.5 truncate text-xs text-neutral-400">
                {settings.showClock ? activeClockMeta.name : 'Hidden'} · Designs & clock color
              </p>
            </div>
          </div>
          <ChevronRight
            className="h-4 w-4 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-white"
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          data-testid="open-theme-color-settings-button"
          onClick={onOpenThemeColorSettings}
          className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-neutral-800 bg-[#141414] p-3.5 text-left transition-colors hover:border-neutral-600 hover:bg-[#1b1b1b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neutral-700 bg-[#1f1f1f] text-white">
              <Palette className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white">Mode theme color</p>
              <p className="mt-0.5 truncate text-xs text-neutral-400">
                {theme.label} mode · {getPresetColorName(resolvedModeTheme.accentHex)}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span
              className="h-4 w-4 rounded-full border border-neutral-500"
              style={{ backgroundColor: resolvedModeTheme.accentHex }}
              aria-hidden="true"
            />
            <ChevronRight
              className="h-4 w-4 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-white"
              aria-hidden="true"
            />
          </div>
        </button>

        {activeMode === 'gaming' && (
          <div
            data-testid="gaming-news-settings-card"
            className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-800 bg-[#141414] p-3.5 transition-colors hover:border-neutral-700"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  settings.showGamingNews
                    ? 'border-white bg-white text-black'
                    : 'border-neutral-700 bg-[#1f1f1f] text-neutral-300'
                }`}
              >
                <Newspaper className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <label
                  htmlFor="toggle-gaming-news-home"
                  className="block cursor-pointer text-sm font-bold text-white"
                >
                  Gaming news section
                </label>
                <p className="mt-0.5 text-xs text-neutral-400">
                  Live headlines ticker &amp; full feed in Gaming mode
                </p>
              </div>
            </div>
            <button
              id="toggle-gaming-news-home"
              data-testid="toggle-gaming-news-home"
              type="button"
              role="switch"
              aria-checked={settings.showGamingNews}
              aria-label="Toggle gaming news section"
              onClick={() =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  showGamingNews: !prev.showGamingNews,
                }))
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                settings.showGamingNews
                  ? 'border-white bg-white'
                  : 'border-neutral-700 bg-[#262626]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full shadow transition-transform duration-200 ${
                  settings.showGamingNews
                    ? 'translate-x-5.5 bg-black'
                    : 'translate-x-1 bg-white'
                }`}
              />
            </button>
          </div>
        )}
      </section>

      {/* 2. SCREEN WIDGETS */}
      <section aria-labelledby="widgets-screen-heading" className="border-t border-neutral-800 pt-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 id="widgets-screen-heading" className="text-xs font-bold text-white">
              Widgets
            </h3>
            <p className="mt-0.5 text-[11px] text-neutral-400">
              {isLayoutSynced
                ? 'Synced across all modes · Stay visible when switching modes'
                : `Saved per mode (${theme.label}) · Place anywhere & resize from corner`}
            </p>
          </div>
          {activeWidgetsCount > 0 && (
            <button
              type="button"
              onClick={resetWidgetPositions}
              title={
                isLayoutSynced
                  ? 'Reset widget positions and sizes across all modes'
                  : `Reset ${theme.label} widget positions and sizes`
              }
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-neutral-700 bg-[#181818] px-2 py-1 text-[11px] text-neutral-200 transition-colors hover:border-neutral-500 hover:bg-[#222222] hover:text-white"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="mt-3 space-y-2">
          {WIDGET_CATALOG.map((widget) => {
            const Icon = WIDGET_ICONS[widget.id];
            const enabled = activeWidgets[widget.id]?.enabled ?? false;
            return (
              <div
                key={widget.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-[#141414] px-3 py-2.5 transition-colors hover:border-neutral-700 hover:bg-[#191919]"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      enabled
                        ? 'border-white bg-white text-black'
                        : 'border-neutral-800 bg-[#1e1e1e] text-neutral-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <label
                      htmlFor={`widget-switch-${widget.id}`}
                      className="block cursor-pointer text-xs font-bold text-white"
                    >
                      {widget.name}
                    </label>
                    <p className="mt-0.5 text-[11px] leading-snug text-neutral-400">
                      {widget.description}
                    </p>
                  </div>
                </div>

                <button
                  id={`widget-switch-${widget.id}`}
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={`Toggle ${widget.name} widget`}
                  onClick={() => toggleWidget(widget.id)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    enabled
                      ? 'border-white bg-white'
                      : 'border-neutral-700 bg-[#262626]'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full shadow transition-transform duration-200 ${
                      enabled
                        ? 'translate-x-5.5 bg-black'
                        : 'translate-x-1 bg-white'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. CUSTOMIZE (Placed Below Widgets as Another Dedicated Section) */}
      <section aria-labelledby="settings-customize-heading" className="border-t border-neutral-800 pt-5">
        <div className="flex items-center justify-between gap-2">
          <h3 id="settings-customize-heading" className="text-xs font-bold text-white">
            Customize
          </h3>
          {hasCustomLayout && (
            <button
              type="button"
              onClick={onResetInterfaceLayout}
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-700 bg-[#181818] px-2 py-1 text-[11px] text-neutral-200 transition-colors hover:border-neutral-500 hover:bg-[#222222] hover:text-white"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset layout</span>
            </button>
          )}
        </div>

        <div className="mt-3 space-y-2.5">
          {/* Common Cross-Mode Lock for Draggable Positions & Widgets */}
          <div
            data-testid="sync-layout-settings-card"
            className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-800 bg-[#141414] p-3.5 transition-colors hover:border-neutral-700"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  isLayoutSynced
                    ? 'border-white bg-white text-black'
                    : 'border-neutral-700 bg-[#1f1f1f] text-neutral-300'
                }`}
              >
                {isLayoutSynced ? (
                  <Lock className="h-4.5 w-4.5" aria-hidden="true" />
                ) : (
                  <Unlock className="h-4.5 w-4.5" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <label
                  htmlFor="toggle-sync-layout-home"
                  className="block cursor-pointer text-sm font-bold text-white"
                >
                  Lock layout across all modes
                </label>
                <p className="mt-0.5 text-[11px] leading-snug text-neutral-400">
                  Keep draggable positions &amp; added widgets (like To-Do) identical in every mode
                </p>
              </div>
            </div>

            <button
              id="toggle-sync-layout-home"
              data-testid="toggle-sync-layout-home"
              type="button"
              role="switch"
              aria-checked={isLayoutSynced}
              aria-label="Lock layout and widgets across all modes"
              onClick={() => onToggleSyncLayoutAcrossModes(!isLayoutSynced)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                isLayoutSynced
                  ? 'border-white bg-white'
                  : 'border-neutral-700 bg-[#262626]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full shadow transition-transform duration-200 ${
                  isLayoutSynced
                    ? 'translate-x-5.5 bg-black'
                    : 'translate-x-1 bg-white'
                }`}
              />
            </button>
          </div>

          {/* Common Toggle: Recently Visited Sites Under Search Bar */}
          <div
            data-testid="recent-sites-settings-card"
            className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-800 bg-[#141414] p-3.5 transition-colors hover:border-neutral-700"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  settings.showRecentSites
                    ? 'border-white bg-white text-black'
                    : 'border-neutral-700 bg-[#1f1f1f] text-neutral-300'
                }`}
              >
                <History className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <label
                  htmlFor="toggle-recent-sites-home"
                  className="block cursor-pointer text-sm font-bold text-white"
                >
                  Recently visited sites
                </label>
                <p className="mt-0.5 text-[11px] leading-snug text-neutral-400">
                  Show mode-specific recently visited sites button under search bar
                </p>
              </div>
            </div>
            <button
              id="toggle-recent-sites-home"
              data-testid="toggle-recent-sites-home"
              type="button"
              role="switch"
              aria-checked={settings.showRecentSites}
              aria-label="Toggle recently visited sites button"
              onClick={() =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  showRecentSites: !prev.showRecentSites,
                }))
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                settings.showRecentSites
                  ? 'border-white bg-white'
                  : 'border-neutral-700 bg-[#262626]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full shadow transition-transform duration-200 ${
                  settings.showRecentSites
                    ? 'translate-x-5.5 bg-black'
                    : 'translate-x-1 bg-white'
                }`}
              />
            </button>
          </div>

          {/* Common Toggle: Clipboard History Under Search Bar */}
          <div
            data-testid="clipboard-history-settings-card"
            className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-800 bg-[#141414] p-3.5 transition-colors hover:border-neutral-700"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  settings.showClipboardHistory
                    ? 'border-white bg-white text-black'
                    : 'border-neutral-700 bg-[#1f1f1f] text-neutral-300'
                }`}
              >
                <ClipboardList className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <label
                  htmlFor="toggle-clipboard-history-home"
                  className="block cursor-pointer text-sm font-bold text-white"
                >
                  Clipboard history
                </label>
                <p className="mt-0.5 text-[11px] leading-snug text-neutral-400">
                  Show shared copied text history button across every mode
                </p>
              </div>
            </div>
            <button
              id="toggle-clipboard-history-home"
              data-testid="toggle-clipboard-history-home"
              type="button"
              role="switch"
              aria-checked={settings.showClipboardHistory}
              aria-label="Toggle clipboard history button"
              onClick={() =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  showClipboardHistory: !prev.showClipboardHistory,
                }))
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                settings.showClipboardHistory
                  ? 'border-white bg-white'
                  : 'border-neutral-700 bg-[#262626]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full shadow transition-transform duration-200 ${
                  settings.showClipboardHistory
                    ? 'translate-x-5.5 bg-black'
                    : 'translate-x-1 bg-white'
                }`}
              />
            </button>
          </div>

          {/* Interactive Drag & Resize Everything on Screen */}
          <button
            type="button"
            data-testid="enter-customize-layout-button"
            onClick={onEnterCustomizeMode}
            className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-neutral-600 bg-[#191919] p-3.5 text-left transition-colors hover:border-white hover:bg-[#222222] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-black">
                <Move className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white">Customize interface</p>
                <p className="mt-0.5 text-[11px] leading-snug text-neutral-300">
                  {isLayoutSynced
                    ? 'Synced across all modes · Drag & resize clock, search bar, bookmarks, mode icon, AI button, shortcuts & settings'
                    : `${theme.label} mode layout · Drag & resize clock, search bar, bookmarks, mode icon, AI button, shortcuts & settings`}
                </p>
              </div>
            </div>
            <ChevronRight
              className="h-4 w-4 shrink-0 text-white transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </button>

          {/* Theme, Wallpapers, Mode & Workspace */}
          <button
            type="button"
            data-testid="open-appearance-settings-button"
            onClick={onOpenAppearanceSettings}
            className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-neutral-800 bg-[#141414] p-3.5 text-left transition-colors hover:border-neutral-600 hover:bg-[#1b1b1b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neutral-700 bg-[#1f1f1f] text-white">
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white">Wallpapers & workspace</p>
                <p className="mt-0.5 truncate text-[11px] text-neutral-400">
                  {theme.label} mode · Backgrounds, display toggles & reset
                </p>
              </div>
            </div>
            <ChevronRight
              className="h-4 w-4 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-white"
              aria-hidden="true"
            />
          </button>
        </div>
      </section>
    </div>
  );
}
