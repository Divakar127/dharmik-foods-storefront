import Link from "next/link";
import { Footer } from "../../components/shell";
import { Icon } from "../../components/icons";
import { milestones } from "../../shared/business-story";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "../business-home.css";
import "./about-story.css";
import { OptimizedImage } from "../../components/optimized-image";

export const metadata = { alternates: { canonical: "/about" }, title: "About Us | Dharmik Foods", description: "Discover Dharmik’s focus on organic products, health and beauty, and the retail journey of founder T. Thanushgaran, from Sangeetha and Shri Kannan to a new chapter." };

const focusAreas = [
 { number: "01", icon: "leaf" as const, title: "Organic products", description: "Organic products for the everyday household, with food and pantry choices forming an important part of the store.", detail: "What we bring into our homes." },
 { number: "02", icon: "heart" as const, title: "Health essentials", description: "Products centred on daily wellbeing and personal routines. Our focus is on helping people understand their choices and find what fits their everyday needs.", detail: "How we care for ourselves." },
 { number: "03", icon: "bottle" as const, title: "Beauty & personal care", description: "Beauty and personal care products that belong in everyday routines, with attention to ingredients, product information and how each item is used.", detail: "The care we return to each day." },
];

export default function AboutPage() {
 return <><main id="main-content" className="business-home about-business">
  <section className="about-opening container" aria-labelledby="about-title">
   <div className="about-opening-copy" data-enter><nav className="about-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span>About Us</span></nav><p className="eyebrow">DHARMIK · ORGANIC, HEALTH & BEAUTY</p><h1 id="about-title">Thoughtful choices.<br/>For everyday living.</h1><p className="about-lead">Organic products, health essentials and beauty care. Together, in one store.</p><p>Dharmik brings a broader view of everyday care to the household: the products we choose for our food, our wellbeing and our personal routines.</p><p>Built on T. Thanushgaran’s decades of retail experience, this new chapter puts organic, health and beauty products at the centre of the store.</p><div className="about-opening-actions"><a className="button" href="#purpose">Discover our focus <Icon name="arrow" size={16}/></a><Link className="text-link" href="#journey">Our journey <Icon name="arrow" size={16}/></Link></div></div>
   <div className="about-product-mosaic" aria-label="Organic ingredients, wellbeing and beauty care"><div className="about-mosaic-food"><OptimizedImage src="/food/photos/millet.webp" alt="Representative traditional grains and pantry ingredients" width={1000} height={667} sizes="(max-width: 900px) 50vw, 420px" quality={75} data-source="stand-in" data-subject="Food and pantry ingredients"/></div><div className="about-mosaic-beauty"><OptimizedImage src="/about/beauty-care.webp" alt="Representative personal-care bottles arranged with botanical accents" width={1200} height={960} sizes="(max-width: 900px) 100vw, 560px" quality={75} fetchPriority="high" loading="eager" data-source="stand-in" data-subject="Beauty and personal care"/></div><div className="about-mosaic-wellbeing"><OptimizedImage src="/food/photos/tea.webp" alt="Representative ginger and tulsi ingredients for everyday infusions" width={1000} height={667} sizes="(max-width: 900px) 50vw, 420px" quality={75} data-source="stand-in" data-subject="Everyday wellbeing ingredients"/></div></div>
  </section>
  <section id="purpose" className="about-focus container" aria-labelledby="focus-title"><div className="about-focus-heading"><div><p className="eyebrow">THE STORE TODAY</p><h2 id="focus-title">From what you eat<br/>to how you care.</h2></div><p>Organic, health and beauty are the three main areas of our store. They connect the practical needs of a household with the small, personal choices people make every day.</p></div><div className="about-focus-grid">{focusAreas.map(area=><article key={area.number}><div className="about-focus-top"><Icon name={area.icon} size={25}/><span>{area.number}</span></div><h3>{area.title}</h3><p>{area.description}</p><span className="about-focus-detail">{area.detail}</span></article>)}</div></section>
  <section className="about-care-band" aria-labelledby="care-title"><div className="container about-care-grid"><div><p className="eyebrow">OUR APPROACH</p><h2 id="care-title">Care begins with<br/>understanding your choices.</h2><p>For us, a useful store does more than bring products together. It gives people the context to choose for themselves.</p></div><ol><li><span>01</span><div><h3>Start with the ingredients.</h3><p>Look at what a product contains, its label and any relevant product information.</p></div></li><li><span>02</span><div><h3>Understand its place in your routine.</h3><p>Food, health and beauty products serve different needs. Clear use and care information helps make that distinction.</p></div></li><li><span>03</span><div><h3>Choose for your everyday life.</h3><p>The right choice is personal: shaped by your household, preferences and the routines that matter to you.</p></div></li></ol></div></section>



  <section id="journey" className="about-journey-teaser" aria-labelledby="journey-teaser-title"><div className="container about-journey-teaser-grid"><div className="about-journey-teaser-copy"><p className="eyebrow">OUR JOURNEY · SINCE 1985</p><h2 id="journey-teaser-title">A lifetime in retail,<br/>behind every shelf.</h2><p>From Sangeetha Shopping Center in Erode to Shri Kannan, and now Dharmik Foods. Follow the founder’s story, chapter by chapter.</p><Link className="button" href="/journey">Read our journey <Icon name="arrow" size={16}/></Link></div><ol className="about-journey-strip" aria-label="Journey milestones">{milestones.map((milestone,index)=><li key={milestone.year}><Link href={`/journey#chapter-${index}`}><strong>{milestone.year}</strong><span>{milestone.name}</span></Link></li>)}</ol></div></section>
  <section className="about-closing-wrap"><div className="about-closing container"><div><p className="eyebrow">WELCOME TO DHARMIK</p><h2>Everyday essentials.<br/>A more thoughtful approach to care.</h2><p>Get to know the store, explore our online range and check delivery to your area.</p></div><div className="about-closing-actions"><Link className="button" href="/shop">Explore the online store <Icon name="arrow" size={16}/></Link><Link className="text-link" href="/#delivery">Check delivery <Icon name="location" size={16}/></Link></div></div></section>

 </main><Footer/></>;
}
