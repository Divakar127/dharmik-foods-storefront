"use client";
import { usePathname } from "next/navigation";
import { BrandMark } from "./icons";
import { useSeason } from "./season";
import { LogoDressing } from "../shared/seasons";

// Only the image responds to routing; the shared header and its providers stay mounted.
export function SiteBrand({ sizes }: { sizes?:string }) {
  const path=usePathname(), {id}=useSeason();
  const shopping=["/families","/shop","/products","/cart","/checkout","/saved","/sugar-smart","/my-list","/orders","/account"].some(route=>path===route||path.startsWith(`${route}/`));
  const mark=<BrandMark variant={shopping?"foods":"main"} sizes={sizes}/>;
  return id==="default"?mark:<div className="season-logo">{mark}<LogoDressing season={id}/></div>;
}
