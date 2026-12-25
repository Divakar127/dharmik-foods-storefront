import Link from "next/link";
import { ComboCard } from "../../components/combos";
import { Footer } from "../../components/shell";
import { getCombos } from "../../lib/api";
// Rendered per request; public catalog reads are cached in lib/api (force-dynamic would bypass that cache).
export const revalidate = 0;
export const metadata = { title: "Combo packs & gift boxes | Dharmik Foods", description: "Dharmik Foods products put together in packs and gift boxes that cost less than buying each item separately.", alternates: { canonical: "/combos" } };

export default async function Combos() {
  const combos = await getCombos();
  const packs = combos.filter(combo => combo.kind === "combo"), gifts = combos.filter(combo => combo.kind === "gift");
  return <><main id="main-content" className="container commerce-page combo-page">
    <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <span>Combo packs &amp; gift boxes</span></nav>
    <h1>Combo packs &amp; gift boxes</h1>
    {combos.length ? <p className="combo-page-intro">Products that go well together, for less than buying them one by one. The saving comes off in your cart.</p>
      : <><p className="combo-page-intro">There are no packs on sale right now.</p><Link className="button" href="/products#catalog">Browse all products</Link></>}
    {gifts.length > 0 && <><h2 className="combo-group">Gift boxes</h2><p>At checkout, choose “This is a gift” to add a message and send it straight to them.</p><div className="combo-grid">{gifts.map(combo => <ComboCard key={combo.id} combo={combo}/>)}</div></>}
    {packs.length > 0 && <><h2 className="combo-group">Combo packs</h2><p>Add a pack, then change quantities in your cart if you like.</p><div className="combo-grid">{packs.map(combo => <ComboCard key={combo.id} combo={combo}/>)}</div></>}
  </main><Footer/></>;
}
