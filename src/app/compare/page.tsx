import type { Metadata } from "next";
import Link from "next/link";
import { ComparePage, type CompareChoice } from "../../components/compare-page";
import { Footer } from "../../components/shell";
import { getFamily, getProduct, getProducts, getReviews } from "../../lib/api";
import type { Product } from "../../shared/catalog";
import { readCompareIds } from "../../shared/compare";
import { displayFor } from "../../shared/families";
import { varietyName } from "../../shared/variety";
import "./compare.css";
// Rendered per request; public catalog reads are cached in lib/api (force-dynamic would bypass that cache).
export const revalidate = 0;
export const metadata: Metadata = { title: "Compare products | Dharmik Foods", description: "See prices, taste, nutrition and details side by side.", robots: { index: false, follow: true } };

export default async function Compare({ searchParams }: { searchParams: Promise<{ items?: string | string[]; sample?: string }> }) {
  const query = await searchParams;
  const ids = readCompareIds(query.items);
  const [answers, catalogue] = await Promise.all([
    Promise.allSettled(ids.map(id => getProduct(String(id)))),
    getProducts(new URLSearchParams({ page_size: "100", sort: "featured" })).then(page => page.items).catch(() => [] as Product[]),
  ]);
  // If one product is slow to answer, the copy in the catalogue list is just as good. Only a real gap shows the error page.
  const found = answers.map((answer, index) => {
    if (answer.status === "fulfilled") return answer.value;
    const listed = catalogue.flatMap(item => (item.variants?.length ? item.variants : [item]).map(pack => ({ ...item, ...pack, variants: item.variants }))).find(item => item.id === ids[index]);
    if (!listed) throw answer.reason;
    return listed;
  });
  // Two packs of one variety are the same food, so only the first is kept.
  let products = found.filter((product): product is Product => !!product).filter((product, index, all) => all.findIndex(other => (other.variant_group || other.id) === (product.variant_group || product.id)) === index);
  const slug = products[0]?.family_slug, sameRange = !!slug && products.every(product => product.family_slug === slug);
  const [family, loaded] = await Promise.all([sameRange ? getFamily(slug).catch(() => null) : null, Promise.all(products.map(product => getReviews(product.id)))]);
  let reviews = loaded, sample = false;
  if (process.env.NODE_ENV !== "production" && query.sample) {
    const stand = await import("./sample-guide");
    products = products.map(stand.withSampleGuide); reviews = products.map(stand.sampleReviews); sample = true;
  }
  const choices: CompareChoice[] = catalogue.map(item => ({ id: item.id, name: varietyName(item), group: item.family_name || item.category, key: item.variant_group || String(item.id) }));
  if (slug) { const own = catalogue.find(item => item.family_slug === slug)?.family_name; if (own) choices.sort((a, b) => Number(b.group === own) - Number(a.group === own)); }
  return <><main id="main-content" className="container cp">
    <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / {family && <><Link href={`/families/${family.slug}`}>{family.name}</Link> / </>}<span>Compare</span></nav>
    <ComparePage key={products.map(product => product.id).join()} initial={products} reviews={reviews} choices={choices} display={family ? displayFor(family) : null} sample={sample} />
  </main><Footer /></>;
}
