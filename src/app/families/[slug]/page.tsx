import Link from "next/link";
import { notFound } from "next/navigation";
import { getFamily, getProducts } from "../../../lib/api";
import { ScanArrival } from "../../../components/scan-arrival";
import { FamilyRange } from "../../../components/family-range";
import { FamilyHeroMedia } from "../../../components/family-hero";
import { Icon } from "../../../components/icons";
import { StoreProblem } from "../../../components/store-problem";
import { displayFor } from "../../../shared/families";
import { anchorId, resolveLens } from "../../../shared/variety";
import { Footer } from "../../../components/shell";
import { absoluteUrl, defaultShareImage, siteName } from "../../../lib/site";
import { money, type Product } from "../../../shared/catalog";
// Rendered per request; public catalog reads are cached in lib/api (force-dynamic would bypass that cache).
export const revalidate = 0;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const family = await getFamily((await params).slug).catch(() => null);
  if (!family) return { title: "Product family | Dharmik Foods" };
  const title = `${family.name}: ${family.variety_count} varieties | Dharmik Foods`;
  const image = family.image_url && !/\.svg$/i.test(family.image_url) ? [{ url: absoluteUrl(family.image_url), alt: family.image_alt || family.name }] : [defaultShareImage];
  return { title, description: family.introduction, alternates: { canonical: `/families/${family.slug}` },
    openGraph: { type: "website", siteName, locale: "en_IN", title, description: family.introduction, url: `/families/${family.slug}`, images: image } };
}

export default async function FamilyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const family = await getFamily(slug);
  if (!family) notFound();
  let items: Product[] = [], error = false;
  try { items = (await getProducts(new URLSearchParams({ family: slug, page_size: "100", sort: "featured" }))).items; } catch { error = true; }
  const groupCounts = [...items.reduce((map, item) => item.variety_group ? map.set(item.variety_group, (map.get(item.variety_group) || 0) + 1) : map, new Map<string, number>())];
  const prices = items.flatMap(item => (item.variants?.length ? item.variants : [item]).map(pack => Number(pack.price))).filter(price => price > 0);
  const from = prices.length ? money(String(Math.min(...prices))) : "";
  const lens = resolveLens(family.lens, displayFor(family), items);
  const facts: [string, string | number][] = [["Varieties", family.variety_count], ...(groupCounts.length > 1 ? [["Types", groupCounts.length] as [string, number]] : []), ["In stock", family.available_variety_count], ["Pack sizes", family.pack_size_count], ...(family.brand_count > 1 ? [["Brands", family.brand_count] as [string, number]] : []), ...(from ? [["From", from] as [string, string]] : [])];
  const tint = family.swatches?.[Math.floor((family.swatches.length - 1) / 2)] || "#c9b99a";
  return <><ScanArrival shelf={{ name: family.name, path: `/families/${family.slug}` }}/><main id="main-content" className="container family-range-page">
    <nav className="family-breadcrumb" aria-label="Breadcrumb"><Link href="/shop">Shop</Link><span aria-hidden="true">/</span><Link href="/families">Product families</Link><span aria-hidden="true">/</span><span aria-current="page">{family.name}</span></nav>
    <header className="fh" style={{ ["--fh-tint" as string]: tint }}>
      <div className="fh-copy">
        <p className="eyebrow">PRODUCT FAMILY · {family.category.toLocaleUpperCase()}</p>
        <h1>{family.name}</h1>
        {family.local_name && <p className="fh-local" lang="ta">{family.local_name}</p>}
        <p className="fh-intro">{family.introduction}</p>
        {groupCounts.length > 1 && <nav className="fh-groups" aria-label="Types in this range">{groupCounts.map(([group, count]) => <a key={group} href={lens === "tabs" ? "#varieties" : `#group-${anchorId(group)}`}>{group}<small>{count}</small></a>)}</nav>}
        <dl className="fh-stats">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        {!error && items.length > 0 && <div className="fh-actions"><a className="button" href="#compare">Compare varieties <Icon name="arrow" size={16} /></a><a className="text-link" href="#varieties">Browse all {family.sku_count} packs <Icon name="arrow" size={16} /></a></div>}
      </div>
      <FamilyHeroMedia family={family} />
    </header>
    {error ? <StoreProblem heading="h2" title="We can’t load these varieties right now"/>
      : items.length ? <FamilyRange family={family} items={items} />
        : <div className="family-empty"><h2>New varieties are on their way</h2><p>Explore our other product families in the meantime.</p><Link className="button" href="/families">All product families</Link></div>}
  </main><Footer /></>;
}
