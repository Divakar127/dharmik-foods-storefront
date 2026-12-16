"use client";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import type { ProductFamily } from "../shared/families";
import { rangeMatches } from "../shared/family-search";
import { swatchFor } from "../shared/variety";
import { Icon } from "./icons";
import { OptimizedImage } from "./optimized-image";

let familiesRequest: Promise<ProductFamily[]> | null = null;
function loadFamilies() {
  familiesRequest ??= fetch("/api/families").then(response => response.ok ? response.json() : { items: [] }).then(data => Array.isArray(data.items) ? data.items as ProductFamily[] : []).catch(() => { familiesRequest = null; return []; });
  return familiesRequest;
}

/** Published ranges, fetched once per page visit and shared by the banner and the Range filter. */
export function useFamilies() {
  const [families, setFamilies] = useState<ProductFamily[]>([]);
  useEffect(() => { let live = true; loadFamilies().then(items => { if (live) setFamilies(items); }); return () => { live = false; }; }, []);
  return families;
}

/** Above search results: when the words name a range, offer the range itself, where its varieties can be compared. */
export function SearchRangeBanner({ query }: { query: string }) {
  const families = useFamilies();
  const term = query.trim();
  if (term.length < 2 || !families.length) return null;
  const matches = rangeMatches(families, term).slice(0, 2);
  if (!matches.length) return null;
  return <div className={`search-range-banners${matches.length > 1 ? " has-two" : ""}`} aria-label="Matching ranges" role="region">{matches.map(({ family, varieties }, index) => {
    const dots = (varieties.length ? varieties : family.varieties || []).slice(0, 7);
    return <Link key={family.slug} href={`/families/${family.slug}${varieties.length ? "#varieties" : ""}`} className="search-range-banner" style={{ "--i": index } as CSSProperties}>
      <span className="search-range-media"><OptimizedImage src={family.image_url || "/food/placeholder.svg"} alt="" width={320} height={240} sizes="320px" quality={75}/></span>
      <span className="search-range-copy">
        <span className="search-range-eyebrow">Range{family.local_name ? ` · ${family.local_name.split("·")[0].trim()}` : ""}</span>
        <strong>{family.name}</strong>
        <span className="search-range-text">{varieties.length ? <>Matching: {varieties.slice(0, 3).map(variety => variety.name).join(", ")}{varieties.length > 3 ? ` and ${varieties.length - 3} more` : ""}</> : <>{family.variety_count} varieties to compare{family.facets.length ? ` by ${family.facets.slice(0, 2).map(facet => facet.replace("_", " ")).join(" and ")}` : ""}</>}</span>
        <span className="search-range-dots" aria-hidden="true">{dots.map(variety => <i key={variety.name} style={{ background: swatchFor({ swatch: variety.swatch, variety_name: variety.name, name: variety.name }) }}/>)}</span>
      </span>
      <span className="search-range-cta">Compare varieties <Icon name="arrow" size={16}/></span>
    </Link>;
  })}</div>;
}
