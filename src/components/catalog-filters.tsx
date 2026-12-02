"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon } from "./icons";

export function CatalogFilters({ children, count }: { children: ReactNode; count: number }) {
  const [open, setOpen] = useState(false), id = useId();
  const [mobile, setMobile] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const query = matchMedia("(max-width: 960px)");
    const resize = () => { setMobile(query.matches); if(!query.matches)setOpen(false); };
    resize(); query.addEventListener("change", resize);
    return () => query.removeEventListener("change", resize);
  }, []);
  useEffect(() => {
    if (!mobile || !dialog.current) return;
    if (open && !dialog.current.open) dialog.current.showModal();
    else if (!open && dialog.current.open) dialog.current.close();
  }, [open, mobile]);
  return <aside id="catalog-filters" className={`filter-sidebar${open ? " filters-open" : ""}`} tabIndex={-1}>
    <button ref={toggle} type="button" className="mobile-filter-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}><Icon name="filter" size={18}/><strong>Filters</strong>{count > 0 && <span>{count}</span>}<small>{open ? "Hide filters" : "Refine products"}</small><Icon name={open ? "close" : "plus"} size={17}/></button>
    {mobile ? <dialog ref={dialog} id={id} className="catalog-filter-dialog" aria-labelledby={`${id}-title`} onClose={() => { setOpen(false); toggle.current?.focus({ preventScroll:true }); }} onCancel={() => setOpen(false)} onClick={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <header className="catalog-filter-dialog-head"><div><h2 id={`${id}-title`}>Filters {count > 0 && <span>({count})</span>}</h2><p>Products update as you choose.</p></div><button type="button" autoFocus aria-label="Close filters" onClick={() => setOpen(false)}><Icon name="close" size={20}/></button></header>
      <div className="catalog-filter-dialog-content">{children}</div>
    </dialog> : <div className="catalog-filter-body" id={id}>{children}</div>}
  </aside>;
}
