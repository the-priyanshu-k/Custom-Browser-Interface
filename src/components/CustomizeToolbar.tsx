import { Check, Lock, Move, RotateCcw, Unlock } from 'lucide-react';
import { MODE_THEMES } from '../data/defaults';
import type { ModeThemeMeta, WorkspaceMode } from '../types/dashboard';

interface CustomizeToolbarProps {
  activeMode: WorkspaceMode;
  theme?: ModeThemeMeta;
  hasChanges: boolean;
  syncLayoutAcrossModes: boolean;
  onToggleSyncLayout: () => void;
  onResetAll: () => void;
  onDone: () => void;
}

export function CustomizeToolbar({
  activeMode,
  theme: customTheme,
  hasChanges,
  syncLayoutAcrossModes,
  onToggleSyncLayout,
  onResetAll,
  onDone,
}: CustomizeToolbarProps) {
  const theme = customTheme ?? MODE_THEMES[activeMode];

  return (
    <div
      role="region"
      aria-label="Customize layout controls"
      data-testid="customize-toolbar"
      className="font-lato fixed top-4 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-white/20 bg-slate-950/88 px-4 py-2.5 shadow-[0_18px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl"
    >
      <div className="flex items-center gap-2 text-xs text-slate-200">
        <Move className="h-3.5 w-3.5 shrink-0 text-white" aria-hidden="true" />
        <span className="font-medium text-white whitespace-nowrap">
          {syncLayoutAcrossModes ? 'Customize all modes' : `Customize ${theme.label} layout`}
        </span>
        <span className="hidden text-slate-400 lg:inline whitespace-nowrap">
          Drag to move · Pull corner dot to resize
        </span>
      </div>

      <div className="h-4 w-px bg-white/15" aria-hidden="true" />

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          data-testid="customize-toolbar-sync-toggle"
          aria-pressed={syncLayoutAcrossModes}
          onClick={onToggleSyncLayout}
          title={
            syncLayoutAcrossModes
              ? 'Locked across all modes — click to customize each mode separately'
              : 'Per-mode layout — click to lock positions & widgets across all modes'
          }
          className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            syncLayoutAcrossModes
              ? 'border-white/80 bg-white text-black hover:bg-neutral-200'
              : 'border-white/12 bg-white/[0.06] text-slate-200 hover:bg-white/[0.14] hover:text-white'
          }`}
        >
          {syncLayoutAcrossModes ? (
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{syncLayoutAcrossModes ? 'All modes locked' : 'This mode only'}</span>
        </button>

        {hasChanges && (
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.14] hover:text-white whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{syncLayoutAcrossModes ? 'Reset all' : `Reset ${theme.label}`}</span>
          </button>
        )}

        <button
          type="button"
          data-testid="customize-toolbar-done"
          onClick={onDone}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/80 bg-white px-3.5 py-1.5 text-xs font-semibold text-black transition-colors hover:bg-neutral-200 whitespace-nowrap"
        >
          <Check className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />
          <span>Done</span>
        </button>
      </div>
    </div>
  );
}
