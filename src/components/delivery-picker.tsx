"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ArrowRight, ChevronDown, CircleCheck, LoaderCircle, LocateFixed, MapPin, MapPinOff, Search, ShieldCheck, X } from "lucide-react";
import { deliveryCheck, deliveryConfig, rememberDelivery } from "../shared/delivery-cache";
import type { DeliveryCheck } from "../shared/experience";
type Place = {place_id:string;label:string};
type Located = DeliveryCheck & {address?:string};
const stroke = 1.9;
export function DeliveryPicker(){
 const id=useId(),dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),pinInput=useRef<HTMLInputElement>(null),session=useRef(""),sequence=useRef(0);
 const [pin,setPin]=useState(""),[result,setResult]=useState<Located|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [maps,setMaps]=useState(false),[query,setQuery]=useState(""),[places,setPlaces]=useState<Place[]>([]),[searching,setSearching]=useState(false),[searchError,setSearchError]=useState(""),[activePlace,setActivePlace]=useState(-1);
 async function resolve(path:string,body?:object,save=true){
  const current=++sequence.current;setBusy(true);setError("");setResult(null);
  try{
   let response:Response;
   try{response=await fetch(`/api/shop/${path}`,{method:body?"POST":"GET",headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined,cache:"no-store",signal:AbortSignal.timeout(15000)});}
   catch(e){throw Error((e as Error).name==="TimeoutError"?"Checking delivery is taking too long. Please try again.":"We couldn’t reach the store. Check your connection and try again.");}
   const data=await response.json();
   if(!response.ok)throw Error(typeof data.detail==="string"?data.detail:"Delivery could not be checked. Try again.");
   if(current!==sequence.current)return;
   setResult(data);setPin(data.pincode);
   rememberDelivery(data);
   if(save){try{localStorage.setItem("df_delivery_pin",data.pincode);window.dispatchEvent(new CustomEvent("df-delivery-changed",{detail:id}));}catch{}}
  }catch(e){if(current===sequence.current)setError((e as Error).message);}
  finally{if(current===sequence.current)setBusy(false);}
 }
 useEffect(()=>{
  deliveryConfig().then((c:{google_maps_configured?:boolean})=>setMaps(!!c.google_maps_configured)).catch(()=>{});
  function restore(event?:Event){if((event?.type==="focus"&&dialog.current?.open)||(event instanceof CustomEvent&&event.detail===id))return;try{const saved=localStorage.getItem("df_delivery_pin");if(saved&&/^[1-9]\d{5}$/.test(saved)){setPin(saved);const current=++sequence.current;void deliveryCheck(saved).then(data=>{if(current===sequence.current){setResult(data);setPin(data.pincode);}}).catch(()=>{});}}catch{}}
  restore();window.addEventListener("df-delivery-changed",restore);window.addEventListener("focus",restore);
  return()=>{window.removeEventListener("df-delivery-changed",restore);window.removeEventListener("focus",restore);sequence.current++;};
 },[]);
 useEffect(()=>{
  if(!maps||query.trim().length<3){setPlaces([]);setSearchError("");setSearching(false);return;}
  const controller=new AbortController();setSearching(true);setPlaces([]);setSearchError("");setActivePlace(-1);
  session.current ||= crypto.randomUUID();
  const timer=setTimeout(()=>{fetch(`/api/shop/delivery/places?q=${encodeURIComponent(query.trim())}&session_token=${session.current}`,{signal:controller.signal,cache:"no-store"})
   .then(async r=>{const data=await r.json();if(!r.ok)throw Error(typeof data.detail==="string"?data.detail:"Location search is unavailable.");return data;})
   .then(data=>{if(!controller.signal.aborted)setPlaces(data.items||[]);})
   .catch(e=>{if(!controller.signal.aborted)setSearchError(e.message);})
   .finally(()=>{if(!controller.signal.aborted)setSearching(false);});},350);
  return()=>{clearTimeout(timer);controller.abort();};
 },[maps,query]);
 function selectPlace(place:Place){
  void resolve("delivery/place",{place_id:place.place_id,session_token:session.current});
  setQuery("");setPlaces([]);setActivePlace(-1);session.current="";
 }
 function currentLocation(){
  if(!navigator.geolocation){setError("Location access is unavailable. Search for your area or enter a PIN code.");return;}
  setBusy(true);setError("");setResult(null);
  navigator.geolocation.getCurrentPosition(position=>{void resolve("delivery/location",{latitude:position.coords.latitude,longitude:position.coords.longitude});},()=>{setBusy(false);setError("Location permission was denied or your position could not be found. Search for your area or enter a PIN code.");},{timeout:10000,maximumAge:60000,enableHighAccuracy:true});
 }
 function submit(e:FormEvent){e.preventDefault();void resolve(`delivery/check?pincode=${encodeURIComponent(pin)}`);}
 function changePin(){sequence.current++;setResult(null);setError("");setPin("");requestAnimationFrame(()=>pinInput.current?.focus());}
 const state=busy?"is-checking":result?.available?"is-set":result?"is-unavailable":"is-empty";
 const label=result?.available?`Deliver to ${result.area||"your area"}, ${result.pincode}. Change location`:result?`We don’t deliver to ${result.pincode} yet. Change location`:"Choose your delivery location";
 return <><button ref={trigger} type="button" className={`delivery-trigger dlv-trigger ${state}`} onClick={()=>dialog.current?.showModal()} aria-haspopup="dialog" title="Choose your delivery location" aria-label={label}>
  <span className="dlv-trigger-icon" aria-hidden="true">{busy?<LoaderCircle className="dlv-spin" size={18} strokeWidth={2.2}/>:result&&!result.available?<MapPinOff size={18} strokeWidth={stroke}/>:<MapPin size={18} strokeWidth={stroke}/>}{result?.available&&!busy&&<i/>}</span>
  <span className="dlv-trigger-copy"><small>{busy?"Checking delivery…":result?.available?"Delivering to":result?"Not delivering to":"Deliver to"}</small><strong><span className="dlv-trigger-area">{result?.available?result.area||"Your area":result?"Change area":"Set location"}</span>{result&&<em>{result.pincode}</em>}</strong></span>
  <ChevronDown className="dlv-trigger-chevron" size={16} strokeWidth={2.2} aria-hidden="true"/>
 </button>
 <dialog className="delivery-dialog dlv-dialog" ref={dialog} onClose={()=>trigger.current?.focus()} onKeyDown={e=>{
  if(e.key!=="Tab")return;
  const controls=[...e.currentTarget.querySelectorAll<HTMLElement>('button:enabled:not([tabindex="-1"]),input:enabled,a[href]')].filter(el=>el.getClientRects().length>0);
  const first=controls[0],last=controls[controls.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
  if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
 }} aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close();}}>
  <div className={`dialog-progress${busy||searching?" is-active":""}`} aria-hidden="true"/>
  <header className="dlv-head">
   <span className="dlv-head-icon" aria-hidden="true"><MapPin size={22} strokeWidth={2}/></span>
   <div className="dlv-head-copy"><h2 id={`${id}-title`}>Choose your delivery location</h2><p id={`${id}-description`}>We’ll check availability for your area before you shop.</p></div>
   <button type="button" className="dlv-close" aria-label="Close delivery checker" autoFocus onClick={()=>dialog.current?.close()}><X size={19} strokeWidth={2.2}/></button>
  </header>
  <div className="dlv-body" aria-busy={busy}>
   <div className="dlv-status" aria-live="polite">
    {busy&&<div className="dlv-card dlv-card-busy" role="status"><span className="dlv-card-icon"><LoaderCircle className="dlv-spin" size={20} strokeWidth={2.2}/></span><div><strong>Checking your delivery location…</strong><small>This usually takes a few seconds.</small></div><span className="dlv-card-shimmer" aria-hidden="true"/></div>}
    {!busy&&result&&<div className={`dlv-card ${result.available?"dlv-card-ok":"dlv-card-no"}`} role="status">
     <span className="dlv-card-icon">{result.available?<CircleCheck size={21} strokeWidth={2}/>:<MapPinOff size={20} strokeWidth={2}/>}</span>
     <div><strong>{result.available?`We deliver to ${result.area||"your area"}`:"We don’t deliver here yet"}</strong><small>{result.address||<>{result.area&&!result.available?`${result.area} · `:""}PIN {result.pincode}</>}</small>{!result.available&&result.message&&<small>{result.message}</small>}</div>
     <button type="button" className="dlv-card-change" onClick={changePin}>Change</button>
    </div>}
    {error&&!busy&&<p className="dlv-error" role="alert"><MapPinOff size={16} strokeWidth={2}/>{error}</p>}
   </div>
   <form onSubmit={submit} className="dlv-pin-form">
    <label htmlFor={`${id}-pin`}>Enter your PIN code</label>
    <div className="dlv-pin-field">
     <input ref={pinInput} id={`${id}-pin`} disabled={busy} required type="text" inputMode="numeric" autoComplete="postal-code" pattern="[1-9][0-9]{5}" maxLength={6} placeholder="e.g. 641001" value={pin} onChange={e=>{sequence.current++;setPin(e.target.value.replace(/\D/g,""));setResult(null);setError("");}}/>
     <span className="dlv-pin-count" aria-hidden="true">{pin.length}/6</span>
     <button className="dlv-pin-submit" disabled={busy||pin.length!==6}>{busy?<LoaderCircle className="dlv-spin" size={17} strokeWidth={2.2}/>:<>Check<ArrowRight size={16} strokeWidth={2.2}/></>}</button>
    </div>
   </form>
   {maps&&<>
    <div className="dlv-divider"><span>or find your area</span></div>
    <button className="dlv-locate" type="button" disabled={busy} onClick={currentLocation}><span className="dlv-locate-icon"><LocateFixed size={20} strokeWidth={2}/></span><span><strong>Use my current location</strong><small>Fastest — uses your device’s location</small></span><ArrowRight size={17} strokeWidth={2}/></button>
    <div className="dlv-search">
     <label className="sr-only" htmlFor={`${id}-place`}>Search your delivery area</label>
     <div className="dlv-search-field"><Search size={18} strokeWidth={2}/><input id={`${id}-place`} value={query} maxLength={120} autoComplete="off" placeholder="Search area, street or landmark" disabled={busy} role="combobox" aria-expanded={places.length>0} aria-controls={`${id}-places`} aria-autocomplete="list" aria-activedescendant={activePlace>=0?`${id}-place-${activePlace}`:undefined} onChange={e=>{setQuery(e.target.value);setActivePlace(-1);}} onKeyDown={e=>{
      if(e.key==="Escape"&&places.length){e.preventDefault();e.stopPropagation();setQuery("");setPlaces([]);setActivePlace(-1);}
      if(e.key==="ArrowDown"&&places.length){e.preventDefault();setActivePlace(i=>(i+1)%places.length);}
      if(e.key==="ArrowUp"&&places.length){e.preventDefault();setActivePlace(i=>(i-1+places.length)%places.length);}
      if(e.key==="Enter"&&activePlace>=0&&places[activePlace]){e.preventDefault();selectPlace(places[activePlace]);}
     }}/>{query&&<button type="button" aria-label="Clear area search" disabled={busy} onClick={()=>{setQuery("");setPlaces([]);setActivePlace(-1);document.getElementById(`${id}-place`)?.focus();}}><X size={16} strokeWidth={2.2}/></button>}</div>
     {searching&&<ul className="dlv-skeleton" role="status" aria-label="Finding nearby matches"><li/><li/><li/></ul>}
     {searchError&&<p className="dlv-error" role="alert">{searchError} You can check by PIN code above.</p>}
     <ul className="dlv-places" id={`${id}-places`} role="listbox" aria-label="Suggested locations" hidden={!places.length}>{places.map((place,index)=><li key={place.place_id} role="presentation"><button id={`${id}-place-${index}`} type="button" role="option" aria-selected={activePlace===index} tabIndex={-1} disabled={busy} onClick={()=>selectPlace(place)}><MapPin size={17} strokeWidth={2}/><span>{place.label}</span><ArrowRight size={15} strokeWidth={2}/></button></li>)}</ul>
     {(places.length>0||!!result?.address)&&<img className="dlv-google" src="https://maps.gstatic.com/mapfiles/api-3/images/powered-by-google-on-white3.png" alt="Powered by Google" width={144} height={18}/>}
    </div>
   </>}
   {result?.available&&!busy&&<button type="button" className="dlv-continue" onClick={()=>dialog.current?.close()}>Deliver to {result.pincode}<ArrowRight size={18} strokeWidth={2.2}/></button>}
  </div>
  <footer className="dlv-foot"><ShieldCheck size={16} strokeWidth={2}/><p>Only your PIN is saved on this device. Add your full address at checkout. <Link href="/privacy" onClick={()=>dialog.current?.close()}>Privacy</Link></p></footer>
 </dialog></>;
}
