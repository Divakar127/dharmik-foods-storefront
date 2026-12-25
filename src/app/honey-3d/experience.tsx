"use client";
import { OptimizedImage } from "../../components/optimized-image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { LogoLoader } from "../../components/logo-loader";
import { useStory, type Chapter } from "../../components/showcase-3d/use-story";
import { Buy } from "./buy";
import type { Range } from "./catalogue";
import { infants, kind, looks, place } from "./honeys";

/** Scroll length and copy, in viewport heights. `timeline` in scene.ts says what the jar does at each point. */
const storyScreens = 4.7;
const chapters: Chapter[] = [["dip", -1, .38], ["pour", .42, 1.72], ["jar", 1.72, 2.86], ["back", 2.86, 3.95], ["seven", 4, 99]];

function Strength({ level }: { level: number }) {
  return <span className="hn-meter" role="img" aria-label={`${level} out of 5`}>{[1, 2, 3, 4, 5].map(step => <i key={step} data-on={step <= level || undefined}/>)}</span>;
}
/** A short list of facts. Anything the catalogue has not recorded is left out. */
function Details({ rows }: { rows: [string, React.ReactNode][] }) {
  return <dl className="hn-details">{rows.filter(([, value]) => value).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>;
}

export function HoneyExperience({ range }: { range: Range }) {
  const { honeys, all } = range, lineup = useRef<HTMLDivElement>(null), [size, setSize] = useState(honeys[0].packs[0]?.size ?? "");
  const { story, stage, canvas, status, statusText, chosen, setChosen, onKeyDown, faceFront } = useStory(async options => (await import("./scene")).createHoneyScene(options, honeys, () => Array.from(lineup.current?.children ?? []) as HTMLElement[]), chapters, storyScreens);
  const honey = honeys[Math.min(chosen, honeys.length - 1)], colours = { "--d3-page": honey.page, "--d3-ink": honey.ink } as CSSProperties;
  const single = !/[,;&]/.test(honey.ingredients), priceOf = (packs: typeof honey.packs) => (packs.find(pack => pack.size === size) ?? packs[0])?.price;
  const shelf = useRef<HTMLDivElement>(null);
  // On a phone the shelf scrolls sideways: keep the chosen jar in the middle without moving the page.
  useEffect(() => {
    const list = shelf.current, item = list?.children[chosen]; if (!list || !(item instanceof HTMLElement)) return;
    list.scrollTo({ left: item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [chosen]);

  return <><section ref={story} className="d3-story" style={{ ...colours, "--d3-screens": storyScreens } as CSSProperties}>
    <div ref={stage} className="d3-stage" data-chapter="dip" data-status={status}>
      <canvas ref={canvas} className="d3-canvas" tabIndex={0} role="img" aria-label="Interactive 3D honey. Drag, or use the left and right arrow keys, to turn it. Press Home to face front." onKeyDown={onKeyDown} onDoubleClick={faceFront}/>
      <div className="d3-front">
        <div className="d3-copy hn-open" data-for="dip"><h1>{range.headline}</h1><p>{range.summary}{range.from && <> <strong>From {range.from}.</strong></>}</p></div>
        <div className="d3-copy hn-left hn-taste" data-for="pour" aria-live="polite">
          <h2>{honey.name}</h2>{honey.taste && <p>{honey.taste}</p>}
          <Details rows={[["Strength", <Strength key="s" level={honey.strength}/>], ["Best for", honey.bestFor], ["Type", honey.preparation], ["Origin", honey.origin && place(honey.origin).replace(/^t/, "T")]]}/>
        </div>
        <div className="d3-copy hn-beside" data-for="jar"><h2>{honey.name}</h2><p>{kind(honey)}</p>{honey.rating && <p>{honey.rating}</p>}<Buy honey={honey} size={size} onSize={setSize}/></div>
        <div className="d3-copy hn-left" data-for="back"><h2>{honey.ingredients && single ? "One ingredient" : "What is inside"}</h2>
          <Details rows={[["Ingredients", honey.ingredients], ["Allergens", honey.allergens], ["Nutrition", honey.nutrition], ["Storage", honey.storage], ["Safety", infants]]}/>
        </div>
        <div className="d3-copy hn-pick" data-for="seven"><h2>{honey.name}</h2>{honey.taste && <p>{honey.taste}</p>}<Buy compact honey={honey} size={size} onSize={setSize}/></div>
        <div ref={lineup} className="d3-copy hn-lineup" data-for="seven" role="group" aria-label="Choose a honey">{honeys.map((item, index) => <button key={item.id} type="button" aria-pressed={index === chosen} onClick={() => setChosen(index)}>{item.name}<small>{priceOf(item.packs)}</small></button>)}</div>
        <div className="d3-copy hn-dock" data-for="dip pour" style={{ "--hn-at": chosen / Math.max(honeys.length - 1, 1) } as CSSProperties}>
          <div ref={shelf} className="d3-picker hn-shelf" role="group" aria-label="Choose a honey">{honeys.map((item, index) => <button key={item.id} type="button" aria-label={`${item.name} honey`} aria-pressed={index === chosen} onClick={() => setChosen(index)}>
            <span className="hn-tile"><OptimizedImage src={`/honey-3d/jar-${item.id}.webp`} alt="" width={132} height={168} unoptimized/></span><span className="hn-name">{item.name}</span>
          </button>)}</div>
          <p className="hn-scale" aria-hidden="true"><span>Light</span><i/><span>Bold</span></p>
        </div>
        {status === "loading" ? <LogoLoader className="d3-loader" label={statusText}/> : statusText && <p className="d3-status" role="status">{statusText}</p>}
      </div>
    </div>
  </section>
  {all.length > 0 && <section className="hn-compare" style={colours} aria-labelledby="hn-compare-title">
    <div className="hn-compare-head"><h2 id="hn-compare-title">Compare every honey</h2><Link className="hn-shop" href="/families/honey">Shop all honey</Link></div>
    <table>
      <thead><tr><th scope="col">Honey</th><th scope="col">Taste</th><th scope="col">Strength</th><th scope="col">Best for</th><th scope="col">Type and origin</th><th scope="col">Price</th></tr></thead>
      <tbody>{all.map(item => { const look = looks.find(entry => entry.name.toLowerCase() === item.name.toLowerCase()); return <tr key={item.productId}>
        <th scope="row"><Link href={`/products/${item.productId}`}>{look ? <OptimizedImage src={`/honey-3d/jar-${look.id}.webp`} alt="" width={132} height={168} unoptimized/> : <i/>}{item.name}</Link></th>
        <td>{item.taste}</td><td>{item.strength > 0 && <Strength level={item.strength}/>}</td><td>{item.bestFor}</td><td>{[item.preparation, item.origin].filter(Boolean).join(", ")}</td>
        <td className="hn-costs">{item.packs.map(pack => <span key={pack.id}><small>{pack.size}</small> <b>{pack.price}</b>{!pack.available && <em>Sold out</em>}</span>)}</td>
      </tr>; })}</tbody>
    </table>
  </section>}</>;
}
