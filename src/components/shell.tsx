import { DeliveryPicker } from "./delivery-picker";
import { CategoryNav } from "./category-nav";
import { ThemeToggle } from "../shared/theme";
import { BrandMark, Icon } from "./icons";
import { SearchBox } from "./search-box";
import { ShopLinks } from "./commerce";
import { SavedLink } from "./saved";
export function Header({ search = "", businessPage }: { search?: string; businessPage?: "home" | "about" }) {
  return <><a className="skip-link" href="#main-content">Skip to content</a><div className="utility-bar" hidden><div className="container"><span>Good food. Informed choices.</span><a href="/about">Our story <Icon name="arrow" size={13}/></a></div></div><header className="site-header"><div className="container header-main"><div className="brand-location"><a href="/" className="brand" aria-label="Dharmik Foods home"><BrandMark/><span>DHARMIK<small>FOODS</small></span></a><DeliveryPicker/></div><SearchBox initial={search}/><div className="header-actions"><SavedLink/><ShopLinks/><ThemeToggle/></div></div>{businessPage ? <nav className="business-nav" aria-label="Main navigation"><div className="container"><a href="/" aria-current={businessPage === "home" ? "page" : undefined}>Home</a><a href="/about" aria-current={businessPage === "about" ? "page" : undefined}>About Us</a><a href="/#range">Our range</a><a href="/about#journey">Our journey</a><a href="/#delivery">Delivery</a><a href="/shop" className="business-nav-shop">Shop online <Icon name="arrow" size={14}/></a></div></nav> : <CategoryNav/>}</header></>;
}
export { SiteFooter as Footer } from "./site-footer";
