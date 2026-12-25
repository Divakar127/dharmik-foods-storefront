"use client";
import { useEffect, useRef, type ReactNode } from "react";

/** A sideways-scrolling list that opens with the current item in view, without moving the page. */
export function ScrollToCurrent({ children, current }: { children: ReactNode; current: number }) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const row = list.current, item = row?.querySelector<HTMLElement>("[aria-current=page]");
    if (!row || !item) return;
    const rowBox = row.getBoundingClientRect(), box = item.getBoundingClientRect();
    row.scrollLeft += box.left - rowBox.left - (rowBox.width - box.width) / 2;
  }, [current]);
  return <ul ref={list}>{children}</ul>;
}
