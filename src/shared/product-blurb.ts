import type { Product } from "./catalog";

const packLine = /^(?:\d[\d.,]*\s*(?:kg|g|ml|l|litres?)\b.*|(?:packed|made|marketed) (?:by|at|in)\b.*|sample product\b.*)$/i;
// Notes to the store team that some sample products still carry.
const staffNote = /\b(?:supplier|before sale|campaign image)\b/i;

/** The useful part of a product description for a card: no pack size, maker or repeated product name. */
export function productBlurb(product: Product) {
  const text = (product.taste_notes || product.description || "")
    .replace(/\s*\([^)]*[\u0B80-\u0BFF][^)]*\)/g, "")
    .replace(/\s+/g, " ").trim();
  const sentences = (text.match(/.+?(?:[.!?](?=\s+[A-Z0-9]|$)|$)/g) || []).map(item => item.trim()).filter(item => item && !packLine.test(item) && !staffNote.test(item));
  let blurb = sentences.join(" ");
  const opening = `dharmik ${product.name}`.toLowerCase();
  if (blurb.toLowerCase().startsWith(opening)) {
    const rest = blurb.slice(opening.length);
    // Only drop the name when a clause follows it, so the sentence still reads.
    if (/^,\s+\S/.test(rest)) blurb = rest.replace(/^,\s+/, "");
  }
  if (product.taste_notes && product.best_for) blurb = `${blurb.replace(/[.\s]+$/, "")}. Best for ${product.best_for[0].toLowerCase()}${product.best_for.slice(1).replace(/\.$/, "")}.`;
  return blurb ? blurb[0].toUpperCase() + blurb.slice(1) : "";
}

export const productOrigin = (product: Product) => /sample|confirm/i.test(product.origin || "") ? "" : (product.origin || "").trim();
