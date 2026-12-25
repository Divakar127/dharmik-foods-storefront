"use client";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { Cart, Customer } from "../shared/commerce";
import type { Combo } from "../shared/combos";
import { track } from "../shared/tracking";
import { Icon } from "./icons";

// Requests never hang silently: after 20 seconds they fail with a clear, retryable message.
const requestTimeout = 20_000;
export async function shopRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const timeout = AbortSignal.timeout(requestTimeout);
  const signal = init?.signal && "any" in AbortSignal ? AbortSignal.any([init.signal, timeout]) : init?.signal || timeout;
  let response: Response;
  try { response = await fetch(`/api/shop/${path}`, { ...init, signal, headers: { "Content-Type": "application/json", ...init?.headers }, cache: "no-store" }); }
  catch(reason) {
    if (timeout.aborted && !init?.signal?.aborted) throw new Error("This is taking longer than usual. Check your connection and try again.");
    if ((reason as Error).name === "AbortError") throw reason;
    throw new Error("We couldn’t reach the store. Check your connection and try again.");
  }
  const body = response.status === 204 ? null : await response.json();
  if (!response.ok) {
    const detail = body?.detail;
    throw new Error(typeof detail === "string" ? detail : Array.isArray(detail) ? detail.map((e: { msg: string }) => e.msg).join(". ") : "Unable to complete this request.");
  }
  return body as T;
}
type State = { user: Customer | null; cart: Cart | null; loading: boolean; error: string; refresh: () => Promise<void>; notifyChange: () => void; change: (id: number, quantity: number) => Promise<void>; addCombo: (combo: Combo) => Promise<void>; busy: boolean; pendingProductIds: number[] };
const Context = createContext<State | null>(null);
export function CommerceProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Customer | null>(null), [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true), [error, setError] = useState("");
  const [pendingProductIds, setPendingProductIds] = useState<number[]>([]);
  const cartRef = useRef<Cart | null>(null), pending = useRef(new Set<number>());
  const cartRevision = useRef(0);
  const mutations = useRef<Promise<void>>(Promise.resolve());
  const busy = pendingProductIds.length > 0;
  const locking = useRef(false);
  const syncChannel = useRef<BroadcastChannel | null>(null);
  const notifyChange = useCallback(() => syncChannel.current?.postMessage("changed"), []);
  const lastRefresh = useRef(0), refreshing = useRef<Promise<void> | null>(null);
  const refresh = useCallback(() => {
    if (refreshing.current) return refreshing.current;
    const operation = (async () => {
      const revision = cartRevision.current;
      setError("");
      try {
        const me = await fetch("/api/shop/auth/me", { cache: "no-store" });
        if (!me.ok && me.status !== 401) throw new Error("Your account could not be loaded. Please try again.");
        setUser(me.ok ? await me.json() : null);
        const next = await shopRequest<Cart>("cart");
        if (revision === cartRevision.current) { cartRef.current = next; setCart(next); }
        lastRefresh.current = Date.now();
      } catch(e) { setError((e as Error).message); }
      finally { setLoading(false); }
    })();
    refreshing.current = operation;
    void operation.finally(() => { refreshing.current = null; });
    return operation;
  }, []);
  useEffect(() => {
    void refresh();
    // Modal focus changes and quick tab switches should not reload the shell.
    // Explicit refreshes (sign-in, profile edits) and cross-tab changes stay immediate.
    const focus = () => { if (!locking.current && Date.now() - lastRefresh.current > 60_000) void refresh(); };
    const changed = () => { if (!locking.current) void refresh(); };
    window.addEventListener("focus", focus);
    const channel = new BroadcastChannel("df-shop");
    syncChannel.current = channel;
    channel.onmessage = changed;
    return () => { channel.close(); syncChannel.current = null; window.removeEventListener("focus", focus); };
  }, [refresh]);
  async function change(id: number, quantity: number) {
    if (!cartRef.current) throw new Error("Please wait for your cart to finish loading.");
    if (pending.current.has(id)) throw new Error("This product is already being updated.");
    pending.current.add(id); setPendingProductIds([...pending.current]); locking.current = true;
    // The backend versions the entire cart. Serialize mutations, but show busy
    // feedback only on products the customer actually clicked.
    const operation = mutations.current.then(async () => {
      try {
        const next = await shopRequest<Cart>("cart/items", { method: "PUT", body: JSON.stringify({ product_id: id, quantity, version: cartRef.current!.version }) });
        const before = cartRef.current?.items.find(i => i.product_id === id)?.quantity || 0, line = next.items.find(i => i.product_id === id);
        cartRevision.current++; cartRef.current = next; setCart(next); setError("");
        notifyChange();
        if (line && line.quantity > before) track("add_to_cart", [{ id, name: line.name, price: line.unit_price, quantity: line.quantity - before }]);
      } catch(e) { await refresh(); throw e; }
    });
    mutations.current = operation.catch(() => {});
    try { await operation; }
    finally {
      pending.current.delete(id); setPendingProductIds([...pending.current]);
      locking.current = pending.current.size > 0;
    }
  }
  async function addCombo(combo: Combo) {
    if (!cartRef.current) throw new Error("Please wait for your cart to finish loading.");
    const operation = mutations.current.then(async () => {
      try {
        const next = await shopRequest<Cart>(`cart/combos/${combo.id}`, { method: "POST", body: JSON.stringify({ version: cartRef.current!.version }) });
        cartRevision.current++; cartRef.current = next; setCart(next); setError("");
        notifyChange();
        track("add_to_cart", combo.items.map(item => ({ id: item.product_id, name: item.name, price: item.price, quantity: item.quantity })), combo.price);
      } catch(e) { await refresh(); throw e; }
    });
    mutations.current = operation.catch(() => {});
    await operation;
  }
  return <Context.Provider value={{ user, cart, loading, error, refresh, notifyChange, change, addCombo, busy, pendingProductIds }}>{children}</Context.Provider>;
}
export function useCommerce() { const state = useContext(Context); if (!state) throw new Error("CommerceProvider required"); return state; }
export function AddToCart({ id, available, detailed = false, compact = false, name = "product", stock = 99 }: { id: number; available: boolean; detailed?: boolean; compact?: boolean; name?: string; stock?: number }) {
  const { cart, loading, pendingProductIds, change, error } = useCommerce();
  const busy = pendingProductIds.includes(id);
  const [notice, setNotice] = useState(""); const [failed, setFailed] = useState(false);
  const current = cart?.items.find(i => i.product_id === id)?.quantity || 0;
  async function setQuantity(quantity: number) {
    setNotice(""); setFailed(false);
    try { await change(id, quantity); setNotice(quantity > current ? "Added to cart" : quantity === 0 ? "Removed from cart" : "Quantity updated"); }
    catch(e) { setFailed(true); setNotice((e as Error).message); }
  }
  const label = !available ? `${name} is unavailable` : busy ? `Updating ${name}` : `Add ${name} to cart${current ? `, ${current} already in cart` : ""}`;
  return <div className={`add-cart-wrap${detailed ? " detailed" : ""}${compact ? " compact" : ""}`}>{compact && current > 0 ? <div className="card-quantity-control" role="group" aria-label={`Quantity for ${name}`} aria-busy={busy}><button type="button" aria-label={`Decrease ${name}`} disabled={loading || busy || !cart} onClick={() => void setQuantity(current - 1)}>−</button><output aria-live="polite" aria-label={`${name} quantity`}>{busy ? <><span className="card-update-spinner" aria-hidden="true"/><span className="sr-only">Updating quantity</span></> : current}</output><button type="button" aria-label={`Increase ${name}`} disabled={!available || loading || busy || !cart || current >= Math.min(99, stock)} onClick={() => void setQuantity(current + 1)}>+</button></div> : <button type="button" className="add-cart-button" aria-label={compact ? label : undefined} title={compact ? label : undefined} aria-busy={busy} onClick={() => void setQuantity(current + 1)} disabled={!available || loading || busy || !cart || current >= Math.min(99, stock)}>{compact ? <>{!available ? "Sold out" : busy ? "Adding…" : <>Add <Icon name="plus" size={15}/></>}</> : <><Icon name="cart" size={17}/>{!available ? "Unavailable" : busy ? "Updating…" : "Add to cart"}</>}{current > 0 && <span className={compact ? "card-cart-count" : undefined} aria-hidden={compact || undefined}>{compact ? current : `(${current})`}</span>}</button>}{(notice || (error && !cart)) && <p role={failed || error ? "alert" : "status"} className={failed || error ? "cart-feedback failed" : compact ? "sr-only" : "cart-feedback"}>{notice || error}{notice === "Added to cart" && <> · <Link href="/cart">View cart</Link></>}</p>}</div>;
}
