import { DetailVarieties, PackCards } from "../../../components/variety-picker";
import { VarietyNeighbours, VarietyProfile, VarietyRibbon } from "../../../components/variety-detail";
import type { Product } from "../../../shared/catalog";
import Link from "next/link";
import { ProductGallery } from "../../../components/product-gallery";
import { AddToCart } from "../../../components/commerce";
import { SaveButton } from "../../../components/saved";
import { notFound } from "next/navigation";
import { getCombos,getProduct,getFamily,getProducts } from "../../../lib/api";
import { Footer } from "../../../components/shell";
import { canOptimize } from "../../../components/optimized-image";
import { absoluteUrl, defaultShareImage, siteName } from "../../../lib/site";
import type { Metadata } from "next";
import { ComboSection } from "../../../components/combos";
import { RestockAlert } from "../../../components/restock-alert";
import { TrackProductView } from "../../../components/visitor-tracking";
import { MobileBuyBar } from "../../../components/mobile-buy-bar";
import { ProductReviews, RatingBadge } from "../../../components/product-reviews";
import { Recommendations } from "../../../components/growth";
import { imageFor, money, isFoodCategory } from "../../../shared/catalog";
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
  return <><TrackProductView item={{ id: product.id, name: product.name, price: product.price }}/><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: productJsonLd(product) }}/><main id="main-content" className="container detail"><nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href={`/products?category=${encodeURIComponent(product.category)}#catalog`}>{product.category}</Link> / {family&&<><Link href={`/families/${family.slug}`}>{family.name}</Link> / </>}<span>{product.name}</span></nav>{family&&<VarietyRibbon family={family} siblings={siblings} current={product}/>}<div className="detail-grid"><ProductGallery name={product.name} cover={imageFor(product)} images={product.gallery_images} credit={product.image_credit} source={product.image_source}/><section>{family?<p className="variety-tags">{[product.preparation,product.variety_group,product.brand].filter((tag,index,all):tag is string=>!!tag&&all.indexOf(tag)===index).map(tag=><span key={tag}>{tag}</span>)}</p>:<><span className="product-brand">DHARMIK FOODS</span><p className="eyebrow">{product.collection}</p></>}<h1>{product.name}</h1>{product.rating_count ? <a href="#reviews" className="detail-rating"><RatingBadge average={product.rating_average} count={product.rating_count}/></a> : null}<p className="muted">{product.pack_size} · SKU: {product.sku}</p><p className="detail-price">{money(product.price)} {product.compare_at_price && Number(product.compare_at_price)>Number(product.price) && <del className="detail-original-price">{money(product.compare_at_price)}</del>} <small>including applicable taxes</small></p><p><span className={`availability ${product.available ? "" : "stock-out"}`}>{product.available ? "In stock" : "Currently unavailable"}</span></p><p className="description">{product.description}</p>{family&&<VarietyProfile product={product} family={family}/>}{product.family_slug?<PackCards product={product}/>:<DetailVarieties product={product}/>}<dl className="food-facts"><div><dt>{!isFoodCategory(product.category) ? "Composition" : "Ingredients"}</dt><dd>{product.ingredients}</dd></div><div><dt>{!isFoodCategory(product.category) ? "Safety & care" : "Allergen information"}</dt><dd>{product.allergens}</dd></div><div><dt>Origin</dt><dd>{product.origin}</dd></div><div><dt>Storage</dt><dd>{product.storage}</dd></div>{product.best_before && <div><dt>Best before</dt><dd>{product.best_before}</dd></div>}</dl><p className="detail-notice">Review product details and availability before adding to your cart.</p><div className="gi-information">{isFoodCategory(product.category) && (product.glycemic_index != null ? <p>Reported glycaemic index: <strong>{product.glycemic_index}</strong> · <a href={product.glycemic_source} target="_blank" rel="noopener noreferrer">Product evidence ↗</a></p> : <p>Product-specific GI data not supplied. Check carbohydrate and portion information before choosing.</p>)}</div>{product.available ? <AddToCart id={product.id} available detailed/> : <RestockAlert id={product.id}/>}<div className="detail-actions"><Link className="button" href="/products#catalog">Browse more products →</Link><SaveButton id={product.id} name={product.name} detailed/></div></section></div>{family&&<VarietyNeighbours family={family} siblings={siblings} current={product}/>}{isFoodCategory(product.category) && <section className="nutrition"><div><p className="eyebrow">KNOW YOUR FOOD</p><h2>Nutrition at a glance.</h2><p>{product.nutrition_basis} · Illustrative values. Verify against the pack.</p></div><dl>{product.carbohydrate_g != null && <div><dt>Carbohydrate</dt><dd>{product.carbohydrate_g} g</dd></div>}<div><dt>Protein</dt><dd>{product.protein_g} g</dd></div><div><dt>Dietary fibre</dt><dd>{product.fibre_g} g</dd></div><div><dt>Total sugars</dt><dd>{product.sugar_g} g</dd></div></dl></section>}<ComboSection combos={combos} title="Save by buying together"/><Recommendations productId={product.id}/><ProductReviews productId={product.id}/>{isFoodCategory(product.category) && <p className="muted detail-disclaimer">Dietary collections help you browse. Individual nutritional needs vary; always check the label and your own dietary requirements.</p>}</main><MobileBuyBar id={product.id} name={product.name} price={money(product.price)} pack={product.pack_size} available={product.available} stock={product.stock}/><Footer/></>;
}
