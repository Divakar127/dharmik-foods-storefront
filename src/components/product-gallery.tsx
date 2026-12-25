"use client";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { isScenePhoto } from "../shared/image-folders";
import { Icon } from "./icons";
import { OptimizedImage } from "./optimized-image";
import { PhotoViewer } from "./photo-viewer";

const hoverDelay = 90; // Long enough that sweeping across the thumbnails does not flicker.

/** One photo. With a mouse, moving over it magnifies that spot; the sharper file is only fetched then. */
function Slide({ src, alt, first, near, onOpen }: { src: string; alt: string; first: boolean; near: boolean; onOpen: () => void }) {
  const [origin, setOrigin] = useState<string | null>(null);
  const [wantsSharp, setWantsSharp] = useState(false);
  const [sharpReady, setSharpReady] = useState(false);
  function follow(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    setWantsSharp(true);
    setOrigin(`${((event.clientX - box.left) / box.width) * 100}% ${((event.clientY - box.top) / box.height) * 100}%`);
  }
  return <button type="button" className={`gallery-slide${isScenePhoto(src) ? " is-scene" : ""}${origin ? " is-magnified" : ""}`} aria-label={`Open ${alt} full screen`} tabIndex={near ? 0 : -1}
    onClick={() => { setOrigin(null); onOpen(); }} onPointerEnter={follow} onPointerMove={follow} onPointerLeave={() => setOrigin(null)}>
    <span className="gallery-slide-zoom" style={origin ? { transformOrigin: origin } : undefined}>
      <OptimizedImage src={src} alt={alt} width={1200} height={1200} sizes="(max-width: 900px) 100vw, 640px" quality={75} fetchPriority={first ? "high" : "auto"} loading={first ? "eager" : "lazy"} draggable={false} />
      {wantsSharp && <OptimizedImage className={`gallery-slide-sharp${sharpReady ? " is-ready" : ""}`} src={src} alt="" width={1920} height={1920} sizes="1920px" quality={75} loading="eager" onLoad={() => setSharpReady(true)} draggable={false} />}
    </span>
  </button>;
}

export function ProductGallery({ name, cover, images = [], credit, source }: { name: string; cover: string; images?: string[]; credit?: string; source?: string }) {
  const all = [...new Set([cover, ...images].filter(Boolean))];
  const [selected, setSelected] = useState(0);
  const [viewing, setViewing] = useState(false);
  const track = useRef<HTMLDivElement>(null), thumbs = useRef<HTMLDivElement>(null);
  // Where a button press is heading. Until the photo gets there, passing over others must not change the count.
  const heading = useRef<number | null>(null);
  const hover = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(hover.current), []);
  useEffect(() => {
    const strip = thumbs.current, item = strip?.children[selected] as HTMLElement | undefined;
    if (!strip || !item) return;
    const stripBox = strip.getBoundingClientRect(), box = item.getBoundingClientRect();
    strip.scrollBy({ left: box.left - stripBox.left - (stripBox.width - box.width) / 2, top: box.top - stripBox.top - (stripBox.height - box.height) / 2 });
  }, [selected]);

  // The photos sit in a row that scrolls natively, so swiping on a phone just works
  // and the selected thumbnail follows whichever photo has settled in view.
  function show(index: number, smooth = true) {
    const row = track.current, next = (index + all.length) % all.length;
    if (!row) return;
    const calm = !smooth || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    heading.current = next;
    setSelected(next);
    row.scrollTo({ left: next * row.clientWidth, behavior: calm ? "instant" : "smooth" });
  }
  function settle() {
    const row = track.current;
    if (!row?.clientWidth) return;
    const position = row.scrollLeft / row.clientWidth;
    const nearest = Math.round(position);
    if (Math.abs(position - nearest) > 0.02 || (heading.current !== null && heading.current !== nearest)) return;
    heading.current = null;
    setSelected(nearest);
  }

  const caption: ReactNode = all[selected]?.startsWith("/campaigns/") ? "Campaign image. Not a supplier photograph."
    : selected === 0 && credit ? <>{credit} {source && <a href={source} target="_blank" rel="noopener noreferrer">Source &amp; license ↗</a>}</> : null;
  const label = (index: number) => `${name}${index ? `, photo ${index + 1}` : ""}`;

  return <div className={`product-gallery${all.length > 1 ? " has-thumbnails" : ""}`}>
    <figure className="gallery-figure">
      <div className={`gallery-stage${isScenePhoto(all[0] || "") ? " is-wide" : ""}`}>
        <div className="gallery-track" ref={track} onScroll={settle} onTouchStart={() => { heading.current = null; }} onWheel={() => { heading.current = null; }}>
          {all.map((src, index) => <Slide key={src} src={src} alt={label(index)} first={index === 0} near={index === selected} onOpen={() => setViewing(true)} />)}
        </div>
        <button type="button" className="gallery-expand" onClick={() => setViewing(true)}><Icon name="search" size={16} />View larger</button>
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
    {all.length > 1 && <div className="gallery-thumbs" ref={thumbs} role="group" aria-label="Product photos">{all.map((src, index) => <button type="button" key={src} aria-label={`Show photo ${index + 1} of ${name}`} aria-pressed={selected === index}
      onClick={() => { clearTimeout(hover.current); show(index); }}
      onPointerEnter={event => { if (event.pointerType === "mouse") hover.current = setTimeout(() => show(index, false), hoverDelay); }}
      onPointerLeave={() => clearTimeout(hover.current)}><OptimizedImage src={src} alt="" width={192} height={192} sizes="96px" quality={75} loading="lazy" /></button>)}</div>}
    {all.length > 1 && <div className="gallery-nav" role="group" aria-label="Change photo">
      <button type="button" className="gallery-arrow is-previous" aria-label="Previous photo" onClick={() => show(selected - 1)}><Icon name="arrow" size={20} /></button>
      <span aria-live="polite"><span className="sr-only">Photo </span>{selected + 1} / {all.length}</span>
      <button type="button" className="gallery-arrow is-next" aria-label="Next photo" onClick={() => show(selected + 1)}><Icon name="arrow" size={20} /></button>
    </div>}
    {viewing && <PhotoViewer name={name} images={all} start={selected} onClose={index => { setViewing(false); show(index, false); }} />}
  </div>;
}
