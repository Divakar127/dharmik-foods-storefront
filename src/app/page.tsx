import { VarietySpotlight } from "../components/variety-spotlight";
import { ProductRail } from "../components/product-rail";
import { ComboSection } from "../components/combos";
import { getCombos, getFamilies, getProducts } from "../lib/api";
import Link from "next/link";
import { redirect } from "next/navigation";
import { catalogDestination, hasCatalogQuery } from "../shared/catalog-navigation";
import { Footer } from "../components/shell";
import { DeliveryPicker } from "../components/delivery-picker";
import { LegacyHomeLink } from "../components/legacy-home-link";
import { Icon } from "../components/icons";
import { pantryValues, homeFaqs, storySources } from "../shared/business-story";
import { DepartmentBrowser } from "../components/department-browser";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "./business-home.css";
import { OptimizedImage } from "../components/optimized-image";
// Rendered per request; public catalog reads are cached in lib/api (force-dynamic would bypass that cache).
export const revalidate = 0;
export const metadata = { alternates: { canonical: "/" } };
type Params = Record<string, string | string[] | undefined>;
export default async function Home({ searchParams }: { searchParams: Promise<Params> }) {
 const params=await searchParams;
 if(hasCatalogQuery(params)) redirect(catalogDestination(params));
 const [featured,families,combos] = await Promise.all([getProducts(new URLSearchParams({page_size:"12"})).catch(() => null),getFamilies().then(result=>result.items).catch(()=>[]),getCombos()]);
 const year=process.env.BUSINESS_FOUNDED_YEAR||"";
 const founded=/^\d{4}$/.test(year)&&Number(year)>=1800&&Number(year)<=new Date().getFullYear()?year:"";
 const history=process.env.BUSINESS_HISTORY||"Dharmik Foods carries forward T. Thanushgaran’s experience building Shri Kannan Departmental Store. His retail journey began with Sangeetha Shopping Center in Erode in 1977, followed by Shri Kannan Departmental Store in 1999.";
 return <><LegacyHomeLink/><main id="main-content" className="business-home">
  <section className="intro-opening" aria-labelledby="intro-title">
   <div className="container intro-copy" data-enter><p className="eyebrow">FROM A LIFETIME IN GROCERIES. FOR THE KITCHENS WE CALL HOME.</p><h1 id="intro-title">The foods we grew up with.<br/>The traditions we carry home.</h1><p>Traditional grains, familiar ingredients and the comfort of home cooking.<br className="intro-desktop-break"/> From the founder of Shri Kannan Departmental Store, a new chapter with Dharmik Foods.</p><div className="intro-actions"><Link className="button" href="/shop">Shop our range <span aria-hidden="true">→</span></Link><a className="intro-story-link" href="#our-story">Discover our story <span aria-hidden="true">↓</span></a></div></div>
  </section>
  {families.length>0&&<nav className="mobile-ranges container" aria-labelledby="mobile-ranges-title"><h2 id="mobile-ranges-title">Shop by range</h2><ul>{families.slice(0,7).map(family=><li key={family.slug}><Link href={`/families/${family.slug}`}><OptimizedImage src={family.image_url||"/food/placeholder.svg"} alt="" width={66} height={66} sizes="66px" quality={75} loading="lazy"/><span>{family.name}</span></Link></li>)}<li><Link href="/menu"><span className="mobile-ranges-more" aria-hidden="true"><Icon name="grid" size={24}/></span><span>All departments</span></Link></li></ul></nav>}
  <section id="our-story" className="intro-story-band"><div className="intro-story container" aria-labelledby="story-title">
   <div className="intro-story-copy"><p className="eyebrow">THE PEOPLE BEHIND OUR PANTRY{founded?` · EST. ${founded}`:""}</p><h2 id="story-title">A familiar name.<br/>A lifetime of experience.</h2><p>{history}</p><p>Kannan is a chapter of our founder’s past. Dharmik Foods is his next: bringing decades of grocery experience to the ingredients and kitchen traditions we cherish.</p><div className="intro-milestone"><strong>1977</strong><span>The beginning of our founder’s retail journey</span></div><Link className="text-link" href="/about">Read our full story <span aria-hidden="true">→</span></Link></div>
   <div className="intro-story-photo"><OptimizedImage src="/brand/owner-thanushgaran.jpg" width={1155} height={727} alt="T. Thanushgaran, owner of Dharmik Foods, seated at his desk" sizes="(max-width: 900px) 100vw, 640px" quality={75} fetchPriority="high" loading="eager"/></div>
  </div></section>
  <VarietySpotlight contained/>
  <section id="range" className="intro-range container" aria-labelledby="range-title"><div className="intro-section-head"><p className="eyebrow">OUR DEPARTMENTS</p><h2 id="range-title">Explore our range.</h2><p>Fresh produce, food, personal care, beauty and home essentials.</p></div><DepartmentBrowser compact/><div className="intro-range-action"><Link className="button" href="/shop#categories">Explore all departments <Icon name="arrow" size={16}/></Link></div><div id="delivery" className="intro-delivery"><div><p className="eyebrow">DELIVERY</p><h3>Your pantry, a little closer.</h3><p>Check delivery to your area before you shop.</p></div><DeliveryPicker/></div></section>
 {featured && <div className="container home-product-rail"><ProductRail products={featured.items}/></div>}
 {combos.length>0 && <div className="container"><ComboSection combos={combos} title="Packs that cost less together"/></div>}
 <section id="our-values" className="intro-values"><div className="container"><div className="intro-section-head"><p className="eyebrow">WHAT MATTERS TO US</p><h2>Good choices begin with the everyday.</h2><p>The ingredients we choose, the information we share and the traditions we keep in our kitchens.</p></div><div className="intro-values-grid">{pantryValues.map(value=><article key={value.title}><span className="intro-value-icon"><Icon name={value.icon} size={28}/></span><h3>{value.title}</h3><p>{value.text}</p></article>)}</div><Link className="text-link" href="/about#purpose">Get to know Dharmik Foods <Icon name="arrow" size={16}/></Link></div></section>
 <section className="intro-editorial container" aria-labelledby="editorial-title"><div className="intro-section-head"><p className="eyebrow">FROM THE RETAIL ARCHIVES</p><h2 id="editorial-title">The experience behind our story.</h2><p>Published conversations with our founder, from his years building Shri Kannan.</p></div><div className="intro-editorial-grid"><a href={storySources.profile} target="_blank" rel="noopener noreferrer"><OptimizedImage src="/brand/owner-thanushgaran.jpg" alt="T. Thanushgaran in his office during his Shri Kannan retail years" width={1155} height={727} sizes="(max-width: 900px) 100vw, 660px" quality={75} loading="lazy"/><div><p className="eyebrow">PROGRESSIVE GROCER · DECEMBER 2018</p><h3>A business built around its customers</h3><span>Read the profile <Icon name="arrow" size={16}/></span></div></a><a href={storySources.interview} target="_blank" rel="noopener noreferrer"><OptimizedImage src="/brand/retail-aisle.jpg" alt="Archival photograph of the aisles inside Shri Kannan Departmental Store" width={900} height={450} sizes="(max-width: 900px) 100vw, 660px" quality={75} loading="lazy"/><div><p className="eyebrow">RETAIL4GROWTH · MAY 2019</p><h3>Serving the changing everyday household</h3><span>Read the interview <Icon name="arrow" size={16}/></span></div></a></div></section>
 <section className="intro-faq container" aria-labelledby="faq-title"><div><p className="eyebrow">A LITTLE MORE ABOUT US</p><h2 id="faq-title">Before you fill your pantry.</h2><p>Our story, our range and how to shop with us.</p><Link className="text-link" href="/about">Meet the people behind the pantry <Icon name="arrow" size={16}/></Link></div><div className="intro-faq-list">{homeFaqs.map(faq=><details key={faq.question}><summary>{faq.question}<span aria-hidden="true">+</span></summary><p>{faq.answer}</p></details>)}</div></section>
 </main><Footer/></>;
}
