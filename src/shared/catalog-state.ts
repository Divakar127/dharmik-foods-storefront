import { normalizeCategory, shoppingDepartment } from "./taxonomy";
export const catalogFilterKeys = ["q", "family", "brand", "origin", "preparation", "taste_notes", "best_for", "aisle", "department", "category", "collection", "in_stock"] as const;
export type CatalogFiltersState = Record<typeof catalogFilterKeys[number], string> & { sort: string; page: number };
export const defaultCatalogFilters: CatalogFiltersState = { q: "", family:"",brand:"",origin:"",preparation:"",taste_notes:"",best_for:"", aisle: "", department: "", category: "", collection: "", in_stock: "", sort: "featured", page: 1 };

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
