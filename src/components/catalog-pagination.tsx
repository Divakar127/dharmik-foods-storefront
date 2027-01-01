import { Icon } from "./icons";

/** Up to ten numbered pages around the current one, with the first and last page always in reach. */
export function pageWindow(page: number, pages: number, size = 10): (number | "gap-start" | "gap-end")[] {
  if (pages <= size) return Array.from({ length: pages }, (_, index) => index + 1);
  const inner = size - 2;
  const start = Math.max(2, Math.min(page - Math.floor(inner / 2), pages - inner));
  const numbers = Array.from({ length: inner }, (_, index) => start + index);
  return [1, ...(start > 2 ? ["gap-start" as const] : []), ...numbers, ...(start + inner < pages ? ["gap-end" as const] : []), pages];
}

/** Phones show only the pages beside the current one, so they need their own "…" where the wide row has numbers. */
function narrowGaps(items: ReturnType<typeof pageWindow>, page: number, pages: number) {
  const result: (number | string)[] = [...items];
  if (page > 3 && !items.includes("gap-start")) result.splice(1, 0, "narrow-start");
  if (page < pages - 2 && !items.includes("gap-end")) result.splice(result.length - 1, 0, "narrow-end");
  return result;
}

export function CatalogPagination({ page, pages, hrefFor, onPage }: { page: number; pages: number; hrefFor: (page: number) => string; onPage: (page: number) => void }) {
  const link = (target: number) => ({
    href: hrefFor(target),
    onClick: (event: React.MouseEvent) => {
      // Leave "open in new tab" clicks to the browser.
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      onPage(target);
    },
  });
  return <nav className="pagination catalog-pagination" aria-label="Catalog pages">
    {page > 1 ? <a className="page-step" rel="prev" aria-label="Previous page" {...link(page - 1)}><Icon name="arrow" size={15}/><span>Previous</span></a> : <span className="page-step" aria-hidden="true"><Icon name="arrow" size={15}/><span>Previous</span></span>}
    <ol>{narrowGaps(pageWindow(page, pages), page, pages).map(item => typeof item === "string"
      ? <li key={item} className={`page-gap${item.startsWith("narrow") ? " page-gap-narrow" : ""}`} aria-hidden="true">…</li>
      : <li key={item} data-far={item !== 1 && item !== pages && Math.abs(item - page) > 1 ? "" : undefined}>{item === page ? <span className="page-current" aria-current="page"><span className="sr-only">Page </span>{item}</span> : <a aria-label={`Page ${item}`} {...link(item)}>{item}</a>}</li>)}</ol>
    {page < pages ? <a className="page-step page-next" rel="next" aria-label="Next page" {...link(page + 1)}><span>Next</span><Icon name="arrow" size={15}/></a> : <span className="page-step page-next" aria-hidden="true"><span>Next</span><Icon name="arrow" size={15}/></span>}
  </nav>;
}
