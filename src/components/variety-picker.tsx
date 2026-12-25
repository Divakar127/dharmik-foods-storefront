"use client";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { imageFor, money, type Product } from "../shared/catalog";
import { Icon } from "./icons";
import { packLabel, perKg } from "../shared/variety";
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

/** Pack sizes of one variety as tappable rows with price per kg; long lists fall back to the searchable dialog. */
export function PackCards({ product }: { product: Product }) {
  const router = useRouter(), packs = product.variants || [];
  // The next pack is a page of its own, so mark the tapped row at once instead of waiting for it.
  const [chosen, setChosen] = useState(product.id), [loading, startLoading] = useTransition();
  if (packs.length < 2) return null;
  if (packs.length > 6) return <DetailVarieties product={product} />;
  const active = loading ? chosen : product.id;
  const rates = packs.map(pack => perKg(pack));
  const known = rates.filter((rate): rate is NonNullable<typeof rate> => !!rate);
  const comparable = known.length === packs.length && new Set(known.map(rate => rate.unit)).size === 1;
  const lowest = comparable ? Math.min(...known.map(rate => rate.value)) : 0, highest = comparable ? Math.max(...known.map(rate => rate.value)) : 0;
  const single = known.filter(rate => Math.abs(rate.value - lowest) < 0.005).length === 1;
  const saving = highest ? Math.round((1 - lowest / highest) * 100) : 0;
  return <fieldset className="pack-options" aria-busy={loading}><legend>Choose your pack</legend><div>{packs.map((pack, index) => {
    const rate = rates[index], best = comparable && single && Math.abs(rate!.value - lowest) < 0.005;
    return <button type="button" key={pack.id} aria-pressed={pack.id === active} className={pack.available ? undefined : "is-sold-out"} onClick={() => { if (pack.id === active) return; setChosen(pack.id); startLoading(() => router.push(`/products/${pack.id}`, { scroll: false })); }}>
      <span className="pack-options-dot" aria-hidden="true"><Icon name="check" size={13} /></span>
      <span className="pack-options-size"><strong>{packLabel(pack.pack_size)}</strong>{best && pack.available && <span className="pack-options-best">{saving > 0 ? `Best value, save ${saving}%` : "Best value"}</span>}<small>{!pack.available ? "Sold out" : rate ? `${money(String(rate.value))} per ${rate.unit}` : "In stock"}</small></span>
      <span className="pack-options-price">{money(pack.price)}</span>
    </button>;
  })}</div></fieldset>;
}
