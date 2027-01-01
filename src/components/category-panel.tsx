import type { CategoryCount } from "../shared/catalog";
import { categories as allCategories } from "../shared/taxonomy";

type Props = { counts?: CategoryCount[] | null; category: string; everything: boolean; hrefFor: (category: string) => string; onCategory: (category: string) => void; inStock: boolean; onInStock: (checked: boolean) => void };

/** Shop by category: every category with products, largest first, each with its number of products. */
export function CategoryPanel({ counts, category, everything, hrefFor, onCategory, inStock, onInStock }: Props) {
  // Without counts (the service is briefly unavailable) the names alone still work as links.
  const rows: { name: string; count?: number }[] = counts ? [...counts] : allCategories.map(name => ({ name }));
  // Keep the chosen category visible even when nothing in it matches.
  if (category && !rows.some(row => row.name === category)) rows.push({ name: category, count: counts ? 0 : undefined });
  const total = counts?.reduce((sum, row) => sum + row.count, 0);
  const row = (value: string, label: string, count: number | undefined, current: boolean) => <li key={value || "all"}><a href={hrefFor(value)} aria-current={current ? "true" : undefined} onClick={event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); onCategory(value);
  }}><span>{label}</span>{count !== undefined && <span className="category-count">{count}<span className="sr-only"> {count === 1 ? "product" : "products"}</span></span>}</a></li>;
  return <nav className="category-panel" aria-labelledby="category-panel-title">
    <h2 id="category-panel-title">Shop by category</h2>
    <ul>{row("", "All products", total, everything)}{rows.map(item => row(item.name, item.name, item.count, item.name === category))}</ul>
    <label className="category-stock"><input type="checkbox" name="in_stock" checked={inStock} onChange={event => onInStock(event.target.checked)}/>In stock only</label>
  </nav>;
}
