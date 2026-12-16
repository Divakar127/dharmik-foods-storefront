import type { Product, ProductPage } from "../shared/catalog";
export type { Product } from "../shared/catalog";
const base = process.env.API_URL ?? "http://localhost:8000";

// Public catalog reads are shared by every visitor, so they are cached on the
// storefront server. Landing pages (ads, campaigns) then render without waiting
// on the backend and database. Only 200 responses are stored; errors are never
// cached. Cart, checkout, account and order data never go through this helper.
export const publicCacheSeconds = 60;
export const catalogTag = "catalog";
function cachedGet(path: string, timeoutMs: number) {
  return fetch(`${base}${path}`, { next: { revalidate: publicCacheSeconds, tags: [catalogTag] }, signal: AbortSignal.timeout(timeoutMs) });
}

export async function getProducts(query: URLSearchParams): Promise<ProductPage> {
  const response = await cachedGet(`/api/v1/products?${query}`, 5000);
  if (!response.ok) throw new Error("Unable to load the catalog. Please try again shortly.");
  return response.json();
}
export async function getProduct(id: string): Promise<Product | null> {
  if (!/^\d+$/.test(id)) return null;
  const response = await cachedGet(`/api/v1/products/${id}`, 5000);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Unable to load this product. Please try again shortly.");
  return response.json();
}

export async function getAbout(): Promise<import("../shared/catalog").AboutContent> {
 const response = await cachedGet(`/api/v1/pages/about-us`, 8000);
 if (!response.ok) throw new Error("Unable to load our story. Please try again shortly.");
 return response.json();
}

export async function getHomepage(): Promise<import("../shared/experience").Homepage> {
 const response = await cachedGet(`/api/v1/pages/homepage`, 8000);
 if (!response.ok) throw new Error("Unable to load homepage preferences");
 return response.json();
}

export async function getFamilies():Promise<{items:import("../shared/families").ProductFamily[]}> {
  const response=await cachedGet(`/api/v1/families`,5000);
  if(!response.ok)throw new Error("Unable to load product families");
  return response.json();
}
export async function getFamily(slug:string):Promise<import("../shared/families").ProductFamily|null>{
  const response=await cachedGet(`/api/v1/families/${encodeURIComponent(slug)}`,5000);
  if(response.status===404)return null;
  if(!response.ok)throw new Error("Unable to load this range");
  return response.json();
}
