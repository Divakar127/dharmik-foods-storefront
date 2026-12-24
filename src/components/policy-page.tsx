import Link from "next/link";
import { Footer } from "./shell";
import { siteInfo } from "../shared/site-info";

const policies = [["/terms", "Terms of sale"], ["/privacy", "Privacy"], ["/refund-policy", "Returns and refunds"], ["/shipping-policy", "Shipping and delivery"]] as const;

/** Shared layout for the store's policies. Change `updated` whenever a policy's meaning changes. */
export function PolicyPage({ path, title, intro, updated, children }: { path: string; title: string; intro: string; updated: string; children: React.ReactNode }) {
  return <><main id="main-content" className="container commerce-page privacy-page">
    <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <span>{title}</span></nav>
    <h1>{title}</h1>
    <p>{intro}</p>
    <p>Last updated: {updated}</p>
    {children}
    <SellerDetails/>
    <h2>Our other policies</h2>
    <p>{policies.filter(([href]) => href !== path).map(([href, label], index) => <span key={href}>{index > 0 && " · "}<Link className="text-link" href={href}>{label}</Link></span>)}</p>
  </main><Footer/></>;
}

// Only confirmed details are shown; see shared/site-info.ts.
function SellerDetails() {
  const { legalName, address, location, phone, email, gstin, fssaiLicence, grievanceOfficer: officer } = siteInfo;
  const details = [["Phone", phone], ["Email", email], ["GSTIN", gstin], ["FSSAI licence", fssaiLicence]].filter(([, value]) => value);
  const officerDetails = [officer.designation, officer.phone, officer.email].filter(Boolean).join(", ");
  return <>
    <h2>Contact us</h2>
    <p>{legalName || "Dharmik Foods"}, {address ? `${address}, ` : ""}{location}. For help with an order or a question about this policy, use our <Link className="text-link" href="/contact">contact form</Link> and include your order number if you have one.</p>
    {details.length > 0 && <p>{details.map(([label, value]) => `${label}: ${value}`).join(" · ")}</p>}
    {officer.name && <p>Grievance officer: {officer.name}{officerDetails ? `, ${officerDetails}` : ""}</p>}
  </>;
}
