"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Icon, type IconName } from "./icons";
import "./store-problem.css";

type Place = { href: string; label: string; icon: IconName };
const places: Place[] = [
  { href:"/families", label:"Product families", icon:"varieties" },
  { href:"/products", label:"All products", icon:"grid" },
  { href:"/cart", label:"Your cart", icon:"cart" },
  { href:"/contact", label:"Help & support", icon:"help" },
];
// Waits between automatic checks. Kept outside the component because each failed check mounts it again.
const waits = [4, 8, 15, 30, 60];
let checks = { path: "", count: 0 };

/** Shown when the store cannot be reached. Checks again by itself, and when the connection returns. */
export function StoreProblem({ title, text = "The connection to our store dropped. Your cart is safe.", heading: Heading = "h1", retry }: { title: string; text?: string; heading?: "h1" | "h2"; retry?: () => void }) {
  const router = useRouter(), path = usePathname(), [busy, start] = useTransition(), [offline, setOffline] = useState(false), running = useRef(false);
  useEffect(() => { running.current = busy; }, [busy]);
  // Asks the server for the page again; clearing the error alone would show the same failure.
  const again = useCallback(() => { if (!running.current) start(() => { if (retry) retry(); else router.refresh(); }); }, [router, retry]);
  useEffect(() => {
    if (checks.path !== path) checks = { path, count: 0 };
    const connection = () => { setOffline(!navigator.onLine); if (navigator.onLine) again(); };
    setOffline(!navigator.onLine);
    window.addEventListener("online", connection); window.addEventListener("offline", connection);
    return () => { window.removeEventListener("online", connection); window.removeEventListener("offline", connection); };
  }, [path, again]);
  useEffect(() => {
    if (busy || offline || checks.count >= waits.length) return;
    const timer = window.setTimeout(() => { checks.count++; again(); }, waits[checks.count] * 1000);
    return () => window.clearTimeout(timer);
  }, [busy, offline, again]);
  return <section className="store-problem" aria-labelledby="store-problem-title">
    <div className="store-problem-main" role="alert">
      <Heading id="store-problem-title">{title}</Heading>
      <p>{offline ? "You’re offline. This page will load when your connection is back." : text}</p>
      <button type="button" className="button" disabled={busy} onClick={again}>{busy ? "Checking…" : "Try again"}</button>
    </div>
    <nav aria-label="Other places in the store"><ul>{places.filter(place => place.href !== path).map(place => <li key={place.href}><Link href={place.href}><Icon name={place.icon} size={20}/>{place.label}<Icon name="arrow" size={16}/></Link></li>)}</ul></nav>
  </section>;
}
