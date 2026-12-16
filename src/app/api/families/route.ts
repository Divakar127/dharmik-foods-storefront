import { NextResponse } from "next/server";
import { getFamilies } from "../../../lib/api";
// Rendered per request; public catalog reads are cached in lib/api (force-dynamic would bypass that cache).
export const revalidate = 0;

/** Published product families for client-side search (the phone search screen). Briefly cacheable. */
export async function GET() {
  try {
    const { items } = await getFamilies();
    return NextResponse.json({ items }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } });
  } catch {
    return NextResponse.json({ items: [] }, { status: 503 });
  }
}
