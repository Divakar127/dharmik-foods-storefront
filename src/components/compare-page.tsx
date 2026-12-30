"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import { imageFor, money, type Product } from "../shared/catalog";
import type { ReviewPage } from "../shared/commerce";
import { compareLimit, comparePath } from "../shared/compare";
import { defaultDisplay, type FamilyDisplay, type ScaleSetting } from "../shared/families";
import { guideTopics, recipeFacts, type GuideTopic } from "../shared/product-guide";
import { levelOf, packLabel, perKg, usesOf, varietyName } from "../shared/variety";
import { AddToCart } from "./commerce";
import { sectionsFor } from "./family-comparison";
import { FramedPhoto } from "./framed-photo";
import { GuideVideo } from "./guide-video";
import { Icon } from "./icons";
import { OptimizedImage } from "./optimized-image";
import { GuideNotice, GuidePoints } from "./product-guide";
import { Stars } from "./product-reviews";

export type CompareChoice = { id: number; name: string; group: string; key: string };

const keyOf = (product: Product) => product.variant_group || String(product.id);
const joinNames = (names: string[], word: string) => names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ${word} ${names[names.length - 1]}`;

/** Marks an element once it has scrolled into view, which starts its bars or pins moving. Nothing readable waits for this. */
function useSeen<T extends HTMLElement>() {
  const ref = useRef<T>(null), [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || !("IntersectionObserver" in window)) { setSeen(true); return; }
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) { setSeen(true); observer.disconnect(); } }, { threshold: .25 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, seen] as const;
}

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return <section id={id} className="cp-section" aria-labelledby={`${id}-title`}><header><h2 id={`${id}-title`}>{title}</h2>{note && <p>{note}</p>}</header>{children}</section>;
}

function Thumb({ product, size = 44 }: { product: Product; size?: number }) {
  return <OptimizedImage className="cp-thumb" src={imageFor(product)} alt="" width={size * 2} height={size * 2} sizes={`${size}px`} quality={75} style={{ width: size, height: size }} />;
}

/** The name of the product a stacked phone card belongs to; on wide screens the pinned bar already says it. */
const Owner = ({ product }: { product: Product }) => <h3 className="cp-owner"><Thumb product={product} size={32} />{varietyName(product)}</h3>;

function Picker({ label, choices, taken, onPick, children, className }: { label: string; choices: CompareChoice[]; taken: string[]; onPick: (id: number) => void; children: ReactNode; className: string }) {
  const free = choices.filter(choice => !taken.includes(choice.key)), groups = [...new Set(free.map(choice => choice.group))];
  if (!free.length) return null;
  return <span className={className}><span aria-hidden="true">{children}</span><select aria-label={label} value="" onChange={event => onPick(Number(event.target.value))}><option value="" disabled>{label}</option>{groups.map(group => <optgroup key={group} label={group}>{free.filter(choice => choice.group === group).map(choice => <option key={choice.id} value={choice.id}>{choice.name}</option>)}</optgroup>)}</select></span>;
}

/** One line from the low end to the high end of a scale, with every product's photo sitting where it belongs. */
function Scale({ scale, products, which }: { scale: ScaleSetting; products: Product[]; which: "primary" | "secondary" }) {
  const [ref, seen] = useSeen<HTMLDivElement>();
  const stops = [1, 2, 3, 4, 5].map(level => ({ level, items: products.filter(product => levelOf(product, which) === level) })).filter(stop => stop.items.length);
  if (stops.length < 1) return null;
  return <div ref={ref} className={`cp-scale${seen ? " is-seen" : ""}`}>
    <h3>{scale.label}</h3>
    <ul>{stops.map(stop => <li key={stop.level} style={{ ["--at" as string]: (stop.level - 1) / 4 }}><span className="cp-pins">{stop.items.map(product => <Thumb key={keyOf(product)} product={product} />)}</span><span className="cp-pin-name">{stop.items.map(varietyName).join(", ")}<span className="sr-only">: {stop.level} of 5</span></span></li>)}</ul>
    <p><span>{scale.low}</span><span>{scale.high}</span></p>
  </div>;
}

function Bars({ title, rows, best }: { title?: string; rows: { product: Product; value: number; text: string }[]; best?: (value: number) => boolean }) {
  const [ref, seen] = useSeen<HTMLDivElement>(), most = Math.max(...rows.map(row => row.value), 0) || 1;
  return <div ref={ref} className={`cp-bars${seen ? " is-seen" : ""}`}>{title && <h3>{title}</h3>}<ul>{rows.map((row, index) => <li key={keyOf(row.product)} className={best?.(row.value) ? "is-best" : undefined} style={{ ["--size" as string]: row.value / most, ["--i" as string]: index }}><span>{varietyName(row.product)}</span><i aria-hidden="true" /><strong>{row.text}</strong></li>)}</ul></div>;
}

const nutrients = [["Protein", "protein_g"], ["Dietary fibre", "fibre_g"], ["Carbohydrate", "carbohydrate_g"], ["Total sugars", "sugar_g"]] as const;
// Older products store zero for every value that was never entered, so all-zero means "not known".
const hasNutrition = (product: Product) => nutrients.some(([, key]) => Number(product[key]) > 0);

export function ComparePage({ initial, reviews, choices, display, sample }: { initial: Product[]; reviews: (ReviewPage | null)[]; choices: CompareChoice[]; display: FamilyDisplay | null; sample: boolean }) {
  const router = useRouter(), [moving, startMoving] = useTransition();
  const [chosen, setChosen] = useState(() => initial.map(product => product.id));
  const [use, setUse] = useState(""), [topic, setTopic] = useState<GuideTopic | "">(""), [onlyDiff, setOnlyDiff] = useState(false), [pinned, setPinned] = useState(false);
  const stage = useRef<HTMLDivElement>(null), end = useRef<HTMLDivElement>(null);
  const products = initial.map((product, index) => { const pack = product.variants?.find(item => item.id === chosen[index]); return pack ? { ...product, ...pack, variants: product.variants, guide: product.guide } : product; });
  const names = products.map(varietyName), taken = products.map(keyOf);

  // The pinned bar takes over once the photos have gone under the site header, and leaves again at the footer.
  useEffect(() => {
    let frame = 0;
    const check = () => { frame = 0; const header = document.querySelector<HTMLElement>(".site-header")?.offsetHeight || 0; setPinned(!!stage.current && !!end.current && stage.current.getBoundingClientRect().bottom < header + 40 && end.current.getBoundingClientRect().bottom > header + 160); };
    const ask = () => { frame ||= requestAnimationFrame(check); };
    check(); addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", ask); removeEventListener("resize", ask); };
  }, []);

  const suffix = sample ? "&sample=1" : "";
  const go = (ids: number[]) => startMoving(() => router.push(comparePath(ids) + suffix, { scroll: false }));
  const swap = (index: number, id: number) => go(chosen.map((current, at) => at === index ? id : current));
  function choosePack(index: number, id: number) { const next = chosen.map((current, at) => at === index ? id : current); setChosen(next); window.history.replaceState(null, "", comparePath(next) + suffix); }

  if (products.length < 2) return <div className="cp-empty" aria-busy={moving}>
    {products[0] && <div className="cp-empty-photo"><FramedPhoto src={imageFor(products[0])} alt="" width={600} height={600} sizes="320px" quality={75} /></div>}
    <div><h1>{products[0] ? `Compare ${names[0]} with…` : "Compare products side by side"}</h1><p>{products[0] ? "Choose a second product to see price, taste and details next to each other." : "Choose a product to begin. You can compare up to three."}</p>
      <Picker className="cp-add" label="Choose a product" choices={choices} taken={taken} onPick={id => go([...chosen, id])}>{moving ? "Loading…" : "Choose a product"} <Icon name="chevron-down" size={16} /></Picker></div>
  </div>;

  const uses = [...new Set(products.flatMap(usesOf))];
  const rates = products.map(perKg), sameUnit = rates.every(rate => rate && rate.unit === rates[0]?.unit);
  const lowest = sameUnit ? Math.min(...rates.map(rate => rate!.value)) : 0, cheapest = sameUnit ? products.filter((_, index) => rates[index]!.value === lowest) : [];
  const scaled = display ? (["primary", "secondary"] as const).filter(which => products.filter(product => levelOf(product, which)).length > 1) : [];
  const nourishing = products.every(hasNutrition) && new Set(products.map(product => product.nutrition_basis)).size === 1;
  const topics = guideTopics.filter(item => products.some(product => product.guide?.[item.id]?.length)), openTopic = topics.find(item => item.id === topic) || topics[0];
  const cooking = products.some(product => product.guide?.recipes?.length);
  const media = products.map(product => ({ photos: (product.gallery_images || []).filter(src => src && src !== imageFor(product)), videos: product.guide?.videos || [] })), showMedia = media.some(item => item.photos.length || item.videos.length);
  const rated = reviews.some(page => page?.summary.count);
  // These have a picture of their own further up the page.
  const drawn = new Set(["Unit price", ...(display ? scaled.map(which => display[which].label) : [defaultDisplay.primary.label, defaultDisplay.secondary.label]), ...(nourishing ? nutrients.map(([label]) => label) : [])]);
  const details = sectionsFor(products, display || defaultDisplay).map(section => ({ ...section, rows: section.rows.filter(row => !drawn.has(row.label) && (!onlyDiff || row.differs)) })).filter(section => section.rows.length);
  const jumps = [scaled.length && ["taste", "Taste"], sameUnit && ["price", "Price"], nourishing && ["nutrition", "Nutrition"], topics.length && ["guide", "Health and use"], cooking && ["recipes", "Recipes"], showMedia && ["media", "Photos and video"], rated && ["reviews", "Reviews"], ["details", "All details"]].filter((item): item is [string, string] => !!item);

  return <div className="cp-body" style={{ ["--n" as string]: products.length } as CSSProperties} aria-busy={moving}>
    {sample && <p className="cp-sample">Sample guide, recipes and reviews, shown only on this computer to judge the layout.</p>}
    <header className="cp-head"><h1>{joinNames(names, "or")}?</h1>
      {products.length < compareLimit && <Picker className="cp-add" label="Add a third product" choices={choices} taken={taken} onPick={id => go([...chosen, id])}><Icon name="plus" size={16} /> Add a third</Picker>}</header>
    {uses.length > 1 && <div className="cp-uses" role="group" aria-label={display?.uses_title || "What is it for?"}><span aria-hidden="true">{display?.uses_title || "What is it for?"}</span><div>{uses.map(item => <button key={item} type="button" aria-pressed={use === item} onClick={() => setUse(current => current === item ? "" : item)}>{item}</button>)}</div></div>}

    <div className="cp-stage cp-cols" ref={stage}>{products.map((product, index) => {
      const suits = !!use && usesOf(product).includes(use), packs = product.variants || [], was = Number(product.compare_at_price) > Number(product.price) ? product.compare_at_price! : null;
      return <article key={keyOf(product)} className={use ? suits ? "is-match" : "is-other" : undefined} style={{ ["--i" as string]: index }}>
        <Link className="cp-photo" href={`/products/${product.id}`} tabIndex={-1} aria-hidden="true"><FramedPhoto src={imageFor(product)} alt="" width={900} height={900} sizes="(max-width: 760px) 34vw, 420px" quality={75} priority />{suits && <span className="cp-match"><Icon name="check" size={16} /><span>{use}</span></span>}</Link>
        <div className="cp-tools"><Picker className="cp-change" label={`Change ${names[index]}`} choices={choices} taken={taken} onPick={id => swap(index, id)}>Change <Icon name="chevron-down" size={14} /></Picker><button type="button" aria-label={`Remove ${names[index]}`} title="Remove" onClick={() => go(chosen.filter((_, at) => at !== index))}><Icon name="close" size={16} /></button></div>
        <h2><Link href={`/products/${product.id}`}>{names[index]}</Link></h2>
        {product.taste_notes && <p className="cp-taste">{product.taste_notes}</p>}
        {!!product.rating_count && !!product.rating_average && <p className="cp-rating"><Stars value={product.rating_average} size={14} /> {product.rating_average.toFixed(1)} <span>({product.rating_count})</span></p>}
        <div className="cp-buy">
          {packs.length > 1 ? <div className="cp-packs" role="group" aria-label={`${names[index]} pack size`}>{packs.map(pack => <button key={pack.id} type="button" aria-pressed={pack.id === product.id} onClick={() => choosePack(index, pack.id)}>{packLabel(pack.pack_size)}</button>)}</div> : <p className="cp-pack">{packLabel(product.pack_size)}</p>}
          <p className="cp-price"><strong key={product.id}>{money(product.price)}</strong>{was && <del>{money(was)}</del>}</p>
          <AddToCart key={product.id} id={product.id} available={product.available} compact name={`${names[index]} (${product.pack_size})`} stock={product.stock} />
        </div>
      </article>;
    })}</div>
    <p className="sr-only" role="status">{use && `${joinNames(products.filter(product => usesOf(product).includes(use)).map(varietyName), "and")} ${products.filter(product => usesOf(product).includes(use)).length === 1 ? "suits" : "suit"} ${use.toLocaleLowerCase()}`}</p>

    <div className="cp-pinned" inert={!pinned} data-on={pinned || undefined}><div className="cp-cols">{products.map((product, index) => <div key={keyOf(product)}><Thumb product={product} size={40} /><p><b>{names[index]}</b><span>{money(product.price)} <small>{packLabel(product.pack_size)}</small></span></p><AddToCart key={product.id} id={product.id} available={product.available} compact name={`${names[index]} (${product.pack_size})`} stock={product.stock} /></div>)}</div></div>

    <nav className="cp-jumps" aria-label="On this page">{jumps.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}</nav>

    {scaled.length > 0 && <Section id="taste" title={scaled.map((which, index) => index ? display![which].label.toLocaleLowerCase() : display![which].label).join(" and ")}><div className="cp-pair">{scaled.map(which => <Scale key={which} scale={display![which]} products={products} which={which} />)}</div></Section>}

    {sameUnit && <Section id="price" title={cheapest.length === 1 ? `${varietyName(cheapest[0])} costs least by ${rates[0]!.unit === "kg" ? "weight" : "volume"}` : `Price by ${rates[0]!.unit === "kg" ? "weight" : "volume"}`} note={new Set(products.map(product => product.pack_size)).size > 1 ? "These packs are different sizes, so this compares the price of the same amount of each." : undefined}><Bars best={value => cheapest.length === 1 && value === lowest} rows={products.map((product, index) => ({ product, value: rates[index]!.value, text: `${money(String(rates[index]!.value / 10))} / 100 ${rates[index]!.unit === "kg" ? "g" : "ml"}` }))} /></Section>}

    {nourishing && <Section id="nutrition" title="Nutrition" note={`${products[0].nutrition_basis[0]?.toLocaleUpperCase() || ""}${products[0].nutrition_basis.slice(1)}. Check the pack for exact values.`}><div className="cp-pair">{nutrients.filter(([, key]) => products.every(product => product[key] != null && product[key] !== "")).map(([label, key]) => <Bars key={key} title={label} rows={products.map(product => ({ product, value: Number(product[key]), text: `${product[key]} g` }))} />)}</div></Section>}

    {openTopic && <Section id="guide" title="Health and everyday use">
      <div className="cp-topics" role="group" aria-label="Topic">{topics.map(item => <button key={item.id} type="button" aria-pressed={item.id === openTopic.id} onClick={() => setTopic(item.id)}>{item.label}</button>)}</div>
      <div key={openTopic.id} className="cp-cols cp-stack cp-guide">{products.map(product => { const points = product.guide?.[openTopic.id] || []; return <div key={keyOf(product)}><Owner product={product} />{points.length ? <GuidePoints topic={openTopic.id} points={points} /> : <p className="cp-none">{openTopic.empty}</p>}</div>; })}</div>
      <GuideNotice />
    </Section>}

    {cooking && <Section id="recipes" title="Cook with it"><div className="cp-cols cp-stack">{products.map(product => <div key={keyOf(product)}><Owner product={product} />{product.guide?.recipes?.length ? <ul className="cp-recipes">{product.guide.recipes.map(recipe => { const facts = recipeFacts(recipe); return <li key={recipe.title}>{recipe.image_url && <span className="cp-recipe-photo"><FramedPhoto src={recipe.image_url} alt="" width={600} height={600} sizes="(max-width: 760px) 75vw, 420px" quality={75} loading="lazy" /></span>}<h4><Link href={`/products/${product.id}#recipes`}>{recipe.title}</Link></h4>{recipe.summary && <p>{recipe.summary}</p>}{facts && <small>{facts}</small>}</li>; })}</ul> : <p className="cp-none">No recipes yet.</p>}</div>)}</div></Section>}

    {showMedia && <Section id="media" title="Photos and video"><div className="cp-cols cp-stack">{products.map((product, index) => <div key={keyOf(product)}><Owner product={product} />{media[index].videos.length || media[index].photos.length ? <div className="cp-media">{media[index].videos.map(video => <GuideVideo key={video.url} video={video} fallback={imageFor(product)} />)}{media[index].photos.map((src, at) => <span key={src} className="cp-media-photo"><FramedPhoto src={src} alt={`${names[index]}, photo ${at + 2}`} width={600} height={600} sizes="(max-width: 760px) 45vw, 210px" quality={75} loading="lazy" /></span>)}</div> : <p className="cp-none">No more photos yet.</p>}</div>)}</div></Section>}

    {rated && <Section id="reviews" title="What customers say"><div className="cp-cols cp-stack">{products.map((product, index) => { const page = reviews[index], count = page?.summary.count || 0, latest = page?.items.find(item => item.body || item.title); return <div key={keyOf(product)}><Owner product={product} />{count ? <div className="cp-review"><p className="cp-score"><strong>{page!.summary.average?.toFixed(1)}</strong><span><Stars value={page!.summary.average || 0} size={17} /><small>{count} {count === 1 ? "review" : "reviews"} from customers who bought it</small></span></p>
      <ul className="cp-stars" aria-label="How the ratings are spread">{[5, 4, 3, 2, 1].map(star => { const amount = page!.summary.distribution[String(star)] || 0; return <li key={star} style={{ ["--size" as string]: amount / count }}><span>{star} star</span><i aria-hidden="true" /><small>{amount}</small></li>; })}</ul>
      {latest && <blockquote>{latest.title && <b>{latest.title}</b>}{latest.body && <p>{latest.body}</p>}<footer>{latest.author}</footer></blockquote>}<Link className="cp-more" href={`/products/${product.id}#reviews`}>Read all reviews</Link></div> : <p className="cp-none">No reviews yet.</p>}</div>; })}</div></Section>}

    <Section id="details" title="All details">
      <label className="variety-compare-toggle"><input type="checkbox" role="switch" checked={onlyDiff} onChange={event => setOnlyDiff(event.target.checked)} />Differences only</label>
      {details.length ? details.map(section => <div key={section.title} className="cp-details"><h3>{section.title}</h3><dl>{section.rows.map(row => <div key={row.label} className={row.differs ? undefined : "is-same"}><dt>{row.label}</dt>{row.differs ? row.cells.map((cell, index) => <dd key={keyOf(products[index])}><span className="sr-only">{names[index]}: </span>{cell.text ? cell.node || cell.text : <span className="cp-none">Not listed</span>}</dd>) : <dd>{row.cells[0].text}<span className="sr-only"> (the same for all)</span></dd>}</div>)}</dl></div>) : <p className="cp-none">These match on every other detail we hold.</p>}
    </Section>
    <div ref={end} />
  </div>;
}
