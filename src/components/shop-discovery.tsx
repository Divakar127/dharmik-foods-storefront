import type { CSSProperties } from "react";
import { VarietySpotlight } from "./variety-spotlight";
import { ProductRail } from "./product-rail";
import Link from "next/link";
import { HeroCarousel } from "./hero-carousel";
import { Newsletter } from "./newsletter";
import { LegacyShopLink } from "./legacy-shop-link";
import { getHomepage, getProducts } from "../lib/api";
import { collections } from "../shared/catalog";
import { Footer } from "./shell";
import { ProductCard } from "./product-card";
import { DepartmentBrowser, RangeStories } from "./department-browser";
import { Icon } from "./icons";
import { OptimizedImage } from "./optimized-image";

const lifestylePhotos = ["/food/photos/traditional-meal.webp", "/food/photos/oats.webp", "/food/photos/water.webp", "/food/photos/ragi.webp", "/food/photos/chia.webp"];
const collectionCopy = ["Simple ingredients for everyday meals", "Explore foods with sugar in mind", "Water and your daily drink ritual", "Add more variety to your plate", "Compare ingredients and nutrition with care"];
export async function ShopDiscovery() {
  const [homeResult, sugarResult, featuredResult] = await Promise.allSettled([getHomepage(), getProducts(new URLSearchParams({collection:"Diabetes-Friendly Picks",page_size:"4"})), getProducts(new URLSearchParams({page_size:"12"}))]);
  const home = homeResult.status === "fulfilled" ? homeResult.value : {version:1,interval_seconds:8,slides:[{id:"everyday",title:"Real ingredients. Better everyday food choices.",description:"Traditional staples and thoughtful choices for your everyday pantry.",image_url:"/campaigns/promo-v3/everyday.webp",alt:"Everyday food. Rooted in tradition. Shop the pantry — illustrative idli, sambar and chutney",href:"/products#catalog",link_label:"Explore the range",enabled:true}]};
  const sugarProducts = sugarResult.status === "fulfilled" ? sugarResult.value.items : [];
  // The shelf rail never repeats the diabetes-friendly products shown just below it.
  const sugarIds = new Set(sugarProducts.map(product => product.id));
  const shelfProducts = featuredResult.status === "fulfilled" ? featuredResult.value.items.filter(product => !sugarIds.has(product.id)) : [];
  const link = (values: Record<string,string>) => `/products?${new URLSearchParams(values)}#catalog`;
  return <><LegacyShopLink/><main id="main-content" className="container home-main shop-discovery">
    <HeroCarousel content={home}/>
    <><section className="benefit-strip" aria-label="Food information"><div><Icon name="grain" size={24}/><span><strong>Your everyday essentials</strong><small>Groceries, care and home</small></span></div><div><Icon name="shield" size={24}/><span><strong>Know what you choose</strong><small>Useful product information</small></span></div><div><Icon name="leaf" size={24}/><span><strong>Choose for your routine</strong><small>Find a department or collection</small></span></div><div><Icon name="check" size={24}/><span><strong>Details that matter</strong><small>Composition, care & storage</small></span></div></section><VarietySpotlight/><section className="category-section" id="categories"><div className="section-heading"><div><p className="eyebrow">FIND YOUR EVERYDAY</p><h1>Explore the Dharmik store.</h1><p>Fresh produce, groceries, wellness and care for your everyday.</p></div><Link className="text-link" href="/products#catalog">Browse all products <Icon name="arrow" size={17}/></Link></div><DepartmentBrowser/></section></>
    <section className="range-story-section" aria-labelledby="range-story-title"><div className="section-heading"><div><p className="eyebrow">A LITTLE INSPIRATION</p><h2 id="range-story-title">For your kitchen. For yourself.</h2><p>Everyday ingredients and care, with room to discover something new.</p></div></div><RangeStories/></section>
    {shelfProducts.length > 0 && <ProductRail products={shelfProducts}/>}
    <section className="sugar-home-section"><div className="section-heading"><div><p className="eyebrow">SHOP WITH BLOOD SUGAR IN MIND</p><h2>Diabetes-Friendly Picks</h2><p>A place to compare ingredients and nutrition. No blanket diabetes or low-GI claims.</p></div><Link className="text-link" href="/sugar-smart">Explore the collection →</Link></div><div className="products">{sugarProducts.map(p => <ProductCard key={p.id} product={p}/>)}</div></section>
    <section id="collections" className="lifestyle-section"><div className="section-heading"><div><p className="eyebrow">FOOD THAT FITS YOUR LIFE</p><h2>Shop by lifestyle</h2></div><p>Start with what matters to you.</p></div><div className="lifestyle-grid lifestyle-photo-grid">{collections.filter(c=>c!=="General essentials").map((c, i) => <Link href={c === "Diabetes-Friendly Picks" ? "/sugar-smart" : link({ collection: c, category: "", q: "" })} className={`lifestyle-card lifestyle-photo lifestyle-${i}`} key={c} data-reveal style={{"--i":i} as CSSProperties}><span className="lifestyle-photo-media"><OptimizedImage src={lifestylePhotos[i]} alt="" width={600} height={600} sizes="(max-width: 640px) 100vw, 400px" quality={75} loading="lazy"/></span><span className="lifestyle-photo-copy"><h3>{c}</h3><p>{collectionCopy[i]}</p><span className="lifestyle-link">Explore foods <Icon name="arrow" size={17}/></span></span></Link>)}</div></section>
    <div id="newsletter"><Newsletter/></div>
  </main><Footer/></>;
}
