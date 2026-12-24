import type { Metadata } from "next";
import { Footer } from "../../components/shell";
import { DrinkExperience } from "./experience";
import "../../components/showcase-3d/showcase.css";

// Test page: reachable by address only, kept out of navigation, the sitemap and search engines.
export const metadata: Metadata = {
  title: "3D drink preview | Dharmik Foods",
  description: "An interactive 3D concept for a canned drink range.",
  robots: { index: false, follow: false },
};

export default function Drink3dPage() {
  return <><main id="main-content" className="d3-page"><DrinkExperience/></main><Footer/></>;
}
