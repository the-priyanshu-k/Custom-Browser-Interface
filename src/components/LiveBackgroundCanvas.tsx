import { useEffect, useRef } from 'react';
import type { LiveSceneId } from '../types/dashboard';
import {
  computeWindGust,
  createSeededRandom,
  generateEveningTree,
  type TreeBranchNode,
} from '../utils/liveScenes';

interface LiveBackgroundCanvasProps {
  sceneId: LiveSceneId;
  brightness: number;
  blur: number;
}

interface StarParticle {
  x: number;
  y: number;
  r: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
}

interface SoftCloudWisp {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  alpha: number;
}

interface DriftingLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  phase: number;
  tone: 'amber' | 'copper' | 'dusk';
}

interface Firefly {
  x: number;
  y: number;
  r: number;
  speedX: number;
  speedY: number;
  phase: number;
  glowPhase: number;
}

interface GrassBlade {
  x: number;
  h: number;
  lean: number;
  phase: number;
  thickness: number;
}

interface CyberStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  hue: 'cyan' | 'indigo' | 'violet';
  alpha: number;
}

interface CyberMote {
  x: number;
  y: number;
  size: number;
  speedY: number;
  driftPhase: number;
  rotSpeed: number;
  hue: 'cyan' | 'indigo' | 'violet';
}

interface CyberBuilding {
  x: number;
  w: number;
  h: number;
  hasSpire: boolean;
  beaconPhase: number;
  accentCyan: boolean;
}

interface SkyLantern {
  x: number;
  y: number;
  size: number;
  speedY: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
}

interface BakedSprites {
  eveningCloud: HTMLCanvasElement;
  chillCloud: HTMLCanvasElement;
  foliageDeep: HTMLCanvasElement;
  foliageMid: HTMLCanvasElement;
  foliageRim: HTMLCanvasElement;
  fireflyGlow: HTMLCanvasElement;
  lanternGlow: HTMLCanvasElement;
}

interface SceneResources {
  sprites: BakedSprites;
  eveningStars: StarParticle[];
  eveningClouds: SoftCloudWisp[];
  treeNodes: TreeBranchNode[];
  leaves: DriftingLeaf[];
  fireflies: Firefly[];
  grass: GrassBlade[];
  gamingStars: StarParticle[];
  cyberStreaks: CyberStreak[];
  cyberMotes: CyberMote[];
  cyberBuildings: CyberBuilding[];
  chillStars: StarParticle[];
  chillClouds: SoftCloudWisp[];
  lanterns: SkyLantern[];
}

function createCloudSprite(
  innerColor: string,
  midColor: string,
  seed: number,
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const rand = createSeededRandom(seed);
  const puffs = [
    { x: 128, y: 48, rx: 96, ry: 30 },
    { x: 76, y: 54, rx: 64, ry: 22 },
    { x: 180, y: 52, rx: 66, ry: 22 },
    { x: 108, y: 38, rx: 52, ry: 20 },
    { x: 152, y: 40, rx: 50, ry: 19 },
  ];

  for (const p of puffs) {
    ctx.save();
    ctx.translate(p.x + (rand() - 0.5) * 6, p.y + (rand() - 0.5) * 4);
    ctx.scale(1, p.ry / p.rx);
    const g = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.5, midColor);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return c;
}

function createFoliageSprite(variant: 'deep' | 'mid' | 'rim', seed: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 112;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const rand = createSeededRandom(seed);
  const cx = 80;
  const cy = 56;

  // Soft painterly inner core so branches don't show harsh gaps
  const core = ctx.createRadialGradient(cx, cy, 6, cx, cy, 56);
  if (variant === 'deep') {
    core.addColorStop(0, 'rgba(10, 14, 30, 0.88)');
    core.addColorStop(0.68, 'rgba(12, 16, 34, 0.52)');
  } else if (variant === 'mid') {
    core.addColorStop(0, 'rgba(16, 20, 40, 0.86)');
    core.addColorStop(0.68, 'rgba(20, 23, 44, 0.45)');
  } else {
    core.addColorStop(0, 'rgba(26, 24, 46, 0.82)');
    core.addColorStop(0.65, 'rgba(34, 28, 50, 0.42)');
  }
  core.addColorStop(1, 'rgba(12, 16, 34, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.fill();

  // Layer 28 delicate organic leaf strokes around the bough silhouette
  for (let i = 0; i < 28; i++) {
    const a = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * 44;
    const lx = cx + Math.cos(a) * dist * 1.32;
    const ly = cy + Math.sin(a) * dist * 0.82;
    const len = 8 + rand() * 11;
    const wid = 3.2 + rand() * 3.8;
    const rot = -0.35 + (rand() - 0.5) * 1.4;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);

    // Sunset-facing left rim accent on rim variant
    if (variant === 'rim' && lx < cx - 6) {
      ctx.fillStyle = 'rgba(204, 118, 92, 0.36)';
      ctx.beginPath();
      ctx.ellipse(-2.2, 0, len, wid * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle =
      variant === 'deep'
        ? 'rgba(10, 14, 29, 0.92)'
        : variant === 'mid'
          ? 'rgba(18, 21, 41, 0.88)'
          : lx < cx - 8
            ? 'rgba(46, 34, 56, 0.84)'
            : 'rgba(22, 23, 44, 0.88)';
    ctx.beginPath();
    ctx.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return c;
}

function createGlowSprite(coreRgba: string, midRgba: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  g.addColorStop(0, coreRgba);
  g.addColorStop(0.4, midRgba);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return c;
}

function createSceneResources(): SceneResources {
  const rand = createSeededRandom(20261209);

  const sprites: BakedSprites = {
    eveningCloud: createCloudSprite('rgba(196, 122, 112, 0.65)', 'rgba(242, 170, 122, 0.32)', 101),
    chillCloud: createCloudSprite('rgba(154, 202, 240, 0.5)', 'rgba(116, 174, 224, 0.2)', 202),
    foliageDeep: createFoliageSprite('deep', 301),
    foliageMid: createFoliageSprite('mid', 302),
    foliageRim: createFoliageSprite('rim', 303),
    fireflyGlow: createGlowSprite('rgba(255, 226, 152, 0.95)', 'rgba(245, 169, 98, 0.35)'),
    lanternGlow: createGlowSprite('rgba(255, 214, 138, 0.72)', 'rgba(245, 158, 86, 0.24)'),
  };

  const eveningStars: StarParticle[] = Array.from({ length: 78 }, () => ({
    x: rand(),
    y: rand() * 0.52,
    r: 0.55 + rand() * 1.35,
    baseAlpha: 0.18 + rand() * 0.56,
    twinkleSpeed: 0.8 + rand() * 2.1,
    phase: rand() * Math.PI * 2,
  }));

  const eveningClouds: SoftCloudWisp[] = Array.from({ length: 7 }, (_, i) => ({
    x: (i / 7) * 1.35 - 0.18 + rand() * 0.08,
    y: 0.16 + rand() * 0.38,
    w: 0.28 + rand() * 0.26,
    h: 0.09 + rand() * 0.06,
    speed: 0.0032 + rand() * 0.0052,
    alpha: 0.32 + rand() * 0.24,
  }));

  const treeNodes = generateEveningTree(4207);

  const leafTones: Array<'amber' | 'copper' | 'dusk'> = ['amber', 'copper', 'dusk'];
  const leaves: DriftingLeaf[] = Array.from({ length: 34 }, () => ({
    x: 0.05 + rand() * 0.92,
    y: 0.18 + rand() * 0.76,
    vx: -(0.026 + rand() * 0.036),
    vy: 0.009 + rand() * 0.017,
    size: 3 + rand() * 4.2,
    rot: rand() * Math.PI * 2,
    vRot: (rand() - 0.5) * 2.8,
    phase: rand() * Math.PI * 2,
    tone: leafTones[Math.floor(rand() * leafTones.length)],
  }));

  const fireflies: Firefly[] = Array.from({ length: 20 }, () => ({
    x: 0.06 + rand() * 0.88,
    y: 0.64 + rand() * 0.31,
    r: 1.2 + rand() * 2.0,
    speedX: (rand() - 0.5) * 0.012,
    speedY: (rand() - 0.5) * 0.009,
    phase: rand() * Math.PI * 2,
    glowPhase: rand() * Math.PI * 2,
  }));

  const grass: GrassBlade[] = Array.from({ length: 120 }, (_, i) => ({
    x: i / 120 + (rand() - 0.5) * 0.008,
    h: 18 + rand() * 46,
    lean: (rand() - 0.5) * 0.28,
    phase: rand() * Math.PI * 2,
    thickness: 1 + rand() * 1.3,
  }));

  const gamingStars: StarParticle[] = Array.from({ length: 88 }, () => ({
    x: rand(),
    y: rand() * 0.58,
    r: 0.55 + rand() * 1.3,
    baseAlpha: 0.18 + rand() * 0.52,
    twinkleSpeed: 1.2 + rand() * 2.6,
    phase: rand() * Math.PI * 2,
  }));

  const cyberHues: Array<'cyan' | 'indigo' | 'violet'> = ['cyan', 'indigo', 'violet'];
  const cyberStreaks: CyberStreak[] = Array.from({ length: 15 }, () => ({
    x: rand() * 1.4,
    y: 0.04 + rand() * 0.48,
    len: 85 + rand() * 145,
    speed: 0.22 + rand() * 0.32,
    hue: cyberHues[Math.floor(rand() * cyberHues.length)],
    alpha: 0.18 + rand() * 0.32,
  }));

  const cyberMotes: CyberMote[] = Array.from({ length: 34 }, () => ({
    x: rand(),
    y: rand(),
    size: 2.2 + rand() * 4.4,
    speedY: 0.015 + rand() * 0.028,
    driftPhase: rand() * Math.PI * 2,
    rotSpeed: (rand() - 0.5) * 1.6,
    hue: cyberHues[Math.floor(rand() * cyberHues.length)],
  }));

  const cyberBuildings: CyberBuilding[] = [];
  for (let i = 0; i < 18; i++) {
    const isLeft = i < 9;
    const idx = isLeft ? i : i - 9;
    const basePos = isLeft ? 0.005 + (idx / 9) * 0.29 : 0.7 + (idx / 9) * 0.29;
    cyberBuildings.push({
      x: basePos + rand() * 0.012,
      w: 0.017 + rand() * 0.022,
      h: 0.065 + rand() * 0.19,
      hasSpire: rand() > 0.55,
      beaconPhase: rand() * Math.PI * 2,
      accentCyan: rand() > 0.45,
    });
  }

  const chillStars: StarParticle[] = Array.from({ length: 110 }, () => ({
    x: rand(),
    y: rand() * 0.62,
    r: 0.5 + rand() * 1.45,
    baseAlpha: 0.2 + rand() * 0.65,
    twinkleSpeed: 0.6 + rand() * 1.8,
    phase: rand() * Math.PI * 2,
  }));

  const chillClouds: SoftCloudWisp[] = Array.from({ length: 6 }, (_, i) => ({
    x: (i / 6) * 1.35 - 0.18,
    y: 0.12 + rand() * 0.34,
    w: 0.32 + rand() * 0.26,
    h: 0.09 + rand() * 0.055,
    speed: 0.0024 + rand() * 0.0038,
    alpha: 0.26 + rand() * 0.18,
  }));

  // Strictly above horizon (y in 0.04 .. 0.60)
  const lanterns: SkyLantern[] = Array.from({ length: 22 }, (_, i) => ({
    x: 0.07 + rand() * 0.86,
    y: 0.04 + (i / 22) * 0.56,
    size: 4.5 + rand() * 6.5,
    speedY: 0.009 + rand() * 0.012,
    swayAmp: 0.006 + rand() * 0.011,
    swaySpeed: 0.45 + rand() * 0.65,
    phase: rand() * Math.PI * 2,
  }));

  return {
    sprites,
    eveningStars,
    eveningClouds,
    treeNodes,
    leaves,
    fireflies,
    grass,
    gamingStars,
    cyberStreaks,
    cyberMotes,
    cyberBuildings,
    chillStars,
    chillClouds,
    lanterns,
  };
}

/** Draws a true crescent moon cleanly using intersecting arcs (zero dark cutout circle) */
function drawCleanCrescentMoon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
) {
  ctx.save();
  const glow = ctx.createRadialGradient(x - r * 0.2, y, r * 0.2, x, y, r * 4.5);
  glow.addColorStop(0, 'rgba(226, 238, 255, 0.22)');
  glow.addColorStop(0.45, 'rgba(186, 210, 255, 0.07)');
  glow.addColorStop(1, 'rgba(186, 210, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(244, 247, 255, 0.88)';
  ctx.beginPath();
  ctx.arc(x, y, r, 0.32 * Math.PI, 1.68 * Math.PI, false);
  ctx.quadraticCurveTo(
    x - r * 0.22,
    y,
    x + Math.cos(0.32 * Math.PI) * r,
    y + Math.sin(0.32 * Math.PI) * r,
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawEveningTreeScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  dt: number,
  res: SceneResources,
) {
  const wind = computeWindGust(t);

  // 1. Peaceful evening twilight sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, '#070d20');
  skyGrad.addColorStop(0.26, '#121d3b');
  skyGrad.addColorStop(0.52, '#2a284c');
  skyGrad.addColorStop(0.72, '#6d4152');
  skyGrad.addColorStop(0.86, '#ba6f57');
  skyGrad.addColorStop(1, '#1a1424');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Warm setting evening sun atmospheric glow on lower-left horizon
  const sunX = w * 0.21;
  const sunY = h * 0.74;
  const sunPulse = 1 + Math.sin(t * 0.4) * 0.03;
  const sunHalo = ctx.createRadialGradient(
    sunX,
    sunY,
    w * 0.01,
    sunX,
    sunY,
    Math.max(w, h) * 0.52 * sunPulse,
  );
  sunHalo.addColorStop(0, 'rgba(255, 222, 168, 0.58)');
  sunHalo.addColorStop(0.2, 'rgba(238, 148, 102, 0.34)');
  sunHalo.addColorStop(0.52, 'rgba(138, 72, 92, 0.14)');
  sunHalo.addColorStop(1, 'rgba(18, 22, 48, 0)');
  ctx.fillStyle = sunHalo;
  ctx.fillRect(0, 0, w, h);

  // 3. First evening stars & clean silver crescent moon
  for (const s of res.eveningStars) {
    const twinkle = 0.55 + 0.45 * Math.sin(t * s.twinkleSpeed + s.phase);
    const heightFade = Math.max(0, 1 - s.y / 0.54);
    ctx.fillStyle = `rgba(226, 236, 255, ${(s.baseAlpha * twinkle * heightFade).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  drawCleanCrescentMoon(ctx, w * 0.13, h * 0.19, Math.min(w, h) * 0.02);

  // 4. Feathered atmospheric evening clouds (blitted from pre-baked soft sprite)
  ctx.save();
  for (const c of res.eveningClouds) {
    const cx = (((c.x + t * c.speed) % 1.45) - 0.22) * w;
    const cy = c.y * h;
    const cw = c.w * w;
    const ch = c.h * h;
    ctx.globalAlpha = c.alpha;
    ctx.drawImage(res.sprites.eveningCloud, cx - cw * 0.5, cy - ch * 0.5, cw, ch);
  }
  ctx.restore();

  // 5. Layered distant mountain & rolling hill silhouettes with warm valley mist
  ctx.fillStyle = '#1b1d36';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.74);
  ctx.quadraticCurveTo(w * 0.18, h * 0.66, w * 0.38, h * 0.74);
  ctx.quadraticCurveTo(w * 0.58, h * 0.8, w * 0.78, h * 0.69);
  ctx.quadraticCurveTo(w * 0.91, h * 0.64, w, h * 0.7);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  const mistGrad = ctx.createLinearGradient(0, h * 0.68, 0, h * 0.86);
  mistGrad.addColorStop(0, 'rgba(224, 148, 110, 0)');
  mistGrad.addColorStop(0.5, 'rgba(224, 148, 110, 0.15)');
  mistGrad.addColorStop(1, 'rgba(24, 21, 42, 0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, h * 0.68, w, h * 0.2);

  ctx.fillStyle = '#12152a';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.81);
  ctx.quadraticCurveTo(w * 0.25, h * 0.75, w * 0.5, h * 0.82);
  ctx.quadraticCurveTo(w * 0.76, h * 0.88, w, h * 0.77);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // 6. Subtle translucent wind breeze ribbons curving gracefully during gusts
  if (wind.gustIntensity > 0.25) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const progress = (t * (0.18 + i * 0.04) + i * 0.37) % 1;
      const startX = w * (1.08 - progress * 1.35);
      const baseY = h * (0.28 + i * 0.16) + Math.sin(t * 0.9 + i) * 14;
      const alpha = Math.sin(progress * Math.PI) * (wind.gustIntensity - 0.18) * 0.18;
      if (alpha <= 0.005) continue;
      ctx.strokeStyle = `rgba(255, 224, 196, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(startX, baseY);
      ctx.bezierCurveTo(
        startX - w * 0.08,
        baseY - 16 * wind.force,
        startX - w * 0.16,
        baseY + 12,
        startX - w * 0.26,
        baseY - 4,
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  // 7. Foreground gentle hillside where the hero evening tree is firmly rooted
  ctx.fillStyle = '#080c1a';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.9);
  ctx.quadraticCurveTo(w * 0.26, h * 0.88, w * 0.52, h * 0.92);
  ctx.quadraticCurveTo(w * 0.76, h * 0.81, w, h * 0.85);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // 8. Hero Swaying Evening Tree (rooted cleanly into the foreground hill, blitted feathery foliage)
  const treeBaseX = w * 0.82;
  const treeBaseY = h * 0.96;
  const treeScale = Math.min(w * 0.58, h * 0.88);
  const thickScale = Math.max(0.68, h / 900);

  // Organic flared roots grounding the trunk into the dark hill
  ctx.fillStyle = '#070b18';
  ctx.beginPath();
  ctx.moveTo(treeBaseX - 32 * thickScale, treeBaseY + 14);
  ctx.quadraticCurveTo(
    treeBaseX - 12 * thickScale,
    treeBaseY - 14,
    treeBaseX - 12 * thickScale,
    treeBaseY - 44,
  );
  ctx.lineTo(treeBaseX + 12 * thickScale, treeBaseY - 44);
  ctx.quadraticCurveTo(
    treeBaseX + 14 * thickScale,
    treeBaseY - 14,
    treeBaseX + 36 * thickScale,
    treeBaseY + 14,
  );
  ctx.closePath();
  ctx.fill();

  const joints = new Map<number, { sx: number; sy: number; ex: number; ey: number; angle: number }>();

  for (const node of res.treeNodes) {
    const parentJoint = node.parentId !== null ? joints.get(node.parentId) : undefined;
    const sx = parentJoint ? parentJoint.ex : treeBaseX;
    const sy = parentJoint ? parentJoint.ey : treeBaseY;

    const localWave =
      Math.sin(t * 1.55 - node.depth * 0.58 + node.phaseOffset) * 0.28 +
      wind.flutter * 0.08 * (node.depth >= 3 ? 1 : 0.25);
    const bend = -(wind.force * 0.28 + localWave * 0.19) * node.flexibility;
    const angle = node.baseAngle + bend;
    const segLen = node.length * treeScale;
    const ex = sx + Math.cos(angle) * segLen;
    const ey = sy + Math.sin(angle) * segLen;

    joints.set(node.id, { sx, sy, ex, ey, angle });
  }

  // Back canopy layer behind branches (fast blitted feathery cluster)
  for (const node of res.treeNodes) {
    if (!node.hasCanopy || node.canopyLayer !== 0) continue;
    const j = joints.get(node.id);
    if (!j) continue;
    const sizeW = node.canopyRadius * treeScale * 3.1;
    const sizeH = sizeW * 0.7;
    const swayX = Math.sin(t * 2.1 + node.phaseOffset) * 4.5 * node.flexibility;
    ctx.drawImage(res.sprites.foliageDeep, j.ex + swayX - sizeW * 0.5, j.ey - sizeH * 0.5, sizeW, sizeH);
  }

  // Tapered organic branches & trunk with subtle sunset edge rim
  ctx.lineCap = 'round';
  for (const node of res.treeNodes) {
    const j = joints.get(node.id);
    if (!j) continue;
    const midX = (j.sx + j.ex) * 0.5 + Math.cos(j.angle + Math.PI / 2) * node.curvature * treeScale * 0.14;
    const midY = (j.sy + j.ey) * 0.5 + Math.sin(j.angle + Math.PI / 2) * node.curvature * treeScale * 0.14;
    const lineW = Math.max(1.2, node.thickness * thickScale);

    if (node.depth <= 2) {
      ctx.strokeStyle = 'rgba(228, 146, 106, 0.38)';
      ctx.lineWidth = lineW + 1.5;
      ctx.beginPath();
      ctx.moveTo(j.sx - 1.5, j.sy);
      ctx.quadraticCurveTo(midX - 1.5, midY, j.ex - 1.2, j.ey);
      ctx.stroke();
    }

    ctx.strokeStyle = node.depth <= 1 ? '#080c1a' : '#0c1124';
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.moveTo(j.sx, j.sy);
    ctx.quadraticCurveTo(midX, midY, j.ex, j.ey);
    ctx.stroke();
  }

  // Mid & sunset-rimmed feathery foliage clusters + flowing weeping breeze tendrils
  for (const node of res.treeNodes) {
    if (!node.hasCanopy || node.canopyLayer === 0) continue;
    const j = joints.get(node.id);
    if (!j) continue;

    const r = node.canopyRadius * treeScale;
    const sizeW = r * 2.95;
    const sizeH = sizeW * 0.7;
    const flutterX = (wind.flutter * 2.8 + Math.sin(t * 2.5 + node.phaseOffset) * 4.2) * node.flexibility;
    const flutterY = Math.cos(t * 2.0 + node.phaseOffset) * 2.5 * node.flexibility;
    const cx = j.ex + flutterX;
    const cy = j.ey + flutterY;

    const sprite = node.canopyLayer === 2 ? res.sprites.foliageRim : res.sprites.foliageMid;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-wind.force * 0.14 - wind.flutter * 0.04);
    ctx.drawImage(sprite, -sizeW * 0.5, -sizeH * 0.5, sizeW, sizeH);
    ctx.restore();

    // Slender trailing wind fronds on outer twigs
    if (node.depth === 4) {
      const tendrilLen = r * 1.45;
      const swayTipX = cx - wind.force * 24 - Math.sin(t * 2.8 + node.phaseOffset) * 7;
      const swayTipY = cy + tendrilLen;
      ctx.strokeStyle = 'rgba(14, 18, 36, 0.8)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(cx, cy + r * 0.15);
      ctx.quadraticCurveTo(cx - wind.force * 10, cy + tendrilLen * 0.55, swayTipX, swayTipY);
      ctx.stroke();
    }
  }

  // 9. Swaying foreground meadow grass blades waving in sync with wind
  ctx.strokeStyle = '#060914';
  for (const g of res.grass) {
    const gx = g.x * w;
    const hillHeight = g.x > 0.55 ? h * (0.91 - Math.sin((g.x - 0.55) * 2.8) * 0.045) : h * 0.91;
    const gy = hillHeight + 22;
    const tipBend = -(wind.force * 22 + Math.sin(t * 3.0 + g.phase) * 6.5) * (g.h / 45);
    ctx.lineWidth = g.thickness;
    ctx.beginPath();
    ctx.moveTo(gx, h + 4);
    ctx.quadraticCurveTo(gx + tipBend * 0.45, gy - g.h * 0.45, gx + g.lean * 20 + tipBend, gy - g.h);
    ctx.stroke();
  }

  // 10. Wind-blown drifting evening leaves floating smoothly from the tree across the sky
  for (const leaf of res.leaves) {
    if (dt > 0) {
      leaf.x += leaf.vx * (0.8 + wind.gustIntensity * 1.35) * dt;
      leaf.y += (leaf.vy + Math.sin(t * 2.0 + leaf.phase) * 0.016) * dt;
      leaf.rot += (leaf.vRot + wind.force * 1.25) * dt;

      if (leaf.x < -0.04 || leaf.y > 1.04) {
        leaf.x = 0.64 + (Math.sin(leaf.phase + t) * 0.5 + 0.5) * 0.32;
        leaf.y = 0.22 + (Math.cos(leaf.phase * 1.7 + t * 0.4) * 0.5 + 0.5) * 0.44;
      }
    }

    const lx = leaf.x * w;
    const ly = leaf.y * h;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(leaf.rot);
    ctx.fillStyle =
      leaf.tone === 'amber'
        ? 'rgba(238, 164, 114, 0.76)'
        : leaf.tone === 'copper'
          ? 'rgba(186, 102, 88, 0.7)'
          : 'rgba(56, 48, 82, 0.8)';
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.size * 1.35, leaf.size * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 11. Warm gentle dusk fireflies near the meadow (blitted glow sprite)
  ctx.save();
  for (const f of res.fireflies) {
    if (dt > 0) {
      f.x = (f.x + (f.speedX - wind.force * 0.004) * dt + 1) % 1;
      f.y = 0.64 + ((f.y - 0.64 + Math.sin(t * 0.9 + f.phase) * 0.008 * dt + 0.32) % 0.32);
    }
    const glow = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.6 + f.glowPhase), 2);
    const fx = f.x * w;
    const fy = f.y * h;
    const size = f.r * 11;
    ctx.globalAlpha = glow;
    ctx.drawImage(res.sprites.fireflyGlow, fx - size * 0.5, fy - size * 0.5, size, size);
  }
  ctx.restore();
}

function drawGamingArenaScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  dt: number,
  res: SceneResources,
) {
  const horizonY = h * 0.64;

  // 1. Deep nocturnal cyber-arena sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, '#040611');
  skyGrad.addColorStop(0.42, '#0a0e29');
  skyGrad.addColorStop(0.78, '#1a1448');
  skyGrad.addColorStop(1, '#311a64');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, horizonY + 2);

  // Drifting cyber-nebula glow across upper atmosphere
  const nebX = w * (0.5 + Math.sin(t * 0.18) * 0.08);
  const nebGrad = ctx.createRadialGradient(nebX, horizonY * 0.72, 10, nebX, horizonY * 0.72, w * 0.48);
  nebGrad.addColorStop(0, 'rgba(139, 92, 246, 0.22)');
  nebGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.09)');
  nebGrad.addColorStop(1, 'rgba(10, 14, 41, 0)');
  ctx.fillStyle = nebGrad;
  ctx.fillRect(0, 0, w, horizonY);

  // Ambient cyber stars
  for (const s of res.gamingStars) {
    const twinkle = 0.5 + 0.5 * Math.sin(t * s.twinkleSpeed + s.phase);
    ctx.fillStyle = `rgba(186, 206, 255, ${(s.baseAlpha * twinkle).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Kinetic high-speed diagonal light streams
  for (const streak of res.cyberStreaks) {
    if (dt > 0) {
      streak.x -= streak.speed * dt;
      streak.y += streak.speed * 0.16 * dt;
      if (streak.x < -0.2 || streak.y > 0.62) {
        streak.x = 1.08 + (Math.sin(t + streak.len) * 0.5 + 0.5) * 0.3;
        streak.y = 0.03 + (Math.cos(t * 0.7 + streak.len) * 0.5 + 0.5) * 0.36;
      }
    }
    const sx = streak.x * w;
    const sy = streak.y * h;
    const ex = sx + streak.len;
    const ey = sy - streak.len * 0.16;
    const colorRgb =
      streak.hue === 'cyan'
        ? '56, 189, 248'
        : streak.hue === 'indigo'
          ? '129, 140, 248'
          : '192, 132, 252';
    ctx.strokeStyle = `rgba(${colorRgb}, ${streak.alpha.toFixed(3)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  // 3. Horizon Reactor / Cyber-Moon Disc with scanlines & expanding aura arc
  const coreX = w * 0.5;
  const coreY = horizonY - h * 0.02;
  const coreR = Math.min(w, h) * 0.155;
  const pulse = 1 + Math.sin(t * 1.6) * 0.045;

  const coreHalo = ctx.createRadialGradient(coreX, coreY, coreR * 0.2, coreX, coreY, coreR * 3.2 * pulse);
  coreHalo.addColorStop(0, 'rgba(139, 92, 246, 0.38)');
  coreHalo.addColorStop(0.45, 'rgba(56, 189, 248, 0.16)');
  coreHalo.addColorStop(1, 'rgba(12, 16, 40, 0)');
  ctx.fillStyle = coreHalo;
  ctx.beginPath();
  ctx.arc(coreX, coreY, coreR * 3.2 * pulse, 0, Math.PI * 2);
  ctx.fill();

  const ringExpand = (t * 0.25) % 1;
  ctx.strokeStyle = `rgba(129, 140, 248, ${((1 - ringExpand) * 0.24).toFixed(3)})`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(coreX, coreY, coreR * (1.05 + ringExpand * 0.85), Math.PI, 0);
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(coreX, coreY, coreR, Math.PI, 0);
  ctx.closePath();
  ctx.clip();

  const discGrad = ctx.createLinearGradient(coreX, coreY - coreR, coreX, coreY);
  discGrad.addColorStop(0, 'rgba(196, 181, 253, 0.5)');
  discGrad.addColorStop(0.55, 'rgba(129, 140, 248, 0.4)');
  discGrad.addColorStop(1, 'rgba(56, 189, 248, 0.52)');
  ctx.fillStyle = discGrad;
  ctx.fillRect(coreX - coreR, coreY - coreR, coreR * 2, coreR);

  ctx.fillStyle = '#181440';
  const sliceOffset = (t * 9) % 14;
  for (let y = coreY - coreR * 0.58 + sliceOffset; y < coreY; y += 14) {
    const progress = (y - (coreY - coreR)) / coreR;
    ctx.fillRect(coreX - coreR, y, coreR * 2, 1.5 + progress * 3.5);
  }
  ctx.restore();

  // 4. Jagged mountain range + futuristic cyber-citadel spires framing sides
  ctx.fillStyle = '#090c1f';
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(w * 0.08, horizonY - h * 0.14);
  ctx.lineTo(w * 0.18, horizonY - h * 0.06);
  ctx.lineTo(w * 0.29, horizonY - h * 0.17);
  ctx.lineTo(w * 0.39, horizonY - h * 0.04);
  ctx.lineTo(w * 0.5, horizonY - h * 0.015);
  ctx.lineTo(w * 0.62, horizonY - h * 0.045);
  ctx.lineTo(w * 0.73, horizonY - h * 0.16);
  ctx.lineTo(w * 0.84, horizonY - h * 0.07);
  ctx.lineTo(w * 0.93, horizonY - h * 0.13);
  ctx.lineTo(w, horizonY - h * 0.03);
  ctx.lineTo(w, horizonY + 2);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(129, 140, 248, 0.4)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  for (const b of res.cyberBuildings) {
    const bx = b.x * w;
    const bw = b.w * w;
    const bh = b.h * h;
    const by = horizonY - bh;
    ctx.fillStyle = '#070a19';
    ctx.fillRect(bx, by, bw, bh + 2);
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.24)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, bh);

    if (b.hasSpire) {
      const spireX = bx + bw * 0.5;
      const spireTop = by - 16;
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.4)';
      ctx.beginPath();
      ctx.moveTo(spireX, by);
      ctx.lineTo(spireX, spireTop);
      ctx.stroke();

      const beacon = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + b.beaconPhase), 2);
      ctx.fillStyle = b.accentCyan
        ? `rgba(56, 189, 248, ${beacon.toFixed(3)})`
        : `rgba(192, 132, 252, ${beacon.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(spireX, spireTop, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    const stripGlow = 0.26 + 0.24 * Math.sin(t * 2.2 + b.beaconPhase);
    ctx.fillStyle = b.accentCyan
      ? `rgba(56, 189, 248, ${stripGlow.toFixed(3)})`
      : `rgba(129, 140, 248, ${stripGlow.toFixed(3)})`;
    ctx.fillRect(bx + bw * 0.26, by + 6, 1.5, Math.max(8, bh * 0.48));
  }

  // 5. Dual harmonic energy horizon wave
  ctx.save();
  for (let layer = 0; layer < 2; layer++) {
    ctx.beginPath();
    const amp = layer === 0 ? 12 : 7;
    const freq = layer === 0 ? 0.012 : 0.02;
    const speed = layer === 0 ? 2.8 : -3.5;
    for (let x = 0; x <= w; x += 14) {
      const env = Math.sin((x / w) * Math.PI);
      const yOff =
        (Math.sin(x * freq + t * speed) * 0.65 + Math.sin(x * freq * 2.1 - t * 2.0) * 0.35) *
        amp *
        env;
      const py = horizonY - 2 + yOff;
      if (x === 0) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.strokeStyle =
      layer === 0 ? 'rgba(129, 140, 248, 0.62)' : 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = layer === 0 ? 1.8 : 1.25;
    ctx.stroke();
  }
  ctx.restore();

  // 6. Infinite Forward-Scrolling Perspective Cyber Grid Floor
  const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  floorGrad.addColorStop(0, '#13103a');
  floorGrad.addColorStop(0.32, '#080b20');
  floorGrad.addColorStop(1, '#040612');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  const horizonGlow = ctx.createLinearGradient(0, horizonY, w, horizonY);
  horizonGlow.addColorStop(0, 'rgba(99, 102, 241, 0.12)');
  horizonGlow.addColorStop(0.5, 'rgba(129, 140, 248, 0.78)');
  horizonGlow.addColorStop(1, 'rgba(99, 102, 241, 0.12)');
  ctx.strokeStyle = horizonGlow;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(w, horizonY);
  ctx.stroke();

  const vanishX = w * 0.5;
  const floorH = h - horizonY;
  const colCount = 24;
  ctx.lineWidth = 1;
  for (let i = -colCount / 2; i <= colCount / 2; i++) {
    const spread = i / (colCount / 2);
    const topX = vanishX + spread * w * 0.04;
    const bottomX = vanishX + spread * w * 1.45;
    const distAlpha = Math.max(0.08, 0.36 - Math.abs(spread) * 0.2);
    ctx.strokeStyle = `rgba(99, 102, 241, ${distAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(topX, horizonY);
    ctx.lineTo(bottomX, h);
    ctx.stroke();

    if (Math.abs(i) === 2 || Math.abs(i) === 5) {
      const railT = (t * 0.72 + (i + 10) * 0.23) % 1;
      const e1 = Math.pow(railT, 2.2);
      const e2 = Math.pow(Math.min(1, railT + 0.09), 2.2);
      const x1 = topX + (bottomX - topX) * e1;
      const y1 = horizonY + floorH * e1;
      const x2 = topX + (bottomX - topX) * e2;
      const y2 = horizonY + floorH * e2;
      ctx.strokeStyle = `rgba(56, 189, 248, ${(0.65 * Math.sin(railT * Math.PI)).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
  }

  const rowCount = 15;
  const scrollPhase = (t * 0.68) % 1;
  const pulseRow = (t * 0.4) % 1;

  for (let i = 0; i < rowCount; i++) {
    const linear = (i + scrollPhase) / rowCount;
    const eased = Math.pow(linear, 2.35);
    const y = horizonY + eased * floorH;
    const distFromPulse = Math.abs(linear - pulseRow);
    const isPulse = distFromPulse < 0.08;
    const alpha = 0.1 + eased * 0.44 + (isPulse ? 0.28 : 0);

    ctx.strokeStyle = isPulse
      ? `rgba(56, 189, 248, ${Math.min(0.84, alpha).toFixed(3)})`
      : `rgba(129, 140, 248, ${alpha.toFixed(3)})`;
    ctx.lineWidth = isPulse ? 1.7 : 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // 7. Rising floating holographic energy diamonds
  for (const m of res.cyberMotes) {
    if (dt > 0) {
      m.y -= m.speedY * dt;
      if (m.y < -0.05) {
        m.y = 1.02;
        m.x = (m.x + 0.37) % 1;
      }
    }
    const mx = (m.x + Math.sin(t * 0.9 + m.driftPhase) * 0.015) * w;
    const my = m.y * h;
    const fade = Math.sin(Math.max(0, Math.min(1, m.y)) * Math.PI);
    const colorRgb =
      m.hue === 'cyan'
        ? '56, 189, 248'
        : m.hue === 'indigo'
          ? '129, 140, 248'
          : '192, 132, 252';

    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(t * m.rotSpeed + m.driftPhase);
    ctx.fillStyle = `rgba(${colorRgb}, ${(0.48 * fade).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(0, -m.size);
    ctx.lineTo(m.size * 0.72, 0);
    ctx.lineTo(0, m.size);
    ctx.lineTo(-m.size * 0.72, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawChillLanternsScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  dt: number,
  res: SceneResources,
) {
  const waterY = h * 0.65;

  // 1. Deep serene midnight-teal & slate-indigo sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, waterY);
  skyGrad.addColorStop(0, '#030816');
  skyGrad.addColorStop(0.42, '#08182e');
  skyGrad.addColorStop(0.8, '#0f2947');
  skyGrad.addColorStop(1, '#163858');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, waterY + 2);

  // 2. Soft slow-flowing aurora mist curtains across the upper night sky
  ctx.save();
  for (let band = 0; band < 3; band++) {
    const baseY = h * (0.14 + band * 0.09);
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= w; x += 32) {
      const wave =
        Math.sin(x * 0.004 + t * (0.22 + band * 0.06) + band * 1.9) * 28 +
        Math.cos(x * 0.008 - t * 0.16) * 14;
      ctx.lineTo(x, baseY + wave);
    }
    ctx.lineTo(w, baseY + h * 0.22);
    ctx.lineTo(0, baseY + h * 0.22);
    ctx.closePath();

    const auroraGrad = ctx.createLinearGradient(0, baseY - 30, 0, baseY + h * 0.22);
    const rgb = band === 1 ? '45, 212, 191' : '56, 189, 248';
    auroraGrad.addColorStop(0, `rgba(${rgb}, 0)`);
    auroraGrad.addColorStop(0.35, `rgba(${rgb}, ${(0.08 - band * 0.015).toFixed(3)})`);
    auroraGrad.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = auroraGrad;
    ctx.fill();
  }
  ctx.restore();

  // 3. Peaceful twinkling stars
  for (const s of res.chillStars) {
    const twinkle = 0.45 + 0.55 * Math.sin(t * s.twinkleSpeed + s.phase);
    const fade = Math.max(0.1, 1 - s.y / 0.65);
    ctx.fillStyle = `rgba(219, 234, 254, ${(s.baseAlpha * twinkle * fade).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Occasional gentle slow shooting star
  const meteorCycle = t % 11;
  if (meteorCycle < 1.3) {
    const p = meteorCycle / 1.3;
    const mx = w * (0.28 + p * 0.22);
    const my = h * (0.1 + p * 0.14);
    const mAlpha = Math.sin(p * Math.PI) * 0.55;
    const mGrad = ctx.createLinearGradient(mx, my, mx - 90, my - 56);
    mGrad.addColorStop(0, `rgba(224, 242, 254, ${mAlpha.toFixed(3)})`);
    mGrad.addColorStop(1, 'rgba(224, 242, 254, 0)');
    ctx.strokeStyle = mGrad;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(mx - 90, my - 56);
    ctx.stroke();
  }

  // 4. Luminous full moon with tranquil halo & subtle lunar surface shading
  const moonX = w * 0.77;
  const moonY = h * 0.25;
  const moonR = Math.min(w, h) * 0.044;
  const moonBreath = 1 + Math.sin(t * 0.35) * 0.025;

  const moonHalo = ctx.createRadialGradient(
    moonX,
    moonY,
    moonR * 0.4,
    moonX,
    moonY,
    moonR * 6.8 * moonBreath,
  );
  moonHalo.addColorStop(0, 'rgba(219, 234, 254, 0.36)');
  moonHalo.addColorStop(0.28, 'rgba(125, 211, 252, 0.14)');
  moonHalo.addColorStop(1, 'rgba(12, 32, 58, 0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR * 6.8 * moonBreath, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.clip();

  const moonDisc = ctx.createRadialGradient(
    moonX - moonR * 0.25,
    moonY - moonR * 0.22,
    moonR * 0.1,
    moonX,
    moonY,
    moonR,
  );
  moonDisc.addColorStop(0, '#f8fafc');
  moonDisc.addColorStop(0.72, '#dbeafe');
  moonDisc.addColorStop(1, '#93c5fd');
  ctx.fillStyle = moonDisc;
  ctx.fillRect(moonX - moonR, moonY - moonR, moonR * 2, moonR * 2);

  ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.beginPath();
  ctx.arc(moonX + moonR * 0.22, moonY - moonR * 0.14, moonR * 0.34, 0, Math.PI * 2);
  ctx.arc(moonX - moonR * 0.24, moonY + moonR * 0.2, moonR * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Feathered soft moonlit night clouds (blitted soft sprite, zero harsh oval edges)
  ctx.save();
  for (const c of res.chillClouds) {
    const cx = (((c.x + t * c.speed) % 1.45) - 0.22) * w;
    const cy = c.y * h;
    const cw = c.w * w;
    const ch = c.h * h;
    ctx.globalAlpha = c.alpha;
    ctx.drawImage(res.sprites.chillCloud, cx - cw * 0.5, cy - ch * 0.5, cw, ch);
  }
  ctx.restore();

  // 5. Calm distant coastal headland silhouettes framing the tranquil bay
  ctx.fillStyle = '#071324';
  ctx.beginPath();
  ctx.moveTo(0, waterY + 2);
  ctx.lineTo(0, waterY - h * 0.085);
  ctx.quadraticCurveTo(w * 0.12, waterY - h * 0.095, w * 0.24, waterY - h * 0.03);
  ctx.quadraticCurveTo(w * 0.31, waterY - h * 0.008, w * 0.38, waterY + 2);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w, waterY + 2);
  ctx.lineTo(w, waterY - h * 0.095);
  ctx.quadraticCurveTo(w * 0.88, waterY - h * 0.08, w * 0.78, waterY - h * 0.028);
  ctx.quadraticCurveTo(w * 0.71, waterY - h * 0.005, w * 0.64, waterY + 2);
  ctx.closePath();
  ctx.fill();

  // 6. Still Midnight Ocean / Lagoon with Live Shimmering Moonlight Ripples
  const seaGrad = ctx.createLinearGradient(0, waterY, 0, h);
  seaGrad.addColorStop(0, '#0c233c');
  seaGrad.addColorStop(0.35, '#07172b');
  seaGrad.addColorStop(1, '#030a16');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, waterY, w, h - waterY);

  ctx.strokeStyle = 'rgba(147, 197, 253, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  ctx.lineTo(w, waterY);
  ctx.stroke();

  const seaH = h - waterY;
  for (let i = 0; i < 34; i++) {
    const p = i / 34;
    const eased = Math.pow(p, 1.55);
    const ry = waterY + 4 + eased * (seaH - 8);
    const sway = Math.sin(t * (1.2 + (1 - p) * 0.9) + i * 0.85) * (8 + eased * 24);
    const shimmerW =
      (moonR * 1.15 + eased * moonR * 3.6) * (0.72 + 0.28 * Math.sin(t * 2.1 + i * 1.7));
    const shimmerAlpha = (0.36 - eased * 0.22) * (0.65 + 0.35 * Math.sin(t * 1.8 + i * 1.3));

    ctx.fillStyle = `rgba(186, 224, 255, ${Math.max(0.03, shimmerAlpha).toFixed(3)})`;
    ctx.fillRect(moonX + sway - shimmerW * 0.5, ry, shimmerW, 1.5 + eased * 2.3);
  }

  for (let i = 0; i < 14; i++) {
    const p = (i + 0.5) / 14;
    const ry = waterY + Math.pow(p, 1.4) * seaH;
    const rx = ((i * 0.19 + t * 0.008 * (i % 2 === 0 ? 1 : -1) + 1) % 1) * w;
    const rw = 50 + p * 120;
    ctx.fillStyle = `rgba(125, 211, 252, ${(0.05 + (1 - p) * 0.05).toFixed(3)})`;
    ctx.fillRect(rx - rw * 0.5, ry, rw, 1.2);
  }

  // 7. Cozy Drifting Warm Sky Lanterns (strictly above horizon) + Soft Rippled Reflections on Water
  for (const lantern of res.lanterns) {
    if (dt > 0) {
      lantern.y -= lantern.speedY * dt;
      if (lantern.y < -0.06) {
        lantern.y = 0.625;
        lantern.x = 0.07 + ((lantern.x + 0.29) % 0.86);
      }
    }

    const lx = (lantern.x + Math.sin(t * lantern.swaySpeed + lantern.phase) * lantern.swayAmp) * w;
    const ly = lantern.y * h;
    const flicker = 0.86 + 0.14 * Math.sin(t * 4.5 + lantern.phase);
    const horizonFade = Math.min(1, Math.max(0, (0.635 - lantern.y) / 0.06));
    const topFade = Math.min(1, Math.max(0, (lantern.y + 0.05) / 0.14));
    const alphaMult = horizonFade * topFade;
    if (alphaMult <= 0.01) continue;

    const s = lantern.size * (0.62 + 0.45 * Math.min(1, lantern.y + 0.2));
    const glowSize = s * 9.2;

    ctx.save();
    ctx.globalAlpha = flicker * alphaMult;
    ctx.drawImage(res.sprites.lanternGlow, lx - glowSize * 0.5, ly - glowSize * 0.5, glowSize, glowSize);
    ctx.restore();

    ctx.fillStyle = `rgba(255, 224, 156, ${(0.95 * flicker * alphaMult).toFixed(3)})`;
    ctx.beginPath();
    ctx.roundRect(lx - s * 0.44, ly - s * 0.62, s * 0.88, s * 1.18, s * 0.28);
    ctx.fill();

    // Soft rippled warm reflections shimmering on the water below lower lanterns
    if (lantern.y > 0.24 && lantern.y < 0.63) {
      const distAboveWater = waterY - ly;
      const refY = waterY + 6 + distAboveWater * 0.56;
      if (refY < h - 8) {
        const refAlpha = Math.max(
          0.03,
          (1 - distAboveWater / (h * 0.44)) * 0.26 * flicker * alphaMult,
        );
        for (let rIdx = 0; rIdx < 3; rIdx++) {
          const rw = (s * 1.8 + rIdx * 4) * (0.8 + 0.2 * Math.sin(t * 2.5 + lantern.phase + rIdx));
          const rxOff = Math.sin(t * 2.0 + lantern.phase + rIdx * 1.4) * (2.5 + rIdx * 1.5);
          ctx.fillStyle = `rgba(251, 191, 114, ${(refAlpha * (1 - rIdx * 0.25)).toFixed(3)})`;
          ctx.fillRect(lx + rxOff - rw * 0.5, refY + rIdx * 5, rw, 1.5);
        }
      }
    }
  }
}

export function LiveBackgroundCanvas({ sceneId, brightness, blur }: LiveBackgroundCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneIdRef = useRef<LiveSceneId>(sceneId);
  const redrawNowRef = useRef<(() => void) | null>(null);
  sceneIdRef.current = sceneId;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const resources = createSceneResources();
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    let lastTimestamp = performance.now();
    let elapsedSec = 4.2;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const renderFrame = (dt: number) => {
      const currentScene = sceneIdRef.current;

      if (currentScene === 'evening-tree') {
        drawEveningTreeScene(ctx, width, height, elapsedSec, dt, resources);
      } else if (currentScene === 'gaming-arena') {
        drawGamingArenaScene(ctx, width, height, elapsedSec, dt, resources);
      } else {
        drawChillLanternsScene(ctx, width, height, elapsedSec, dt, resources);
      }
    };

    redrawNowRef.current = () => {
      renderFrame(0);
    };

    resize();
    window.addEventListener('resize', resize);

    if (reducedMotion) {
      renderFrame(0);
      return () => {
        redrawNowRef.current = null;
        window.removeEventListener('resize', resize);
      };
    }

    let cancelled = false;

    const tick = (now: number) => {
      if (cancelled) return;
      if (document.hidden) {
        lastTimestamp = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const deltaMs = now - lastTimestamp;
      lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
      elapsedSec += dt;
      renderFrame(dt);
      rafId = window.requestAnimationFrame(tick);
    };

    renderFrame(0.016);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      redrawNowRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  useEffect(() => {
    redrawNowRef.current?.();
  }, [sceneId]);

  const hasFilter = brightness !== 100 || blur > 0;
  const filterParts: string[] = [];
  if (brightness !== 100) filterParts.push(`brightness(${brightness}%)`);
  if (blur > 0) filterParts.push(`blur(${blur}px)`);

  return (
    <canvas
      ref={canvasRef}
      data-testid="live-background-canvas"
      data-live-scene={sceneId}
      className="absolute inset-0 h-full w-full transition-[filter,transform] duration-500 ease-out"
      style={
        hasFilter
          ? {
              filter: filterParts.join(' '),
              transform: blur > 0 ? 'scale(1.05)' : undefined,
            }
          : undefined
      }
    />
  );
}
