import { getCategoryCounts, getProducts } from "../lib/api";
import type { ProductPage } from "../shared/catalog";
import { catalogQuery, readCatalogFilters } from "../shared/catalog-state";
import { Footer } from "./shell";
import { CatalogWorkspace } from "./catalog-workspace";

type Params = Record<string, string | string[] | undefined>;
export default async function StoreCatalog({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams, query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (typeof value === "string") query.set(key, value);
  const filters = readCatalogFilters(query);
  let data: ProductPage = { items: [], total: 0, page: filters.page, page_size: 8 };
  let error = "";
  try {
    const [page, categories] = await Promise.all([getProducts(catalogQuery(filters, true)), getCategoryCounts(catalogQuery(filters, true))]);
    data = { ...page, categories };
  }
  catch { error = "We couldn’t load the products. Please try again."; }
  return <><main id="main-content" className="container home-main catalog-only products-page"><CatalogWorkspace key={catalogQuery(filters).toString()} initialFilters={filters} initialData={data} initialError={error}/></main><Footer/></>;
}
