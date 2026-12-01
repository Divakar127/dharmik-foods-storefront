"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
export function LegacyHomeLink() {
 const router = useRouter();
 useEffect(()=>{if(["#catalog","#newsletter","#categories","#collections"].includes(window.location.hash))router.replace(`${window.location.hash === "#catalog" ? "/products" : "/shop"}${window.location.search}${window.location.hash}`);},[router]);
 return null;
}
