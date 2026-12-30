"use client";
import { usePathname } from "next/navigation";
import { BrandMark } from "./icons";
import { useSeason } from "./season";
import { SeasonLogo } from "../shared/season-logo";

// Only the image responds to routing; the shared header and its providers stay mounted.
export function SiteBrand({ sizes }: { sizes?:string }) {
  const path=usePathname(), {id}=useSeason();
  const shopping=["/families","/shop","/products","/cart","/checkout","/saved","/sugar-smart","/my-list","/orders","/account"].some(route=>path===route||path.startsWith(`${route}/`));
  const mark=<BrandMark variant={shopping?"foods":"main"} cut={id!=="default"} sizes={sizes}/>;
  return id==="default"?mark:<SeasonLogo season={id} art={`/brand/${shopping?"dharmik-foods-logo":"dharmik-logo"}-cut-640.webp`}>{mark}</SeasonLogo>;
}
