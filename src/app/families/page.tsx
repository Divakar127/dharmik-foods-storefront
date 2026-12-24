import { StoreProblem } from "../../components/store-problem";
import { getFamilies } from "../../lib/api";
import { FamilyDirectory } from "../../components/family-directory";
import { Footer } from "../../components/shell";
// Rendered per request; public catalog reads are cached in lib/api (force-dynamic would bypass that cache).
export const revalidate = 0;
export const metadata = { alternates: { canonical: "/families" }, title: "Product families | Dharmik Foods", description: "Search every variety we stock: horse gram, honey, heritage rice, millets, eggs and more." };

export default async function Families() {
  let families: Awaited<ReturnType<typeof getFamilies>>["items"] = [], error = false;
  try { families = (await getFamilies()).items; } catch { error = true; }
  return <><main id="main-content" className="container family-directory-page">
    {error ? <StoreProblem title="We can’t load our product families right now"/> : <FamilyDirectory families={families} />}
  </main><Footer /></>;
}
