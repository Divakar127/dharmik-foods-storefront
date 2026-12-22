import Link from "next/link";
import { Icon, type IconName } from "./icons";
import { SiteBrand } from "./site-brand";
import { PaymentMarks } from "./payment-marks";
import { Lock, Mail, Phone } from "lucide-react";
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
  return <footer className="site-footer company-footer">
    <div className="cf-promises"><ul className="container">{promises.map(item => <li key={item.title}><span className="cf-promise-icon"><Icon name={item.icon} size={18}/></span><span><strong>{item.title}</strong><small>{item.text}</small></span></li>)}</ul></div>

    <div className="container cf-main">
      <div className="cf-brand">
        <Link href="/" className="brand footer-brand" aria-label="Dharmik Foods home"><SiteBrand sizes="(max-width:640px) 150px, 176px"/></Link>
        <p>Organic groceries, fresh produce and everyday care, chosen by the family behind Shri Kannan Departmental Store.</p>
        <ul className="cf-contact">
          <li><Icon name="location" size={16}/><address>{siteInfo.address && <>{siteInfo.address}, </>}{siteInfo.location}</address></li>
          {siteInfo.phone && <li><Phone size={16} aria-hidden="true"/><a href={`tel:${siteInfo.phone.replace(/[^+\d]/g, "")}`}>{siteInfo.phone}</a></li>}
          {siteInfo.email && <li><Mail size={16} aria-hidden="true"/><a href={`mailto:${siteInfo.email}`}>{siteInfo.email}</a></li>}
          <li><Icon name="truck" size={16}/><Link href="/#delivery">Check delivery to your area</Link></li>
        </ul>
        {siteInfo.mapsUrl && <a className="cf-text-link" href={siteInfo.mapsUrl} target="_blank" rel="noopener noreferrer">Get directions <Icon name="arrow" size={14}/></a>}
        {siteInfo.socialProfiles.length > 0 && <div className="cf-socials">{siteInfo.socialProfiles.map(profile => <a key={profile.url} href={profile.url} target="_blank" rel="noopener noreferrer">{profile.label}</a>)}</div>}
      </div>

      {columns.map(column => <nav key={column.title} className="cf-column" aria-label={column.label}><h3>{column.title}</h3><ul>{column.links.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul></nav>)}

      <section className="cf-connect" aria-labelledby="footer-connect-title">
        <h3 id="footer-connect-title">Stay in touch</h3>
        <p>Seasonal arrivals, restocks and notes from our pantry.</p>
        <Link className="cf-button" href="/shop#newsletter">Get pantry notes <Icon name="arrow" size={15}/></Link>
        <div className="cf-language"><LanguageSwitcher className="footer-language"/></div>
      </section>
    </div>

    {payments.length > 0 && <div className="container"><div className="cf-payments">
      <span className="cf-payments-label">We accept</span>
      <PaymentMarks methods={payments}/>
      <span className="cf-secure"><Lock size={14} strokeWidth={2.2} aria-hidden="true"/>Payments secured by <strong>Razorpay</strong></span>
    </div></div>}

    <div className="cf-bottom"><div className="container">
      <span>© {new Date().getFullYear()} Dharmik Foods. All rights reserved.</span>
      <nav aria-label="Footer legal"><Link href="/privacy">Privacy</Link><Link href="/image-credits">Credits</Link><Link href="/contact">Contact</Link><a className="cf-top" href="#main-content">Back to top <Icon name="arrow" size={13} style={{ transform:"rotate(-90deg)" }}/></a></nav>
    </div></div>
  </footer>;
}
