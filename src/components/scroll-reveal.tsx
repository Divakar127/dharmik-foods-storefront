"use client";
import { useEffect } from "react";

/**
 * Fades marked elements ([data-reveal]) up as they scroll into view, the way the
 * variety cards arrive. Elements stay visible if this never runs, and nothing
 * moves for visitors who ask for reduced motion.
 */
export function ScrollReveal() {
  useEffect(() => {
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new WeakSet<Element>();
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-revealed");
      observer.unobserve(entry.target);
    }), { rootMargin: "0px 0px -8% 0px", threshold: .08 });
    const watch = (root: ParentNode) => root.querySelectorAll("[data-reveal]").forEach(element => {
      if (seen.has(element)) return;
      seen.add(element);
      // Anything already on screen when the page opens is shown at once, without a fade.
      const box = element.getBoundingClientRect();
      if (box.top < innerHeight * .92 && box.bottom > 0) element.classList.add("is-revealed");
      else { element.classList.add("reveal-pending"); observer.observe(element); }
    });
    watch(document);
    const mutations = new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => { if (node instanceof Element) watch(node.parentNode || node); })));
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => { observer.disconnect(); mutations.disconnect(); };
  }, []);
  return null;
}
