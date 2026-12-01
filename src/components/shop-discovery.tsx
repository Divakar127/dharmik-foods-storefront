import { ProductRail } from "./product-rail";
import Link from "next/link";
import { HeroCarousel } from "./hero-carousel";
import { Newsletter } from "./newsletter";
import { LegacyShopLink } from "./legacy-shop-link";
import { getHomepage, getProducts } from "../lib/api";
import { categories, collections } from "../shared/catalog";
import { Footer } from "./shell";
import { ProductCard } from "./product-card";
import { Icon } from "./icons";

const categoryArt = ["ragi", "almonds", "coconut", "tea"];
const collectionCopy = ["Simple ingredients for everyday meals", "Explore foods with sugar in mind", "Water and your daily drink ritual", "Add more variety to your plate", "Compare ingredients and nutrition with care"];
export async function ShopDiscovery() {
  const [homeResult, sugarResult, featuredResult] = await Promise.allSettled([getHomepage(), getProducts(new URLSearchParams({collection:"Diabetes-Friendly Picks",page_size:"4"})), getProducts(new URLSearchParams({page_size:"12"}))]);
  const home = homeResult.status === "fulfilled" ? homeResult.value : {version:1,interval_seconds:8,slides:[{id:"everyday",title:"Real ingredients. Better everyday food choices.",description:"Traditional staples and thoughtful choices for your everyday pantry.",image_url:"/campaigns/promo-v3/everyday.webp",alt:"Everyday food. Rooted in tradition. Shop the pantry — illustrative idli, sambar and chutney",href:"/products#catalog",link_label:"Explore the range",enabled:true}]};
  const sugarProducts = sugarResult.status === "fulfilled" ? sugarResult.value.items : [];
  const link = (values: Record<string,string>) => `/products?${new URLSearchParams(values)}#catalog`;
  return <><LegacyShopLink/><main id="main-content" className="container home-main shop-discovery">
    <HeroCarousel content={home}/>
    <><section className="benefit-strip" aria-label="Food information"><div><Icon name="grain" size={24}/><span><strong>Everyday food essentials</strong><small>From grains to your daily drinks</small></span></div><div><Icon name="shield" size={24}/><span><strong>Ingredient transparency</strong><small>See what goes into your food</small></span></div><div><Icon name="leaf" size={24}/><span><strong>Choose for your routine</strong><small>Browse by category and lifestyle</small></span></div><div><Icon name="check" size={24}/><span><strong>Details that matter</strong><small>Allergens, nutrition & storage</small></span></div></section><section className="category-section" id="categories"><div className="section-heading"><div><p className="eyebrow">FIND YOUR EVERYDAY</p><h2>Shop by category</h2></div><Link className="text-link" href="/products#catalog">Browse all products <Icon name="arrow" size={17}/></Link></div><div className="category-grid">{categories.map((c, i) => <Link href={link({ category: c })} className="category-tile" key={c}><img src={i === 4 ? "/campaigns/pottery.webp" : `/food/photos/${categoryArt[i]}.webp`} alt=""/><div><h3>{c}</h3><span>Explore category <Icon name="arrow" size={15}/></span></div></Link>)}</div></section></>
    {featuredResult.status === "fulfilled" && <ProductRail products={featuredResult.value.items}/>}
    <section className="sugar-home-section"><div className="section-heading"><div><p className="eyebrow">SHOP WITH BLOOD SUGAR IN MIND</p><h2>Diabetes-Friendly Picks</h2><p>A place to compare ingredients and nutrition. No blanket diabetes or low-GI claims.</p></div><Link className="text-link" href="/sugar-smart">Explore the collection →</Link></div><div className="products">{sugarProducts.map(p => <ProductCard key={p.id} product={p}/>)}</div></section>
    <section id="collections" className="lifestyle-section"><div className="section-heading"><div><p className="eyebrow">FOOD THAT FITS YOUR LIFE</p><h2>Shop by lifestyle</h2></div><p>Start with what matters to you.</p></div><div className="lifestyle-grid">{collections.map((c, i) => <Link href={c === "Diabetes-Friendly Picks" ? "/sugar-smart" : link({ collection: c, category: "", q: "" })} className={`lifestyle-card lifestyle-${i}`} key={c}><span className="lifestyle-icon"><Icon name={(["grain", "seed", "bottle", "leaf", "shield"] as const)[i]} size={29}/></span><h3>{c}</h3><p>{collectionCopy[i]}</p><span className="lifestyle-link">Explore foods <Icon name="arrow" size={17}/></span></Link>)}</div></section>
    <section className="food-guide" id="food-guide"><div><p className="eyebrow">KNOW WHAT YOU’RE CHOOSING</p><h2>The details behind<br/>your daily essentials.</h2><p>Food shopping should feel straightforward. We put the useful information right on the product page.</p><Link href="/products#catalog" className="text-link">Explore our food <Icon name="arrow" size={17}/></Link></div><div className="guide-grid"><article><Icon name="grain"/><h3>Ingredients</h3><p>A clear list of what’s inside.</p></article><article><Icon name="shield"/><h3>Allergens</h3><p>Information to check before you choose.</p></article><article><Icon name="leaf"/><h3>Nutrition</h3><p>Protein, fibre and total sugars.</p></article><article><Icon name="jar"/><h3>Storage</h3><p>How to care for your pantry staples.</p></article></div></section>
    <div id="newsletter"><Newsletter/></div>
  </main><Footer/></>;
}
