import Link from "next/link";
import { Footer } from "../../components/shell";
import { Icon } from "../../components/icons";
import { JourneyStory } from "../../components/journey-story";
import { storySources } from "../../shared/business-story";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "../business-home.css";
import "../about/about-story.css";
import "./journey.css";
import { OptimizedImage } from "../../components/optimized-image";

export const metadata = { alternates: { canonical: "/journey" }, title: "Our Journey | About Dharmik Foods", description: "Follow T. Thanushgaran’s retail journey, from Sangeetha in Erode in 1977 and Shri Kannan to Dharmik Foods today." };

const facts = [
  { value: "1977", label: "First store, Sangeetha Shopping Center, Erode" },
  { value: "1999", label: "Shri Kannan Departmental Store founded" },
  { value: "32", label: "Kannan stores across Tamil Nadu, as reported in 2018" },
  { value: "Today", label: "Dharmik Foods: organic, health & beauty" },
];
const carried = [
  { icon: "heart" as const, title: "Knowing the household", text: "Decades of serving families in Erode, Coimbatore and across Tamil Nadu shaped an understanding of what households need every day." },
  { icon: "grain" as const, title: "Everyday essentials, together", text: "The family-shopping format brought groceries and household essentials under one roof. Dharmik keeps that idea at its core." },
  { icon: "leaf" as const, title: "A new focus on care", text: "The new chapter centres organic products, health essentials and beauty care: what we eat, and how we look after ourselves." },
];
const press = [
  { outlet: "Acuitas retail study", date: "2014", title: "The founder’s early retail journey, from Sangeetha in Erode", href: storySources.earlyJourney },
  { outlet: "Progressive Grocer", date: "December 2018", title: "Shri Kannan Departmental Stores and its 32-store network", href: storySources.profile },
  { outlet: "Retail4Growth", date: "May 2019", title: "Founder interview on health and wellness as priority categories", href: storySources.interview },
  { outlet: "The News Minute", date: "March 2020", title: "A new owner for Coimbatore’s Shri Kannan Departmental Store", href: storySources.transition },
];

export default function JourneyPage() {
  return <><main id="main-content" className="business-home about-business journey-page">
    <header className="jr-hero">
      <div className="container jr-hero-grid">
        <div className="jr-hero-copy" data-enter>
          <nav className="about-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/about">About Us</Link><span aria-hidden="true">/</span><span aria-current="page">Our journey</span></nav>
          <p className="eyebrow">OUR JOURNEY · SINCE 1977</p>
          <h1>Four decades of knowing what families need.</h1>
          <p className="jr-lead">From a single store in Erode to a name Coimbatore came to know, and now a new chapter in organic products, health and beauty.</p>
          <div className="jr-hero-actions"><a className="button" href="#chapter-0">Start the story <Icon name="arrow" size={16} /></a><Link className="text-link" href="/about">Back to About Us <Icon name="arrow" size={16} /></Link></div>
        </div>
        <figure className="jr-portrait">
          <span className="jr-portrait-year" aria-hidden="true">1977</span>
          <OptimizedImage src="/brand/owner-thanushgaran.jpg" width={1155} height={727} alt="T. Thanushgaran, founder of Dharmik Foods, seated at his desk" sizes="(max-width: 900px) 100vw, 640px" quality={75} fetchPriority="high" loading="eager" />
          <figcaption><strong>T. Thanushgaran</strong><span>Founder, Dharmik Foods</span></figcaption>
        </figure>
      </div>
      <ul className="container jr-facts" aria-label="The journey in numbers">{facts.map(fact => <li key={fact.label}><strong>{fact.value}</strong><span>{fact.label}</span></li>)}</ul>
    </header>

    <JourneyStory />

    <section className="jr-carried" aria-labelledby="carried-title">
      <div className="container">
        <div className="jr-section-head"><p className="eyebrow">WHAT CARRIED FORWARD</p><h2 id="carried-title">The businesses changed.<br />The understanding stayed.</h2></div>
        <ol className="jr-carried-grid">{carried.map((item, index) => <li key={item.title}><span className="jr-carried-index">{String(index + 1).padStart(2, "0")}</span><Icon name={item.icon} size={26} /><h3>{item.title}</h3><p>{item.text}</p></li>)}</ol>
      </div>
    </section>

    <section className="jr-press container" aria-labelledby="press-title">
      <div className="jr-section-head"><p className="eyebrow">IN THE ARCHIVES</p><h2 id="press-title">Our journey, as it was reported.</h2><p>The founder’s milestones are documented in these published profiles and reports.</p></div>
      <ul className="jr-press-grid">{press.map(item => <li key={item.href}><a href={item.href} target="_blank" rel="noopener noreferrer"><span className="jr-press-outlet">{item.outlet}</span><span className="jr-press-date">{item.date}</span><strong>{item.title}</strong><span className="jr-press-read">Read the original <Icon name="arrow" size={14} /><span className="sr-only"> (opens in a new tab)</span></span></a></li>)}</ul>
      <p className="jr-credits"><Link href="/image-credits">Photography and brand sources <Icon name="arrow" size={14} /></Link></p>
    </section>

    <section className="jr-next">
      <div className="container jr-next-inner">
        <div><p className="eyebrow">THE CHAPTER WE SHARE TODAY</p><h2>Discover the store this journey built.</h2><p>Organic products, health essentials and beauty care, chosen with a lifetime of retail experience.</p></div>
        <div className="jr-next-actions"><Link className="button" href="/shop">Explore the online store <Icon name="arrow" size={16} /></Link><Link className="text-link" href="/range">See our range <Icon name="arrow" size={16} /></Link></div>
      </div>
    </section>
  </main><Footer /></>;
}
