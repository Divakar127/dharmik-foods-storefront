import Link from "next/link";
import { Icon, type IconName } from "./icons";
import { SiteBrand } from "./site-brand";
import { PaymentMarks } from "./payment-marks";
import { Lock, ShieldCheck } from "lucide-react";
import { siteInfo } from "../shared/site-info";
import { LanguageSwitcher } from "../shared/i18n";
import "./site-footer.css";

const promises: { icon: IconName; title: string; text: string }[] = [
  { icon:"lock", title:"Secure payments", text:"Online payments through Razorpay" },
  { icon:"truck", title:"Local delivery", text:"Check your PIN code for availability" },
  { icon:"leaf", title:"Know what you buy", text:"Ingredients, origin and care details" },
  { icon:"store", title:"Retail roots since 1977", text:"From the founder of Shri Kannan" },
];
const columns: { title: string; label: string; links: [string, string][] }[] = [
  { title:"Shop", label:"Footer shopping", links:[["/products","All products"],["/families","Product families"],["/products?aisle=pantry","Groceries & cooking"],["/products?category=Fruits","Fruits"],["/products?category=Vegetables","Vegetables"],["/products?aisle=beauty","Beauty & personal care"],["/sugar-smart","Diabetes-friendly picks"]] },
  { title:"Help", label:"Footer customer care", links:[["/contact","Contact us"],["/account","Your account"],["/account#orders","Track an order"],["/#delivery","Check delivery"],["/#faq-title","Shopping questions"],["/privacy","Privacy & your data"]] },
  { title:"Company", label:"Footer company", links:[["/about","About Dharmik Foods"],["/journey","Our retail journey"],["/range","Our range"],["/vendors","Become a vendor"],["/image-credits","Photography & credits"]] },
];

export function SiteFooter() {
  const payments = siteInfo.acceptedPayments;
  const payGroups = [payments.includes("UPI") && "UPI", payments.some(m => m === "Cards" || m === "Visa" || m === "Mastercard" || m === "RuPay") && "major cards", payments.includes("Cash") && "cash"].filter(Boolean) as string[];
  const paySummary = payGroups.length > 1 ? `We accept ${payGroups.slice(0, -1).join(", ")} and ${payGroups[payGroups.length - 1]}` : `We accept ${payGroups[0] ?? "these methods"}`;
  return <footer className="site-footer company-footer">
    <div className="company-footer-promises"><ul className="container">{promises.map(item => <li key={item.title}><span className="company-footer-promise-icon"><Icon name={item.icon} size={20}/></span><span><strong>{item.title}</strong><small>{item.text}</small></span></li>)}</ul></div>

    <div className="container company-footer-grid">
      <div className="company-footer-brand">
        <Link href="/" className="brand footer-brand" aria-label="Dharmik Foods home"><SiteBrand sizes="(max-width:640px) 160px, 190px"/></Link>
        <p>From T. Thanushgaran, founder of Shri Kannan Departmental Store. Decades of retail experience, now with a focus on organic products, health and beauty.</p>
        <div className="company-footer-cta"><Link className="company-footer-shop" href="/shop">Explore the store <Icon name="arrow" size={16}/></Link><Link className="company-footer-ghost" href="/about">Meet the founder</Link></div>
      </div>
      {columns.map(column => <nav key={column.title} aria-label={column.label}><h3>{column.title}</h3><ul>{column.links.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul></nav>)}
      <section className="company-footer-contact" aria-labelledby="footer-contact-title">
        <h3 id="footer-contact-title">Visit &amp; connect</h3>
        <div className="company-footer-location"><span className="company-footer-promise-icon is-small"><Icon name="location" size={17}/></span><address>{siteInfo.address && <>{siteInfo.address}<br/></>}{siteInfo.location}</address></div>
        {siteInfo.mapsUrl && <a href={siteInfo.mapsUrl} target="_blank" rel="noopener noreferrer">Get directions <Icon name="arrow" size={14}/></a>}
        {siteInfo.phone && <a href={`tel:${siteInfo.phone.replace(/[^+\d]/g, "")}`}>{siteInfo.phone}</a>}
        {siteInfo.email && <a href={`mailto:${siteInfo.email}`}>{siteInfo.email}</a>}
        <Link className="company-footer-delivery" href="/#delivery"><Icon name="truck" size={16}/>Check delivery to your area</Link>
        {siteInfo.socialProfiles.length > 0 && <div className="company-footer-socials">{siteInfo.socialProfiles.map(profile => <a key={profile.url} href={profile.url} target="_blank" rel="noopener noreferrer">{profile.label}</a>)}</div>}
        <Link className="company-footer-story" href="/shop#newsletter">Notes from the pantry <Icon name="arrow" size={14}/></Link>
      </section>
    </div>

    <div className="container"><div className="company-footer-payments">
      <div className="company-footer-payments-label"><span className="company-footer-pay-badge" aria-hidden="true"><ShieldCheck size={20} strokeWidth={2}/></span><span><strong>{payments.length ? "Safe, simple payments" : "Billing & payments"}</strong><small>{payments.length ? paySummary : "Online bills are prepared without collecting payment. Confirm accepted methods before paying."}</small></span></div>
      {payments.length > 0 && <PaymentMarks methods={payments}/>}
      {payments.length > 0 && <span className="company-footer-secure"><Lock size={14} strokeWidth={2.2}/><span><small>Payments secured by</small><strong>Razorpay</strong></span></span>}
    </div></div>

    <div className="company-footer-bottom"><div className="container">
      <span>© {new Date().getFullYear()} Dharmik Foods. All rights reserved.</span>
      <LanguageSwitcher className="footer-language"/><nav aria-label="Footer legal"><Link href="/privacy">Privacy</Link><Link href="/image-credits">Credits</Link><Link href="/contact">Contact</Link></nav>
      <a className="company-footer-top-link" href="#main-content" aria-label="Back to top"><Icon name="arrow" size={16} style={{ transform:"rotate(-90deg)" }}/><span>Back to top</span></a>
    </div></div>
  </footer>;
}
