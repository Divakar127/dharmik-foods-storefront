import Link from "next/link";
import { Footer } from "../../components/shell";
import { BrandMark, Icon } from "../../components/icons";
import { HeritageTimeline } from "../../components/heritage-timeline";
import { storySources } from "../../shared/business-story";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "../business-home.css";
import "../about/about-story.css";
import "../story-pages.css";

export const metadata = { title: "Our Journey | Dharmik Foods", description: "Follow T. Thanushgaran’s retail journey, from Sangeetha in 1985 and Shri Kannan to Dharmik Foods today." };

export default function JourneyPage() {
 return <><main id="main-content" className="business-home about-business story-page">
  <header className="story-page-heading container" data-enter><nav className="about-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Our journey</span></nav><p className="eyebrow">1985 — TODAY</p><h1>Our journey.</h1><p>Decades of understanding what families need. A new chapter in organic products, health and beauty.</p></header>
  <section className="about-founder container" aria-labelledby="founder-title"><div className="about-founder-photo"><img src="/brand/owner-thanushgaran.jpg" width="1155" height="727" alt="T. Thanushgaran, founder of Dharmik Foods, seated at his desk during his retail years" loading="lazy" data-source="client" data-subject="User-selected founder portrait"/></div><div className="about-founder-copy"><p className="eyebrow">THE EXPERIENCE BEHIND THE STORE</p><h2 id="founder-title">A new focus.<br/>A lifetime in retail.</h2><p>Dharmik Foods is led by T. Thanushgaran. His journey began with Sangeetha Shopping Center in Erode in 1985 and continued with Shri Kannan Departmental Store in 1999—a name familiar to many families in Coimbatore and across Tamil Nadu.</p><p>After moving on from Kannan, he brings that experience to Dharmik: a store with a focus on organic products, health and beauty. The thread connecting these businesses is the founder’s understanding of everyday household needs.</p><div className="about-founder-signature"><strong>T. Thanushgaran</strong><span>Founder, Dharmik Foods</span></div><a className="text-link" href="#journey">Explore the milestones <Icon name="arrow" size={16}/></a></div></section>
  <section className="about-lineage" aria-label="Our founder’s business journey"><div className="container"><a href="#milestone-0"><span>1985 · ERODE</span><strong>Sangeetha Shopping Center</strong></a><span className="about-lineage-arrow" aria-hidden="true">→</span><a href="#milestone-1"><img src="/brand/kannan-restored.webp" alt="Kannan" width="1254" height="1254" loading="lazy"/><span><small>1999 · A FAMILY STORE</small><strong>Shri Kannan</strong></span></a><span className="about-lineage-arrow" aria-hidden="true">→</span><a href="/about#purpose"><BrandMark variant="main"/><span><small>ORGANIC, HEALTH & BEAUTY</small><strong>Dharmik Foods</strong></span></a></div></section>
  <section id="journey" className="about-journey container" aria-labelledby="journey-title"><div className="about-section-heading"><p className="eyebrow">THE MILESTONES THAT SHAPED US</p><h2 id="journey-title">Retail roots.<br/>A purpose for today.</h2><p>From the first store in Erode to the Kannan years, and now a new focus at Dharmik. Follow the founder’s journey, one milestone at a time.</p></div><HeritageTimeline/></section>
  <aside className="about-story-sources container"><h2>Our journey, in the archives</h2><p>The founder’s early retail milestones are documented in these published profiles. Kannan photographs show the business during those years.</p><a href={storySources.earlyJourney} target="_blank" rel="noopener noreferrer">Acuitas retail study, 2014 <Icon name="arrow" size={14}/></a><a href={storySources.profile} target="_blank" rel="noopener noreferrer">Progressive Grocer, December 2018 <Icon name="arrow" size={14}/></a><a href={storySources.interview} target="_blank" rel="noopener noreferrer">Retail4Growth founder interview, May 2019 <Icon name="arrow" size={14}/></a><a href={storySources.transition} target="_blank" rel="noopener noreferrer">The News Minute, March 2020 <Icon name="arrow" size={14}/></a><Link href="/image-credits">Photography and brand sources <Icon name="arrow" size={14}/></Link></aside>
  <section className="story-page-next container"><div><h2>Discover the store today.</h2><p>Explore the departments and varieties that make up Dharmik.</p></div><Link className="button" href="/range">Explore our range <Icon name="arrow" size={16}/></Link></section>
 </main><Footer/></>;
}
