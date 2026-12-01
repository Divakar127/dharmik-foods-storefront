"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { shopRequest, useCommerce } from "./commerce";
import { Icon } from "./icons";
import { enquiryTopics, type EnquiryTopic } from "../shared/enquiries";
import { normalizePhone, validPhone } from "../shared/phone";
import { siteInfo } from "../shared/site-info";

const blank = { name:"", email:"", phone:"", topic:"general" as EnquiryTopic, subject:"", message:"", order_reference:"", consent:false, website:"" };
export function ContactForm() {
  const { user } = useCommerce();
  const [form, setForm] = useState({ ...blank }), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const submission = useRef<{ fingerprint:string; id:string } | null>(null), locked = useRef(false), success = useRef<HTMLDivElement>(null);
  useEffect(() => { if (user) setForm(current => ({ ...current, name:current.name || user.name, email:current.email || user.email, phone:current.phone || user.phone })); }, [user?.id]);
  useEffect(() => { if (reference) success.current?.focus(); }, [reference]);
  function topic(value: EnquiryTopic) {
    setForm(current => ({ ...current, topic:value })); setError("");
    document.getElementById("contact-subject")?.focus();
  }
  async function submit(event: FormEvent) {
    event.preventDefault(); if (locked.current) return;
    if (form.phone && !validPhone(form.phone)) { setError("Enter a valid phone number, or leave the optional phone field empty."); document.getElementById("contact-phone")?.focus(); return; }
    const body = { ...form, name:form.name.trim(), email:form.email.trim(), phone:form.phone ? normalizePhone(form.phone) : "", subject:form.subject.trim(), message:form.message.trim(), order_reference:form.order_reference.trim() };
    const fingerprint = JSON.stringify(body);
    if (!submission.current || submission.current.fingerprint !== fingerprint) submission.current = { fingerprint, id:crypto.randomUUID() };
    locked.current = true; setBusy(true); setError("");
    try {
      const result = await shopRequest<{ reference:string }>("contact/enquiries", { method:"POST", body:JSON.stringify({ ...body, submission_id:submission.current.id }) });
      setReference(result.reference);
    } catch(reason) { setError((reason as Error).message); }
    finally { locked.current = false; setBusy(false); }
  }
  return <div className="contact-layout">
    <aside className="contact-information"><div className="contact-help-intro"><span className="contact-help-icon"><Icon name="user" size={26}/></span><h2>A question, a suggestion,<br/>or a little help?</h2><p>Tell us what you need. Your enquiry goes directly to our team.</p></div>
      <div className="contact-quick-topics"><button type="button" onClick={() => topic("product")}><Icon name="leaf" size={20}/><span><strong>Know your products</strong><small>Ingredients, packs and product information</small></span><Icon name="arrow" size={16}/></button><button type="button" onClick={() => topic("order")}><Icon name="cart" size={20}/><span><strong>Help with an order</strong><small>Orders, delivery and your shopping experience</small></span><Icon name="arrow" size={16}/></button><button type="button" onClick={() => topic("wholesale")}><Icon name="jar" size={20}/><span><strong>Work with us</strong><small>Wholesale and business enquiries</small></span><Icon name="arrow" size={16}/></button></div>
      <section className="contact-business-details" aria-label="Business contact information"><div><Icon name="location" size={18}/><span>{siteInfo.address && <>{siteInfo.address}<br/></>}{siteInfo.location}</span></div>{siteInfo.phone && <a href={`tel:${siteInfo.phone.replace(/[^+\d]/g, "")}`}>{siteInfo.phone}</a>}{siteInfo.email && <a href={`mailto:${siteInfo.email}`}>{siteInfo.email}</a>}{siteInfo.mapsUrl && <a href={siteInfo.mapsUrl} target="_blank" rel="noopener noreferrer">Get directions →</a>}<Link className="contact-faq-link" href="/#faq-title">Looking for a quick answer? View shopping questions →</Link></section>
    </aside>
    <section className="contact-form-panel" aria-labelledby="contact-form-title">{reference ? <div ref={success} className="contact-received" tabIndex={-1}><span><Icon name="check" size={28}/></span><h2 id="contact-form-title">Your message is with our team.</h2><p>Thank you for getting in touch. Keep this reference for any follow-up.</p><strong className="contact-reference">{reference}</strong><button type="button" className="button" onClick={() => { setReference(""); setForm({ ...blank, name:user?.name || "", email:user?.email || "", phone:user?.phone || "" }); submission.current = null; }}>Send another enquiry</button><Link className="text-link" href="/products">Continue shopping →</Link></div> : <><div className="contact-form-heading"><h2 id="contact-form-title">Send an enquiry</h2><p>Fields marked * are required.</p></div><form onSubmit={submit} aria-busy={busy} className="contact-enquiry-form">
      <fieldset disabled={busy}><legend className="sr-only">Your enquiry</legend><div className="contact-field-pair"><label htmlFor="contact-name">Full name *<input id="contact-name" name="name" autoComplete="name" required minLength={2} maxLength={120} value={form.name} onChange={event => setForm({ ...form, name:event.target.value })}/></label><label htmlFor="contact-email">Email address *<input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={254} value={form.email} onChange={event => setForm({ ...form, email:event.target.value })}/></label></div>
      <div className="contact-field-pair"><label htmlFor="contact-phone">Phone number <small>(optional)</small><input id="contact-phone" name="phone" type="tel" autoComplete="tel" maxLength={24} value={form.phone} onChange={event => setForm({ ...form, phone:event.target.value })}/></label><label htmlFor="contact-order">Order reference <small>(optional)</small><input id="contact-order" name="order_reference" maxLength={80} value={form.order_reference} onChange={event => setForm({ ...form, order_reference:event.target.value })}/></label></div>
      <div className="contact-topic-field"><span id="contact-topic-label">What can we help with? *</span><div role="radiogroup" aria-labelledby="contact-topic-label" className="contact-topic-options">{enquiryTopics.map(option => <label key={option.value}><input type="radio" name="topic" checked={form.topic === option.value} onChange={() => setForm({ ...form, topic:option.value })} value={option.value}/><span>{option.label}</span></label>)}</div></div>
      <label htmlFor="contact-subject">Subject *<input id="contact-subject" name="subject" required minLength={3} maxLength={160} placeholder="A short summary of your question" value={form.subject} onChange={event => setForm({ ...form, subject:event.target.value })}/></label>
      <label htmlFor="contact-message">Message *<textarea id="contact-message" name="message" required minLength={10} maxLength={4000} rows={5} placeholder="Tell us how we can help. Include your order reference if relevant." value={form.message} onChange={event => setForm({ ...form, message:event.target.value })}/></label><span className="contact-character-count">{form.message.length}/4000</span>
      <div className="contact-honeypot" aria-hidden="true"><label htmlFor="contact-website">Leave this field empty<input id="contact-website" name="website" autoComplete="off" tabIndex={-1} value={form.website} onChange={event => setForm({ ...form, website:event.target.value })}/></label></div>
      <label className="contact-consent"><input type="checkbox" required checked={form.consent} onChange={event => setForm({ ...form, consent:event.target.checked })}/><span>I agree that Dharmik Foods may use these details to respond to my enquiry. <Link href="/privacy">Privacy policy</Link></span></label>
      </fieldset>{error && <p className="contact-error" role="alert">{error}</p>}<button type="submit" className="button contact-send" disabled={busy}>{busy ? "Sending enquiry…" : <>Send enquiry <Icon name="arrow" size={16}/></>}</button><p className="contact-form-note">Please leave out passwords, verification codes and payment-card details.</p>
    </form></>}</section>
  </div>;
}
