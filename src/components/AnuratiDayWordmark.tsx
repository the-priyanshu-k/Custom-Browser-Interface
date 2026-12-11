import type { ReactElement } from 'react';

interface GlyphSpec {
  width: number;
  render: () => ReactElement;
}

const GLYPHS: Record<string, GlyphSpec> = {
  // Exact Anurati-style geometric stencil letters (32u cap height, ~4u stroke)
  W: {
    width: 36,
    render: () => (
      <g>
        <path d="M 0 0 L 4.4 0 L 11.4 20.5 L 9.2 26.2 Z" fill="currentColor" />
        <path
          d="M 15.6 5.8 L 19.6 15.8 L 22.8 24.4 L 31.6 0 L 36 0 L 24.8 32 L 21.0 32 L 13.4 11.4 Z"
          fill="currentColor"
        />
      </g>
    ),
  },
  E: {
    width: 23,
    render: () => (
      <g>
        <path d="M 0 0 L 23 0 L 23 4.2 L 3.8 4.2 Z" fill="currentColor" />
        <rect x="2" y="13.9" width="21" height="4.2" fill="currentColor" />
        <path d="M 3.8 27.8 L 23 27.8 L 23 32 L 0 32 Z" fill="currentColor" />
      </g>
    ),
  },
  D: {
    width: 26,
    render: () => (
      <path
        d="M 0 0 L 10 0 A 16 16 0 0 1 10 32 L 0 32 L 4.2 27.8 L 10 27.8 A 11.8 11.8 0 0 0 10 4.2 L 4.2 4.2 Z"
        fill="currentColor"
      />
    ),
  },
  N: {
    width: 24,
    render: () => (
      <path
        d="M 0 0 L 0 5.6 L 20.2 32 L 24 32 L 24 0 L 19.8 0 L 19.8 24.8 L 0 0 Z"
        fill="currentColor"
      />
    ),
  },
  S: {
    width: 23,
    render: () => (
      <path
        d="M 11.2 2.1 A 6.95 6.95 0 0 0 11.2 16 L 13.8 16 A 6.95 6.95 0 0 1 13.8 29.9"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.2"
        strokeLinecap="butt"
      />
    ),
  },
  A: {
    width: 28,
    render: () => (
      <g>
        <path
          d="M 0 32 L 14 0 L 23.6 21.8 L 19.3 21.8 L 14 9.5 L 4.5 32 Z"
          fill="currentColor"
        />
        <path d="M 22.2 27.8 L 26.2 27.8 L 28 32 L 24 32 Z" fill="currentColor" />
      </g>
    ),
  },
  Y: {
    width: 26,
    render: () => (
      <g>
        <path d="M 0 0 L 4.8 0 L 14.2 13.8 L 11.6 17.6 Z" fill="currentColor" />
        <path d="M 21.2 0 L 26 0 L 8.2 32 L 3.4 32 Z" fill="currentColor" />
      </g>
    ),
  },
  M: {
    width: 34,
    render: () => (
      <g>
        <path d="M 0 32 L 9.8 0 L 13.8 0 L 4.2 32 Z" fill="currentColor" />
        <path
          d="M 14.2 6.8 L 18.8 19.2 L 23.2 0 L 27.2 0 L 34 32 L 29.6 32 L 24.6 9.2 L 19.6 27.2 L 16.4 27.2 L 11.8 14.6 Z"
          fill="currentColor"
        />
      </g>
    ),
  },
  O: {
    width: 30,
    render: () => (
      <path
        d="M 15 2.1 A 13.9 13.9 0 1 1 6.2 5.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.2"
        strokeLinecap="butt"
      />
    ),
  },
  T: {
    width: 24,
    render: () => (
      <g>
        <path d="M 0 0 L 24 0 L 20.5 4.2 L 3.5 4.2 Z" fill="currentColor" />
        <rect x="9.9" y="9" width="4.2" height="23" fill="currentColor" />
      </g>
    ),
  },
  U: {
    width: 24,
    render: () => (
      <path
        d="M 2.1 5.5 L 2.1 19.5 A 9.9 9.9 0 0 0 21.9 19.5 L 21.9 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.2"
        strokeLinecap="butt"
      />
    ),
  },
  H: {
    width: 24,
    render: () => (
      <g>
        <rect x="0" y="0" width="4.2" height="32" fill="currentColor" />
        <rect x="7.8" y="13.9" width="8.4" height="4.2" fill="currentColor" />
        <rect x="19.8" y="0" width="4.2" height="32" fill="currentColor" />
      </g>
    ),
  },
  R: {
    width: 25,
    render: () => (
      <g>
        <path
          d="M 0 0 L 12 0 A 9.5 9.5 0 0 1 12 19 L 4 19 L 6.5 14.8 L 12 14.8 A 5.3 5.3 0 0 0 12 4.2 L 3.8 4.2 Z"
          fill="currentColor"
        />
        <path d="M 12.2 19.5 L 16.8 19.5 L 24.5 32 L 19.6 32 Z" fill="currentColor" />
      </g>
    ),
  },
  F: {
    width: 22,
    render: () => (
      <g>
        <path d="M 0 0 L 22 0 L 22 4.2 L 3.8 4.2 Z" fill="currentColor" />
        <rect x="2" y="13.9" width="16.5" height="4.2" fill="currentColor" />
        <path d="M 0 23 L 4.2 23 L 4.2 32 L 0 32 Z" fill="currentColor" />
      </g>
    ),
  },
  I: {
    width: 6,
    render: () => <path d="M 0.9 0 L 5.1 0 L 5.1 32 L 0.9 32 Z" fill="currentColor" />,
  },
};

export const ANURATI_SUPPORTED_LETTERS = Object.keys(GLYPHS);

export function getAnuratiGlyphLayout(
  text: string,
  letterGap = 15,
): { letters: Array<{ char: string; x: number; spec: GlyphSpec }>; totalWidth: number } {
  const clean = text.trim().toUpperCase();
  const letters: Array<{ char: string; x: number; spec: GlyphSpec }> = [];
  let cursor = 0;

  for (const char of clean) {
    const spec = GLYPHS[char];
    if (!spec) {
      if (char === ' ') cursor += letterGap;
      continue;
    }
    if (letters.length > 0) {
      cursor += letterGap;
    }
    letters.push({ char, x: cursor, spec });
    cursor += spec.width;
  }

  return { letters, totalWidth: Math.max(1, cursor) };
}

interface AnuratiDayWordmarkProps {
  dayName: string;
  className?: string;
}

export function AnuratiDayWordmark({ dayName, className = '' }: AnuratiDayWordmarkProps) {
  const { letters, totalWidth } = getAnuratiGlyphLayout(dayName, 16);

  return (
    <span
      data-testid="stylized-day-wordmark"
      aria-label={dayName}
      className={`inline-flex items-center text-white/95 ${className}`}
    >
      <svg
        viewBox={`0 -1 ${totalWidth} 34`}
        height="11.5"
        width={Math.round((totalWidth / 34) * 11.5)}
        className="h-[10.5px] w-auto overflow-visible sm:h-[12px]"
        role="img"
        aria-hidden="true"
      >
        {letters.map((item, index) => (
          <g key={`${item.char}-${index}`} transform={`translate(${item.x}, 0)`}>
            {item.spec.render()}
          </g>
        ))}
      </svg>
    </span>
  );
}
