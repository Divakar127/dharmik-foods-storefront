"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Product } from "../shared/catalog";
import { useT } from "../shared/i18n";
import { closeUp, rupees } from "../shared/scan";
import { clearStallList, restoreFoods, setLiked, useStallList } from "../shared/stall-list";
import { useCommerce } from "./commerce";
import { Icon } from "./icons";
import { LogoLoader } from "./logo-loader";
import { OptimizedImage } from "./optimized-image";
import { ScanSheet } from "./scan-sheet";

export function StallListPage() {
  const { t } = useT();
  const { foods, shelves } = useStallList();
  const { cart, loading, change } = useCommerce();
  const router = useRouter();
  const [ready, setReady] = useState(false), [scanning, setScanning] = useState(false), [ordering, setOrdering] = useState(false), [clearing, setClearing] = useState(false), [error, setError] = useState("");
  // undefined: not loaded yet. null: no longer sold.
  const [products, setProducts] = useState<Record<number, Product | null>>({}), [failed, setFailed] = useState(false), [retry, setRetry] = useState(0);
  const ids = foods.map(food => food.id), wanted = [...ids].sort((a, b) => a - b).join(".");

  // The link in the WhatsApp message carries the liked foods, so the list opens on any phone or computer.
  useEffect(() => {
    const url = new URL(location.href), sent = url.searchParams.get("items");
    if (sent) {
      restoreFoods(sent.split(".").filter(id => /^\d{1,9}$/.test(id)).map(Number));
      url.searchParams.delete("items");
      history.replaceState(history.state, "", url.pathname + url.search);
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready || !wanted) return;
    const controller = new AbortController();
    setFailed(false);
    Promise.allSettled(wanted.split(".").map(async id => {
      const response = await fetch(`/api/products/${id}`, { signal: controller.signal, cache: "no-store" });
      if (!response.ok && response.status !== 404) throw new Error("Catalog unavailable");
      return [Number(id), response.ok ? await response.json() as Product : null] as const;
    })).then(results => {
      if (controller.signal.aborted) return;
      setProducts(known => ({ ...known, ...Object.fromEntries(results.flatMap(r => r.status === "fulfilled" ? [r.value] : [])) }));
      setFailed(results.some(r => r.status === "rejected"));
    });
    return () => controller.abort();
  }, [ready, wanted, retry]);

  const shown = foods.flatMap(food => { const product = products[food.id]; return product ? [{ ...food, product }] : []; });
  const waiting = foods.some(food => products[food.id] === undefined) && !failed;
  const liked = shown.filter(food => food.liked && food.product.available), sum = liked.reduce((total, food) => total + Number(food.product.price), 0);
  const today = [...foods, ...shelves].every(item => new Date(item.at).toDateString() === new Date().toDateString());

  // Send the liked foods; with none marked, send everything on the list.
  const sending = shown.some(food => food.liked) ? shown.filter(food => food.liked) : shown;
  const origin = ready ? location.origin : "";
  const message = [t("list.message"), "", ...sending.map(({ product: p }) => `• ${p.name}, ${p.pack_size}, ${rupees(p.price)}`), ...shelves.map(shelf => `• ${shelf.name}: ${origin}${shelf.path}`),
    ...(sending.length ? ["", t("list.messageLink"), `${origin}/my-list?items=${sending.map(food => food.id).join(".")}`] : [])].join("\n");

  async function order() {
    if (ordering) return;
    setOrdering(true); setError("");
    try {
      for (const food of liked) if (!cart?.items.some(item => item.product_id === food.id)) await change(food.id, 1);
      router.push("/cart");
    } catch (e) { setError((e as Error).message); setOrdering(false); }
  }

  if (!ready) return <LogoLoader label={t("list.loading")}/>;
  const sheet = scanning && <ScanSheet onClose={() => setScanning(false)}/>;
  const again = <button type="button" className="sl-scan" onClick={() => setScanning(true)}><Icon name="scan" size={26}/>{t("list.scan")}</button>;
  // Nothing scanned yet, or nothing on the list is sold any more.
  if (!shelves.length && (!foods.length || (!waiting && !failed && !shown.length))) return <section className="stall-list sl-none"><h1>{t("list.emptyTitle")}</h1><p>{t("list.emptyText")}</p>{again}<Link className="scan-go" href="/shop">{t("list.browse")}</Link>{sheet}</section>;
  return <section className="stall-list">
    <div className="sl-main">
      <h1>{t(today ? "list.title" : "list.titleBefore")}</h1><p>{t("list.intro")}</p>
      {failed && <p className="sl-problem" role="alert">{t("list.failed")} <button type="button" onClick={() => setRetry(n => n + 1)}>{t("list.retry")}</button></p>}
      {waiting && !shown.length && <LogoLoader label={t("list.loading")}/>}
      <ul>{shown.map(({ id, liked, product: p }) => <li key={id}>
        <Link className="sl-photo" href={`/products/${id}`} tabIndex={-1} aria-hidden="true"><OptimizedImage src={closeUp(p)} alt="" width={160} height={160} sizes="96px"/></Link>
        <div><Link href={`/products/${id}`}>{p.name}</Link><small>{t("chart.price", { price: rupees(p.price), pack: p.pack_size })}{!p.available && ` · ${t("chart.soldOut")}`}</small></div>
        <button type="button" className="sl-like" aria-pressed={liked} aria-label={`${t("list.like")}: ${p.name}`} onClick={() => setLiked(id, !liked)}>{t(liked ? "list.liked" : "list.like")}</button></li>)}
      {shelves.map(shelf => <li key={shelf.path} className="sl-shelf"><span className="sl-photo" aria-hidden="true"><Icon name="grid" size={28}/></span><div><Link href={shelf.path}>{shelf.name}</Link><small>{t("list.shelf")}</small></div><Link className="sl-like" href={shelf.path} aria-label={`${t("list.open")}: ${shelf.name}`}>{t("list.open")}</Link></li>)}</ul>
      <div className="sl-tools">{again}{clearing
        ? <span className="sl-clear">{t("list.clearAsk")} <button type="button" onClick={() => { clearStallList(); setClearing(false); }}>{t("list.clearYes")}</button><button type="button" onClick={() => setClearing(false)}>{t("list.clearNo")}</button></span>
        : <button type="button" className="sl-clear" onClick={() => setClearing(true)}>{t("list.clear")}</button>}</div>
    </div>
    <aside className="scan-bar sl-send">
      <a className="scan-go" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer"><Icon name="send" size={22}/>{t("list.send")}</a>
      <small>{t("list.sendHow")}</small>
      <button type="button" disabled={!liked.length || loading || ordering} aria-busy={ordering} onClick={() => void order()}>{ordering ? t("again.adding") : liked.length ? t(liked.length === 1 ? "list.orderOne" : "list.order", { n: liked.length, amount: rupees(sum) }) : t("list.orderNone")}</button>
      {error && <p role="alert">{error}</p>}
    </aside>
    {sheet}
  </section>;
}
