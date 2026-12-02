import { normalizeCategory, shoppingDepartment } from "./taxonomy";
export const catalogFilterKeys = ["q", "family", "brand", "origin", "preparation", "taste_notes", "best_for", "aisle", "department", "category", "collection", "in_stock", "min_price", "max_price"] as const;
export type CatalogFiltersState = Record<typeof catalogFilterKeys[number], string> & { sort: string; page: number };
export const defaultCatalogFilters: CatalogFiltersState = { q: "", family:"",brand:"",origin:"",preparation:"",taste_notes:"",best_for:"", aisle: "", department: "", category: "", collection: "", in_stock: "", min_price: "", max_price: "", sort: "featured", page: 1 };

export function readCatalogFilters(params: URLSearchParams): CatalogFiltersState {
  const result = { ...defaultCatalogFilters };
  for (const key of catalogFilterKeys) result[key] = params.get(key) || "";
  result.q = result.q.slice(0, 120);
  result.category = normalizeCategory(result.category);
  result.aisle = shoppingDepartment(result.aisle) ? result.aisle : "";
  result.department = ["Food","Non-food"].includes(result.department) ? result.department : "";
  result.in_stock = result.in_stock === "true" ? "true" : "";
  const sort = params.get("sort") || "featured";
  result.sort = ["featured", "price-asc", "price-desc", "name"].includes(sort) ? sort : "featured";
  const page = Number(params.get("page"));
  result.page = Number.isSafeInteger(page) && page > 0 ? page : 1;
  return result;
}

export function catalogQuery(filters: CatalogFiltersState, api = false) {
  const query = new URLSearchParams();
  for (const key of catalogFilterKeys) if (filters[key]) query.set(key, filters[key]);
  if (filters.sort !== "featured") query.set("sort", filters.sort);
  if (filters.page > 1) query.set("page", String(filters.page));
  if (api) query.set("page_size", "8");
  return query;
}

export function catalogPriceError(filters: CatalogFiltersState) {
  for (const value of [filters.min_price, filters.max_price]) {
    if (value && (!/^\d+(?:\.\d{0,2})?$/.test(value) || !Number.isFinite(Number(value)) || Number(value) > 10000000)) {
      return "Enter a price from ₹0 to ₹1,00,00,000, with up to two decimal places.";
    }
  }
  if (filters.min_price && filters.max_price && Number(filters.min_price) > Number(filters.max_price)) return "Maximum price must be at least the minimum price.";
  return "";
}
