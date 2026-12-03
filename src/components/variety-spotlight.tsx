import Link from "next/link";
import { getFamilies } from "../lib/api";
import { FamilyCarousel } from "./family-carousel";
import { Icon } from "./icons";
export async function VarietySpotlight({contained=false}:{contained?:boolean}){
  const result=await getFamilies().catch(()=>null);
  const families=result?.items||[],featured=families.filter(family=>family.featured);
  const visible=(featured.length?featured:families).slice(0,12);
  return <section className={`family-discovery${contained?" container":""}`} aria-labelledby={contained?"home-family-title":"shop-family-title"}><div className="family-section-heading"><div><p className="eyebrow">THE DHARMIK DIFFERENCE</p><h2 id={contained?"home-family-title":"shop-family-title"}>Everyday products.<br/>More varieties to discover.</h2></div><p>Start with an ingredient you know. Explore its varieties, discover what makes each one different, then choose your brand and pack.</p></div>{visible.length>0&&<FamilyCarousel families={visible}/>}<div className="family-section-footer"><span>Choose the variety first. Pick your pack next.</span><Link href={families.length?"/families":"/products"} className="text-link">{families.length?"Browse all product families":"Explore our shelves"}<Icon name="arrow" size={16}/></Link></div></section>;
}
