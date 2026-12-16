"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { productBrowseHref } from "../shared/catalog-navigation";
import type { Homepage } from "../shared/experience";
import { OptimizedImage } from "./optimized-image";
export function HeroCarousel({ content }: { content: Homepage }) {
  const slides = content.slides.filter(s => s.enabled);
  const [step, setStep] = useState(slides.length), [snapping, setSnapping] = useState(false), [reduced, setReduced] = useState(true);
  const moving = useRef(false);
  const index = slides.length ? step % slides.length : 0;
  const [hovered, setHovered] = useState(false), [focused, setFocused] = useState(false);
  useEffect(() => { const media = matchMedia("(prefers-reduced-motion: reduce)"); const read = () => setReduced(media.matches); read(); media.addEventListener("change", read); return () => media.removeEventListener("change", read); }, []);
  const finish = useCallback(() => {
    moving.current = false;
    if (slides.length && (step < slides.length || step >= slides.length * 2)) { setSnapping(true); setStep((step % slides.length) + slides.length); }
  }, [step, slides.length]);
  useEffect(() => {
    if (!snapping) return;
    // Identical cloned panels make the reset invisible; restore transitions
    // only after the reset position has been painted.
    let second = 0;
    const first = requestAnimationFrame(() => { second = requestAnimationFrame(() => setSnapping(false)); });
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(second); };
  }, [snapping]);
  useEffect(() => {
    moving.current = false; setSnapping(true); setStep(s => slides.length ? (s % slides.length) + slides.length : 0);
  }, [reduced, slides.length]);
  useEffect(() => {
    if (!moving.current) return;
    // A backgrounded tab may not deliver transitionend; do not leave controls locked.
    const timer = setTimeout(finish, 1250);
    return () => clearTimeout(timer);
  }, [step, finish]);
  const move = useCallback((direction: number) => {
    if (moving.current || snapping || slides.length < 2) return;
    moving.current = !reduced;
    if (reduced) setSnapping(true);
    setStep(current => reduced ? ((current + direction) % slides.length + slides.length) % slides.length + slides.length : current + direction);
  }, [reduced, snapping, slides.length]);
  useEffect(() => {
    if (hovered || focused || reduced || slides.length < 2) return;
    const timer = setInterval(() => { if (!document.hidden) move(1); }, content.interval_seconds * 1000);
    return () => clearInterval(timer);
  }, [hovered, focused, reduced, slides.length, content.interval_seconds, move]);
  const slide = slides[index % slides.length];
  if (!slide) return null;
  return <section className="commerce-hero rotating-hero image-only-hero" aria-label="Dharmik Foods featured collections" aria-roledescription="carousel" aria-live="off" onKeyDown={event => { if (event.altKey || event.ctrlKey || event.metaKey) return; if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); move(event.key === "ArrowLeft" ? -1 : 1); } }} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} onFocusCapture={() => setFocused(true)} onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}>
    <h1 className="sr-only">Traditional foods and pantry essentials from Dharmik Foods</h1>
    <Link className="hero-photo hero-banner-link" href={productBrowseHref(slide.href)} aria-label={`${slide.alt}. ${slide.link_label}`}><div className={`hero-image-track${snapping ? " is-snapping" : ""}`} style={{transform:`translate3d(-${step * 100}%,0,0)`}} onTransitionEnd={event => { if (event.target === event.currentTarget && event.propertyName === "transform") finish(); }}>{[...slides,...slides,...slides].map((s,i) => <div className="hero-image-panel" key={`${s.id}-${i}`} aria-hidden={i !== step}><OptimizedImage src={s.image_url} alt={i === step ? s.alt : ""} width={2000} height={715} sizes="(max-width: 1440px) 100vw, 1440px" quality={75} fetchPriority={i === slides.length ? "high" : "low"} loading={Math.abs(i - step) <= 1 ? "eager" : "lazy"}/></div>)}</div></Link>
    {slides.length > 1 && <><button type="button" className="hero-carousel-arrow hero-carousel-previous" aria-label="Previous banner" onClick={() => move(-1)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg></button><button type="button" className="hero-carousel-arrow hero-carousel-next" aria-label="Next banner" onClick={() => move(1)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg></button></>}
  </section>;
}
