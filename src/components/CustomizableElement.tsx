import { Move, RotateCcw } from 'lucide-react';
import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import type { ElementTransform, InterfaceElementId } from '../types/dashboard';
import {
  INTERFACE_ELEMENT_LABELS,
  clampElementOffset,
  clampElementScale,
} from '../utils/layoutCustomization';

interface CustomizableElementProps {
  id: InterfaceElementId;
  customizeMode: boolean;
  transform: ElementTransform;
  accentHex: string;
  transformOrigin?: string;
  className?: string;
  directDragHandleSelector?: string;
  onLiveTransform?: (live: ElementTransform | null) => void;
  onChange: (next: ElementTransform) => void;
  children: ReactNode;
}

export function CustomizableElement({
  id,
  customizeMode,
  transform,
  transformOrigin = 'center center',
  className = '',
  directDragHandleSelector,
  onLiveTransform,
  onChange,
  children,
}: CustomizableElementProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);
  const [liveTransform, setLiveTransform] = useState<ElementTransform | null>(null);

  const dragOriginRef = useRef<{
    pointerX: number;
    pointerY: number;
    startDx: number;
    startDy: number;
    baseRect: { left: number; top: number; width: number; height: number };
  } | null>(null);

  const resizeOriginRef = useRef<{
    pointerX: number;
    pointerY: number;
    startScale: number;
    baseDiagonal: number;
  } | null>(null);

  const active = liveTransform ?? transform;
  const label = INTERFACE_ELEMENT_LABELS[id];
  const isModified = active.dx !== 0 || active.dy !== 0 || Math.abs(active.scale - 1) > 0.001;

  useEffect(() => {
    if (!dragging) return;

    const handlePointerMove = (event: globalThis.PointerEvent) => {
      if (!dragOriginRef.current) return;
      const deltaX = event.clientX - dragOriginRef.current.pointerX;
      const deltaY = event.clientY - dragOriginRef.current.pointerY;
      const clamped = clampElementOffset(
        dragOriginRef.current.startDx + deltaX,
        dragOriginRef.current.startDy + deltaY,
        dragOriginRef.current.baseRect,
        window.innerWidth,
        window.innerHeight,
      );
      const next: ElementTransform = {
        scale: transform.scale,
        dx: clamped.dx,
        dy: clamped.dy,
      };
      setLiveTransform(next);
      onLiveTransform?.(next);
    };

    const handlePointerUp = (event: globalThis.PointerEvent) => {
      if (dragOriginRef.current) {
        const deltaX = event.clientX - dragOriginRef.current.pointerX;
        const deltaY = event.clientY - dragOriginRef.current.pointerY;
        const clamped = clampElementOffset(
          dragOriginRef.current.startDx + deltaX,
          dragOriginRef.current.startDy + deltaY,
          dragOriginRef.current.baseRect,
          window.innerWidth,
          window.innerHeight,
        );
        onChange({
          dx: clamped.dx,
          dy: clamped.dy,
          scale: transform.scale,
        });
      }
      dragOriginRef.current = null;
      setDragging(false);
      setLiveTransform(null);
      onLiveTransform?.(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [dragging, onChange, onLiveTransform, transform.scale]);

  useEffect(() => {
    if (!resizing) return;

    const handlePointerMove = (event: globalThis.PointerEvent) => {
      if (!resizeOriginRef.current) return;
      const delta =
        (event.clientX - resizeOriginRef.current.pointerX) * 0.7 +
        (event.clientY - resizeOriginRef.current.pointerY) * 0.5;
      const nextScale = clampElementScale(
        id,
        resizeOriginRef.current.startScale + delta / Math.max(90, resizeOriginRef.current.baseDiagonal),
      );
      setLiveTransform((prev) => ({
        dx: prev?.dx ?? transform.dx,
        dy: prev?.dy ?? transform.dy,
        scale: nextScale,
      }));
    };

    const handlePointerUp = (event: globalThis.PointerEvent) => {
      if (resizeOriginRef.current) {
        const delta =
          (event.clientX - resizeOriginRef.current.pointerX) * 0.7 +
          (event.clientY - resizeOriginRef.current.pointerY) * 0.5;
        const nextScale = clampElementScale(
          id,
          resizeOriginRef.current.startScale + delta / Math.max(90, resizeOriginRef.current.baseDiagonal),
        );
        onChange({
          dx: transform.dx,
          dy: transform.dy,
          scale: nextScale,
        });
      }
      resizeOriginRef.current = null;
      setResizing(false);
      setLiveTransform(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [resizing, id, onChange, transform.dx, transform.dy]);

  const handleDragPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const isDirectHandle = Boolean(directDragHandleSelector && target.closest(directDragHandleSelector));
    if (!customizeMode && !isDirectHandle) return;
    if (target.closest('[data-customize-control]')) return;
    event.preventDefault();
    event.stopPropagation();

    const rect = wrapperRef.current?.getBoundingClientRect();
    const baseRect = rect
      ? {
          left: rect.left - active.dx,
          top: rect.top - active.dy,
          width: rect.width,
          height: rect.height,
        }
      : { left: 0, top: 0, width: 120, height: 60 };

    dragOriginRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      startDx: active.dx,
      startDy: active.dy,
      baseRect,
    };
    setDragging(true);
    setLiveTransform(active);
  };

  const handleResizePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const rect = wrapperRef.current?.getBoundingClientRect();
    const baseDiagonal = rect ? Math.hypot(rect.width, rect.height) : 140;
    resizeOriginRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      startScale: active.scale,
      baseDiagonal,
    };
    setResizing(true);
    setLiveTransform(active);
  };

  const hasTransform = active.dx !== 0 || active.dy !== 0 || Math.abs(active.scale - 1) > 0.001;

  return (
    <div
      ref={wrapperRef}
      data-customizable-id={id}
      data-customizable-dx={active.dx}
      data-customizable-dy={active.dy}
      data-customizable-scale={active.scale}
      onPointerDown={customizeMode || directDragHandleSelector ? handleDragPointerDown : undefined}
      className={`relative ${customizeMode ? 'pointer-events-auto touch-none select-none' : ''} ${
        dragging ? 'z-[60] cursor-grabbing' : customizeMode ? 'z-50 cursor-grab' : ''
      } ${className}`}
      style={{
        transform: hasTransform
          ? `translate3d(${active.dx}px, ${active.dy}px, 0) scale(${active.scale})`
          : 'translate3d(0px, 0px, 0) scale(1)',
        transformOrigin,
        transition:
          dragging || resizing
            ? 'none'
            : 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {/* Keep children completely inert during Customize Mode so buttons/links/inputs never open or trigger */}
      <div
        inert={customizeMode || undefined}
        onClickCapture={(event) => {
          if (customizeMode) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
        className={customizeMode ? 'pointer-events-none select-none' : undefined}
      >
        {children}
      </div>

      {/* Full-cover transparent drag shield during Customize Mode so even pointer-events-auto children cannot be clicked */}
      {customizeMode && (
        <div
          aria-hidden="true"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          className={`pointer-events-auto absolute -inset-2 z-10 rounded-2xl ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        />
      )}

      {/* Interactive Customize Mode Overlay Frame */}
      {customizeMode && (
        <div
          data-customize-outline="true"
          className="pointer-events-none absolute -inset-2 z-20 rounded-2xl transition-colors"
          style={{
            border: `1.5px dashed ${dragging || resizing ? '#ffffff' : 'rgba(255, 255, 255, 0.85)'}`,
            backgroundColor: dragging || resizing ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.22)',
            boxShadow: dragging || resizing ? '0 0 24px rgba(255, 255, 255, 0.28)' : undefined,
          }}
        >
          {/* Element Name + Scale Badge */}
          <div
            className={`pointer-events-auto absolute flex items-center gap-1 whitespace-nowrap rounded-md bg-slate-950/90 px-2 py-0.5 text-[10px] font-medium text-white ring-1 ring-white/15 ${
              id === 'settingsButton' ? 'right-0' : 'left-0'
            } ${
              id === 'modeSwitcher' ||
              (id === 'shortcuts' &&
                active.dy < -(typeof window !== 'undefined' ? window.innerHeight / 2 - 70 : 380))
                ? '-bottom-7'
                : '-top-6'
            }`}
          >
            <Move className="h-2.5 w-2.5 text-white" aria-hidden="true" />
            <span>{label}</span>
            {Math.abs(active.scale - 1) > 0.01 && (
              <span className="font-mono text-slate-300 tabular-nums">
                {Math.round(active.scale * 100)}%
              </span>
            )}
            {isModified && (
              <button
                type="button"
                data-customize-control="reset"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange({ dx: 0, dy: 0, scale: 1 });
                }}
                aria-label={`Reset ${label} position and size`}
                title={`Reset ${label}`}
                className="ml-0.5 flex h-3.5 w-3.5 items-center justify-center rounded text-slate-300 hover:bg-white/15 hover:text-white"
              >
                <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Bottom-Right Drag-to-Resize Corner Handle */}
          <button
            type="button"
            data-customize-control="resize"
            data-customize-resize={id}
            onPointerDown={handleResizePointerDown}
            aria-label={`Resize ${label}`}
            title={`Drag to resize ${label}`}
            className="pointer-events-auto absolute -right-2 -bottom-2 flex h-5 w-5 cursor-nwse-resize touch-none items-center justify-center rounded-full border border-white/90 bg-white text-slate-950 shadow-[0_2px_10px_rgba(0,0,0,0.6)] transition-transform hover:scale-115 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" aria-hidden="true">
              <path
                d="M2.5 7.5L7.5 2.5M5.5 7.5L7.5 5.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
