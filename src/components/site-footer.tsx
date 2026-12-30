import Link from "next/link";
import { ArrowUp, MapPin, Mail, Phone, Truck } from "lucide-react";
import { SiteBrand } from "./site-brand";
import { SocialIcon } from "./social-icon";
import { siteInfo } from "../shared/site-info";
import { LanguageSwitcher } from "../shared/i18n";
import "./site-footer.css";

const columns: { title: string; label: string; links: [string, string][] }[] = [
  { title:"Shop", label:"Footer shopping", links:[["/products","All products"],["/families","Product families"],["/products?aisle=pantry","Groceries & cooking"],["/products?category=Fruits","Fruits"],["/products?category=Vegetables","Vegetables"],["/products?aisle=beauty","Beauty & personal care"],["/sugar-smart","High in fibre, low in sugar"],["/my-list","My stall list"]] },
  { title:"Help", label:"Footer customer care", links:[["/contact","Contact us"],["/account","Your account"],["/account#orders","Track an order"],["/shipping-policy","Shipping & delivery"],["/refund-policy","Returns & refunds"],["/#faq-title","Shopping questions"]] },
  { title:"Company", label:"Footer company", links:[["/about","About us"],["/journey","Our retail journey"],["/range","Our range"],["/vendors","Become a vendor"],["/shop#newsletter","Newsletter"]] },
];

export function SiteFooter() {
  const { socialProfiles, address, location, mapsUrl, phone, email } = siteInfo;
  const place = <>{address && <>{address}, </>}{location}</>;
  return <footer className="site-footer company-footer"><div className="container">
    <div className="cf-main">
      <div className="cf-brand">
        <Link href="/" className="brand footer-brand" aria-label="Dharmik Foods home"><SiteBrand sizes="(max-width:640px) 150px, 176px"/></Link>
        <p>Organic groceries, fresh produce and everyday care, chosen by the family behind Shri Kannan Departmental Store.</p>
        <ul className="cf-contact">
          <li><MapPin size={18} aria-hidden="true"/><address>{mapsUrl ? <a href={mapsUrl} target="_blank" rel="noopener noreferrer">{place}</a> : place}</address></li>
          {phone && <li><Phone size={18} aria-hidden="true"/><a href={`tel:${phone.replace(/[^+\d]/g, "")}`}>{phone}</a></li>}
          {email && <li><Mail size={18} aria-hidden="true"/><a href={`mailto:${email}`}>{email}</a></li>}
          <li><Truck size={18} aria-hidden="true"/><Link href="/#delivery">Check delivery to your area</Link></li>
        </ul>
      </div>
      {columns.map(column => <nav key={column.title} className="cf-column" aria-label={column.label}><h3>{column.title}</h3><ul>{column.links.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul></nav>)}
    </div>

    <div className="cf-bottom">
      <span>© {new Date().getFullYear()} Dharmik Foods</span>
      <nav aria-label="Footer legal"><Link href="/privacy">Privacy</Link><Link href="/cookies">Cookies</Link><Link href="/terms">Terms</Link></nav>
      {socialProfiles.length > 0 && <ul className="cf-socials" aria-label="Social media">{socialProfiles.map(profile => <li key={profile.url}>
        <a href={profile.url} target="_blank" rel="noopener noreferrer" title={profile.label} aria-label={`${profile.label} (opens in a new tab)`}><SocialIcon name={profile.label} size={40}/></a>
      </li>)}</ul>}
      <LanguageSwitcher className="footer-language"/>
      <a className="cf-top" href="#main-content" aria-label="Back to top"><ArrowUp size={20} aria-hidden="true"/></a>
    </div>
  </div></footer>;
}
