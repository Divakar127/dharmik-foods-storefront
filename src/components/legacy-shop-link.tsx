"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function LegacyShopLink() {
 const router = useRouter();
  useEffect(() => {
    if (window.location.hash === "#catalog") router.replace(`/products${window.location.search}#catalog`);
  }, [router]);
  return null;
}
