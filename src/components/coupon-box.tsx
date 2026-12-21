"use client";
import { useState, type FormEvent } from "react";
import type { Cart } from "../shared/commerce";
import { shopRequest, useCommerce } from "./commerce";

/** Apply or remove one promo code. The server re-checks it on every bill. */
export function CouponBox({ cart }: { cart: Cart }) {
  const { refresh } = useCommerce();
  const [code, setCode] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  async function send(value: string) {
    setBusy(true); setError("");
    try { await shopRequest<Cart>("cart/coupon", { method: "PUT", body: JSON.stringify({ code: value, version: cart.version }) }); setCode(""); await refresh(); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  function apply(event: FormEvent) { event.preventDefault(); if (code.trim()) void send(code.trim()); }
  const coupon = cart.coupon;
  if (coupon) return <div className={`coupon-applied${coupon.valid ? "" : " is-invalid"}`} role="status">
    <div><strong>{coupon.code}</strong><small>{coupon.valid ? coupon.label + (coupon.description ? ` · ${coupon.description}` : "") : coupon.message}</small></div>
    <button type="button" className="text-link" disabled={busy} onClick={() => void send("")}>{busy ? "Removing…" : "Remove"}</button>
  </div>;
  return <form className="coupon-form" onSubmit={apply}>
    <label htmlFor="coupon-code">Promo code</label>
    <div><input id="coupon-code" value={code} onChange={e => setCode(e.target.value.toUpperCase())} maxLength={24} autoComplete="off" spellCheck={false} placeholder="Enter code" disabled={busy} aria-invalid={!!error} aria-describedby={error ? "coupon-error" : undefined}/>
      <button type="submit" className="quiet-button" disabled={busy || !code.trim()}>{busy ? "Checking…" : "Apply"}</button></div>
    {error && <p id="coupon-error" className="coupon-error" role="alert">{error}</p>}
  </form>;
}

export function DiscountLine({ discount, code }: { discount?: string; code?: string }) {
  if (!discount || Number(discount) <= 0) return null;
  const amount = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(discount));
  return <div className="bill-discount"><dt>Discount{code ? <small> ({code})</small> : null}</dt><dd>−{amount}</dd></div>;
}
