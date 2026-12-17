import type { CSSProperties } from "react";
import Link from "next/link";
import { shoppingDepartments, shoppingHref, featuredDepartments } from "../shared/taxonomy";
import { Icon } from "./icons";
import { OptimizedImage } from "./optimized-image";

export function DepartmentBrowser({ compact=false }: { compact?:boolean }) {
  const groups = compact ? featuredDepartments.map(id=>shoppingDepartments.find(group=>group.id===id)!) : shoppingDepartments;
  return <ul className={`department-circles${compact?" department-circles-compact":""}`} aria-label="Shop by department">{groups.map((group,index)=><li key={group.id} data-reveal style={{"--i":index} as CSSProperties}>
    <Link href={shoppingHref(group.id)} className="category-circle-link" aria-label={`${group.name}: ${group.description}`}>
      <span className="category-circle-media"><img src={`/departments/circles/${group.id}-400.webp`} srcSet={`/departments/circles/${group.id}-200.webp 200w, /departments/circles/${group.id}-400.webp 400w`} sizes={compact?"(max-width:1100px) 30vw, 196px":"(max-width:640px) 30vw, (max-width:1100px) 22vw, 196px"} alt="" width="400" height="400" loading="lazy" decoding="async"/></span>
      <span className="category-circle-go" aria-hidden="true"><Icon name="arrow" size={15}/></span><span className="category-circle-label">{group.name}</span>
    </Link>
  </li>)}{!compact&&<li data-reveal style={{"--i":groups.length} as CSSProperties}><Link href="/products" className="category-circle-link"><span className="category-circle-media category-circle-assortment" aria-hidden="true">{["fresh","pantry","beauty"].map(id=><img key={id} src={`/departments/circles/${id}-200.webp`} alt="" width="200" height="200" loading="lazy" decoding="async"/>)}</span><span className="category-circle-go" aria-hidden="true"><Icon name="arrow" size={15}/></span><span className="category-circle-label">All products</span></Link></li>}</ul>;
}

export function RangeStories() {
  return <div className="range-stories">{[
    {id:"pantry",eyebrow:"FOR THE EVERYDAY KITCHEN",title:"Start with the essentials.",image:"/food/photos/millet.webp",alt:"Millet grains",copy:"Grains, spices, oils and familiar ingredients for home cooking."},
    {id:"beauty",eyebrow:"A LITTLE EVERYDAY CARE",title:"Care, from head to toe.",image:"/about/beauty-care.webp",alt:"Personal care arrangement",copy:"Explore beauty and personal care for your daily routine."},
    {id:"fresh",eyebrow:"FROM THE PRODUCE AISLE",title:"Bring a little fresh home.",image:"/departments/fresh-produce.webp",alt:"Representative fresh vegetables in a woven basket",copy:"Find fruits and vegetables for the meals you love to make."}
  ].map((story,index)=><Link href={shoppingHref(story.id)} key={story.id} className={`range-story range-story-${story.id}`} data-reveal style={{"--i":index} as CSSProperties}><div className="range-story-image"><OptimizedImage src={story.image} alt={story.alt} width={600} height={450} sizes="(max-width: 640px) 100vw, 460px" quality={75} loading="lazy"/></div><div className="range-story-copy"><span className="eyebrow">{story.eyebrow}</span><h3>{story.title}</h3><p>{story.copy}</p><span className="range-story-action">Explore {shoppingDepartments.find(group=>group.id===story.id)!.short_name.toLowerCase()}<Icon name="arrow" size={16}/></span></div></Link>)}</div>;
}
