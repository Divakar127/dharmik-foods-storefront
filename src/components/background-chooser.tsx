"use client";

import Link from "next/link";
import { useId } from "react";
import { backdropScenes, type BackdropScene } from "../shared/backdrop-scenes";
import { OptimizedImage } from "./optimized-image";

export function BackgroundChooser({ selected, choose }: { selected: BackdropScene; choose: (scene: BackdropScene) => void }) {
  const id = useId();
  return <>
    <button type="button" className="background-style-toggle" popoverTarget={id} aria-haspopup="dialog" aria-label="Choose background style" title="Choose background style">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="m12 3 10 6-10 6L2 9l10-6Zm-9 11 9 5 9-5M3 18l9 5 9-5"/></svg>
    </button>
    <div id={id} popover="auto" className="background-style-panel" role="dialog" aria-labelledby={`${id}-title`}>
      <div className="background-panel-heading"><h2 id={`${id}-title`}>Background style</h2><button type="button" popoverTarget={id} popoverTargetAction="hide" aria-label="Close background choices">×</button></div>
      <p>Choose a scene. Your preference stays on this device.</p>
      <div className="background-style-options" role="group" aria-label="Background illustrations">
        {backdropScenes.map(scene => <button type="button" key={scene.id} data-motion={!!scene.video} aria-pressed={selected === scene.id} onClick={() => choose(scene.id)}>
          <span className="background-scene-preview"><OptimizedImage src={scene.src} alt="" width={180} height={120} sizes="180px" quality={75} loading="lazy"/></span>
          <strong>{scene.name}</strong><small>{scene.description}</small><span className="background-selected-mark" aria-hidden="true">{selected === scene.id ? "✓ Selected" : "Preview"}</span>
        </button>)}
      </div>
      <Link className="background-video-preview-link" href="/motion-preview">Watch the bee garden at full size <span aria-hidden="true">→</span></Link>
    </div>
  </>;
}
