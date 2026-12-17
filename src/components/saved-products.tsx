"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Product } from "../shared/catalog";
import { money } from "../shared/catalog";
import { allDepartmentColumns } from "../shared/department-menu";
import { useSaved } from "./saved";
import { useCommerce } from "./commerce";
import { ProductCard } from "./product-card";
import { Icon } from "./icons";

type Sort = "recent" | "oldest" | "price-asc" | "price-desc" | "name";
const sorts: { value: Sort; label: string }[] = [
  { value:"recent", label:"Recently saved" },
  { value:"oldest", label:"First saved" },
  { value:"price-asc", label:"Price: low to high" },
  { value:"price-desc", label:"Price: high to low" },
  { value:"name", label:"Name A–Z" },
];

export function SavedProducts() {
  const { ids, ready, toggle } = useSaved();
  const { cart, change, loading:cartLoading } = useCommerce();
  const [products, setProducts] = useState<Product[]>([]);
  const [missing, setMissing] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [sort, setSort] = useState<Sort>("recent");
  const [adding, setAdding] = useState(false), [addNotice, setAddNotice] = useState("");
  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    setLoading(true); setError(false);
    Promise.allSettled(ids.map(async id => {
      const response = await fetch(`/api/products/${id}`, { signal: controller.signal, cache: "no-store" });
      if (response.status === 404) return { id, product: null };
      if (!response.ok) throw new Error("Catalog unavailable");
      return { id, product: await response.json() as Product };
    })).then(results => {
      if (controller.signal.aborted) return;
      const found: Product[] = []; const unavailable: number[] = [];
      for (const result of results) if (result.status === "fulfilled") result.value.product ? found.push(result.value.product) : unavailable.push(result.value.id);
      setProducts(found); setMissing(unavailable); setError(results.some(r => r.status === "rejected")); setLoading(false);
    });
    return () => controller.abort();
  }, [ids, ready, retry]);

  // Unsaving keeps the loaded data; only show products that are still on the list.
  const visible = useMemo(() => {
    const order = new Map(ids.map((id, index) => [id, index]));
    const list = products.filter(product => order.has(product.id));
    const by: Record<Sort, (a: Product, b: Product) => number> = {
      recent: (a, b) => order.get(b.id)! - order.get(a.id)!,
      oldest: (a, b) => order.get(a.id)! - order.get(b.id)!,
      "price-asc": (a, b) => Number(a.price) - Number(b.price),
      "price-desc": (a, b) => Number(b.price) - Number(a.price),
      name: (a, b) => a.name.localeCompare(b.name),
    };
    return [...list].sort(by[sort]);
  }, [products, ids, sort]);
  const inCart = new Set(cart?.items.map(line => line.product_id) || []);
  const addable = visible.filter(product => product.available && product.stock > 0 && !inCart.has(product.id));
  const availableCount = visible.filter(product => product.available).length;
  const total = visible.filter(product => product.available).reduce((sum, product) => sum + Number(product.price), 0);

  async function addAll() {
    if (adding || !addable.length) return;
    setAdding(true); setAddNotice("");
    let added = 0, failed = 0;
    for (const product of addable) { try { await change(product.id, 1); added++; } catch { failed++; } }
    setAdding(false);
    setAddNotice(failed ? `${added} added to your cart. ${failed} could not be added.` : `${added} ${added === 1 ? "item" : "items"} added to your cart.`);
  }

  const count = ids.length;
  const showTools = ready && !loading && visible.length > 0;
  // One compact row: title and summary on the left, sort and bulk action on the right.
  const hero = <div className="wishlist-bar">
    <div className="wishlist-bar-title">
      <h1 id="wishlist-title">Wishlist</h1>
      {ready && <span className="wishlist-count">{count}</span>}
      {showTools && <p className="wishlist-summary">{availableCount} available · {money(String(total))} total</p>}
    </div>
    {showTools && <div className="wishlist-bar-tools">
      <label className="wishlist-sort"><span className="sr-only">Sort wishlist</span><select value={sort} onChange={event => setSort(event.target.value as Sort)}>{sorts.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select><Icon name="chevron-down" size={15}/></label>
      <button type="button" className="wishlist-primary-button" disabled={adding || cartLoading || !addable.length} onClick={() => void addAll()}><Icon name="cart" size={16}/>{adding ? "Adding…" : addable.length ? `Add ${addable.length} to cart` : "All in cart"}</button>
    </div>}
  </div>;

  if (!ready || loading) return <>{hero}<div className="wishlist-skeleton" role="status" aria-label="Loading saved foods">{Array.from({ length:Math.min(Math.max(ids.length, 4), 8) }, (_, index) => <span key={index}/>)}</div></>;
  if (count === 0) return <>{hero}<section className="wishlist-empty" aria-labelledby="wishlist-empty-title">
    <span className="wishlist-empty-icon" aria-hidden="true"><Icon name="heart" size={34}/></span>
    <h2 id="wishlist-empty-title">Your wishlist is empty</h2>
    <p>Tap the heart on any product to save it here. It’s an easy way to build your next shop.</p>
    <Link className="button" href="/products#catalog">Explore products <Icon name="arrow" size={15}/></Link>
    <div className="wishlist-empty-departments"><p>Start with a department</p><div>{allDepartmentColumns.map(column => column.href && <Link key={column.title} href={column.href}>{column.title}</Link>)}</div></div>
  </section></>;

  return <>
    {hero}
    {addNotice && <p role="status" className="wishlist-notice"><Icon name="check" size={15}/>{addNotice} <Link href="/cart">View cart</Link></p>}
    {error && <p role="alert" className="detail-notice">Some products could not be loaded. <button className="retry-button" onClick={() => setRetry(r => r + 1)}>Try again</button></p>}
    <div className="products saved-products">
      {visible.map(p => <ProductCard key={p.id} product={p}/>)}
      {missing.filter(id => ids.includes(id)).map(id => <article key={id} className="saved-missing"><span className="saved-missing-icon" aria-hidden="true"><Icon name="close" size={20}/></span><h3>No longer available</h3><p>This product has been removed from the catalog.</p><button onClick={() => toggle(id)}>Remove from wishlist</button></article>)}
    </div>
  </>;
}
