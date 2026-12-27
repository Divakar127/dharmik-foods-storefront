"use client";
import { usePathname } from "next/navigation";
import { BrandMark } from "./icons";

// Only the image responds to routing; the shared header and its providers stay mounted.
export function SiteBrand({ sizes }: { sizes?:string }) {
  const path=usePathname();
  const shopping=["/families","/shop","/products","/cart","/checkout","/saved","/sugar-smart","/my-list","/orders","/account"].some(route=>path===route||path.startsWith(`${route}/`));
  return <BrandMark variant={shopping?"foods":"main"} sizes={sizes}/>;
}
