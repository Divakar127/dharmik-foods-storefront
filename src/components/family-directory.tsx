"use client";
import Link from "next/link";
import { useState } from "react";
import type { ProductFamily } from "../shared/families";
import { Icon } from "./icons";
export function FamilyTiles({families}:{families:ProductFamily[]}){
  return <ul className="family-tiles">{families.map(family=><li key={family.slug}><Link href={`/families/${family.slug}`}><span className="family-tile-image"><img src={family.image_url||"/food/placeholder.svg"} alt="" width="400" height="400" loading="lazy"/></span><strong>{family.name}</strong><span>{family.variety_count} {family.variety_count===1?"variety":"varieties"}</span></Link></li>)}</ul>;
}
export function FamilyDirectory({families}:{families:ProductFamily[]}){
  const [q,setQ]=useState(""),[category,setCategory]=useState("");
  const categories=[...new Set(families.map(family=>family.category))].sort();
  const visible=families.filter(family=>(!category||family.category===category)&&`${family.name} ${family.introduction}`.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase()));
  return <><div className="family-directory-controls"><label><span>Find a product family</span><div><Icon name="search" size={18}/><input type="search" value={q} onChange={event=>setQ(event.target.value)} placeholder="Search honey, rice, oils…"/></div></label><label><span>Category</span><select value={category} onChange={event=>setCategory(event.target.value)}><option value="">All categories</option>{categories.map(value=><option key={value}>{value}</option>)}</select></label></div><p className="family-result-count" role="status">{visible.length} product {visible.length===1?"family":"families"}</p>{visible.length?<FamilyTiles families={visible}/>:<div className="family-empty"><h2>Explore our shelves</h2><p>{families.length?"Try a different name or category.":"Find your everyday favourites in our full catalog."}</p><Link className="button" href="/products">Browse all products<Icon name="arrow" size={16}/></Link></div>}</>;
}
