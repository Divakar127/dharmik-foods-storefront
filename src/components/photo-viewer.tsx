"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Icon } from "./icons";
import { OptimizedImage } from "./optimized-image";

const maxZoom = 5;
type View = { scale: number; x: number; y: number };
type Point = { x: number; y: number };
const whole: View = { scale: 1, x: 0, y: 0 };

/** Full-screen photo viewer: pinch, wheel, double-tap or buttons to zoom, drag to move, swipe or arrows to change photo. */
export function PhotoViewer({ name, images, start, onClose }: { name: string; images: string[]; start: number; onClose: (index: number) => void }) {
  const dialog = useRef<HTMLDialogElement>(null), stage = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);
  const [view, setView] = useState<View>(whole);
  const [moving, setMoving] = useState(false);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef({ travelled: 0, startX: 0, startY: 0, pinched: false, tapAt: 0, tapX: 0, tapY: 0 });

  useEffect(() => {
    const element = dialog.current;
    if (!element?.open) element?.showModal();
    const before = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = before; };
  }, []);

  // Keep the photo from being dragged off the screen.
  function bounded(next: View): View {
    const box = stage.current?.getBoundingClientRect();
    if (!box || next.scale <= 1) return whole;
    const side = Math.min(box.width, box.height) * next.scale;
    const limitX = Math.max(0, (side - box.width) / 2), limitY = Math.max(0, (side - box.height) / 2);
    return { scale: next.scale, x: Math.max(-limitX, Math.min(limitX, next.x)), y: Math.max(-limitY, Math.min(limitY, next.y)) };
  }
  /** Zoom so that the spot under the finger or cursor stays where it is. */
  function zoomAt(factor: number, client?: Point) {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return;
    const at = client ? { x: client.x - box.left - box.width / 2, y: client.y - box.top - box.height / 2 } : { x: 0, y: 0 };
    setView(current => {
      const scale = Math.max(1, Math.min(maxZoom, current.scale * factor)), ratio = scale / current.scale;
      return bounded({ scale, x: at.x - (at.x - current.x) * ratio, y: at.y - (at.y - current.y) * ratio });
    });
  }
  function go(next: number) {
    if (images.length < 2) return;
    setIndex((next + images.length) % images.length); setView(whole);
  }

  // React attaches wheel listeners as passive, which cannot stop the page behind from scrolling.
  const wheel = useRef<(event: WheelEvent) => void>(() => {});
  useEffect(() => { wheel.current = event => { event.preventDefault(); zoomAt(Math.exp(-event.deltaY * 0.0022), { x: event.clientX, y: event.clientY }); }; });
  useEffect(() => {
    const element = stage.current, listen = (event: WheelEvent) => wheel.current(event);
    element?.addEventListener("wheel", listen, { passive: false });
    return () => element?.removeEventListener("wheel", listen);
  }, []);

  function down(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    if (!pointers.current.size) Object.assign(gesture.current, { travelled: 0, startX: event.clientX, startY: event.clientY, pinched: false });
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size > 1) gesture.current.pinched = true;
    setMoving(true);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const last = pointers.current.get(event.pointerId);
    if (!last) return;
    const now = { x: event.clientX, y: event.clientY };
    const other = [...pointers.current].find(([id]) => id !== event.pointerId)?.[1];
    pointers.current.set(event.pointerId, now);
    if (other) {
      const before = Math.hypot(last.x - other.x, last.y - other.y), after = Math.hypot(now.x - other.x, now.y - other.y);
      if (before > 0) zoomAt(after / before, { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 });
      return;
    }
    gesture.current.travelled += Math.hypot(now.x - last.x, now.y - last.y);
    setView(current => current.scale > 1 ? bounded({ ...current, x: current.x + now.x - last.x, y: current.y + now.y - last.y }) : current);
  }
  function up(event: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.delete(event.pointerId)) return;
    if (pointers.current.size) return;
    setMoving(false);
    const state = gesture.current;
    if (state.pinched || event.type === "pointercancel") return;
    const acrossX = event.clientX - state.startX, acrossY = event.clientY - state.startY;
    if (view.scale === 1 && Math.abs(acrossX) > 45 && Math.abs(acrossX) > Math.abs(acrossY) * 1.3) { go(index + (acrossX < 0 ? 1 : -1)); return; }
    if (state.travelled > 8) return;
    const point = { x: event.clientX, y: event.clientY };
    const doubled = event.timeStamp - state.tapAt < 320 && Math.hypot(point.x - state.tapX, point.y - state.tapY) < 30;
    // A click zooms at once with a mouse; on touch it takes a double tap, so a stray tap does nothing.
    if (event.pointerType === "mouse" || doubled) { if (view.scale > 1) setView(whole); else zoomAt(2.5, point); state.tapAt = 0; }
    else Object.assign(state, { tapAt: event.timeStamp, tapX: point.x, tapY: point.y });
  }

  return <dialog ref={dialog} className="photo-viewer" aria-label={`${name} photos`} onClose={() => onClose(index)} onKeyDown={event => {
    if (event.key === "ArrowRight") go(index + 1); else if (event.key === "ArrowLeft") go(index - 1);
    else if (event.key === "+" || event.key === "=") zoomAt(1.5); else if (event.key === "-") zoomAt(1 / 1.5); else return;
    event.preventDefault();
  }}>
    <header>
      <p><strong>{name}</strong>{images.length > 1 && <span aria-live="polite">Photo {index + 1} of {images.length}</span>}</p>
      <div>
        <button type="button" aria-label="Zoom out" disabled={view.scale <= 1} onClick={() => zoomAt(1 / 1.5)}><span aria-hidden="true">−</span></button>
        <button type="button" aria-label="Zoom in" disabled={view.scale >= maxZoom} onClick={() => zoomAt(1.5)}><Icon name="plus" size={18} /></button>
        <button type="button" aria-label="Close photos" autoFocus onClick={() => dialog.current?.close()}><Icon name="close" size={18} /></button>
      </div>
    </header>
    <div ref={stage} className={`photo-viewer-stage${view.scale > 1 ? " is-zoomed" : ""}${moving ? " is-moving" : ""}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <OptimizedImage key={images[index]} src={images[index]} alt={`${name}, photo ${index + 1}`} width={1920} height={1920} sizes="1920px" quality={75} loading="eager" draggable={false} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }} />
    </div>
    {images.length > 1 && <footer>
      <button type="button" className="gallery-arrow is-previous" aria-label="Previous photo" onClick={() => go(index - 1)}><Icon name="arrow" size={20} /></button>
      <div className="gallery-thumbs">{images.map((src, position) => <button type="button" key={src} aria-label={`Show photo ${position + 1}`} aria-pressed={position === index} onClick={() => go(position)}><OptimizedImage src={src} alt="" width={192} height={192} sizes="96px" quality={75} /></button>)}</div>
      <button type="button" className="gallery-arrow is-next" aria-label="Next photo" onClick={() => go(index + 1)}><Icon name="arrow" size={20} /></button>
    </footer>}
  </dialog>;
}
