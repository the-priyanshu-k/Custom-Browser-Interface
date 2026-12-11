import { useEffect, useRef, useState } from 'react';
import {
  pickNextRobotPause,
  pickNextRobotTarget,
  type RobotIdleAction,
} from '../utils/robotPatrol';

interface CuteWalkingRobotProps {
  accentHex: string;
}

const ROBOT_WIDTH = 30;
const EDGE_PADDING = 16;

export function CuteWalkingRobot({ accentHex }: CuteWalkingRobotProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const walkerRef = useRef<HTMLDivElement>(null);
  const leftLegRef = useRef<SVGRectElement>(null);
  const rightLegRef = useRef<SVGRectElement>(null);
  const bodyGroupRef = useRef<SVGGElement>(null);

  const [mode, setMode] = useState<'walking' | 'stopped'>('walking');
  const [idleAction, setIdleAction] = useState<RobotIdleAction>('blink');
  const [facing, setFacing] = useState<1 | -1>(1);
  const [eyesClosed, setEyesClosed] = useState(false);

  // Subtle periodic blink when alive
  useEffect(() => {
    let blinkTimeout: number | undefined;
    const scheduleBlink = () => {
      const wait = 2100 + Math.random() * 2400;
      blinkTimeout = window.setTimeout(() => {
        setEyesClosed(true);
        window.setTimeout(() => {
          setEyesClosed(false);
          scheduleBlink();
        }, 140);
      }, wait);
    };
    scheduleBlink();
    return () => {
      if (blinkTimeout !== undefined) window.clearTimeout(blinkTimeout);
    };
  }, []);

  // Autonomous random walking + random stopping animation loop
  useEffect(() => {
    const trackEl = trackRef.current;
    const walkerEl = walkerRef.current;
    if (!trackEl || !walkerEl) return;

    const getBounds = () => {
      const width = trackEl.clientWidth || 320;
      return {
        minX: EDGE_PADDING,
        maxX: Math.max(EDGE_PADDING, width - ROBOT_WIDTH - EDGE_PADDING),
      };
    };

    const initialBounds = getBounds();
    let currentX = initialBounds.minX + 10;
    walkerEl.style.transform = `translate3d(${currentX.toFixed(1)}px, 0px, 0)`;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setMode('stopped');
      setIdleAction('wave');
      return;
    }

    let state: 'walking' | 'stopped' = 'walking';
    let plan = pickNextRobotTarget(currentX, initialBounds.minX, initialBounds.maxX);
    let pauseUntil = 0;
    let walkPhase = 0;
    let lastTime = performance.now();
    let rafId = 0;

    setMode('walking');
    setFacing(plan.facing);

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const { minX, maxX } = getBounds();

      if (state === 'walking') {
        const diff = plan.targetX - currentX;
        const stepDist = plan.speedPxPerSec * dt;

        // Occasional spontaneous mid-walk pause for extra randomness (~0.35% per frame)
        const spontaneousStop =
          Math.abs(diff) > 36 && Math.random() < 0.0035;

        if (Math.abs(diff) <= stepDist || spontaneousStop) {
          if (!spontaneousStop) {
            currentX = plan.targetX;
          }
          const pause = pickNextRobotPause();
          state = 'stopped';
          pauseUntil = now + pause.durationMs;
          setMode('stopped');
          setIdleAction(pause.action);

          // Settle feet and body when stopped
          walkerEl.style.transform = `translate3d(${currentX.toFixed(1)}px, 0px, 0)`;
          if (leftLegRef.current) leftLegRef.current.setAttribute('y', '25');
          if (rightLegRef.current) rightLegRef.current.setAttribute('y', '25');
          if (bodyGroupRef.current) bodyGroupRef.current.setAttribute('transform', 'translate(0 0)');
        } else {
          currentX += Math.sign(diff) * stepDist;
          currentX = Math.max(minX, Math.min(maxX, currentX));
          walkPhase += dt * (plan.speedPxPerSec * 0.24);

          const bobY = -Math.abs(Math.sin(walkPhase)) * 2.1;
          const leftLift = Math.max(0, Math.sin(walkPhase)) * 2.1;
          const rightLift = Math.max(0, -Math.sin(walkPhase)) * 2.1;
          const tilt = Math.sin(walkPhase) * 2.6;

          walkerEl.style.transform = `translate3d(${currentX.toFixed(1)}px, ${bobY.toFixed(2)}px, 0)`;
          walkerEl.dataset.robotX = String(Math.round(currentX));
          if (leftLegRef.current) leftLegRef.current.setAttribute('y', (25 - leftLift).toFixed(2));
          if (rightLegRef.current) rightLegRef.current.setAttribute('y', (25 - rightLift).toFixed(2));
          if (bodyGroupRef.current) {
            bodyGroupRef.current.setAttribute('transform', `rotate(${tilt.toFixed(2)} 15 18)`);
          }
        }
      } else if (now >= pauseUntil) {
        plan = pickNextRobotTarget(currentX, minX, maxX);
        state = 'walking';
        setMode('walking');
        setFacing(plan.facing);
      }

      rafId = window.requestAnimationFrame(step);
    };

    walkerEl.dataset.robotX = String(Math.round(currentX));
    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  const isWaving = mode === 'stopped' && idleAction === 'wave';
  const isLooking = mode === 'stopped' && idleAction === 'look';

  return (
    <div
      ref={trackRef}
      aria-hidden="true"
      data-testid="cute-ai-robot-track"
      className="pointer-events-none absolute -top-[30px] right-0 left-0 h-[31px] overflow-visible"
    >
      <div
        ref={walkerRef}
        data-testid="cute-ai-robot"
        data-robot-state={mode}
        className="absolute bottom-0 left-0 h-[31px] w-[30px] will-change-transform"
      >
        <svg
          width="30"
          height="31"
          viewBox="0 0 30 31"
          fill="none"
          className="overflow-visible drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]"
          style={{
            transform: `scaleX(${facing})`,
            transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Soft ground shadow right on top of the glass box rim */}
          <ellipse cx="15" cy="29.8" rx="7.5" ry="1.6" fill="rgba(0,0,0,0.34)" />

          {/* Tiny alternating walking feet */}
          <rect
            ref={leftLegRef}
            x="9.4"
            y="25"
            width="4.2"
            height="4.4"
            rx="2.1"
            fill="#CBD5E1"
          />
          <rect
            ref={rightLegRef}
            x="16.4"
            y="25"
            width="4.2"
            height="4.4"
            rx="2.1"
            fill="#E2E8F0"
          />

          <g ref={bodyGroupRef}>
            {/* Left arm */}
            <rect
              x="4.2"
              y="17.8"
              width="3.2"
              height="6.2"
              rx="1.6"
              fill="#CBD5E1"
              transform={mode === 'walking' ? 'rotate(12 5.8 18.5)' : undefined}
            />

            {/* Right arm (waves happily during wave pause) */}
            <rect
              x="22.6"
              y={isWaving ? '13.4' : '17.8'}
              width="3.2"
              height="6.2"
              rx="1.6"
              fill="#F1F5F9"
              transform={
                isWaving
                  ? 'rotate(-36 24.2 18.5)'
                  : mode === 'walking'
                    ? 'rotate(-12 24.2 18.5)'
                    : undefined
              }
            />

            {/* Compact glossy rounded torso */}
            <rect
              x="7.5"
              y="16.4"
              width="15"
              height="9.4"
              rx="4.2"
              fill="#E2E8F0"
              stroke="rgba(255,255,255,0.65)"
              strokeWidth="0.7"
            />
            {/* Tiny glowing chest core */}
            <circle cx="15" cy="21" r="2.1" fill={accentHex} fillOpacity="0.92" />
            <circle cx="15" cy="21" r="0.85" fill="#FFFFFF" />

            {/* Antenna + glowing orb */}
            <line
              x1="15"
              y1="5.6"
              x2="15"
              y2="2.5"
              stroke="#CBD5E1"
              strokeWidth="1.35"
              strokeLinecap="round"
            />
            <circle cx="15" cy="2.1" r="1.9" fill={accentHex} />
            <circle cx="14.5" cy="1.6" r="0.6" fill="#FFFFFF" />

            {/* Cute rounded robot head */}
            <g transform={isLooking ? 'rotate(-7 15 11)' : undefined}>
              <rect
                x="5.6"
                y="5.4"
                width="18.8"
                height="11.6"
                rx="5.4"
                fill="#F8FAFC"
                stroke="rgba(255,255,255,0.8)"
                strokeWidth="0.75"
              />
              {/* Dark glossy face visor */}
              <rect x="7.8" y="7.5" width="14.4" height="7.4" rx="3.4" fill="#0F172A" />

              {/* Cute expressive eyes */}
              {eyesClosed ? (
                <>
                  <path
                    d="M10.4 11.4c.7-.6 1.5-.6 2.2 0"
                    stroke={accentHex}
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M17.4 11.4c.7-.6 1.5-.6 2.2 0"
                    stroke={accentHex}
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                </>
              ) : isWaving ? (
                <>
                  {/* Happy curved smiling eyes when waving */}
                  <path
                    d="M10.3 11.7c.7-1.1 1.6-1.1 2.3 0"
                    stroke={accentHex}
                    strokeWidth="1.45"
                    strokeLinecap="round"
                  />
                  <path
                    d="M17.4 11.7c.7-1.1 1.6-1.1 2.3 0"
                    stroke={accentHex}
                    strokeWidth="1.45"
                    strokeLinecap="round"
                  />
                </>
              ) : (
                <>
                  <circle cx={isLooking ? '12.2' : '11.6'} cy="11.1" r="1.55" fill={accentHex} />
                  <circle cx={isLooking ? '18.9' : '18.4'} cy="11.1" r="1.55" fill={accentHex} />
                  <circle cx={isLooking ? '12.6' : '12.0'} cy="10.6" r="0.45" fill="#FFFFFF" />
                  <circle cx={isLooking ? '19.3' : '18.8'} cy="10.6" r="0.45" fill="#FFFFFF" />
                </>
              )}

              {/* Subtle rosy blush cheeks */}
              <circle cx="9.2" cy="13.2" r="0.75" fill="#FDA4AF" fillOpacity="0.65" />
              <circle cx="20.8" cy="13.2" r="0.75" fill="#FDA4AF" fillOpacity="0.65" />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
