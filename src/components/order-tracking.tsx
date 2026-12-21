"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import type { Order, ReturnRequest } from "../shared/commerce";
import { money } from "../shared/catalog";
import { shopRequest } from "./commerce";

const STEPS = [["processing", "Confirmed"], ["packed", "Packed"], ["shipped", "Shipped"], ["out_for_delivery", "Out for delivery"], ["delivered", "Delivered"]] as const;
const when = (value: string) => new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Progress bar, courier details and the order's timeline. */
export function OrderProgress({ order }: { order: Order }) {
  const status = order.fulfillment_status;
  const stopped = status === "cancelled" || status === "returned_to_origin";
  const reached = STEPS.findIndex(([key]) => key === status);
  const shipment = order.shipment;
  const events = [...(order.events || [])].reverse();
  return <section className="commerce-panel order-progress" aria-labelledby="progress-title">
    <div className="order-progress-head"><h2 id="progress-title">{order.status_label || "Order status"}</h2>
      {order.return_by && order.can_return && <small>Returns open until {new Date(order.return_by).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}</small>}</div>
    {!stopped && status !== "on_hold" && <ol className="progress-steps">{STEPS.map(([key, label], index) => <li key={key} className={index <= reached ? "is-done" : undefined} aria-current={index === reached ? "step" : undefined}><span aria-hidden="true"/>{label}</li>)}</ol>}
    {shipment && <div className="shipment-card"><div><small>Courier</small><strong>{shipment.courier}</strong></div><div><small>Tracking number</small><strong>{shipment.tracking_number}</strong></div>
      {shipment.tracking_url && <a className="button" href={shipment.tracking_url} target="_blank" rel="noopener noreferrer">Track with courier ↗</a>}</div>}
    {shipment?.activities?.length ? <details className="shipment-scans"><summary>Courier updates ({shipment.activities.length})</summary><ul>{[...shipment.activities].reverse().map((a, i) => <li key={i}><strong>{a.status}</strong><small>{[a.location, a.at].filter(Boolean).join(" · ")}</small></li>)}</ul></details> : null}
    {events.length > 0 && <ul className="order-timeline">{events.map((event, index) => <li key={index}><span aria-hidden="true"/><div><strong>{event.note}</strong><small>{when(event.at)}</small></div></li>)}</ul>}
    {(order.refunds || []).length > 0 && <div className="refund-list"><h3>Refunds</h3>{order.refunds!.map(r => <p key={r.id}>{money(r.amount)} · {r.status === "processed" ? (r.method === "manual" ? "Paid to you" : "Refunded to your payment method") : r.status === "failed" ? "Delayed — we're on it" : "Processing (usually 5–7 working days)"}</p>)}</div>}
  </section>;
}

export function CancelOrder({ order, onUpdate }: { order: Order; onUpdate: (order: Order) => void }) {
  const [open, setOpen] = useState(false), [reason, setReason] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState("");
  if (!order.can_cancel) return null;
  const paid = order.payment_status === "paid";
  async function cancel(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { onUpdate(await shopRequest<Order>(`orders/${order.id}/cancel`, { method: "POST", body: JSON.stringify({ reason }) })); setOpen(false); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  if (!open) return <button type="button" className="quiet-button" onClick={() => setOpen(true)}>Cancel order</button>;
  return <form className="commerce-panel cancel-panel" onSubmit={cancel}><h2>Cancel this order?</h2>
    <p>{paid ? `We'll refund ${money(order.total)} to your original payment method.` : "Nothing has been charged."} This can't be undone.</p>
    <label>Reason <span className="muted">(optional)</span><input value={reason} maxLength={300} onChange={e => setReason(e.target.value)} disabled={busy}/></label>
    {error && <p className="commerce-alert" role="alert">{error}</p>}
    <div className="order-actions"><button className="button danger-button" disabled={busy}>{busy ? "Cancelling…" : "Yes, cancel order"}</button><button type="button" className="quiet-button" disabled={busy} onClick={() => setOpen(false)}>Keep order</button></div>
  </form>;
}

const REASONS: [string, string][] = [["damaged", "Arrived damaged"], ["wrong_item", "Wrong item sent"], ["missing_item", "Item missing from parcel"], ["expired", "Expired or near expiry"], ["quality", "Quality not as expected"], ["other", "Other"]];
const RETURN_STATUS: Record<string, string> = { requested: "Requested — we'll review it within a day", approved: "Approved", received: "Received", rejected: "Not approved", refunded: "Refunded", replaced: "Replacement on its way" };

export function Returns({ order }: { order: Order }) {
  const [items, setItems] = useState<ReturnRequest[]>([]), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [qty, setQty] = useState<Record<number, number>>({}), [reason, setReason] = useState("damaged"), [details, setDetails] = useState(""), [resolution, setResolution] = useState<"refund" | "replacement">("refund");
  useEffect(() => { if (order.fulfillment_status === "delivered") shopRequest<ReturnRequest[]>(`orders/${order.id}/returns`).then(setItems).catch(() => {}); }, [order.id, order.fulfillment_status]);
  const claimed = (id: number) => items.filter(r => r.status !== "rejected").flatMap(r => r.items).filter(i => i.product_id === id).reduce((n, i) => n + i.quantity, 0);
  async function submit(event: FormEvent) {
    event.preventDefault();
    const lines = Object.entries(qty).filter(([, n]) => n > 0).map(([id, n]) => ({ product_id: Number(id), quantity: n }));
    if (!lines.length) { setError("Choose at least one item and quantity."); return; }
    setBusy(true); setError("");
    try { const created = await shopRequest<ReturnRequest>(`orders/${order.id}/returns`, { method: "POST", body: JSON.stringify({ items: lines, reason, details, resolution }) }); setItems([created, ...items]); setOpen(false); setQty({}); setDetails(""); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  if (!order.can_return && !items.length) return null;
  return <section className="commerce-panel returns-panel" aria-labelledby="returns-title"><h2 id="returns-title">Returns &amp; replacements</h2>
    {items.map(r => <article key={r.id} className="return-row"><div><strong>{r.number}</strong><small>{r.items.map(i => `${i.quantity} × ${i.name}`).join(", ")} · {r.reason_label}</small></div><span className={`return-status status-${r.status}`}>{RETURN_STATUS[r.status] || r.status}{r.status === "refunded" ? ` · ${money(r.refund_amount)}` : ""}{r.replacement_order_number ? ` · ${r.replacement_order_number}` : ""}</span></article>)}
    {order.can_return && !open && <><p className="muted">Something wrong with your order? Tell us within the return window and we'll make it right.</p><button type="button" className="quiet-button" onClick={() => setOpen(true)}>Report a problem</button></>}
    {open && <form className="commerce-form return-form" onSubmit={submit}>
      <fieldset disabled={busy}><legend>Which items?</legend>{order.items.map(line => { const left = line.quantity - claimed(line.product_id); return <label key={line.product_id} className="return-item"><span>{line.name}<small>{left} of {line.quantity} can be returned</small></span><select value={qty[line.product_id] || 0} disabled={left <= 0} onChange={e => setQty({ ...qty, [line.product_id]: Number(e.target.value) })}>{Array.from({ length: left + 1 }, (_, n) => <option key={n} value={n}>{n}</option>)}</select></label>; })}</fieldset>
      <label>What went wrong?<select value={reason} onChange={e => setReason(e.target.value)} disabled={busy}>{REASONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label>Details<textarea required minLength={5} maxLength={1000} rows={3} value={details} onChange={e => setDetails(e.target.value)} disabled={busy} placeholder="For damage, describe the pack and contents. Keep the item until we confirm."/></label>
      <fieldset className="payment-methods" disabled={busy}><legend>What would you like?</legend>{(["refund", "replacement"] as const).map(value => <label key={value} className={resolution === value ? "is-selected" : undefined}><input type="radio" name="resolution" checked={resolution === value} onChange={() => setResolution(value)}/><span><strong>{value === "refund" ? "Refund" : "Replacement"}</strong><small>{value === "refund" ? (order.payment_method === "cod" ? "Paid to your UPI or bank account" : "To your original payment method") : "We send the same item again, free"}</small></span></label>)}</fieldset>
      {error && <p className="commerce-alert" role="alert">{error}</p>}
      <div className="order-actions"><button className="button" disabled={busy}>{busy ? "Sending…" : "Send request"}</button><button type="button" className="quiet-button" disabled={busy} onClick={() => setOpen(false)}>Cancel</button></div>
    </form>}
  </section>;
}

export function ReviewPrompt({ order }: { order: Order }) {
  if (!order.can_review) return null;
  return <section className="commerce-panel review-prompt"><h2>How was everything?</h2><p className="muted">Your review helps other families choose well.</p>
    <div className="review-prompt-links">{order.items.map(line => <Link key={line.product_id} href={`/products/${line.product_id}#reviews`}>Rate {line.name} →</Link>)}</div></section>;
}
