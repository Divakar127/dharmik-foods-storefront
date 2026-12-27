import Link from "next/link";
import { FoodChart } from "../../components/food-chart";
import { ScanArrival } from "../../components/scan-arrival";
import { Footer } from "../../components/shell";
import { getProducts } from "../../lib/api";
import { fibreShelf } from "../../shared/scan";
// Rendered per request; public catalog reads are cached in lib/api (force-dynamic would bypass that cache).
export const revalidate = 0;
export const metadata = { alternates: { canonical: "/sugar-smart" }, title: "High in fibre, low in sugar | Dharmik Foods", description: "Foods with at least 6 g of fibre and no more than 5 g of sugar in 100 g, compared side by side." };
const figure = (value: string | null | undefined) => value != null && value !== "" ? `${Number(value)} g` : "Not supplied";
export default async function SugarSmart() {
  const data = await getProducts(new URLSearchParams({ collection: fibreShelf.name, page_size: "100" }));
  return <><ScanArrival shelf={fibreShelf}/><main id="main-content" className="scan-page"><div className="container">
    <FoodChart title={fibreShelf.name} products={data.items}/>
    {data.items.length > 0 && <details className="scan-more"><summary>All figures in one table</summary>
      <div className="order-table-wrap"><table className="order-table"><caption className="sr-only">Nutrition and reported glycaemic index of each food</caption><thead><tr><th>Food</th><th>Carbohydrate</th><th>Fibre</th><th>Total sugars</th><th>Protein</th><th>Reported GI</th></tr></thead><tbody>{data.items.map(p => <tr key={p.id}><td><Link href={`/products/${p.id}`}>{p.name}</Link><small>{p.nutrition_basis}</small></td><td>{figure(p.carbohydrate_g)}</td><td>{figure(p.fibre_g)}</td><td>{figure(p.sugar_g)}</td><td>{figure(p.protein_g)}</td><td>{p.glycemic_index != null ? <a href={p.glycemic_source} target="_blank" rel="noopener noreferrer">{p.glycemic_index}, see source</a> : "Not supplied"}</td></tr>)}</tbody></table></div>
      <p>Glycaemic index (GI) is shown only when a source for that product is attached. A lower GI does not make a food suitable for everyone: portions, cooking and the rest of the meal matter too.</p>
      <p>This shelf lists foods with at least 6 g of fibre and no more than 5 g of sugar in 100 g.</p></details>}
  </div></main><Footer/></>;
}
