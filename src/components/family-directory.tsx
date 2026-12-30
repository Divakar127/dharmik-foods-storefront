"use client";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { familyFacetLabels, type FamilyVariety, type ProductFamily } from "../shared/families";
import { highlightParts, searchFamilies } from "../shared/family-search";
import { Icon } from "./icons";
import { getImageProps } from "next/image";
import { FramedPhoto, packBackdrop } from "./framed-photo";
import { canOptimize, localImage } from "../shared/image-folders";
import { displayVarieties, togetherPhoto } from "../shared/family-photos";

function differBy(family: ProductFamily) {
  if (family.groups && family.groups.length > 1) return family.groups.slice(0, 3).join(" · ").toLocaleLowerCase();
  return family.facets.filter(facet => (family.facet_options[facet] || []).length > 1).slice(0, 3).map(facet => familyFacetLabels[facet].toLocaleLowerCase()).join(" · ");
}
const Marked = ({ text, query }: { text: string; query: string }) => <>{highlightParts(text, query).map((part, index) => part.hit ? <mark key={index}>{part.text}</mark> : <span key={index}>{part.text}</span>)}</>;

type CycleView = { index: number; previous: number; step: number };

/** One clock per card: drives the highlighted circle, the name and (when varieties have photos) the image. */
export function useVarietyCycle(count: number, offset: number) {
  const [view, setView] = useState<CycleView>({ index: 0, previous: -1, step: 0 }), [hold, setHold] = useState(false);
  useEffect(() => {
    if (count < 2 || hold || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const next = () => setView(current => ({ index: (current.index + 1) % count, previous: current.index, step: current.step + 1 }));
    // Stagger start times so neighbouring cards don't change in unison.
    const start = setTimeout(() => { next(); timer = setInterval(next, 2800); }, 1400 + (offset % 5) * 420);
    return () => { clearTimeout(start); clearInterval(timer); };
  }, [count, hold, offset]);
  const show = (index: number) => setView(current => index === current.index ? current : { index, previous: current.index, step: current.step + 1 });
  return { view, hold, setHold, show };
}

/**
 * Variety strip: the overlapping colour circles never change; a single highlight bubble glides above
 * them to the active variety and blends to its colour, so nothing reflows or jumps in front. The name
 * crossfades beneath. Moving the mouse across the circles scrubs to each variety. Decorative for
 * assistive tech: the card label lists the varieties.
 */
export function VarietyStrip({ family, dots, cycle, showName = true }: { family: ProductFamily; dots: FamilyVariety[]; cycle: ReturnType<typeof useVarietyCycle>; showName?: boolean }) {
  const { view, hold, setHold, show } = cycle;
  const extra = Math.max(0, family.variety_count - dots.length);
  const active = dots[view.index] || dots[0], previous = dots[view.previous];
  return <span className={`variety-strip${hold ? " is-scrubbing" : ""}`} aria-hidden="true" onMouseLeave={() => setHold(false)}>
    <span className="variety-strip-dots">
      <span className="variety-strip-stack" style={{ ["--active" as string]: view.index }}>
        {dots.map((variety, position) => <i key={variety.name} style={{ background: variety.swatch || "#b7a68a" }} onMouseEnter={() => { setHold(true); show(position); }} />)}
        <span className="variety-strip-glider" style={{ background: active.swatch || "#b7a68a" }} />
      </span>
      {extra > 0 && <b>+{extra}</b>}
      <small>{family.variety_count} {family.variety_count === 1 ? "variety" : "varieties"}</small>
    </span>
    {showName && <span className="variety-strip-name">
      {previous && <em key={`out-${view.step}`} className="is-out">{previous.name}</em>}
      <em key={`in-${view.step}`} className={view.step ? "is-in" : undefined}>{active.name}</em>
    </span>}
    {dots.length > 1 && <span className={`variety-strip-progress${hold ? " is-paused" : ""}`}><i key={view.step} /></span>}
  </span>;
}

const cardSizes = "(max-width: 640px) 100vw, 480px";
const heroSizes = "(max-width: 900px) 100vw, 720px";

/** The card photo. A family with a group photo opens on it (index -1, or before the first step); then each variety's own photo crossfades in. */
export function CardMedia({ family, dots, view, priority = false }: { family: ProductFamily; dots: FamilyVariety[]; view: CycleView; priority?: boolean }) {
  const swatches = family.swatches || [];
  const together = togetherPhoto(family)?.together;
  const imageFor = (index: number) => dots[index]?.image || together || family.image_url;
  const current = together && !view.step ? together : imageFor(view.index);
  const previous = together && view.step === 1 ? together : view.step && (view.previous >= 0 || together) ? imageFor(view.previous) : "";
  const sizes = priority ? heroSizes : cardSizes;
  useEffect(() => {
    // Warm the cache with every variety photo so each crossfade starts with the image ready.
    // Uses the same optimized srcset as the visible photo (not the full-size original) and
    // waits until the browser is idle so it never competes with the first paint.
    const sources = [...new Set(dots.map(variety => variety.image).filter(Boolean))] as string[];
    if (!sources.length) return;
    const warm = () => sources.forEach(source => {
      const { props } = getImageProps({ src: canOptimize(source) ? localImage(source) : source, alt: "", width: 480, height: 300, sizes, quality: 75, unoptimized: !canOptimize(source) });
      const image = new Image(); image.decoding = "async";
      if (props.srcSet) { image.sizes = sizes; image.srcset = props.srcSet; }
      image.src = props.src;
      const backdrop = packBackdrop(source);
      if (backdrop) new Image().src = backdrop;
    });
    const idle = window.requestIdleCallback ? window.requestIdleCallback(warm, { timeout: 4000 }) : window.setTimeout(warm, 1500);
    return () => { if (window.cancelIdleCallback) window.cancelIdleCallback(idle); else window.clearTimeout(idle); };
  }, [dots, sizes]);
  if (!current) return <span className="family-card-art" aria-hidden="true">{(swatches.length ? swatches : ["#c9b99a", "#a8865a", "#7a5236"]).map((colour, index) => <i key={index} style={{ background: colour }} />)}<b>{family.name.slice(0, 1)}</b></span>;
  return <>
    {previous && previous !== current && <FramedPhoto key={`out-${view.step}`} className="family-card-photo is-out" src={previous} alt="" width={480} height={300} sizes={sizes} quality={75} />}
    <FramedPhoto key={current} className={`family-card-photo${view.step && previous !== current ? " is-in" : ""}`} src={current} alt="" width={480} height={300} sizes={sizes} quality={75} {...(priority && !view.step ? { fetchPriority: "high" as const, loading: "eager" as const } : { loading: "lazy" as const })} />
  </>;
}

/**
 * One family card. Its variety strip cycles through the varieties (colour, name and, once varieties
 * have photos, the image); hovering slides up a panel listing them. Families without a photo get swatch artwork.
 */
export function FamilyCard({ family, matches = [], query = "", copy = false }: { family: ProductFamily; matches?: FamilyVariety[]; query?: string; copy?: boolean }) {
  const differ = differBy(family), all = family.varieties || [];
  const dots = useMemo(() => displayVarieties(family), [family]);
  const cycle = useVarietyCycle(dots.length, family.sort_order);
  const varieties = `${family.variety_count} ${family.variety_count === 1 ? "variety" : "varieties"}`;
  const preview = all.slice(0, 3), more = Math.max(0, family.variety_count - preview.length);
  // Outside search results the title follows the variety shown in the photo; the family name sits beneath.
  const rolling = !matches.length && dots.length > 0;
  const range = togetherPhoto(family) ? family : undefined, step = cycle.view.step;
  const active = range && !step ? range : dots[cycle.view.index] || dots[0], previous = range && step === 1 ? range : dots[cycle.view.previous];
  return <Link href={`/families/${family.slug}`} tabIndex={copy ? -1 : undefined} className={`family-card${matches.length ? " has-matches" : ""}`} aria-label={`${family.name}, ${varieties}${matches.length ? `, matching ${matches.map(item => item.name).join(", ")}` : all.length ? `: ${all.slice(0, 10).map(item => item.name).join(", ")}${family.variety_count > 10 ? " and more" : ""}` : ""}`}>
    <span className="family-card-media">
      <CardMedia family={family} dots={dots} view={cycle.view} />
      <span className="family-card-count">{varieties}</span>
      {preview.length > 1 && <span className="family-card-reveal" aria-hidden="true">
        <small>{varieties} inside</small>
        <span className="family-card-reveal-list">{preview.map((variety, index) => <em key={variety.name} style={{ ["--ri" as string]: index }}><i style={{ background: variety.swatch || "#b7a68a" }} />{variety.name}</em>)}{more > 0 && <em className="is-more" style={{ ["--ri" as string]: preview.length }}>+{more} more</em>}</span>
      </span>}
    </span>
    <span className="family-card-body">
      {rolling ? <>
        <strong className="family-card-title">
          {previous && <em key={`out-${cycle.view.step}`} className="is-out">{previous.name}</em>}
          <em key={`in-${cycle.view.step}`} className={cycle.view.step ? "is-in" : undefined}>{active.name}</em>
        </strong>
        <small className="family-card-family">{family.name}{family.local_name && <> · <span lang="ta">{family.local_name}</span></>}</small>
      </> : <>
        <strong><Marked text={family.name} query={query} /></strong>
        {family.local_name && <small lang="ta"><Marked text={family.local_name} query={query} /></small>}
      </>}
      {matches.length > 0 ? <span className="family-card-matches"><span>Matching {matches.length === 1 ? "variety" : "varieties"}</span>{matches.slice(0, 4).map(variety => <em key={variety.name}><i style={{ background: variety.swatch || "#b7a68a" }} aria-hidden="true" /><Marked text={variety.name} query={query} /></em>)}{matches.length > 4 && <em>+{matches.length - 4}</em>}</span>
        : dots.length > 0 && <VarietyStrip family={family} dots={dots} cycle={cycle} showName={false} />}
      {!matches.length && differ && <span className="family-card-differ">Differ by <b>{differ}</b></span>}
      <span className="family-card-cta">{matches.length ? `View in ${family.name}` : `Explore ${varieties}`}<Icon name="arrow" size={15} /></span>
    </span>
  </Link>;
}

export function FamilyTiles({ families }: { families: ProductFamily[] }) {
  return <ul className="family-cards">{families.map(family => <li key={family.slug}><FamilyCard family={family} /></li>)}</ul>;
}

/** Directory with elastic search: family names, local names, types and every variety name. */
export function FamilyDirectory({ families }: { families: ProductFamily[] }) {
  const [query, setQuery] = useState(""), [category, setCategory] = useState("");
  const deferred = useDeferredValue(query);
  const categories = useMemo(() => [...new Set(families.map(family => family.category))].sort(), [families]);
  const results = useMemo(() => searchFamilies(families.filter(family => !category || family.category === category), deferred), [families, category, deferred]);
  const totalVarieties = families.reduce((sum, family) => sum + family.variety_count, 0);
  const suggestions = useMemo(() => families.flatMap(family => (family.varieties || []).slice(0, 1).map(variety => variety.name)).slice(0, 5), [families]);
  const varietyHits = results.reduce((sum, result) => sum + result.varieties.length, 0);
  return <>
    <section className="family-console" aria-labelledby="family-console-title">
      <div className="family-console-top">
        <div className="family-console-title">
          <nav className="family-console-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/shop">Shop</Link><span aria-hidden="true">/</span><span aria-current="page">Families</span></nav>
          <h1 id="family-console-title">Product families</h1>
          <p><b>{families.length}</b> families · <b>{totalVarieties}</b> varieties to compare</p>
        </div>
        <div className="family-console-search">
          <Icon name="search" size={20} />
          <label className="sr-only" htmlFor="family-search">Search families and varieties</label>
          <input id="family-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={`Search ${totalVarieties} varieties: quail eggs, kavuni, olives…`} autoComplete="off" />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><Icon name="close" size={16} /></button>}
        </div>
      </div>
      <div className="family-console-chips">
        <div role="group" aria-label="Category">
          <button type="button" aria-pressed={!category} onClick={() => setCategory("")}>All <small>{families.length}</small></button>
          {categories.map(value => <button type="button" key={value} aria-pressed={category === value} onClick={() => setCategory(category === value ? "" : value)}>{value} <small>{families.filter(family => family.category === value).length}</small></button>)}
        </div>
        {!query && suggestions.length > 0 && <div className="family-console-try" role="group" aria-label="Try searching"><span>Try</span>{suggestions.map(name => <button type="button" key={name} onClick={() => setQuery(name)}>{name}</button>)}</div>}
      </div>
    </section>
    <p className={`family-result-count${deferred ? "" : " sr-only"}`} role="status">{deferred ? `${results.length} ${results.length === 1 ? "family" : "families"}${varietyHits ? ` · ${varietyHits} matching ${varietyHits === 1 ? "variety" : "varieties"}` : ""} for “${deferred}”` : `${results.length} product families`}</p>
    {results.length ? <ul className="family-cards family-cards-directory">{results.map(result => <li key={result.family.slug}><FamilyCard family={result.family} matches={deferred ? result.varieties : []} query={deferred} /></li>)}</ul>
      : <div className="family-empty"><h2>No family or variety matches “{deferred}”</h2><p>Try a shorter word, a local name such as “kollu”, or browse every product.</p><div className="family-empty-actions"><button type="button" className="button" onClick={() => { setQuery(""); setCategory(""); }}>Show all families</button><Link className="text-link" href={`/products?q=${encodeURIComponent(deferred)}#catalog`}>Search all products <Icon name="arrow" size={16} /></Link></div></div>}
  </>;
}
