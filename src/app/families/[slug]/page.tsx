import Link from "next/link";
import { notFound } from "next/navigation";
import { getFamily,getProducts } from "../../../lib/api";
import { CatalogWorkspace } from "../../../components/catalog-workspace";
import { Footer } from "../../../components/shell";
import { catalogQuery,readCatalogFilters } from "../../../shared/catalog-state";
import type { ProductPage } from "../../../shared/catalog";
export const dynamic="force-dynamic";
export default async function FamilyPage({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const {slug}=await params;
  const family=await getFamily(slug);
  if(!family)notFound();
  const values=await searchParams,query=new URLSearchParams();
  for(const [key,value] of Object.entries(values))if(typeof value==="string")query.set(key,value);
  query.set("family",slug);
  const filters=readCatalogFilters(query);
  let data:ProductPage={items:[],total:0,page:filters.page,page_size:8},error="";
  try{data=await getProducts(catalogQuery(filters,true));}catch{error="We couldn’t load this range. Please try again.";}
  return <><main id="main-content" className="container family-range-page"><nav className="family-breadcrumb" aria-label="Breadcrumb"><Link href="/shop">Shop</Link><span>/</span><Link href="/families">Product families</Link><span>/</span><span>{family.name}</span></nav><header className="family-range-heading"><div><p className="eyebrow">EXPLORE THE RANGE</p><h1>{family.name}</h1><p>{family.introduction}</p><div className="family-range-facts"><span><strong>{family.variety_count}</strong> varieties</span><span><strong>{family.pack_size_count}</strong> pack sizes</span>{family.brand_count>0&&<span><strong>{family.brand_count}</strong> {family.brand_count===1?"brand":"brands"}</span>}</div></div><img src={family.image_url||"/food/placeholder.svg"} alt={family.image_alt||family.name} width="400" height="400"/></header><div className="family-shopping-note"><strong>Find the variety that suits you.</strong><span>Read the product differences, choose a pack and compare options side by side. Each pack has its own price and stock.</span></div><CatalogWorkspace key={catalogQuery(filters).toString()} family={family} initialFilters={filters} initialData={data} initialError={error}/></main><Footer/></>;
}
