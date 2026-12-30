"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { collections, type Product, type ProductPage } from "../shared/catalog";
import { catalogFilterKeys, catalogPriceError, catalogQuery, defaultCatalogFilters, readCatalogFilters, type CatalogFiltersState } from "../shared/catalog-state";
import { CatalogFilters } from "./catalog-filters";
import { CatalogSelect } from "./catalog-select";
import { ProductCard } from "./product-card";
import { Icon } from "./icons";
import { categoryEntries, departmentFor, shoppingDepartments, shoppingDepartment, shoppingDepartmentFor } from "../shared/taxonomy";
import { catalogSearchEvent, catalogQueryEvent, type CatalogSearchDetail } from "../shared/catalog-search";

import { familyFacetLabels,familyFacetPlaceholders,type ProductFamily } from "../shared/families";
import { FamilyComparison,comparisonKey } from "./family-comparison";
import { SearchRangeBanner, useFamilies } from "./search-range-banner";
import { rangeMatches } from "../shared/family-search";

type HistoryMode = "push" | "replace" | false;
function href(filters: CatalogFiltersState) {
  const params=catalogQuery(filters);
  // A range on its own opens the range page; with search words it narrows the results in place.
  if(filters.family&&!filters.q){params.delete("family");return `/families/${encodeURIComponent(filters.family)}${params.size?`?${params}`:""}`;}
  const query=params.toString();
  return `/products${query ? `?${query}` : ""}`;
}

function ProductShimmer({ count }: { count: number }) {
  return <div className="products catalog-skeleton-grid" aria-hidden="true">{Array.from({ length: count }, (_, index) => <div key={index} className="catalog-skeleton-card">
    <div className="catalog-skeleton-block skeleton-image"/><div className="catalog-skeleton-block skeleton-title"/><div className="catalog-skeleton-block skeleton-pack"/>
    <div className="catalog-skeleton-block skeleton-description"/><div className="catalog-skeleton-block skeleton-description short"/>
    <div className="skeleton-purchase"><div className="catalog-skeleton-block skeleton-price"/><div className="catalog-skeleton-block skeleton-button"/></div>
  </div>)}</div>;
}

export function CatalogWorkspace({ initialFilters, initialData, initialError = "",family }: {family?:ProductFamily; initialFilters: CatalogFiltersState; initialData: ProductPage; initialError?: string }) {
  const [compared,setCompared]=useState<Product[]>([]),[compareNotice,setCompareNotice]=useState("");
  const [filters, setFilters] = useState(initialFilters), [applied, setApplied] = useState(initialFilters);
  const [data, setData] = useState(initialData), [loading, setLoading] = useState(false), [error, setError] = useState(initialError);
  const [priceError, setPriceError] = useState(catalogPriceError(initialFilters));
  const sectionRef = useRef<HTMLElement>(null);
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
      const next = {...readCatalogFilters(new URLSearchParams(window.location.search)),...(family?{family:family.slug}:{})};
      draft.current = next; setFilters(next); request(next, false);
    };
    // Next can restore a cached server tree after visiting a product. Its
    // original props may predate live search updates kept in the URL.
    if (catalogQuery({...readCatalogFilters(new URLSearchParams(window.location.search)),...(family?{family:family.slug}:{})}).toString() !== initialQuery.current) restore();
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
  }, [request,family]);

  useEffect(()=>{const query=matchMedia("(max-width:640px)");const resize=()=>{if(query.matches)setCompared(current=>current.slice(0,2));};query.addEventListener("change",resize);return()=>query.removeEventListener("change",resize);},[]);

  useEffect(() => { window.dispatchEvent(new CustomEvent(catalogQueryEvent, { detail:filters.q })); }, [filters.q]);

  function update(changes: Partial<CatalogFiltersState>, delay = 0) {
    const next = { ...draft.current, page: 1, ...changes };
    draft.current = next; setFilters(next); request(next, delay ? "replace" : "push", delay);
  }
  function clear() { update({ ...defaultCatalogFilters, family:family?.slug||"", sort: draft.current.sort }); }
  function compare(product:Product){const key=comparisonKey(product);setCompareNotice("");if(compared.some(item=>comparisonKey(item)===key)){setCompared(compared.filter(item=>comparisonKey(item)!==key));return;}const max=matchMedia("(max-width:640px)").matches?2:3;if(compared.length>=max){setCompareNotice(`Compare up to ${max} options at a time. Remove one to add another.`);return;}setCompared([...compared,product]);}

  function chipText(key: typeof catalogFilterKeys[number]) {
    return key === "in_stock" ? "In stock" : key === "min_price" ? `From ₹${applied[key]}` : key === "max_price" ? `Up to ₹${applied[key]}` : key === "aisle" ? shoppingDepartment(applied.aisle)?.name || applied.aisle : key === "family" ? families.find(item => item.slug === applied.family)?.name || applied.family : applied[key];
  }
  const active = catalogFilterKeys.filter(key => (key!=="family"||!family)&&applied[key]);
  const count = catalogFilterKeys.filter(key => (key!=="family"||!family)&&filters[key]).length;
  // Range filter while searching: ranges the words name, ranges in these results, and the one chosen.
  const families = useFamilies();
  const rangeOptions = !family && applied.q ? families.filter(item => item.slug === applied.family || data.items.some(product => product.family_slug === item.slug) || rangeMatches(families, applied.q).some(match => match.family.slug === item.slug)) : [];
  const heading = applied.q ? `Results for “${applied.q}”` : applied.category || shoppingDepartment(applied.aisle)?.name || applied.department || applied.collection || "All products";
  const aisleGroup=shoppingDepartment(filters.aisle);
  const currentDepartment=filters.department||departmentFor(filters.category)||(aisleGroup&&aisleGroup.categories.every(category=>departmentFor(category)==="Non-food")?"Non-food":"");
  const currentAisle=filters.aisle || shoppingDepartmentFor(filters.category)?.id || "";
  const categoryOptions=categoryEntries.filter(category=>(!currentAisle||shoppingDepartment(currentAisle)?.categories.includes(category.name))&&(!filters.department||departmentFor(category.name)===filters.department));
  const range = `${data.total ? (data.page - 1) * data.page_size + 1 : 0}–${Math.min(data.page * data.page_size, data.total)} of ${data.total} ${data.total === 1 ? "product" : "products"}`;

  // Measure the pinned title bar so the filter chips and sidebar always sit exactly beneath it, even when it wraps.
  useEffect(() => {
    const section = sectionRef.current, bar = section?.querySelector<HTMLElement>(".catalog-topline");
    if (!section || !bar) return;
    const measure = () => section.style.setProperty("--catalog-bar", `${bar.offsetHeight}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);
  return <section id="catalog" className="catalog-section" ref={sectionRef}>
    <div className="catalog-topline"><div className="catalog-title">{family?<h2>Explore the varieties</h2>:<h1>{heading}</h1>}<span>{loading ? "Updating products…" : error ? "Temporarily unavailable" : range}</span></div>
      <div className="catalog-sort"><div className="catalog-sort-controls"><span className="catalog-sort-label">Sort</span><CatalogSelect name="sort" label="Sort products" value={filters.sort} onChange={sort => update({ sort })} options={[{value:"featured",label:"Featured"},{value:"price-asc",label:"Price: low to high"},{value:"price-desc",label:"Price: high to low"},{value:"name",label:"Name: A–Z"}]}/></div></div>
    </div>
    {!family&&<div className="catalog-quick-aisles" role="group" aria-label="Departments">{[{id:"",short_name:"All"},...shoppingDepartments].map(group=><button key={group.id||"all"} type="button" aria-pressed={currentAisle===group.id} onClick={()=>update({aisle:group.id,department:"",category:"",collection:""})}>{group.short_name}</button>)}</div>}
    <div className="catalog-layout">
      <CatalogFilters count={count}><form onSubmit={event => { event.preventDefault(); request(draft.current, "replace"); }} aria-label="Product filters">
        <div className="filter-title"><Icon name="filter" size={20}/><h3>Filter products</h3>{count > 0 && <button type="button" className="catalog-reset" onClick={clear}>Reset</button>}</div>
        <fieldset><legend>Find a product</legend><div className="catalog-filter-search"><Icon name="search" size={16}/><input className="filter-search" aria-label="Filter by name, ingredient or SKU" name="q" type="search" value={filters.q} onChange={event => update({ q: event.target.value }, 300)} placeholder="Name, ingredient or SKU" maxLength={120}/></div></fieldset>
        {!family&&(rangeOptions.length>0?<fieldset><legend>Range</legend><CatalogSelect name="family" label="Range" value={filters.family} onChange={value=>update({family:value})} options={[{value:"",label:"All ranges"},...rangeOptions.map(item=>({value:item.slug,label:`${item.name} (${item.variety_count})`}))]}/><Link className="catalog-family-link" href="/families">Browse all ranges <Icon name="arrow" size={14}/></Link></fieldset>:<fieldset><legend>Explore the range</legend><Link className="catalog-family-link" href="/families">Browse product families <Icon name="arrow" size={14}/></Link></fieldset>)}
        {!family&&<fieldset className="catalog-category-field"><legend>Shop department</legend><CatalogSelect name="aisle" label="Shop department" value={currentAisle} onChange={aisle=>update({aisle,department:"",category:"",collection:""})} options={[{value:"",label:"All departments"},...shoppingDepartments.map(group=>({value:group.id,label:group.name}))]}/></fieldset>}
        {!family&&<fieldset><legend>Category</legend><CatalogSelect name="category" label="Category" value={filters.category} onChange={category=>update({category,collection:departmentFor(category)==="Non-food"?"":filters.collection})} options={[{value:"",label:"All categories"},...categoryOptions.map(category=>({value:category.name,label:category.name}))]}/></fieldset>}
        {family&&family.facets.filter(facet=>(family.facet_options[facet]||[]).length>1).map(facet=><fieldset key={facet}><legend>{familyFacetLabels[facet]}</legend><CatalogSelect name={facet} label={familyFacetLabels[facet]} value={filters[facet]} onChange={value=>update({[facet]:value})} options={[{value:"",label:familyFacetPlaceholders[facet]},...(family.facet_options[facet]||[]).map(value=>({value,label:value}))]}/></fieldset>)}
        {currentDepartment!=="Non-food"&&<fieldset><legend>Shop by lifestyle</legend><CatalogSelect name="collection" label="Shop by lifestyle" value={filters.collection} onChange={collection => update({ collection })} options={[{value:"",label:"All lifestyles"}, ...collections.filter(collection=>collection!=="General essentials").map(collection => ({value:collection,label:collection}))]}/></fieldset>}
        <fieldset className="catalog-price-field"><legend>Price range (₹)</legend><div className="catalog-price-range"><label><span>Min</span><input type="number" name="min_price" aria-label="Minimum price in rupees" min="0" max="10000000" step="0.01" value={filters.min_price} onChange={event => update({ min_price: event.target.value }, 350)} placeholder="0" aria-invalid={!!priceError} aria-describedby={priceError ? "catalog-price-error" : undefined}/></label><span aria-hidden="true">–</span><label><span>Max</span><input type="number" name="max_price" aria-label="Maximum price in rupees" min="0" max="10000000" step="0.01" value={filters.max_price} onChange={event => update({ max_price: event.target.value }, 350)} placeholder="Any" aria-invalid={!!priceError} aria-describedby={priceError ? "catalog-price-error" : undefined}/></label></div>{priceError && <p id="catalog-price-error" className="catalog-price-error" role="alert">{priceError}</p>}</fieldset>
        <fieldset><legend>Availability</legend><label className="filter-option"><input type="checkbox" name="in_stock" checked={filters.in_stock === "true"} onChange={event => update({ in_stock: event.target.checked ? "true" : "" })}/> In stock only</label></fieldset>
      </form></CatalogFilters>
      <div className="catalog-results" role="region" aria-label="Product results" aria-busy={loading}>
        <p role="status" aria-live="polite" className="sr-only">{loading ? "Loading products" : error || `${data.total} products found`}</p>
        {active.length > 0 && <div className="active-filters">{active.map(key => <a key={key} href={href({ ...filters, [key]: "", page: 1 })} onClick={event => { event.preventDefault(); update(key === "aisle" ? {aisle:"",category:""} : { [key]: "" }); }}>{chipText(key)}<Icon name="close" size={13}/><span className="sr-only">Remove filter</span></a>)}<a className="clear-catalog-filters" href={href({ ...defaultCatalogFilters,family:family?.slug||"", sort: filters.sort })} onClick={event => { event.preventDefault(); clear(); }}>Clear all</a></div>}
        {!family && applied.q && !applied.family && <SearchRangeBanner query={applied.q}/>}
        {loading ? <ProductShimmer count={Math.max(4, Math.min(8, data.items.length || 8))}/> : error ? <div className="empty" role="alert"><Icon name="jar" size={36}/><h3>We couldn’t load the products</h3><p>{error}</p><button type="button" className="button" onClick={() => request(draft.current, false)}>Try again</button></div> : data.items.length === 0 ? <div className="empty"><Icon name="search" size={36}/><h3>No products found</h3><p>Try another search or clear your filters.</p><button type="button" className="button" onClick={clear}>Clear filters</button></div> : <div className="products">{data.items.map(product => <ProductCard key={product.id} product={product} onCompare={family?compare:undefined} onCompareUpdate={product=>setCompared(current=>current.map(item=>comparisonKey(item)===comparisonKey(product)?product:item))} comparing={compared.some(item=>comparisonKey(item)===comparisonKey(product))}/>)}</div>}
        {!loading && !error && data.total > data.page_size && <nav className="pagination" aria-label="Catalog pages">{data.page > 1 && <a href={href({ ...filters, page: data.page - 1 })} onClick={event => { event.preventDefault(); update({ page: data.page - 1 }); document.getElementById("catalog")?.scrollIntoView({ block: "start" }); }}>← Previous</a>}<span>Page {data.page} of {Math.ceil(data.total / data.page_size)}</span>{data.page * data.page_size < data.total && <a href={href({ ...filters, page: data.page + 1 })} onClick={event => { event.preventDefault(); update({ page: data.page + 1 }); document.getElementById("catalog")?.scrollIntoView({ block: "start" }); }}>Next →</a>}</nav>}
        {compareNotice&&<p role="status" className="family-compare-notice">{compareNotice}</p>}
        {family&&<FamilyComparison range={family.name} products={compared} onRemove={product=>setCompared(current=>current.filter(item=>comparisonKey(item)!==comparisonKey(product)))} onClear={()=>setCompared([])}/>}
        {!loading && !error && <p className="catalog-note">Save your favourites using the heart on each card.</p>}
      </div>
    </div>
  </section>;
}
