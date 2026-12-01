"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CategoryNav } from "./category-nav";
import { Icon } from "./icons";

export function HeaderNavigation() {
  const path = usePathname();
  if (path === "/" || path === "/about") return <nav className="business-nav" aria-label="Main navigation"><div className="container"><Link href="/" aria-current={path === "/" ? "page" : undefined}>Home</Link><Link href="/about" aria-current={path === "/about" ? "page" : undefined}>About Us</Link><Link href="/#range">Our range</Link><Link href="/about#journey">Our journey</Link><Link href="/shop" className="business-nav-shop">Shop online <Icon name="arrow" size={14}/></Link></div></nav>;
  if (["/products", "/cart", "/checkout", "/account", "/contact", "/motion-preview"].includes(path)) return null;
  return <CategoryNav/>;
}
