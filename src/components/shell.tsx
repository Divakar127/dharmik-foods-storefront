import Link from "next/link";
import { HeaderScrollOffset } from "./header-scroll-offset";
import { DeliveryPicker } from "./delivery-picker";
import { HeaderNavigation } from "./header-navigation";
import { Icon } from "./icons";
import { SiteBrand } from "./site-brand";
import { SearchBox } from "./search-box";
import { ShopLinks } from "./shop-links";
import { SavedLink } from "./saved";
import { HeaderLanguage } from "./header-language";
import { HeaderProgress } from "./header-progress";
import { SeasonGarland } from "./season";
// Mounted once by the root layout; only the secondary navigation follows the route.
export function Header() {
  return <><a className="skip-link" href="#main-content">Skip to content</a><div className="utility-bar" hidden><div className="container"><span>Good food. Informed choices.</span><Link href="/about">Our story <Icon name="arrow" size={13}/></Link></div></div><header className="site-header"><HeaderScrollOffset/><div className="container header-main"><div className="brand-location"><Link href="/" className="brand" aria-label="Dharmik Foods home"><SiteBrand/></Link><DeliveryPicker/></div><SearchBox/><div className="header-actions"><HeaderLanguage/><SavedLink/><ShopLinks/></div></div><HeaderNavigation/><HeaderProgress/><SeasonGarland/></header></>;
}
export { SiteFooter as Footer } from "./site-footer";
