import { redirect } from "next/navigation";
import { ShopDiscovery } from "../../components/shop-discovery";
import { catalogDestination, hasCatalogQuery, type BrowseParams } from "../../shared/catalog-navigation";
export const dynamic = "force-dynamic";
export default async function Shop({ searchParams }: { searchParams: Promise<BrowseParams> }) {
  const params = await searchParams;
  if (hasCatalogQuery(params)) redirect(catalogDestination(params));
  return <ShopDiscovery/>;
}
