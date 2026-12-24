"use client";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { SceneHandle, SceneOptions } from "./stage";

/** Scroll range, in viewport heights, where a block of copy is on screen. */
export type Chapter = [name: string, from: number, to: number];
type Start = (options: SceneOptions) => Promise<SceneHandle>;

/** Ties a 3D scene to the scroll position of a tall section with a sticky stage inside it. `start` is read once. */
export function useStory(start: Start, chapters: Chapter[], screens: number) {
  const story = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<SceneHandle | null>(null), setup = useRef({ start, chapters, screens });
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [chosen, setChosen] = useState(0);

  useEffect(() => {
    const root = story.current, view = stage.current, surface = canvas.current, { start, chapters, screens } = setup.current;
    if (!root || !view || !surface) return;
    let cancelled = false, onScreen = false, first = true, chapter = "";
    const sync = () => {
      const t = Math.min(Math.max((view.getBoundingClientRect().top - root.getBoundingClientRect().top) / view.offsetHeight, 0), screens);
      scene.current?.setProgress(t, first); if (scene.current) first = false;
      const next = chapters.find(([, from, to]) => t >= from && t < to)?.[0] ?? "";
      if (next !== chapter || !view.dataset.chapter) { chapter = next; view.dataset.chapter = next || "between"; }
    };
    const power = () => scene.current?.setRunning(onScreen && !document.hidden);
    const visibility = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; power(); });
    visibility.observe(view);
    addEventListener("scroll", sync, { passive: true }); addEventListener("resize", sync); document.addEventListener("visibilitychange", power);
    sync();
    void (async () => {
      try {
        const made = await start({ canvas: surface, reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches, onPick: setChosen });
        if (cancelled) { made.dispose(); return; }
        scene.current = made; sync(); power(); setStatus("ready");
      } catch (error) {
        console.error("3D view failed to start", error);
        if (!cancelled) setStatus("failed");
      }
    })();
    return () => {
      cancelled = true; visibility.disconnect();
      removeEventListener("scroll", sync); removeEventListener("resize", sync); document.removeEventListener("visibilitychange", power);
      scene.current?.dispose(); scene.current = null;
    };
  }, []);
  useEffect(() => { scene.current?.select(chosen); }, [chosen, status]);

  const onKeyDown = (event: KeyboardEvent) => {
    const turns: Record<string, [number, number]> = { ArrowLeft: [-.35, 0], ArrowRight: [.35, 0] };
    const turn = turns[event.key];
    if (turn) { event.preventDefault(); scene.current?.turn(...turn); }
    else if (event.key === "Home") { event.preventDefault(); scene.current?.settle(); }
  };
  const statusText = { loading: "Preparing the 3D view", ready: "", failed: "This browser could not start the 3D view. Turn on hardware acceleration, or try another browser." }[status];
  return { story, stage, canvas, status, statusText, chosen, setChosen, onKeyDown, faceFront: () => scene.current?.settle() };
}
