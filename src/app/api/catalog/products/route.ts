import { NextResponse } from "next/server";
import { getCategoryCounts, getProducts } from "../../../../lib/api";
import { readCatalogFilters, catalogQuery } from "../../../../shared/catalog-state";

// Rendered per request; public catalog reads are cached in lib/api (force-dynamic would bypass that cache).
export const revalidate = 0;
export async function GET(request: Request) {
  const filters = readCatalogFilters(new URL(request.url).searchParams);
  try {
    const query = catalogQuery(filters, true);
    // A family page has its own filters and no category list.
    const [page, categories] = await Promise.all([getProducts(query), filters.family && !filters.q ? null : getCategoryCounts(query)]);
    return NextResponse.json({ ...page, categories }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ detail: "We couldn’t load the products. Please try again." }, { status: 502 });
  }
}
