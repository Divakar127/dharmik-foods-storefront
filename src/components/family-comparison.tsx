"use client";
import { useEffect, useId, useRef, useState } from "react";
import { imageFor, money, type Product } from "../shared/catalog";
import { unitPrice } from "../shared/unit-price";
import { defaultDisplay, type FamilyDisplay } from "../shared/families";
import { levelOf, levelWord, swatchFor, varietyName } from "../shared/variety";
import { Icon } from "./icons";
import { OptimizedImage } from "./optimized-image";

export const comparisonKey = (product: Product) => product.variant_group || String(product.id);

const scaleText = (display: FamilyDisplay, product: Product, which: "primary" | "secondary") => { const level = levelOf(product, which); return level ? `${levelWord(display[which], level)} (${level}/5)` : ""; };
const rowsFor = (product: Product, display: FamilyDisplay): [string, string][] => [
  ["Type", product.variety_group || ""],
  ["Preparation", product.preparation || ""],
  [display.primary.label, scaleText(display, product, "primary")],
  [display.secondary.label, scaleText(display, product, "secondary")],
  ["Taste / character", product.taste_notes || ""],
  ["Best for", product.best_for || ""],
  ["Brand", product.brand || ""],
  ["Origin", product.origin],
  ["Pack", product.pack_size],
  ["Price", money(product.price)],
  ["Unit price", unitPrice(product)],
  ["What makes it different", product.description],
  ["Ingredients", product.ingredients],
  ["Stock", product.available ? "In stock" : "Sold out"],
];

export function FamilyComparison({ products, onRemove, onClear, limit = 3, display = defaultDisplay }: { products: Product[]; onRemove: (product: Product) => void; onClear: () => void; limit?: number; display?: FamilyDisplay }) {
  const [open, setOpen] = useState(false), [onlyDiff, setOnlyDiff] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const element = dialog.current; if (!open || !element) return; const old = document.body.style.overflow; document.body.style.overflow = "hidden"; element.showModal(); return () => { element.close(); document.body.style.overflow = old; }; }, [open]);
  useEffect(() => { if (products.length < 2) setOpen(false); }, [products.length]);
  if (!products.length) return null;
  const columns = products.map(product => rowsFor(product, display));
  const rows = columns[0].map(([label], index) => {
    const values = columns.map(column => column[index][1]);
    return { label, values, differs: values.some(value => value !== values[0]) };
  }).filter(row => row.values.some(Boolean) && (!onlyDiff || row.differs));
  return <>
    <div className="variety-compare-tray" role="region" aria-label="Varieties to compare">
      <strong>{products.length} of {limit} selected</strong>
      <ul>{products.map(product => <li key={comparisonKey(product)}><i style={{ background: swatchFor(product) }} aria-hidden="true" />{varietyName(product)}<button type="button" aria-label={`Remove ${varietyName(product)}`} onClick={() => onRemove(product)}><Icon name="close" size={14} /></button></li>)}</ul>
      <button type="button" className="variety-compare-clear" onClick={onClear}>Clear</button>
      <button type="button" className="variety-compare-open" disabled={products.length < 2} onClick={() => setOpen(true)}>{products.length < 2 ? "Pick one more" : `Compare ${products.length}`}<Icon name="arrow" size={15} /></button>
    </div>
    <dialog ref={dialog} className="variety-compare-dialog" aria-labelledby={`${id}-title`} onCancel={() => setOpen(false)} onClose={() => setOpen(false)} onClick={event => { if (event.target !== event.currentTarget) return; const rect = event.currentTarget.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) setOpen(false); }}>
      <header><div><p className="eyebrow">SIDE BY SIDE</p><h2 id={`${id}-title`}>Find your favourite</h2></div><label className="variety-compare-toggle"><input type="checkbox" checked={onlyDiff} onChange={event => setOnlyDiff(event.target.checked)} />Show only what differs</label><button type="button" className="variety-compare-close" aria-label="Close comparison" onClick={() => setOpen(false)}><Icon name="close" size={21} /></button></header>
      <div className="variety-compare-scroll">
        <table>
          <thead><tr><td />{products.map(product => <th key={comparisonKey(product)} scope="col"><OptimizedImage src={imageFor(product)} alt="" width={120} height={120} sizes="120px" quality={75} /><span><i style={{ background: swatchFor(product) }} aria-hidden="true" />{varietyName(product)}</span><button type="button" onClick={() => onRemove(product)}>Remove</button></th>)}</tr></thead>
          <tbody>{rows.map(row => <tr key={row.label} className={row.differs ? "is-different" : undefined}><th scope="row">{row.label}{row.differs && <small>differs</small>}</th>{row.values.map((value, index) => <td key={index}>{value || "—"}</td>)}</tr>)}</tbody>
        </table>
        {!rows.length && <p className="variety-compare-same">These varieties match on every detail we hold.</p>}
      </div>
    </dialog>
  </>;
}
