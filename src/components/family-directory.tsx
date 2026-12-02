"use client";
import Link from "next/link";
import { useState } from "react";
import { familyFacetLabels, type ProductFamily } from "../shared/families";
import { CatalogSelect } from "./catalog-select";
import { Icon } from "./icons";

function differBy(family: ProductFamily) {
  if (family.groups && family.groups.length > 1) return family.groups.slice(0, 3).join(" · ").toLocaleLowerCase();
  return family.facets.filter(facet => (family.facet_options[facet] || []).length > 1).slice(0, 3).map(facet => familyFacetLabels[facet].toLocaleLowerCase()).join(" · ");
}

export function FamilyTiles({ families }: { families: ProductFamily[] }) {
  return <ul className="family-cards">{families.map(family => {
    const differ = differBy(family), swatches = family.swatches || [];
    const varieties = `${family.variety_count} ${family.variety_count === 1 ? "variety" : "varieties"}`;
    return <li key={family.slug}><Link href={`/families/${family.slug}`} className="family-card" aria-label={`${family.name}, ${varieties}`}>
      <span className="family-card-media"><img src={family.image_url || "/food/placeholder.svg"} alt="" width="480" height="300" loading="lazy" /><span className="family-card-count">{varieties}</span></span>
      <span className="family-card-body">
        <strong>{family.name}</strong>
        {family.local_name && <small lang="ta">{family.local_name}</small>}
        {swatches.length > 1 && <span className="family-card-swatches" aria-hidden="true">{swatches.map((colour, index) => <i key={index} style={{ background: colour }} />)}</span>}
        {differ && <span className="family-card-differ">Differ by <b>{differ}</b></span>}
        <span className="family-card-cta">Explore {varieties}<Icon name="arrow" size={15} /></span>
      </span>
    </Link></li>;
  })}</ul>;
}

export function FamilyDirectory({ families }: { families: ProductFamily[] }) {
  const [q, setQ] = useState(""), [category, setCategory] = useState("");
  const categories = [...new Set(families.map(family => family.category))].sort();
  const query = q.trim().toLocaleLowerCase();
  const visible = families.filter(family => (!category || family.category === category) && `${family.name} ${family.local_name || ""} ${family.introduction}`.toLocaleLowerCase().includes(query));
  return <><div className="family-directory-controls"><label><span>Find a product family</span><div><Icon name="search" size={18} /><input type="search" value={q} onChange={event => setQ(event.target.value)} placeholder="Search honey, kollu, rice…" /></div></label><div className="family-directory-category"><span>Category</span><CatalogSelect name="category" label="Category" value={category} onChange={setCategory} options={[{ value: "", label: "All categories" }, ...categories.map(value => ({ value, label: value }))]} /></div></div><p className="family-result-count" role="status">{visible.length} product {visible.length === 1 ? "family" : "families"}</p>{visible.length ? <FamilyTiles families={visible} /> : <div className="family-empty"><h2>Explore our shelves</h2><p>{families.length ? "Try a different name or category." : "Find your everyday favourites in our full catalog."}</p><Link className="button" href="/products">Browse all products<Icon name="arrow" size={16} /></Link></div>}</>;
}
