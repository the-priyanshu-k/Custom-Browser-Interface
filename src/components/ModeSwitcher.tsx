import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MODE_ORDER, MODE_THEMES } from '../data/defaults';
import type { ModeThemeMeta, WorkspaceMode } from '../types/dashboard';
import { ModeLogoIcon } from './ModeLogoIcon';

interface ModeSwitcherProps {
  activeMode: WorkspaceMode;
  modeThemes?: Record<WorkspaceMode, ModeThemeMeta>;
  customizeMode?: boolean;
  onChangeMode: (mode: WorkspaceMode) => void;
}

/** Orbital layout geometry around the top-left circular trigger (in px) */
const ORBIT_RADIUS = 96;
const ORBIT_ANGLES_DEG: Record<WorkspaceMode, number> = {
  working: 0,
  gaming: 45,
  chill: 90,
};

function getOrbitOffset(mode: WorkspaceMode): { x: number; y: number } {
  const rad = (ORBIT_ANGLES_DEG[mode] * Math.PI) / 180;
  return {
    x: Math.round(Math.cos(rad) * ORBIT_RADIUS),
    y: Math.round(Math.sin(rad) * ORBIT_RADIUS),
  };
}

export function ModeSwitcher({
  activeMode,
  modeThemes = MODE_THEMES,
  customizeMode = false,
  onChangeMode,
}: ModeSwitcherProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeTheme = modeThemes[activeMode];

  useEffect(() => {
    if (customizeMode) setOpen(false);
  }, [customizeMode]);

  // Close radial menu on outside click or Escape key
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelectMode = (mode: WorkspaceMode) => {
    onChangeMode(mode);
    setOpen(false);
  };

  return (
    <div
      ref={containerRef}
      data-testid="radial-mode-switcher"
      data-open={open ? 'true' : 'false'}
      className="relative z-30 flex h-11 w-11 items-center justify-center"
    >
      {/* Subtle orbital arc connecting the 3 radial mode circles */}
      <svg
        aria-hidden="true"
        viewBox="0 0 130 130"
        className={`pointer-events-none absolute top-[22px] left-[22px] h-[130px] w-[130px] overflow-visible transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          open ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
        }`}
        style={{ transformOrigin: '0 0' }}
      >
        <path
          d={`M ${ORBIT_RADIUS} 0 A ${ORBIT_RADIUS} ${ORBIT_RADIUS} 0 0 1 0 ${ORBIT_RADIUS}`}
          fill="none"
          stroke="rgba(255, 255, 255, 0.24)"
          strokeWidth="1"
          strokeDasharray="3 5"
        />
      </svg>

      {/* 3 Circular Orbital Mode Buttons fanning around the trigger */}
      <div
        role="menu"
        aria-label="Workspace modes"
        aria-hidden={!open}
        className="pointer-events-none absolute inset-0"
      >
        {MODE_ORDER.map((mode, index) => {
          const meta = modeThemes[mode];
          const isActive = activeMode === mode;
          const { x, y } = getOrbitOffset(mode);

          return (
            <button
              key={mode}
              type="button"
              role="menuitemradio"
              aria-checked={isActive}
              aria-label={`${meta.label} mode`}
              tabIndex={open ? 0 : -1}
              onClick={() => handleSelectMode(mode)}
              className={`glass-search absolute top-1/2 left-1/2 flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-full text-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/80 ${
                open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
              } ${isActive ? 'text-white' : 'text-white/85 hover:text-white'}`}
              style={{
                transform: open
                  ? `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(1)`
                  : 'translate(-50%, -50%) scale(0.42)',
                transitionDelay: open
                  ? `${index * 38}ms`
                  : `${(MODE_ORDER.length - 1 - index) * 24}ms`,
                boxShadow: isActive
                  ? 'inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 0 0 1.5px rgba(255, 255, 255, 0.38), 0 8px 20px rgba(0, 0, 0, 0.34)'
                  : 'inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 6px 18px rgba(0, 0, 0, 0.3)',
                background: isActive
                  ? 'rgba(255, 255, 255, 0.24)'
                  : 'rgba(255, 255, 255, 0.18)',
              }}
            >
              <ModeLogoIcon
                mode={mode}
                className="h-[19px] w-[19px] shrink-0 transition-transform duration-200"
                style={{
                  color: meta.accentHex,
                }}
              />
              <span className="text-[10px] leading-none font-medium tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]">
                {meta.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Center Circular Trigger Button */}
      <button
        type="button"
        onClick={() => {
          if (customizeMode) return;
          setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Workspace mode: ${activeTheme.label}. Click to switch modes`}
        title={`${activeTheme.label} mode — click to switch`}
        className="glass-search group relative z-10 flex h-11 w-11 items-center justify-center rounded-full text-white transition-all duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/80"
        style={{
          boxShadow: open
            ? 'inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 0 0 1.5px rgba(255, 255, 255, 0.36), 0 8px 22px rgba(0, 0, 0, 0.36)'
            : 'inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 6px 18px rgba(0, 0, 0, 0.32)',
          background: !open ? 'rgba(255, 255, 255, 0.22)' : undefined,
        }}
      >
        {open ? (
          <X
            className="h-4 w-4 text-white/90 transition-transform duration-200"
            aria-hidden="true"
          />
        ) : (
          <ModeLogoIcon
            mode={activeMode}
            className="h-[21px] w-[21px] transition-transform duration-200 group-hover:scale-110"
            style={{
              color: activeTheme.accentHex,
            }}
          />
        )}
      </button>
    </div>
  );
}
