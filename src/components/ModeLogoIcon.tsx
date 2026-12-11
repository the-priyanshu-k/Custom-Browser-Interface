import type { CSSProperties } from 'react';
import type { WorkspaceMode } from '../types/dashboard';

interface ModeLogoIconProps {
  mode: WorkspaceMode;
  className?: string;
  style?: CSSProperties;
}

/**
 * Bespoke sculpted dual-tone SVG emblems for the 3 workspace modes.
 * Preserves each mode's signature subject (Document + Pen, Gamepad, Film Strip)
 * with layered translucency, crisp geometry, and full dynamic theme-color support via `currentColor`.
 */
export function ModeLogoIcon({ mode, className = 'h-5 w-5', style }: ModeLogoIconProps) {
  if (mode === 'working') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        style={style}
        aria-hidden="true"
      >
        {/* Sculpted document sheet with translucent depth */}
        <path
          d="M12.5 2.75H7.25C5.87 2.75 4.75 3.87 4.75 5.25V18.75C4.75 20.13 5.87 21.25 7.25 21.25H15.75C17.13 21.25 18.25 20.13 18.25 18.75V14.2"
          fill="currentColor"
          fillOpacity="0.14"
        />
        <path
          d="M13.25 2.75H7.25C5.87 2.75 4.75 3.87 4.75 5.25V18.75C4.75 20.13 5.87 21.25 7.25 21.25H15.75C17.13 21.25 18.25 20.13 18.25 18.75V14.25"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Crisp folded page lines */}
        <path
          d="M8.25 8.5H12.25"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeOpacity="0.72"
        />
        <path
          d="M8.25 12.25H10.75"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeOpacity="0.58"
        />
        <path
          d="M8.25 16H10.1"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeOpacity="0.45"
        />
        {/* Sculpted angled fountain/stylus pen */}
        <path
          d="M19.85 4.15C20.68 4.98 20.68 6.33 19.85 7.16L14.22 12.79L10.75 13.75L11.71 10.28L17.34 4.65C18.03 3.96 19.16 3.46 19.85 4.15Z"
          fill="currentColor"
          fillOpacity="0.28"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Pen grip collar */}
        <path
          d="M16.1 5.9L18.6 8.4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Precision ink nib tip */}
        <circle cx="10.95" cy="13.55" r="0.85" fill="currentColor" />
      </svg>
    );
  }

  if (mode === 'gaming') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        style={style}
        aria-hidden="true"
      >
        {/* Top shoulder triggers */}
        <path
          d="M6.25 6.35C7.1 5.75 8.2 5.65 9.2 5.9M17.75 6.35C16.9 5.75 15.8 5.65 14.8 5.9"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeOpacity="0.72"
        />
        {/* Sculpted ergonomic dual-grip gamepad chassis */}
        <path
          d="M7.6 7.5H16.4C18.55 7.5 20.25 9.1 20.65 11.22L21.58 16.08C21.92 17.88 20.54 19.5 18.71 19.5C17.64 19.5 16.65 18.92 16.14 17.98L15.16 16.18C14.86 15.63 14.28 15.3 13.65 15.3H10.35C9.72 15.3 9.14 15.63 8.84 16.18L7.86 17.98C7.35 18.92 6.36 19.5 5.29 19.5C3.46 19.5 2.08 17.88 2.42 16.08L3.35 11.22C3.75 9.1 5.45 7.5 7.6 7.5Z"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Precision sculpted D-pad */}
        <path
          d="M7.65 10.45V13.85M5.95 12.15H9.35"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
        />
        {/* Center bridge status accent */}
        <path
          d="M11.1 10.25H12.9"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeOpacity="0.6"
        />
        {/* Diamond ABXY micro action buttons */}
        <circle cx="16.35" cy="10.4" r="1.02" fill="currentColor" />
        <circle cx="16.35" cy="13.9" r="1.02" fill="currentColor" fillOpacity="0.72" />
        <circle cx="14.6" cy="12.15" r="1.02" fill="currentColor" fillOpacity="0.82" />
        <circle cx="18.1" cy="12.15" r="1.02" fill="currentColor" />
      </svg>
    );
  }

  // Chill: Sculpted Cinema Film Strip
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Filmstrip outer frame */}
      <rect
        x="3.25"
        y="4.25"
        width="17.5"
        height="15.5"
        rx="2.8"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.85"
      />
      {/* Left & right sprocket rails */}
      <path
        d="M7.35 4.4V19.6M16.65 4.4V19.6"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      {/* Left sprocket holes (filled micro-cells) */}
      <rect x="4.55" y="6.35" width="1.65" height="2.1" rx="0.45" fill="currentColor" fillOpacity="0.82" />
      <rect x="4.55" y="10.95" width="1.65" height="2.1" rx="0.45" fill="currentColor" fillOpacity="0.82" />
      <rect x="4.55" y="15.55" width="1.65" height="2.1" rx="0.45" fill="currentColor" fillOpacity="0.82" />
      {/* Right sprocket holes */}
      <rect x="17.8" y="6.35" width="1.65" height="2.1" rx="0.45" fill="currentColor" fillOpacity="0.82" />
      <rect x="17.8" y="10.95" width="1.65" height="2.1" rx="0.45" fill="currentColor" fillOpacity="0.82" />
      <rect x="17.8" y="15.55" width="1.65" height="2.1" rx="0.45" fill="currentColor" fillOpacity="0.82" />
      {/* Center widescreen frame divider + subtle cinema sheen */}
      <path
        d="M7.5 12H16.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeOpacity="0.65"
      />
      <rect
        x="9.1"
        y="6.45"
        width="5.8"
        height="3.55"
        rx="0.85"
        fill="currentColor"
        fillOpacity="0.22"
      />
      <rect
        x="9.1"
        y="14"
        width="5.8"
        height="3.55"
        rx="0.85"
        fill="currentColor"
        fillOpacity="0.22"
      />
    </svg>
  );
}
