import { BrandMark, Icon } from "./icons";
import { milestones } from "../shared/business-story";
import { HeritageMotion } from "./heritage-motion";
import "./heritage-timeline.css";

const chapters = [
  { label: "The beginning", heading: "One store. The start of a lifetime.", role: "First retail venture", detail: "Erode, Tamil Nadu" },
  { label: "The Kannan years", heading: "A name Coimbatore came to know.", role: "Founder · Family retail", detail: "Coimbatore & Tamil Nadu" },
  { label: "A wider reach", heading: "Growing with the families it served.", role: "Regional growth", detail: "32 stores, as reported in December 2018" },
  { label: "Moving forward", heading: "The business changed. The experience stayed.", role: "A change in ownership", detail: "The close of the Kannan chapter" },
  { label: "Dharmik Foods", heading: "A new business, built on a lifetime of experience.", role: "Founder · Organic, health & beauty", detail: "The chapter we share today" },
];

export function HeritageTimeline() {
  return <div id="heritage-experience" className="heritage-explorer heritage-continuous"><HeritageMotion/>
    <div className="heritage-feed-intro"><span>THE FOUNDER’S EXPERIENCE</span><p>From the first store to a new focus on everyday care.</p><strong>1985 — Today</strong></div>
    <ol className="heritage-feed" aria-label="Our founder’s milestones in chronological order">{milestones.map((milestone, i) => <li key={milestone.year} id={`milestone-${i}`} className={`heritage-entry heritage-entry-${i}${i === 1 ? " about-kannan-chapter" : ""}`}>
      <div className="heritage-entry-date"><span>{String(i + 1).padStart(2, "0")} / 05</span><strong>{milestone.year}</strong><small>{chapters[i].label}</small></div>
      <div className="heritage-entry-node" aria-hidden="true"><span/></div>
      <article className="heritage-entry-story" aria-labelledby={`milestone-title-${i}`}>
        {i === 1 && <div className="heritage-company-mark about-kannan-mark"><img src="/brand/kannan-restored.webp" alt="Restored historical Kannan Departmental Store brand mark" width="1254" height="1254" loading="lazy"/></div>}
        <div className="heritage-entry-copy">
          <div className="heritage-company-heading">{i === 0 && <img className="heritage-founder-thumb" src="/brand/founder-in-store.jpg" alt="Archival portrait of founder T. Thanushgaran" width="715" height="440" loading="lazy"/>}{i === 4 && <span className="heritage-dharmik-mark"><BrandMark variant="main"/></span>}<div><p className="eyebrow">{chapters[i].role}</p><h3 id={`milestone-title-${i}`} className={i === 4 ? "sr-only" : undefined}>{milestone.name}</h3><p className="heritage-entry-place">{chapters[i].detail}</p></div></div>
          <p className="heritage-entry-heading">{chapters[i].heading}</p><p className="heritage-entry-description">{milestone.text}</p>
          <a className="text-link" href={milestone.source} {...(milestone.source.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{i === 4 ? "Explore the online store" : "Read the original story"}<Icon name="arrow" size={15}/></a>
        </div>
        {i === 2 && <div className="heritage-store-photo"><img src="/brand/retail-aisle.jpg" alt="Archival food and household-product aisles inside Shri Kannan" width="900" height="450" loading="lazy"/></div>}
      </article>
    </li>)}</ol>
  </div>;
}
