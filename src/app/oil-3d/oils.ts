import type { Product } from "../../shared/catalog";
export type Oil = { id: number; name: string; colour: string; seed: "nut" | "sesame" | "blackSesame" | "mustard" | "sunflower" | "none"; taste: string; bestFor: string; origin: string; size: string; price: string; available: boolean };

const seeds: [RegExp, Oil["seed"], string][] = [[/groundnut/i, "nut", "#d99a1c"], [/black sesame/i, "blackSesame", "#7a4208"], [/sesame/i, "sesame", "#c9800f"], [/mustard/i, "mustard", "#cf9206"], [/sunflower/i, "sunflower", "#e6b52e"], [/coconut/i, "none", "#efe3b4"]];
/** One entry for each oil, from the catalogue. The smallest pack stands in for the bottle on screen. */
export function oilsFrom(products: Product[]): Oil[] {
  const found = new Map<string, Oil>();
  for (const p of products) {
    const name = p.variety_name || p.name, match = seeds.find(([test]) => test.test(name));
    if (found.has(name) || !match) continue;
    found.set(name, { id: p.id, name, seed: match[1], colour: match[2], taste: p.taste_notes || "", bestFor: p.best_for || "", origin: p.origin, size: p.pack_size, price: p.price, available: p.available });
  }
  return [...found.values()];
}
