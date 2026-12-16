export type BrowseParams = Record<string, string | string[] | undefined>;
const catalogKeys = ["q", "family", "brand", "origin", "preparation", "taste_notes", "best_for", "aisle", "department", "category", "collection", "sort", "in_stock", "min_price", "max_price", "page"];

export function hasCatalogQuery(params: BrowseParams) {
  return catalogKeys.some(key => key in params);
}

// Ad-click and campaign identifiers survive the redirect so ad platforms and
// analytics can still attribute the visit.
const campaignKey = /^(utm_[a-z_]+|gclid|gbraid|wbraid|fbclid|msclkid|ttclid)$/;

export function catalogDestination(params: BrowseParams) {
  const query = new URLSearchParams();
  for (const key of [...catalogKeys, ...Object.keys(params).filter(key => campaignKey.test(key))]) {
    const value = params[key];
    if (typeof value === "string") query.set(key, value);
    else if (value?.length) query.set(key, value[0]);
  }
  return `/products${query.size ? `?${query}` : ""}#catalog`;
}

// Warehouse-managed campaign links saved before the catalog moved keep working.
export function productBrowseHref(href: string) {
  if (href === "/shop#catalog" || href === "/#catalog") return "/products#catalog";
  if (href.startsWith("/shop?") || href.startsWith("/?")) {
    const url = new URL(href, "https://dharmik.invalid");
    if (catalogKeys.some(key => url.searchParams.has(key))) return `/products${url.search}${url.hash || "#catalog"}`;
  }
  return href;
}
