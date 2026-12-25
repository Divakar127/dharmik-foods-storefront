"use client";
import { useState, type FormEvent } from "react";
import { BellRing, Check } from "lucide-react";
import { normalizePhone } from "../shared/phone";
import { shopRequest, useCommerce } from "./commerce";
import "./restock-alert.css";

/** Shown in place of "Add to cart" while a product is sold out. No account needed. */
export function RestockAlert({ id }: { id: number }) {
  const { user } = useCommerce();
  const [typed, setTyped] = useState<string | null>(null), [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [saved, setSaved] = useState("");
  // Start from the customer's own number, unless they have typed something.
  const contact = typed ?? (user?.phone.startsWith("+91") ? user.phone : user?.email || "");
  async function submit(event: FormEvent) {
    event.preventDefault();
    const value = contact.trim(), email = value.includes("@");
    if (email ? !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value) : !/^\+91[6-9]\d{9}$/.test(normalizePhone(value))) { setError("Enter a 10-digit Indian mobile number or an email address."); return; }
    setBusy(true); setError("");
    try {
      await shopRequest(`products/${id}/restock-alerts`, { method: "POST", body: JSON.stringify({ ...(email ? { email: value } : { phone: normalizePhone(value) }), consent: true, website }) });
      setSaved(value);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  if (saved) return <div id="restock" className="restock is-saved" role="status"><Check size={20} aria-hidden="true"/><p><strong>Done. We’ll let you know.</strong> We’ll send one message to {saved} when this is back.</p></div>;
  return <form id="restock" className="restock" onSubmit={submit} noValidate>
    <h2><BellRing size={19} aria-hidden="true"/>Tell me when it’s back</h2>
    <label htmlFor="restock-contact">WhatsApp number or email</label>
    <div className="restock-row">
      <input id="restock-contact" value={contact} onChange={e => { setTyped(e.target.value); setError(""); }} maxLength={254} autoComplete="on" disabled={busy} aria-invalid={!!error} aria-describedby={error ? "restock-error restock-note" : "restock-note"}/>
      <button type="submit" disabled={busy}>{busy ? "Saving…" : "Tell me"}</button>
    </div>
    <input className="restock-website" name="website" value={website} onChange={e => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true"/>
    {error && <p id="restock-error" className="restock-error" role="alert">{error}</p>}
    <p id="restock-note" className="restock-note">We’ll use this only to send you one message about this product.</p>
  </form>;
}
