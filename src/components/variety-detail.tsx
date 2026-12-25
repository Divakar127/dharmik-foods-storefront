import Link from "next/link";
import { imageFor, type Product } from "../shared/catalog";
import { displayFor, type ProductFamily, type ScaleSetting } from "../shared/families";
import { groupVarieties, levelOf, levelWord, swatchFor, usesOf, varietyName } from "../shared/variety";
import { Icon } from "./icons";
import { OptimizedImage } from "./optimized-image";
import { ScrollToCurrent } from "./scroll-to-current";

/** Every variety in the family as one scrollable strip, grouped, with the current one marked. */
export function VarietyRibbon({ family, siblings, current }: { family: ProductFamily; siblings: Product[]; current: Product }) {
  if (siblings.length < 2) return null;
  const groups = groupVarieties(siblings);
  return <nav className="variety-ribbon" aria-label={`Other ${family.name} varieties`}>
    <Link href={`/families/${family.slug}`} className="variety-ribbon-title">{family.name}<small>{family.variety_count} varieties</small></Link>
    <ScrollToCurrent current={current.id}>{groups.map((group, index) => group.products.map((item, position) => {
      const active = item.variant_group ? item.variant_group === current.variant_group : item.id === current.id;
      return <li key={item.id} className={index > 0 && position === 0 ? "starts-group" : undefined}>
        <Link href={`/products/${item.id}`} aria-current={active ? "page" : undefined} title={group.title}><i style={{ background: swatchFor(item) }} aria-hidden="true" />{varietyName(item)}</Link>
      </li>;
    }))}</ScrollToCurrent>
  </nav>;
}

function Scale({ scale, level }: { scale: ScaleSetting; level: number }) {
  if (!level) return null;
  return <div className="variety-scale">
    <div><strong>{scale.label}</strong><span>{levelWord(scale, level)}</span></div>
    <span role="img" aria-label={`${scale.label}: ${level} of 5, from ${scale.low} to ${scale.high}`}>{[1, 2, 3, 4, 5].map(step => <i key={step} className={step === level ? "is-on" : step < level ? "is-past" : undefined} />)}</span>
    <div aria-hidden="true"><small>{scale.low}</small><small>{scale.high}</small></div>
  </div>;
}

export function VarietyProfile({ product, family }: { product: Product; family: ProductFamily }) {
  const display = displayFor(family), uses = usesOf(product);
  const primary = levelOf(product, "primary"), secondary = levelOf(product, "secondary");
  if (!primary && !secondary && !uses.length) return null;
  return <section className="variety-profile" aria-labelledby="variety-profile-title">
    <h2 id="variety-profile-title">Where it sits in the {family.name.toLocaleLowerCase()} family</h2>
    <Scale scale={display.primary} level={primary} />
    <Scale scale={display.secondary} level={secondary} />
    {uses.length > 0 && <p className="variety-profile-uses"><strong>Best for</strong>{uses.map(use => <span key={use}>{use}</span>)}</p>}
  </section>;
}

/** The three closest alternatives: same type first, then nearest flavour, each with one reason to pick it. */
export function VarietyNeighbours({ family, siblings, current }: { family: ProductFamily; siblings: Product[]; current: Product }) {
  const display = displayFor(family);
  const others = siblings.filter(item => item.variant_group ? item.variant_group !== current.variant_group : item.id !== current.id);
  if (!others.length) return null;
  const score = (item: Product) => (item.variety_group && item.variety_group === current.variety_group ? 0 : 10) + (item.preparation && item.preparation === current.preparation ? 0 : 3) + Math.abs((item.flavour_level || 3) - (current.flavour_level || 3));
  const picks = [...others].sort((a, b) => score(a) - score(b)).slice(0, 3);
  const relation = (item: Product) => item.variety_group && item.variety_group === current.variety_group ? `Also ${item.variety_group.toLocaleLowerCase()}` : item.preparation && item.preparation === current.preparation ? `Also ${item.preparation.toLocaleLowerCase()}` : item.variety_group || item.preparation || `${family.name} variety`;
  return <section className="variety-neighbours" aria-labelledby="variety-neighbours-title">
    <div><h2 id="variety-neighbours-title">How it differs from its neighbours</h2><p>The closest alternatives in the {family.name.toLocaleLowerCase()} family.</p></div>
    <ul>{picks.map(item => <li key={item.id}>
      <div className="variety-neighbour-head"><OptimizedImage src={imageFor(item)} alt="" width={128} height={128} sizes="72px" quality={75} loading="lazy" /><div><small>{relation(item)}</small><h3>{varietyName(item)}</h3></div></div>
      <p>{item.taste_notes || item.description}</p>
      {levelOf(item, "primary") && levelOf(current, "primary") && levelOf(item, "primary") !== levelOf(current, "primary") ? <p className="variety-neighbour-delta">{display.primary.label}: closer to “{levelOf(item, "primary") > levelOf(current, "primary") ? display.primary.high : display.primary.low}”</p> : null}
      <Link href={`/products/${item.id}`} className="text-link">See {varietyName(item)}<Icon name="arrow" size={15} /></Link>
    </li>)}</ul>
    <Link href={`/families/${family.slug}`} className="button variety-neighbours-all">Compare all {family.variety_count} varieties<Icon name="arrow" size={16} /></Link>
  </section>;
}
