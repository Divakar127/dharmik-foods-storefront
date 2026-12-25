"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { choiceEvent, readChoice, saveChoice, stopTracking, track, trackPage, trackingOff, trackingOn, type Choice, type TrackedItem, type TrackingConfig } from "../shared/tracking";
import "./visitor-tracking.css";

let request: Promise<TrackingConfig | null> | null = null;
/** The store's IDs, or null when tracking isn't set up. Asked for once per visit. */
function loadConfig() {
  return request ??= fetch("/api/tracking").then(async response => {
    const config = response.ok ? await response.json() as TrackingConfig : null;
    return config && (config.ga || config.pixel) ? config : null;
  }).catch(() => null);
}
function useTracking() {
  const [config, setConfig] = useState<TrackingConfig | null>(null), [choice, setChoice] = useState<Choice>(null);
  useEffect(() => {
    let live = true;
    const read = () => setChoice(readChoice());
    read();
    void loadConfig().then(found => { if (live) setConfig(found); if (!found) trackingOff(); });
    window.addEventListener(choiceEvent, read);
    return () => { live = false; window.removeEventListener(choiceEvent, read); };
  }, []);
  return { config, choice };
}

// The newsletter address holds a private unsubscribe code, so nothing is reported from there.
const isPrivate = (path: string) => path.startsWith("/newsletter");

/** Asks before measuring anything, then reports page views. Shows nothing until the store sets its IDs. */
export function VisitorTracking() {
  const path = usePathname();
  const { config, choice } = useTracking();
  useEffect(() => {
    if (!config || isPrivate(path)) return;
    if (choice === "yes") trackingOn(config); else trackingOff();
  }, [config, choice, path]);
  useEffect(() => { if (config && choice === "yes" && !isPrivate(path)) trackPage(path); }, [config, choice, path]);
  if (!config || choice !== null) return null;
  return <section className="tracking-ask" aria-label="Your privacy choice">
    <p>May we use cookies to see how the shop is used and how well our ads work? <Link href="/privacy#measuring">What this means</Link></p>
    <div><button type="button" onClick={() => saveChoice("no")}>No thanks</button><button type="button" onClick={() => saveChoice("yes")}>Allow</button></div>
  </section>;
}

/** On the privacy page: change an earlier answer. */
export function TrackingChoice() {
  const { config, choice } = useTracking();
  if (!config) return <p>We aren’t using these cookies at the moment.</p>;
  const allowed = choice === "yes";
  return <p className="tracking-choice">{allowed ? "You’ve allowed these cookies." : "These cookies are off for you."} <button type="button" onClick={() => { if (allowed) stopTracking(); else saveChoice("yes"); }}>{allowed ? "Turn them off" : "Allow them"}</button></p>;
}

export function TrackProductView({ item }: { item: Omit<TrackedItem, "quantity"> }) {
  const { id, name, price } = item;
  useEffect(() => { track("view_item", [{ id, name, price, quantity: 1 }]); }, [id, name, price]);
  return null;
}
