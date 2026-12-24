"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { navigationStart } from "../lib/navigation-signal";
import { LogoLoader } from "./logo-loader";

const showAfter = 200, giveUpAfter = 15_000;

// Not a loading.tsx: that starts streaming early, which turns "product not found" pages from 404 into 200.
function Loader() {
  const pathname = usePathname(), here = `${pathname}?${useSearchParams()}`;
  // Remembers the page it was started from, so arriving anywhere else hides it.
  const [from, setFrom] = useState<string | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = (event: Event) => {
      clearTimeout(timer);
      const target = new URL((event as CustomEvent<string>).detail, window.location.href);
      // Filters and jumps within one page show their own progress.
      if (target.pathname === pathname) { setFrom(null); return; }
      // The timer also takes this update out of the router's own transition, which would hold it until the new page is ready.
      timer = setTimeout(() => { setFrom(here); timer = setTimeout(() => setFrom(null), giveUpAfter); }, showAfter);
    };
    window.addEventListener(navigationStart, start);
    return () => { clearTimeout(timer); setFrom(null); window.removeEventListener(navigationStart, start); };
  }, [pathname, here]);
  return from === here ? <LogoLoader className="is-page" label="Loading"/> : null;
}
export function PageLoader() { return <Suspense fallback={null}><Loader/></Suspense>; }
