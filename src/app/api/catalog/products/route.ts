import { NextResponse } from "next/server";
import { getProducts } from "../../../../lib/api";
import { readCatalogFilters, catalogQuery, catalogPriceError } from "../../../../shared/catalog-state";

// Rendered per request; public catalog reads are cached in lib/api (force-dynamic would bypass that cache).
export const revalidate = 0;
export async function GET(request: Request) {
  const filters = readCatalogFilters(new URL(request.url).searchParams);
  const error = catalogPriceError(filters);
  if (error) return NextResponse.json({ detail: error }, { status: 400 });
  try {
    return NextResponse.json(await getProducts(catalogQuery(filters, true)), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ detail: "We couldn’t load the products. Please try again." }, { status: 502 });
  }
}
