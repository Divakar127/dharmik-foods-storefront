"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { categories, collections, type ProductPage } from "../shared/catalog";
import { catalogFilterKeys, catalogPriceError, catalogQuery, defaultCatalogFilters, readCatalogFilters, type CatalogFiltersState } from "../shared/catalog-state";
import { CatalogFilters } from "./catalog-filters";
import { CatalogSelect } from "./catalog-select";
import { ProductCard } from "./product-card";
import { Icon } from "./icons";
import { catalogSearchEvent, catalogQueryEvent, type CatalogSearchDetail } from "../shared/catalog-search";

type HistoryMode = "push" | "replace" | false;
function href(filters: CatalogFiltersState) {
  const query = catalogQuery(filters).toString();
  return `/products${query ? `?${query}` : ""}`;
}

function ProductShimmer({ count }: { count: number }) {
  return <div className="products catalog-skeleton-grid" aria-hidden="true">{Array.from({ length: count }, (_, index) => <div key={index} className="catalog-skeleton-card">
    <div className="catalog-skeleton-block skeleton-image"/><div className="catalog-skeleton-block skeleton-title"/><div className="catalog-skeleton-block skeleton-pack"/>
    <div className="catalog-skeleton-block skeleton-description"/><div className="catalog-skeleton-block skeleton-description short"/>
    <div className="skeleton-purchase"><div className="catalog-skeleton-block skeleton-price"/><div className="catalog-skeleton-block skeleton-button"/></div>
  </div>)}</div>;
}

export function CatalogWorkspace({ initialFilters, initialData, initialError = "" }: { initialFilters: CatalogFiltersState; initialData: ProductPage; initialError?: string }) {
  const [filters, setFilters] = useState(initialFilters), [applied, setApplied] = useState(initialFilters);
  const [data, setData] = useState(initialData), [loading, setLoading] = useState(false), [error, setError] = useState(initialError);
  const [priceError, setPriceError] = useState(catalogPriceError(initialFilters));
  const draft = useRef(initialFilters), controller = useRef<AbortController | null>(null);
  const lastResolved = useRef(initialFilters);
  const initialQuery = useRef(catalogQuery(initialFilters).toString());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null), sequence = useRef(0);

  const request = useCallback((next: CatalogFiltersState, history: HistoryMode, delay = 0) => {
    if (timer.current) clearTimeout(timer.current);
    controller.current?.abort();
    const serial = ++sequence.current;
    const invalid = catalogPriceError(next);
    setPriceError(invalid);
    if (invalid) { setLoading(false); setApplied(lastResolved.current); return; }
    setLoading(true); setError(""); setApplied(next);
    const load = async () => {
      if (history) {
        const url = href(next) + window.location.hash;
        if (window.location.pathname + window.location.search + window.location.hash !== url) {
          if (history === "push") window.history.pushState(null, "", url);
          else window.history.replaceState(null, "", url);
        }
      }
      const current = new AbortController(); controller.current = current;
      try {
        const response = await fetch(`/api/catalog/products?${catalogQuery(next, true)}`, { signal: current.signal, cache: "no-store" });
        if (!response.ok) throw new Error("We couldn’t load the products. Please try again.");
        const result: ProductPage = await response.json();
        if (serial === sequence.current) { lastResolved.current = next; setData(result); }
      } catch (reason) {
        if (serial === sequence.current && !current.signal.aborted) setError((reason as Error).message);
      } finally { if (serial === sequence.current) setLoading(false); }
    };
    if (delay) timer.current = setTimeout(() => void load(), delay);
    else void load();
  }, []);

  useEffect(() => {
    const restore = () => {
      const next = readCatalogFilters(new URLSearchParams(window.location.search));
      draft.current = next; setFilters(next); request(next, false);
    };
    // Next can restore a cached server tree after visiting a product. Its
    // original props may predate live search updates kept in the URL.
    if (catalogQuery(readCatalogFilters(new URLSearchParams(window.location.search))).toString() !== initialQuery.current) restore();
    window.addEventListener("popstate", restore);
    const search = (event: Event) => {
      const detail = (event as CustomEvent<CatalogSearchDetail>).detail;
      if (typeof detail?.query !== "string") return;
      // The header searches the whole store; sidebar filters remain refinements.
      const next = { ...defaultCatalogFilters, sort:draft.current.sort, q:detail.query.slice(0,120) };
      draft.current = next; setFilters(next); request(next, "replace", detail.immediate ? 0 : 300);
    };
    window.addEventListener(catalogSearchEvent, search);
    return () => { window.removeEventListener("popstate", restore); window.removeEventListener(catalogSearchEvent, search); controller.current?.abort(); if (timer.current) clearTimeout(timer.current); sequence.current++; };
  }, [request]);

  useEffect(() => { window.dispatchEvent(new CustomEvent(catalogQueryEvent, { detail:filters.q })); }, [filters.q]);

  function update(changes: Partial<CatalogFiltersState>, delay = 0) {
    const next = { ...draft.current, page: 1, ...changes };
    draft.current = next; setFilters(next); request(next, delay ? "replace" : "push", delay);
  }
  function clear() { update({ ...defaultCatalogFilters, sort: draft.current.sort }); }
  function chipText(key: typeof catalogFilterKeys[number]) {
    return key === "in_stock" ? "In stock" : key === "min_price" ? `From ₹${applied[key]}` : key === "max_price" ? `Up to ₹${applied[key]}` : applied[key];
  }
  const active = catalogFilterKeys.filter(key => applied[key]);
  const count = catalogFilterKeys.filter(key => filters[key]).length;
  const heading = applied.q ? `Results for “${applied.q}”` : applied.category || applied.collection || "All products";
  const range = `${data.total ? (data.page - 1) * data.page_size + 1 : 0}–${Math.min(data.page * data.page_size, data.total)} of ${data.total} ${data.total === 1 ? "product" : "products"}`;

  return <section id="catalog" className="catalog-section">
    <div className="catalog-topline"><div className="catalog-title"><h1>{heading}</h1><span>{loading ? "Updating products…" : error ? "Temporarily unavailable" : range}</span></div>
      <div className="catalog-sort"><div className="catalog-sort-controls"><span className="catalog-sort-label">Sort</span><CatalogSelect name="sort" label="Sort products" value={filters.sort} onChange={sort => update({ sort })} options={[{value:"featured",label:"Featured"},{value:"price-asc",label:"Price: low to high"},{value:"price-desc",label:"Price: high to low"},{value:"name",label:"Name: A–Z"}]}/></div></div>
    </div>
    <div className="catalog-layout">
      <CatalogFilters count={count}><form onSubmit={event => { event.preventDefault(); request(draft.current, "replace"); }} aria-label="Product filters">
        <div className="filter-title"><Icon name="filter" size={20}/><h3>Filter products</h3>{count > 0 && <button type="button" className="catalog-reset" onClick={clear}>Reset</button>}</div>
        <fieldset><legend>Find a product</legend><div className="catalog-filter-search"><Icon name="search" size={16}/><input className="filter-search" aria-label="Filter by name, ingredient or SKU" name="q" type="search" value={filters.q} onChange={event => update({ q: event.target.value }, 300)} placeholder="Name, ingredient or SKU" maxLength={120}/></div></fieldset>
        <fieldset className="catalog-category-field"><legend>Categories</legend><div className="catalog-category-options">{["", ...categories].map((category, index) => <label key={category} className="catalog-category-choice"><input type="radio" name="category" value={category} checked={filters.category === category} onChange={() => update({ category })}/><Icon name={(["grid","grain","seed","jar","bottle","pot"] as const)[index]} size={16}/><span>{category || "All products"}</span></label>)}</div></fieldset>
        <fieldset><legend>Shop by lifestyle</legend><CatalogSelect name="collection" label="Shop by lifestyle" value={filters.collection} onChange={collection => update({ collection })} options={[{value:"",label:"All lifestyles"}, ...collections.map(collection => ({value:collection,label:collection}))]}/></fieldset>
        <fieldset className="catalog-price-field"><legend>Price range (₹)</legend><div className="catalog-price-range"><label><span>Min</span><input type="number" name="min_price" aria-label="Minimum price in rupees" min="0" max="10000000" step="0.01" value={filters.min_price} onChange={event => update({ min_price: event.target.value }, 350)} placeholder="0" aria-invalid={!!priceError} aria-describedby={priceError ? "catalog-price-error" : undefined}/></label><span aria-hidden="true">–</span><label><span>Max</span><input type="number" name="max_price" aria-label="Maximum price in rupees" min="0" max="10000000" step="0.01" value={filters.max_price} onChange={event => update({ max_price: event.target.value }, 350)} placeholder="Any" aria-invalid={!!priceError} aria-describedby={priceError ? "catalog-price-error" : undefined}/></label></div>{priceError && <p id="catalog-price-error" className="catalog-price-error" role="alert">{priceError}</p>}</fieldset>
        <fieldset><legend>Availability</legend><label className="filter-option"><input type="checkbox" name="in_stock" checked={filters.in_stock === "true"} onChange={event => update({ in_stock: event.target.checked ? "true" : "" })}/> In stock only</label></fieldset>
      </form></CatalogFilters>
      <div className="catalog-results" role="region" aria-label="Product results" aria-busy={loading}>
        <p role="status" aria-live="polite" className="sr-only">{loading ? "Loading products" : error || `${data.total} products found`}</p>
        {active.length > 0 && <div className="active-filters">{active.map(key => <a key={key} href={href({ ...filters, [key]: "", page: 1 })} onClick={event => { event.preventDefault(); update({ [key]: "" }); }}>{chipText(key)}<Icon name="close" size={13}/><span className="sr-only">Remove filter</span></a>)}<a className="clear-catalog-filters" href={href({ ...defaultCatalogFilters, sort: filters.sort })} onClick={event => { event.preventDefault(); clear(); }}>Clear all</a></div>}
        {loading ? <ProductShimmer count={Math.max(4, Math.min(8, data.items.length || 8))}/> : error ? <div className="empty" role="alert"><Icon name="jar" size={36}/><h3>We couldn’t load the products</h3><p>{error}</p><button type="button" className="button" onClick={() => request(draft.current, false)}>Try again</button></div> : data.items.length === 0 ? <div className="empty"><Icon name="search" size={36}/><h3>No products found</h3><p>Try another search or clear your filters.</p><button type="button" className="button" onClick={clear}>Clear filters</button></div> : <div className="products">{data.items.map(product => <ProductCard key={product.id} product={product}/>)}</div>}
        {!loading && !error && data.total > data.page_size && <nav className="pagination" aria-label="Catalog pages">{data.page > 1 && <a href={href({ ...filters, page: data.page - 1 })} onClick={event => { event.preventDefault(); update({ page: data.page - 1 }); document.getElementById("catalog")?.scrollIntoView({ block: "start" }); }}>← Previous</a>}<span>Page {data.page} of {Math.ceil(data.total / data.page_size)}</span>{data.page * data.page_size < data.total && <a href={href({ ...filters, page: data.page + 1 })} onClick={event => { event.preventDefault(); update({ page: data.page + 1 }); document.getElementById("catalog")?.scrollIntoView({ block: "start" }); }}>Next →</a>}</nav>}
        {!loading && !error && <p className="catalog-note">Save your favourites using the heart on each card.</p>}
      </div>
    </div>
  </section>;
}
