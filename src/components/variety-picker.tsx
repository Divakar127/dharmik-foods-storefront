"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { imageFor, money, type Product } from "../shared/catalog";
import { Icon } from "./icons";
import { perKg } from "../shared/variety";
import { OptimizedImage } from "./optimized-image";

export function VarietyPicker({options,selectedId,name,onSelect,detailed=false,packs=false}:{options:Product[];selectedId:number;name:string;onSelect:(id:number)=>void;detailed?:boolean;packs?:boolean}) {
  const [open,setOpen]=useState(false),[query,setQuery]=useState("");
  const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),id=useId();
  useEffect(()=>{
    const element=dialog.current;
    if(!open||!element)return;
    const previous=document.body.style.overflow;document.body.style.overflow="hidden";element.showModal();
    return()=>{element.close();document.body.style.overflow=previous;};
  },[open]);
  const filtered=options.filter(option=>`${option.variant_label||""} ${option.pack_size} ${option.name} ${option.ingredients}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  function close(){setOpen(false);}
  return <><button ref={trigger} type="button" className={detailed?"variety-compare-trigger":"card-varieties-more"} aria-haspopup="dialog" onClick={()=>{setQuery("");setOpen(true);}}>{detailed?(packs?`View all ${options.length} packs`:`Compare all ${options.length} options`):`View all ${options.length}`}<Icon name="arrow" size={14}/></button>
    <dialog ref={dialog} className="variety-dialog" aria-labelledby={`${id}-title`} onCancel={close} onClose={()=>{close();trigger.current?.focus({preventScroll:true});}} onClick={event=>{if(event.target!==event.currentTarget)return;const rect=event.currentTarget.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)close();}}>
      <header className="variety-dialog-header"><div><span className="eyebrow">FIND YOUR EVERYDAY FAVOURITE</span><h2 id={`${id}-title`}>Choose your {packs?"pack":"variety"}</h2><p>{name} · {options.length} options</p></div><button type="button" aria-label="Close variety comparison" onClick={close}><Icon name="close" size={21}/></button></header>
      <div className="variety-dialog-search"><label htmlFor={`${id}-search`}>Find a variety or pack</label><div><Icon name="search" size={18}/><input autoFocus id={`${id}-search`} type="search" placeholder="Name, pack or ingredient" value={query} onChange={event=>setQuery(event.target.value)}/></div><span role="status" aria-live="polite">{filtered.length} of {options.length} options</span></div>
      <div className="variety-dialog-body"><ul className="variety-comparison-list">{filtered.map(option=><li key={option.id}><button type="button" className={`variety-comparison-option${selectedId===option.id?" is-selected":""}`} aria-pressed={selectedId===option.id} data-option-sku={option.sku} onClick={()=>{onSelect(option.id);close();}}><OptimizedImage src={imageFor(option)} alt="" width={80} height={80} sizes="80px" quality={75} loading="lazy"/><span className="variety-option-details"><strong>{option.variant_label||option.pack_size||option.name}</strong>{option.variant_label!==option.pack_size&&<small>{option.pack_size}</small>}{option.description&&<span>{option.description}</span>}</span><span className="variety-option-price"><strong>{money(option.price)}</strong><small className={option.available?"":"is-unavailable"}>{option.available?"In stock":"Sold out"}</small></span><span className="variety-option-check" aria-hidden="true">{selectedId===option.id&&<Icon name="check" size={15}/>}</span></button></li>)}</ul>{!filtered.length&&<p className="variety-empty">No matching options. Try a different name or pack size.</p>}</div>
      <footer className="variety-dialog-footer">Each option has its own price and availability. Select one to see it on the product.</footer>
    </dialog>
  </>;
}

export function DetailVarieties({product}:{product:Product}){
  const router=useRouter(),options=product.variants||[];
  if(options.length<2)return null;
  const selected=options.find(option=>option.id===product.id)||product;
  return <div className="detail-family-choice"><div><span className="eyebrow">{product.family_slug?"CHOOSE YOUR PACK":"MORE CHOICE, ONE PRODUCT FAMILY"}</span><h2>{options.length} {product.family_slug?"pack sizes":"options"} to explore</h2><p>Selected: <strong>{selected.variant_label||selected.pack_size}</strong></p></div><VarietyPicker name={product.name} options={options} selectedId={product.id} onSelect={id=>{if(id!==product.id)router.push(`/products/${id}`,{scroll:false});}} detailed packs={!!product.family_slug}/></div>;
}

/** Pack sizes of one variety as tappable cards with price per kg; long lists fall back to the searchable dialog. */
export function PackCards({product}:{product:Product}){
  const router=useRouter(),packs=product.variants||[];
  if(packs.length<2)return null;
  if(packs.length>6)return <DetailVarieties product={product}/>;
  const rates=packs.map(pack=>perKg(pack));
  const known=rates.filter((rate):rate is NonNullable<typeof rate>=>!!rate);
  const best=known.length===packs.length&&new Set(known.map(rate=>rate.unit)).size===1?Math.min(...known.map(rate=>rate.value)):null;
  const bestCount=best===null?0:known.filter(rate=>Math.abs(rate.value-best)<0.005).length;
  return <fieldset className="pack-cards"><legend>Choose your pack</legend><div>{packs.map((pack,index)=>{const rate=rates[index],isBest=best!==null&&bestCount===1&&rate&&Math.abs(rate.value-best)<0.005;return <button type="button" key={pack.id} aria-pressed={pack.id===product.id} className={pack.available?undefined:"is-sold-out"} onClick={()=>{if(pack.id!==product.id)router.push(`/products/${pack.id}`,{scroll:false});}}>{isBest&&<span className="pack-best">Best value</span>}<strong>{pack.pack_size}</strong><span>{money(pack.price)}</span><small>{pack.available?(rate?`${money(String(rate.value))} per ${rate.unit}`:"In stock"):"Sold out"}</small></button>;})}</div></fieldset>;
}
