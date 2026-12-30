import { Children, isValidElement, type ReactNode } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Footer } from "./shell";
import { siteInfo } from "../shared/site-info";
import "./policy-page.css";

const policies = [["/privacy", "Privacy policy"], ["/cookies", "Cookie policy"], ["/terms", "Terms of sale"], ["/refund-policy", "Returns and refunds"], ["/shipping-policy", "Shipping and delivery"]] as const;

type SectionProps = { id: string; title: string; children: ReactNode };

/** One headed part of a policy. Must be a direct child of PolicyPage, which lists it under "On this page". */
export function PolicySection({ id, title, children }: SectionProps) {
  return <section id={id} className="policy-section" aria-labelledby={`${id}-title`}><h2 id={`${id}-title`}>{title}</h2>{children}</section>;
}

/** A table that turns into stacked cards on a phone. The first column names the row. */
export function PolicyTable({ label, columns, rows }: { label: string; columns: string[]; rows: ReactNode[][] }) {
  return <table className="policy-table" aria-label={label}>
    <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
    <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, at) => at === 0 ? <th key={at} scope="row">{cell}</th> : <td key={at}><span className="policy-cell-label" aria-hidden="true">{columns[at]}</span>{cell}</td>)}</tr>)}</tbody>
  </table>;
}

/** Shared layout for the store's policies. Change `updated` whenever a policy's meaning changes. */
export function PolicyPage({ path, title, intro, updated, summary, children }: { path: string; title: string; intro: string; updated: string; summary?: ReactNode; children: ReactNode }) {
  const contents = [...Children.toArray(children).flatMap(child => isValidElement<SectionProps>(child) && child.type === PolicySection ? [[child.props.id, child.props.title]] : []), ["contact", "Contact us"]];
  const links = <ol>{contents.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ol>;
  return <><main id="main-content" className="container commerce-page policy-page">
    <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <span>{title}</span></nav>
    <header className="policy-heading">
      <h1>{title}</h1>
      <p>{intro}</p>
      <p className="policy-updated">Last updated: {updated}</p>
    </header>
    <nav className="policy-tabs" aria-label="Store policies">{policies.map(([href, label]) => <Link key={href} href={href} aria-current={href === path ? "page" : undefined}>{label}</Link>)}</nav>
    <div className="policy-layout">
      <nav className="policy-contents" aria-label="On this page"><p>On this page</p>{links}</nav>
      <article className="policy-body">
        <details className="policy-contents-phone"><summary>On this page<ChevronDown size={18} aria-hidden="true"/></summary>{links}</details>
        {summary}
        {children}
        <SellerDetails/>
      </article>
    </div>
  </main><Footer/></>;
}

// Only confirmed details are shown; see shared/site-info.ts.
function SellerDetails() {
  const { legalName, address, location, phone, email, gstin, fssaiLicence, grievanceOfficer: officer, socialProfiles } = siteInfo;
  const whatsapp = socialProfiles.find(profile => profile.label === "WhatsApp");
  const details: [string, ReactNode][] = [
    ["Business", legalName || "Dharmik Foods"],
    ["Address", `${address ? `${address}, ` : ""}${location}`],
    ["Phone", phone && <a className="text-link" href={`tel:${phone.replace(/[^+\d]/g, "")}`}>{phone}</a>],
    ["Email", email && <a className="text-link" href={`mailto:${email}`}>{email}</a>],
    ["WhatsApp", whatsapp && <a className="text-link" href={whatsapp.url} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a>],
    ["GSTIN", gstin],
    ["FSSAI licence", fssaiLicence],
    ["Grievance officer", officer.name && [officer.name, officer.designation, officer.phone, officer.email].filter(Boolean).join(", ")],
  ];
  return <section id="contact" className="policy-section policy-contact" aria-labelledby="contact-title">
    <h2 id="contact-title">Contact us</h2>
    <p>For help with an order or a question about this policy, use our <Link className="text-link" href="/contact">contact form</Link>. Include your order number if you have one.</p>
    <dl>{details.filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </section>;
}
