import { DetailVarieties, PackCards } from "../../../components/variety-picker";
import { VarietyNeighbours, VarietyProfile, VarietyRibbon } from "../../../components/variety-detail";
import type { Product } from "../../../shared/catalog";
import Link from "next/link";
import { ProductGallery } from "../../../components/product-gallery";
import { SaveButton } from "../../../components/saved";
import { notFound } from "next/navigation";
import { getCombos,getProduct,getFamily,getProducts } from "../../../lib/api";
import { Footer } from "../../../components/shell";
import { canOptimize } from "../../../shared/image-folders";
import { absoluteUrl, defaultShareImage, siteName } from "../../../lib/site";
import type { Metadata } from "next";
import { ProductGuideSection } from "../../../components/product-guide";
import { ProductHighlights, HighlightStrip } from "../../../components/product-highlights";
import { carePoints, describe, goodPoints } from "../../../shared/product-highlights";
import { ComboSection } from "../../../components/combos";
import { RestockAlert } from "../../../components/restock-alert";
import { ScanArrival } from "../../../components/scan-arrival";
import { TrackProductView } from "../../../components/visitor-tracking";
import { MobileBuyBar, ProductPurchase } from "../../../components/product-purchase";
import { ProductReviews, RatingBadge } from "../../../components/product-reviews";
import { Recommendations } from "../../../components/growth";
import { imageFor, money, isFoodCategory } from "../../../shared/catalog";
import { unitPrice } from "../../../shared/unit-price";
import { packLabel } from "../../../shared/variety";
import { comparePath } from "../../../shared/compare";
import { Icon } from "../../../components/icons";
// Rendered per request; public catalog reads are cached in lib/api (force-dynamic would bypass that cache).
export const revalidate = 0;
function summary(product: Product) {
  const text = (product.description || "").replace(/\s+/g, " ").trim();
  const base = text || `${product.name}${product.pack_size ? `, ${product.pack_size}` : ""} from Dharmik Foods.`;
  return base.length > 160 ? `${base.slice(0, 157).trimEnd()}…` : base;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id).catch(() => null);
  if (!product) return { title: "Product | Dharmik Foods" };
  const title = `${product.name}${product.pack_size ? ` (${product.pack_size})` : ""} | Dharmik Foods`;
  const description = summary(product);
  const image = canOptimize(imageFor(product)) || /^https:/i.test(imageFor(product)) ? [{ url: absoluteUrl(imageFor(product)), alt: product.name }] : undefined;
  return { title, description, alternates: { canonical: `/products/${product.id}` },
    openGraph: { type: "website", siteName, locale: "en_IN", title, description, url: `/products/${product.id}`, images: image || [defaultShareImage] } };
}

// Lets search engines and ad platforms show price and availability (schema.org Product).
function productJsonLd(product: Product) {
  return JSON.stringify({
    "@context": "https://schema.org", "@type": "Product", name: product.name, description: summary(product),
    sku: product.sku, image: absoluteUrl(imageFor(product)), brand: { "@type": "Brand", name: product.brand || siteName },
    offers: { "@type": "Offer", url: absoluteUrl(`/products/${product.id}`), price: Number(product.price).toFixed(2), priceCurrency: product.currency || "INR",
      availability: product.available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", itemCondition: "https://schema.org/NewCondition" },
    ...(product.rating_count && product.rating_average ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating_average, reviewCount: product.rating_count, bestRating: 5, worstRating: 1 } } : {}),
  }).replace(/</g, "\\u003c");
}

export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();
  // The family and its sibling varieties only depend on the product, so load them together.
  const allCombos = getCombos();
  const [familyResult, siblingResult] = product.family_slug ? await Promise.all([
    getFamily(product.family_slug).catch(() => null),
    getProducts(new URLSearchParams({ family: product.family_slug, page_size: "100", sort: "featured" })).then(page => page.items).catch(() => [] as Product[]),
  ]) : [null, [] as Product[]];
  const family = familyResult;
  const siblings: Product[] = family ? siblingResult : [];
  const combos = (await allCombos).filter(combo => combo.items.some(item => item.product_id === product.id));
  const food = isFoodCategory(product.category);
  const tags = family ? [...new Set([product.preparation, product.variety_group, product.brand].filter((tag): tag is string => !!tag))] : [];
  const saving = product.compare_at_price && Number(product.compare_at_price) > Number(product.price) ? Math.round((1 - Number(product.price) / Number(product.compare_at_price)) * 100) : 0;
  const rate = unitPrice(product);
  const good = goodPoints(product), care = carePoints(product), text = describe(product);
  // A short taste line leads when there is one; what it is then moves into the details table.
  const lead = product.taste_notes || text.about;
  const facts = [
    ["What it is", lead === text.about ? "" : text.about], ["How to use", text.use], ["Pack", text.pack],
    [food ? "Ingredients" : "Composition", product.ingredients],
    [food ? "Allergen information" : "Safety & care", product.allergens],
    ["Origin", product.origin], ["Storage", product.storage], ["Best before", product.best_before],
  ].filter(([, value]) => value);
  const nutrition = ([["Carbohydrate", product.carbohydrate_g], ["Protein", product.protein_g], ["Dietary fibre", product.fibre_g], ["Total sugars", product.sugar_g]] as const).filter(([, value]) => value != null);

  return <>
    <ScanArrival product={product.id} />
    <TrackProductView item={{ id: product.id, name: product.name, price: product.price }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: productJsonLd(product) }} />
    <main id="main-content" className="container detail">
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href={`/products?category=${encodeURIComponent(product.category)}#catalog`}>{product.category}</Link> / {family && <><Link href={`/families/${family.slug}`}>{family.name}</Link> / </>}<span>{product.name}</span></nav>
      {family && <VarietyRibbon family={family} siblings={siblings} current={product} />}
      <div className="product-layout">
        <ProductGallery key={product.id} name={product.name} cover={imageFor(product)} images={product.gallery_images} credit={product.image_credit} source={product.image_source} />
        <section className="product-buy">
          {tags.length > 0 ? <p className="variety-tags">{tags.map(tag => <span key={tag}>{tag}</span>)}</p> : <p className="eyebrow">{product.collection}</p>}
          <div className="product-heading"><h1>{product.name}</h1><SaveButton id={product.id} name={product.name} /></div>
          {product.rating_count ? <a href="#reviews" className="detail-rating"><RatingBadge average={product.rating_average} count={product.rating_count} /></a> : null}
          {lead && <p className="product-lead">{lead}</p>}
          <HighlightStrip good={good} care={care} />
          <div className="buy-panel">
          <div className="product-price">
            <strong>{money(product.price)}</strong>
            {saving > 0 && <><del>{money(product.compare_at_price!)}</del><span className="product-saving">Save {saving}%</span></>}
            <span className={`buy-stock${product.available ? "" : " is-out"}`}>{product.available ? "In stock" : "Sold out"}</span>
            <small>{packLabel(product.pack_size)}{rate && ` · ${rate}`} · including applicable taxes</small>
          </div>
          {product.family_slug ? <PackCards product={product} /> : <DetailVarieties product={product} />}
          {product.available ? <ProductPurchase id={product.id} name={product.name} available stock={product.stock} /> : <RestockAlert id={product.id} />}
          <ul className="buy-links">{siblings.length > 1 && <li><Link href={comparePath([product.id])}><Icon name="grid" size={17} />Compare with another product</Link></li>}<li><Link href="/shipping-policy"><Icon name="truck" size={17} />Delivery areas and charges</Link></li><li><Link href="/refund-policy"><Icon name="shield" size={17} />Returns and refunds</Link></li></ul>
          </div>
          <ProductHighlights good={good} care={care} food={food} />
          {family && <VarietyProfile product={product} family={family} />}
          <div className="product-facts">
            <h2>Product details</h2>
            <dl className="food-facts">{facts.map(([title, value]) => <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}<div><dt>SKU</dt><dd>{product.sku}</dd></div></dl>
            {food && <div className="gi-information">{product.glycemic_index != null ? <p>Reported glycaemic index: <strong>{product.glycemic_index}</strong> · <a href={product.glycemic_source} target="_blank" rel="noopener noreferrer">Product evidence ↗</a></p> : <p>Product-specific GI data not supplied. Check carbohydrate and portion information before choosing.</p>}</div>}
          </div>
        </section>
      </div>
      {family && <VarietyNeighbours family={family} siblings={siblings} current={product} />}
      {food && nutrition.length > 0 && <section className="nutrition"><div><p className="eyebrow">KNOW YOUR FOOD</p><h2>Nutrition at a glance.</h2><p>{product.nutrition_basis} · Illustrative values. Verify against the pack.</p></div><dl>{nutrition.map(([title, value]) => <div key={title}><dt>{title}</dt><dd>{value} g</dd></div>)}</dl></section>}
      <ProductGuideSection product={product} />
      <ComboSection combos={combos} title="Save by buying together" />
      <Recommendations productId={product.id} />
      <ProductReviews productId={product.id} />
      <div className="detail-actions"><Link className="button" href="/products#catalog">Browse more products →</Link></div>
      {food && <p className="muted detail-disclaimer">Dietary collections help you browse. Individual nutritional needs vary; always check the label and your own dietary requirements.</p>}
    </main>
    <MobileBuyBar id={product.id} name={product.name} price={money(product.price)} pack={packLabel(product.pack_size)} available={product.available} stock={product.stock} />
    <Footer />
  </>;
}
