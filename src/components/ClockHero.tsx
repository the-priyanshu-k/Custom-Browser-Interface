import { MODE_THEMES } from '../data/defaults';
import type { ClockStyle, ModeThemeMeta, WorkspaceMode } from '../types/dashboard';
import {
  computeClockAngles,
  computeRadialOrbitProgress,
  formatTimeInWords,
  type ClockParts,
} from '../utils/clock';
import { isDarkAccentColor } from '../utils/modeTheme';
import { AnuratiDayWordmark } from './AnuratiDayWordmark';

interface ClockHeroProps {
  clock: ClockParts;
  clockStyle: ClockStyle;
  showSeconds: boolean;
  activeMode: WorkspaceMode;
  theme?: ModeThemeMeta;
  focusMode: boolean;
}

function FlipGlassCard({ value, accentHex }: { value: string; accentHex: string }) {
  const digits = value.padStart(2, '0').split('');

  return (
    <div className="glass-search relative flex h-[76px] w-[92px] items-center justify-center overflow-hidden rounded-[22px] shadow-[0_18px_42px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.28)] transition-transform duration-300 group-hover:-translate-y-0.5 sm:h-[94px] sm:w-[114px] sm:rounded-[26px] md:h-[110px] md:w-[134px]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.11] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/25 to-transparent"
      />
      <div className="relative z-10 flex items-center justify-center font-display text-[2.9rem] font-semibold leading-none tracking-[-0.03em] text-white/95 tabular-nums drop-shadow-[0_4px_14px_rgba(0,0,0,0.45)] sm:text-[3.75rem] md:text-[4.5rem]">
        {digits.map((digit, idx) => (
          <span
            key={`${idx}-${digit}`}
            className="clock-digit-tick inline-block w-[0.62em] text-center"
          >
            {digit}
          </span>
        ))}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 z-20 -translate-y-1/2"
      >
        <div className="h-[1.5px] w-full bg-black/45" />
        <div className="h-px w-full bg-white/[0.14]" />
      </div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1.5 top-1/2 z-30 h-2.5 w-[3px] -translate-y-1/2 rounded-full bg-white/30"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-1.5 top-1/2 z-30 h-2.5 w-[3px] -translate-y-1/2 rounded-full bg-white/30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 bottom-0 h-[2px] rounded-full opacity-45 blur-[1px]"
        style={{ backgroundColor: accentHex }}
      />
    </div>
  );
}

function OrbitalSecondsDial({
  seconds,
  secondProgress,
  accentHex,
}: {
  seconds: string;
  secondProgress: number;
  accentHex: string;
}) {
  const radius = 21;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - secondProgress);
  const angleRad = secondProgress * 2 * Math.PI - Math.PI / 2;
  const dotX = 26 + radius * Math.cos(angleRad);
  const dotY = 26 + radius * Math.sin(angleRad);

  return (
    <div className="glass-search relative flex h-12 w-12 items-center justify-center rounded-full shadow-[0_10px_24px_rgba(0,0,0,0.35)] sm:h-[54px] sm:w-[54px]">
      <svg viewBox="0 0 52 52" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <circle
          cx="26"
          cy="26"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="2"
        />
        <circle
          cx="26"
          cy="26"
          r={radius}
          fill="none"
          stroke={accentHex}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 26 26)"
          className="transition-[stroke-dashoffset] duration-300 ease-out"
        />
        <circle cx={dotX} cy={dotY} r="2.6" fill="#ffffff" />
      </svg>
      <span className="relative z-10 font-mono text-xs font-medium tracking-tight text-white/95 tabular-nums sm:text-[13px]">
        {seconds}
      </span>
    </div>
  );
}

function ChronographDial({
  hourDeg,
  minuteDeg,
  secondDeg,
  secondProgress,
  accentHex,
  size = 'md',
  dayShort,
  dayNumber,
}: {
  hourDeg: number;
  minuteDeg: number;
  secondDeg: number;
  secondProgress: number;
  accentHex: string;
  size?: 'md' | 'lg';
  dayShort?: string;
  dayNumber?: string;
}) {
  const isLarge = size === 'lg';
  const ticks = Array.from({ length: isLarge ? 60 : 12 }, (_, idx) => idx);
  const outerRadius = 46;
  const outerCircumference = 2 * Math.PI * outerRadius;
  const outerOffset = outerCircumference * (1 - secondProgress);

  return (
    <div
      className={`glass-search relative flex shrink-0 items-center justify-center rounded-full shadow-[0_18px_44px_rgba(0,0,0,0.44),inset_0_1px_0_rgba(255,255,255,0.3)] transition-transform duration-300 group-hover:scale-[1.03] ${
        isLarge
          ? 'h-[156px] w-[156px] sm:h-[180px] sm:w-[180px]'
          : 'h-[92px] w-[92px] sm:h-[108px] sm:w-[108px]'
      }`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
        <circle
          cx="50"
          cy="50"
          r={outerRadius}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="1.5"
        />
        <circle
          cx="50"
          cy="50"
          r={outerRadius}
          fill="none"
          stroke={accentHex}
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={outerCircumference}
          strokeDashoffset={outerOffset}
          transform="rotate(-90 50 50)"
          opacity="0.85"
        />

        {ticks.map((i) => {
          const deg = isLarge ? i * 6 : i * 30;
          const isHour = isLarge ? i % 5 === 0 : true;
          const isCardinal = isLarge ? i % 15 === 0 : i % 3 === 0;
          return (
            <line
              key={i}
              x1="50"
              y1={isCardinal ? 9.5 : isHour ? 11.5 : 12.5}
              x2="50"
              y2={isCardinal ? 17.5 : isHour ? 15.5 : 14.5}
              stroke={
                isCardinal
                  ? 'rgba(255,255,255,0.95)'
                  : isHour
                    ? 'rgba(255,255,255,0.52)'
                    : 'rgba(255,255,255,0.22)'
              }
              strokeWidth={isCardinal ? 2.1 : isHour ? 1.3 : 0.8}
              strokeLinecap="round"
              transform={`rotate(${deg} 50 50)`}
            />
          );
        })}

        {isLarge && dayShort && dayNumber && (
          <g>
            <rect
              x="61"
              y="44"
              width="21"
              height="12"
              rx="3"
              fill="rgba(5, 8, 18, 0.45)"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="0.7"
            />
            <text
              x="71.5"
              y="52"
              textAnchor="middle"
              fill="rgba(241,245,249,0.92)"
              fontSize="5.4"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
            >
              {dayShort} {dayNumber}
            </text>
          </g>
        )}

        <line
          x1="50"
          y1="52"
          x2="50"
          y2="29"
          stroke="rgba(255,255,255,0.95)"
          strokeWidth={isLarge ? 3.0 : 3.2}
          strokeLinecap="round"
          transform={`rotate(${hourDeg} 50 50)`}
        />
        <line
          x1="50"
          y1="53"
          x2="50"
          y2="19.5"
          stroke="rgba(255,255,255,0.88)"
          strokeWidth={isLarge ? 2.0 : 2.2}
          strokeLinecap="round"
          transform={`rotate(${minuteDeg} 50 50)`}
        />
        <line
          x1="50"
          y1="59"
          x2="50"
          y2="16"
          stroke={accentHex}
          strokeWidth="1.4"
          strokeLinecap="round"
          transform={`rotate(${secondDeg} 50 50)`}
        />
        <circle cx="50" cy="50" r="3.4" fill={accentHex} />
        <circle cx="50" cy="50" r="1.4" fill="#ffffff" />
      </svg>
    </div>
  );
}

function RadialOrbitClock({
  clock,
  showSeconds,
  accentHex,
}: {
  clock: ClockParts;
  showSeconds: boolean;
  accentHex: string;
}) {
  const { hourProgress, minuteProgress, secondProgress } = computeRadialOrbitProgress(
    Number(clock.hours),
    Number(clock.minutes),
    Number(clock.seconds),
  );

  const rings = [
    { r: 78, progress: hourProgress, stroke: 'rgba(255,255,255,0.85)', width: 3.2 },
    { r: 68, progress: minuteProgress, stroke: 'rgba(186,230,253,0.78)', width: 2.6 },
    { r: 58, progress: secondProgress, stroke: accentHex, width: 2.4 },
  ];

  const secAngle = secondProgress * 2 * Math.PI - Math.PI / 2;
  const secDotX = 90 + 58 * Math.cos(secAngle);
  const secDotY = 90 + 58 * Math.sin(secAngle);

  return (
    <div className="glass-search relative flex h-[176px] w-[176px] items-center justify-center rounded-full shadow-[0_20px_48px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-[1.03] sm:h-[196px] sm:w-[196px]">
      <svg viewBox="0 0 180 180" className="absolute inset-0 h-full w-full" aria-hidden="true">
        {rings.map((ring, idx) => {
          const c = 2 * Math.PI * ring.r;
          const offset = c * (1 - ring.progress);
          return (
            <g key={idx}>
              <circle
                cx="90"
                cy="90"
                r={ring.r}
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth={ring.width}
              />
              <circle
                cx="90"
                cy="90"
                r={ring.r}
                fill="none"
                stroke={ring.stroke}
                strokeWidth={ring.width}
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={offset}
                transform="rotate(-90 90 90)"
                className="transition-[stroke-dashoffset] duration-300 ease-out"
              />
            </g>
          );
        })}
        <circle cx={secDotX} cy={secDotY} r="3.4" fill="#ffffff" />
      </svg>

      <div className="relative z-10 flex flex-col items-center">
        <time
          className="font-display text-3xl font-semibold leading-none tracking-[-0.03em] text-white tabular-nums sm:text-4xl"
          dateTime={`${clock.hours}:${clock.minutes}:${clock.seconds} ${clock.period}`}
        >
          {clock.hours}:{clock.minutes}
        </time>
        <div className="mt-1.5 flex items-center gap-1.5 font-mono text-[11px] font-medium tabular-nums">
          <span style={{ color: accentHex }}>{clock.period}</span>
          {showSeconds && (
            <>
              <span className="text-white/30" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-300/85">{clock.seconds}s</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function ClockHero({
  clock,
  clockStyle,
  showSeconds,
  activeMode,
  theme: customTheme,
  focusMode,
}: ClockHeroProps) {
  const theme = customTheme ?? MODE_THEMES[activeMode];
  const isDarkAccent = isDarkAccentColor(theme.accentHex);
  const darkTextHalo = isDarkAccent
    ? '0 0 6px rgba(255, 255, 255, 0.55), 0 0 1.5px rgba(255, 255, 255, 0.72)'
    : undefined;
  const hoursNum = Number(clock.hours);
  const minutesNum = Number(clock.minutes);
  const secondsNum = Number(clock.seconds);

  const angles = computeClockAngles(hoursNum, minutesNum, secondsNum);
  const words = formatTimeInWords(hoursNum, minutesNum);

  const dayShort = clock.dayName.slice(0, 3).toUpperCase();
  const dayMatch = /\b(\d{1,2})\b/.exec(clock.fullDate);
  const dayNumber = dayMatch ? dayMatch[1] : '';

  return (
    <section
      aria-label="Current time and date"
      data-clock-style={clockStyle}
      className="flex flex-col items-center text-center select-none"
    >
      <div className="relative flex flex-col items-center px-2 py-1">
        {/* 1. FLIP GLASS */}
        {clockStyle === 'flip-glass' && (
          <div className="flex items-center justify-center gap-2.5 sm:gap-3.5">
            <time
              className="flex items-center gap-2.5 sm:gap-3.5"
              dateTime={`${clock.hours}:${clock.minutes}:${clock.seconds} ${clock.period}`}
            >
              <FlipGlassCard value={clock.hours} accentHex={theme.accentHex} />
              <div
                aria-hidden="true"
                className="flex flex-col items-center justify-center gap-2.5 px-0.5 sm:gap-3"
              >
                <span
                  className="h-2 w-2 rounded-full transition-opacity duration-500 sm:h-2.5 sm:w-2.5"
                  style={{
                    backgroundColor: theme.accentHex,
                    boxShadow: `0 0 12px ${theme.accentHex}`,
                    opacity: secondsNum % 2 === 0 ? 0.95 : 0.45,
                  }}
                />
                <span
                  className="h-2 w-2 rounded-full transition-opacity duration-500 sm:h-2.5 sm:w-2.5"
                  style={{
                    backgroundColor: theme.accentHex,
                    boxShadow: `0 0 12px ${theme.accentHex}`,
                    opacity: secondsNum % 2 === 0 ? 0.95 : 0.45,
                  }}
                />
              </div>
              <FlipGlassCard value={clock.minutes} accentHex={theme.accentHex} />
            </time>

            <div className="ml-0.5 flex flex-col items-center justify-center gap-1.5 sm:ml-1.5 sm:gap-2">
              {showSeconds && (
                <OrbitalSecondsDial
                  seconds={clock.seconds}
                  secondProgress={angles.secondProgress}
                  accentHex={theme.accentHex}
                />
              )}
              <span
                className="glass-search rounded-full px-2.5 py-0.5 font-display text-[11px] font-semibold tracking-[0.12em] uppercase sm:text-xs"
                style={{
                  color: theme.accentHex,
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.44), rgba(255,255,255,0.24))',
                  textShadow: isDarkAccent
                    ? darkTextHalo
                    : '0 1px 2px rgba(0, 0, 0, 0.42)',
                }}
              >
                {clock.period}
              </span>
            </div>
          </div>
        )}

        {/* 2. CHRONOGRAPH (ORBITAL ANALOG + DIGITAL) */}
        {clockStyle === 'orbital-analog' && (
          <div className="flex items-center justify-center gap-5 sm:gap-7">
            <ChronographDial
              hourDeg={angles.hourDeg}
              minuteDeg={angles.minuteDeg}
              secondDeg={angles.secondDeg}
              secondProgress={angles.secondProgress}
              accentHex={theme.accentHex}
            />
            <div className="flex flex-col items-start text-left">
              <div className="flex items-baseline gap-2">
                <time
                  className="font-display text-5xl font-semibold leading-none tracking-[-0.03em] text-white/95 tabular-nums drop-shadow-[0_6px_26px_rgba(0,0,0,0.5)] sm:text-6xl md:text-[4.6rem]"
                  dateTime={`${clock.hours}:${clock.minutes}:${clock.seconds} ${clock.period}`}
                >
                  <span>{clock.hours}</span>
                  <span className="mx-0.5 opacity-60">:</span>
                  <span>{clock.minutes}</span>
                </time>
                <span
                  className="font-display text-lg font-semibold tracking-[0.08em] sm:text-xl"
                  style={{ color: theme.accentHex }}
                >
                  {clock.period}
                </span>
              </div>
              {showSeconds && (
                <div className="mt-2 flex items-center gap-2 font-mono text-xs tracking-wider text-slate-300/80 tabular-nums">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: theme.accentHex,
                      boxShadow: `0 0 8px ${theme.accentHex}`,
                    }}
                  />
                  <span>{clock.seconds}s</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. LUMINOUS SWEEP */}
        {clockStyle === 'editorial-sweep' && (
          <div className="flex flex-col items-center">
            <div className="flex items-baseline justify-center gap-2.5 sm:gap-3.5">
              <time
                className="bg-gradient-to-b from-white via-white/95 to-white/65 bg-clip-text font-display text-6xl font-semibold leading-none tracking-[-0.04em] text-transparent tabular-nums drop-shadow-[0_10px_30px_rgba(0,0,0,0.48)] sm:text-7xl md:text-[5.8rem]"
                dateTime={`${clock.hours}:${clock.minutes}:${clock.seconds} ${clock.period}`}
              >
                <span>{clock.hours}</span>
                <span className="mx-0.5 text-white/55">:</span>
                <span>{clock.minutes}</span>
              </time>
              <div className="flex flex-col items-start leading-tight">
                <span
                  className="font-display text-base font-semibold tracking-[0.09em] sm:text-xl"
                  style={{ color: theme.accentHex }}
                >
                  {clock.period}
                </span>
                {showSeconds && (
                  <span className="font-mono text-sm font-medium text-slate-200/75 tabular-nums sm:text-base">
                    {clock.seconds}
                  </span>
                )}
              </div>
            </div>
            <div
              aria-hidden="true"
              className="relative mt-3.5 h-[3px] w-56 overflow-visible rounded-full bg-white/15 sm:w-72"
            >
              <div
                className="h-full rounded-full transition-[width] duration-300 ease-out"
                style={{
                  width: `${Math.max(2, angles.secondProgress * 100)}%`,
                  background: `linear-gradient(90deg, rgba(255,255,255,0.35), ${theme.accentHex})`,
                  boxShadow: `0 0 12px ${theme.accentHex}`,
                }}
              />
              <span
                className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white transition-[left] duration-300 ease-out"
                style={{
                  left: `${Math.max(2, angles.secondProgress * 100)}%`,
                  boxShadow: `0 0 10px ${theme.accentHex}`,
                }}
              />
            </div>
          </div>
        )}

        {/* 4. CLASSIC MINIMAL (ORIGINAL CLOCK DESIGN RESTORED) */}
        {clockStyle === 'classic-minimal' && (
          <div className="flex items-baseline justify-center gap-2 sm:gap-3">
            <time
              className="font-display text-6xl font-light tracking-[-0.03em] text-white/95 tabular-nums drop-shadow-[0_6px_28px_rgba(0,0,0,0.55)] sm:text-7xl md:text-[5.5rem] md:leading-none"
              dateTime={`${clock.hours}:${clock.minutes}:${clock.seconds} ${clock.period}`}
            >
              <span>{clock.hours}</span>
              <span className="mx-0.5 opacity-70">:</span>
              <span>{clock.minutes}</span>
              {showSeconds && (
                <span className="ml-1.5 text-2xl font-light text-slate-300/75 sm:text-3xl md:text-4xl">
                  {clock.seconds}
                </span>
              )}
            </time>
            <span
              className="font-display text-lg font-medium tracking-[0.06em] sm:text-xl md:text-2xl"
              style={{
                color: theme.accentHex,
                textShadow: darkTextHalo,
              }}
            >
              {clock.period}
            </span>
          </div>
        )}

        {/* 5. MINIMALIST ANALOG (FULL TIMEPIECE) */}
        {clockStyle === 'pure-analog' && (
          <div className="flex flex-col items-center">
            <ChronographDial
              hourDeg={angles.hourDeg}
              minuteDeg={angles.minuteDeg}
              secondDeg={angles.secondDeg}
              secondProgress={angles.secondProgress}
              accentHex={theme.accentHex}
              size="lg"
              dayShort={dayShort}
              dayNumber={dayNumber}
            />
          </div>
        )}

        {/* 6. RETRO MONO LED */}
        {clockStyle === 'neon-pulse' && (
          <div className="glass-search relative flex flex-col items-center rounded-[26px] px-7 py-4 shadow-[0_20px_50px_rgba(0,0,0,0.5)] sm:px-9 sm:py-5">
            <div className="flex items-baseline gap-2.5">
              <time
                className="font-mono text-5xl font-semibold tracking-[0.06em] text-white tabular-nums sm:text-6xl md:text-[4.4rem]"
                style={{
                  textShadow: `0 0 24px ${theme.accentGlowRgba}, 0 0 8px rgba(255,255,255,0.28)`,
                }}
                dateTime={`${clock.hours}:${clock.minutes}:${clock.seconds} ${clock.period}`}
              >
                <span>{clock.hours.padStart(2, '0')}</span>
                <span
                  className="mx-1 transition-opacity duration-300"
                  style={{
                    color: theme.accentHex,
                    opacity: secondsNum % 2 === 0 ? 1 : 0.3,
                  }}
                >
                  :
                </span>
                <span>{clock.minutes}</span>
                {showSeconds && (
                  <span
                    className="ml-2 text-2xl font-medium sm:text-3xl"
                    style={{ color: theme.accentHex }}
                  >
                    {clock.seconds}
                  </span>
                )}
              </time>
              <span
                className="font-mono text-xs font-semibold tracking-[0.16em]"
                style={{ color: theme.accentHex }}
              >
                {clock.period}
              </span>
            </div>
            {/* 12 LED tick pips */}
            <div aria-hidden="true" className="mt-3 flex items-center gap-1.5">
              {Array.from({ length: 12 }, (_, idx) => {
                const active = Math.floor(secondsNum / 5) >= idx;
                return (
                  <span
                    key={idx}
                    className="h-1 w-3.5 rounded-full transition-colors duration-200"
                    style={{
                      backgroundColor: active ? theme.accentHex : 'rgba(255,255,255,0.14)',
                      boxShadow: active ? `0 0 8px ${theme.accentHex}` : undefined,
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* 7. STACKED POSTER */}
        {clockStyle === 'stacked-bold' && (
          <div className="flex items-center justify-center gap-4 sm:gap-5">
            <time
              className="flex flex-col items-end font-display text-[3.5rem] font-bold leading-[0.86] tracking-[-0.05em] tabular-nums drop-shadow-[0_10px_28px_rgba(0,0,0,0.5)] sm:text-[4.3rem] md:text-[4.9rem]"
              dateTime={`${clock.hours}:${clock.minutes}:${clock.seconds} ${clock.period}`}
            >
              <span className="text-white/95">{clock.hours.padStart(2, '0')}</span>
              <span style={{ color: theme.accentHex }}>{clock.minutes}</span>
            </time>
            <div className="flex h-[96px] flex-col items-start justify-between border-l border-white/20 pl-3.5 text-left sm:h-[116px] md:h-[128px]">
              <span
                className="font-display text-sm font-semibold tracking-[0.14em] sm:text-base"
                style={{ color: theme.accentHex }}
              >
                {clock.period}
              </span>
              {showSeconds && (
                <div className="flex flex-col items-start">
                  <span className="text-[10px] tracking-[0.1em] text-slate-300/65 uppercase">
                    SEC
                  </span>
                  <span className="font-mono text-xl font-medium leading-none text-white/90 tabular-nums sm:text-2xl">
                    {clock.seconds}
                  </span>
                </div>
              )}
              <span className="font-mono text-[11px] tracking-[0.08em] text-slate-300/75">
                {dayShort} {dayNumber}
              </span>
            </div>
          </div>
        )}

        {/* 8. WORD CLOCK */}
        {clockStyle === 'word-clock' && (
          <div className="flex max-w-xl flex-col items-center px-2">
            <div className="font-display text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-balance drop-shadow-[0_8px_28px_rgba(0,0,0,0.55)] sm:text-5xl md:text-[3.6rem]">
              <span className="text-white/95">{words.headline} </span>
              <span style={{ color: theme.accentHex }}>{words.accentWord}</span>
            </div>
            <time
              className="mt-2.5 font-mono text-xs font-medium tracking-[0.12em] text-slate-300/80 tabular-nums sm:text-sm"
              dateTime={`${clock.hours}:${clock.minutes}:${clock.seconds} ${clock.period}`}
            >
              {clock.hours}:{clock.minutes}
              {showSeconds ? `:${clock.seconds}` : ''}{' '}
              <span style={{ color: theme.accentHex }}>{clock.period}</span>
            </time>
          </div>
        )}

        {/* 9. RADIAL ORBIT */}
        {clockStyle === 'radial-orbit' && (
          <RadialOrbitClock clock={clock} showSeconds={showSeconds} accentHex={theme.accentHex} />
        )}

        {/* 10. DAYLIGHT ARC */}
        {clockStyle === 'day-arc' && (() => {
          const hour24 =
            clock.period === 'PM'
              ? hoursNum === 12
                ? 12
                : hoursNum + 12
              : hoursNum === 12
                ? 0
                : hoursNum;
          const dayProgress = Math.min(1, Math.max(0, (hour24 * 60 + minutesNum) / 1440));
          const pct = Math.round(dayProgress * 100);
          return (
            <div className="glass-search flex w-[280px] flex-col items-center rounded-[26px] px-6 py-4 shadow-[0_18px_44px_rgba(0,0,0,0.45)] sm:w-[340px] sm:px-7 sm:py-5">
              <div className="flex w-full items-baseline justify-between">
                <time
                  className="font-display text-4xl font-semibold leading-none tracking-[-0.03em] text-white tabular-nums sm:text-5xl"
                  dateTime={`${clock.hours}:${clock.minutes}:${clock.seconds} ${clock.period}`}
                >
                  {clock.hours}:{clock.minutes}
                  {showSeconds && (
                    <span className="ml-1.5 font-mono text-lg font-normal text-slate-300/75 sm:text-xl">
                      {clock.seconds}
                    </span>
                  )}
                </time>
                <span
                  className="font-display text-sm font-semibold tracking-[0.1em] sm:text-base"
                  style={{ color: theme.accentHex }}
                >
                  {clock.period}
                </span>
              </div>

              <div className="mt-3.5 w-full">
                <div className="relative h-1.5 w-full rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(3, pct)}%`,
                      background: `linear-gradient(90deg, rgba(255,255,255,0.4), ${theme.accentHex})`,
                    }}
                  />
                  <span
                    className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
                    style={{
                      left: `${Math.max(3, pct)}%`,
                      backgroundColor: theme.accentHex,
                      boxShadow: `0 0 10px ${theme.accentHex}`,
                    }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-slate-300/75 tabular-nums">
                  <span>00:00</span>
                  <span>{pct}% of day</span>
                  <span>24:00</span>
                </div>
              </div>
            </div>
          );
        })()}

      </div>

      {/* Stylized Geometric Day & Refined Date */}
      <div
        data-testid="clock-date-row"
        className="mt-4 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 drop-shadow-[0_2px_12px_rgba(0,0,0,0.68)]"
      >
        <AnuratiDayWordmark dayName={clock.dayName} />
        <span
          aria-hidden="true"
          className="h-3.5 w-px rounded-full"
          style={{
            background: isDarkAccent
              ? 'linear-gradient(to bottom, transparent, rgba(255,255,255,0.48), transparent)'
              : `linear-gradient(to bottom, transparent, ${theme.accentHex}aa, transparent)`,
          }}
        />
        <time
          dateTime={clock.fullDate}
          className="inline-flex items-center gap-1.5 font-display text-[11px] font-medium tracking-[0.2em] uppercase text-slate-100/85 tabular-nums sm:text-xs"
        >
          <span>{clock.monthShort}</span>
          <span
            className="rounded-full px-1.5 py-0.5 font-semibold tracking-[0.1em]"
            style={{
              color: theme.accentHex,
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.44), rgba(255,255,255,0.24))',
              textShadow: isDarkAccent ? undefined : '0 1px 2px rgba(0, 0, 0, 0.42)',
            }}
          >
            {clock.dayPadded}
          </span>
          <span className="text-white/35" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-200/75">{clock.year}</span>
        </time>
      </div>
    </section>
  );
}
