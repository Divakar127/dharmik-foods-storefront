"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { OptimizedImage } from "./optimized-image";
import { SeasonGreeting } from "./season";
import "./home-hero.css";

/** The word being typed and the photo behind it always say the same thing. */
const scenes = [
  { word: "foods", image: "/campaigns/tradition.webp" },
  { word: "millets", image: "/campaigns/millets.webp" },
  { word: "herbal teas", image: "/campaigns/tea.webp" },
  { word: "clay pots", image: "/campaigns/pottery.webp" },
];
const typing = 95, erasing = 45, reading = 3200;

/** The opening of the home page: a headline that retypes its subject while the photo changes with it. */
export function HomeHero() {
  const root = useRef<HTMLElement>(null), photos = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(0), [letters, setLetters] = useState(scenes[0].word.length), [erase, setErase] = useState(false);
  const [look, setLook] = useState(0), [ready, setReady] = useState(false), [stopped, setStopped] = useState(false), [away, setAway] = useState(false);
  const { word } = scenes[now], whole = letters === word.length;

  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setStopped(calm.matches);
    motion(); calm.addEventListener("change", motion);
    // The other photos are only fetched once the page itself is done.
    const start = () => setReady(true);
    if (document.readyState === "complete") start(); else window.addEventListener("load", start, { once: true });
    const observer = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting), { threshold: .15 });
    if (root.current) observer.observe(root.current);
    return () => { calm.removeEventListener("change", motion); window.removeEventListener("load", start); observer.disconnect(); };
  }, []);
  useEffect(() => {
    // A pause never leaves half a word behind.
    if (stopped) { setErase(false); setLetters(word.length); return; }
    if (!ready || away) return;
    const timer = setTimeout(() => {
      if (erase) {
        if (letters > 0) return setLetters(letters - 1);
        setErase(false); setNow((now + 1) % scenes.length); setLetters(1);
      } else if (!whole) setLetters(letters + 1);
      else {
        const next = photos.current?.children[(now + 1) % scenes.length]?.querySelector("img");
        if (next?.complete && next.naturalWidth && !document.hidden) setErase(true);
        else setLook(look + 1); // Still loading: look again after another reading pause.
      }
    }, erase ? erasing : whole ? reading : typing);
    return () => clearTimeout(timer);
  }, [now, letters, erase, whole, word, look, ready, stopped, away]);

  return <section ref={root} className="hh" aria-labelledby="intro-title">
    <div className="hh-photos" ref={photos} aria-hidden="true">
      {scenes.map((scene, index) => <div key={scene.word} className={index === now ? "is-now" : undefined}>
        {(index === 0 || ready) && <OptimizedImage src={scene.image} alt="" fill sizes="(max-width: 960px) 100vw, 1000px" quality={75} loading="eager" fetchPriority={index === 0 ? "high" : "low"} />}
      </div>)}
    </div>
    <div className="container hh-copy">
      <SeasonGreeting>FROM A LIFETIME IN GROCERIES. FOR THE KITCHENS WE CALL HOME.</SeasonGreeting>
      <h1 id="intro-title"><span className="sr-only">The foods we grew up with. The traditions we carry home.</span>
        <span aria-hidden="true">The <b className={whole && !erase ? "is-whole" : undefined}>{word.slice(0, letters)}</b><br/>we grew up with.</span>
        <em aria-hidden="true">The traditions we carry home.</em></h1>
      <p className="hh-lead">Traditional grains, familiar ingredients and the comfort of home cooking. From the founder of Shri Kannan Departmental Store, a new chapter with Dharmik Foods.</p>
      <div className="hh-actions"><Link className="button" href="/shop">Shop our range <span aria-hidden="true">→</span></Link><a href="#our-story">Discover our story <span aria-hidden="true">↓</span></a></div>
    </div>
  </section>;
}
