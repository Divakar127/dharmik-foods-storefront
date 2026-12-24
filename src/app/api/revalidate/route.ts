import { createHash, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { catalogTag, forgetSavedCatalog } from "../../../lib/api";

export const dynamic = "force-dynamic";

// Optional: lets the warehouse (or an operator) publish catalog changes to the
// storefront immediately instead of waiting for the 60-second public cache.
// Disabled unless STOREFRONT_REVALIDATE_SECRET (24+ characters) is configured.
function authorized(request: Request) {
  const secret = process.env.STOREFRONT_REVALIDATE_SECRET || "";
  const given = request.headers.get("x-revalidate-secret") || "";
  if (secret.length < 24 || !given) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(secret), digest(given));
}

export async function POST(request: Request) {
  if (!authorized(request)) return Response.json({ detail: "Not authorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  // Expire immediately so the next visitor sees the change, not a stale copy.
  revalidateTag(catalogTag, { expire: 0 });
  forgetSavedCatalog();
  return Response.json({ revalidated: true }, { headers: { "Cache-Control": "no-store" } });
}
