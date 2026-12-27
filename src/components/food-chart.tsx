"use client";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import type { Product } from "../shared/catalog";
import { useT } from "../shared/i18n";
import { closeUp, rupees } from "../shared/scan";
import { setLiked, useStallList } from "../shared/stall-list";
import { useCommerce } from "./commerce";
import { Icon } from "./icons";
import { OptimizedImage } from "./optimized-image";

const measures = [
  { key: "fibre_g", label: "chart.fibre", order: "chart.mostFibre", sign: -1 },
  { key: "sugar_g", label: "chart.sugar", order: "chart.leastSugar", sign: 1 },
  { key: "protein_g", label: "chart.protein", order: "chart.mostProtein", sign: -1 },
] as const;

/** Foods with no figures are stored as zeros, so a food is only compared when something was filled in. */
const comparable = (p: Product) => /^per 100 g$/i.test((p.nutrition_basis || "").trim()) && measures.some(m => Number(p[m.key]) > 0);

function Add({ product }: { product: Product }) {
  const { cart, loading, pendingProductIds, change } = useCommerce();
  const { t } = useT();
  const [error, setError] = useState("");
  const count = cart?.items.find(item => item.product_id === product.id)?.quantity || 0, busy = pendingProductIds.includes(product.id);
  const locked = loading || busy || !cart;
  const set = (quantity: number) => { setError(""); change(product.id, quantity).catch(e => setError((e as Error).message)); };
  return <>{count
    ? <div className="fc-step" role="group" aria-label={product.name} aria-busy={busy}><button type="button" aria-label={t("chart.less", { name: product.name })} disabled={locked} onClick={() => set(count - 1)}>−</button><output aria-live="polite">{count}</output><button type="button" aria-label={t("chart.more", { name: product.name })} disabled={locked || !product.available || count >= Math.min(99, product.stock)} onClick={() => set(count + 1)}>+</button></div>
    : <button type="button" className="fc-add" aria-label={`${t("chart.add")}: ${product.name}`} disabled={locked || !product.available} aria-busy={busy} onClick={() => set(1)}>{product.available ? busy ? <span className="inline-spinner" aria-hidden="true"/> : t("chart.add") : t("chart.soldOut")}</button>}
    {error && <p className="fc-error" role="alert">{error}</p>}</>;
}

/** The food is the chart: each photo grows with its fibre, sugar or protein, and the foods re-order themselves. */
export function FoodChart({ title, products }: { title: string; products: Product[] }) {
  const { t } = useT();
  const { cart } = useCommerce();
  const { foods } = useStallList();
  const charted = products.filter(comparable), others = products.filter(p => !charted.includes(p));
  const usable = measures.filter(m => charted.some(p => Number(p[m.key]) > 0));
  const [chosen, setChosen] = useState<(typeof measures)[number]["key"]>("fibre_g");
  const measure = usable.find(m => m.key === chosen) || usable[0];
  const list = useRef<HTMLUListElement>(null), before = useRef<Map<string, DOMRect> | null>(null);
  const rows = () => [...(list.current?.querySelectorAll<HTMLElement>(":scope > li") || [])];

  // The list really is in the new order (screen readers follow it); each food then glides from its old place.
  useLayoutEffect(() => {
    const from = before.current; before.current = null;
    if (!from || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    for (const row of rows()) {
      const old = from.get(row.dataset.id!), now = row.getBoundingClientRect();
      if (!old) continue;
      const x = old.left - now.left, y = old.bottom - now.bottom;
      if (x || y) row.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: "none" }], { duration: 550, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
  }, [chosen]);
  function choose(key: typeof chosen) {
    if (key === measure?.key) return;
    before.current = new Map(rows().map(row => [row.dataset.id!, row.getBoundingClientRect()]));
    setChosen(key);
  }

  const top = measure ? Math.max(...charted.map(p => Number(p[measure.key]))) : 0;
  const sorted = measure ? [...charted].sort((a, b) => measure.sign * (Number(a[measure.key]) - Number(b[measure.key]))) : [];
  const count = cart?.item_count || 0;
  return <><section className="food-chart" aria-labelledby="chart-title">
    <div className="fc-intro">
      <h1 id="chart-title">{title}</h1>
      {measure && <><p>{t("chart.intro")}</p>
        <div className="fc-measures" role="group" aria-label={t("chart.compare")}>{usable.map(m => <button type="button" key={m.key} aria-pressed={m === measure} onClick={() => choose(m.key)}>{t(m.label)}</button>)}</div>
        <p className="fc-order" aria-live="polite">{t(measure.order)}</p></>}
    </div>
    {measure && <ul ref={list} className="fc-foods" style={{ ["--fc-count" as string]: Math.min(4, sorted.length) }}>{sorted.map((p, index) => {
      const liked = foods.some(food => food.id === p.id && food.liked);
      return <li key={p.id} data-id={p.id} style={{ ["--share" as string]: top ? Number(p[measure.key]) / top : 0 }}>
        <div className="fc-bar"><Link href={`/products/${p.id}`} className="fc-photo" tabIndex={-1} aria-hidden="true"><OptimizedImage src={closeUp(p)} alt="" width={720} height={540} sizes="(max-width:860px) 100vw, 420px" loading={index < 3 ? "eager" : "lazy"}/></Link><strong>{Number(p[measure.key])} g</strong></div>
        <div className="fc-label"><div className="fc-name"><Link href={`/products/${p.id}`}>{p.name}</Link><small>{t("chart.price", { price: rupees(p.price), pack: p.pack_size })}</small></div>
          <button type="button" className="fc-like" aria-pressed={liked} aria-label={t("list.keep", { name: p.name })} onClick={() => setLiked(p.id, !liked)}><Icon name="heart" size={22}/></button><Add product={p}/></div>
      </li>;
    })}</ul>}
    <div className="fc-foot">
      {others.map(p => <div className="fc-other" key={p.id}><OptimizedImage src={closeUp(p)} alt="" width={96} height={96} sizes="48px"/><span><strong>{p.name}</strong>, {t("chart.price", { price: rupees(p.price), pack: p.pack_size })}</span><Link href={`/products/${p.id}`} aria-label={`${t("chart.view")}: ${p.name}`}>{t("chart.view")}</Link></div>)}
      {!products.length && <p>{t("chart.empty")}</p>}
      {measure && <p className="fc-sample">{t("chart.sample")}</p>}
      <p className="fc-note">{t("chart.note")}</p>
    </div>
  </section>
  <div className="scan-bar fc-cart"><div><strong aria-live="polite">{count && cart ? `${t(count === 1 ? "cart.item" : "cart.items", { n: count })}, ${rupees(cart.total)}` : t("cart.emptyTitle")}</strong><Link className="scan-go" href="/cart">{t("again.viewCart")}</Link></div><p>{t("chart.note")}</p></div></>;
}
