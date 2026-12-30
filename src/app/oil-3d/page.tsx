import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import { Footer } from "../../components/shell";
import { getProducts } from "../../lib/api";
import { OilExperience } from "./experience";
import { oilsFrom, type Oil } from "./oils";
import "./oil-3d.css";

// Babylon.js trial, to compare with the Three.js pages. Reachable by address only.
export const metadata: Metadata = { title: "Cold-pressed oils in 3D | Dharmik Foods", robots: { index: false, follow: false } };
export const revalidate = 0;
export default async function Oil3dPage() {
  let oils: Oil[] = [];
  try { oils = oilsFrom((await getProducts(new URLSearchParams({ family: "cold-pressed-oils", page_size: "100", sort: "featured" }))).items); } catch (error) { console.error("Oil 3D: catalogue unavailable", error); }
  return <><main id="main-content" className="ol-page">{oils.length ? <OilExperience oils={oils}/> : <p className="ol-failed">The oils could not be loaded. <Link href="/products">See all products</Link></p>}</main><Footer/></>;
}
