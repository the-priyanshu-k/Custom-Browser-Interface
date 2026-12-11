import { GripHorizontal, Maximize2, Minimize2, X } from 'lucide-react';
import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import type { WidgetId } from '../types/dashboard';
import { clampWidgetWidth } from '../utils/layoutCustomization';
import { clampWidgetPosition } from '../utils/widgets';

interface DraggableWidgetFrameProps {
  id: WidgetId;
  title: string;
  icon: ReactNode;
  x: number;
  y: number;
  width: number;
  minimized: boolean;
  zIndex: number;
  customizeHighlight?: boolean;
  accentHex?: string;
  surfaceStyle?: React.CSSProperties;
  headerExtra?: ReactNode;
  onMove: (x: number, y: number) => void;
  onResize: (width: number) => void;
  onFocus: () => void;
  onToggleMinimize: () => void;
  onClose: () => void;
  children: ReactNode;
}

export function DraggableWidgetFrame({
  id,
  title,
  icon,
  x,
  y,
  width,
  minimized,
  zIndex,
  customizeHighlight = false,
  surfaceStyle,
  headerExtra,
  onMove,
  onResize,
  onFocus,
  onToggleMinimize,
  onClose,
  children,
}: DraggableWidgetFrameProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);
  const [livePos, setLivePos] = useState<{ x: number; y: number } | null>(null);
  const [liveWidth, setLiveWidth] = useState<number | null>(null);

  const dragOriginRef = useRef<{
    pointerX: number;
    pointerY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const resizeOriginRef = useRef<{
    pointerX: number;
    startWidth: number;
  } | null>(null);

  const activeWidth = liveWidth ?? width;

  const clampedInitial =
    typeof window !== 'undefined'
      ? clampWidgetPosition(x, y, activeWidth, 240, window.innerWidth, window.innerHeight)
      : { x, y };

  const activeX = livePos ? livePos.x : clampedInitial.x;
  const activeY = livePos ? livePos.y : clampedInitial.y;

  useEffect(() => {
    if (!dragging) return;

    const handlePointerMove = (event: globalThis.PointerEvent) => {
      if (!dragOriginRef.current) return;
      const dx = event.clientX - dragOriginRef.current.pointerX;
      const dy = event.clientY - dragOriginRef.current.pointerY;
      const rectHeight = frameRef.current?.offsetHeight ?? 220;
      const clamped = clampWidgetPosition(
        dragOriginRef.current.startX + dx,
        dragOriginRef.current.startY + dy,
        activeWidth,
        rectHeight,
        window.innerWidth,
        window.innerHeight,
      );
      setLivePos(clamped);
    };

    const handlePointerUp = (event: globalThis.PointerEvent) => {
      if (dragOriginRef.current) {
        const dx = event.clientX - dragOriginRef.current.pointerX;
        const dy = event.clientY - dragOriginRef.current.pointerY;
        const rectHeight = frameRef.current?.offsetHeight ?? 220;
        const clamped = clampWidgetPosition(
          dragOriginRef.current.startX + dx,
          dragOriginRef.current.startY + dy,
          activeWidth,
          rectHeight,
          window.innerWidth,
          window.innerHeight,
        );
        onMove(clamped.x, clamped.y);
      }
      dragOriginRef.current = null;
      setDragging(false);
      setLivePos(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [dragging, onMove, activeWidth]);

  useEffect(() => {
    if (!resizing) return;

    const handlePointerMove = (event: globalThis.PointerEvent) => {
      if (!resizeOriginRef.current) return;
      const dx = event.clientX - resizeOriginRef.current.pointerX;
      setLiveWidth(clampWidgetWidth(resizeOriginRef.current.startWidth + dx));
    };

    const handlePointerUp = (event: globalThis.PointerEvent) => {
      if (resizeOriginRef.current) {
        const dx = event.clientX - resizeOriginRef.current.pointerX;
        onResize(clampWidgetWidth(resizeOriginRef.current.startWidth + dx));
      }
      resizeOriginRef.current = null;
      setResizing(false);
      setLiveWidth(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [resizing, onResize]);

  const handleHeaderPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (!customizeHighlight && (event.target as HTMLElement).closest('button, input, textarea')) return;
    if ((event.target as HTMLElement).closest('[data-widget-resize-handle]')) return;
    event.preventDefault();
    onFocus();
    dragOriginRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      startX: activeX,
      startY: activeY,
    };
    setDragging(true);
    setLivePos({ x: activeX, y: activeY });
  };

  const handleResizePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    onFocus();
    resizeOriginRef.current = {
      pointerX: event.clientX,
      startWidth: activeWidth,
    };
    setResizing(true);
    setLiveWidth(activeWidth);
  };

  return (
    <section
      ref={frameRef}
      data-widget-id={id}
      data-widget-x={activeX}
      data-widget-y={activeY}
      data-widget-width={activeWidth}
      aria-label={`${title} widget`}
      onPointerDown={(event) => {
        onFocus();
        if (customizeHighlight) {
          handleHeaderPointerDown(event);
        }
      }}
      className={`glass-search pointer-events-auto fixed flex flex-col overflow-hidden rounded-2xl shadow-[0_18px_46px_rgba(0,0,0,0.45)] transition-shadow duration-150 ${
        dragging || resizing ? 'ring-1 ring-white/45 shadow-[0_24px_60px_rgba(0,0,0,0.62)]' : ''
      } ${customizeHighlight ? (dragging ? 'cursor-grabbing select-none' : 'cursor-grab select-none') : ''}`}
      style={{
        left: `${activeX}px`,
        top: `${activeY}px`,
        width: `${activeWidth}px`,
        zIndex,
        transition:
          dragging || resizing
            ? 'none'
            : 'left 300ms cubic-bezier(0.22, 1, 0.36, 1), top 300ms cubic-bezier(0.22, 1, 0.36, 1), width 300ms cubic-bezier(0.22, 1, 0.36, 1)',
        ...(customizeHighlight
          ? {
              outline: `1.5px dashed ${dragging || resizing ? '#ffffff' : 'rgba(255, 255, 255, 0.85)'}`,
              outlineOffset: '3px',
            }
          : undefined),
        ...surfaceStyle,
      }}
    >
      {/* Draggable Header Handle */}
      <div
        data-widget-drag-handle={id}
        onPointerDown={!customizeHighlight ? handleHeaderPointerDown : undefined}
        className={`flex touch-none items-center justify-between gap-2 border-b border-white/[0.1] px-3.5 py-2.5 select-none ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <GripHorizontal className="h-3.5 w-3.5 shrink-0 text-white/45" aria-hidden="true" />
          <span className="shrink-0">{icon}</span>
          <h3 className="truncate font-display text-xs font-semibold tracking-[0.01em] text-white/95">
            {title}
          </h3>
        </div>

        <div
          inert={customizeHighlight || undefined}
          className={`flex shrink-0 items-center gap-1 ${customizeHighlight ? 'pointer-events-none opacity-45' : ''}`}
        >
          {headerExtra}
          <button
            type="button"
            onClick={onToggleMinimize}
            aria-label={minimized ? `Expand ${title}` : `Minimize ${title}`}
            title={minimized ? 'Expand' : 'Minimize'}
            className="flex h-6 w-6 items-center justify-center rounded-md text-slate-300/80 transition-colors hover:bg-white/[0.12] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {minimized ? (
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Minimize2 className="h-3 w-3" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title} widget`}
            title="Hide widget"
            className="flex h-6 w-6 items-center justify-center rounded-md text-slate-300/80 transition-colors hover:bg-rose-500/25 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {!minimized && (
        <div
          inert={customizeHighlight || undefined}
          className={`p-3.5 ${customizeHighlight ? 'pointer-events-none select-none' : ''}`}
        >
          {children}
        </div>
      )}

      {/* Bottom-Right Resize Grip */}
      {!minimized && (
        <button
          type="button"
          data-widget-resize-handle={id}
          onPointerDown={handleResizePointerDown}
          aria-label={`Resize ${title} widget`}
          title="Drag corner to resize"
          className="absolute right-0.5 bottom-0.5 flex h-4 w-4 cursor-ew-resize touch-none items-end justify-end rounded-br-xl p-0.5 text-white/35 transition-colors hover:text-white/80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400"
        >
          <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" aria-hidden="true">
            <path
              d="M2 9L9 2M5.5 9L9 5.5"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}
    </section>
  );
}
