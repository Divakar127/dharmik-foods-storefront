"use client";
import { useEffect, useRef, useState } from "react";
import type { ProductFamily } from "../shared/families";
import { FamilyCard } from "./family-directory";

/**
 * Product families in a continuous, looping row. With more than `loopAfter` families it advances one
 * card every `interval` ms and wraps seamlessly: the set is rendered twice, and whenever scrolling
 * settles inside the second copy the position jumps back by one set (an identical view), so every
 * card stays fully interactive on every lap. It keeps moving under the mouse; keyboard focus pauses
 * it, and touch or manual scrolling pause it briefly. Reduced-motion users get a still, swipeable row.
 */
export function FamilyCarousel({ families, loopAfter = 5, interval = 4000 }: { families: ProductFamily[]; loopAfter?: number; interval?: number }) {
  const loop = families.length > loopAfter;
  const items = loop ? [...families, ...families] : families;
  const track = useRef<HTMLDivElement>(null);
  const state = useRef({ focused: false, restUntil: 0, visible: false, animatingUntil: 0 });
  const [ready, setReady] = useState(false), [inView, setInView] = useState(false);

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    setReady(true);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const step = () => { const first = element.firstElementChild as HTMLElement | null; return first ? first.offsetWidth + parseFloat(getComputedStyle(element).columnGap || "0") : 0; };
    const half = () => step() * families.length;

    // Keep the reader on the original set: when scrolling settles in the copy, jump back by one set.
    let settle: ReturnType<typeof setTimeout> | undefined;
    const normalize = () => {
      if (!loop || performance.now() < state.current.animatingUntil) return;
      const width = half();
      if (width && element.scrollLeft >= width - 2) element.scrollLeft -= width;
    };
    const onScroll = () => { clearTimeout(settle); settle = setTimeout(normalize, 140); };
    element.addEventListener("scroll", onScroll, { passive: true });

    const advance = () => {
      const width = step();
      if (!width) return;
      if (element.scrollLeft >= half() - 2) element.scrollLeft -= half();
      state.current.animatingUntil = performance.now() + 900;
      element.scrollBy({ left: width, behavior: reduced.matches ? "instant" : "smooth" });
    };

    // One self-checking timer: it never stops, it just skips a beat whenever something should pause it.
    let elapsed = 0;
    const tick = setInterval(() => {
      const s = state.current;
      const paused = !loop || reduced.matches || document.hidden || !s.visible || s.focused || performance.now() < s.restUntil;
      elapsed = paused ? 0 : elapsed + 250;
      if (elapsed >= interval) { elapsed = 0; advance(); }
    }, 250);

    const observer = new IntersectionObserver(([entry]) => { state.current.visible = entry.isIntersecting; setInView(value => value || entry.isIntersecting); }, { threshold: .2 });
    observer.observe(element);
    return () => { clearInterval(tick); clearTimeout(settle); observer.disconnect(); element.removeEventListener("scroll", onScroll); };
  }, [loop, families.length, interval]);

  const rest = (ms = 5000) => { state.current.restUntil = performance.now() + ms; };
  if (!families.length) return null;
  return <div className={`family-carousel${ready ? " is-ready" : ""}${inView ? " is-in-view" : ""}${loop ? " is-looping" : ""}`} aria-roledescription="carousel" aria-label="Product families">
    <div className="family-carousel-track" ref={track}
      onPointerDown={event => { if (event.pointerType !== "mouse") rest(); }}
      onWheel={() => rest()} onTouchMove={() => rest()}
      onFocus={event => { state.current.focused = event.target.matches(":focus-visible"); }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) state.current.focused = false; }}>
      {items.map((family, index) => {
        const copy = index >= families.length;
        return <div className="family-carousel-item" key={`${family.slug}-${index}`} style={{ ["--fc-i" as string]: Math.min(index, 5) }} aria-hidden={copy || undefined}
          role={copy ? undefined : "group"} aria-roledescription={copy ? undefined : "slide"} aria-label={copy ? undefined : `${index + 1} of ${families.length}`}>
          <FamilyCard family={family} copy={copy} />
        </div>;
      })}
    </div>
  </div>;
}
