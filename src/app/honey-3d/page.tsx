import type { Metadata } from "next";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import { Footer } from "../../components/shell";
import { getProducts } from "../../lib/api";
import type { Product } from "../../shared/catalog";
import { buildRange } from "./catalogue";
import { HoneyExperience } from "./experience";
import "../../components/showcase-3d/showcase.css";
import "./honey-3d.css";

// Test page: reached from the honey range, kept out of the sitemap and search engines.
export const metadata: Metadata = {
  title: "Honey in 3D | Dharmik Foods",
  description: "An interactive 3D look at our honeys, from light to bold.",
  robots: { index: false, follow: false },
};
// Same request, and so the same cached answer, as /families/honey: at most one catalogue read a minute for all visitors.
export const revalidate = 0;

export default async function Honey3dPage() {
  let products: Product[] = [];
  try { products = (await getProducts(new URLSearchParams({ family: "honey", page_size: "100", sort: "featured" }))).items; }
  catch (error) { console.error("Honey 3D: showing the jars without prices", error); }
  return <><main id="main-content" className="d3-page hn-page"><HoneyExperience range={buildRange(products)}/></main><Footer/></>;
}
