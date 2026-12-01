"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Footer } from "../../components/shell";
import { Icon } from "../../components/icons";
import { useSignIn } from "../../components/sign-in-dialog";
import { shopRequest, useCommerce } from "../../components/commerce";
import type { Customer, Order } from "../../shared/commerce";
import { ThemePreference } from "../../shared/theme";
import { normalizePhone, validPhone } from "../../shared/phone";
import { money } from "../../shared/catalog";
import "./account.css";

function date(value: string) {
  return new Date(value).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric", timeZone:"Asia/Kolkata" });
}
function itemLabel(order: Order) {
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return `${count} ${count === 1 ? "item" : "items"}`;
}
export default function Account() {
  const { user, loading, error:serviceError, refresh } = useCommerce();
  const { openSignIn } = useSignIn();
  const [orders, setOrders] = useState<Order[]>([]), [ordersLoading, setOrdersLoading] = useState(false), [ordersError, setOrdersError] = useState("");
  const [ordersAttempt, setOrdersAttempt] = useState(0), [orderFilter, setOrderFilter] = useState("all");
  const [name, setName] = useState(""), [phone, setPhone] = useState(""), [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState(""), [error, setError] = useState(""), [saving, setSaving] = useState(false), [signingOut, setSigningOut] = useState(false);
  const userId = user?.id;
  useEffect(() => {
    if (user) { setName(user.name); setPhone(user.phone || ""); setEditing(!user.profile_complete || user.name === "Customer"); }
    else { setName(""); setPhone(""); setEditing(false); setNotice(""); }
  }, [userId]);
  useEffect(() => { if (user && !editing) { setName(user.name); setPhone(user.phone || ""); } }, [user, editing]);
  useEffect(() => {
    const controller = new AbortController();
    setOrders([]); setOrdersError(""); setOrderFilter("all");
    if (!userId) { setOrdersLoading(false); return; }
    setOrdersLoading(true);
    void shopRequest<Order[]>("orders", { signal:controller.signal }).then(result => { if (!controller.signal.aborted) setOrders(result); }).catch(reason => { if (!controller.signal.aborted) setOrdersError(reason.message); }).finally(() => { if (!controller.signal.aborted) setOrdersLoading(false); });
    return () => controller.abort();
  }, [userId, ordersAttempt]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving || signingOut) return;
    if (!validPhone(phone)) { setError("Enter a valid mobile number, including your country code."); return; }
    setSaving(true); setError(""); setNotice("");
    try {
      await shopRequest<Customer>("auth/me", { method:"PATCH", body:JSON.stringify({ name:name.trim(), phone:normalizePhone(phone) }) });
      await refresh(); setEditing(false); setNotice("Your profile has been updated.");
    } catch(reason) { setError((reason as Error).message); }
    finally { setSaving(false); }
  }
  async function logout() {
    if (signingOut || saving) return;
    setSigningOut(true); setError(""); setNotice("");
    try { await shopRequest("auth/logout", { method:"POST" }); setOrders([]); await refresh(); }
    catch(reason) { setError((reason as Error).message); }
    finally { setSigningOut(false); }
  }
  const filteredOrders = orders.filter(order => orderFilter === "all" || (orderFilter === "paid" ? order.payment_status === "paid" : order.payment_status !== "paid"));
  const initials = user?.name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase();

  return <><main id="main-content" className="container commerce-page account-page">
    <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <span>My profile</span></nav>
    <div className="account-heading"><div className="account-heading-person"><span className="account-avatar" aria-hidden="true">{user ? initials : <Icon name="user" size={24}/>}</span><div><h1>{user ? `Hello, ${user.name.split(" ")[0]}.` : "My profile"}</h1><p>{user ? "Your details and orders, together." : "Your details, preferences and order history."}</p></div></div><Link href="/products" className="text-link"><span className="account-shop-desktop">Continue shopping</span><span className="account-shop-mobile">Shop</span><Icon name="arrow" size={15}/></Link></div>
    {(error || serviceError) && <p role="alert" className="commerce-alert">{error || serviceError}</p>}
    {notice && <p role="status" className="commerce-success">{notice}</p>}
    {loading ? <div className="account-loading" role="status">Loading your profile…</div> : !user ? <div className="account-guest-grid"><section className="account-card account-guest"><h2>Your account, one code away.</h2><p>Sign in with your WhatsApp number to view your profile and orders.</p><button type="button" className="button" onClick={openSignIn}>Sign in</button></section><ThemePreference/></div> : <div className="account-workspace">
      <aside className="account-personal"><section className="account-card"><div className="account-card-heading"><h2>Personal details</h2>{!editing && <button type="button" className="account-edit-button" disabled={saving || signingOut} onClick={() => { setName(user.name); setPhone(user.phone || ""); setEditing(true); setNotice(""); setError(""); }}>Edit details</button>}</div>
        {editing ? <form onSubmit={save} className="account-edit-form"><label htmlFor="profile-name">Full name</label><input id="profile-name" autoComplete="name" required minLength={2} maxLength={120} value={name} disabled={saving || signingOut} onChange={event => setName(event.target.value)}/><label htmlFor="profile-phone">Contact number</label><input id="profile-phone" type="tel" autoComplete="tel" required minLength={10} maxLength={24} placeholder="Mobile number with country code" value={phone} disabled={saving || signingOut} onChange={event => setPhone(event.target.value)}/><small>{user.phone_verified && normalizePhone(phone) === user.phone ? "Verified through WhatsApp." : "Changing your contact number requires verification of the new number."}</small><div className="account-edit-actions"><button type="submit" className="button" disabled={saving || signingOut}>{saving ? "Saving…" : "Save changes"}</button><button type="button" className="quiet-button" disabled={saving || signingOut} onClick={() => { setEditing(false); setError(""); }}>Cancel</button></div></form> : <dl className="account-details"><div><dt>Full name</dt><dd>{user.name}</dd></div><div><dt>Contact number {user.phone_verified && <span className="account-verified"><Icon name="check" size={11}/>Verified</span>}</dt><dd>{user.phone || "Not added"}</dd></div><div><dt>Email address</dt><dd>{user.email || <span className="muted">Not linked</span>}</dd></div><div><dt>Member since</dt><dd>{date(user.created_at)}</dd></div></dl>}
        <div className="account-security-row"><span><Icon name="shield" size={14}/>Your account</span><button type="button" className="quiet-button" disabled={saving || signingOut} onClick={() => void logout()}>{signingOut ? "Signing out…" : "Sign out"}</button></div>
      </section><ThemePreference/></aside>
      <section className="account-card account-orders" aria-labelledby="account-orders-title"><div className="account-card-heading"><h2 id="account-orders-title">Your orders</h2>{!ordersLoading && !ordersError && <span className="account-order-count">{orders.length}</span>}</div>
        {orders.length > 0 && <div className="account-order-tabs" role="group" aria-label="Filter order history">{[{value:"all",label:"All orders"},{value:"pending",label:"To pay"},{value:"paid",label:"Paid"}].map(option => <button type="button" key={option.value} aria-pressed={orderFilter === option.value} onClick={() => setOrderFilter(option.value)}>{option.label}</button>)}</div>}
        {ordersLoading ? <div className="account-orders-loading" role="status">Loading your orders…</div> : ordersError ? <div className="account-orders-empty" role="alert"><h3>We couldn’t load your orders</h3><p>{ordersError}</p><button type="button" className="button" onClick={() => setOrdersAttempt(value => value + 1)}>Try again</button></div> : orders.length === 0 ? <div className="account-orders-empty"><span className="account-empty-icon"><Icon name="jar" size={27}/></span><h3>No orders yet</h3><p>Your orders will appear here after checkout.</p><Link href="/products" className="button">Explore products <Icon name="arrow" size={15}/></Link></div> : filteredOrders.length === 0 ? <div className="account-orders-empty"><h3>No matching orders</h3><p>Choose another order status to see more.</p></div> : <div className="account-order-list">{filteredOrders.map(order => <Link key={order.id} href={`/orders/${order.id}`} className="account-order-row"><div className="account-order-info"><strong>{order.number}</strong><small>{date(order.created_at)} · {itemLabel(order)}</small></div><div className="account-order-value"><strong>{money(order.total)}</strong><span className={`account-payment-status ${order.payment_status === "paid" ? "paid" : "pending"}`}>{order.payment_status === "paid" ? (order.fulfillment_status === "review_required" ? "Paid · Store review" : "Paid") : "Awaiting payment"}</span></div><Icon name="arrow" size={17}/></Link>)}</div>}
      </section>
    </div>}
  </main><Footer/></>;
}
