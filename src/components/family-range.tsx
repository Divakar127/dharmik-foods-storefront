"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { imageFor, money, type Product } from "../shared/catalog";
import { axisLabels, displayFor, type FamilyAxis, type FamilyDisplay, type ProductFamily, type ScaleSetting } from "../shared/families";
import { unitPrice } from "../shared/unit-price";
import { anchorId as slug, axisValue, groupVarieties, levelOf, levelWord, packLabel, resolveLens, swatchFor, usesOf, varietyName } from "../shared/variety";
import { CatalogSelect } from "./catalog-select";
import { AddToCart } from "./commerce";
import { FamilyComparison, comparisonKey } from "./family-comparison";
import { Icon } from "./icons";
import { isScenePhoto } from "../shared/image-folders";
import { FramedPhoto } from "./framed-photo";

const anchor = (product: Product) => `variety-${product.id}`;

function Meter({ scale, level }: { scale: ScaleSetting; level: number }) {
  if (!level) return null;
  return <div className="variety-meter"><dt>{scale.label}</dt><dd aria-label={`${scale.label}: ${level} of 5, from ${scale.low} to ${scale.high}`}><span aria-hidden="true">{[1, 2, 3, 4, 5].map(step => <i key={step} className={step <= level ? "is-on" : undefined} />)}</span><small>{levelWord(scale, level)}</small></dd></div>;
}

export function VarietyCard({ product, display, comparing, onCompare, onPackChange }: { product: Product; display: FamilyDisplay; comparing: boolean; onCompare: (product: Product) => void; onPackChange: (product: Product) => void }) {
  const packs = product.variants?.length ? product.variants : [product];
  const [selectedId, setSelectedId] = useState((packs.find(pack => pack.available) || packs[0]).id);
  const selected = packs.find(pack => pack.id === selectedId) || product;
  const name = varietyName(selected), uses = usesOf(selected);
  const tag = selected.preparation || selected.variety_group;
  const primary = levelOf(selected, "primary"), secondary = levelOf(selected, "secondary");
  const photo = imageFor(selected);
  const saving = selected.compare_at_price && Number(selected.compare_at_price) > Number(selected.price) ? Math.round((1 - Number(selected.price) / Number(selected.compare_at_price)) * 100) : 0;
  function choose(pack: Product) { setSelectedId(pack.id); if (comparing) onPackChange(pack); }
  return <article id={anchor(product)} className={`variety-card${comparing ? " is-comparing" : ""}${selected.available ? "" : " is-unavailable"}`} style={{ ["--swatch" as string]: swatchFor(selected) }}>
    <div className={`variety-card-photo${isScenePhoto(photo) ? " is-scene" : ""}`}>
      {/* The name below is the link people and screen readers use; the photo is a larger target for the same page. */}
      <Link href={`/products/${selected.id}`} tabIndex={-1} aria-hidden="true"><FramedPhoto src={photo} alt="" width={600} height={600} sizes="(max-width: 640px) 50vw, (max-width: 1000px) 33vw, 320px" quality={75} loading="lazy" /></Link>
      {!selected.available ? <span className="variety-card-flag is-sold-out">Sold out</span> : saving > 0 ? <span className="variety-card-flag">Save {saving}%</span> : null}
    </div>
    <div className="variety-card-body">
      {(tag || selected.brand) && <p className="variety-card-kind"><i aria-hidden="true" />{[tag, selected.brand].filter(Boolean).join(" · ")}</p>}
      <h3><Link href={`/products/${selected.id}`}>{name}</Link></h3>
      <p className="variety-card-diff">{selected.taste_notes || selected.description}</p>
      {(primary || secondary) ? <dl className="variety-meters"><Meter scale={display.primary} level={primary} /><Meter scale={display.secondary} level={secondary} /></dl> : null}
      {uses.length > 0 && <p className="variety-card-uses"><span>Best for</span> {uses.join(" · ")}</p>}
      {packs.length > 1 ? <div className="variety-card-packs" role="group" aria-label={`${name} pack size`}>{packs.map(pack => <button type="button" key={pack.id} aria-pressed={pack.id === selected.id} className={pack.available ? undefined : "is-sold-out"} onClick={() => choose(pack)} title={pack.available ? money(pack.price) : "Sold out"}>{packLabel(pack.pack_size)}</button>)}</div> : <p className="variety-card-single-pack">{packLabel(selected.pack_size)}</p>}
      <div className="variety-card-buy">
        <div><strong>{money(selected.price)}</strong>{selected.compare_at_price && Number(selected.compare_at_price) > Number(selected.price) && <del>{money(selected.compare_at_price)}</del>}<small>{selected.available ? unitPrice(selected) || "In stock" : "Sold out"}</small></div>
        <AddToCart key={selected.id} id={selected.id} available={selected.available} compact name={`${name} (${selected.pack_size})`} stock={selected.stock} />
      </div>
      <button type="button" className="variety-card-compare" aria-pressed={comparing} onClick={() => onCompare(selected)}>{comparing ? <><Icon name="check" size={15} />In comparison</> : "+ Compare"}</button>
    </div>
  </article>;
}

/** Colour scale: every variety placed along one of the family's 1-5 scales, coloured by its swatch. */
export function SpectrumLens({ items, display }: { items: Product[]; display: FamilyDisplay }) {
  const which = display.spectrum_scale, scale = display[which];
  const rated = items.filter(item => levelOf(item, which)).sort((a, b) => levelOf(a, which) - levelOf(b, which) || varietyName(a).localeCompare(varietyName(b)));
  const stops = rated.map(swatchFor);
  return <section className="variety-lens" aria-labelledby="lens-title">
    <div className="variety-lens-head"><h2 id="lens-title">{display.title || `From ${scale.low.toLocaleLowerCase()} to ${scale.high.toLocaleLowerCase()}`}</h2><p>{display.subtitle || `${scale.label}, across ${rated.length} varieties. Tap one to jump to it.`}</p></div>
    <div className="variety-spectrum-bar" aria-hidden="true" style={{ background: stops.length > 1 ? `linear-gradient(90deg, ${stops.join(", ")})` : stops[0] }} />
    <ol className="variety-spectrum">{rated.map(item => <li key={item.id}><a href={`#${anchor(item)}`}><i style={{ background: swatchFor(item) }} aria-hidden="true" /><span>{varietyName(item)}</span><small>{levelWord(scale, levelOf(item, which))}</small></a></li>)}</ol>
    <div className="variety-spectrum-scale" aria-hidden="true"><span>{scale.low}</span><span>{scale.high}</span></div>
  </section>;
}

/** Comparison grid: varieties placed by any two product fields, e.g. Type × Form or Origin × Brand. */
export function MapLens({ items, display }: { items: Product[]; display: FamilyDisplay }) {
  const distinct = (axis: FamilyAxis) => [...new Set(items.map(item => axisValue(item, axis)).filter(Boolean))];
  const rows = distinct(display.map_rows), columns = distinct(display.map_columns);
  const unplaced = items.filter(item => !axisValue(item, display.map_rows) || !axisValue(item, display.map_columns));
  return <section className="variety-lens" aria-labelledby="lens-title">
    <div className="variety-lens-head"><h2 id="lens-title">{display.title || "The range at a glance"}</h2><p>{display.subtitle || `${axisLabels[display.map_rows]} by ${axisLabels[display.map_columns].toLocaleLowerCase()}. Tap a variety to jump to it.`}</p></div>
    <div className="variety-map-scroll"><table className="variety-map">
      <thead><tr><td><span className="variety-map-corner">{axisLabels[display.map_rows]} / {axisLabels[display.map_columns]}</span></td>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{rows.map(row => <tr key={row}><th scope="row">{row}</th>{columns.map(column => {
        const matches = items.filter(item => axisValue(item, display.map_rows) === row && axisValue(item, display.map_columns) === column);
        return <td key={column} data-label={column} className={matches.length ? undefined : "is-empty"}>{matches.length ? <div>{matches.map(item => <a key={item.id} href={`#${anchor(item)}`}><i style={{ background: swatchFor(item) }} aria-hidden="true" /><span>{varietyName(item)}</span></a>)}</div> : <span className="variety-map-empty" aria-label="Not available">–</span>}</td>;
      })}</tr>)}</tbody>
    </table></div>
    {unplaced.length > 0 && <p className="variety-map-more">Also in this range: {unplaced.map((item, index) => <span key={item.id}>{index > 0 && ", "}<a href={`#${anchor(item)}`}>{varietyName(item)}</a></span>)}</p>}
  </section>;
}

const fromPrice = (product: Product) => { const packs = product.variants?.length ? product.variants : [product]; return Math.min(...packs.map(pack => Number(pack.price))); };
function Bar({ level, scale }: { level: number; scale: ScaleSetting }) {
  if (!level) return <span className="variety-table-none">–</span>;
  return <span className="variety-table-bar" aria-label={`${scale.label}: ${level} of 5, ${levelWord(scale, level)}`}><span aria-hidden="true">{[1, 2, 3, 4, 5].map(step => <i key={step} className={step <= level ? "is-on" : undefined} />)}</span><small>{levelWord(scale, level)}</small></span>;
}

/** Comparison table: every variety as one row, so shoppers scan the whole range at once. */
export function TableLens({ items, display }: { items: Product[]; display: FamilyDisplay }) {
  const hasPrimary = items.some(item => levelOf(item, "primary")), hasSecondary = items.some(item => levelOf(item, "secondary"));
  const hasForm = items.some(item => item.preparation || item.variety_group), hasUses = items.some(item => usesOf(item).length);
  return <section className="variety-lens variety-lens-table" aria-labelledby="lens-title">
    <div className="variety-lens-head"><h2 id="lens-title">{display.title || "Compare the whole range"}</h2><p>{display.subtitle || `${items.length} varieties side by side. Select a row to see its packs.`}</p></div>
    <div className="variety-table-scroll"><table className="variety-table">
      <thead><tr><th scope="col">Variety</th>{hasForm && <th scope="col">Type</th>}{hasPrimary && <th scope="col">{display.primary.label}</th>}{hasSecondary && <th scope="col">{display.secondary.label}</th>}{hasUses && <th scope="col">Best for</th>}<th scope="col" className="is-price">From</th></tr></thead>
      <tbody>{items.map(item => <tr key={item.id}>
        <th scope="row"><a href={`#${anchor(item)}`}><i style={{ background: swatchFor(item) }} aria-hidden="true" /><span><strong>{varietyName(item)}</strong>{item.taste_notes && <small>{item.taste_notes}</small>}</span></a></th>
        {hasForm && <td>{[item.variety_group, item.preparation].filter(Boolean).map(value => <span key={value} className="variety-table-chip">{value}</span>)}</td>}
        {hasPrimary && <td><Bar level={levelOf(item, "primary")} scale={display.primary} /></td>}
        {hasSecondary && <td><Bar level={levelOf(item, "secondary")} scale={display.secondary} /></td>}
        {hasUses && <td className="variety-table-uses">{usesOf(item).slice(0, 3).join(", ")}</td>}
        <td className="is-price">{money(String(fromPrice(item)))}</td>
      </tr>)}</tbody>
    </table></div>
  </section>;
}

/** Two-scale map: each variety plotted by both family scales, e.g. Flavour across, Cooking effort up. */
export function PlotLens({ items, display }: { items: Product[]; display: FamilyDisplay }) {
  const placed = items.filter(item => levelOf(item, "primary") && levelOf(item, "secondary"));
  const cells = new Map<string, Product[]>();
  for (const item of placed) { const key = `${levelOf(item, "primary")}-${levelOf(item, "secondary")}`; cells.set(key, [...(cells.get(key) || []), item]); }
  return <section className="variety-lens variety-lens-plot" aria-labelledby="lens-title">
    <div className="variety-lens-head"><h2 id="lens-title">{display.title || "Find your spot"}</h2><p>{display.subtitle || `${display.primary.label} across, ${display.secondary.label.toLocaleLowerCase()} up. Tap a dot to jump to it.`}</p></div>
    <div className="variety-plot">
      <span className="variety-plot-y" aria-hidden="true"><b>{display.secondary.high}</b><em>{display.secondary.label}</em><b>{display.secondary.low}</b></span>
      <div className="variety-plot-area" role="list" aria-label={`${display.primary.label} by ${display.secondary.label}`}>
        {[...cells.entries()].map(([key, group]) => {
          const [x, y] = key.split("-").map(Number);
          return <div key={key} role="listitem" className="variety-plot-cell" style={{ left: `${(x - 0.5) * 20}%`, bottom: `${(y - 0.5) * 20}%` }}>
            {group.map(item => <a key={item.id} href={`#${anchor(item)}`} aria-label={`${varietyName(item)}: ${display.primary.label} ${levelWord(display.primary, x)}, ${display.secondary.label} ${levelWord(display.secondary, y)}`}><i style={{ background: swatchFor(item) }} aria-hidden="true" /><span>{varietyName(item)}</span></a>)}
          </div>;
        })}
      </div>
      <span className="variety-plot-x" aria-hidden="true"><b>{display.primary.low}</b><em>{display.primary.label}</em><b>{display.primary.high}</b></span>
    </div>
    {placed.length < items.length && <p className="variety-map-more">{items.length - placed.length} more {items.length - placed.length === 1 ? "variety is" : "varieties are"} listed below.</p>}
  </section>;
}

/** Colour tiles: paint-chip style swatches, one per variety. */
export function TilesLens({ items, display }: { items: Product[]; display: FamilyDisplay }) {
  const which = display.spectrum_scale;
  const ordered = [...items].sort((a, b) => (levelOf(a, which) || 9) - (levelOf(b, which) || 9));
  return <section className="variety-lens variety-lens-tiles" aria-labelledby="lens-title">
    <div className="variety-lens-head"><h2 id="lens-title">{display.title || "Every shade of the range"}</h2><p>{display.subtitle || "Each tile is one variety. Tap to jump to it."}</p></div>
    <ul className="variety-tiles">{ordered.map((item, index) => <li key={item.id} style={{ ["--delay" as string]: `${index * 35}ms` }}><a href={`#${anchor(item)}`}>
      <span className="variety-tile-chip" style={{ background: swatchFor(item) }} aria-hidden="true" />
      <strong>{varietyName(item)}</strong>
      <small>{[levelWord(display[which], levelOf(item, which)), item.preparation].filter(Boolean).join(" · ") || item.variety_group}</small>
    </a></li>)}</ul>
  </section>;
}

export function FamilyRange({ family, items }: { family: ProductFamily; items: Product[] }) {
  const display = displayFor(family);
  const [use, setUse] = useState(""), [inStock, setInStock] = useState(false), [sort, setSort] = useState("featured");
  const [compared, setCompared] = useState<Product[]>([]), [notice, setNotice] = useState("");
  const lens = resolveLens(family.lens, display, items);
  const uses = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) for (const value of usesOf(item)) counts.set(value, (counts.get(value) || 0) + 1);
    return [...counts.entries()].filter(([, count]) => count < items.length || items.length === 1).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([value]) => value);
  }, [items]);
  const showUses = uses.length > 1 && (display.show_uses || lens === "use");
  const visible = items.filter(item => (!use || usesOf(item).includes(use)) && (!inStock || (item.variants?.length ? item.variants : [item]).some(pack => pack.available)));
  const scaleSort = (which: "primary" | "secondary") => [...visible].sort((a, b) => (levelOf(a, which) || 9) - (levelOf(b, which) || 9));
  const sorted = sort === "primary" ? scaleSort("primary") : sort === "secondary" ? scaleSort("secondary") : sort === "price" ? [...visible].sort((a, b) => Number(a.price) - Number(b.price)) : sort === "name" ? [...visible].sort((a, b) => varietyName(a).localeCompare(varietyName(b))) : visible;
  const allGroups = groupVarieties(sorted);
  const [tab, setTab] = useState("");
  const activeTab = lens === "tabs" ? (allGroups.find(group => group.title === tab) ? tab : allGroups[0]?.title || "") : "";
  const groups = lens === "tabs" ? allGroups.filter(group => group.title === activeTab) : allGroups;
  const sortOptions = [{ value: "featured", label: "Featured" },
    ...(items.some(item => levelOf(item, "primary")) ? [{ value: "primary", label: `${display.primary.label}: ${display.primary.low} first` }] : []),
    ...(items.some(item => levelOf(item, "secondary")) ? [{ value: "secondary", label: `${display.secondary.label}: ${display.secondary.low} first` }] : []),
    { value: "price", label: "Price, low to high" }, { value: "name", label: "Name, A to Z" }];
  function toggle(product: Product) {
    const key = comparisonKey(product);
    if (compared.some(item => comparisonKey(item) === key)) { setNotice(""); setCompared(current => current.filter(item => comparisonKey(item) !== key)); return; }
    if (compared.length >= 3) { setNotice("You can compare up to 3 varieties. Remove one to add another."); return; }
    setNotice("");
    setCompared(current => [...current, product]);
  }
  function updatePack(product: Product) { setCompared(current => current.map(item => comparisonKey(item) === comparisonKey(product) ? product : item)); }
  return <>
    <span id="compare" className="family-anchor" aria-hidden="true" />
    {lens === "spectrum" && <SpectrumLens items={items} display={display} />}
    {lens === "map" && <MapLens items={items} display={display} />}
    {lens === "table" && <TableLens items={items} display={display} />}
    {lens === "plot" && <PlotLens items={items} display={display} />}
    {lens === "tiles" && <TilesLens items={items} display={display} />}
    {showUses && <section className={`variety-uses${lens === "use" ? " is-lead" : ""}`} aria-labelledby="variety-uses-title">
      <h2 id="variety-uses-title">{lens === "use" && display.title ? display.title : display.uses_title}</h2>
      {lens === "use" && display.subtitle && <p>{display.subtitle}</p>}
      <div role="group" aria-labelledby="variety-uses-title"><button type="button" aria-pressed={!use} onClick={() => setUse("")}>All {items.length}</button>{uses.map(value => <button type="button" key={value} aria-pressed={use === value} onClick={() => setUse(use === value ? "" : value)}>{value}</button>)}</div>
    </section>}
    <span id="varieties" className="family-anchor" aria-hidden="true" />
    <div className="variety-toolbar">
      <p role="status">{use ? `${visible.length} of ${items.length} varieties suit ${use.toLocaleLowerCase()}` : `${visible.length} ${visible.length === 1 ? "variety" : "varieties"}`}</p>
      {lens !== "tabs" && groups.length > 1 && <nav aria-label="Jump to a group">{groups.map(group => <a key={group.title} href={`#group-${slug(group.title)}`}>{group.title} <small>{group.products.length}</small></a>)}</nav>}
      <label className="variety-toggle"><input type="checkbox" checked={inStock} onChange={event => setInStock(event.target.checked)} />In stock only</label>
      <div className="variety-sort"><span id="variety-sort-label">Sort</span><CatalogSelect name="sort" label="Sort varieties" value={sort} onChange={setSort} options={sortOptions} /></div>
    </div>
    {lens === "tabs" && allGroups.length > 1 && <div className="variety-tabs" role="tablist" aria-label={display.title || "Variety types"}>{allGroups.map(group => <button type="button" role="tab" key={group.title} aria-selected={group.title === activeTab} onClick={() => setTab(group.title)}><span>{group.title}</span><small>{group.products.length}</small><span className="variety-tab-swatches" aria-hidden="true">{group.products.slice(0, 5).map(item => <i key={item.id} style={{ background: swatchFor(item) }} />)}</span></button>)}</div>}
    {notice && <p className="variety-notice" role="status">{notice}</p>}
    {groups.map(group => <section key={`${lens}-${group.title}`} className="variety-group" id={`group-${slug(group.title)}`} aria-labelledby={`group-${slug(group.title)}-title`}>
      {lens !== "tabs" && groups.length > 1 && <div className="variety-group-head"><h2 id={`group-${slug(group.title)}-title`}>{group.title}</h2><span>{group.products.length} {group.products.length === 1 ? "variety" : "varieties"}</span></div>}
      <ul className="variety-grid">{group.products.map(product => <li key={comparisonKey(product)}><VarietyCard product={product} display={display} comparing={compared.some(item => comparisonKey(item) === comparisonKey(product))} onCompare={toggle} onPackChange={updatePack} /></li>)}</ul>
    </section>)}
    {!visible.length && <div className="family-empty"><h2>No varieties match</h2><p>Try another option, or include sold-out varieties.</p><button type="button" className="button" onClick={() => { setUse(""); setInStock(false); }}>Show all varieties</button></div>}
    <FamilyComparison range={family.name} products={compared} display={display} onRemove={product => setCompared(current => current.filter(item => comparisonKey(item) !== comparisonKey(product)))} onClear={() => setCompared([])} />
  </>;
}
