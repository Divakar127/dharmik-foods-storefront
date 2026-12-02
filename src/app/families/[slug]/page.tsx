import Link from "next/link";
import { notFound } from "next/navigation";
import { getFamily, getProducts } from "../../../lib/api";
import { FamilyRange } from "../../../components/family-range";
import { Footer } from "../../../components/shell";
import type { Product } from "../../../shared/catalog";
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const family = await getFamily((await params).slug).catch(() => null);
  return { title: family ? `${family.name}: ${family.variety_count} varieties | Dharmik Foods` : "Product family | Dharmik Foods", description: family?.introduction };
}

export default async function FamilyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const family = await getFamily(slug);
  if (!family) notFound();
  let items: Product[] = [], error = false;
  try { items = (await getProducts(new URLSearchParams({ family: slug, page_size: "100", sort: "featured" }))).items; } catch { error = true; }
  const groups = new Set(items.map(item => item.variety_group).filter(Boolean)).size;
  const facts: [string, string | number][] = [["Varieties", family.variety_count], ...(groups > 1 ? [["Types", groups] as [string, number]] : []), ["In stock", family.available_variety_count], ["Pack sizes", family.pack_size_count], ...(family.brand_count > 1 ? [["Brands", family.brand_count] as [string, number]] : [])];
  return <><main id="main-content" className="container family-range-page">
    <nav className="family-breadcrumb" aria-label="Breadcrumb"><Link href="/shop">Shop</Link><span aria-hidden="true">/</span><Link href="/families">Product families</Link><span aria-hidden="true">/</span><span aria-current="page">{family.name}</span></nav>
    <header className="family-hero">
      <div>
        <p className="eyebrow">PRODUCT FAMILY</p>
        <h1>{family.name}</h1>
        {family.local_name && <p className="family-hero-local" lang="ta">{family.local_name}</p>}
        <p className="family-hero-intro">{family.introduction}</p>
        <dl className="family-hero-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </div>
      <img src={family.image_url || "/food/placeholder.svg"} alt={family.image_alt || family.name} width="640" height="480" />
    </header>
    {error ? <div className="family-empty" role="alert"><h2>We couldn’t load this range</h2><p>Please try again shortly, or explore the catalog.</p><Link className="button" href="/products">Browse products</Link></div>
      : items.length ? <FamilyRange family={family} items={items} />
        : <div className="family-empty"><h2>New varieties are on their way</h2><p>Explore our other product families in the meantime.</p><Link className="button" href="/families">All product families</Link></div>}
  </main><Footer /></>;
}
