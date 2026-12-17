"use client";
import { useEffect, useRef, useState } from "react";
import { BrandMark, Icon } from "./icons";
import { milestones } from "../shared/business-story";
import { OptimizedImage } from "./optimized-image";

type Visual = "founder" | "kannan" | "aisle" | "words" | "today";
type Chapter = { label: string; heading: string; role: string; place: string; fact: [string, string]; visual: Visual; cta: string };
const chapters: Chapter[] = [
  { label: "The beginning", heading: "One store. The start of a lifetime in retail.", role: "First retail venture", place: "Erode, Tamil Nadu", fact: ["Where it began", "Erode, Tamil Nadu"], visual: "founder", cta: "Read the original story" },
  { label: "The Kannan years", heading: "A name Coimbatore came to know.", role: "Founder · Family retail", place: "Coimbatore & Tamil Nadu", fact: ["The format", "Groceries and household essentials, together"], visual: "kannan", cta: "Read the founder interview" },
  { label: "A wider reach", heading: "Growing with the families it served.", role: "Regional growth", place: "Across Tamil Nadu", fact: ["The network", "32 stores, as reported in December 2018"], visual: "aisle", cta: "Read the 2018 profile" },
  { label: "Moving forward", heading: "The business changed. The experience stayed.", role: "A change in ownership", place: "The close of the Kannan chapter", fact: ["Reported", "March 2020"], visual: "words", cta: "Read the news report" },
  { label: "The chapter we share", heading: "A new business, built on a lifetime of experience.", role: "Founder · Organic, health & beauty", place: "Dharmik Foods today", fact: ["Our focus", "Organic products · Health · Beauty & personal care"], visual: "today", cta: "Explore the online store" },
];

/** Every visual sits in the same 4:3 frame, so photos, logos and mosaics can never stretch or overflow. */
function Frame({ kind }: { kind: Visual }) {
  if (kind === "founder") return <figure className="jr-frame jr-frame-photo"><OptimizedImage src="/brand/founder-in-store.jpg" alt="Archival portrait of founder T. Thanushgaran in a store aisle" width={715} height={440} sizes="(max-width: 900px) 100vw, 715px" quality={75} loading="lazy" /><figcaption>From the archive</figcaption></figure>;
  if (kind === "kannan") return <figure className="jr-frame jr-frame-logo"><span className="jr-frame-rings" aria-hidden="true" /><OptimizedImage src="/brand/kannan-restored.webp" alt="Restored historical Shri Kannan Departmental Store brand mark" width={1254} height={1254} sizes="(max-width: 900px) 90vw, 560px" quality={75} loading="lazy" /><figcaption>The Shri Kannan mark, restored</figcaption></figure>;
  if (kind === "aisle") return <figure className="jr-frame jr-frame-photo"><OptimizedImage src="/brand/retail-aisle.jpg" alt="Archival food and household-product aisles inside Shri Kannan" width={900} height={450} sizes="(max-width: 900px) 100vw, 900px" quality={75} loading="lazy" /><figcaption>Inside Shri Kannan</figcaption></figure>;
  if (kind === "words") return <figure className="jr-frame jr-frame-words"><div aria-hidden="true"><span>1977</span><i /><span>2020</span></div><p>Over four decades of building and running stores for Tamil Nadu’s households.</p></figure>;
  return <figure className="jr-frame jr-frame-today">
    <div className="jr-mosaic"><OptimizedImage src="/food/photos/millet.webp" alt="" width={1000} height={667} sizes="(max-width: 900px) 50vw, 400px" quality={75} loading="lazy" /><OptimizedImage src="/about/beauty-care.webp" alt="" width={1200} height={960} sizes="(max-width: 900px) 50vw, 400px" quality={75} loading="lazy" /><OptimizedImage src="/food/photos/tea.webp" alt="" width={1000} height={667} sizes="(max-width: 900px) 50vw, 400px" quality={75} loading="lazy" /></div>
    <span className="jr-frame-brand"><BrandMark variant="main" /></span>
    <figcaption>Organic · Health · Beauty</figcaption>
  </figure>;
}

/** Chapter-by-chapter founder story with a sticky year rail that follows the reader. */
export function JourneyStory() {
  const [active, setActive] = useState(0), [progress, setProgress] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sections = [...(root.current?.querySelectorAll<HTMLElement>(".jr-chapter") || [])];
    root.current?.classList.add("is-ready");
    const update = () => {
      const line = window.innerHeight * 0.45;
      let current = 0;
      sections.forEach((section, index) => { if (section.getBoundingClientRect().top <= line) current = index; });
      setActive(current);
      const box = root.current?.getBoundingClientRect();
      if (box) setProgress(Math.min(1, Math.max(0, (line - box.top) / box.height)));
    };
    const reveal = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add("is-visible"); }), { rootMargin: "0px 0px -12% 0px" });
    sections.forEach(section => reveal.observe(section));
    update();
    window.addEventListener("scroll", update, { passive: true }); window.addEventListener("resize", update);
    return () => { reveal.disconnect(); window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);
  return <div ref={root} className="jr-story">
    <nav className="jr-rail" aria-label="Journey chapters">
      <div className="jr-rail-inner container">
        <span className="jr-rail-track" aria-hidden="true"><i style={{ transform: `scaleX(${progress})` }} /></span>
        <ol>{milestones.map((milestone, index) => <li key={milestone.year}><a href={`#chapter-${index}`} className={index === active ? "is-active" : index < active ? "is-past" : undefined} aria-current={index === active ? "step" : undefined}><b>{milestone.year}</b><small>{chapters[index].label}</small></a></li>)}</ol>
      </div>
    </nav>
    {milestones.map((milestone, index) => {
      const chapter = chapters[index], external = milestone.source.startsWith("https:");
      return <section key={milestone.year} id={`chapter-${index}`} className={`jr-chapter jr-chapter-${chapter.visual}${index % 2 ? " is-flipped" : ""}`} aria-labelledby={`chapter-title-${index}`}>
        <div className="container jr-chapter-grid">
          <div className="jr-chapter-copy">
            <div className="jr-chapter-meta"><span className="jr-chip">Chapter {String(index + 1).padStart(2, "0")} / {String(milestones.length).padStart(2, "0")}</span><span>{chapter.label}</span></div>
            <p className="jr-chapter-year" aria-hidden="true">{milestone.year}</p>
            <p className="eyebrow">{chapter.role}</p>
            <h2 id={`chapter-title-${index}`}>{milestone.name}</h2>
            <p className="jr-chapter-place"><Icon name="location" size={15} />{chapter.place}</p>
            <p className="jr-chapter-heading">{chapter.heading}</p>
            <p className="jr-chapter-text">{milestone.text}</p>
            <dl className="jr-chapter-fact"><dt>{chapter.fact[0]}</dt><dd>{chapter.fact[1]}</dd></dl>
            <a className="jr-chapter-cta" href={milestone.source} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{chapter.cta}<Icon name="arrow" size={15} />{external && <span className="sr-only"> (opens in a new tab)</span>}</a>
          </div>
          <Frame kind={chapter.visual} />
        </div>
      </section>;
    })}
  </div>;
}
