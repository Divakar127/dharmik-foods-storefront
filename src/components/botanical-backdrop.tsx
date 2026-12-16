"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { BackgroundChooser } from "./background-chooser";
import { OptimizedImage } from "./optimized-image";
import { getImageProps } from "next/image";
import { backdropScenes, backdropPreferenceKey, type BackdropScene } from "../shared/backdrop-scenes";

// A single connected pantry illustration stays behind the readable content.
export function BotanicalBackdrop() {
  const pathname = usePathname();
  const scene = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [selected, setSelected] = useState<BackdropScene>("pantry");
  const [videoFailed, setVideoFailed] = useState(false);
  const selectedScene = backdropScenes.find(scene => scene.id === selected)!;
  const active = ["/", "/about", "/shop", "/products", "/sugar-smart", "/contact"].includes(pathname);

  useEffect(() => {
    const sync = () => {
      try {
        const value = localStorage.getItem(backdropPreferenceKey);
        setSelected(backdropScenes.some(scene => scene.id === value) ? value as BackdropScene : "pantry");
      } catch { /* Keep the preserved original when storage is unavailable. */ }
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => { setVideoFailed(false); }, [selected]);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    const sync = () => {
      if (paused || reduced || document.hidden || !active) element.pause();
      else void element.play().catch(() => { /* The poster remains visible if autoplay is blocked. */ });
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => { element.pause(); document.removeEventListener("visibilitychange", sync); };
  }, [selected, paused, reduced, active, videoFailed]);

  function choose(value: BackdropScene) {
    setSelected(value);
    try { localStorage.setItem(backdropPreferenceKey, value); } catch { /* Preview remains usable without storage. */ }
  }

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduced(preference.matches);
      try { setPaused(preference.matches || localStorage.getItem("df_background_motion") === "paused"); }
      catch { setPaused(preference.matches); }
    };
    sync();
    preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!active || paused) {
      scene.current?.style.setProperty("--scene-shift", "0px");
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      scene.current?.style.setProperty("--scene-shift", `${-Math.min(window.scrollY * .035, 90)}px`);
    };
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    const visibility = () => {
      scene.current?.classList.toggle("is-hidden", document.hidden);
    };
    update(); visibility();
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [active, paused]);

  if (!active) return null;
  return <>
    <div ref={scene} className={`botanical-backdrop${paused ? " is-paused" : ""}`} aria-hidden="true">
      <div className="botanical-scene">{selectedScene.video && !reduced && !videoFailed ? <video key={selected} ref={video} src={selectedScene.video} poster={getImageProps({ src: selectedScene.src, alt: "", width: 1280, height: 854, quality: 45 }).props.src} muted playsInline loop preload="metadata" width="1280" height="854" tabIndex={-1} onError={() => setVideoFailed(true)}/> : <OptimizedImage src={selectedScene.src} alt="" width={1536} height={1024} sizes="(max-width: 828px) 60vw, 1080px" quality={45} fetchPriority="low" loading="eager"/>}</div>
    </div>
    <BackgroundChooser selected={selected} choose={choose}/>
    {!reduced && <button type="button" className="background-motion-toggle" aria-label={paused ? "Play background animation" : "Pause background animation"} title={paused ? "Play background animation" : "Pause background animation"} onClick={() => {
      setPaused(!paused);
      try { localStorage.setItem("df_background_motion", paused ? "playing" : "paused"); } catch { /* Motion still works when storage is unavailable. */ }
    }}><svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">{paused ? <path d="m7 4 9 6-9 6Z"/> : <><rect x="5" y="4" width="3" height="12" rx="1"/><rect x="12" y="4" width="3" height="12" rx="1"/></>}</svg></button>}
  </>;
}
