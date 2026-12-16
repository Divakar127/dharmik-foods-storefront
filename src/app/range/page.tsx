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

// Rendered per request; public catalog reads are cached in lib/api (force-dynamic would bypass that cache).
export const revalidate = 0;
export const metadata = { alternates: { canonical: "/range" }, title: "Our Range | Dharmik Foods", description: "Explore Dharmik’s fresh produce, pantry staples, wellness, beauty and household departments, with varieties to suit your everyday needs." };

export default function RangePage() {
 return <><main id="main-content" className="business-home about-business story-page">
  <header className="story-page-heading container" data-enter><nav className="about-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Our range</span></nav><p className="eyebrow">THE STORE, DEPARTMENT BY DEPARTMENT</p><h1>Everyday needs.<br/>More choices to explore.</h1><p>Fresh food, pantry staples, health, beauty and home essentials. Find your department, then discover the varieties within it.</p><Link className="text-link" href="/products">Shop all products <Icon name="arrow" size={16}/></Link></header>
  <section className="story-page-departments container" aria-labelledby="departments-title"><div className="intro-section-head"><h2 id="departments-title">Find your department.</h2><p>Choose a department to browse its products.</p></div><DepartmentBrowser/></section>
  <VarietySpotlight contained/>
  <section className="story-page-stories container" aria-labelledby="range-stories-title"><div className="intro-section-head"><p className="eyebrow">FOR YOUR EVERYDAY</p><h2 id="range-stories-title">From your kitchen to your daily care.</h2></div><RangeStories/></section>
  <section className="story-page-next container"><div><h2>The experience behind the shelves.</h2><p>Get to know our founder and the journey that brought us here.</p></div><Link className="button" href="/journey">Our journey <Icon name="arrow" size={16}/></Link></section>
 </main><Footer/></>;
}
