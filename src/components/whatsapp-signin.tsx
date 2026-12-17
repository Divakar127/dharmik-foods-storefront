"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { shopRequest, useCommerce } from "./commerce";
import type { Customer } from "../shared/commerce";
import { normalizePhone, validPhone } from "../shared/phone";

type Challenge = { challenge_id: string; retry_after: number };
export function WhatsAppSignIn({ configured, titleId, onSuccess, checking = true }: { configured: boolean | null; titleId: string; onSuccess: () => void; checking?: boolean }) {
  const { user, refresh, notifyChange } = useCommerce();
  const [phone, setPhone] = useState(""), [consent, setConsent] = useState(false), [code, setCode] = useState(""), [name,setName] = useState("");
  const [verified,setVerified] = useState<Customer|null>(null);
  const currentUser = verified || user;
  const needsName = !!currentUser && (currentUser.needs_name || currentUser.name === "Customer");
  const [challenge, setChallenge] = useState<Challenge | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(""), [retry, setRetry] = useState(0);
  const phoneInput = useRef<HTMLInputElement>(null), codeInput = useRef<HTMLInputElement>(null), nameInput = useRef<HTMLInputElement>(null), controller = useRef<AbortController | null>(null), locked = useRef(false);
  useEffect(() => { if (retry > 0) { const timer = setTimeout(() => setRetry(value => Math.max(0, value - 1)), 1000); return () => clearTimeout(timer); } }, [retry]);
  useEffect(() => { if(busy)return; if(needsName) nameInput.current?.focus(); else if (challenge) codeInput.current?.focus(); else if (configured) phoneInput.current?.focus(); }, [challenge, configured, needsName, busy]);
  useEffect(() => () => controller.current?.abort(), []);

  async function send() {
    if (locked.current || !configured) return;
    if (!validPhone(phone)) { setError("Enter a valid mobile number. Use + and your country code for international numbers."); phoneInput.current?.focus(); return; }
    if (!consent) { setError("Please agree to receive a sign-in code on WhatsApp."); return; }
    locked.current = true; setBusy(true); setError("");
    const current = new AbortController(); controller.current = current;
    try {
      const result = await shopRequest<Challenge>("auth/whatsapp/start", { method:"POST", signal:current.signal, body:JSON.stringify({ phone:normalizePhone(phone), consent }) });
      if (!current.signal.aborted) { setChallenge(result); setRetry(Math.max(0, result.retry_after)); setCode(""); }
    } catch(reason) { if (!current.signal.aborted) setError((reason as Error).message); }
    finally { locked.current = false; setBusy(false); }
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (locked.current) return;
    if (!needsName && !challenge) { await send(); return; }
    if (needsName ? name.trim().length<2 : !/^[0-9]{6}$/.test(code)) return;
    locked.current = true; setBusy(true); setError("");
    const current = new AbortController(); controller.current = current;
    try {
      if(needsName) {
        await shopRequest<Customer>("auth/name", {method:"PATCH", signal:current.signal, body:JSON.stringify({name:name.trim()})});
        if(current.signal.aborted)return;
        await refresh();notifyChange();onSuccess();
      } else {
        const result=await shopRequest<{user:Customer}>("auth/whatsapp/verify", { method:"POST", signal:current.signal, body:JSON.stringify({ phone:normalizePhone(phone), challenge_id:challenge!.challenge_id, code }) });
        if(current.signal.aborted)return;
        setVerified(result.user);setCode("");
        await refresh();notifyChange();
        if(!result.user.needs_name && result.user.name!=="Customer")onSuccess();
      }
    } catch(reason) { if (!current.signal.aborted) { setError((reason as Error).message); if(!needsName){codeInput.current?.focus();codeInput.current?.select();} } }
    finally { locked.current = false; setBusy(false); }
  }

  const checkingConfig = !needsName && configured === null && checking;
  return <div className="whatsapp-signin" aria-busy={busy || checkingConfig}>
    <div className={`dialog-progress${busy || checkingConfig ? " is-active" : ""}`} aria-hidden="true"/>
    <div className="auth-heading"><span className="auth-eyebrow">YOUR DHARMIK FOODS ACCOUNT</span><h2 id={titleId}>{needsName ? "What should we call you?" : challenge ? "Enter your verification code" : "Welcome to Dharmik Foods"}</h2><p>{needsName ? "Your number is verified. Add your name to complete your profile." : challenge ? "Your six-digit code arrives on WhatsApp." : "Sign in with your mobile number to save your details and keep track of orders."}</p></div>
    <form className="auth-form" onSubmit={submit} aria-busy={busy}>
      {needsName ? <><div className="auth-verified-number"><span aria-hidden="true">✓</span><strong>{currentUser?.phone}</strong><small>Verified on WhatsApp</small></div><label htmlFor={`${titleId}-name`}>Your name</label><input id={`${titleId}-name`} ref={nameInput} name="name" autoComplete="name" required minLength={2} maxLength={120} placeholder="Enter your full name" value={name} disabled={busy} onChange={event=>{setName(event.target.value);setError("");}}/><small>This name will appear in your profile and future orders.</small></> : !challenge ? <><label htmlFor={`${titleId}-phone`}>Mobile number</label><input id={`${titleId}-phone`} ref={phoneInput} type="tel" autoComplete="tel" required minLength={9} maxLength={24} placeholder="Enter your mobile number" value={phone} disabled={busy || !configured} onChange={event => { setPhone(event.target.value); setError(""); }}/><small>Enter 10 digits for India, or include your country code.</small><label className="auth-consent"><input type="checkbox" required checked={consent} disabled={busy || !configured} onChange={event => setConsent(event.target.checked)}/><span>I agree to receive a sign-in code on WhatsApp.</span></label></> : <><div className="auth-code-destination"><span>Sent to <strong>{normalizePhone(phone)}</strong></span><button type="button" className="quiet-button" disabled={busy} onClick={() => { setChallenge(null); setCode(""); setError(""); }}>Change</button></div><label htmlFor={`${titleId}-code`}>Six-digit verification code</label><input id={`${titleId}-code`} ref={codeInput} className="auth-code-input" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} placeholder="000000" value={code} disabled={busy} onChange={event => setCode(event.target.value.replace(/\D/g, ""))}/><small>Your code is valid for five minutes.</small></>}
      {!needsName && configured === null && checking && <p className="auth-availability is-checking" role="status"><span className="inline-spinner" aria-hidden="true"/>Checking sign-in availability…</p>}
      {!needsName && configured === false && <p className="auth-availability" role="status">WhatsApp sign-in is currently unavailable. Please try again later.</p>}
      {error && <p className="auth-inline-error" role="alert">{error}</p>}
      <button type="submit" className="button auth-submit" disabled={busy || (needsName ? name.trim().length<2 : !configured || (!!challenge && code.length !== 6))}>{busy ? <><span className="inline-spinner" aria-hidden="true"/>{needsName ? "Saving your name…" : challenge ? "Verifying your code…" : "Sending code on WhatsApp…"}</> : needsName ? "Save & continue" : challenge ? "Verify & sign in" : "Send WhatsApp code"}</button>
      {!needsName && challenge && <div className="auth-resend"><span>Didn’t receive a code?</span><button type="button" className="quiet-button" disabled={busy || retry > 0} onClick={() => void send()}>{retry > 0 ? `Resend in ${retry}s` : "Resend code"}</button></div>}
    </form>
    <p className="auth-privacy">Your details stay private. Read our <Link href="/privacy">privacy policy</Link>.</p>
  </div>;
}
