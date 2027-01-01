import type { Product, ProductPage } from "../shared/catalog";
import { seasonOf, type SeasonId } from "../shared/seasons";
export type { Product } from "../shared/catalog";
const base = process.env.API_URL ?? "http://localhost:8000";

// Public catalog reads are shared by every visitor, so they are cached on the
// storefront server. Landing pages (ads, campaigns) then render without waiting
// on the backend and database. Only 200 responses are stored; errors are never
// cached. Cart, checkout, account and order data never go through this helper.
export const publicCacheSeconds = 60;
export const catalogTag = "catalog";

// The last good answer for each public page is also kept in memory. If the backend
// or database drops out for a moment, visitors keep seeing the store instead of an
// error. Prices and stock are always checked again by the backend in the cart.
type Saved = { value: unknown; at: number };
const memory = globalThis as typeof globalThis & { __dfCatalog?: { saved: Map<string, Saved>; failedAt: number } };
const store = memory.__dfCatalog ??= { saved: new Map(), failedAt: 0 };
const savedFor = 60 * 60 * 1000, savedLimit = 300, pauseAfterFailure = 10_000;
export function forgetSavedCatalog() { store.saved.clear(); }

async function cachedGet(path: string, timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error("The store took too long to answer.")), timeoutMs);
  try {
    const response = await fetch(`${base}${path}`, { next: { revalidate: publicCacheSeconds, tags: [catalogTag] }, signal: controller.signal });
    return { status: response.status, body: response.ok ? await response.json() as unknown : null };
  } finally { clearTimeout(timer); }
}

/** Returns null when the item does not exist; throws only when there is no recent copy to show. */
async function read<T>(path: string, timeoutMs: number, message: string): Promise<T | null> {
  const copy = store.saved.get(path), usable = copy && Date.now() - copy.at < savedFor;
  // Straight after a failure, answer from the copy at once rather than waiting for another timeout.
  if (usable && Date.now() - store.failedAt < pauseAfterFailure) return copy.value as T;
  let cause: unknown;
  try {
    const { status, body } = await cachedGet(path, timeoutMs);
    if (status === 404) { store.saved.delete(path); return null; }
    if (status === 200) {
      store.saved.delete(path); store.saved.set(path, { value: body, at: Date.now() });
      if (store.saved.size > savedLimit) store.saved.delete(store.saved.keys().next().value!);
      return body as T;
    }
    if (status < 500) throw new Error(message);
    cause = `status ${status}`;
  } catch (error) { if ((error as Error).message === message) throw error; cause = error; }
  store.failedAt = Date.now();
  if (usable) { console.warn(`Catalog: showing the saved copy of ${path}`); return copy.value as T; }
  throw new Error(message, { cause });
}
async function must<T>(path: string, timeoutMs: number, message: string): Promise<T> {
  const value = await read<T>(path, timeoutMs, message);
  if (value === null) throw new Error(message);
  return value;
}

export function getProducts(query: URLSearchParams): Promise<ProductPage> {
  return must(`/api/v1/products?${query}`, 5000, "Unable to load the catalog. Please try again shortly.");
}
/** How many products each category holds for the current search, lifestyle and stock filters. Null when unavailable. */
export function getCategoryCounts(query: URLSearchParams): Promise<import("../shared/catalog").CategoryCount[] | null> {
  const filters = new URLSearchParams(query);
  // The panel offers every category, so the chosen one must not narrow the counts.
  for (const key of ["category", "aisle", "department", "sort", "page", "page_size"]) filters.delete(key);
  return read<{ items: import("../shared/catalog").CategoryCount[] }>(`/api/v1/products/categories?${filters}`, 5000, "Unable to load categories").then(result => result?.items ?? null).catch(() => null);
}
export async function getProduct(id: string): Promise<Product | null> {
  if (!/^\d+$/.test(id)) return null;
  return read(`/api/v1/products/${id}`, 5000, "Unable to load this product. Please try again shortly.");
}
/** Published reviews of one product. Null when they can't be loaded, so a page can leave them out. */
export function getReviews(id: number): Promise<import("../shared/commerce").ReviewPage | null> {
  return read<import("../shared/commerce").ReviewPage>(`/api/v1/products/${id}/reviews`, 5000, "Unable to load reviews").catch(() => null);
}
export function getAbout(): Promise<import("../shared/catalog").AboutContent> {
  return must("/api/v1/pages/about-us", 8000, "Unable to load our story. Please try again shortly.");
}
/** Checkout rules the policy pages quote, so they always match what checkout does. Null when unavailable. */
export function getStoreRules(): Promise<StoreRules | null> {
  return read<StoreRules>("/api/v1/payments/config", 5000, "Unable to load the store's rules").catch(() => null);
}
export type StoreRules = { enabled: boolean; cod?: { enabled: boolean; max_order_value: string }; return_window_days?: number; slots_enabled?: boolean };
/** Combo packs and gift boxes on sale. Empty when there are none or they can't be loaded. */
export function getCombos(): Promise<import("../shared/combos").Combo[]> {
  return read<{ items: import("../shared/combos").Combo[] }>("/api/v1/combos", 5000, "Unable to load combo packs").then(result => result?.items ?? []).catch(() => []);
}
export function getHomepage(): Promise<import("../shared/experience").Homepage> {
  return must("/api/v1/pages/homepage", 8000, "Unable to load homepage preferences");
}
/** The seasonal look staff switched on in the warehouse. Throws only when the store has no recent answer. */
export async function readTheme(): Promise<SeasonId> {
  return seasonOf((await read<{ theme: string }>("/api/v1/pages/theme", 3000, "Unable to load the store theme"))?.theme).id;
}
export const getTheme = () => readTheme().catch((): SeasonId => "default");
export function getFamilies(): Promise<{ items: import("../shared/families").ProductFamily[] }> {
  return must("/api/v1/families", 5000, "Unable to load product families");
}
export function getFamily(slug: string): Promise<import("../shared/families").ProductFamily | null> {
  return read(`/api/v1/families/${encodeURIComponent(slug)}`, 5000, "Unable to load this range");
}
