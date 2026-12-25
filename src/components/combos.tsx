"use client";
import Link from "next/link";
import { useState } from "react";
import type { Combo } from "../shared/combos";
import { money } from "../shared/catalog";
import { useCommerce } from "./commerce";
import { OptimizedImage } from "./optimized-image";
import "./combos.css";

function AddCombo({ combo }: { combo: Combo }) {
  const { cart, loading, addCombo } = useCommerce();
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState(""), [failed, setFailed] = useState(false);
  async function add() {
    setBusy(true); setNotice(""); setFailed(false);
    try { await addCombo(combo); setNotice("Added to cart"); }
    catch (e) { setFailed(true); setNotice((e as Error).message); }
    finally { setBusy(false); }
  }
  return <>
    <button type="button" className="combo-add" disabled={!combo.available || loading || busy || !cart} aria-busy={busy} aria-label={`Add ${combo.name} to cart`} onClick={() => void add()}>{!combo.available ? "Sold out" : busy ? "Adding…" : "Add all to cart"}</button>
    {notice && <p className={`combo-notice${failed ? " is-failed" : ""}`} role={failed ? "alert" : "status"}>{notice}{!failed && <> · <Link href="/cart">View cart</Link></>}</p>}
  </>;
}

export function ComboCard({ combo, heading: Heading = "h3" }: { combo: Combo; heading?: "h2" | "h3" }) {
  const shown = combo.items.slice(0, 4);
  return <article className="combo-card">
    <div className={`combo-photos has-${shown.length}`}>{shown.map(item => <Link key={item.product_id} href={`/products/${item.product_id}`} tabIndex={-1} aria-hidden="true"><OptimizedImage src={item.image_url || "/food/placeholder.svg"} alt="" width={220} height={220} sizes="(max-width:640px) 45vw, 200px" quality={75} loading="lazy"/></Link>)}</div>
    <div className="combo-copy">
      {combo.occasion && <p className="combo-occasion">{combo.occasion}</p>}
      <Heading>{combo.name}</Heading>
      {combo.description && <p>{combo.description}</p>}
      <ul>{combo.items.map(item => <li key={item.product_id}><Link href={`/products/${item.product_id}`}>{item.name}</Link> <span>{[item.pack_size, item.quantity > 1 ? `× ${item.quantity}` : ""].filter(Boolean).join(" ")}</span></li>)}</ul>
      <div className="combo-price"><strong>{money(combo.price)}</strong><del><span className="sr-only">Bought separately </span>{money(combo.regular_price)}</del><span className="combo-saving">Save {money(combo.saving)}</span></div>
      <AddCombo combo={combo}/>
    </div>
  </article>;
}

/** A row of combos on another page. Renders nothing when there are none. */
export function ComboSection({ combos, title, limit = 3 }: { combos: Combo[]; title: string; limit?: number }) {
  if (!combos.length) return null;
  return <section className="combo-section" aria-labelledby="combo-section-title">
    <div className="combo-section-head"><h2 id="combo-section-title">{title}</h2><Link href="/combos">See all packs</Link></div>
    <div className="combo-grid">{combos.slice(0, limit).map(combo => <ComboCard key={combo.id} combo={combo}/>)}</div>
  </section>;
}
