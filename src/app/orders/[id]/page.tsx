"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { Footer } from "../../../components/shell";
import { LogoLoader } from "../../../components/logo-loader";
import { DiscountLine } from "../../../components/coupon-box";
import { trackPurchase } from "../../../shared/tracking";
import { shopRequest } from "../../../components/commerce";
import type { Order } from "../../../shared/commerce";
import { OrderPayment } from "../../../components/order-payment";
import { CancelOrder, OrderProgress, ReviewPrompt, Returns } from "../../../components/order-tracking";
import { money } from "../../../shared/catalog";
import { BuyAgain, RepeatOrder } from "../../../components/growth";

function heading(order: Order) {
  if (order.fulfillment_status === "cancelled") return "This order was cancelled.";
  if (order.fulfillment_status === "delivered") return "Your order was delivered.";
  if (order.payment_status === "paid" || order.payment_status === "cod_pending" || order.payment_method === "replacement") return "Thank you for your order.";
  return "Complete your order.";
}
function badge(order: Order) {
  const method = order.payment_method === "cod" ? "Cash on delivery" : order.payment_method === "replacement" ? "Free replacement" : "";
  if (order.payment_status === "unpaid") return "Awaiting payment";
  if (order.payment_status === "refunded") return `Refunded · ${order.status_label}`;
  return [method || (order.payment_status === "paid" ? "Paid" : ""), order.status_label].filter(Boolean).join(" · ");
}
function received(order: Order) {
  return order.payment_status === "paid" || order.payment_status === "refunded" ? order.total : "0";
}

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [order, setOrder] = useState<Order | null>(null), [error, setError] = useState("");
  useEffect(() => { shopRequest<Order>(`orders/${id}`).then(setOrder).catch(e => setError(e.message)); }, [id]);
  useEffect(() => { if (order && order.fulfillment_status !== "cancelled" && (order.payment_status === "cod_pending" || (order.payment_status === "paid" && order.payment_method !== "replacement"))) trackPurchase(order); }, [order]);
  const cod = order?.payment_method === "cod";
  const due = order && (order.payment_status === "unpaid" || order.payment_status === "cod_pending") ? order.total : "0";
  return <><main id="main-content" className="container commerce-page order-page"><nav className="breadcrumb"><Link href="/account">My account</Link> / <span>Order summary</span></nav>
    {error ? <div className="commerce-alert" role="alert">{error} <Link href="/account">Go to your account →</Link></div> : !order ? <LogoLoader label="Loading your order"/> : <>
      <div className="page-heading"><p className="eyebrow">DHARMIK FOODS</p><h1>{heading(order)}</h1><p>{order.number} · {new Date(order.created_at).toLocaleString("en-IN")}</p><span className="unpaid-badge">{badge(order)}</span>{order.delivery_slot && order.fulfillment_status !== "cancelled" && <p className="order-slot">Delivery slot: <strong>{order.delivery_slot.label}</strong></p>}</div>
      {order.payment_method !== "cod" && order.payment_method !== "replacement" && order.fulfillment_status !== "cancelled" && <OrderPayment order={order} onUpdate={setOrder}/>}
      {order.payment_status !== "unpaid" && <OrderProgress order={order}/>}
      <ReviewPrompt order={order}/>
      <Returns order={order}/>
      <RepeatOrder order={order}/>
      <article className="order-document"><header className="document-header"><div><h2>Dharmik Foods</h2><p>Order summary · {order.number}</p></div><button className="quiet-button print-button" onClick={() => window.print()}>Print / Save PDF ↗</button></header>
        <div className="document-details"><section><h3>Customer</h3><p>{order.customer.name}<br/>{order.customer.email}<br/>{order.customer.phone}</p></section><section><h3>Deliver to</h3><p>{order.shipping_address.recipient}<br/>{order.shipping_address.line1}<br/>{order.shipping_address.line2 && <>{order.shipping_address.line2}<br/></>}{order.shipping_address.city}, {order.shipping_address.state} {order.shipping_address.postal_code}<br/>India{order.gift && <><br/>{order.gift.recipient_phone}</>}</p></section>{order.gift && <section><h3>Gift</h3><p className="gift-message">From {order.gift.sender_name}{order.gift.message && <><br/>{order.gift.message}</>}</p></section>}</div>
        <div className="order-table-wrap"><table className="order-table"><thead><tr><th>Product / SKU</th><th>Quantity</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>{order.items.map(i => <tr key={i.product_id}><td><strong>{i.name}</strong><small>{i.sku} · {i.variant_label && i.variant_label !== i.pack_size ? `${i.variant_label} · ` : ""}{i.pack_size}</small></td><td>{i.quantity}</td><td>{money(i.unit_price)}</td><td>{money(i.line_total)}</td></tr>)}</tbody></table></div>
        <dl className="document-totals"><div><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
          <DiscountLine bill={order} code={order.coupon?.code}/>
          {Number(order.points_discount || 0) > 0 && <div><dt>Reward points ({order.points_redeemed})</dt><dd>−{money(order.points_discount!)}</dd></div>}
          <div><dt>Shipping</dt><dd>Free</dd></div><div className="bill-total"><dt>Total (INR)</dt><dd>{money(order.total)}</dd></div>
          <div><dt>Payment {cod ? "(cash on delivery)" : "received"}</dt><dd>{money(received(order))}</dd></div>
          {Number(order.refunded_total || 0) > 0 && <div><dt>Refunded</dt><dd>−{money(order.refunded_total!)}</dd></div>}
          {order.fulfillment_status !== "cancelled" && <div><dt>{cod ? "Pay on delivery" : "Amount due"}</dt><dd>{money(due || "0")}</dd></div>}</dl>
        <div className="commerce-info"><strong>{order.payment_status === "paid" ? "Payment recorded." : cod && order.payment_status === "cod_pending" ? "Pay on delivery." : order.payment_status === "unpaid" ? "Awaiting payment." : "Order update."}</strong><p>{order.billing_note} This order summary is not a tax invoice.</p></div>
      </article>
      <div className="order-actions"><BuyAgain order={order}/><Link href="/products#catalog" className="quiet-button">Continue shopping →</Link><CancelOrder order={order} onUpdate={setOrder}/><Link href="/account" className="text-link">View all your orders</Link></div>
    </>}</main><Footer/></>;
}
