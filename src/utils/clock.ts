import type { ClockStyle } from '../types/dashboard';

export interface ClockParts {
  hours: string;
  minutes: string;
  seconds: string;
  period: 'AM' | 'PM';
  dayName: string;
  fullDate: string;
  monthShort: string;
  dayPadded: string;
  year: string;
  greeting: string;
}

export function getGreetingForHour(hour24: number, userName?: string): string {
  let base: string;
  if (hour24 >= 5 && hour24 < 12) {
    base = 'Good morning';
  } else if (hour24 >= 12 && hour24 < 17) {
    base = 'Good afternoon';
  } else if (hour24 >= 17 && hour24 < 22) {
    base = 'Good evening';
  } else {
    base = 'Good night';
  }

  const trimmed = userName?.trim();
  return trimmed ? `${base}, ${trimmed}` : base;
}

export function formatClock(date: Date, userName?: string): ClockParts {
  const rawHours = date.getHours();
  const period: 'AM' | 'PM' = rawHours >= 12 ? 'PM' : 'AM';
  const hour12 = rawHours % 12 || 12;

  const hours = String(hour12);
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  const dayName = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
  }).format(date);

  const fullDate = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);

  const monthShort = new Intl.DateTimeFormat('en-US', {
    month: 'short',
  })
    .format(date)
    .toUpperCase();
  const dayPadded = String(date.getDate()).padStart(2, '0');
  const year = String(date.getFullYear());

  const greeting = getGreetingForHour(rawHours, userName);

  return {
    hours,
    minutes,
    seconds,
    period,
    dayName,
    fullDate,
    monthShort,
    dayPadded,
    year,
    greeting,
  };
}

export interface ClockAngles {
  hourDeg: number;
  minuteDeg: number;
  secondDeg: number;
  secondProgress: number; // 0 to 1
}

export function computeClockAngles(
  hours12: number,
  minutes: number,
  seconds: number,
): ClockAngles {
  const safeHours = hours12 % 12;
  const safeMinutes = Math.max(0, Math.min(59, minutes));
  const safeSeconds = Math.max(0, Math.min(59, seconds));
  return {
    hourDeg: safeHours * 30 + safeMinutes * 0.5,
    minuteDeg: safeMinutes * 6 + safeSeconds * 0.1,
    secondDeg: safeSeconds * 6,
    secondProgress: safeSeconds / 60,
  };
}

export interface RadialOrbitProgress {
  hourProgress: number;
  minuteProgress: number;
  secondProgress: number;
}

export function computeRadialOrbitProgress(
  hours12: number,
  minutes: number,
  seconds: number,
): RadialOrbitProgress {
  const normalizedHours = hours12 % 12;
  const safeMinutes = Math.max(0, Math.min(59, minutes));
  const safeSeconds = Math.max(0, Math.min(59, seconds));
  return {
    hourProgress: (normalizedHours + safeMinutes / 60) / 12,
    minuteProgress: (safeMinutes + safeSeconds / 60) / 60,
    secondProgress: safeSeconds / 60,
  };
}

const HOUR_WORDS = [
  'Twelve',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
];

const MINUTE_ONES = [
  '',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];

const MINUTE_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty'];

function minuteToWord(m: number): string {
  if (m < 20) return MINUTE_ONES[m];
  const tens = Math.floor(m / 10);
  const ones = m % 10;
  return ones === 0 ? MINUTE_TENS[tens] : `${MINUTE_TENS[tens]}-${MINUTE_ONES[ones]}`;
}

export function formatTimeInWords(hours12: number, minutes: number): {
  headline: string;
  accentWord: string;
} {
  const h = ((hours12 - 1) % 12) + 1;
  const nextH = (h % 12) + 1;
  const hourWord = HOUR_WORDS[h];
  const nextHourWord = HOUR_WORDS[nextH];

  if (minutes === 0) {
    return { headline: hourWord, accentWord: "o'clock" };
  }
  if (minutes === 15) {
    return { headline: 'Quarter past', accentWord: hourWord.toLowerCase() };
  }
  if (minutes === 30) {
    return { headline: 'Half past', accentWord: hourWord.toLowerCase() };
  }
  if (minutes === 45) {
    return { headline: 'Quarter to', accentWord: nextHourWord.toLowerCase() };
  }
  if (minutes < 10) {
    return { headline: `${hourWord} oh`, accentWord: MINUTE_ONES[minutes] };
  }
  return { headline: hourWord, accentWord: minuteToWord(minutes) };
}

export interface ClockStyleMeta {
  id: ClockStyle;
  name: string;
  subtitle: string;
}

export const CLOCK_STYLE_CATALOG: readonly ClockStyleMeta[] = [
  { id: 'flip-glass', name: 'Flip Glass', subtitle: 'Split-flap tiles & orbital seconds' },
  { id: 'orbital-analog', name: 'Chronograph', subtitle: 'Watch dial paired with digital' },
  { id: 'editorial-sweep', name: 'Luminous Sweep', subtitle: 'Gradient type & 60s bar' },
  { id: 'classic-minimal', name: 'Classic Minimal', subtitle: 'Original clean light display' },
  { id: 'pure-analog', name: 'Minimalist Analog', subtitle: 'Full sculptural glass timepiece' },
  { id: 'neon-pulse', name: 'Retro Mono LED', subtitle: 'Glowing monospace glass bezel' },
  { id: 'stacked-bold', name: 'Stacked Poster', subtitle: 'Architectural vertical numerals' },
  { id: 'word-clock', name: 'Word Clock', subtitle: 'Expressive time in plain English' },
  { id: 'radial-orbit', name: 'Radial Orbit', subtitle: 'Triple concentric time rings' },
  { id: 'day-arc', name: 'Daylight Arc', subtitle: 'Celestial day progress horizon' },
];

export const CLOCK_STYLE_ORDER: readonly ClockStyle[] = CLOCK_STYLE_CATALOG.map((item) => item.id);

export function isValidClockStyle(value: unknown): value is ClockStyle {
  return typeof value === 'string' && CLOCK_STYLE_ORDER.includes(value as ClockStyle);
}

export function cycleClockStyle<T extends string>(current: T, order: readonly T[]): T {
  const index = order.indexOf(current);
  if (index === -1) return order[0];
  return order[(index + 1) % order.length];
}
