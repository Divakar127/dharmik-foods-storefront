"use client";
import { useEffect, useRef, useState } from "react";
import type { ProductFamily } from "../shared/families";
import { FamilyCard } from "./family-directory";
import { Icon } from "./icons";

/**
 * Product families in a continuous, looping row. With more than `loopAfter` families the row drifts
 * sideways at a steady pace from the moment it comes into view, so it is immediately clear there is
 * more to see. The set is rendered twice and the position wraps by one set, so the loop is seamless and
 * every card stays clickable. It keeps moving under the mouse; keyboard focus and touch pause it; manual scrolling pauses it
 * briefly and it then resumes from wherever the reader left it. Reduced-motion users get a still row.
 */
export function FamilyCarousel({ families, loopAfter = 4, speed = 75 }: { families: ProductFamily[]; loopAfter?: number; speed?: number }) {
  const loop = families.length > loopAfter;
  const items = loop ? [...families, ...families] : families;
  const track = useRef<HTMLDivElement>(null);
  const state = useRef({ focused: false, visible: false, restUntil: 0, position: 0 });
  const [ready, setReady] = useState(false), [inView, setInView] = useState(false);

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    setReady(true);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const half = () => {
      const copy = element.children[families.length] as HTMLElement | undefined;
      return copy ? copy.offsetLeft - (element.firstElementChild as HTMLElement).offsetLeft : 0;
    };

    // Manual scrolling (wheel, drag, arrows) takes over; the drift picks up from the new position.
    const onScroll = () => {
      const s = state.current;
      // Our own writes land within a pixel of the tracked position; anything else is the reader.
      if (Math.abs(element.scrollLeft - s.position) <= 2) return;
      s.position = element.scrollLeft;
      s.restUntil = performance.now() + 2500;
    };
    element.addEventListener("scroll", onScroll, { passive: true });

    let frame = 0, last = performance.now();
    const run = (now: number) => {
      const s = state.current, delta = Math.min(now - last, 64); last = now;
      const paused = !loop || reduced.matches || document.hidden || !s.visible || s.focused || now < s.restUntil;
      if (!paused) {
        const width = half();
        s.position += speed * delta / 1000;
        if (width && s.position >= width) s.position -= width;
        element.scrollLeft = s.position;
      }
      frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);

    const observer = new IntersectionObserver(([entry]) => { state.current.visible = entry.isIntersecting; setInView(value => value || entry.isIntersecting); }, { threshold: .15 });
    observer.observe(element);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); element.removeEventListener("scroll", onScroll); };
  }, [loop, families.length, speed]);

  const nudge = (direction: 1 | -1) => {
    const element = track.current, card = element?.firstElementChild as HTMLElement | null;
    if (!element || !card) return;
    state.current.restUntil = performance.now() + 4000;
    element.scrollBy({ left: direction * (card.offsetWidth + 16) * 2, behavior: "smooth" });
  };
  if (!families.length) return null;
  return <div className={`family-carousel${ready ? " is-ready" : ""}${inView ? " is-in-view" : ""}${loop ? " is-looping" : ""}`} aria-roledescription="carousel" aria-label="Product families"
>
    {loop && <>
      <button type="button" className="family-carousel-nav is-prev" aria-label="Previous product families" onClick={() => nudge(-1)}><Icon name="arrow" size={18}/></button>
      <button type="button" className="family-carousel-nav is-next" aria-label="Next product families" onClick={() => nudge(1)}><Icon name="arrow" size={18}/></button>
    </>}
    <div className="family-carousel-track" ref={track}
      onTouchStart={() => { state.current.restUntil = performance.now() + 4000; }}
      onFocus={event => { state.current.focused = event.target.matches(":focus-visible"); }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) state.current.focused = false; }}>
      {items.map((family, index) => {
        const copy = index >= families.length;
        return <div className="family-carousel-item" key={`${family.slug}-${index}`} style={{ ["--fc-i" as string]: Math.min(index, 6) }} aria-hidden={copy || undefined}
          role={copy ? undefined : "group"} aria-roledescription={copy ? undefined : "slide"} aria-label={copy ? undefined : `${index + 1} of ${families.length}`}>
          <FamilyCard family={family} copy={copy} />
        </div>;
      })}
    </div>
  </div>;
}
