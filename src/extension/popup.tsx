import '@fontsource/lato/400.css';
import '@fontsource/lato/700.css';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import { Check, Eye, EyeOff, ExternalLink, Plus } from 'lucide-react';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MODE_ORDER } from '../data/defaults';
import { ModeLogoIcon } from '../components/ModeLogoIcon';
import '../index.css';
import type { StoredDashboardState, WorkspaceMode } from '../types/dashboard';
import {
  createShortcutFromChromeTab,
  isSaveableTabUrl,
  openChromeNewTab,
  queryActiveChromeTab,
  type ChromeTabSnapshot,
} from '../utils/extensionBridge';
import { isDarkAccentColor, resolveAllModeThemes } from '../utils/modeTheme';
import {
  loadDashboardState,
  mergeDashboardState,
  saveDashboardState,
  subscribeToExternalStateChanges,
} from '../utils/storage';

function NocturnePopup() {
  const [state, setState] = useState<StoredDashboardState>(() => mergeDashboardState(null));
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<ChromeTabSnapshot | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void loadDashboardState().then((loaded) => {
      if (!active) return;
      setState(loaded);
      setHydrated(true);
    });
    void queryActiveChromeTab().then((tab) => {
      if (active) setActiveTab(tab);
    });

    const unsubscribe = subscribeToExternalStateChanges((next) => {
      if (active) setState(next);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const modeThemes = resolveAllModeThemes(state.settings.modeThemeColors);
  const activeMode = state.settings.activeMode;
  const focusMode = state.settings.focusMode;
  const canSaveActiveTab = isSaveableTabUrl(activeTab?.url);
  const activeShortcuts = state.shortcutsByMode[activeMode];
  const alreadySaved = Boolean(
    canSaveActiveTab &&
      activeTab?.url &&
      activeShortcuts.some((item) => item.url === activeTab.url),
  );

  const commitState = (next: StoredDashboardState) => {
    setState(next);
    void saveDashboardState(next).then((res) => {
      setStorageError(res.ok ? null : (res.error ?? 'Failed to save changes.'));
    });
  };

  const handleSelectMode = (mode: WorkspaceMode) => {
    setSavedNotice(null);
    commitState({
      ...state,
      settings: {
        ...state.settings,
        activeMode: mode,
      },
    });
  };

  const handleToggleFocus = () => {
    commitState({
      ...state,
      settings: {
        ...state.settings,
        focusMode: !state.settings.focusMode,
      },
    });
  };

  const handleSaveCurrentTab = () => {
    if (!activeTab) return;
    const shortcut = createShortcutFromChromeTab(activeTab);
    if (!shortcut) return;
    if (activeShortcuts.some((item) => item.url === shortcut.url)) {
      setSavedNotice('Already in shortcuts');
      return;
    }
    commitState({
      ...state,
      shortcutsByMode: {
        ...state.shortcutsByMode,
        [activeMode]: [...activeShortcuts, shortcut],
      },
    });
    setSavedNotice(`Added to ${modeThemes[activeMode].label}`);
  };

  const handleOpenNewTab = () => {
    void openChromeNewTab().then(() => {
      if (typeof window !== 'undefined' && window.close) {
        window.close();
      }
    });
  };

  return (
    <div
      data-testid="extension-popup"
      className="font-lato w-[336px] min-h-[300px] bg-[#070b14] p-4 text-slate-100 select-none"
    >
      {/* Header */}
      <header className="flex items-center justify-between gap-2 pb-3.5 border-b border-white/[0.08]">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="./icons/icon-32.png"
            alt="Mochi-Custom Browser Interface"
            className="h-6 w-6 rounded-md ring-1 ring-white/15 shrink-0"
          />
          <div className="min-w-0">
            <h1
              title="Mochi-Custom Browser Interface"
              className="text-[13px] font-bold tracking-[0.01em] text-white leading-tight truncate"
            >
              Mochi
            </h1>
            <p className="text-[11px] text-slate-400 leading-tight truncate">
              {modeThemes[activeMode].label} workspace
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenNewTab}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-black transition-colors hover:bg-neutral-200 shrink-0"
        >
          <span>New Tab</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </button>
      </header>

      {/* Workspace Mode Switcher */}
      <section className="mt-3.5" aria-label="Workspace mode">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-400">
            Workspace Mode
          </span>
          <span className="text-[10px] text-slate-500">Alt+Shift+M</span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {MODE_ORDER.map((mode) => {
            const meta = modeThemes[mode];
            const selected = activeMode === mode;
            return (
              <button
                key={mode}
                type="button"
                data-testid={`popup-mode-${mode}`}
                aria-pressed={selected}
                disabled={!hydrated}
                onClick={() => handleSelectMode(mode)}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-center transition-all ${
                  selected
                    ? 'border-white/80 bg-white/[0.12] text-white shadow-[0_6px_18px_rgba(0,0,0,0.4)]'
                    : 'border-white/[0.08] bg-white/[0.03] text-slate-300 hover:border-white/20 hover:bg-white/[0.07] hover:text-white'
                }`}
              >
                <span className="flex h-6 w-6 items-center justify-center">
                  <ModeLogoIcon
                    mode={mode}
                    className="h-[18px] w-[18px]"
                    style={{
                      color: selected
                        ? '#ffffff'
                        : isDarkAccentColor(meta.accentHex)
                          ? '#cbd5e1'
                          : meta.accentHex,
                    }}
                  />
                </span>
                <span className="text-[11px] font-bold leading-none">{meta.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Actions */}
      <section className="mt-3.5 flex flex-col gap-2" aria-label="Quick actions">
        <button
          type="button"
          data-testid="popup-focus-toggle"
          aria-pressed={focusMode}
          disabled={!hydrated}
          onClick={handleToggleFocus}
          className="flex w-full items-center justify-between rounded-xl border border-white/[0.09] bg-white/[0.04] px-3 py-2.5 text-left transition-colors hover:border-white/20 hover:bg-white/[0.08]"
        >
          <span className="flex items-center gap-2 text-xs font-semibold text-white">
            {focusMode ? (
              <EyeOff className="h-3.5 w-3.5 text-white" aria-hidden="true" />
            ) : (
              <Eye className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            )}
            <span>Focus Mode</span>
          </span>
          <span
            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
              focusMode ? 'bg-white text-black' : 'bg-white/[0.08] text-slate-300'
            }`}
          >
            {focusMode ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          data-testid="popup-save-tab"
          disabled={!canSaveActiveTab || alreadySaved}
          onClick={handleSaveCurrentTab}
          className="flex w-full items-center justify-between rounded-xl border border-white/[0.09] bg-white/[0.04] px-3 py-2.5 text-left transition-colors hover:border-white/20 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-white">
            {alreadySaved || savedNotice ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
            ) : (
              <Plus className="h-3.5 w-3.5 shrink-0 text-slate-300" aria-hidden="true" />
            )}
            <span className="truncate">
              {savedNotice
                ? savedNotice
                : alreadySaved
                  ? 'Page saved in shortcuts'
                  : canSaveActiveTab
                    ? `Save page to ${modeThemes[activeMode].label}`
                    : 'Open a website to save shortcut'}
            </span>
          </span>
        </button>
      </section>

      {storageError && (
        <p role="alert" className="mt-2.5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-200">
          {storageError}
        </p>
      )}

      {/* Footer */}
      <footer className="mt-3.5 flex items-center justify-between pt-2.5 border-t border-white/[0.07] text-[10px] text-slate-500">
        <span>Synced via Chrome storage</span>
        <span>Right-click text to save</span>
      </footer>
    </div>
  );
}

const rootEl = document.getElementById('popup-root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <NocturnePopup />
    </StrictMode>,
  );
}
