"use client";
import { createContext, useContext, useEffect, useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { Garland, seasonOf, seasons, type SeasonId } from "../shared/seasons";

const Context = createContext<SeasonId>("default");
export const useSeason = () => seasonOf(useContext(Context));

/** Holds the look chosen in the warehouse and follows changes to it while the page stays open. */
export function SeasonProvider({ initial, children }: { initial: SeasonId; children: React.ReactNode }) {
  const [season, setSeason] = useState(initial);
  useEffect(() => {
    // Staff can look at a theme before it is live: /?preview_theme=pongal. Only this tab changes.
    const preview = seasons.find(item => item.id === new URLSearchParams(location.search).get("preview_theme"));
    if (preview) { setSeason(preview.id); return; }
    let asked = 0, open = true;
    const ask = async () => {
      if (document.hidden || Date.now() - asked < 10_000) return;
      asked = Date.now();
      try {
        const response = await fetch("/api/theme", { cache: "no-store" });
        if (response.ok && open) setSeason(seasonOf((await response.json()).theme).id);
      } catch { /* Keep the current look until the store answers again. */ }
    };
    void ask();
    const timer = setInterval(ask, 60_000);
    document.addEventListener("visibilitychange", ask);
    window.addEventListener("focus", ask);
    return () => { open = false; clearInterval(timer); document.removeEventListener("visibilitychange", ask); window.removeEventListener("focus", ask); };
  }, []);
  useEffect(() => {
    if (season === "default") delete document.documentElement.dataset.season;
    else document.documentElement.dataset.season = season;
  }, [season]);
  return <Context.Provider value={season}>{children}</Context.Provider>;
}

// Decorations stay on browsing pages. Cart, checkout, orders and scan pages only take the colours and logo.
const decorated = (path: string) => ["/", "/about", "/shop", "/products", "/contact", "/journey", "/range"].includes(path) || path.startsWith("/families");

/** The strip that hangs from the bottom edge of the header, where there is a picture and not a page title below it. */
export function SeasonGarland() {
  const { id } = useSeason(), path = usePathname();
  return id !== "default" && (path === "/" || path === "/shop") ? <div className="season-garland-strip" aria-hidden="true"><Garland season={id}/></div> : null;
}

/** A short, light fall of petals, leaves, rain or snow after a page opens. It ends by itself. */
export function SeasonFall() {
  const { id } = useSeason(), path = usePathname();
  if (id === "default" || !decorated(path)) return null;
  return <div key={id} className="season-fall" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <i key={i} style={{
    "--x": `${(i * 61 + 7) % 100}%`, "--drift": `${((i * 37) % 13 - 6) * 12}px`, "--size": `${.7 + ((i * 29) % 7) / 10}`, "--wait": `${((i * 47) % 40) / 10}s`, "--tint": i % 3,
  } as CSSProperties} data-tint={i % 3}/>)}</div>;
}

/** The greeting above the home page headline; the everyday line shows in the normal look. */
export function SeasonGreeting({ children }: { children: React.ReactNode }) {
  const { greeting, tamil } = useSeason();
  if (!greeting) return <p className="eyebrow">{children}</p>;
  return <p className="season-greeting">{tamil && <span lang="ta">{tamil}</span>}<span>{greeting}</span></p>;
}
