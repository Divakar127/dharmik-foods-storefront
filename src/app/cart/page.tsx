"use client";
import Link from "next/link";
import { useState } from "react";
import "./cart.css";
import { Footer } from "../../components/shell";
import { useCommerce } from "../../components/commerce";
import { useSaved } from "../../components/saved";
import { Icon } from "../../components/icons";
import { money } from "../../shared/catalog";
import { allDepartmentColumns } from "../../shared/department-menu";
import { OptimizedImage } from "../../components/optimized-image";
import { CouponBox, DiscountLine } from "../../components/coupon-box";
import { PointsLine, PointsToggle, Recommendations } from "../../components/growth";
import { useT } from "../../shared/i18n";

const steps = ["Cart", "Delivery", "Payment"];

export default function CartPage() {
  const { cart, user, loading, error: serviceError, busy, pendingProductIds, change, refresh } = useCommerce();
  const { t } = useT();
  const itemsLabel = (n: number) => n === 1 ? t("cart.item") : t("cart.items", { n });
  const { ids: savedIds, ready: savedReady, toggle } = useSaved();
  const [error, setError] = useState(""), [refreshing, setRefreshing] = useState(false);
  async function update(id: number, quantity: number) { setError(""); try { await change(id, quantity); } catch(e) { setError((e as Error).message); } }
  async function moveToWishlist(id: number) {
    if (!savedIds.includes(id)) toggle(id);
    await update(id, 0);
  }
  async function reload() { setRefreshing(true); try { await refresh(); } finally { setRefreshing(false); } }
  const count = cart?.item_count || 0;
  const hasItems = !!cart?.items.length;
  const shippingFree = !cart || Number(cart.shipping) <= 0;

  return <><main id="main-content" className="container commerce-page cart-page">
    <div className="cart-topbar">
      <div className="cart-topbar-title">
        <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <span>Cart</span></nav>
        <h1>{t("cart.title")} {!loading && <span className="cart-count-chip">{itemsLabel(count)}</span>}</h1>
      </div>
      <ol className="cart-steps" aria-label="Checkout progress">{steps.map((step, index) => <li key={step} className={index === 0 ? "is-current" : undefined} aria-current={index === 0 ? "step" : undefined}><span>{index + 1}</span><em>{step}</em></li>)}</ol>
      {busy && <span className="cart-topbar-saving" role="status"><span className="inline-spinner" aria-hidden="true"/>Saving…</span>}
    </div>
    {(error || serviceError) && <div className="cart-alert" role="alert"><Icon name="help" size={18}/><p>{error || serviceError}</p><button type="button" onClick={() => void reload()} disabled={refreshing}>{refreshing ? <><span className="inline-spinner" aria-hidden="true"/>Refreshing…</> : "Refresh cart"}</button></div>}
    {loading ? <div className="cart-skeleton" role="status" aria-label="Loading your cart"><div>{[0, 1, 2].map(index => <span key={index}><i/><b/><b/></span>)}</div><aside/></div>
    : !hasItems ? <section className="cart-empty" aria-labelledby="cart-empty-title">
        <span className="cart-empty-icon" aria-hidden="true"><Icon name="cart" size={30}/></span>
        <h2 id="cart-empty-title">{t("cart.emptyTitle")}</h2>
        <p>{t("cart.emptyText")}</p>
        <div className="cart-empty-actions">
          <Link href="/products#catalog" className="button">{t("cart.explore")} <Icon name="arrow" size={15}/></Link>
          {savedReady && savedIds.length > 0 && <Link href="/saved" className="cart-secondary-button"><Icon name="heart" size={16}/>Wishlist ({savedIds.length})</Link>}
        </div>
        <div className="cart-empty-departments"><p>Shop by department</p><div>{allDepartmentColumns.map(column => column.href && <Link key={column.title} href={column.href}>{column.title}</Link>)}</div></div>
      </section>
    : <div className="cart-layout">
      <section className="cart-lines" aria-label="Cart items" aria-busy={busy}>
        {cart!.items.map(line => { const pending = pendingProductIds.includes(line.product_id); return <article className={`cart-line${pending ? " is-pending" : ""}${!line.available ? " is-unavailable" : ""}`} key={line.product_id} aria-busy={pending}>
          <Link href={`/products/${line.product_id}`} className="cart-line-image" aria-label={line.name}><OptimizedImage src={line.image_url || "/food/placeholder.svg"} alt="" width={72} height={72} sizes="72px" quality={75}/></Link>
          <div className="cart-line-copy">
            <Link href={`/products/${line.product_id}`} className="cart-line-name"><h2>{line.name}</h2></Link>
            <p className="cart-line-meta">{[line.variant_label && line.variant_label !== line.pack_size ? line.variant_label : "", line.pack_size, `${money(line.unit_price)} each`].filter(Boolean).join(" · ")}</p>
            {!line.available && <p className="line-error">This quantity isn’t available. Update or remove it.</p>}
            <div className="cart-line-actions">
              <button type="button" disabled={pending} onClick={() => void moveToWishlist(line.product_id)}><Icon name="heart" size={14}/><span className="label-long">{t("cart.saveLater")}</span><span className="label-short">Save</span></button>
              <button type="button" disabled={pending} onClick={() => void update(line.product_id, 0)}><Icon name="trash" size={14}/>{t("cart.remove")}</button>
            </div>
          </div>
          <div className="quantity-control" role="group" aria-label={`Quantity for ${line.name}`}>
            <button type="button" aria-label={line.quantity <= 1 ? `Remove ${line.name}` : `Decrease ${line.name}`} disabled={pending} onClick={() => void update(line.product_id, line.quantity - 1)}>{line.quantity <= 1 ? <Icon name="trash" size={14}/> : "−"}</button>
            <output aria-live="polite">{pending ? <><span className="inline-spinner" aria-hidden="true"/><span className="sr-only">Updating</span></> : line.quantity}</output>
            <button type="button" aria-label={`Increase ${line.name}`} disabled={pending || line.quantity >= Math.min(99, line.stock)} onClick={() => void update(line.product_id, line.quantity + 1)}>+</button>
          </div>
          <strong className="cart-line-total">{money(line.line_total)}</strong>
        </article>; })}
        <div className="cart-lines-foot"><Link href="/products#catalog"><Icon name="arrow" size={14} style={{ transform:"rotate(180deg)" }}/>{t("cart.continue")}</Link></div>
        <Recommendations source="cart"/>
      </section>
      <aside className="bill-summary" aria-label="Order summary" aria-busy={busy}>
        <h2>{t("cart.summary")}</h2>
        <dl>
          <div><dt>{t("cart.subtotal")} <small>({itemsLabel(count)})</small></dt><dd>{money(cart!.subtotal)}</dd></div>
          <DiscountLine discount={cart!.discount} code={cart!.coupon?.code}/>
          <PointsLine discount={cart!.points_discount} points={cart!.points?.points_used}/>
          <div><dt>{t("cart.delivery")}</dt><dd className={shippingFree ? "is-free" : undefined}>{shippingFree ? t("cart.free") : money(cart!.shipping)}</dd></div>
          <div className="bill-total"><dt>{t("cart.total")}</dt><dd>{busy ? <span className="bill-total-updating"><span className="inline-spinner" aria-hidden="true"/>Updating</span> : money(cart!.total)}</dd></div>
        </dl>
        <CouponBox cart={cart!}/>
        {user && <PointsToggle cart={cart!}/>}
        {cart!.issues.length > 0 && <div role="alert" className="cart-issues">{cart!.issues.map(i => <p key={i}>{i}</p>)}</div>}
        {busy ? <button className="button full-button" disabled aria-busy="true"><span className="inline-spinner" aria-hidden="true"/>Updating cart…</button>
        : cart!.can_checkout ? <Link href="/checkout" className="button full-button">{t("cart.checkout")} <Icon name="arrow" size={16}/></Link>
        : <button className="button full-button" disabled>Review unavailable items</button>}
        <ul className="cart-assurances">
          <li><Icon name="lock" size={15}/>Secure online payment</li>
          <li><Icon name="shield" size={15}/>Prices &amp; stock rechecked before you pay</li>
        </ul>
      </aside>
      <div className="mobile-checkoutbar"><div><small>Total · {count} {count === 1 ? "item" : "items"}</small><strong>{busy ? "Updating…" : money(cart!.total)}</strong></div>{busy ? <button className="button" disabled><span className="inline-spinner" aria-hidden="true"/></button> : cart!.can_checkout ? <Link href="/checkout" className="button">Checkout <span aria-hidden="true">→</span></Link> : <button className="button" disabled>Review items</button>}</div>
    </div>}
  </main><Footer/></>;
}
