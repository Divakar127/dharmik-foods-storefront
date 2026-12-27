import Link from "next/link";
import { FoodChart } from "../../components/food-chart";
import { ScanArrival } from "../../components/scan-arrival";
import { Footer } from "../../components/shell";
import { getProducts } from "../../lib/api";
import { shelves } from "../../shared/scan";
// Rendered per request; public catalog reads are cached in lib/api (force-dynamic would bypass that cache).
export const revalidate = 0;
export const metadata = { alternates: { canonical: "/sugar-smart" }, title: "Diabetes-Friendly Picks | Dharmik Foods", description: "Compare the fibre, sugar and protein in 100 g of each food, side by side." };
const figure = (value: string | null | undefined) => value != null && value !== "" ? `${Number(value)} g` : "Not supplied";
export default async function SugarSmart() {
  const data = await getProducts(new URLSearchParams({ collection: "Diabetes-Friendly Picks", page_size: "100" }));
  const shelf = shelves["diabetes-friendly"];
  return <><ScanArrival shelf={shelf}/><main id="main-content" className="scan-page"><div className="container">
    <FoodChart title={shelf.name} products={data.items}/>
    {data.items.length > 0 && <details className="scan-more"><summary>All figures in one table</summary>
      <div className="order-table-wrap"><table className="order-table"><caption className="sr-only">Nutrition and reported glycaemic index of each food</caption><thead><tr><th>Food</th><th>Carbohydrate</th><th>Fibre</th><th>Total sugars</th><th>Protein</th><th>Reported GI</th></tr></thead><tbody>{data.items.map(p => <tr key={p.id}><td><Link href={`/products/${p.id}`}>{p.name}</Link><small>{p.nutrition_basis}</small></td><td>{figure(p.carbohydrate_g)}</td><td>{figure(p.fibre_g)}</td><td>{figure(p.sugar_g)}</td><td>{figure(p.protein_g)}</td><td>{p.glycemic_index != null ? <a href={p.glycemic_source} target="_blank" rel="noopener noreferrer">{p.glycemic_index}, see source</a> : "Not supplied"}</td></tr>)}</tbody></table></div>
      <p>Glycaemic index (GI) is shown only when a source for that product is attached. A lower GI does not make a food suitable for everyone: portions, cooking and the rest of the meal matter too. <a href="https://www.diabetes.org.uk/living-with-diabetes/eating/carbohydrates-and-diabetes/glycaemic-index-and-diabetes" target="_blank" rel="noopener noreferrer">Read Diabetes UK’s guide to GI</a></p></details>}
  </div></main><Footer/></>;
}
