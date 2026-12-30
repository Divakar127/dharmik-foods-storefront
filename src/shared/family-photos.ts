import type { FamilyVariety, ProductFamily } from "./families";

/**
 * Families with a photo of the range standing together. The page opens on that photo, and choosing
 * a variety shows its own pack. Varieties not listed here keep the photo of their first product.
 */
const displays: Record<string, { together: string; alt: string; varieties: Record<string, string> }> = {
  "cold-pressed-oils": {
    together: "/packs/oils/three-oils-5l.webp",
    alt: "Dharmik gingelly, groundnut and coconut oil in 5 litre cans",
    varieties: {
      "Coconut Oil": "/packs/oils/coconut-oil-5l.webp",
      "Groundnut Oil": "/packs/oils/groundnut-oil-5l.webp",
      "Gingelly (Sesame) Oil": "/packs/oils/gingelly-oil-5l.webp",
    },
  },
};

export const togetherPhoto = (family: ProductFamily) => displays[family.slug];

/** The varieties a card or hero steps through, with their display photos; the ones in the group photo come first. */
export function displayVarieties(family: ProductFamily, limit = 8): FamilyVariety[] {
  const all = family.varieties || [], photos = displays[family.slug]?.varieties;
  if (!photos) return all.slice(0, limit);
  const own = Object.keys(photos).flatMap(name => all.filter(variety => variety.name === name).map(variety => ({ ...variety, image: photos[name] })));
  return [...own, ...all.filter(variety => !photos[variety.name])].slice(0, limit);
}
