import Link from "next/link";
import { Footer } from "../../components/shell";
import { SavedProducts } from "../../components/saved-products";
export const metadata = { title: "Saved foods | Dharmik Foods" };
export default function SavedPage() { return <><main id="main-content" className="container saved-page"><nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><span>Saved foods</span></nav><div className="section-heading"><div><p className="eyebrow">YOUR DHARMIK FOODS LIST</p><h1>Saved for another day.</h1><p>Keep your favourite foods together. Your list is stored in this browser.</p></div><Link className="text-link" href="/products#catalog">Continue browsing →</Link></div><SavedProducts/></main><Footer/></>; }
