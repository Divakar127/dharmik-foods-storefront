import type { MetadataRoute } from "next";
import { getCombos, getFamilies, getProducts } from "../lib/api";
import { siteUrl } from "../lib/site";

// Built per request from the cached public catalog, so builds never need the backend.
export const revalidate = 0;

const staticPaths = ["/", "/shop", "/products", "/range", "/families", "/menu", "/sugar-smart", "/about", "/journey", "/vendors", "/contact", "/terms", "/privacy", "/cookies", "/refund-policy", "/shipping-policy"];

async function allProductIds() {
  const ids: number[] = [];
  for (let page = 1; page <= 50; page++) {
    const result = await getProducts(new URLSearchParams({ page: String(page), page_size: "100" }));
    ids.push(...result.items.map(item => item.id));
    if (page * result.page_size >= result.total || !result.items.length) break;
  }
  return ids;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [families, products, combos] = await Promise.all([
    getFamilies().then(result => result.items).catch(() => []),
    allProductIds().catch(() => [] as number[]),
    getCombos(),
  ]);
  return [
    ...staticPaths.map(path => ({ url: `${siteUrl}${path === "/" ? "" : path}`, changeFrequency: "daily" as const, priority: path === "/" ? 1 : .7 })),
    ...(combos.length ? [{ url: `${siteUrl}/combos`, changeFrequency: "daily" as const, priority: .8 }] : []),
    ...families.map(family => ({ url: `${siteUrl}/families/${family.slug}`, changeFrequency: "daily" as const, priority: .8 })),
    ...products.map(id => ({ url: `${siteUrl}/products/${id}`, changeFrequency: "daily" as const, priority: .6 })),
  ];
}
