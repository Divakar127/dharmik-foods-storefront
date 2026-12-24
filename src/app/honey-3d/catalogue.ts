import { money, type Product } from "../../shared/catalog";
import { unitPrice } from "../../shared/unit-price";
import { varietyName } from "../../shared/variety";
import { looks, type Facts, type Honey, type Pack } from "./honeys";

const plain = (name: string) => name.replace(/\bhoney\b/i, "").trim();
const text = (value?: string | null) => (value ?? "").trim();

function packOf(p: Product): Pack {
  const offer = p.show_discount !== false && (p.discount_percent || 0) > 0 && !!p.compare_at_price;
  const low = p.show_stock !== false && p.stock <= (p.low_stock_threshold ?? 10);
  return { id: p.id, size: p.pack_size, price: money(p.price), was: offer ? money(p.compare_at_price!) : "", off: offer ? p.discount_percent! : 0, unit: unitPrice(p), stock: p.stock, available: p.available, stockText: !p.available ? "Sold out" : low ? `Only ${p.stock} left` : "In stock" };
}

/** Nutrition fields start at 0, so all zeros means nobody has filled them in yet. */
function nutritionOf(p: Product) {
  const parts = [["carbohydrate", p.carbohydrate_g], ["sugars", p.sugar_g], ["protein", p.protein_g], ["fibre", p.fibre_g]].filter(([, value]) => Number(value) > 0);
  return parts.length ? `${parts.map(([name, value]) => `${Number(value)} g ${name}`).join(", ")} ${text(p.nutrition_basis)}`.trim() : "";
}

function factsOf(p: Product): Facts {
  const packs = (p.variants?.length ? p.variants : [p]).map(packOf), allergens = text(p.allergens);
  return {
    productId: p.id, title: p.name, name: plain(varietyName(p)), taste: text(p.taste_notes), bestFor: text(p.best_for), preparation: text(p.preparation), origin: text(p.origin),
    ingredients: text(p.ingredients), allergens, storage: text(p.storage), nutrition: nutritionOf(p), rating: p.rating_count ? `${Number(p.rating_average).toFixed(1)} out of 5, ${p.rating_count} ${p.rating_count === 1 ? "review" : "reviews"}` : "",
    strength: Math.min(Math.max(Math.round(p.flavour_level || 0), 0), 5), packs,
  };
}

const count = (n: number) => ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"][n] || String(n);
const list = (values: string[]) => [...new Set(values.filter(Boolean))];

export type Range = {
  /** Honeys with a 3D look, mildest first. Never empty. */
  honeys: Honey[];
  /** Every honey on sale, including any added since that has no 3D look yet. */
  all: Facts[];
  headline: string;
  summary: string;
  from: string;
};

/** Everything the page shows, from the one catalogue answer it is given. */
export function buildRange(products: Product[]): Range {
  const all = products.map(factsOf).sort((a, b) => a.strength - b.strength);
  const blank: Facts = { productId: 0, title: "", name: "", taste: "", bestFor: "", preparation: "", origin: "", ingredients: "", allergens: "", storage: "", nutrition: "", rating: "", strength: 0, packs: [] };
  const matched = all.flatMap((facts): Honey[] => {
    const look = looks.find(item => item.name.toLowerCase() === facts.name.toLowerCase()); if (!look) return [];
    const swatch = text(products.find(p => p.id === facts.productId)?.swatch);
    return [{ ...look, ...facts, strength: facts.strength || look.strength, swatch: /^#[0-9a-f]{6}$/i.test(swatch) ? swatch : look.swatch }];
  }).filter((item, index, items) => items.findIndex(other => other.id === item.id) === index);
  // If the catalogue cannot be read the jars still turn; they just make no claims.
  const honeys = matched.length ? matched : looks.map(look => ({ ...blank, ...look, title: `${look.name} Honey` }));
  const kinds = list(all.map(item => item.preparation.toLowerCase())), places = list(all.map(item => item.origin === "Nilgiris" ? "the Nilgiris" : item.origin));
  const prices = products.flatMap(p => p.variants?.length ? p.variants : [p]).map(p => Number(p.price)).filter(price => price > 0), and = new Intl.ListFormat("en-IN");
  const made = kinds.length ? and.format(kinds) : "", where = places.length ? `from ${and.format(places)}` : "", summary = [made, where].filter(Boolean).join(", ");
  return { honeys, all, headline: `${count(all.length || honeys.length)} honeys, light to bold`, summary: summary && `${summary[0].toUpperCase()}${summary.slice(1)}.`, from: prices.length ? money(String(Math.min(...prices))) : "" };
}
