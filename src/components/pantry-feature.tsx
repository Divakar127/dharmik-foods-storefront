import Link from "next/link";
import { Icon } from "./icons";
import { OptimizedImage } from "./optimized-image";
import "./pantry-feature.css";

export function PantryFeature() {
  return <section className="pf" aria-labelledby="pantry-feature-title">
    <div className="container pf-inner">
      <div className="pf-copy">
        <p className="eyebrow">DHARMIK HONEY</p>
        <h2 id="pantry-feature-title">Light and floral.<br/>Dark and rich.</h2>
        <p className="pf-lead">Try the delicate sweetness of Lychee Honey in your morning tea, or spoon the deeper, woody Black Forest Honey over warm toast.</p>
        <Link className="button pf-button" href="/families/honey">Shop honey <Icon name="arrow" size={16}/></Link>
      </div>
      <div className="pf-visual">
        <OptimizedImage
          className="pf-product"
          src="/campaigns/pantry/honey-pair.webp"
          alt="Dharmik Black Forest and Lychee Honey with fresh lychees, honeycomb and a wooden dipper"
          width={1536}
          height={1024}
          sizes="(max-width: 760px) 100vw, (max-width: 1440px) 56vw, 800px"
          loading="lazy"
        />
      </div>
    </div>
  </section>;
}
