"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { Product } from "../shared/catalog";
import { ProductCard } from "./product-card";
import { Icon } from "./icons";

export function ProductRail({ products, title = "From our shelves", eyebrow = "EXPLORE THE PANTRY", description = "Everyday essentials, ready for your next shop.", href = "/products" }: { products:Product[]; title?:string; eyebrow?:string; description?:string; href?:string }) {
  const id = useId(), root = useRef<HTMLElement>(null), track = useRef<HTMLDivElement>(null);
  const [paused,setPaused] = useState(false), [hovered,setHovered] = useState(false), [focused,setFocused] = useState(false), [resting,setResting] = useState(false), [ready,setReady] = useState(false);
  const restTimer = useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  // Touching, scrolling or clicking arrows pauses autoplay briefly; the pause button pauses it until pressed again.
  function rest(){ setResting(true); clearTimeout(restTimer.current); restTimer.current=setTimeout(()=>setResting(false),6000); }
  useEffect(()=>{setReady(true);return()=>clearTimeout(restTimer.current);},[]);
  const [visible,setVisible] = useState(false), [hidden,setHidden] = useState(false), [reduced,setReduced] = useState(false);
  const [overflow,setOverflow] = useState(false), [position,setPosition] = useState(0);
  const movingUntil = useRef(0), direction = useRef(1);

  useEffect(() => {
    const preference=matchMedia("(prefers-reduced-motion: reduce)");
    const motion=()=>setReduced(preference.matches), visibility=()=>setHidden(document.hidden);
    motion();visibility();preference.addEventListener("change",motion);document.addEventListener("visibilitychange",visibility);
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:.3});
    if(root.current)observer.observe(root.current);
    return()=>{observer.disconnect();preference.removeEventListener("change",motion);document.removeEventListener("visibilitychange",visibility);};
  },[]);
  useEffect(() => {
    const element=track.current;if(!element)return;
    const measure=()=>{setOverflow(element.scrollWidth>element.clientWidth+2);setPosition(element.scrollLeft);};
    const observer=new ResizeObserver(measure);observer.observe(element);measure();
    return()=>observer.disconnect();
  },[products.length]);

  function move(direction:number, manual=false) {
    const element=track.current, first=element?.firstElementChild as HTMLElement|null;
    if(!element||!first||performance.now()<movingUntil.current)return;
    if(manual)rest();
    const step=first.offsetWidth+parseFloat(getComputedStyle(element).gap||"0");
    const end=element.scrollWidth-element.clientWidth;
    const next=direction>0 ? (element.scrollLeft>=end-2?0:Math.min(end,element.scrollLeft+step)) : Math.max(0,element.scrollLeft-step);
    movingUntil.current=performance.now()+650;
    // Restart the row without animating backwards across the entire collection.
    element.scrollTo({left:next,behavior:reduced||(!next&&direction>0)?"instant":"smooth"});
  }
  const playing=overflow&&!paused&&!resting&&!hovered&&!focused&&!reduced&&visible&&!hidden;
  useEffect(() => {
    if(!playing)return;
    const timer=setInterval(()=>{
      const element=track.current;if(!element)return;
      if(element.scrollLeft>=element.scrollWidth-element.clientWidth-2)direction.current=-1;
      else if(element.scrollLeft<2)direction.current=1;
      move(direction.current);
    },3500);
    return()=>clearInterval(timer);
  },[playing,products.length]);

  if(!products.length)return null;
  return <section ref={root} className={`product-rail${ready?" is-ready":""}${visible?" is-in-view":""}`} aria-labelledby={`${id}-heading`} aria-roledescription="carousel"><div className="product-rail-heading"><div><p className="eyebrow">{eyebrow}</p><h2 id={`${id}-heading`}>{title}</h2><p>{description}</p></div><Link className="text-link" href={href}>View all <Icon name="arrow" size={16}/></Link></div>
    <div className="product-rail-track" id={`${id}-track`} ref={track} onScroll={event=>setPosition(event.currentTarget.scrollLeft)} onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)} onFocusCapture={()=>setFocused(true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocused(false);}} onPointerDown={rest} onWheel={rest}>
      {products.map((product,index)=><div className="product-rail-item" key={product.id} style={{["--rail-i" as string]:Math.min(index,5)}}><ProductCard product={product}/></div>)}
    </div>
    {overflow&&<div className="product-rail-footer"><span>Swipe or use the arrows to explore</span><div className="product-rail-controls" aria-label={`${title} controls`}><button type="button" aria-label="Previous products" aria-controls={`${id}-track`} disabled={position<2} onClick={()=>move(-1,true)}><Icon name="arrow" size={17}/></button>{!reduced&&<button type="button" aria-label={paused?"Play automatic products":"Pause automatic products"} aria-pressed={!paused} onClick={()=>setPaused(value=>!value)}>{paused?<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m8 5 11 7-11 7z"/></svg>:<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>}</button>}<button type="button" aria-label="Next products" aria-controls={`${id}-track`} onClick={()=>move(1,true)}><Icon name="arrow" size={17}/></button></div></div>}
  </section>;
}
