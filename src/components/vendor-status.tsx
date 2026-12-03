"use client";
import { useState, type FormEvent } from "react";
import { shopRequest } from "./commerce";

type Status = { reference: string; business_name: string; state: "received" | "reviewing" | "action_needed" | "approved" | "closed"; label: string; message: string; submitted_on: string; updated_on: string };
const day = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

/** Lets an applicant check where their application stands with their reference and email. No account needed. */
export function VendorStatusCheck() {
  const [reference, setReference] = useState(""), [email, setEmail] = useState(""), [busy, setBusy] = useState(false);
  const [error, setError] = useState(""), [status, setStatus] = useState<Status | null>(null);
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setStatus(null);
    try { setStatus(await shopRequest<Status>("vendors/status", { method: "POST", body: JSON.stringify({ reference: reference.trim(), email: email.trim() }) })); }
    catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  }
  return <div className="container"><section className="vendor-status" aria-labelledby="vendor-status-title">
    <div className="vendor-status-copy"><p className="eyebrow">ALREADY APPLIED?</p><h2 id="vendor-status-title">Check your application</h2><p>Use the reference from your confirmation (it starts with DFV-) and the email you applied with.</p></div>
    <form onSubmit={submit} aria-busy={busy}>
      <label>Reference<input required value={reference} onChange={e => setReference(e.target.value)} placeholder="DFV-XXXXXXXXXXXX" pattern="[Dd][Ff][Vv]-[0-9A-Fa-f]{12}" maxLength={16} autoComplete="off" spellCheck={false}/></label>
      <label>Email<input required type="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={254} autoComplete="email"/></label>
      <button className="button" disabled={busy}>{busy ? "Checking…" : "Check status"}</button>
    </form>
    <div aria-live="polite">
      {error && <p className="vendor-status-error" role="alert">{error}</p>}
      {status && <div className={`vendor-status-result is-${status.state}`}>
        <span className="vendor-status-badge">{status.label}</span>
        <h3>{status.business_name}</h3>
        <p>{status.message}</p>
        <small>{status.reference} · Submitted {day(status.submitted_on)} · Last update {day(status.updated_on)}</small>
      </div>}
    </div>
  </section></div>;
}
