import Link from "next/link";
import { getFamilies } from "../../lib/api";
import { FamilyDirectory } from "../../components/family-directory";
import { Footer } from "../../components/shell";
export const dynamic="force-dynamic";
export const metadata={title:"Explore Product Families | Dharmik Foods"};
export default async function Families(){
  let families:Awaited<ReturnType<typeof getFamilies>>["items"]=[],error=false;
  try{families=(await getFamilies()).items;}catch{error=true;}
  return <><main id="main-content" className="container family-directory-page"><nav className="family-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/shop">Shop</Link><span>/</span><span>Product families</span></nav><header className="family-page-heading"><p className="eyebrow">THE DHARMIK DIFFERENCE</p><h1>Find your ingredient.<br/>Discover its varieties.</h1><p>Explore a product family, compare the differences and choose the pack that suits your everyday.</p></header>{error?<div className="family-empty" role="alert"><h2>We couldn’t load our ranges</h2><p>Please try again shortly, or explore the catalog.</p><Link className="button" href="/products">Browse products</Link></div>:<FamilyDirectory families={families}/>}</main><Footer/></>;
}
