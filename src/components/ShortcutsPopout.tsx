import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  LayoutGrid,
  Pencil,
  Pin,
  Plus,
  Trash2,
} from 'lucide-react';
import { type CSSProperties, type DragEvent, useEffect, useRef, useState } from 'react';
import { MODE_THEMES } from '../data/defaults';
import type { ElementTransform, ModeThemeMeta, ShortcutItem, WorkspaceMode } from '../types/dashboard';
import { type DockEdge, resolveShortcutsDockEdge } from '../utils/layoutCustomization';
import { isEmbeddedInIframe } from '../utils/search';
import { isShortcutPinned, sortShortcutsWithPins } from '../utils/shortcuts';
import { CustomizableElement } from './CustomizableElement';
import { ShortcutIcon } from './ShortcutIcon';

interface ShortcutsPopoutProps {
  shortcuts: ShortcutItem[];
  activeMode: WorkspaceMode;
  theme?: ModeThemeMeta;
  customizeMode: boolean;
  transform: ElementTransform;
  onChangeTransform: (next: ElementTransform) => void;
  onAddClick: () => void;
  onEditClick: (shortcut: ShortcutItem) => void;
  onDeleteClick: (shortcut: ShortcutItem) => void;
  onTogglePin: (shortcut: ShortcutItem) => void;
  onReorder: (sourceId: string, targetId: string) => void;
  onVisitSite?: (site: { title: string; url: string }) => void;
}

const BUTTON_BASE_SIZE = 40;
const BUTTON_BASE_LEFT = 16;

function DirectionalArrow({ edge, open }: { edge: DockEdge; open: boolean }) {
  // When closed, arrow points INWARD toward the center of the screen from its docked edge.
  // When open, arrow points BACK toward its docked edge to indicate collapse.
  const direction: 'left' | 'right' | 'up' | 'down' =
    edge === 'left'
      ? open
        ? 'left'
        : 'right'
      : edge === 'right'
        ? open
          ? 'right'
          : 'left'
        : edge === 'top'
          ? open
            ? 'up'
            : 'down'
          : open
            ? 'down'
            : 'up';

  switch (direction) {
    case 'right':
      return (
        <ChevronRight
          data-arrow-direction="right"
          className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      );
    case 'left':
      return (
        <ChevronLeft
          data-arrow-direction="left"
          className="h-4 w-4 transition-transform group-hover:-translate-x-0.5"
          aria-hidden="true"
        />
      );
    case 'down':
      return (
        <ChevronDown
          data-arrow-direction="down"
          className="h-4 w-4 transition-transform group-hover:translate-y-0.5"
          aria-hidden="true"
        />
      );
    case 'up':
      return (
        <ChevronUp
          data-arrow-direction="up"
          className="h-4 w-4 transition-transform group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
      );
  }
}

export function ShortcutsPopout({
  shortcuts,
  activeMode,
  theme: customTheme,
  customizeMode,
  transform,
  onChangeTransform,
  onAddClick,
  onEditClick,
  onDeleteClick,
  onTogglePin,
  onReorder,
  onVisitSite,
}: ShortcutsPopoutProps) {
  const [open, setOpen] = useState(false);
  const [liveTransform, setLiveTransform] = useState<ElementTransform | null>(null);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1440,
    height: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const panelRef = useRef<HTMLElement>(null);
  const buttonWrapRef = useRef<HTMLDivElement>(null);

  const theme = customTheme ?? MODE_THEMES[activeMode];
  const orderedShortcuts = sortShortcutsWithPins(shortcuts);
  const pinnedCount = orderedShortcuts.filter(isShortcutPinned).length;
  const openInNewTab = isEmbeddedInIframe();

  const activeTransform = liveTransform ?? transform;
  const scaledHalf = (BUTTON_BASE_SIZE * activeTransform.scale) / 2;
  const buttonCenterX = BUTTON_BASE_LEFT + BUTTON_BASE_SIZE / 2 + activeTransform.dx;
  const buttonCenterY = viewport.height / 2 + activeTransform.dy;

  const dockEdge: DockEdge = resolveShortcutsDockEdge(
    buttonCenterX,
    buttonCenterY,
    viewport.width,
    viewport.height,
  );
  const isHorizontalPanel = dockEdge === 'top' || dockEdge === 'bottom';

  useEffect(() => {
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (customizeMode) setOpen(false);
  }, [customizeMode]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (panelRef.current?.contains(target) || buttonWrapRef.current?.contains(target)) return;
      if (target.closest('[role="dialog"]')) return;
      setOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const handleDragStart = (event: DragEvent<HTMLDivElement>, id: string) => {
    setDraggingId(id);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>, id: string) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (dragOverId !== id) {
      setDragOverId(id);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>, targetId: string) => {
    event.preventDefault();
    const sourceId = draggingId || event.dataTransfer.getData('text/plain');
    if (sourceId && sourceId !== targetId) {
      onReorder(sourceId, targetId);
    }
    setDraggingId(null);
    setDragOverId(null);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverId(null);
  };

  // Compute clamped fixed coordinates so the panel always opens cleanly from the button's docked side
  const panelMargin = 16;
  const gap = 12;
  const panelWidth = isHorizontalPanel
    ? Math.min(540, Math.max(300, viewport.width - panelMargin * 2))
    : 304;
  const estimatedPanelHeight = isHorizontalPanel
    ? Math.min(340, Math.round(viewport.height * 0.46))
    : Math.min(540, Math.round(viewport.height * 0.72));

  const buttonLeft = buttonCenterX - scaledHalf;
  const buttonRight = buttonCenterX + scaledHalf;
  const buttonTop = buttonCenterY - scaledHalf;
  const buttonBottom = buttonCenterY + scaledHalf;

  const panelPositionStyle: CSSProperties = (() => {
    if (dockEdge === 'left') {
      const left = Math.min(
        Math.max(panelMargin, buttonRight + gap),
        Math.max(panelMargin, viewport.width - panelWidth - panelMargin),
      );
      const top = Math.min(
        Math.max(panelMargin, buttonCenterY - estimatedPanelHeight / 2),
        Math.max(panelMargin, viewport.height - estimatedPanelHeight - panelMargin),
      );
      return { left: `${Math.round(left)}px`, top: `${Math.round(top)}px`, width: `${panelWidth}px` };
    }

    if (dockEdge === 'right') {
      const right = Math.min(
        Math.max(panelMargin, viewport.width - buttonLeft + gap),
        Math.max(panelMargin, viewport.width - panelWidth - panelMargin),
      );
      const top = Math.min(
        Math.max(panelMargin, buttonCenterY - estimatedPanelHeight / 2),
        Math.max(panelMargin, viewport.height - estimatedPanelHeight - panelMargin),
      );
      return { right: `${Math.round(right)}px`, top: `${Math.round(top)}px`, width: `${panelWidth}px` };
    }

    if (dockEdge === 'top') {
      const left = Math.min(
        Math.max(panelMargin, buttonCenterX - panelWidth / 2),
        Math.max(panelMargin, viewport.width - panelWidth - panelMargin),
      );
      const top = Math.min(
        Math.max(panelMargin, buttonBottom + gap),
        Math.max(panelMargin, viewport.height - estimatedPanelHeight - panelMargin),
      );
      return { left: `${Math.round(left)}px`, top: `${Math.round(top)}px`, width: `${panelWidth}px` };
    }

    // dockEdge === 'bottom'
    const left = Math.min(
      Math.max(panelMargin, buttonCenterX - panelWidth / 2),
      Math.max(panelMargin, viewport.width - panelWidth - panelMargin),
    );
    const bottom = Math.min(
      Math.max(panelMargin, viewport.height - buttonTop + gap),
      Math.max(panelMargin, viewport.height - estimatedPanelHeight - panelMargin),
    );
    return { left: `${Math.round(left)}px`, bottom: `${Math.round(bottom)}px`, width: `${panelWidth}px` };
  })();

  const closedTransformClass =
    dockEdge === 'left'
      ? '-translate-x-3 scale-95 opacity-0 origin-left'
      : dockEdge === 'right'
        ? 'translate-x-3 scale-95 opacity-0 origin-right'
        : dockEdge === 'top'
          ? '-translate-y-3 scale-95 opacity-0 origin-top'
          : 'translate-y-3 scale-95 opacity-0 origin-bottom';

  return (
    <div
      data-testid="shortcuts-popout"
      data-open={open ? 'true' : 'false'}
      data-dock-edge={dockEdge}
      className={`pointer-events-none fixed inset-0 ${customizeMode ? 'z-50' : 'z-35'}`}
    >
      {/* Floating Edge-Aware Shortcuts Panel */}
      <aside
        ref={panelRef}
        id="shortcuts-drawer-panel"
        data-panel-edge={dockEdge}
        data-theme-palette="monochrome-bw"
        aria-label={`${theme.label} shortcuts`}
        aria-hidden={!open}
        inert={!open || customizeMode || undefined}
        style={panelPositionStyle}
        className={`fixed flex flex-col rounded-3xl border border-white/15 bg-neutral-950/92 p-4 shadow-[0_24px_60px_rgba(0,0,0,0.72)] backdrop-blur-2xl transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isHorizontalPanel ? 'max-h-[min(52vh,340px)]' : 'max-h-[min(74vh,540px)]'
        } ${
          open && !customizeMode
            ? 'pointer-events-auto translate-x-0 translate-y-0 scale-100 opacity-100'
            : `pointer-events-none ${closedTransformClass}`
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/12 pb-3">
          <div className="flex items-center gap-2">
            <LayoutGrid
              className="h-4 w-4 shrink-0 text-white"
              aria-hidden="true"
            />
            <h2 className="font-display text-sm font-medium text-white">
              {theme.label} shortcuts
            </h2>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-neutral-400">
            {pinnedCount > 0 ? `${pinnedCount} pinned · ${orderedShortcuts.length}` : orderedShortcuts.length}
          </span>
        </div>

        {/* Shortcuts Tile Grid (2 cols for left/right vertical drawer, 4 cols for top/bottom horizontal panel) */}
        <div className="nocturne-scroll mt-3.5 flex-1 overflow-y-auto pr-0.5">
          <div
            data-testid="shortcuts-grid"
            className={`grid gap-2.5 ${
              isHorizontalPanel ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-2'
            }`}
          >
            {orderedShortcuts.map((shortcut) => {
              const hasUrl = Boolean(shortcut.url.trim());
              const isPinned = isShortcutPinned(shortcut);
              const isDragging = draggingId === shortcut.id;
              const isDropTarget = dragOverId === shortcut.id && draggingId !== shortcut.id;

              return (
                <div
                  key={shortcut.id}
                  data-testid={`shortcut-tile-${shortcut.id}`}
                  data-shortcut-name={shortcut.name}
                  data-pinned={isPinned ? 'true' : 'false'}
                  draggable
                  onDragStart={(e) => handleDragStart(e, shortcut.id)}
                  onDragOver={(e) => handleDragOver(e, shortcut.id)}
                  onDragLeave={() => {
                    if (dragOverId === shortcut.id) setDragOverId(null);
                  }}
                  onDrop={(e) => handleDrop(e, shortcut.id)}
                  onDragEnd={handleDragEnd}
                  className={`group relative rounded-2xl transition-all duration-200 ${
                    isDragging ? 'scale-95 opacity-45' : 'opacity-100'
                  }`}
                  style={
                    isDropTarget
                      ? { boxShadow: '0 0 0 2px #ffffff' }
                      : isPinned
                        ? { boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.3)' }
                        : undefined
                  }
                >
                  {hasUrl ? (
                    <a
                      href={shortcut.url}
                      target={openInNewTab ? '_blank' : '_self'}
                      rel="noopener noreferrer"
                      tabIndex={open ? 0 : -1}
                      onClick={() => onVisitSite?.({ title: shortcut.name, url: shortcut.url })}
                      className={`flex h-[92px] w-full flex-col items-center justify-center gap-2 rounded-2xl border px-2.5 py-2.5 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
                        isPinned
                          ? 'border-white/30 bg-white/[0.08]'
                          : 'border-white/[0.1] bg-white/[0.04]'
                      }`}
                    >
                      <div className="transition-transform duration-200 group-hover:scale-105">
                        <ShortcutIcon shortcut={shortcut} size="sm" />
                      </div>
                      <span className="max-w-full truncate text-xs font-medium text-white/95">
                        {shortcut.name}
                      </span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      tabIndex={open ? 0 : -1}
                      onClick={() => onEditClick(shortcut)}
                      className={`flex h-[92px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl border px-2.5 py-2.5 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
                        isPinned
                          ? 'border-white/30 bg-white/[0.08]'
                          : 'border-white/[0.1] bg-white/[0.04]'
                      }`}
                    >
                      <div className="transition-transform duration-200 group-hover:scale-105">
                        <ShortcutIcon shortcut={shortcut} size="sm" />
                      </div>
                      <div className="flex max-w-full flex-col items-center">
                        <span className="max-w-full truncate text-xs font-medium text-white/95">
                          {shortcut.name}
                        </span>
                        <span className="text-[10px] text-neutral-400 group-hover:text-white">
                          Set URL
                        </span>
                      </div>
                    </button>
                  )}

                  {/* Subtle monochrome hover ring */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                    style={{
                      boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.28)',
                    }}
                  />

                  {/* Pin / Unpin toggle (top-left; always white/black monochrome when pinned) */}
                  <button
                    type="button"
                    data-testid={`pin-shortcut-${shortcut.id}`}
                    tabIndex={open ? 0 : -1}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (e.detail > 0) {
                        e.currentTarget.blur();
                      }
                      onTogglePin(shortcut);
                    }}
                    aria-pressed={isPinned}
                    aria-label={isPinned ? `Unpin ${shortcut.name}` : `Pin ${shortcut.name}`}
                    title={isPinned ? 'Unpin shortcut' : 'Pin shortcut to top'}
                    className={`absolute top-1 left-1 z-10 flex h-5 w-5 items-center justify-center rounded-md ring-1 transition-transform duration-150 ${
                      isPinned
                        ? 'bg-white text-black opacity-100 ring-white/40 hover:scale-105'
                        : 'bg-black/90 text-neutral-300 opacity-0 ring-white/15 hover:bg-neutral-800 hover:text-white group-hover:opacity-100 group-focus-within:opacity-100'
                    }`}
                  >
                    <Pin
                      className={`h-2.5 w-2.5 ${isPinned ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                  </button>

                  {/* Edit & Remove hover controls */}
                  <div className="absolute top-1 right-1 z-10 flex items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
                    <button
                      type="button"
                      tabIndex={open ? 0 : -1}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onEditClick(shortcut);
                      }}
                      aria-label={`Edit ${shortcut.name}`}
                      className="flex h-5 w-5 items-center justify-center rounded-md bg-black/90 text-neutral-300 ring-1 ring-white/15 transition-colors hover:bg-neutral-800 hover:text-white"
                    >
                      <Pencil className="h-2.5 w-2.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      tabIndex={open ? 0 : -1}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onDeleteClick(shortcut);
                      }}
                      aria-label={`Remove ${shortcut.name}`}
                      className="flex h-5 w-5 items-center justify-center rounded-md bg-black/90 text-neutral-300 ring-1 ring-white/15 transition-colors hover:bg-white hover:text-black"
                    >
                      <Trash2 className="h-2.5 w-2.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}

            {/* + Add Shortcut Tile */}
            <button
              type="button"
              tabIndex={open ? 0 : -1}
              onClick={onAddClick}
              aria-label="Add shortcut"
              className="group flex h-[92px] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/22 bg-white/[0.02] px-2.5 py-2.5 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-white/50 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.08] text-neutral-200 transition-transform duration-200 group-hover:scale-105 group-hover:bg-white group-hover:text-black">
                <Plus className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="text-xs font-medium text-neutral-300 group-hover:text-white">
                Add shortcut
              </span>
            </button>
          </div>
        </div>
      </aside>

      {/* Floating Circular Directional Arrow Handle (Draggable & Resizable in Customize Mode) */}
      <div
        ref={buttonWrapRef}
        className="pointer-events-none fixed top-1/2 left-4 z-40 -translate-y-1/2"
      >
        <CustomizableElement
          id="shortcuts"
          customizeMode={customizeMode}
          transform={transform}
          accentHex="#ffffff"
          onLiveTransform={setLiveTransform}
          onChange={onChangeTransform}
        >
          <button
            type="button"
            data-testid="shortcuts-toggle-button"
            onClick={() => {
              if (customizeMode) return;
              setOpen((prev) => !prev);
            }}
            aria-expanded={open}
            aria-controls="shortcuts-drawer-panel"
            aria-label={open ? 'Collapse shortcuts panel' : 'Expand shortcuts panel'}
            title={open ? 'Hide shortcuts' : 'Show shortcuts'}
            className={`pointer-events-auto group flex h-10 w-10 shrink-0 items-center justify-center rounded-full border shadow-[0_8px_24px_rgba(0,0,0,0.48)] backdrop-blur-xl transition-all duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              open
                ? 'border-white bg-white text-black'
                : 'border-white/20 bg-neutral-950/88 text-white/85 hover:border-white/45 hover:bg-black hover:text-white'
            }`}
          >
            <DirectionalArrow edge={dockEdge} open={open} />
          </button>
        </CustomizableElement>
      </div>
    </div>
  );
}
