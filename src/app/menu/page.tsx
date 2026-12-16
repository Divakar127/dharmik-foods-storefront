import Link from "next/link";
import { getFamilies } from "../../lib/api";
import { departmentMenus } from "../../shared/department-menu";
import { shoppingHref } from "../../shared/taxonomy";
import { Icon } from "../../components/icons";
import "./menu.css";
import { OptimizedImage } from "../../components/optimized-image";
// Rendered per request; public catalog reads are cached in lib/api (force-dynamic would bypass that cache).
export const revalidate = 0;
export const metadata = { alternates: { canonical: "/menu" }, title: "Shop | Dharmik Foods", description: "Browse our ranges and departments." };

/** The Shop tab: ranges first, then every department as an expandable list. Built for phones; works anywhere. */
export default async function ShopMenu() {
  const families = await getFamilies().then(result => result.items).catch(() => []);
  return <main id="main-content" className="shop-menu">
    <header className="shop-menu-head container"><h1>Shop</h1><Link href="/products#catalog" className="shop-menu-all">All products <Icon name="arrow" size={15}/></Link></header>
    {families.length > 0 && <section className="shop-menu-ranges" aria-labelledby="menu-ranges">
      <div className="container shop-menu-section-head"><h2 id="menu-ranges">Our ranges</h2><Link href="/families">See all</Link></div>
      <ul className="shop-menu-range-list">{families.map(family => <li key={family.slug}><Link href={`/families/${family.slug}`}>
        <OptimizedImage src={family.image_url || "/food/placeholder.svg"} alt="" width={64} height={64} sizes="64px" quality={75} loading="lazy"/><span>{family.name}</span><small>{family.variety_count} varieties</small>
      </Link></li>)}</ul>
    </section>}
    <section className="container shop-menu-departments" aria-labelledby="menu-departments">
      <h2 id="menu-departments" className="shop-menu-label">Departments</h2>
      {departmentMenus.map(menu => <details key={menu.id} className="shop-menu-department">
        <summary><span className="shop-menu-initial" aria-hidden="true">{menu.label[0]}</span><span>{menu.label}</span><Icon name="chevron-down" size={20}/></summary>
        <ul>
          <li><Link href={shoppingHref(menu.id)} className="shop-menu-strong">All {menu.label}<Icon name="arrow" size={15}/></Link></li>
          {menu.columns.flatMap(column => column.links).map(link => <li key={link.href}><Link href={link.href}>{link.label}<Icon name="arrow" size={15}/></Link></li>)}
        </ul>
      </details>)}
    </section>
    <section className="container shop-menu-more" aria-labelledby="menu-more">
      <h2 id="menu-more" className="shop-menu-label">Dharmik Foods</h2>
      <ul>
        <li><Link href="/about">About us<Icon name="arrow" size={15}/></Link></li>
        <li><Link href="/journey">Our journey<Icon name="arrow" size={15}/></Link></li>
        <li><Link href="/contact">Contact<Icon name="arrow" size={15}/></Link></li>
      </ul>
    </section>
  </main>;
}
