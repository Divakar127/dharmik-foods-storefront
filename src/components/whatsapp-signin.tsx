"use client";
import { useEffect, useState, type FormEvent } from "react";
import { shopRequest, useCommerce } from "./commerce";
type Challenge={challenge_id:string;retry_after:number};
export function WhatsAppSignIn({configured}:{configured:boolean|null}){
 const {refresh}=useCommerce();
 const [phone,setPhone]=useState(""),[consent,setConsent]=useState(false),[code,setCode]=useState("");
 const [challenge,setChallenge]=useState<Challenge|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[retry,setRetry]=useState(0);
 useEffect(()=>{const timer=setInterval(()=>setRetry(v=>Math.max(0,v-1)),1000);return()=>clearInterval(timer);},[]);
 function normalized(){const digits=phone.replace(/[\s()-]/g,"");return /^\d{10}$/.test(digits)?`+91${digits}`:digits;}
 async function send(){
  setBusy(true);setError("");
  try{const result=await shopRequest<Challenge>("auth/whatsapp/start",{method:"POST",body:JSON.stringify({phone:normalized(),consent})});setChallenge(result);setRetry(result.retry_after);setCode("");}
  catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 async function submit(e:FormEvent){
  e.preventDefault();
  if(!challenge){await send();return;}
  setBusy(true);setError("");
  try{await shopRequest("auth/whatsapp/verify",{method:"POST",body:JSON.stringify({phone:normalized(),challenge_id:challenge.challenge_id,code})});await refresh();const channel=new BroadcastChannel("df-shop");channel.postMessage("signed-in");channel.close();}
  catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 return <div className="whatsapp-signin"><h2>Sign in with WhatsApp</h2><p>Receive a six-digit code on your WhatsApp number.</p>{configured===false&&<p className="commerce-info">WhatsApp sign-in is being set up. Google sign-in remains available below.</p>}
 <form className="commerce-form" onSubmit={submit}><label>WhatsApp number<input type="tel" autoComplete="tel" required maxLength={24} placeholder="Mobile number with country code" value={phone} readOnly={!!challenge} disabled={busy||!configured} onChange={e=>setPhone(e.target.value)}/><small>Indian numbers can be entered as 10 digits. For other numbers, include + and the country code.</small></label>
 {!challenge&&<label className="otp-consent"><input type="checkbox" required checked={consent} disabled={busy||!configured} onChange={e=>setConsent(e.target.checked)}/>I agree to receive a sign-in code on WhatsApp.</label>}
 {challenge&&<><p role="status">Enter the code sent to {normalized()}. It expires in five minutes.</p><label>Verification code<input autoFocus inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} value={code} disabled={busy} onChange={e=>setCode(e.target.value.replace(/\D/g,""))}/></label></>}
 {error&&<p role="alert" className="commerce-alert">{error}</p>}
 <button className="button" disabled={busy||!configured}>{busy?"Please wait…":challenge?"Verify and sign in":"Send WhatsApp code"}</button>
 {challenge&&<div className="otp-actions"><button type="button" className="quiet-button" disabled={busy||retry>0} onClick={()=>void send()}>{retry>0?`Resend in ${retry}s`:"Resend code"}</button><button type="button" className="quiet-button" disabled={busy} onClick={()=>{setChallenge(null);setCode("");setError("");}}>Change number</button></div>}
 </form><p className="fine-print">Your number is verified when you enter the code. See <a href="/privacy">how we use your information</a>.</p></div>;
}
