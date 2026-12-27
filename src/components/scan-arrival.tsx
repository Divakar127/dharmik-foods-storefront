"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { scanMark } from "../shared/scan";
import { scannedFood, scannedShelf, useStallList } from "../shared/stall-list";
import { trackScan } from "../shared/tracking";
import { useT } from "../shared/i18n";
import { Icon } from "./icons";

type Props = { product: number; shelf?: never } | { shelf: { name: string; path: string }; product?: never };

/** When a page was opened from a printed code: adds it to the visitor's stall list and says so. */
export function ScanArrival({ product, shelf }: Props) {
  const [shown, setShown] = useState(false);
  const { foods, shelves } = useStallList();
  const { t } = useT();
  const name = shelf?.name, path = shelf?.path;
  useEffect(() => {
    const url = new URL(location.href);
    if (!url.searchParams.has(scanMark)) return;
    // Refreshing or sharing the page must not count as another scan.
    url.searchParams.delete(scanMark);
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    if (product) scannedFood(product); else if (name && path) scannedShelf(name, path);
    trackScan(product ? `product ${product}` : name || "");
    setShown(true);
  }, [product, name, path]);
  if (!shown) return null;
  const count = foods.length + shelves.length;
  return <aside className="scan-arrival" role="status"><Icon name="check" size={18}/><span>{t("list.saved")}</span><Link href="/my-list">{t("list.view", { n: count })}</Link><button type="button" aria-label={t("list.close")} onClick={() => setShown(false)}><Icon name="close" size={18}/></button></aside>;
}
