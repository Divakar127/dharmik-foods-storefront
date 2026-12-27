"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "../shared/i18n";
import { useStallList } from "../shared/stall-list";
import { Icon } from "./icons";

/** Pages opened by scanning at a stall: a one-tap switch between English and Tamil, and the visitor's list. */
export const isScanPage = (path: string) => path === "/sugar-smart" || path === "/my-list";
export function HeaderLanguage() {
  const path = usePathname();
  const { language, setLanguage, t } = useT();
  const { foods, shelves } = useStallList();
  const count = foods.length + shelves.length;
  if (!isScanPage(path)) return null;
  return <>
    {count > 0 && path !== "/my-list" && <Link className="header-list" href="/my-list" aria-label={t("list.view", { n: count })}><Icon name="list" size={22}/><b>{count}</b></Link>}
    {language === "en"
      ? <button type="button" className="header-language" lang="ta" onClick={() => setLanguage("ta")}>தமிழ்</button>
      : <button type="button" className="header-language" lang="en" onClick={() => setLanguage("en")}>English</button>}
  </>;
}
