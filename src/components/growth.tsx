"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import type { Cart, Order, Preferences, RepeatPlans, Rewards, SlotOptions } from "../shared/commerce";
import type { Product } from "../shared/catalog";
import { money } from "../shared/catalog";
import { useT } from "../shared/i18n";
import { shopRequest, useCommerce } from "./commerce";
import { ProductCard } from "./product-card";

const dateFormat = (value: string, language: string) =>
  new Date(value).toLocaleDateString(language === "en" ? "en-IN" : `${language}-IN`, { day: "numeric", month: "short" });

/* Checkout: reward points --------------------------------------------------- */
export function PointsToggle({ cart }: { cart: Cart }) {
  const { refresh } = useCommerce();
  const { t } = useT();
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const points = cart.points;
  if (!points?.enabled || points.balance <= 0) return null;
  async function toggle(use: boolean) {
    setBusy(true); setError("");
    try { await shopRequest<Cart>("cart/points", { method: "PUT", body: JSON.stringify({ use, version: cart.version }) }); await refresh(); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  const usable = points.usable_points;
  return <div className="points-toggle">
    {usable > 0 ? <label>
      <input type="checkbox" checked={points.applied} disabled={busy} onChange={e => void toggle(e.target.checked)}/>
      <span><strong>{t("points.use", { n: usable })}</strong><small>{t("points.have", { n: points.balance })} · {t("points.saves", { amount: money(String(usable * Number(points.point_value))) })}</small></span>
    </label> : <p><strong>{t("points.have", { n: points.balance })}</strong><small>{t("points.min", { n: points.min_redeem_points })}</small></p>}
    {error && <p className="coupon-error" role="alert">{error}</p>}
  </div>;
}

export function PointsLine({ discount, points }: { discount?: string; points?: number }) {
  const { t } = useT();
  if (!discount || Number(discount) <= 0) return null;
  return <div className="bill-discount"><dt>{t("points.line", { n: points || 0 })}</dt><dd>−{money(discount)}</dd></div>;
}

/* Checkout: delivery slot --------------------------------------------------- */
export type SlotValue = { date: string; window_id: string; label?: string } | null;

export function SlotPicker({ value, onChange, disabled }: { value: SlotValue; onChange: (value: SlotValue) => void; disabled?: boolean }) {
  const { t } = useT();
  const [options, setOptions] = useState<SlotOptions | null>(null), [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    const load = () => shopRequest<SlotOptions>("delivery/slots").then(next => { if (live) setOptions(next); }).catch(e => live && setError((e as Error).message));
    void load();
    const timer = window.setInterval(load, 120_000); // places fill up while the customer types
    return () => { live = false; window.clearInterval(timer); };
  }, []);
  useEffect(() => {
    if (!options?.enabled || !value) return;
    const still = options.days.some(d => d.date === value.date && d.windows.some(w => w.id === value.window_id && w.available));
    if (!still) onChange(null);
  }, [options, value, onChange]);
  if (error) return <p className="commerce-alert" role="alert">{error}</p>;
  if (!options) return <p role="status" className="muted">{t("slots.loading")}</p>;
  if (!options.enabled) return null;
  return <fieldset className="slot-picker" disabled={disabled}>
    <legend>{t("slots.title")}</legend>
    <p className="muted">{t("slots.choose")}</p>
    {options.days.length === 0 ? <p className="commerce-alert" role="status">{t("slots.none")}</p> :
      options.days.map(day => <div key={day.date} className="slot-day" role="radiogroup" aria-label={day.label}>
        <h3>{day.relative === "Today" ? t("slots.today") : day.relative === "Tomorrow" ? t("slots.tomorrow") : day.label}{day.relative && <small> · {day.label}</small>}</h3>
        <div>{day.windows.map(w => {
          const selected = value?.date === day.date && value.window_id === w.id;
          return <label key={w.id} className={`slot-option${selected ? " is-selected" : ""}${w.available ? "" : " is-full"}`}>
            <input type="radio" name="delivery-slot" required checked={selected} disabled={!w.available} onChange={() => onChange({ date: day.date, window_id: w.id, label: `${day.relative || day.label} · ${w.label}, ${w.start}–${w.end}` })}/>
            <span><strong>{w.label}</strong><small>{w.start}–{w.end}</small><em>{w.available ? (w.remaining <= 5 ? t("slots.left", { n: w.remaining }) : "") : t("slots.full")}</em></span>
          </label>;
        })}</div>
      </div>)}
  </fieldset>;
}

/* Recommendations ------------------------------------------------------------ */
type Recommended = Product & { reason: "bought_together" | "similar"; together_count: number };

export function Recommendations({ productId, source = "product" }: { productId?: number; source?: "product" | "cart" }) {
  const { t } = useT();
  const { cart } = useCommerce();
  const [items, setItems] = useState<Recommended[] | null>(null);
  const cartKey = source === "cart" ? (cart?.items.map(i => i.product_id).sort().join(",") || "") : "";
  useEffect(() => {
    if (source === "cart" && !cartKey) { setItems([]); return; }
    let live = true;
    const path = source === "cart" ? "cart/recommendations" : `products/${productId}/recommendations`;
    shopRequest<{ items: Recommended[] }>(path).then(r => { if (live) setItems(r.items.slice(0, source === "cart" ? 4 : 6)); }).catch(() => live && setItems([]));
    return () => { live = false; };
  }, [productId, source, cartKey]);
  if (!items?.length) return null;
  const together = items.some(i => i.reason === "bought_together");
  const title = source === "cart" ? t("recs.cart") : together ? t("recs.together") : t("recs.similar");
  return <section className="recommendations" aria-labelledby={`recs-${source}`}>
    <h2 id={`recs-${source}`}>{title}</h2>
    <div className="recommendation-grid">{items.map(item => <ProductCard key={item.id} product={item}/>)}</div>
  </section>;
}

/* Orders: buy again and regular reminders ------------------------------------- */
export function BuyAgain({ order }: { order: Order }) {
  const { t } = useT();
  const { cart, refresh, notifyChange } = useCommerce();
  const [busy, setBusy] = useState(false), [result, setResult] = useState<{ added: string[]; skipped: string[] } | null>(null), [error, setError] = useState("");
  if (order.payment_method === "replacement" || ["on_hold"].includes(order.fulfillment_status)) return null;
  async function add() {
    if (!cart) return;
    setBusy(true); setError(""); setResult(null);
    try {
      const response = await shopRequest<{ added: string[]; skipped: string[] }>(`orders/${order.id}/reorder`, { method: "POST", body: JSON.stringify({ version: cart.version }) });
      setResult(response); await refresh(); notifyChange();
    } catch (e) { setError((e as Error).message); await refresh(); }
    finally { setBusy(false); }
  }
  return <div className="buy-again">
    <button type="button" className="button" disabled={busy || !cart} onClick={() => void add()}>{busy ? t("again.adding") : t("again.title")}</button>
    {result && <p role="status">{result.added.length > 0 && <>{t("again.added")} <Link href="/cart">{t("again.viewCart")} →</Link></>}{result.skipped.length > 0 && <small>{t("again.skipped", { names: result.skipped.join(", ") })}</small>}</p>}
    {error && <p className="coupon-error" role="alert">{error}</p>}
  </div>;
}

export function RepeatOrder({ order }: { order: Order }) {
  const { t, language } = useT();
  const [every, setEvery] = useState(30), [busy, setBusy] = useState(false), [message, setMessage] = useState(""), [error, setError] = useState("");
  if (order.payment_method === "replacement" || ["on_hold", "cancelled", "returned_to_origin"].includes(order.fulfillment_status)) return null;
  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const plan = await shopRequest<{ next_at: string }>(`orders/${order.id}/repeat`, { method: "POST", body: JSON.stringify({ every_days: every }) });
      setMessage(t("repeat.saved", { date: dateFormat(plan.next_at, language) }));
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  return <form className="commerce-panel repeat-order" onSubmit={save}>
    <h2>{t("repeat.title")}</h2>
    <p className="muted">{t("repeat.text")}</p>
    <div className="repeat-controls">
      <label>{t("repeat.every")}<select value={every} onChange={e => setEvery(Number(e.target.value))} disabled={busy}>{[7, 14, 30, 45, 60].map(n => <option key={n} value={n}>{t("repeat.days", { n })}</option>)}</select></label>
      <button type="submit" className="quiet-button" disabled={busy}>{t("repeat.save")}</button>
    </div>
    {message && <p role="status" className="success-text">{message}</p>}
    {error && <p className="coupon-error" role="alert">{error}</p>}
  </form>;
}

/* Account: buy again, regular orders, rewards and preferences ------------------ */
export function BuyAgainRail() {
  const { t } = useT();
  const [items, setItems] = useState<Product[] | null>(null);
  useEffect(() => { shopRequest<{ items: Product[] }>("account/buy-again").then(r => setItems(r.items)).catch(() => setItems([])); }, []);
  if (!items?.length) return null;
  return <section className="account-card account-buy-again" aria-labelledby="buy-again-title">
    <h2 id="buy-again-title">{t("again.title")}</h2><p className="muted">{t("again.text")}</p>
    <div className="recommendation-grid">{items.slice(0, 8).map(item => <ProductCard key={item.id} product={item}/>)}</div>
  </section>;
}

export function RepeatPlansCard() {
  const { t, language } = useT();
  const [plans, setPlans] = useState<RepeatPlans | null>(null), [error, setError] = useState("");
  useEffect(() => { shopRequest<RepeatPlans>("account/repeat-plans").then(setPlans).catch(e => setError((e as Error).message)); }, []);
  async function stop(id: string) {
    try { setPlans(await shopRequest<RepeatPlans>(`account/repeat-plans/${id}`, { method: "DELETE" })); }
    catch (e) { setError((e as Error).message); }
  }
  if (!plans) return error ? <p className="commerce-alert" role="alert">{error}</p> : null;
  const due = new Set(plans.due.map(p => p.id));
  return <section className="account-card" aria-labelledby="repeat-title">
    <h2 id="repeat-title">{t("repeat.list")}</h2>
    {plans.items.length === 0 ? <p className="muted">{t("repeat.empty")}</p> : <ul className="repeat-list">{plans.items.map(plan => <li key={plan.id} className={due.has(plan.id) ? "is-due" : undefined}>
      <div><strong>{due.has(plan.id) ? t("repeat.due") : t("repeat.next", { date: dateFormat(plan.next_at, language) })}</strong>
        <small>{plan.summary} · {t("repeat.days", { n: plan.every_days })}</small></div>
      <Link href={`/orders/${plan.order_id}`} className="quiet-button">{t("repeat.open")}</Link>
      <button type="button" className="text-link" onClick={() => void stop(plan.id)}>{t("repeat.stop")}</button>
    </li>)}</ul>}
    {error && <p className="coupon-error" role="alert">{error}</p>}
  </section>;
}

export function RewardsCard() {
  const { t, language } = useT();
  const [rewards, setRewards] = useState<Rewards | null>(null), [code, setCode] = useState(""), [error, setError] = useState(""), [copied, setCopied] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { shopRequest<Rewards>("account/rewards").then(setRewards).catch(() => setRewards(null)); }, []);
  if (!rewards || (!rewards.enabled && !rewards.referrals.enabled)) return null;
  async function apply(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { setRewards(await shopRequest<Rewards>("account/referral", { method: "POST", body: JSON.stringify({ code: code.trim() }) })); setCode(""); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  const referral = rewards.referrals;
  const shareText = encodeURIComponent(`Shop at Dharmik Foods with my code ${referral.code} and get ${referral.referee_points} reward points on your first order: ${typeof window === "undefined" ? "" : window.location.origin}`);
  return <section className="account-card rewards-card" aria-labelledby="rewards-title">
    <h2 id="rewards-title">{t("rewards.title")}</h2>
    {rewards.enabled && <>
      <div className="rewards-balance"><span>{t("rewards.balance")}</span><strong>{rewards.balance}</strong><small>{t("rewards.worth", { amount: money(String(rewards.balance * Number(rewards.point_value))) })}</small></div>
      <p className="muted">{t("rewards.earn", { n: rewards.earn_per_100, p: rewards.max_redeem_percent })}</p>
      <details><summary>{t("rewards.history")}</summary>
        {rewards.ledger.length === 0 ? <p className="muted">{t("rewards.noHistory")}</p> : <ul className="points-ledger">{rewards.ledger.map((e, i) => <li key={i}>
          <span>{e.note}<small>{dateFormat(e.at, language)}</small></span><strong className={e.delta > 0 ? "is-credit" : "is-debit"}>{e.delta > 0 ? "+" : ""}{e.delta}</strong></li>)}</ul>}
      </details>
    </>}
    {referral.enabled && <div className="referral">
      <h3>{t("rewards.refer")}</h3>
      <p className="muted">{t("rewards.referText", { a: referral.referee_points, b: referral.referrer_points })}</p>
      <div className="referral-code"><span>{t("rewards.code")}</span><code>{referral.code}</code>
        <button type="button" className="quiet-button" onClick={() => { void navigator.clipboard?.writeText(referral.code).then(() => setCopied(true)); }}>{copied ? t("rewards.copied") : t("rewards.copy")}</button>
        <a className="quiet-button" href={`https://wa.me/?text=${shareText}`} target="_blank" rel="noopener noreferrer">{t("rewards.share")}</a></div>
      {referral.joined > 0 && <p className="muted">{t("rewards.joined", { n: referral.joined })}</p>}
      {referral.can_enter_code && <form className="coupon-form" onSubmit={apply}>
        <label htmlFor="referral-code">{t("rewards.enter")}</label>
        <div><input id="referral-code" value={code} onChange={e => setCode(e.target.value.toUpperCase())} maxLength={16} autoComplete="off" spellCheck={false} disabled={busy}/>
          <button type="submit" className="quiet-button" disabled={busy || code.trim().length < 4}>{t("rewards.apply")}</button></div>
      </form>}
      {referral.referred && <p className="muted">{t("rewards.referred")}</p>}
      {error && <p className="coupon-error" role="alert">{error}</p>}
    </div>}
  </section>;
}

export function WhatsAppPreferences() {
  const { t } = useT();
  const [prefs, setPrefs] = useState<Preferences | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState("");
  useEffect(() => { shopRequest<Preferences>("account/preferences").then(setPrefs).catch(() => setPrefs(null)); }, []);
  if (!prefs) return null;
  async function change(on: boolean) {
    setBusy(true); setError("");
    try { setPrefs(await shopRequest<Preferences>("account/preferences", { method: "PUT", body: JSON.stringify({ whatsapp_updates: on }) })); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  return <section className="account-card" aria-labelledby="prefs-title">
    <h2 id="prefs-title">{t("prefs.title")}</h2>
    <p className="muted">{t("prefs.text")}</p>
    <label className="pref-toggle"><input type="checkbox" checked={prefs.whatsapp_updates} disabled={busy || (!prefs.phone && !prefs.whatsapp_updates)} onChange={e => void change(e.target.checked)}/>{t("prefs.on")}</label>
    {!prefs.phone && <p className="muted">{t("prefs.needPhone")}</p>}
    {error && <p className="coupon-error" role="alert">{error}</p>}
  </section>;
}
