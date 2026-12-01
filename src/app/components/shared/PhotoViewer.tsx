"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@iconify/react";
import { Spinner } from "flowbite-react";

export interface ViewerPhoto {
  key: string;
  title: string;
  url: string;
}

type View = { zoom: number; x: number; y: number; smooth: boolean };
type Point = { x: number; y: number };

const FIT: View = { zoom: 1, x: 0, y: 0, smooth: true };
const MAX_ZOOM = 10;
const ZOOM_STEP = 1.5;
const PADDING = 24;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const ToolButton = ({
  label,
  icon,
  onClick,
  disabled,
}: {
  label: string;
  icon: string;
  onClick: () => void;
  disabled?: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={label}
    aria-label={label}
    className="p-2 rounded-lg text-darklink hover:bg-lightgray hover:text-primary dark:hover:bg-white/5 disabled:opacity-40 disabled:pointer-events-none"
  >
    <Icon icon={icon} height={20} />
  </button>
);

// One photo: zoom is relative to "fits the screen" (1), pan is the photo
// centre's offset from the canvas centre in screen pixels.
const Stage = ({ photo, rotation, onRotate }: { photo: ViewerPhoto; rotation: number; onRotate: (by: number) => void }) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<View>(FIT);
  const [dragging, setDragging] = useState(false);

  useLayoutEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const sideways = Math.abs(rotation / 90) % 2 === 1;
  const imgW = size ? (sideways ? size.h : size.w) : 0;
  const imgH = size ? (sideways ? size.w : size.h) : 0;
  const fit = size && box.w > PADDING * 2 && box.h > PADDING * 2
    ? Math.min((box.w - PADDING * 2) / imgW, (box.h - PADDING * 2) / imgH)
    : 1;

  // Keeps the photo from being dragged off screen.
  const settle = useCallback(
    (v: View): View => {
      const scale = fit * v.zoom;
      const maxX = Math.max(0, (imgW * scale - box.w) / 2);
      const maxY = Math.max(0, (imgH * scale - box.h) / 2);
      return { ...v, x: clamp(v.x, -maxX, maxX), y: clamp(v.y, -maxY, maxY) };
    },
    [fit, imgW, imgH, box.w, box.h]
  );

  // Zooms keeping the point `at` (relative to the canvas centre) still.
  const zoomBy = useCallback(
    (factor: number, at: Point = { x: 0, y: 0 }, smooth = false) =>
      setView((v) => {
        const zoom = clamp(v.zoom * factor, 1, MAX_ZOOM);
        const k = zoom / v.zoom;
        return settle({ zoom, x: at.x - (at.x - v.x) * k, y: at.y - (at.y - v.y) * k, smooth });
      }),
    [settle]
  );

  const fromCentre = (clientX: number, clientY: number): Point => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: clientX - r.left - r.width / 2, y: clientY - r.top - r.height / 2 };
  };

  const rotate = useCallback(
    (by: number) => {
      onRotate(by);
      setView((v) => ({ ...v, x: 0, y: 0, smooth: true }));
    },
    [onRotate]
  );

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      // Trackpad pinches arrive as ctrl + wheel with small deltas.
      zoomBy(Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0015)), fromCentre(e.clientX, e.clientY));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomBy]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "+" || e.key === "=") zoomBy(ZOOM_STEP, undefined, true);
      else if (e.key === "-" || e.key === "_") zoomBy(1 / ZOOM_STEP, undefined, true);
      else if (e.key === "0") setView(FIT);
      else if (e.key === "r") rotate(90);
      else if (e.key === "R") rotate(-90);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomBy, rotate]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const all = pointers.current;
    const prev = all.get(e.pointerId);
    if (!prev) return;
    if (all.size === 1) {
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      setView((v) => settle({ ...v, x: v.x + dx, y: v.y + dy, smooth: false }));
    } else if (all.size === 2) {
      const other = [...all].find(([id]) => id !== e.pointerId)![1];
      const before = Math.hypot(prev.x - other.x, prev.y - other.y);
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (before > 0) zoomBy(after / before, fromCentre((e.clientX + other.x) / 2, (e.clientY + other.y) / 2));
    }
    all.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (!pointers.current.size) setDragging(false);
  };

  const shown = settle(view);
  const zoomedIn = shown.zoom > 1;

  return (
    <>
      <div
        ref={canvasRef}
        className={`relative flex-1 min-h-0 overflow-hidden bg-neutral-900 touch-none select-none ${
          zoomedIn ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
        }`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={(e) => (zoomedIn ? setView(FIT) : zoomBy(2.5, fromCentre(e.clientX, e.clientY), true))}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.url}
          alt={photo.title}
          referrerPolicy="no-referrer"
          draggable={false}
          onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          onError={() => setFailed(true)}
          className={`absolute left-1/2 top-1/2 max-w-none ${size ? "" : "opacity-0"} ${
            shown.smooth && !dragging ? "transition-transform duration-200 ease-out" : ""
          }`}
          style={{
            width: size?.w,
            height: size?.h,
            transform: `translate(-50%, -50%) translate(${shown.x}px, ${shown.y}px) rotate(${rotation}deg) scale(${fit * shown.zoom})`,
          }}
        />
        {!size && !failed && (
          <div className="absolute inset-0 grid place-items-center">
            <Spinner size="lg" />
          </div>
        )}
        {failed && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white/70">
            Couldn&apos;t load this photo. The link may have run out: close this and show the photos again.
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-t border-ld">
        <p className="text-xs text-darklink hidden md:block">
          Scroll or pinch to zoom · drag to move · double-click to zoom in or back out · R to rotate
        </p>
        <div className="flex items-center gap-1 ms-auto">
          <ToolButton label="Rotate left (Shift+R)" icon="solar:undo-left-round-linear" onClick={() => rotate(-90)} disabled={!size} />
          <ToolButton label="Rotate right (R)" icon="solar:undo-right-round-linear" onClick={() => rotate(90)} disabled={!size} />
          <span className="mx-2 h-5 w-px bg-border dark:bg-darkborder" />
          <ToolButton
            label="Zoom out (-)"
            icon="solar:magnifer-zoom-out-linear"
            onClick={() => zoomBy(1 / ZOOM_STEP, undefined, true)}
            disabled={!size || shown.zoom <= 1}
          />
          <span className="w-14 text-center text-sm tabular-nums text-darklink">
            {size ? `${Math.round(fit * shown.zoom * 100)}%` : "–"}
          </span>
          <ToolButton
            label="Zoom in (+)"
            icon="solar:magnifer-zoom-in-linear"
            onClick={() => zoomBy(ZOOM_STEP, undefined, true)}
            disabled={!size || shown.zoom >= MAX_ZOOM}
          />
          <button
            type="button"
            onClick={() => setView(FIT)}
            disabled={!size || (!zoomedIn && !shown.x && !shown.y)}
            title="Fit to screen (0)"
            className="ms-1 px-3 py-1.5 rounded-lg text-sm font-medium text-darklink hover:bg-lightgray hover:text-primary dark:hover:bg-white/5 disabled:opacity-40 disabled:pointer-events-none"
          >
            Fit
          </button>
        </div>
      </div>
    </>
  );
};

interface Props {
  photos: ViewerPhoto[];
  // The photo on screen; null when closed.
  openKey: string | null;
  onOpenKeyChange: (key: string | null) => void;
  title?: string;
  note?: React.ReactNode;
}

// A near full-screen viewer for checking documents: zoom, pan and rotate,
// arrows to move between photos. Rotation is kept per photo while it's open.
const PhotoViewer = ({ photos, openKey, onOpenKeyChange, title, note }: Props) => {
  const index = photos.findIndex((p) => p.key === openKey);
  const photo = index >= 0 ? photos[index] : null;
  const [turns, setTurns] = useState<Record<string, number>>({});
  const open = !!photo;

  const go = useCallback(
    (by: number) => {
      if (photos.length < 2 || index < 0) return;
      onOpenKeyChange(photos[(index + by + photos.length) % photos.length].key);
    },
    [photos, index, onOpenKeyChange]
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenKeyChange(null);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, go, onOpenKeyChange]);

  if (!photo) return null;

  const onRotate = (by: number) => setTurns((t) => ({ ...t, [photo.key]: (t[photo.key] ?? 0) + by }));

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-black/80 p-2 sm:p-4 lg:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onOpenKeyChange(null)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title || photo.title}
        className="flex h-full w-full flex-col overflow-hidden rounded-xl bg-white dark:bg-darkgray shadow-xl"
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-ld">
          <div className="flex items-center gap-3 min-w-0">
            {title && <h5 className="text-base font-semibold truncate hidden sm:block">{title}</h5>}
            {photos.length > 1 && (
              <div className="flex items-center gap-1 overflow-x-auto">
                {photos.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => onOpenKeyChange(p.key)}
                    className={`shrink-0 px-3 py-1.5 rounded-lg text-sm font-medium ${
                      p.key === photo.key
                        ? "bg-lightprimary text-primary"
                        : "text-darklink hover:bg-lightgray dark:hover:bg-white/5"
                    }`}
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {note && <span className="hidden sm:inline text-xs text-darklink tabular-nums me-2">{note}</span>}
            <a
              href={photo.url}
              target="_blank"
              rel="noreferrer noopener"
              title="Open in a new tab"
              aria-label="Open in a new tab"
              className="p-2 rounded-lg text-darklink hover:bg-lightgray hover:text-primary dark:hover:bg-white/5"
            >
              <Icon icon="solar:square-top-down-linear" height={20} />
            </a>
            <button
              type="button"
              onClick={() => onOpenKeyChange(null)}
              title="Close (Esc)"
              aria-label="Close"
              className="p-1.5 rounded-full text-darklink hover:bg-lightgray dark:hover:bg-white/5"
            >
              <Icon icon="solar:close-circle-linear" height={24} />
            </button>
          </div>
        </div>
        <div className="relative flex flex-1 min-h-0 flex-col">
          <Stage key={photo.url} photo={photo} rotation={turns[photo.key] ?? 0} onRotate={onRotate} />
          {photos.length > 1 &&
            [-1, 1].map((by) => (
              <button
                key={by}
                type="button"
                onClick={() => go(by)}
                aria-label={by < 0 ? "Previous photo" : "Next photo"}
                title={by < 0 ? "Previous (←)" : "Next (→)"}
                className={`absolute top-[calc(50%-1.5rem)] -translate-y-1/2 ${
                  by < 0 ? "left-3" : "right-3"
                } size-11 rounded-full grid place-items-center bg-black/50 text-white hover:bg-black/70`}
              >
                <Icon icon={by < 0 ? "solar:alt-arrow-left-linear" : "solar:alt-arrow-right-linear"} height={22} />
              </button>
            ))}
        </div>
      </div>
    </div>,
    document.body
  );
};

// For pages that draw their own thumbnails: call open(key) from one.
export function usePhotoViewer(photos: ViewerPhoto[], options: { title?: string; note?: React.ReactNode } = {}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  return {
    open: setOpenKey,
    viewer: <PhotoViewer photos={photos} openKey={openKey} onOpenKeyChange={setOpenKey} {...options} />,
  };
}

export default PhotoViewer;
