"use client";
import { useId, useState } from "react";
import Link from "next/link";
import { imageFor, money, type Product } from "../shared/catalog";
import { AddToCart } from "./commerce";
import { SaveButton } from "./saved";
export function ProductCard({ product }: { product: Product }) {
  const [selectedId,setSelectedId] = useState(product.id), [expanded,setExpanded] = useState(false);
  const labelId = useId();
  const options = product.variants?.length ? product.variants : [product];
  const selected = options.find(option => option.id === selectedId) || product;
  const visible = expanded ? options : options.slice(0,3);
  return <article data-selected-sku={selected.sku} className={`product-card smooth-product-card${selected.available ? "" : " unavailable"}`}>
    <SaveButton id={selected.id} name={selected.variant_label ? `${selected.name} (${selected.variant_label})` : selected.name}/>
    <Link className="product-link" href={`/products/${selected.id}`} aria-label={`${selected.name}`}>
      <div className="product-image"><img src={imageFor(selected)} alt={selected.name} loading="lazy" width={600} height={600}/><div className="product-badges">{selected.show_discount !== false && (selected.discount_percent || 0) > 0 && <span className="product-offer-badge">{selected.discount_percent}% off</span>}{selected.badge_text && <span className={`product-custom-badge badge-${selected.badge_tone || "navy"}`}>{selected.badge_text}</span>}</div>{!selected.available && <span className="unavailable-label">{selected.force_sold_out || selected.stock === 0 ? "Sold out" : "Currently unavailable"}</span>}</div>
      <div className="product-info"><h3>{selected.name}</h3><span className="product-pack">{options.length===1 && selected.variant_label && selected.variant_label!==selected.pack_size ? `${selected.variant_label} · ` : ""}{selected.pack_size}</span><p className="product-description">{selected.description || `${selected.ingredients}. ${selected.pack_size}. See the product for ingredients, storage and care.`}</p></div>
    </Link>{options.length > 1 && <div className="card-varieties"><div className="card-varieties-heading"><span id={labelId}>Choose variety</span><small>{options.length} options</small></div><div className="card-variety-options" role="group" aria-labelledby={labelId}>{visible.map(option=><button type="button" key={option.id} className={!option.available ? "variety-unavailable" : undefined} aria-pressed={selected.id===option.id} aria-label={`${option.variant_label || option.pack_size}, ${money(option.price)}${option.available ? "" : ", sold out"}`} title={`${money(option.price)} · ${option.available ? "In stock" : "Sold out"}`} onClick={()=>setSelectedId(option.id)}><span>{option.variant_label || option.pack_size}</span>{!option.available && <small>Sold out</small>}</button>)}{options.length>3 && <button type="button" className="card-varieties-more" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded ? "Less" : `+${options.length-3} more`}</button>}</div></div>}<div className="card-purchase-row"><div className="card-price"><strong><span className="sr-only">Selling price </span>{money(selected.price)}</strong>{selected.compare_at_price && Number(selected.compare_at_price)>Number(selected.price) && <del className="card-original-price"><span className="sr-only">Original price </span>{money(selected.compare_at_price)}</del>}{(selected.show_stock !== false || !selected.available) && <span className={`product-stock${selected.available ? "" : " stock-out"}`}><span/>{selected.available ? (selected.stock <= (selected.low_stock_threshold ?? 10) ? `Only ${selected.stock} left` : "In stock") : "Sold out"}</span>}</div><AddToCart key={selected.id} id={selected.id} available={selected.available} compact name={selected.variant_label ? `${selected.name} (${selected.variant_label})` : selected.name} stock={selected.stock}/></div>
  </article>;
}
