import { imageFor, type Product } from "./catalog";

/*
 * Printed scan codes hold a short address, /s/<code>, instead of the page itself. If a page moves,
 * change where its code leads here and every code already printed keeps working.
 *   p13                    one product
 *   high-fibre-low-sugar   a shelf listed below
 *   honey                  a product family
 * The warehouse makes the codes (src/lib/scan-codes.ts there): never remove or reuse one.
 */
export const fibreShelf = { name: "High in fibre, low in sugar", path: "/sugar-smart" };
export const shelves: Record<string, { name: string; path: string }> = {
  "high-fibre-low-sugar": fibreShelf,
  "diabetes-friendly": fibreShelf, // The shelf's earlier code, still on codes made before it was renamed.
};
export const scanCode = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Tells the page it was opened from a printed code. The page removes it from the address at once. */
export const scanMark = "scan";
/** Whole rupees without ".00", as on a price tag. */
export const rupees = (amount: string | number) => { const value = Number(amount); return `₹${value.toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 })}`; };
/** Closer crops for three photos that look odd when cropped to a bar. Keyed by the photo, so a new one from the warehouse simply takes over. */
const closeUps: Record<string, string> = { "/food/photos/chia.webp": "/food/shelf/chia.webp", "/food/photos/almonds.webp": "/food/shelf/almonds.webp", "/food/photos/oats.webp": "/food/shelf/oats.webp" };
export const closeUp = (product: Product) => closeUps[imageFor(product)] || imageFor(product);
