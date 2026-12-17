import Link from "next/link";
import { Footer } from "../../components/shell";
import { Icon } from "../../components/icons";
import { DepartmentBrowser, RangeStories } from "../../components/department-browser";
import { VarietySpotlight } from "../../components/variety-spotlight";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "../business-home.css";
import "../about/about-story.css";
import "../story-pages.css";
import "./range.css";

// Rendered per request; public catalog reads are cached in lib/api (force-dynamic would bypass that cache).
export const revalidate = 0;
export const metadata = { alternates: { canonical: "/range" }, title: "Our Range | Dharmik Foods", description: "Explore Dharmik’s fresh produce, pantry staples, wellness, beauty and household departments, with varieties to suit your everyday needs." };

export default function RangePage() {
 return <><main id="main-content" className="business-home about-business story-page">
  <section className="range-top container" aria-labelledby="range-title">
   <nav className="about-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Our range</span></nav>
   <div className="range-top-head">
    <div><h1 id="range-title">Shop by department</h1><p>Fresh food, pantry staples, health, beauty and home essentials. Pick a department to start.</p></div>
    <Link className="range-top-cta" href="/products">All products <Icon name="arrow" size={16}/></Link>
   </div>
   <DepartmentBrowser/>
  </section>
  <VarietySpotlight contained/>
  <section className="story-page-stories container" aria-labelledby="range-stories-title"><div className="intro-section-head"><p className="eyebrow">FOR YOUR EVERYDAY</p><h2 id="range-stories-title">From your kitchen to your daily care.</h2></div><RangeStories/></section>
  <section className="story-page-next container"><div><h2>The experience behind the shelves.</h2><p>Get to know our founder and the journey that brought us here.</p></div><Link className="button" href="/journey">Our journey <Icon name="arrow" size={16}/></Link></section>
 </main><Footer/></>;
}
