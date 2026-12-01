"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { catalogSearchEvent, catalogQueryEvent } from "../shared/catalog-search";
import { Icon } from "./icons";
import { MobileSearch } from "./mobile-search";

type Suggestion = { id: number; name: string; image_url: string; sku: string };
export function SearchBox({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => { setOpen(false); setActive(-1); }, [pathname]);
  const [pending, setPending] = useState(false), [query, setQuery] = useState(initial), [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false), [active, setActive] = useState(-1), [queried, setQueried] = useState(false), [error, setError] = useState("");
  const links = useRef<(HTMLAnchorElement | null)[]>([]), sequence = useRef(0);
  useEffect(() => { setQuery(initial); }, [initial]);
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
      <input id="site-search" name="q" type="search" placeholder="Search products, ingredients or SKU" value={query} autoComplete="off" maxLength={120} role="combobox" aria-autocomplete="list" aria-expanded={open && items.length > 0} aria-controls={open && items.length > 0 ? "search-suggestions" : undefined} aria-activedescendant={open && active >= 0 && items[active] ? `suggestion-${active}` : undefined} onFocus={() => setOpen(true)} onChange={event => change(event.target.value)} onKeyDown={event => {
        if (event.key === "Escape") { setOpen(false); setActive(-1); }
        if (event.key === "ArrowDown" && items.length) { event.preventDefault(); setOpen(true); setActive(index => (index + 1) % items.length); }
        if (event.key === "ArrowUp" && items.length) { event.preventDefault(); setOpen(true); setActive(index => (index - 1 + items.length) % items.length); }
        if (event.key === "Enter" && open && active >= 0 && items[active]) { event.preventDefault(); links.current[active]?.click(); setOpen(false); }
      }}/>
      {query && <button type="button" className="search-clear" aria-label="Clear search" onClick={() => { change(""); document.getElementById("site-search")?.focus(); }}><Icon name="close" size={17}/></button>}
      <button type="submit" className="search-submit" aria-label="Search catalog"><span>Search</span><Icon name="arrow" size={18}/></button>
    </form>
    {open && pending && <div className="search-suggestions search-progress" role="status">Finding products…</div>}
    {open && !pending && error && <div className="search-suggestions search-progress" role="status">{error} Press Search to view results.</div>}
    {open && !pending && items.length > 0 && <ul className="search-suggestions" id="search-suggestions" role="listbox" aria-label="Suggested products">{items.map((product,index) => <li key={product.id} role="presentation"><Link ref={element => { links.current[index] = element; }} id={`suggestion-${index}`} role="option" aria-selected={active === index} href={`/products/${product.id}`} onClick={() => setOpen(false)}><img src={product.image_url || "/food/placeholder.svg"} alt=""/><span>{product.name}<small>{product.sku}</small></span><span aria-hidden="true"><Icon name="arrow" size={16}/></span></Link></li>)}</ul>}
    {open && !pending && !error && queried && items.length === 0 && <div className="search-suggestions search-no-results"><p>No matching products. Check the product name or SKU.</p><Link href="/products">Browse all products →</Link></div>}
  </div>;
}
