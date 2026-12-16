"use client";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "./icons";
import { shoppingDepartments, shoppingHref, categoryIcon, featuredCategories } from "../shared/taxonomy";
import type { ProductFamily } from "../shared/families";
import { rangeMatches } from "../shared/family-search";
import { swatchFor } from "../shared/variety";
import { OptimizedImage } from "./optimized-image";

type Suggestion = { id:number; name:string; image_url:string; sku:string };
const recentKey = "df_recent_searches";
export function MobileSearch({ query, onSearch }: { query:string; onSearch:(query:string)=>void }) {
  const [open,setOpen] = useState(false), [draft,setDraft] = useState("");
  const [items,setItems] = useState<Suggestion[]>([]), [pending,setPending] = useState(false), [error,setError] = useState("");
  const [recent,setRecent] = useState<string[]>([]), [resolved,setResolved] = useState("");
  const dialog = useRef<HTMLDialogElement>(null), trigger = useRef<HTMLButtonElement>(null), input = useRef<HTMLInputElement>(null);
  const id=useId(), sequence=useRef(0);
  const router=useRouter(), closing=useRef(false);
  // Ranges and varieties are matched on the phone itself, so they appear instantly while typing.
  const [families,setFamilies] = useState<ProductFamily[]>([]), familiesRequested=useRef(false);
  useEffect(()=>{
    if(!open||familiesRequested.current)return;
    familiesRequested.current=true;
    fetch("/api/families").then(response=>response.ok?response.json():{items:[]}).then(data=>setFamilies(Array.isArray(data.items)?data.items:[])).catch(()=>{familiesRequested.current=false;});
  },[open]);
  const term=draft.trim();
  const familyMatches=term.length>=2&&families.length?rangeMatches(families,term).slice(0,3):[];
  const varietyMatches=familyMatches.flatMap(match=>match.varieties.map(variety=>({variety,family:match.family}))).slice(0,6);
  const go=(href:string)=>{remember(term);dismiss(()=>router.replace(href));};
  useEffect(() => {
    const element=dialog.current;
    if(!element)return;
    if(open){ if(!element.open)element.showModal(); input.current?.focus({preventScroll:true}); }
    else if(element.open)element.close();
  },[open]);
  useEffect(()=>{
    if(!open)return;
    const viewport=window.visualViewport;
    const resize=()=>dialog.current?.style.setProperty("--mobile-search-height",`${viewport?.height||window.innerHeight}px`);
    resize();viewport?.addEventListener("resize",resize);
    return()=>{viewport?.removeEventListener("resize",resize);dialog.current?.style.removeProperty("--mobile-search-height");};
  },[open]);
  useEffect(() => {
    const media=matchMedia("(min-width: 641px)");
    const resize=()=>{if(media.matches)dismiss();};
    media.addEventListener("change",resize);return()=>media.removeEventListener("change",resize);
  },[]);
  useEffect(()=>{
    const close=()=>{
      setOpen(false);closing.current=false;
    };
    window.addEventListener("popstate",close);
    return()=>window.removeEventListener("popstate",close);
  },[]);
  useEffect(() => {
    const serial=++sequence.current, controller=new AbortController(), term=draft.trim();
    setItems([]);setError("");setResolved("");setPending(open&&term.length>=2);
    if(!open||term.length<2)return;
    const timer=setTimeout(async()=>{
      try {
        const response=await fetch(`/api/shop/search/suggestions?q=${encodeURIComponent(term)}`,{signal:controller.signal,cache:"no-store"});
        if(!response.ok)throw new Error("Suggestions are unavailable. You can still search all products.");
        const data=await response.json();
        if(serial===sequence.current){setItems(data.items);setResolved(term);}
      } catch(reason){if(serial===sequence.current&&!controller.signal.aborted)setError((reason as Error).message);}
      finally{if(serial===sequence.current)setPending(false);}
    },250);
    return()=>{clearTimeout(timer);controller.abort();};
  },[draft,open]);
  function dismiss(action?:()=>void){
    if(closing.current)return;
    setOpen(false);
    if(history.state?.dfMobileSearch===id){
      if(action){
        // A result replaces the search entry; Back still returns to the prior page.
        const state={...history.state};delete state.dfMobileSearch;
        history.replaceState(state,"",location.href);action();
      }else{closing.current=true;history.back();}
    }else action?.();
  }
  function show(){
    if(closing.current)return;
    setDraft(query);setOpen(true);
    history.pushState({...history.state,dfMobileSearch:id},"",location.href);
    // Keep focus inside the tap gesture so iOS can open the search keyboard.
    dialog.current?.showModal();input.current?.focus({preventScroll:true});
    try{const saved=JSON.parse(localStorage.getItem(recentKey)||"[]");setRecent(Array.isArray(saved)?saved.filter((value):value is string=>typeof value==="string"&&value.length>0&&value.length<=120).slice(0,5):[]);}catch{setRecent([]);}
  }
  function remember(term:string){
    if(!term)return;
    const next=[term,...recent.filter(value=>value.toLowerCase()!==term.toLowerCase())].slice(0,5);
    setRecent(next);try{localStorage.setItem(recentKey,JSON.stringify(next));}catch{}
  }
  function search(term:string){const value=term.trim().slice(0,120);remember(value);dismiss(()=>onSearch(value));}
  function submit(event:FormEvent){event.preventDefault();search(draft);}
  return <>
    <button ref={trigger} className="mobile-search-launcher" type="button" aria-label={query?`Search the store. Current search: ${query}`:"Search products, ingredients or SKU"} aria-haspopup="dialog" aria-expanded={open} aria-controls={id} onClick={show}><Icon name="search" size={20}/><span className={query?"has-query":undefined}>{query||"Search products or SKU"}</span></button>
    <dialog ref={dialog} id={id} className="mobile-search-dialog" aria-labelledby={`${id}-title`} onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();dismiss();}}} onCancel={event=>{event.preventDefault();dismiss();}} onClose={()=>{setOpen(false);trigger.current?.focus({preventScroll:true});}}>
      <div className="mobile-search-heading"><button type="button" className="mobile-search-back" aria-label="Close search" onClick={()=>dismiss()}><Icon name="arrow" size={21}/></button><h2 id={`${id}-title`}>Search the store</h2></div>
      <form className="mobile-search-form" role="search" onSubmit={submit}>
        <label className="sr-only" htmlFor={`${id}-input`}>Product name, ingredient or SKU</label><Icon name="search" size={20}/>
        <input ref={input} id={`${id}-input`} type="search" name="q" value={draft} onChange={event=>setDraft(event.target.value)} placeholder="Product, ingredient or SKU" maxLength={120} autoComplete="off" enterKeyHint="search" spellCheck={false}/>
        {draft&&<button type="button" className="mobile-search-clear" aria-label="Clear search" onClick={()=>{setDraft("");input.current?.focus();}}><Icon name="close" size={19}/></button>}
      </form>
      <div className="mobile-search-content">
        {!draft.trim() ? <>
          {recent.length>0&&<section className="mobile-search-recent" aria-label="Recent searches"><div className="mobile-search-section-title"><h3>Recent searches</h3><button type="button" onClick={()=>{setRecent([]);try{localStorage.removeItem(recentKey);}catch{}}}>Clear</button></div><ul>{recent.map(term=><li key={term}><button type="button" onClick={()=>search(term)}><Icon name="search" size={17}/><span>{term}</span><Icon name="arrow" size={16}/></button></li>)}</ul></section>}
          <div className="mobile-search-departments">{shoppingDepartments.filter(group=>["fresh","pantry","wellness","beauty"].includes(group.id)).map(group=><Link key={group.id} href={shoppingHref(group.id)} onClick={event=>{event.preventDefault();dismiss(()=>router.replace(shoppingHref(group.id)));}}>{group.short_name}<Icon name="arrow" size={16}/></Link>)}</div><section className="mobile-search-categories" aria-label="Browse categories"><h3>Browse categories</h3><div>{featuredCategories.filter(category=>["Fruits","Vegetables","Groceries","Personal care","Beauty care","Kitchen vessels"].includes(category)).map(category=><Link key={category} href={`/products?category=${encodeURIComponent(category)}`} onClick={event=>{event.preventDefault();dismiss(()=>router.replace(`/products?category=${encodeURIComponent(category)}`));}}><span><Icon name={categoryIcon(category)} size={22}/></span><strong>{category}</strong><Icon name="arrow" size={16}/></Link>)}</div></section>
          <p className="mobile-search-help">Know the product code? Enter its SKU to find it directly.</p>
        </> : <>
          <p className="mobile-search-status" role="status" aria-live="polite">{draft.trim().length<2?"Type at least 2 characters for suggestions.":pending?"Finding products…":error||(!items.length&&resolved?`No suggestions for “${resolved}”. Try another name or SKU.`:`${items.length} matching ${items.length===1?"product":"products"}`)}</p>
          {familyMatches.length>0&&<section className="mobile-search-ranges" aria-label="Matching ranges"><h3>Ranges</h3><ul>{familyMatches.map(({family})=><li key={family.slug}><Link href={`/families/${family.slug}`} onClick={event=>{event.preventDefault();go(`/families/${family.slug}`);}}><OptimizedImage src={family.image_url||"/food/placeholder.svg"} alt="" width={48} height={48} sizes="48px" quality={75}/><span><strong>{family.name}</strong><small>{family.variety_count} varieties{family.local_name?` · ${family.local_name.split("·")[0].trim()}`:""}</small></span><span className="mobile-search-dots" aria-hidden="true">{(family.varieties||[]).slice(0,4).map(variety=><i key={variety.name} style={{background:swatchFor({swatch:variety.swatch,variety_name:variety.name,name:variety.name})}}/>)}</span></Link></li>)}</ul></section>}
          {varietyMatches.length>0&&<section className="mobile-search-ranges" aria-label="Matching varieties"><h3>Varieties</h3><ul>{varietyMatches.map(({variety,family})=><li key={`${family.slug}-${variety.name}`}><Link href={`/families/${family.slug}#varieties`} onClick={event=>{event.preventDefault();go(`/families/${family.slug}#varieties`);}}><i className="mobile-search-swatch" style={{background:swatchFor({swatch:variety.swatch,variety_name:variety.name,name:variety.name})}} aria-hidden="true"/><span><strong>{variety.name}</strong><small>{family.name}</small></span><Icon name="arrow" size={16}/></Link></li>)}</ul></section>}
          {pending&&<div className="mobile-search-skeleton" aria-hidden="true">{[0,1,2].map(n=><div key={n}><span/><div><i/><i/></div></div>)}</div>}
          {!pending&&items.length>0&&<ul className="mobile-search-matches" aria-label="Matching products">{items.map(product=><li key={product.id}><Link href={`/products/${product.id}`} onClick={event=>{event.preventDefault();remember(draft.trim());dismiss(()=>router.replace(`/products/${product.id}`));}}><OptimizedImage src={product.image_url||"/food/placeholder.svg"} alt="" width={56} height={56} sizes="56px" quality={75}/><span><strong>{product.name}</strong><small>{product.sku}</small></span><Icon name="arrow" size={18}/></Link></li>)}</ul>}
          <button type="button" className="mobile-search-all" onClick={()=>search(draft)}>Search all products<Icon name="arrow" size={18}/></button>
        </>}
      </div>
    </dialog>
  </>;
}
