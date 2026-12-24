import { navigationStart } from "./lib/navigation-signal";

// Next calls this for every client-side page change: links, router.push and back/forward.
export function onRouterTransitionStart(url: string) {
  window.dispatchEvent(new CustomEvent(navigationStart, { detail: url }));
}
