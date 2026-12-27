import { getFamily, getProduct } from "../../../lib/api";
import { scanCode, scanMark, shelves } from "../../../shared/scan";
export const dynamic = "force-dynamic";

/** Where a printed code leads. A code whose page has gone opens the shop, never an error page. */
async function destination(code: string) {
  if (code.length > 80 || !scanCode.test(code)) return "/shop";
  const shelf = shelves[code];
  if (shelf) return `${shelf.path}?${scanMark}=1`;
  const product = /^p([1-9]\d{0,8})$/.exec(code)?.[1];
  const path = product ? `/products/${product}` : `/families/${code}`;
  // If the catalog can't be checked right now, still send the visitor on: the page has its own retry.
  const found = await (product ? getProduct(product) : getFamily(code)).catch(() => true);
  return found ? `${path}?${scanMark}=1` : "/shop";
}
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  // A relative address, because behind Azure the server does not see its public name.
  return new Response(null, { status: 307, headers: { Location: await destination((await params).code.toLowerCase()), "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
