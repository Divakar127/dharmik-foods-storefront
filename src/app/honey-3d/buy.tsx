"use client";
import Link from "next/link";
import { AddToCart } from "../../components/commerce";
import type { Honey } from "./honeys";

/** Pack, price, stock and cart for the chosen honey. `size` is shared, so a pack stays chosen from one honey to the next. */
export function Buy({ honey, size, onSize, compact = false }: { honey: Honey; size: string; onSize: (size: string) => void; compact?: boolean }) {
  const pack = honey.packs.find(item => item.size === size) ?? honey.packs[0];
  if (!pack) return <p className="hn-buy"><Link className="hn-more" href="/families/honey">See prices in the shop</Link></p>;
  return <div className="hn-buy" data-compact={compact || undefined}>
    <div className="hn-price"><strong>{pack.price}</strong>{pack.was && <><s><span className="sr-only">Was </span>{pack.was}</s><em>{pack.off}% off</em></>}{pack.unit && <span>{pack.unit}</span>}</div>
    <div className="hn-packs" role="group" aria-label="Pack size">{honey.packs.map(item => <button key={item.id} type="button" aria-pressed={item === pack} onClick={() => onSize(item.size)}>{item.size}</button>)}</div>
    <p className="hn-stock" data-out={!pack.available || undefined}>{pack.stockText}</p>
    <div className="hn-act"><AddToCart key={pack.id} id={pack.id} available={pack.available} stock={pack.stock} name={`${honey.title}, ${pack.size}`}/>{!compact && <Link className="hn-more" href={`/products/${pack.id}`}>Full details</Link>}</div>
  </div>;
}
