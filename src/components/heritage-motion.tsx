"use client";

import { useEffect } from "react";

// Enhances the server-rendered timeline. Reading the journey never depends on motion.
export function HeritageMotion() {
  useEffect(() => {
    const root = document.getElementById("heritage-experience");
    if (!root || !window.IntersectionObserver || !Element.prototype.animate) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const entries = Array.from(root.querySelectorAll<HTMLElement>(".heritage-entry"));
    const seen = new Set<Element>();
    const running = new Set<Animation>();
    let observer: IntersectionObserver | undefined;

    function animate(element: Element | null, frames: Keyframe[], duration: number, delay = 0) {
      if (!element) return;
      const motion = element.animate(frames, { duration, delay, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
      running.add(motion);
      void motion.finished.then(() => running.delete(motion), () => running.delete(motion));
    }

    function stop() {
      observer?.disconnect();
      running.forEach(motion => motion.cancel());
      running.clear();
    }

    function configure() {
      stop();
      if (preference.matches) {
        root!.removeAttribute("data-motion-ready");
        return;
      }
      root!.setAttribute("data-motion-ready", "true");
      observer = new IntersectionObserver(records => {
        for (const record of records) {
          if (!record.isIntersecting || seen.has(record.target)) continue;
          const entry = record.target;
          seen.add(entry);
          observer?.unobserve(entry);
          entry.classList.add("heritage-in-view");
          // A short entrance with readable text throughout; never hide offscreen entries.
          animate(entry.querySelector(".heritage-entry-story"), [
            { transform: "translateY(16px)", opacity: .86 },
            { transform: "translateY(0)", opacity: 1 },
          ], 680);
          animate(entry.querySelector(".heritage-entry-date"), [
            { transform: "translateY(9px)", opacity: .82 },
            { transform: "translateY(0)", opacity: 1 },
          ], 560, 80);
          animate(entry.querySelector(".heritage-company-mark"), [
            { transform: "translateY(7px)" },
            { transform: "translateY(0)" },
          ], 850, 90);
        }
      }, { threshold: .08, rootMargin: "0px 0px -5% 0px" });
      entries.forEach(entry => { if (!seen.has(entry)) observer!.observe(entry); });
    }

    configure();
    preference.addEventListener("change", configure);
    return () => {
      stop();
      preference.removeEventListener("change", configure);
      root.removeAttribute("data-motion-ready");
    };
  }, []);

  return null;
}
