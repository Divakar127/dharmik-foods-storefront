"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Footer } from "../../components/shell";
import { Icon, type IconName } from "../../components/icons";
import { useSignIn } from "../../components/sign-in-dialog";
import { shopRequest, useCommerce } from "../../components/commerce";
import { useSaved } from "../../components/saved";
import { initialsFor } from "../../components/shop-links";
import type { Customer, Order } from "../../shared/commerce";
import { ThemePreference } from "../../shared/theme";
import { normalizePhone, validPhone } from "../../shared/phone";
import { money } from "../../shared/catalog";
import { BuyAgainRail, RepeatPlansCard, RewardsCard, WhatsAppPreferences } from "../../components/growth";
import { LanguageSwitcher } from "../../shared/i18n";
import "./account.css";

function date(value: string) {
  return new Date(value).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric", timeZone:"Asia/Kolkata" });
}
function itemLabel(order: Order) {
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return `${count} ${count === 1 ? "item" : "items"}`;
}
type Stat = { label: string; value: string | number; icon: IconName; href: string; tone?: "warm" };

export default function Account() {
  const { user, cart, loading, error:serviceError, refresh, notifyChange } = useCommerce();
  const { ids:savedIds } = useSaved();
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
  // Links such as /account#orders arrive before the signed-in layout renders; scroll once it exists.
  useEffect(() => {
    if (!userId || !window.location.hash) return;
    const target = document.getElementById(window.location.hash.slice(1));
    target?.scrollIntoView({ block:"start" });
  }, [userId]);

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
    try { await shopRequest("auth/logout", { method:"POST" }); setOrders([]); notifyChange(); await refresh(); }
    catch(reason) { setError((reason as Error).message); }
    finally { setSigningOut(false); }
  }
  function startEditing() {
    if (!user) return;
    setName(user.name); setPhone(user.phone || ""); setEditing(true); setNotice(""); setError("");
    document.getElementById("details")?.scrollIntoView({ block:"start", behavior:"smooth" });
  }
  const filteredOrders = orders.filter(order => orderFilter === "all" || (orderFilter === "paid" ? order.payment_status !== "unpaid" : order.payment_status === "unpaid"));
  const awaiting = orders.filter(order => order.payment_status === "unpaid").length;
  const cartCount = cart?.item_count || 0;
  const stats: Stat[] = [
    { label:"Orders placed", value:ordersLoading ? "–" : orders.length, icon:"box", href:"#orders" },
    { label:"Awaiting payment", value:ordersLoading ? "–" : awaiting, icon:"lock", href:"#orders", tone:awaiting ? "warm" : undefined },
    { label:"In your wishlist", value:savedIds.length, icon:"heart", href:"/saved" },
    { label:"In your cart", value:cartCount, icon:"cart", href:"/cart" },
  ];

  return <><main id="main-content" className="container commerce-page account-page">
    <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <span>My account</span></nav>
    {(error || serviceError) && <p role="alert" className="commerce-alert">{error || serviceError}</p>}
    {notice && <p role="status" className="commerce-success">{notice}</p>}
    {loading ? <div className="account-skeleton" role="status" aria-label="Loading your profile"><span/><span/><span/></div>
    : !user ? <GuestAccount onSignIn={openSignIn} saved={savedIds.length} cartCount={cartCount}/>
    : <>
      <section className="account-hero" aria-labelledby="account-title">
        <div className="account-hero-person">
          <span className="account-hero-avatar" aria-hidden="true">{initialsFor(user.name)}</span>
          <div>
            <p className="account-hero-eyebrow">Member since {date(user.created_at)}</p>
            <h1 id="account-title">Hello, {user.name.split(" ")[0]}</h1>
            <p className="account-hero-meta">
              {user.phone && <span><Icon name="user" size={14}/>{user.phone}{user.phone_verified && <b className="account-verified"><Icon name="check" size={11}/>Verified</b>}</span>}
              {user.email && <span>{user.email}</span>}
            </p>
          </div>
        </div>
        <div className="account-hero-actions">
          <button type="button" className="account-hero-button is-light" onClick={startEditing} disabled={saving || signingOut}>Edit profile</button>
          <Link href="/products" className="account-hero-button">Continue shopping <Icon name="arrow" size={15}/></Link>
        </div>
        <ul className="account-stats">{stats.map(stat => <li key={stat.label}><Link href={stat.href} className={stat.tone === "warm" ? "is-warm" : undefined}><span className="account-stat-icon"><Icon name={stat.icon} size={18}/></span><span><strong>{stat.value}</strong><small>{stat.label}</small></span></Link></li>)}</ul>
      </section>

      <div className="account-layout">
        <aside className="account-sidenav" aria-label="Account sections">
          <p>My account</p>
          <a href="#orders"><Icon name="box" size={17}/>Orders</a>
          <a href="#details"><Icon name="user" size={17}/>Personal details</a>
          <a href="#preferences"><Icon name="leaf" size={17}/>Preferences</a>
          <p>Shopping</p>
          <Link href="/saved"><Icon name="heart" size={17}/>Wishlist{savedIds.length > 0 && <b>{savedIds.length}</b>}</Link>
          <Link href="/cart"><Icon name="cart" size={17}/>Cart{cartCount > 0 && <b>{cartCount}</b>}</Link>
          <Link href="/contact"><Icon name="help" size={17}/>Help &amp; support</Link>
          <button type="button" className="account-sidenav-signout" disabled={saving || signingOut} onClick={() => void logout()}><Icon name="logout" size={17}/>{signingOut ? "Signing out…" : "Sign out"}</button>
        </aside>

        <div className="account-main">
          <section className="account-card account-orders" id="orders" aria-labelledby="account-orders-title">
            <div className="account-card-heading">
              <div><h2 id="account-orders-title">Your orders</h2><p>Payment status, bills and order details.</p></div>
              {orders.length > 0 && <div className="account-order-tabs" role="group" aria-label="Filter order history">{[{value:"all",label:"All"},{value:"pending",label:"To pay"},{value:"paid",label:"Placed"}].map(option => <button type="button" key={option.value} aria-pressed={orderFilter === option.value} onClick={() => setOrderFilter(option.value)}>{option.label}</button>)}</div>}
            </div>
            {ordersLoading ? <div className="account-skeleton is-rows" role="status" aria-label="Loading your orders"><span/><span/><span/></div>
            : ordersError ? <div className="account-orders-empty" role="alert"><h3>We couldn’t load your orders</h3><p>{ordersError}</p><button type="button" className="button" onClick={() => setOrdersAttempt(value => value + 1)}>Try again</button></div>
            : orders.length === 0 ? <div className="account-orders-empty"><span className="account-empty-icon"><Icon name="box" size={28}/></span><h3>No orders yet</h3><p>When you place an order, you can follow its payment and download the bill here.</p><Link href="/products" className="button">Start shopping <Icon name="arrow" size={15}/></Link></div>
            : filteredOrders.length === 0 ? <div className="account-orders-empty"><h3>No matching orders</h3><p>Choose another status to see more.</p></div>
            : <div className="account-order-list">{filteredOrders.map(order => { const paid = order.payment_status !== "unpaid"; return <Link key={order.id} href={`/orders/${order.id}`} className="account-order-row">
                <span className="account-order-thumb" aria-hidden="true"><Icon name="box" size={20}/></span>
                <div className="account-order-info"><strong>Order {order.number}</strong><small>Placed {date(order.created_at)} · {itemLabel(order)}</small></div>
                <span className={`account-payment-status ${paid ? "paid" : "pending"}`}><i/>{paid ? (order.status_label || "Paid") + (order.payment_method === "cod" && order.payment_status === "cod_pending" ? " · Pay on delivery" : "") : "Awaiting payment"}</span>
                <strong className="account-order-total">{money(order.total)}</strong>
                <Icon name="arrow" size={17}/>
              </Link>; })}</div>}
          </section>

          <RepeatPlansCard/>
          <BuyAgainRail/>
          <div className="account-columns">
            <RewardsCard/>
            <WhatsAppPreferences/>
          </div>

          <div className="account-columns">
            <section className="account-card" id="details" aria-labelledby="account-details-title">
              <div className="account-card-heading"><div><h2 id="account-details-title">Personal details</h2><p>Used for delivery and order updates.</p></div>{!editing && <button type="button" className="account-edit-button" disabled={saving || signingOut} onClick={startEditing}>Edit</button>}</div>
              {editing ? <form onSubmit={save} className="account-edit-form">
                <label htmlFor="profile-name">Full name</label><input id="profile-name" autoComplete="name" required minLength={2} maxLength={120} value={name} disabled={saving || signingOut} onChange={event => setName(event.target.value)}/>
                <label htmlFor="profile-phone">Contact number</label><input id="profile-phone" type="tel" autoComplete="tel" required minLength={10} maxLength={24} placeholder="Mobile number with country code" value={phone} disabled={saving || signingOut} onChange={event => setPhone(event.target.value)}/>
                <small>{user.phone_verified && normalizePhone(phone) === user.phone ? "Verified through WhatsApp." : "Changing your contact number requires verification of the new number."}</small>
                <div className="account-edit-actions"><button type="submit" className="button" disabled={saving || signingOut}>{saving ? "Saving…" : "Save changes"}</button><button type="button" className="quiet-button" disabled={saving || signingOut} onClick={() => { setEditing(false); setError(""); }}>Cancel</button></div>
              </form> : <dl className="account-details">
                <div><dt>Full name</dt><dd>{user.name}</dd></div>
                <div><dt>Contact number {user.phone_verified && <span className="account-verified"><Icon name="check" size={11}/>Verified</span>}</dt><dd>{user.phone || <span className="muted">Not added</span>}</dd></div>
                <div><dt>Email address</dt><dd>{user.email || <span className="muted">Not linked</span>}</dd></div>
                <div><dt>Member since</dt><dd>{date(user.created_at)}</dd></div>
              </dl>}
            </section>
            <section className="account-card account-preferences" id="preferences" aria-labelledby="account-preferences-title">
              <div className="account-card-heading"><div><h2 id="account-preferences-title">Preferences &amp; security</h2><p>How the store looks and how you sign in.</p></div></div>
              <ThemePreference/>
              <LanguageSwitcher className="account-language"/>
              <div className="account-security"><span className="account-security-icon"><Icon name="shield" size={18}/></span><div><strong>WhatsApp sign-in</strong><small>{user.phone_verified ? "We send a one-time code to your verified number. No password to remember." : "Verify your number to sign in with a one-time code."}</small></div></div>
              <button type="button" className="account-signout-button" disabled={saving || signingOut} onClick={() => void logout()}><Icon name="logout" size={16}/>{signingOut ? "Signing out…" : "Sign out of this device"}</button>
            </section>
          </div>
        </div>
      </div>
    </>}
  </main><Footer/></>;
}

function GuestAccount({ onSignIn, saved, cartCount }: { onSignIn: () => void; saved: number; cartCount: number }) {
  const benefits: { icon: IconName; title: string; text: string }[] = [
    { icon:"box", title:"Every order in one place", text:"See payment status and open printable bills anytime." },
    { icon:"lock", title:"Password-free sign-in", text:"A one-time code on WhatsApp is all it takes." },
    { icon:"user", title:"Details ready for checkout", text:"Keep your name and number up to date for deliveries." },
  ];
  return <>
    <section className="account-hero is-guest" aria-labelledby="account-title">
      <div className="account-guest-copy">
        <span className="account-hero-avatar" aria-hidden="true"><Icon name="user" size={30}/></span>
        <p className="account-hero-eyebrow">Your Dharmik Foods account</p>
        <h1 id="account-title">Sign in to see your orders and profile.</h1>
        <p>One code, sent to your WhatsApp number. No password needed.</p>
        <div className="account-hero-actions"><button type="button" className="account-hero-button is-light" onClick={onSignIn}>Sign in</button><Link href="/products" className="account-hero-button">Browse products <Icon name="arrow" size={15}/></Link></div>
      </div>
      <ul className="account-benefits">{benefits.map(item => <li key={item.title}><span><Icon name={item.icon} size={19}/></span><div><strong>{item.title}</strong><small>{item.text}</small></div></li>)}</ul>
    </section>
    <div className="account-guest-tiles">
      <Link href="/saved" className="account-tile"><span className="account-stat-icon"><Icon name="heart" size={19}/></span><div><strong>Wishlist</strong><small>{saved ? `${saved} saved ${saved === 1 ? "item" : "items"}` : "Save favourites for later"}</small></div><Icon name="arrow" size={16}/></Link>
      <Link href="/cart" className="account-tile"><span className="account-stat-icon"><Icon name="cart" size={19}/></span><div><strong>Cart</strong><small>{cartCount ? `${cartCount} ${cartCount === 1 ? "item" : "items"} waiting` : "Your cart is empty"}</small></div><Icon name="arrow" size={16}/></Link>
      <Link href="/contact" className="account-tile"><span className="account-stat-icon"><Icon name="help" size={19}/></span><div><strong>Help &amp; support</strong><small>Questions about an order or product</small></div><Icon name="arrow" size={16}/></Link>
      <ThemePreference/>
    </div>
  </>;
}
