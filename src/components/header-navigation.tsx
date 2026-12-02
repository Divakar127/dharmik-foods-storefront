"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CategoryNav } from "./category-nav";
import { Icon } from "./icons";

export function HeaderNavigation() {
  const path = usePathname();
  if (path === "/" || path === "/about" || path === "/range" || path === "/journey" || path === "/shop") return <>
    <nav className={`business-nav${path === "/shop" ? " mobile-only-business-nav" : ""}`} aria-label="Main navigation"><div className="container">
      <Link href="/" aria-current={path === "/" ? "page" : undefined}>Home</Link>
      <Link href="/about" aria-current={path === "/about" ? "page" : undefined}>About Us</Link>
      <Link className="business-nav-secondary" href="/range" aria-current={path === "/range" ? "page" : undefined}>Our range</Link>
      <Link className="business-nav-secondary" href="/journey" aria-current={path === "/journey" ? "page" : undefined}>Our journey</Link>
      <Link href="/shop" className="business-nav-shop" aria-current={path === "/shop" ? "page" : undefined}><span className="business-nav-desktop-label">Shop online</span><span className="business-nav-mobile-label">Shop</span><Icon name="arrow" size={14}/></Link>
    </div></nav>
    {path === "/shop" && <CategoryNav/>}
  </>;
  if (path.startsWith("/families")) return null;
  if (["/products", "/cart", "/checkout", "/account", "/contact", "/motion-preview"].includes(path)) return null;
  return <CategoryNav/>;
}
