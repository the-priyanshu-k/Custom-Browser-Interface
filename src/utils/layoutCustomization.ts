import type { ElementTransform, InterfaceElementId, WorkspaceMode } from '../types/dashboard';

export const INTERFACE_ELEMENT_IDS: readonly InterfaceElementId[] = [
  'clock',
  'search',
  'modeSwitcher',
  'bookmarks',
  'aiDock',
  'shortcuts',
  'settingsButton',
  'gamingNews',
];

export const INTERFACE_ELEMENT_LABELS: Record<InterfaceElementId, string> = {
  clock: 'Clock',
  search: 'Search bar',
  modeSwitcher: 'Mode icon',
  bookmarks: 'Bookmarks',
  aiDock: 'AI button',
  shortcuts: 'Shortcuts',
  settingsButton: 'Settings icon',
  gamingNews: 'Gaming news',
};

export const ELEMENT_SCALE_LIMITS: Record<InterfaceElementId, { min: number; max: number }> = {
  clock: { min: 0.65, max: 1.65 },
  search: { min: 0.72, max: 1.45 },
  modeSwitcher: { min: 0.75, max: 1.75 },
  bookmarks: { min: 0.72, max: 1.45 },
  aiDock: { min: 0.75, max: 1.75 },
  shortcuts: { min: 0.75, max: 1.75 },
  settingsButton: { min: 0.75, max: 1.75 },
  gamingNews: { min: 0.78, max: 1.35 },
};

export const DEFAULT_ELEMENT_TRANSFORM: ElementTransform = {
  dx: 0,
  dy: 0,
  scale: 1,
};

export function createDefaultInterfaceLayout(): Record<InterfaceElementId, ElementTransform> {
  return {
    clock: { dx: 0, dy: 0, scale: 1 },
    search: { dx: 0, dy: 0, scale: 1 },
    modeSwitcher: { dx: 0, dy: 0, scale: 1 },
    bookmarks: { dx: 0, dy: 0, scale: 1 },
    aiDock: { dx: 0, dy: 0, scale: 1 },
    shortcuts: { dx: 0, dy: 0, scale: 1 },
    settingsButton: { dx: 0, dy: 0, scale: 1 },
    gamingNews: { dx: 0, dy: 0, scale: 1 },
  };
}

export function createDefaultInterfaceLayoutsByMode(): Record<
  WorkspaceMode,
  Record<InterfaceElementId, ElementTransform>
> {
  return {
    working: createDefaultInterfaceLayout(),
    gaming: createDefaultInterfaceLayout(),
    chill: createDefaultInterfaceLayout(),
  };
}

export function syncInterfaceLayoutsFromMode(
  layoutsByMode: Record<WorkspaceMode, Record<InterfaceElementId, ElementTransform>>,
  sourceMode: WorkspaceMode,
): Record<WorkspaceMode, Record<InterfaceElementId, ElementTransform>> {
  const cloneLayout = (
    src: Record<InterfaceElementId, ElementTransform>,
  ): Record<InterfaceElementId, ElementTransform> =>
    INTERFACE_ELEMENT_IDS.reduce(
      (acc, id) => {
        acc[id] = { ...src[id] };
        return acc;
      },
      {} as Record<InterfaceElementId, ElementTransform>,
    );

  const snapshot = layoutsByMode[sourceMode];
  return {
    working: cloneLayout(snapshot),
    gaming: cloneLayout(snapshot),
    chill: cloneLayout(snapshot),
  };
}

export function updateModeElementTransform(
  layoutsByMode: Record<WorkspaceMode, Record<InterfaceElementId, ElementTransform>>,
  mode: WorkspaceMode,
  id: InterfaceElementId,
  next: ElementTransform,
  syncAllModes = false,
): Record<WorkspaceMode, Record<InterfaceElementId, ElementTransform>> {
  if (syncAllModes) {
    return {
      working: { ...layoutsByMode.working, [id]: { ...next } },
      gaming: { ...layoutsByMode.gaming, [id]: { ...next } },
      chill: { ...layoutsByMode.chill, [id]: { ...next } },
    };
  }
  return {
    ...layoutsByMode,
    [mode]: {
      ...layoutsByMode[mode],
      [id]: { ...next },
    },
  };
}

export function resetModeInterfaceLayout(
  layoutsByMode: Record<WorkspaceMode, Record<InterfaceElementId, ElementTransform>>,
  mode: WorkspaceMode,
  syncAllModes = false,
): Record<WorkspaceMode, Record<InterfaceElementId, ElementTransform>> {
  if (syncAllModes) {
    return createDefaultInterfaceLayoutsByMode();
  }
  return {
    ...layoutsByMode,
    [mode]: createDefaultInterfaceLayout(),
  };
}

export function clampElementScale(id: InterfaceElementId, scale: number): number {
  const { min, max } = ELEMENT_SCALE_LIMITS[id];
  if (!Number.isFinite(scale)) return 1;
  return Math.round(Math.min(max, Math.max(min, scale)) * 100) / 100;
}

export function clampElementOffset(
  dx: number,
  dy: number,
  baseRect: { left: number; top: number; width: number; height: number },
  viewportWidth: number,
  viewportHeight: number,
  margin = 8,
): { dx: number; dy: number } {
  const minDx = margin - baseRect.left;
  const maxDx = Math.max(minDx, viewportWidth - margin - (baseRect.left + baseRect.width));
  const minDy = margin - baseRect.top;
  const maxDy = Math.max(minDy, viewportHeight - margin - (baseRect.top + baseRect.height));

  return {
    dx: Math.round(Math.min(maxDx, Math.max(minDx, dx))),
    dy: Math.round(Math.min(maxDy, Math.max(minDy, dy))),
  };
}

export function clampWidgetWidth(width: number, min = 220, max = 520): number {
  if (!Number.isFinite(width)) return 276;
  return Math.round(Math.min(max, Math.max(min, width)));
}

export function hasCustomInterfaceLayout(
  layout: Record<InterfaceElementId, ElementTransform>,
): boolean {
  return INTERFACE_ELEMENT_IDS.some((id) => {
    const t = layout[id];
    return t.dx !== 0 || t.dy !== 0 || Math.abs(t.scale - 1) > 0.001;
  });
}

export type DockEdge = 'left' | 'right' | 'top' | 'bottom';

export function resolveShortcutsDockEdge(
  centerX: number,
  centerY: number,
  viewportWidth: number,
  viewportHeight: number,
): DockEdge {
  const safeW = Math.max(1, viewportWidth);
  const safeH = Math.max(1, viewportHeight);
  const clampedX = Math.max(0, Math.min(safeW, centerX));
  const clampedY = Math.max(0, Math.min(safeH, centerY));

  const distLeft = clampedX;
  const distRight = safeW - clampedX;
  const distTop = clampedY;
  const distBottom = safeH - clampedY;

  const minHorizontal = Math.min(distLeft, distRight);
  const minVertical = Math.min(distTop, distBottom);

  if (minHorizontal <= minVertical) {
    return distLeft <= distRight ? 'left' : 'right';
  }
  return distTop <= distBottom ? 'top' : 'bottom';
}
