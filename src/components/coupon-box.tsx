"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, ChevronDown, TicketPercent, X } from "lucide-react";
import type { AppliedCombo, Cart } from "../shared/commerce";
import { money } from "../shared/catalog";
import { shopRequest, useCommerce } from "./commerce";
import "./coupon-box.css";

/** Apply or remove one promo code. The server re-checks it on every bill. */
export function CouponBox({ cart }: { cart: Cart }) {
  const { refresh } = useCommerce();
  const [code, setCode] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false), [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  async function send(value: string) {
    setBusy(true); setError("");
    try { await shopRequest<Cart>("cart/coupon", { method: "PUT", body: JSON.stringify({ code: value, version: cart.version }) }); setCode(""); setOpen(false); await refresh(); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  function apply(event: FormEvent) { event.preventDefault(); if (code.trim()) void send(code.trim()); }
  const coupon = cart.coupon;

  if (coupon) {
    const off = Number(cart.discount || 0) - Number(cart.combo_discount || 0);
    const saving = coupon.valid && off > 0 ? `You save ${money(off.toFixed(2))}` : "";
    return <div className={`promo-applied${coupon.valid ? "" : " is-invalid"}`} role="status">
      <span className="promo-applied-icon" aria-hidden="true">{coupon.valid ? <Check size={16} strokeWidth={2.5}/> : <TicketPercent size={16}/>}</span>
      <span className="promo-applied-copy">
        <span className="promo-applied-code">{coupon.code}</span>
        <small>{coupon.valid ? [saving, coupon.label].filter(Boolean).join(" · ") : coupon.message}</small>
      </span>
      <button type="button" className="promo-remove" disabled={busy} onClick={() => void send("")} aria-label={`Remove promo code ${coupon.code}`}>{busy ? <span className="inline-spinner" aria-hidden="true"/> : <X size={16}/>}</button>
    </div>;
  }

  return <div className={`promo${open ? " is-open" : ""}`}>
    <button type="button" className="promo-toggle" aria-expanded={open} aria-controls="promo-panel" onClick={() => { setOpen(o => !o); setError(""); }}>
      <TicketPercent size={18} aria-hidden="true"/><span>Have a promo code?</span><ChevronDown size={16} className="promo-chevron" aria-hidden="true"/>
    </button>
    {open && <form id="promo-panel" className="promo-form" onSubmit={apply}>
      <label htmlFor="coupon-code" className="sr-only">Promo code</label>
      <div className={`promo-field${error ? " has-error" : ""}`}>
        <input ref={input} id="coupon-code" value={code} onChange={e => { setCode(e.target.value.toUpperCase()); setError(""); }} maxLength={24} autoComplete="off" spellCheck={false} placeholder="Enter promo code" disabled={busy} aria-invalid={!!error} aria-describedby={error ? "coupon-error" : undefined}/>
        <button type="submit" disabled={busy || !code.trim()}>{busy ? <span className="inline-spinner" aria-hidden="true"/> : "Apply"}</button>
      </div>
      {error && <p id="coupon-error" className="promo-error" role="alert">{error}</p>}
    </form>}
  </div>;
}

/** Combo savings and any other discount, on separate lines. `discount` is the two together. */
export function DiscountLine({ bill, code }: { bill: { discount?: string; combo_discount?: string; combos?: AppliedCombo[] }; code?: string }) {
  const other = Number(bill.discount || 0) - Number(bill.combo_discount || 0);
  return <>
    {(bill.combos || []).map(combo => <div key={combo.id} className="bill-discount"><dt>{combo.name}{combo.sets > 1 ? <small> (× {combo.sets})</small> : null}</dt><dd>−{money(combo.discount)}</dd></div>)}
    {other > 0.004 && <div className="bill-discount"><dt>Discount{code ? <small> ({code})</small> : null}</dt><dd>−{money(other.toFixed(2))}</dd></div>}
  </>;
}
