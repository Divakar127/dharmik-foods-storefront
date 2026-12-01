"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { deliveryCheck, deliveryConfig, rememberDelivery } from "../shared/delivery-cache";
import type { DeliveryCheck } from "../shared/experience";
import { Icon } from "./icons";
type Place = {place_id:string;label:string};
type Located = DeliveryCheck & {address?:string};
export function DeliveryPicker(){
 const id=useId(),dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),session=useRef(""),sequence=useRef(0);
 const [pin,setPin]=useState(""),[result,setResult]=useState<Located|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [maps,setMaps]=useState(false),[query,setQuery]=useState(""),[places,setPlaces]=useState<Place[]>([]),[searching,setSearching]=useState(false),[searchError,setSearchError]=useState(""),[activePlace,setActivePlace]=useState(-1);
 async function resolve(path:string,body?:object,save=true){
  const current=++sequence.current;setBusy(true);setError("");setResult(null);
  try{
   const response=await fetch(`/api/shop/${path}`,{method:body?"POST":"GET",headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined,cache:"no-store"});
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
  setBusy(true);setError("");
  navigator.geolocation.getCurrentPosition(position=>{void resolve("delivery/location",{latitude:position.coords.latitude,longitude:position.coords.longitude});},()=>{setBusy(false);setError("Location permission was denied or your position could not be found. Search for your area or enter a PIN code.");},{timeout:10000,maximumAge:60000,enableHighAccuracy:true});
 }
 function submit(e:FormEvent){e.preventDefault();void resolve(`delivery/check?pincode=${encodeURIComponent(pin)}`);}
 return <><button ref={trigger} className={`delivery-trigger${result?.available ? " delivery-selected" : ""}${busy ? " delivery-checking" : ""}`} onClick={()=>dialog.current?.showModal()} aria-haspopup="dialog" title="Choose your delivery location" aria-label={result?.available ? `Deliver to ${result.area}, ${result.pincode}. Change location` : "Choose your delivery location"}><span className="delivery-trigger-pin"><Icon name="location" size={20}/>{result?.available && <i/>}</span><span className="delivery-trigger-copy"><small>{busy ? "Checking delivery…" : "Deliver to"}</small><strong>{result?.available ? result.area || "Your area" : result ? "Check your area" : "Choose location"}</strong>{result && <span className="delivery-trigger-postcode">{result.pincode}</span>}</span><svg className="delivery-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg></button>
 <dialog className="delivery-dialog" ref={dialog} onClose={()=>trigger.current?.focus()} onKeyDown={e=>{
  if(e.key!=="Tab")return;
  const controls=[...e.currentTarget.querySelectorAll<HTMLElement>('button:enabled:not([tabindex="-1"]),input:enabled,a[href]')].filter(el=>el.getClientRects().length>0);
  const first=controls[0],last=controls[controls.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
  if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
 }} aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close();}}>
  <header className="delivery-dialog-head">
   <div className="delivery-heading"><span className="delivery-symbol"><Icon name="location" size={23}/></span><div><span className="delivery-eyebrow">DELIVERY LOCATION</span><h2 id={`${id}-title`}>Where should we deliver?</h2></div></div>
   <button type="button" className="dialog-dismiss" aria-label="Close delivery checker" autoFocus onClick={()=>dialog.current?.close()}><Icon name="close" size={20}/></button>
  </header>
  <div className="delivery-dialog-body">
   <p id={`${id}-description`} className="delivery-intro">Choose your area to check if we deliver to you.</p>
   {maps ? <div className="location-lookup">
    <label htmlFor={`${id}-place`}>Search your delivery area</label>
    <div className="delivery-search-field"><Icon name="search" size={19}/><input id={`${id}-place`} value={query} maxLength={120} autoComplete="off" placeholder="Area, street or landmark" disabled={busy} role="combobox" aria-expanded={places.length>0} aria-controls={`${id}-places`} aria-autocomplete="list" aria-activedescendant={activePlace>=0?`${id}-place-${activePlace}`:undefined} onChange={e=>{setQuery(e.target.value);setActivePlace(-1);}} onKeyDown={e=>{
     if(e.key==="Escape"&&places.length){e.preventDefault();e.stopPropagation();setQuery("");setPlaces([]);setActivePlace(-1);}
     if(e.key==="ArrowDown"&&places.length){e.preventDefault();setActivePlace(i=>(i+1)%places.length);}
     if(e.key==="ArrowUp"&&places.length){e.preventDefault();setActivePlace(i=>(i-1+places.length)%places.length);}
     if(e.key==="Enter"&&activePlace>=0&&places[activePlace]){e.preventDefault();selectPlace(places[activePlace]);}
    }}/>{query&&<button type="button" aria-label="Clear area search" disabled={busy} onClick={()=>{setQuery("");setPlaces([]);setActivePlace(-1);document.getElementById(`${id}-place`)?.focus();}}><Icon name="close" size={17}/></button>}</div>
    {searching&&<p className="location-search-status" role="status"><span className="delivery-spinner"/>Finding nearby matches…</p>}
    {searchError&&<p className="location-search-error" role="alert">{searchError} You can check by PIN code below.</p>}
    <ul className="location-predictions" id={`${id}-places`} role="listbox" aria-label="Suggested locations" hidden={!places.length}>{places.map((place,index)=><li key={place.place_id} role="presentation"><button id={`${id}-place-${index}`} type="button" role="option" aria-selected={activePlace===index} tabIndex={-1} disabled={busy} onClick={()=>selectPlace(place)}><Icon name="location" size={18}/><span>{place.label}</span><Icon name="arrow" size={16}/></button></li>)}</ul>
    {(places.length>0||!!result?.address)&&<img className="google-location-credit" src="https://maps.gstatic.com/mapfiles/api-3/images/powered-by-google-on-white3.png" alt="Powered by Google" width={144} height={18}/>}
    <button className="delivery-detect" type="button" disabled={busy} onClick={currentLocation}><span className="delivery-detect-icon"><Icon name="location" size={21}/></span><span><strong>Use my current location</strong><small>Allow location access on your device</small></span><Icon name="arrow" size={18}/></button>
   </div> : <p className="delivery-fallback-note">Enter your PIN code to check delivery availability.</p>}
   {maps&&<div className="delivery-method-divider"><span>or check by PIN code</span></div>}
   <form onSubmit={submit} className="delivery-pin-form"><label htmlFor={`${id}-pin`}>Delivery PIN code</label><div className="delivery-input"><input id={`${id}-pin`} disabled={busy} required type="text" inputMode="numeric" autoComplete="postal-code" pattern="[1-9][0-9]{5}" maxLength={6} placeholder="6-digit PIN code" value={pin} onChange={e=>{sequence.current++;setPin(e.target.value.replace(/\D/g,""));setResult(null);setError("");}}/><button className="button" disabled={busy||pin.length!==6}>{busy?<><span className="delivery-spinner"/>Checking…</>:<>Check<Icon name="arrow" size={17}/></>}</button></div></form>
   {busy&&<p className="delivery-progress" role="status">Checking your delivery location…</p>}
   {error&&<p className="delivery-error" role="alert">{error}</p>}
   {result&&<div className={`delivery-result${result.available?" available":""}`} role="status"><span className="delivery-result-icon"><Icon name={result.available?"check":"location"} size={20}/></span><div><strong>{result.available?"We deliver to your area":"We don’t deliver here yet"}</strong><p>{result.address||`${result.area?result.area+" · ":""}${result.pincode}`}</p>{!result.available&&<p>{result.message}</p>}</div></div>}
   {result?.available&&<button type="button" className="button delivery-continue" onClick={()=>dialog.current?.close()}>Deliver here<Icon name="arrow" size={18}/></button>}
  </div>
  <footer className="delivery-dialog-footer"><Icon name="shield" size={16}/><p>Only your PIN is saved on this device. Enter your full address at checkout. <Link href="/privacy" onClick={()=>dialog.current?.close()}>Privacy details</Link></p></footer>
 </dialog></>;
}
