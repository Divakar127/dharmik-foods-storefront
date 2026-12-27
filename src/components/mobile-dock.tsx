"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCommerce } from "./commerce";
import { useSignIn } from "./sign-in-dialog";
import { Icon, type IconName } from "./icons";
import { money } from "../shared/catalog";
import { isScanPage } from "./header-language";

/**
 * Phone-only app-style navigation: a bottom tab bar (Home, Shop, Varieties, Account, Cart) and, once the
 * cart has items, a "View cart" bar above it. Both are hidden by CSS above 640px, so laptops are unchanged.
 * Pages with their own fixed action bar (product, cart, checkout) hide the dock.
 */
export function MobileDock() {
  const path = usePathname();
  const { cart, user, loading } = useCommerce();
  const { openSignIn } = useSignIn();
  if (path.startsWith("/checkout") || path === "/cart" || isScanPage(path) || /^\/products\/[^/]+$/.test(path)) return null;
  const count = cart?.item_count || 0;
  const tabs: { href: string; label: string; icon: IconName; on: boolean }[] = [
    { href: "/", label: "Home", icon: "home", on: path === "/" },
    { href: "/menu", label: "Shop", icon: "grid", on: path === "/menu" || path === "/shop" || path === "/products" },
    { href: "/families", label: "Varieties", icon: "varieties", on: path.startsWith("/families") },
  ];
  return <div className="mobile-dock">
    {count > 0 && <Link href="/cart" className="mobile-cartbar">
      <Icon name="cart" size={21}/>
      <span><strong>{count} {count === 1 ? "item" : "items"} · {money(cart!.total)}</strong><small>Review &amp; checkout</small></span>
      <b>View cart <Icon name="arrow" size={15}/></b>
    </Link>}
    <nav className="mobile-tabbar" aria-label="Main">
      {tabs.map(tab => <Link key={tab.href} href={tab.href} className="mobile-tab" aria-current={tab.on ? "page" : undefined}><span className="mobile-tab-pill"><Icon name={tab.icon} size={22}/></span>{tab.label}</Link>)}
      {user
        ? <Link href="/account" className="mobile-tab" aria-current={path.startsWith("/account") || path.startsWith("/orders") ? "page" : undefined}><span className="mobile-tab-pill"><Icon name="user" size={22}/></span>Account</Link>
        : <button type="button" className="mobile-tab" onClick={openSignIn} disabled={loading}><span className="mobile-tab-pill"><Icon name="user" size={22}/></span>Sign in</button>}
      <Link href="/cart" className="mobile-tab" aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}><span className="mobile-tab-pill"><Icon name="cart" size={22}/>{count > 0 && <b className="mobile-tab-badge">{count > 99 ? "99+" : count}</b>}</span>Cart</Link>
    </nav>
  </div>;
}
