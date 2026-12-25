import type { Product } from "./catalog";
import type { FamilyAxis, FamilyDisplay, FamilyLens, ScaleSetting } from "./families";

/** Earthy fallback swatches, used when the warehouse has not set a variety colour. */
const fallback = ["#7a5236", "#a8865a", "#9a4a32", "#c9ad86", "#5f6b3c", "#b98b55", "#8a5a35", "#6d7f5b"];
function hash(text: string) { let value = 0; for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0; return value; }
export const swatchFor = (product: Pick<Product, "swatch" | "variety_name" | "name">) => product.swatch || fallback[hash((product.variety_name || product.name).toLocaleLowerCase()) % fallback.length];
/** Stable in-page anchor for a variety group, e.g. "Whole grains" → "whole-grains". */
export const anchorId = (text: string) => text.replace(/\W+/g, "-").toLocaleLowerCase();
export const varietyName = (product: Product) => product.variety_name || product.name;

/** best_for is free text such as "Rasam, dal & sambar"; commas separate uses, "&" stays inside one use. */
export function usesOf(product: Product) {
  return (product.best_for || "").split(/[,/;]/).map(part => part.trim()).filter(Boolean).map(part => part[0].toLocaleUpperCase() + part.slice(1));
}

/** A 1-5 level in the family's own words: the low end, the middle, or the high end of its scale. */
export const levelWord = (scale: ScaleSetting, level?: number) => !level ? "" : level <= 2 ? scale.low : level === 3 ? "Medium" : scale.high;
export const levelOf = (product: Product, which: "primary" | "secondary") => (which === "primary" ? product.flavour_level : product.effort_level) || 0;
export const axisValue = (product: Product, axis: FamilyAxis) => (product[axis] || "").trim();

/** Groups in warehouse order of first appearance; ungrouped varieties fall under "More varieties". */
export function groupVarieties(items: Product[]) {
  const groups = new Map<string, Product[]>();
  for (const item of items) {
    const key = item.variety_group || "";
    groups.set(key, [...(groups.get(key) || []), item]);
  }
  const named = [...groups.entries()].filter(([key]) => key);
  return [...groups.entries()].map(([key, products]) => ({ title: key || (named.length ? "More varieties" : "All varieties"), products })).sort((a, b) => Number(a.title === "More varieties") - Number(b.title === "More varieties"));
}

/** What the family's data can support, so a chosen mode never renders half-empty. */
export function lensSupport(display: FamilyDisplay, items: Product[]) {
  const distinct = (axis: FamilyAxis) => new Set(items.map(item => axisValue(item, axis)).filter(Boolean)).size;
  const scaled = (which: "primary" | "secondary") => items.filter(item => levelOf(item, which)).length;
  return {
    spectrum: scaled(display.spectrum_scale) >= 2,
    map: distinct(display.map_rows) >= 2 && distinct(display.map_columns) >= 2,
    table: items.length >= 2,
    plot: items.filter(item => levelOf(item, "primary") && levelOf(item, "secondary")).length >= 3,
    tiles: items.length >= 2,
    tabs: new Set(items.map(item => item.variety_group).filter(Boolean)).size >= 2,
    use: true,
    none: true,
  };
}

/** The display mode the warehouse chose, falling back to one the family's data can actually support. */
export function resolveLens(lens: FamilyLens | undefined, display: FamilyDisplay, items: Product[]): Exclude<FamilyLens, "auto"> {
  const support = lensSupport(display, items);
  if (lens && lens !== "auto" && support[lens]) return lens;
  if (lens && lens !== "auto") return support.table ? "table" : "use";
  return support.spectrum && items.filter(item => levelOf(item, display.spectrum_scale)).length >= 3 ? "spectrum" : support.map ? "map" : "use";
}

/** "1 l" reads as "1 I" in most fonts, so whole litres are spelled out. */
export const packLabel = (pack: string) => pack.replace(/^(\d+(?:\.\d+)?)\s*l(?:itre)?$/i, (_, amount: string) => `${amount} ${Number(amount) === 1 ? "litre" : "litres"}`);

/** Price per kg or litre, for comparing packs. */
export function perKg(product: Product) {
  const match = product.pack_size.trim().match(/^(\d+(?:\.\d+)?)\s*(kg|g|ml|l)$/i);
  if (!match) return null;
  const grams = Number(match[1]) * (/^(kg|l)$/i.test(match[2]) ? 1000 : 1);
  const price = Number(product.price);
  if (!grams || !Number.isFinite(price)) return null;
  return { value: price / grams * 1000, unit: /^(ml|l)$/i.test(match[2]) ? "litre" : "kg" };
}
