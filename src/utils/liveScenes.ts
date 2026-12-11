import type { BackgroundSettings, LiveSceneId, WorkspaceMode } from '../types/dashboard';

export interface WindSample {
  /** Primary signed horizontal wind bend strength (typically -0.15 to +1.35) */
  force: number;
  /** Rapid fine leaf flutter oscillation (-1 to +1) */
  flutter: number;
  /** Gust intensity from 0 to 1 for drifting leaves and breeze ribbons */
  gustIntensity: number;
}

export interface TreeBranchNode {
  id: number;
  parentId: number | null;
  depth: number;
  /** Relative length as fraction of tree height */
  length: number;
  /** Base angle in radians relative to vertical (-PI/2 is straight up) */
  baseAngle: number;
  /** Thickness in px at reference height 900 */
  thickness: number;
  /** How much wind bends this branch (0 at trunk base, higher at twigs) */
  flexibility: number;
  /** Phase offset in radians so branches sway organically out of sync */
  phaseOffset: number;
  /** Slight organic curve bend */
  curvature: number;
  /** Whether a foliage cluster sits at the tip of this branch */
  hasCanopy: boolean;
  /** Canopy cluster radius relative to tree height */
  canopyRadius: number;
  /** Canopy tone layer: 0 = deep shadow, 1 = mid silhouette, 2 = warm rim-lit */
  canopyLayer: 0 | 1 | 2;
}

export interface LiveSceneMeta {
  id: LiveSceneId;
  name: string;
  subtitle: string;
  recommendedMode: WorkspaceMode;
  previewGradient: string;
  accentDot: string;
}

export const LIVE_SCENES: LiveSceneMeta[] = [
  {
    id: 'evening-tree',
    name: 'Evening Breeze',
    subtitle: 'Calm twilight sky & swaying tree',
    recommendedMode: 'working',
    previewGradient:
      'linear-gradient(180deg, #0b132b 0%, #24294f 48%, #7c4957 78%, #d6855c 100%)',
    accentDot: '#f59e0b',
  },
  {
    id: 'gaming-arena',
    name: 'Cyber Horizon',
    subtitle: 'Live neon grid & kinetic light streams',
    recommendedMode: 'gaming',
    previewGradient:
      'linear-gradient(180deg, #060918 0%, #15143b 52%, #311d6b 78%, #0f172a 100%)',
    accentDot: '#818cf8',
  },
  {
    id: 'chill-lofi',
    name: 'Moonlit Lanterns',
    subtitle: 'Rippling night water & drifting lanterns',
    recommendedMode: 'chill',
    previewGradient:
      'linear-gradient(180deg, #040c1a 0%, #0d213d 52%, #133b5c 76%, #071426 100%)',
    accentDot: '#38bdf8',
  },
];

export const DEFAULT_LIVE_SCENE_BY_MODE: Record<WorkspaceMode, LiveSceneId> = {
  working: 'evening-tree',
  gaming: 'gaming-arena',
  chill: 'chill-lofi',
};

export function isValidLiveSceneId(value: unknown): value is LiveSceneId {
  return value === 'evening-tree' || value === 'gaming-arena' || value === 'chill-lofi';
}

export function resolveLiveSceneId(
  background: Pick<BackgroundSettings, 'liveSceneId'>,
  activeMode: WorkspaceMode,
): LiveSceneId {
  if (isValidLiveSceneId(background.liveSceneId)) {
    return background.liveSceneId;
  }
  return DEFAULT_LIVE_SCENE_BY_MODE[activeMode];
}

/** Deterministic PRNG (Mulberry32) so procedural landscapes stay stable across resizes */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Computes layered evening breeze physics at time `timeSec`.
 * Combines a steady gentle evening breeze, slow rolling gusts, and fine leaf flutter.
 */
export function computeWindGust(timeSec: number): WindSample {
  const slowWave = Math.sin(timeSec * 0.55) * 0.34;
  const mediumWave = Math.sin(timeSec * 1.18 + 0.9) * 0.22;
  const gustEnvelope = Math.pow(0.5 + 0.5 * Math.sin(timeSec * 0.28 - 0.6), 2.2);
  const gustSurge = gustEnvelope * 0.58 * (0.65 + 0.35 * Math.sin(timeSec * 1.9));

  // Prevailing gentle breeze pushing slightly left-to-right (or softly swaying)
  const force = 0.24 + slowWave + mediumWave + gustSurge;
  const flutter =
    Math.sin(timeSec * 4.2) * 0.6 + Math.sin(timeSec * 6.7 + 1.4) * 0.4;
  const gustIntensity = Math.max(0, Math.min(1, 0.2 + gustEnvelope * 0.8));

  return {
    force,
    flutter,
    gustIntensity,
  };
}

/**
 * Generates an organic, painterly silhouette tree skeleton for the calm evening scene.
 * Pure & deterministic so it can be unit-tested and rendered smoothly at any viewport size.
 */
export function generateEveningTree(seed = 4207): TreeBranchNode[] {
  const rand = createSeededRandom(seed);
  const nodes: TreeBranchNode[] = [];
  let nextId = 1;

  const pushBranch = (
    parentId: number | null,
    depth: number,
    length: number,
    baseAngle: number,
    thickness: number,
    curvature: number,
  ): number => {
    const id = nextId++;
    const flexibility =
      depth === 0 ? 0.035 : Math.min(1, 0.08 + Math.pow(depth / 4, 1.45) * 0.92);
    const hasCanopy = depth >= 2;
    const canopyRadius =
      depth === 2
        ? 0.068 + rand() * 0.028
        : depth === 3
          ? 0.055 + rand() * 0.025
          : 0.038 + rand() * 0.02;
    const canopyLayer: 0 | 1 | 2 =
      depth === 2 ? 0 : rand() > 0.48 ? 2 : 1;

    nodes.push({
      id,
      parentId,
      depth,
      length,
      baseAngle,
      thickness,
      flexibility,
      phaseOffset: rand() * Math.PI * 2,
      curvature,
      hasCanopy,
      canopyRadius,
      canopyLayer,
    });
    return id;
  };

  // Lower trunk leaning subtly toward the serene center view
  const trunkLower = pushBranch(null, 0, 0.24, -Math.PI / 2 - 0.07, 26, -0.05);
  const trunkUpper = pushBranch(trunkLower, 1, 0.19, -Math.PI / 2 - 0.12, 18, -0.06);

  // Curated primary boughs spreading gracefully across the upper-right sky
  const primarySpecs = [
    { parent: trunkUpper, angle: -Math.PI / 2 - 0.88, len: 0.21, thick: 11.5, curve: -0.09 },
    { parent: trunkUpper, angle: -Math.PI / 2 - 0.44, len: 0.22, thick: 11, curve: -0.04 },
    { parent: trunkUpper, angle: -Math.PI / 2 + 0.04, len: 0.19, thick: 10, curve: 0.03 },
    { parent: trunkUpper, angle: -Math.PI / 2 + 0.56, len: 0.17, thick: 9.5, curve: 0.08 },
    { parent: trunkLower, angle: -Math.PI / 2 - 1.05, len: 0.18, thick: 9, curve: -0.1 },
  ];

  const expandSubBranches = (
    parentId: number,
    parentAngle: number,
    parentLen: number,
    parentThick: number,
    depth: number,
  ) => {
    if (depth > 4) return;
    const childCount = depth === 3 ? 3 : 2;
    for (let i = 0; i < childCount; i++) {
      const spreadT = i / (childCount - 1) - 0.5;
      const angleSpread = (depth === 3 ? 0.72 : 0.62) * spreadT + (rand() - 0.5) * 0.22;
      const childAngle = parentAngle + angleSpread;
      const childLen = parentLen * (0.64 + rand() * 0.18);
      const childThick = Math.max(1.4, parentThick * 0.62);
      const childCurve = (rand() - 0.5) * 0.12;
      const childId = pushBranch(parentId, depth, childLen, childAngle, childThick, childCurve);
      if (depth < 4) {
        expandSubBranches(childId, childAngle, childLen, childThick, depth + 1);
      }
    }
  };

  for (const spec of primarySpecs) {
    const boughId = pushBranch(
      spec.parent,
      2,
      spec.len,
      spec.angle,
      spec.thick,
      spec.curve,
    );
    expandSubBranches(boughId, spec.angle, spec.len, spec.thick, 3);
  }

  return nodes;
}
