import { redirect } from "next/navigation";
import { ShopDiscovery } from "../../components/shop-discovery";
import { catalogDestination, hasCatalogQuery, type BrowseParams } from "../../shared/catalog-navigation";
// Rendered per request; public catalog reads are cached in lib/api (force-dynamic would bypass that cache).
export const revalidate = 0;
export const metadata = { title: "Shop groceries & pantry essentials | Dharmik Foods", alternates: { canonical: "/shop" } };
export default async function Shop({ searchParams }: { searchParams: Promise<BrowseParams> }) {
  const params = await searchParams;
  if (hasCatalogQuery(params)) redirect(catalogDestination(params));
  return <ShopDiscovery/>;
}
