export type RobotIdleAction = 'blink' | 'wave' | 'look';

export interface RobotPatrolPlan {
  targetX: number;
  speedPxPerSec: number;
  facing: 1 | -1;
}

export interface RobotPausePlan {
  durationMs: number;
  action: RobotIdleAction;
}

/**
 * Picks a new random horizontal target along the top edge of the box.
 * Frequently sends the robot across toward the opposite side while also
 * allowing natural mid-box stops.
 */
export function pickNextRobotTarget(
  currentX: number,
  minX: number,
  maxX: number,
  rng: () => number = Math.random,
): RobotPatrolPlan {
  const safeMax = Math.max(minX, maxX);
  const span = safeMax - minX;
  if (span <= 2) {
    return { targetX: minX, speedPxPerSec: 54, facing: 1 };
  }

  // 55% chance to head toward the opposite half so the robot travels end-to-end naturally
  const mid = minX + span * 0.5;
  let candidate: number;
  if (rng() < 0.55) {
    const goRight = currentX <= mid;
    candidate = goRight
      ? mid + rng() * (safeMax - mid)
      : minX + rng() * (mid - minX);
  } else {
    candidate = minX + rng() * span;
  }

  // Ensure a noticeable walk distance (at least 22% of the bar width)
  const minDelta = span * 0.22;
  if (Math.abs(candidate - currentX) < minDelta) {
    candidate =
      currentX + minDelta <= safeMax
        ? Math.min(safeMax, currentX + minDelta + rng() * (span * 0.25))
        : Math.max(minX, currentX - minDelta - rng() * (span * 0.25));
  }

  const targetX = Math.max(minX, Math.min(safeMax, candidate));
  const speedPxPerSec = 44 + rng() * 32; // 44–76 px/sec gentle stroll
  const facing: 1 | -1 = targetX >= currentX ? 1 : -1;

  return {
    targetX,
    speedPxPerSec,
    facing,
  };
}

/**
 * Picks a random pause duration and cute idle action when the robot stops.
 */
export function pickNextRobotPause(
  rng: () => number = Math.random,
): RobotPausePlan {
  const durationMs = Math.round(900 + rng() * 1900); // 0.9s to 2.8s random stop
  const roll = rng();
  const action: RobotIdleAction =
    roll < 0.38 ? 'wave' : roll < 0.72 ? 'blink' : 'look';
  return { durationMs, action };
}
