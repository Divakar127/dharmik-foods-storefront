"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Banknote, Check, CreditCard, Gift as GiftIcon, Lock, MapPin, ShieldCheck, Truck, User } from "lucide-react";
import { useSignIn } from "../../components/sign-in-dialog";
import { Footer } from "../../components/shell";
import { LogoLoader } from "../../components/logo-loader";
import { shopRequest, useCommerce } from "../../components/commerce";
import type { Address, Customer, Gift, Order, PaymentsConfig } from "../../shared/commerce";
import { CouponBox, DiscountLine } from "../../components/coupon-box";
import { PointsLine, PointsToggle, SlotPicker, type SlotValue } from "../../components/growth";
import { OptimizedImage } from "../../components/optimized-image";
import { useT } from "../../shared/i18n";
import { money } from "../../shared/catalog";
import { normalizePhone, validPhone } from "../../shared/phone";
import { track } from "../../shared/tracking";
import "./checkout.css";

const blank: Address = { recipient: "", line1: "", line2: "", city: "", state: "", postal_code: "", country: "India" };
const indianMobile = (value: string) => /^\+91[6-9]\d{9}$/.test(normalizePhone(value));
type StepId = "contact" | "address" | "slot" | "payment";
type StepState = "done" | "open" | "todo";
const validEmail = (value: string) => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value.trim());
const addressComplete = (a: Address) => a.line1.trim().length >= 5 && a.city.trim().length >= 2 && a.state.trim().length >= 2 && /^[1-9]\d{5}$/.test(a.postal_code);

/** One checkout step: open while being filled in, a compact ticked card once complete. */
function Step({ n, title, icon, state, summary, onEdit, children }: { n: number; title: string; icon: ReactNode; state: StepState; summary?: ReactNode; onEdit?: () => void; children?: ReactNode }) {
  return <section className={`co-step is-${state}`} aria-labelledby={`co-step-${n}`}>
    <header className="co-step-head">
      <span className="co-step-num" aria-hidden="true">{state === "done" ? <Check size={15} strokeWidth={3}/> : n}</span>
      <div className="co-step-title">
        <h2 id={`co-step-${n}`}>{icon}{title}{state === "done" && <span className="sr-only"> (complete)</span>}</h2>
        {state === "done" && summary && <div className="co-step-summary">{summary}</div>}
      </div>
      {state === "done" && onEdit && <button type="button" className="co-change" onClick={onEdit} aria-label={`Change ${title.toLowerCase()}`}>Change</button>}
    </header>
    {state === "open" && <div className="co-step-body">{children}</div>}
  </section>;
}

function Progress({ deliveryDone }: { deliveryDone: boolean }) {
  return <ol className="co-progress" aria-label="Checkout progress">
    <li className="is-done"><Link href="/cart"><span aria-hidden="true"><Check size={13} strokeWidth={3}/></span>Cart</Link></li>
    <li className={deliveryDone ? "is-done" : "is-current"} aria-current={deliveryDone ? undefined : "step"}><span aria-hidden="true">{deliveryDone ? <Check size={13} strokeWidth={3}/> : 2}</span>Delivery</li>
    <li className={deliveryDone ? "is-current" : undefined} aria-current={deliveryDone ? "step" : undefined}><span aria-hidden="true">3</span>Payment</li>
  </ol>;
}

function ContactForm({ user, onSaved, onCancel }: { user: Customer; onSaved: () => Promise<void>; onCancel?: () => void }) {
  const [name, setName] = useState(user.needs_name ? "" : user.name), [email, setEmail] = useState(user.email), [phone, setPhone] = useState(user.phone);
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const googleEmail = !!user.email && !!user.email_verified;
  async function save(event: FormEvent) {
    event.preventDefault(); setError("");
    if (!validEmail(email)) { setError("Enter a valid email address."); return; }
    if (!validPhone(phone)) { setError("Enter a 10-digit mobile number, or an international number starting with +."); return; }
    setBusy(true);
    try { await shopRequest<Customer>("auth/me", { method: "PATCH", body: JSON.stringify({ name: name.trim(), phone: normalizePhone(phone), email: email.trim() }) }); await onSaved(); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  return <form className="co-fields" onSubmit={save}>
    <p className="co-help co-span-2">We send order and delivery updates to both your email and phone.</p>
    <label className="co-span-2">Full name<input required autoComplete="name" minLength={2} maxLength={120} value={name} onChange={e => setName(e.target.value)} disabled={busy}/></label>
    <label>Email<input type="email" required autoComplete="email" maxLength={254} value={email} onChange={e => setEmail(e.target.value)} readOnly={googleEmail} disabled={busy} aria-describedby={googleEmail ? "co-email-note" : undefined}/>{googleEmail && <small id="co-email-note" className="co-field-note">From your Google sign-in</small>}</label>
    <label>Mobile number<input type="tel" required autoComplete="tel" inputMode="tel" maxLength={24} placeholder="10-digit mobile number" value={phone} onChange={e => setPhone(e.target.value)} disabled={busy}/></label>
    {error && <p className="co-error co-span-2" role="alert">{error}</p>}
    <div className="co-actions co-span-2"><button type="submit" className="co-continue" disabled={busy}>{busy ? "Saving…" : "Continue"}</button>{onCancel && <button type="button" className="co-cancel" onClick={onCancel} disabled={busy}>Cancel</button>}</div>
  </form>;
}

export default function Checkout() {
  const router = useRouter();
  const { openSignIn } = useSignIn();
  const { cart, user, loading, refresh, error: serviceError } = useCommerce();
  const { t } = useT();
  const [address, setAddress] = useState<Address>(blank), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const idempotency = useRef("");
  const [slot, setSlot] = useState<SlotValue>(null);
  const [payments, setPayments] = useState<PaymentsConfig | null>(null), [method, setMethod] = useState<"online" | "cod">("online");
  const [addressError, setAddressError] = useState("");
  const [editing, setEditing] = useState<StepId | null>(null);
  const [addressConfirmed, setAddressConfirmed] = useState(false), [slotConfirmed, setSlotConfirmed] = useState(false);
  const [isGift, setIsGift] = useState(false), [gift, setGift] = useState<Gift>({ recipient_phone: "", sender_name: "", message: "" });
  // The customer's own address, kept while a gift address is being entered.
  const ownAddress = useRef<{ address: Address; confirmed: boolean }>({ address: blank, confirmed: false });
  const cod = payments?.cod;
  const slotsOn = !!payments?.slots_enabled;
  const codReason = !cod?.enabled ? "" : isGift ? "Gifts are paid for online" : cart && Number(cart.total) > Number(cod.max_order_value) ? `Available for orders up to ${money(cod.max_order_value)}` : cod.requires_verified_phone && !user?.phone_verified ? "Needs a phone number verified through WhatsApp sign-in" : "";
  const codAvailable = !!cod?.enabled && !codReason;
  const ready = method === "cod" ? codAvailable : !!payments?.enabled;

  useEffect(() => { if (method === "cod" && !codAvailable) setMethod("online"); }, [method, codAvailable]);
  // Only cash on delivery can be used right now: choose it rather than leaving a disabled option selected.
  useEffect(() => { if (payments && !payments.enabled && codAvailable) setMethod("cod"); }, [payments, codAvailable]);
  useEffect(() => { shopRequest<PaymentsConfig>("payments/config").then(setPayments).catch(() => setError("Payment availability could not be checked. Please refresh.")); }, []);
  const reported = useRef(false);
  useEffect(() => {
    if (reported.current || !cart?.items.length) return;
    reported.current = true;
    track("begin_checkout", cart.items.map(line => ({ id: line.product_id, name: line.name, price: line.unit_price, quantity: line.quantity })), cart.total);
  }, [cart]);
  // Returning customers start from the address on their latest order.
  const prefilled = useRef(false), giftRef = useRef(false);
  useEffect(() => {
    if (!user || prefilled.current) return;
    prefilled.current = true;
    let pin = "";
    try { const saved = localStorage.getItem("df_delivery_pin"); if (saved && /^[1-9]\d{5}$/.test(saved)) pin = saved; } catch {}
    shopRequest<Order[]>("orders").then(orders => {
      const last = orders.find(o => !o.gift && o.shipping_address?.line1)?.shipping_address;
      if (giftRef.current) return; // They have already started entering someone else's address.
      if (last && (!pin || last.postal_code === pin)) { setAddress({ ...blank, ...last, country: "India" }); setAddressConfirmed(addressComplete(last)); }
      else if (pin) setAddress(a => ({ ...a, postal_code: pin }));
    }).catch(() => { if (pin) setAddress(a => ({ ...a, postal_code: pin })); });
  }, [user]);

  const contactDone = !!user && !user.needs_name && !!user.phone && validEmail(user.email || "") && editing !== "contact";
  const giftComplete = !isGift || (address.recipient.trim().length >= 2 && indianMobile(gift.recipient_phone) && gift.sender_name.trim().length >= 2);
  const addressDone = addressConfirmed && addressComplete(address) && giftComplete && editing !== "address";
  const slotDone = !slotsOn || (slotConfirmed && !!slot && editing !== "slot");
  const order: StepId[] = slotsOn ? ["contact", "address", "slot", "payment"] : ["contact", "address", "payment"];
  const doneOf: Record<StepId, boolean> = { contact: contactDone, address: addressDone, slot: slotDone, payment: false };
  const current: StepId = editing ?? order.find(id => !doneOf[id]) ?? "payment";
  const stateOf = (id: StepId): StepState => id === current ? "open" : doneOf[id] ? "done" : "todo";
  const deliveryDone = contactDone && addressDone && slotDone;
  const missing = !contactDone ? "Add your contact details" : !addressDone ? "Add your delivery address" : !slotDone ? "Choose a delivery slot" : "";

  function field(key: keyof Address, value: string) { setAddress(a => ({ ...a, [key]: value })); }
  function toggleGift(on: boolean) {
    giftRef.current = on; setIsGift(on); setAddressError(""); setEditing("address");
    if (on) {
      ownAddress.current = { address, confirmed: addressConfirmed };
      setAddress(blank); setAddressConfirmed(false);
      setGift(g => ({ ...g, sender_name: g.sender_name || (user && !user.needs_name ? user.name.slice(0, 80) : "") }));
    } else { setAddress(ownAddress.current.address); setAddressConfirmed(ownAddress.current.confirmed); }
  }
  function confirmAddress(event: FormEvent) {
    event.preventDefault(); setAddressError("");
    if (isGift && !indianMobile(gift.recipient_phone)) { setAddressError("Enter the 10-digit Indian mobile number of the person receiving this."); return; }
    setAddressConfirmed(true); setEditing(null);
  }
  async function submit(e: FormEvent) {
    e.preventDefault(); if (!cart || !user || busy || !ready || missing) return;
    setBusy(true); setError("");
    if (!idempotency.current) idempotency.current = crypto.randomUUID();
    try {
      const placed = await shopRequest<Order>("orders", { method: "POST", body: JSON.stringify({ address: { ...address, recipient: address.recipient || user.name }, cart_version: cart.version, quote_token: cart.quote_token, idempotency_key: idempotency.current, acknowledge_unpaid: true, gift: isGift ? { recipient_phone: normalizePhone(gift.recipient_phone), sender_name: gift.sender_name.trim(), message: gift.message.trim() } : undefined, payment_method: method, delivery_slot: slot ? { date: slot.date, window_id: slot.window_id } : undefined }) });
      router.push(method === "cod" ? `/orders/${placed.id}` : `/orders/${placed.id}?pay=1`);
    } catch (e) { setError((e as Error).message); await refresh(); setBusy(false); }
  }

  const count = cart?.items.reduce((sum, line) => sum + line.quantity, 0) ?? 0;
  const blocked = !!cart?.coupon && !cart.coupon.valid;
  const label = busy ? (method === "cod" ? "Placing your order…" : "Preparing secure payment…") : missing ? missing : !payments ? "Checking payment availability…" : !ready ? "Payment currently unavailable" : method === "cod" ? t("checkout.place") : t("checkout.pay");
  const n = (id: StepId) => order.indexOf(id) + 1;

  let body: ReactNode;
  if (loading) body = <LogoLoader label="Loading checkout"/>;
  else if (!user) body = <div className="commerce-empty"><h2>Sign in to complete your order.</h2><p>Your cart will be kept while you sign in.</p><button type="button" className="button" onClick={openSignIn}>Sign in to continue →</button></div>;
  else if (!cart?.can_checkout) body = <div className="commerce-empty"><h2>Your cart needs a quick review.</h2><p>Add food to your cart or update any unavailable items.</p><Link href="/cart" className="button">Review cart →</Link></div>;
  else body = <div className="co-grid">
    <div className="co-steps">
      <Step n={n("contact")} title="Contact" icon={<User size={18} aria-hidden="true"/>} state={stateOf("contact")} onEdit={() => setEditing("contact")}
        summary={<><strong>{user.name}</strong><span>{user.email}</span><span>{user.phone}</span></>}>
        <ContactForm user={user} onSaved={async () => { await refresh(); setEditing(null); }} onCancel={editing === "contact" ? () => setEditing(null) : undefined}/>
      </Step>

      <Step n={n("address")} title={t("checkout.details")} icon={<MapPin size={18} aria-hidden="true"/>} state={stateOf("address")} onEdit={() => setEditing("address")}
        summary={<><strong>{address.recipient || user.name}</strong><span>{[address.line1, address.line2].filter(Boolean).join(", ")}</span><span>{address.city}, {address.state} {address.postal_code}</span>{isGift && <span>Gift from {gift.sender_name}{gift.message.trim() ? ", with your message" : ""}</span>}</>}>
        <form className="co-fields" onSubmit={confirmAddress}>
          <label className="co-gift-toggle co-span-2"><input type="checkbox" checked={isGift} onChange={e => toggleGift(e.target.checked)}/><GiftIcon size={18} aria-hidden="true"/><span>This is a gift</span></label>
          {isGift ? <>
            <p className="co-help co-span-2">We’ll deliver straight to them. The courier may call them to find the address.</p>
            <label>Their full name<input required autoComplete="off" minLength={2} maxLength={120} value={address.recipient} onChange={e => field("recipient", e.target.value)}/></label>
            <label>Their mobile number<input type="tel" required autoComplete="off" inputMode="tel" maxLength={24} placeholder="10-digit mobile number" value={gift.recipient_phone} onChange={e => setGift(g => ({ ...g, recipient_phone: e.target.value }))}/></label>
          </> : <label className="co-span-2">Full name<input required autoComplete="name" minLength={2} maxLength={120} value={address.recipient || user.name} onChange={e => field("recipient", e.target.value)}/></label>}
          <label className="co-span-2">House, street and area<input required autoComplete="address-line1" minLength={5} maxLength={180} placeholder="Flat or house number, street, area" value={address.line1} onChange={e => field("line1", e.target.value)}/></label>
          <label className="co-span-2"><span>Landmark <span className="co-optional">(optional)</span></span><input autoComplete="address-line2" maxLength={180} placeholder="Near a temple, school or shop" value={address.line2} onChange={e => field("line2", e.target.value)}/></label>
          <label>PIN code<input required autoComplete="postal-code" inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} title="Enter a six-digit Indian PIN code" value={address.postal_code} onChange={e => field("postal_code", e.target.value)}/></label>
          <label>City<input required autoComplete="address-level2" minLength={2} maxLength={100} value={address.city} onChange={e => field("city", e.target.value)}/></label>
          <label>State<input required autoComplete="address-level1" minLength={2} maxLength={100} value={address.state} onChange={e => field("state", e.target.value)}/></label>
          <label>Country<input value="India" readOnly autoComplete="country-name" tabIndex={-1}/></label>
          {isGift && <>
            <label className="co-span-2">From<input required autoComplete="off" minLength={2} maxLength={80} value={gift.sender_name} onChange={e => setGift(g => ({ ...g, sender_name: e.target.value }))}/></label>
            <label className="co-span-2"><span>Your message <span className="co-optional">(optional)</span></span><textarea rows={3} maxLength={300} value={gift.message} onChange={e => setGift(g => ({ ...g, message: e.target.value }))} aria-describedby="co-gift-count"/><small id="co-gift-count" className="co-field-note">{300 - gift.message.length} characters left. We’ll put this in the parcel.</small></label>
          </>}
          {addressError && <p className="co-error co-span-2" role="alert">{addressError}</p>}
          <div className="co-actions co-span-2"><button type="submit" className="co-continue">{slotsOn ? "Continue to delivery slot" : "Continue to payment"}</button></div>
        </form>
      </Step>

      {slotsOn && <Step n={n("slot")} title="Delivery slot" icon={<Truck size={18} aria-hidden="true"/>} state={stateOf("slot")} onEdit={() => setEditing("slot")}
        summary={<span>{slot?.label}</span>}>
        <SlotPicker value={slot} onChange={value => { setSlot(value); if (!value) setSlotConfirmed(false); }}/>
        <div className="co-actions"><button type="button" className="co-continue" disabled={!slot} onClick={() => { setSlotConfirmed(true); setEditing(null); }}>Continue to payment</button></div>
      </Step>}

      <Step n={n("payment")} title={t("checkout.payment")} icon={<CreditCard size={18} aria-hidden="true"/>} state={stateOf("payment")}>
        <fieldset className="co-pay" disabled={busy}>
          <legend className="sr-only">{t("checkout.payment")}</legend>
          <label className={method === "online" ? "is-selected" : undefined}>
            <input type="radio" name="payment-method" value="online" checked={method === "online"} onChange={() => setMethod("online")} disabled={!payments?.enabled}/>
            <span className="co-pay-icon" aria-hidden="true"><CreditCard size={20}/></span>
            <span className="co-pay-copy"><strong>{t("checkout.payOnline")}</strong><small>{payments && !payments.enabled ? "Being set up" : "UPI, cards and netbanking, secured by Razorpay"}</small></span>
            <span className="co-pay-tags" aria-hidden="true"><em>UPI</em><em>Cards</em></span>
          </label>
          {cod?.enabled && <label className={method === "cod" ? "is-selected" : undefined}>
            <input type="radio" name="payment-method" value="cod" checked={method === "cod"} onChange={() => setMethod("cod")} disabled={!codAvailable}/>
            <span className="co-pay-icon" aria-hidden="true"><Banknote size={20}/></span>
            <span className="co-pay-copy"><strong>{t("checkout.cod")}</strong><small>{codReason || "Pay in cash or UPI when your order arrives"}</small></span>
          </label>}
        </fieldset>
        {payments?.test_mode && method === "online" && <p className="commerce-info">Test checkout · No real money will be collected.</p>}
        {payments && !payments.enabled && !codAvailable && <p className="commerce-alert" role="status">{isGift && cod?.enabled ? "Gifts are paid for online, and online payment isn’t available right now." : "Online payments are being set up. Please return when checkout is available."}</p>}
        <p className="co-help">Review your order on the right, then {method === "cod" ? "place it" : "continue to secure payment"}.</p>
      </Step>
      <p className="co-privacy">Your contact and delivery details are saved with this order. <Link href="/privacy">About your information</Link></p>
    </div>

    <aside className="co-summary" aria-label="Order summary">
      <div className="co-summary-head"><h2>Order summary</h2><Link href="/cart">Edit cart</Link></div>
      <ul className="co-items">
        {cart.items.map(line => <li key={line.product_id}>
          <span className="co-thumb"><OptimizedImage src={line.image_url || "/food/placeholder.svg"} alt="" width={56} height={56} sizes="56px" quality={70}/><span className="co-qty" aria-label={`Quantity ${line.quantity}`}>{line.quantity}</span></span>
          <span className="co-item-copy"><strong>{line.name}</strong><small>{[line.variant_label, line.pack_size].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(" · ")}</small></span>
          <span className="co-item-price">{money(line.line_total)}</span>
        </li>)}
      </ul>
      <CouponBox cart={cart}/>
      <PointsToggle cart={cart}/>
      <dl className="co-totals">
        <div><dt>Subtotal <small>({count} {count === 1 ? "item" : "items"})</small></dt><dd>{money(cart.subtotal)}</dd></div>
        <DiscountLine bill={cart} code={cart.coupon?.code}/>
        <PointsLine discount={cart.points_discount} points={cart.points?.points_used}/>
        <div><dt>{t("cart.delivery")}</dt><dd className={Number(cart.shipping) > 0 ? undefined : "is-free"}>{Number(cart.shipping) > 0 ? money(cart.shipping) : t("cart.free")}</dd></div>
        <div className="co-total"><dt>{t("cart.total")}</dt><dd>{money(cart.total)}</dd></div>
      </dl>
      {blocked && <p className="commerce-alert" role="alert">Promo code {cart.coupon!.code}: {cart.coupon!.message} Remove it above to continue.</p>}
      <form onSubmit={submit}>
        <label className="co-consent"><input type="checkbox" required disabled={busy}/><span>{method === "cod" ? "I confirm my delivery details and the order total, and will pay when the order is delivered." : "I confirm my delivery details and the order total."}</span></label>
        <button className="co-submit" disabled={busy || !ready || !!missing || blocked}>{busy && <span className="inline-spinner" aria-hidden="true"/>}{!busy && ready && !missing && <Lock size={16} aria-hidden="true"/>}{label}</button>
      </form>
      <p className="co-note">By ordering you agree to our <Link href="/terms">terms</Link> and <Link href="/refund-policy">returns and refunds policy</Link>.</p>
      <p className="co-note">{method === "cod" ? "Your order is confirmed now and packed for delivery." : "Your order is confirmed once payment is verified. Card and UPI details are handled by Razorpay."}</p>
      <ul className="co-trust">
        <li><ShieldCheck size={16} aria-hidden="true"/>Prices and stock are rechecked before you pay</li>
        <li><Lock size={16} aria-hidden="true"/>Payments processed securely by Razorpay</li>
      </ul>
    </aside>
  </div>;

  return <><main id="main-content" className="container commerce-page co-page">
    <div className="co-top">
      <div><h1>{t("checkout.title")}</h1><p>{t("checkout.intro")}</p></div>
      <Progress deliveryDone={deliveryDone}/>
    </div>
    {(error || serviceError) && <p className="commerce-alert" role="alert">{error || serviceError}</p>}
    {body}
  </main><Footer/></>;
}
