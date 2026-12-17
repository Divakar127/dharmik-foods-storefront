"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { catalogSearchEvent, catalogQueryEvent } from "../shared/catalog-search";
import { Icon } from "./icons";
import { MobileSearch } from "./mobile-search";
import type { ProductFamily } from "../shared/families";
import { rangeMatches } from "../shared/family-search";
import { swatchFor } from "../shared/variety";
import { OptimizedImage } from "./optimized-image";
import { allDepartmentColumns } from "../shared/department-menu";

type Suggestion = { id: number; name: string; image_url: string; sku: string };
export function SearchBox({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => { setOpen(false); setActive(-1); }, [pathname]);
  const [pending, setPending] = useState(false), [query, setQuery] = useState(initial), [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false), [active, setActive] = useState(-1), [queried, setQueried] = useState(false), [error, setError] = useState("");
  const links = useRef<(HTMLAnchorElement | null)[]>([]), sequence = useRef(0);
  // Ranges are matched in the browser, as on the phone search, so they show while typing.
  const [families, setFamilies] = useState<ProductFamily[]>([]), familiesRequested = useRef(false);
  useEffect(() => {
    if (!open || familiesRequested.current) return;
    familiesRequested.current = true;
    fetch("/api/families").then(response => response.ok ? response.json() : { items: [] }).then(data => setFamilies(Array.isArray(data.items) ? data.items : [])).catch(() => { familiesRequested.current = false; });
  }, [open]);
  const term = query.trim();
  const ranges = term.length >= 2 && families.length ? rangeMatches(families, term).slice(0, 2) : [];
  const options = [...ranges.map(({ family, varieties }) => ({ key:`range-${family.slug}`, href:`/families/${family.slug}${varieties.length ? "#varieties" : ""}` })), ...items.slice(0, 5).map(product => ({ key:`product-${product.id}`, href:`/products/${product.id}` }))];
  useEffect(() => { setQuery(initial); }, [initial]);
  // "/" focuses search from anywhere on the page, as on most modern stores.
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      const input = document.getElementById("site-search") as HTMLInputElement | null;
      if (!input || !input.offsetParent) return;
      event.preventDefault(); input.focus(); input.select();
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);
  useEffect(() => {
    const sync = (event: Event) => { if (typeof (event as CustomEvent).detail === "string") setQuery((event as CustomEvent<string>).detail); };
    window.addEventListener(catalogQueryEvent, sync);
    return () => window.removeEventListener(catalogQueryEvent, sync);
  }, []);
  useEffect(() => {
    const current = ++sequence.current, controller = new AbortController();
    setItems([]); setActive(-1); setError(""); setQueried(false);
    if (query.trim().length < 2) { setPending(false); return; }
    setPending(true);
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/shop/search/suggestions?q=${encodeURIComponent(query.trim())}`, { signal:controller.signal, cache:"no-store" });
        if (!response.ok) throw new Error("Search suggestions are temporarily unavailable.");
        const result = await response.json();
        if (current === sequence.current && !controller.signal.aborted) { setItems(result.items); setQueried(true); }
      } catch(reason) { if (current === sequence.current && !controller.signal.aborted) setError((reason as Error).message); }
      finally { if (current === sequence.current && !controller.signal.aborted) setPending(false); }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);

  function change(value: string) {
    setQuery(value); setActive(-1); setOpen(true);
    if (window.location.pathname === "/products") window.dispatchEvent(new CustomEvent(catalogSearchEvent, { detail:{ query:value } }));
  }
  function submit(event: FormEvent) {
    event.preventDefault(); setOpen(false);
    if (window.location.pathname === "/products") window.dispatchEvent(new CustomEvent(catalogSearchEvent, { detail:{ query:query.trim(), immediate:true } }));
    else router.push(`/products${query.trim() ? `?${new URLSearchParams({q:query.trim()})}` : ""}#catalog`);
  }
  return <div className="search-container" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <MobileSearch query={query} onSearch={value=>{setQuery(value);setOpen(false);if(window.location.pathname==="/products")window.dispatchEvent(new CustomEvent(catalogSearchEvent,{detail:{query:value,immediate:true}}));else router.push(`/products${value?`?${new URLSearchParams({q:value})}`:""}#catalog`);}}/>
    <form className="header-search" action="/products#catalog" method="get" role="search" onSubmit={submit}>
      <label className="sr-only" htmlFor="site-search">Search products by name, ingredient or SKU</label><span className="search-leading-icon"><Icon name="search" size={21}/></span>
      <input id="site-search" name="q" type="search" placeholder="Search products, ingredients or SKU" value={query} autoComplete="off" maxLength={120} role="combobox" aria-autocomplete="list" aria-expanded={open && options.length > 0} aria-controls={open && options.length > 0 ? "search-suggestions" : undefined} aria-activedescendant={open && active >= 0 && options[active] ? `suggestion-${active}` : undefined} onFocus={() => setOpen(true)} onChange={event => change(event.target.value)} onKeyDown={event => {
        if (event.key === "Escape") { setOpen(false); setActive(-1); }
        if (event.key === "ArrowDown" && options.length) { event.preventDefault(); setOpen(true); setActive(index => (index + 1) % options.length); }
        if (event.key === "ArrowUp" && options.length) { event.preventDefault(); setOpen(true); setActive(index => (index - 1 + options.length) % options.length); }
        if (event.key === "Enter" && open && active >= 0 && options[active]) { event.preventDefault(); links.current[active]?.click(); setOpen(false); }
      }}/>
      {query && <button type="button" className="search-clear" aria-label="Clear search" onClick={() => { change(""); document.getElementById("site-search")?.focus(); }}><Icon name="close" size={17}/></button>}
      <button type="submit" className="search-submit" aria-label="Search catalog"><span>Search</span><Icon name="arrow" size={18}/></button>
    </form>
    {open && term.length < 2 && <div className="search-suggestions search-panel search-browse" aria-label="Browse departments">
      <p className="search-group-title">Browse departments</p>
      <div className="search-browse-chips">{allDepartmentColumns.map(column => column.href && <Link key={column.title} href={column.href} onClick={() => setOpen(false)}>{column.title}</Link>)}</div>
    </div>}
    {open && term.length >= 2 && (ranges.length > 0 || pending || error || items.length > 0 || queried) && <div className="search-suggestions search-panel" id="search-suggestions" role="listbox" aria-label="Search suggestions">
      {ranges.length > 0 && <div role="group" aria-labelledby="search-ranges-title"><p className="search-group-title" id="search-ranges-title">Ranges</p>{ranges.map(({ family, varieties }, index) => <Link key={family.slug} ref={element => { links.current[index] = element; }} id={`suggestion-${index}`} role="option" aria-selected={active === index} className="search-range-option" href={options[index].href} onClick={() => setOpen(false)}><OptimizedImage src={family.image_url || "/food/placeholder.svg"} alt="" width={52} height={52} sizes="52px" quality={75}/><span><strong>{family.name}</strong><small>{varieties.length ? `${varieties.slice(0, 3).map(variety => variety.name).join(", ")}${varieties.length > 3 ? ` +${varieties.length - 3}` : ""}` : `${family.variety_count} varieties to compare`}</small></span><span className="search-range-dots" aria-hidden="true">{(varieties.length ? varieties : family.varieties || []).slice(0, 5).map(variety => <i key={variety.name} style={{ background:swatchFor({ swatch:variety.swatch, variety_name:variety.name, name:variety.name }) }}/>)}</span><span className="search-range-cta">View range <Icon name="arrow" size={15}/></span></Link>)}</div>}
      {(items.length > 0 || pending || error || queried) && <div role="group" aria-labelledby="search-products-title"><p className="search-group-title" id="search-products-title">Products</p>
        {pending ? <p className="search-progress" role="status">Finding products…</p>
        : error ? <p className="search-progress" role="status">{error} Press Search to view results.</p>
        : items.length > 0 ? items.slice(0, 5).map((product, index) => { const at = ranges.length + index; return <Link key={product.id} ref={element => { links.current[at] = element; }} id={`suggestion-${at}`} role="option" aria-selected={active === at} href={`/products/${product.id}`} onClick={() => setOpen(false)}><OptimizedImage src={product.image_url || "/food/placeholder.svg"} alt="" width={48} height={48} sizes="48px" quality={75}/><span>{product.name}<small>{product.sku}</small></span><span aria-hidden="true"><Icon name="arrow" size={16}/></span></Link>; })
        : <div className="search-no-results"><p>No matching products. Check the product name or SKU.</p><Link href="/products">Browse all products →</Link></div>}
      </div>}
      {term && <button type="button" className="search-see-all" onMouseDown={event => event.preventDefault()} onClick={event => submit(event as unknown as FormEvent)}>See all results for “{term}” <Icon name="arrow" size={15}/></button>}
    </div>}
  </div>;
}
