import Link from "next/link";
import { Footer } from "../../components/shell";
import { SavedProducts } from "../../components/saved-products";
import "./saved.css";
export const metadata = { title: "Wishlist | Dharmik Foods" };
export default function SavedPage() {
  return <><main id="main-content" className="container saved-page">
    <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><span>Wishlist</span></nav>
    <SavedProducts/>
  </main><Footer/></>;
}
