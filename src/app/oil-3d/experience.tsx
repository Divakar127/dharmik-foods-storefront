"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AddToCart } from "../../components/commerce";
import { LogoLoader } from "../../components/logo-loader";
import { money } from "../../shared/catalog";
import type { Oil } from "./oils";
import type { OilScene } from "./scene";

export function OilExperience({ oils }: { oils: Oil[] }) {
  const canvas = useRef<HTMLCanvasElement>(null), scene = useRef<OilScene | null>(null), first = useRef(oils);
  const [chosen, setChosen] = useState(0), [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  useEffect(() => {
    const surface = canvas.current; if (!surface) return;
    let gone = false, seen = false; const power = () => scene.current?.setRunning(seen && !document.hidden);
    const watch = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; power(); }); watch.observe(surface); document.addEventListener("visibilitychange", power);
    void (async () => {
      try { const { createOilScene } = await import("./scene"); await document.fonts.load("600 40px Poppins"); if (gone) return; const made = await createOilScene(surface, first.current, matchMedia("(prefers-reduced-motion: reduce)").matches); if (gone) { made.dispose(); return; } scene.current = made; power(); setStatus("ready"); }
      catch (error) { console.error("3D view failed to start", error); if (!gone) setStatus("failed"); }
    })();
    return () => { gone = true; watch.disconnect(); document.removeEventListener("visibilitychange", power); scene.current?.dispose(); scene.current = null; };
  }, []);
  useEffect(() => { if (status === "ready") scene.current?.select(chosen); }, [chosen, status]);
  const oil = oils[chosen];
  return <section className="ol-stage" aria-label="Cold-pressed oils in 3D">
    <canvas ref={canvas} className="ol-canvas" role="img" aria-label={`A bottle of ${oil.name} pouring into a steel bowl. Drag to look around.`}/>
    <div className="ol-copy" aria-live="polite">
      <h1>{oil.name}</h1>{oil.taste && <p className="ol-taste">{oil.taste}</p>}
      <dl>{oil.bestFor && <div><dt>Best for</dt><dd>{oil.bestFor}</dd></div>}<div><dt>Origin</dt><dd>{oil.origin}</dd></div></dl>
      <p className="ol-price"><strong>{money(oil.price)}</strong> {oil.size}</p>
      <div className="ol-act"><AddToCart key={oil.id} id={oil.id} available={oil.available} name={`${oil.name}, ${oil.size}`}/><Link href={`/products/${oil.id}`}>Full details</Link></div>
    </div>
    <div className="ol-pick"><div role="group" aria-label="Choose an oil">{oils.map((item, index) => <button key={item.id} type="button" aria-pressed={index === chosen} onClick={() => setChosen(index)}><i style={{ background: item.colour }} aria-hidden="true"/>{item.name.replace(/\s*\(.*?\)/, "").replace(/ Oil$/i, "")}</button>)}</div><button type="button" className="ol-again" disabled={status !== "ready"} onClick={() => scene.current?.pour()}>Pour again</button></div>
    {status === "loading" && <LogoLoader className="ol-loader" label="Preparing the 3D view"/>}{status === "failed" && <p className="ol-failed" role="alert">This browser could not start the 3D view. Turn on hardware acceleration, or try another browser.</p>}
  </section>;
}
