"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { departmentMenus, allDepartmentColumns } from "../shared/department-menu";
import { Icon } from "./icons";

export function CategoryNav(){
  const [open,setOpen]=useState<string|null>(null), [panelLeft,setPanelLeft]=useState(0);
  const path=usePathname(), root=useRef<HTMLElement>(null), lastTrigger=useRef<HTMLButtonElement|null>(null), id=useId();
  useEffect(()=>{setOpen(null);},[path]);
  useEffect(()=>{
    if(!open)return;
    const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(null);};
    const escape=(event:KeyboardEvent)=>{if(event.key==="Escape"){setOpen(null);lastTrigger.current?.focus();}};
    const resize=()=>setOpen(null);
    window.addEventListener("resize",resize);
    document.addEventListener("pointerdown",outside);document.addEventListener("keydown",escape);
    return ()=>{window.removeEventListener("resize",resize);document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape);};
  },[open]);
  const columns=open==="all"?allDepartmentColumns:departmentMenus.find(section=>section.id===open)?.columns || [];
  const label=open==="all"?"All departments":departmentMenus.find(section=>section.id===open)?.label || "";
  function toggle(value:string,button:HTMLButtonElement){
    lastTrigger.current=button;
    const hostElement=button.closest<HTMLElement>(".department-nav-inner")!, host=hostElement.getBoundingClientRect(), trigger=button.getBoundingClientRect();
    // Rects are in on-screen pixels; the panel is positioned in layout pixels (they differ under the desktop zoom).
    const scale=host.width/(hostElement.offsetWidth||host.width)||1, hostWidth=hostElement.offsetWidth||host.width;
    const count=value==="all"?allDepartmentColumns.length:departmentMenus.find(menu=>menu.id===value)!.columns.length;
    const width=count<=3?Math.min(hostWidth,count*260+56):hostWidth;
    setPanelLeft(Math.max(0,Math.min(hostWidth-width,(trigger.left-host.left+trigger.width/2)/scale-width/2)));
    setOpen(current=>current===value?null:value);
  }
  return <nav ref={root} className="department-navigation" aria-label="Shop departments" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setOpen(null);}}>
    <div className="container department-nav-inner"><div className="department-nav-triggers">
      <button type="button" className="department-all-trigger" aria-expanded={open==="all"} aria-controls={`${id}-panel`} onClick={event=>toggle("all",event.currentTarget)}><Icon name="grid" size={17}/>All departments<Icon name="chevron-down" size={16}/></button>
      {departmentMenus.map(section=><button type="button" key={section.id} aria-expanded={open===section.id} aria-controls={`${id}-panel`} onClick={event=>toggle(section.id,event.currentTarget)}>{section.label}<Icon name="chevron-down" size={16}/></button>)}
      <Link className="department-varieties-link" href="/families" aria-current={path.startsWith("/families")?"page":undefined}><Icon name="varieties" size={17}/>Varieties</Link>
    </div>
    {open&&<DepartmentMenuPanel label={label} columns={columns} panelId={`${id}-panel`} overview={open==="all"} left={panelLeft} onDismiss={()=>setOpen(null)} onClose={()=>{setOpen(null);lastTrigger.current?.focus();}}/>}
    </div>
  </nav>;
}


type MenuColumn = {title:string;href?:string;links:{label:string;href:string}[]};
export function DepartmentMenuPanel({label,columns,panelId,overview=false,left=0,onDismiss,onClose}:{label:string;columns:MenuColumn[];panelId:string;overview?:boolean;left?:number;onDismiss?:()=>void;onClose?:()=>void}) {
  const style={"--menu-width":columns.length<=3?`${columns.length*260+56}px`:"100%",left,right:"auto"} as CSSProperties;
  return <div id={panelId} className={`department-mega-panel${columns.length>=7?" department-menu-many":""}${overview?" department-menu-overview":""}`} style={style} role="region" aria-labelledby={`${panelId}-title`}>
    <h2 id={`${panelId}-title`} className="sr-only">{label}</h2>
    <div className="department-mega-grid">{columns.map(column=><section key={column.title}><h3>{column.href?<Link href={column.href} onClick={onDismiss}>{column.title}</Link>:column.title}</h3><ul>{column.links.map(link=><li key={link.href}><Link href={link.href} onClick={onDismiss}>{link.label}</Link></li>)}</ul></section>)}</div>
    <div className="department-mega-bottom"><Link href="/families" onClick={onDismiss}>Explore product families<Icon name="arrow" size={14}/></Link><Link href="/products" onClick={onDismiss}>All products<Icon name="arrow" size={14}/></Link><button type="button" aria-label="Close department menu" onClick={onClose}><Icon name="close" size={18}/></button></div>
  </div>;
}
