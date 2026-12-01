"use client";
import { useRouter } from "next/navigation";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Footer } from "../../components/shell";
import { backdropPreferenceKey } from "../../shared/backdrop-scenes";
import "./preview.css";

export default function MotionPreview() {
 const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (preference.matches) video.current?.pause();
      else void video.current?.play().catch(() => {});
    };
    sync(); preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, []);
  return <><main id="main-content" className="container motion-preview-page">
    <div className="motion-preview-heading"><div><p className="eyebrow">A LITTLE LIFE IN THE GARDEN</p><h1>Bee garden</h1><p>A quiet loop of bees visiting the herb blossoms.</p></div><Link className="text-link" href="/products">Back to products →</Link></div>
    <video ref={video} controls muted playsInline loop preload="metadata" poster="/brand/pollinator-garden-poster.webp" width="1280" height="854" aria-label="Animated illustration of bees flying between flowering herbs in a garden"><source src="/brand/pollinator-garden-loop.mp4" type="video/mp4"/></video>
    <div className="motion-preview-actions"><button type="button" className="button" onClick={() => { try { localStorage.setItem(backdropPreferenceKey, "garden"); } catch {} window.dispatchEvent(new Event("storage")); router.push("/products"); }}>Try this as my background</button><Link className="text-link" href="/products">Keep my current background</Link></div>
  </main><Footer/></>;
}
