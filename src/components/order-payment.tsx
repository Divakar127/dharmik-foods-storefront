"use client";
import { useEffect, useRef, useState } from "react";
import { shopRequest } from "./commerce";
import type { Order } from "../shared/commerce";
import { money } from "../shared/catalog";

type Config = { enabled: boolean; test_mode: boolean };
type Verification = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type Checkout = { open: () => void; on: (event: string, handler: () => void) => void };
type Options = { key: string; order_id: string; amount: number; currency: string; name: string; description: string;
  prefill: { name: string; email: string; contact: string }; theme: { color: string };
  handler: (response: Verification) => void; modal: { ondismiss: () => void } };
declare global { interface Window { Razorpay?: new (options: Options) => Checkout } }
let sdkPromise: Promise<void> | undefined;
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  if (!sdkPromise) sdkPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    const timer = setTimeout(() => fail(), 15000);
    function fail() { clearTimeout(timer); script.remove(); sdkPromise = undefined; reject(Error("Payment checkout could not load. Please check your connection and try again.")); }
    script.src = "https://checkout.razorpay.com/v1/checkout.js"; script.async = true;
    script.onload = () => { clearTimeout(timer); if (window.Razorpay) resolve(); else fail(); };
    script.onerror = fail; document.head.append(script);
  });
  return sdkPromise;
}

export function OrderPayment({ order, onUpdate }: { order: Order; onUpdate: (order: Order) => void }) {
  const [config, setConfig] = useState<Config | null>(null), [busy, setBusy] = useState(false), [notice, setNotice] = useState("");
  const started = useRef(false);
  useEffect(() => { shopRequest<Config>("payments/config").then(setConfig).catch(() => setNotice("Payment availability could not be checked. Please refresh this page.")); }, []);
  useEffect(() => {
    if (!config?.enabled || started.current || order.payment_status !== "unpaid") return;
    started.current = true;
    if (new URLSearchParams(location.search).get("pay") === "1") {
      history.replaceState(null, "", location.pathname);
      void pay();
    } else if (order.gateway_order_id) { void check(); }
  }, [config?.enabled, order.id]);
  async function check() {
    setBusy(true); setNotice("");
    try {
      const updated = await shopRequest<Order>(`orders/${order.id}/payment/status`, { method: "POST" });
      onUpdate(updated);
      if (updated.payment_status !== "paid") setNotice("No captured payment yet. If your bank shows a debit, wait a moment and check again before paying.");
    } catch (e) { setNotice((e as Error).message); }
    finally { setBusy(false); }
  }
  async function pay() {
    if (busy) return;
    setBusy(true); setNotice("");
    try {
      await loadCheckout();
      const data = await shopRequest<{ key_id: string; gateway_order_id: string; amount: number; currency: string; name: string; description: string }>(`orders/${order.id}/payment`, { method: "POST" });
      const checkout = new window.Razorpay!({ key: data.key_id, order_id: data.gateway_order_id, amount: data.amount,
        currency: data.currency, name: data.name, description: data.description,
        prefill: { name: order.customer.name, email: order.customer.email, contact: order.customer.phone }, theme: { color: "#17634c" },
        handler: async response => {
          setNotice("Confirming your payment…");
          try { onUpdate(await shopRequest<Order>(`orders/${order.id}/payment/verify`, { method: "POST", body: JSON.stringify(response) })); setNotice(""); }
          catch (e) { setNotice(`${(e as Error).message} Use Check payment status before retrying.`); }
          finally { setBusy(false); }
        },
        modal: { ondismiss: () => { setBusy(false); setNotice("Checkout closed. Your order is saved and you can return to payment here."); } }
      });
      checkout.on("payment.failed", () => { setNotice("The payment attempt failed. You can retry in checkout or close it and check the order status here."); });
      checkout.open();
    } catch (e) { setNotice((e as Error).message); setBusy(false); }
  }
  if (order.payment_status === "paid") return <section className="commerce-info payment-panel" aria-live="polite"><strong>Payment received</strong><p>{order.billing_note}</p>{config?.test_mode && <p>Test payment · No real money collected.</p>}</section>;
  return <section className="commerce-panel payment-panel" aria-labelledby="payment-title"><h2 id="payment-title">Complete your payment</h2>
    {config?.test_mode && <p className="commerce-info">Razorpay test mode · No real money will be collected.</p>}
    {config?.enabled ? <><p>Pay {money(order.total)} securely through Razorpay. Available methods are shown at checkout.</p><div className="order-actions"><button type="button" className="button" onClick={() => void pay()} disabled={busy}>{busy ? "Payment in progress…" : `Pay ${money(order.total)}`}</button><button type="button" className="quiet-button" disabled={busy} onClick={() => void check()}>Check payment status</button></div></> : <p>{config ? "Online payment is being set up. Your order is saved; please return when payment becomes available." : "Checking payment availability…"}</p>}
    {notice && <p role="status" className="commerce-alert">{notice}</p>}
  </section>;
}
