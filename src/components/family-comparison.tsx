"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { imageFor, money, type Product } from "../shared/catalog";
import { unitPrice } from "../shared/unit-price";
import { defaultDisplay, type FamilyDisplay } from "../shared/families";
import { levelOf, levelWord, packLabel, perKg, swatchFor, usesOf, varietyName } from "../shared/variety";
import { comparePath } from "../shared/compare";
import { AddToCart } from "./commerce";
import { Icon } from "./icons";
import { OptimizedImage } from "./optimized-image";

export const comparisonKey = (product: Product) => product.variant_group || String(product.id);

type Cell = { text: string; node?: React.ReactNode };
type Row = { label: string; cells: Cell[]; differs: boolean };

const plain = (text?: string | null): Cell => ({ text: (text || "").trim() });
const sentence = (words: string[]) => words.map((word, index) => index ? word[0].toLocaleLowerCase() + word.slice(1) : word).join(", ");
const shortDate = (value: string | null) => { const date = value ? new Date(value) : null; return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : ""; };

function scaleCell(display: FamilyDisplay, product: Product, which: "primary" | "secondary"): Cell {
  const level = levelOf(product, which);
  if (!level) return plain("");
  const word = levelWord(display[which], level);
  return { text: `${word}, ${level} of 5`, node: <span className="variety-compare-level"><span aria-hidden="true">{[1, 2, 3, 4, 5].map(step => <i key={step} className={step <= level ? "is-on" : undefined} />)}</span>{word}<span className="sr-only">, {level} of 5</span></span> };
}

/** Packs of different sizes are only comparable by weight, so the cheapest one is named when there is exactly one. */
function unitCells(products: Product[]): Cell[] {
  const prices = products.map(perKg);
  const comparable = prices.every(price => price && price.unit === prices[0]?.unit);
  const lowest = comparable ? Math.min(...prices.map(price => price!.value)) : null;
  const winner = lowest !== null && prices.filter(price => price!.value === lowest).length === 1;
  return products.map((product, index) => {
    const text = unitPrice(product);
    return winner && prices[index]!.value === lowest ? { text, node: <>{text}<span className="variety-compare-lowest">Lowest price by {prices[index]!.unit === "kg" ? "weight" : "volume"}</span></> } : { text };
  });
}

/** Older products store zero for every nutrition value that was never entered, so all-zero means "not known". */
function nutritionCells(products: Product[], key: "carbohydrate_g" | "protein_g" | "fibre_g" | "sugar_g"): Cell[] {
  return products.map(product => {
    const known = [product.carbohydrate_g, product.protein_g, product.fibre_g, product.sugar_g].some(value => Number(value) > 0);
    return plain(known && product[key] != null && product[key] !== "" ? `${product[key]} g ${product.nutrition_basis || ""}` : "");
  });
}

export function sectionsFor(products: Product[], display: FamilyDisplay) {
  const row = (label: string, cells: Cell[]): Row => ({ label, cells, differs: cells.some(cell => cell.text !== cells[0].text) });
  const each = (label: string, read: (product: Product) => string | null | undefined) => row(label, products.map(product => plain(read(product))));
  const repeatsTaste = products.every(product => product.taste_notes && product.description.includes(product.taste_notes));
  return [
    { title: "At a glance", rows: [
      each("Type", product => product.variety_group),
      each("Preparation", product => product.preparation),
      row(display.primary.label, products.map(product => scaleCell(display, product, "primary"))),
      row(display.secondary.label, products.map(product => scaleCell(display, product, "secondary"))),
      each("Taste and character", product => product.taste_notes),
      each("Best for", product => sentence(usesOf(product))),
      ...(repeatsTaste ? [] : [each("Description", product => product.description)]),
    ] },
    { title: "Pack and value", rows: [
      each("Pack size", product => packLabel(product.pack_size)),
      row("Unit price", unitCells(products)),
      each("Availability", product => product.available ? "In stock" : "Sold out"),
    ] },
    { title: "Nutrition", rows: [
      row("Carbohydrate", nutritionCells(products, "carbohydrate_g")),
      row("Protein", nutritionCells(products, "protein_g")),
      row("Dietary fibre", nutritionCells(products, "fibre_g")),
      row("Total sugars", nutritionCells(products, "sugar_g")),
    ] },
    { title: "Product details", rows: [
      each("Brand", product => product.brand),
      each("Origin", product => product.origin),
      each("Ingredients", product => product.ingredients),
      each("Allergens", product => product.allergens),
      each("Storage", product => product.storage),
      each("Best before", product => shortDate(product.best_before)),
    ] },
  ].map(section => ({ ...section, rows: section.rows.filter(item => item.cells.some(cell => cell.text)) })).filter(section => section.rows.length);
}

export function FamilyComparison({ products, onRemove, onClear, limit = 3, display = defaultDisplay, range }: { products: Product[]; onRemove: (product: Product) => void; onClear: () => void; limit?: number; display?: FamilyDisplay; range?: string }) {
  const [open, setOpen] = useState(false), [onlyDiff, setOnlyDiff] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const element = dialog.current; if (!open || !element) return; const old = document.body.style.overflow; document.body.style.overflow = "hidden"; element.showModal(); return () => { element.close(); document.body.style.overflow = old; }; }, [open]);
  useEffect(() => { if (products.length < 2) setOpen(false); }, [products.length]);
  if (!products.length) return null;
  const all = sectionsFor(products, display), rows = all.flatMap(section => section.rows);
  const differing = rows.filter(row => row.differs).length;
  const sections = onlyDiff ? all.map(section => ({ ...section, rows: section.rows.filter(row => row.differs) })).filter(section => section.rows.length) : all;
  return <>
    <div className="variety-compare-tray" role="region" aria-label="Varieties to compare">
      <strong>{products.length} of {limit} selected</strong>
      <ul>{products.map(product => <li key={comparisonKey(product)}><i style={{ background: swatchFor(product) }} aria-hidden="true" />{varietyName(product)}<button type="button" aria-label={`Remove ${varietyName(product)}`} onClick={() => onRemove(product)}><Icon name="close" size={14} /></button></li>)}</ul>
      <button type="button" className="variety-compare-clear" onClick={onClear}>Clear</button>
      <button type="button" className="variety-compare-open" disabled={products.length < 2} onClick={() => setOpen(true)}>{products.length < 2 ? "Pick one more" : `Compare ${products.length}`}<Icon name="arrow" size={15} /></button>
    </div>
    <dialog ref={dialog} className="variety-compare-dialog" aria-labelledby={`${id}-title`} onCancel={() => setOpen(false)} onClose={() => setOpen(false)} onClick={event => { if (event.target !== event.currentTarget) return; const rect = event.currentTarget.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) setOpen(false); }}>
      <header>
        <div><h2 id={`${id}-title`}>{range ? `Compare ${range.toLocaleLowerCase()}` : "Compare varieties"}</h2><p>{differing ? `${differing} of ${rows.length} details differ` : "These match on every detail we hold"}</p></div>
        <Link className="variety-compare-full" href={comparePath(products.map(product => product.id))}>Full comparison <Icon name="arrow" size={16} /></Link>
        <label className="variety-compare-toggle"><input type="checkbox" role="switch" checked={onlyDiff} onChange={event => setOnlyDiff(event.target.checked)} />Differences only</label>
        <button type="button" className="variety-compare-close" aria-label="Close comparison" onClick={() => setOpen(false)}><Icon name="close" size={20} /></button>
      </header>
      {/* The explicit roles keep this a table for screen readers on phones, where the rows are laid out as grids. */}
      <div className="variety-compare-scroll" tabIndex={0} role="region" aria-labelledby={`${id}-title`}>
        <table role="table" style={{ ["--columns" as string]: products.length }}>
          <thead role="rowgroup"><tr role="row"><td role="cell" />{products.map(product => {
            const name = varietyName(product), was = product.compare_at_price && Number(product.compare_at_price) > Number(product.price) ? product.compare_at_price : null;
            return <th key={comparisonKey(product)} scope="col" role="columnheader">
              <div className="variety-compare-photo"><Link href={`/products/${product.id}`} tabIndex={-1} aria-hidden="true"><OptimizedImage src={imageFor(product)} alt="" width={264} height={264} sizes="132px" quality={75} /></Link><button type="button" aria-label={`Remove ${name} from comparison`} title="Remove" onClick={() => onRemove(product)}><Icon name="close" size={16} /></button></div>
              <Link className="variety-compare-name" href={`/products/${product.id}`}>{name}</Link>
              <div className="variety-compare-buy"><p><strong>{money(product.price)}</strong>{was && <del>{money(was)}</del>}<small>{packLabel(product.pack_size)}</small></p><AddToCart key={product.id} id={product.id} available={product.available} compact name={`${name} (${product.pack_size})`} stock={product.stock} /></div>
            </th>;
          })}</tr></thead>
          {sections.map(section => <tbody key={section.title} role="rowgroup">
            <tr role="row" className="variety-compare-section"><th scope="rowgroup" role="rowheader" colSpan={products.length + 1}><span>{section.title}</span></th></tr>
            {section.rows.map(row => <tr key={row.label} role="row" className={row.differs ? undefined : "is-same"}><th scope="row" role="rowheader"><span>{row.label}</span></th>{row.cells.map((cell, index) => <td key={comparisonKey(products[index])} role="cell">{cell.text ? cell.node || cell.text : <span className="variety-compare-missing">Not listed</span>}</td>)}</tr>)}
          </tbody>)}
        </table>
        {!sections.length && <p className="variety-compare-same">There are no differences to show. Turn off “Differences only” to see every detail.</p>}
      </div>
    </dialog>
  </>;
}
