"use client";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { DeliveryCheck } from "../shared/experience";
import { Icon } from "./icons";
type Place = {place_id:string;label:string};
type Located = DeliveryCheck & {address?:string};
export function DeliveryPicker(){
 const id=useId(),dialog=useRef<HTMLDialogElement>(null),session=useRef(""),sequence=useRef(0);
 const [pin,setPin]=useState(""),[result,setResult]=useState<Located|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [maps,setMaps]=useState(false),[query,setQuery]=useState(""),[places,setPlaces]=useState<Place[]>([]),[searching,setSearching]=useState(false),[searchError,setSearchError]=useState("");
 async function resolve(path:string,body?:object,save=true){
  const current=++sequence.current;setBusy(true);setError("");setResult(null);
  try{
   const response=await fetch(`/api/shop/${path}`,{method:body?"POST":"GET",headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined,cache:"no-store"});
   const data=await response.json();
   if(!response.ok)throw Error(typeof data.detail==="string"?data.detail:"Delivery could not be checked. Try again.");
   if(current!==sequence.current)return;
   setResult(data);setPin(data.pincode);
   if(save){try{localStorage.setItem("df_delivery_pin",data.pincode);window.dispatchEvent(new CustomEvent("df-delivery-changed",{detail:id}));}catch{}}
  }catch(e){if(current===sequence.current)setError((e as Error).message);}
  finally{if(current===sequence.current)setBusy(false);}
 }
 useEffect(()=>{
  fetch("/api/shop/delivery/config",{cache:"no-store"}).then(r=>r.ok?r.json():{}).then((c:{google_maps_configured?:boolean})=>setMaps(!!c.google_maps_configured)).catch(()=>{});
  function restore(event?:Event){if(event instanceof CustomEvent&&event.detail===id)return;try{const saved=localStorage.getItem("df_delivery_pin");if(saved&&/^[1-9]\d{5}$/.test(saved)){setPin(saved);void resolve(`delivery/check?pincode=${saved}`,undefined,false);}}catch{}}
  restore();window.addEventListener("df-delivery-changed",restore);window.addEventListener("focus",restore);
  return()=>{window.removeEventListener("df-delivery-changed",restore);window.removeEventListener("focus",restore);sequence.current++;};
 },[]);
 useEffect(()=>{
  if(!maps||query.trim().length<3){setPlaces([]);setSearchError("");setSearching(false);return;}
  const controller=new AbortController();setSearching(true);setPlaces([]);setSearchError("");
  session.current ||= crypto.randomUUID();
  const timer=setTimeout(()=>{fetch(`/api/shop/delivery/places?q=${encodeURIComponent(query.trim())}&session_token=${session.current}`,{signal:controller.signal,cache:"no-store"})
   .then(async r=>{const data=await r.json();if(!r.ok)throw Error(typeof data.detail==="string"?data.detail:"Location search is unavailable.");return data;})
   .then(data=>{if(!controller.signal.aborted)setPlaces(data.items||[]);})
   .catch(e=>{if(!controller.signal.aborted)setSearchError(e.message);})
   .finally(()=>{if(!controller.signal.aborted)setSearching(false);});},350);
  return()=>{clearTimeout(timer);controller.abort();};
 },[maps,query]);
 function currentLocation(){
  if(!navigator.geolocation){setError("Location access is unavailable. Search for your area or enter a PIN code.");return;}
  setBusy(true);setError("");
  navigator.geolocation.getCurrentPosition(position=>{void resolve("delivery/location",{latitude:position.coords.latitude,longitude:position.coords.longitude});},()=>{setBusy(false);setError("Location permission was denied or your position could not be found. Search for your area or enter a PIN code.");},{timeout:10000,maximumAge:60000,enableHighAccuracy:true});
 }
 function submit(e:FormEvent){e.preventDefault();void resolve(`delivery/check?pincode=${encodeURIComponent(pin)}`);}
 return <><button className="delivery-trigger" onClick={()=>dialog.current?.showModal()} aria-haspopup="dialog" title="Choose your delivery location"><Icon name="location" size={22}/><span><small>Deliver to</small><strong>{result?.available?`${result.area} · ${result.pincode}`:result?`${result.pincode} · Check area`:"Choose location"}</strong></span><span className="delivery-chevron" aria-hidden="true">⌄</span></button>
 <dialog className="delivery-dialog" ref={dialog} aria-labelledby={`${id}-title`} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close();}}>
  <div className="delivery-dialog-head"><span className="delivery-symbol"><Icon name="location" size={28}/></span><button type="button" className="dialog-dismiss" aria-label="Close delivery checker" onClick={()=>dialog.current?.close()}><Icon name="close"/></button></div>
  <h2 id={`${id}-title`}>Choose your delivery location</h2><p>Order type: Delivery. Select an area or use your current location to check availability.</p>
  {maps?<div className="location-lookup"><button className="secondary" type="button" disabled={busy} onClick={currentLocation}>Use my current location</button><label htmlFor={`${id}-place`}>Search area, street or landmark</label><input id={`${id}-place`} value={query} maxLength={120} autoComplete="off" placeholder="Start typing your delivery address" disabled={busy} onChange={e=>setQuery(e.target.value)}/>
   {searching&&<p role="status">Finding locations…</p>}{searchError&&<p role="alert">{searchError}</p>}
   {places.length>0&&<ul className="location-predictions" aria-label="Suggested locations">{places.map(place=><li key={place.place_id}><button type="button" disabled={busy} onClick={()=>{void resolve("delivery/place",{place_id:place.place_id,session_token:session.current});setQuery("");setPlaces([]);session.current="";}}>{place.label}</button></li>)}</ul>}
   {(places.length>0||searching||!!result?.address)&&<img className="google-location-credit" src="https://maps.gstatic.com/mapfiles/api-3/images/powered-by-google-on-white3.png" alt="Powered by Google" width={144} height={18}/>}
  </div>:<p>Address search is being set up. You can check delivery using your PIN code below.</p>}
  <form onSubmit={submit}><label htmlFor={`${id}-pin`}>{maps?"Or enter your PIN code":"Delivery PIN code"}</label><div className="delivery-input"><input id={`${id}-pin`} disabled={busy} required type="text" inputMode="numeric" autoComplete="postal-code" pattern="[1-9][0-9]{5}" maxLength={6} placeholder="6-digit PIN code" value={pin} onChange={e=>{sequence.current++;setPin(e.target.value.replace(/\D/g,""));setResult(null);setError("");}}/><button className="button" disabled={busy}>{busy?"Checking…":"Check delivery"}</button></div></form>
  {error&&<p className="commerce-alert" role="alert">{error}</p>}{result&&<div className={result.available?"delivery-result available":"delivery-result"} role="status"><strong>{result.available?"You’re in our delivery area":"Delivery unavailable for this location"}</strong>{result.address&&<p>{result.address}</p>}<p>{result.message}</p>{result.available&&<button className="button" onClick={()=>dialog.current?.close()}>Continue shopping</button>}</div>}
  <small className="delivery-privacy">Location is used only when you request it. We save your PIN code on this browser to recheck availability; your checkout address is entered separately. Google processes location searches. See <a href="/privacy">your information</a>.</small>
 </dialog></>;
}
