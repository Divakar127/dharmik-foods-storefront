"use client";
import { useEffect } from "react";
export function LegacyHomeLink() {
 useEffect(()=>{if(["#catalog","#newsletter","#categories","#collections"].includes(window.location.hash))window.location.replace(`/shop${window.location.search}${window.location.hash}`);},[]);
 return null;
}
