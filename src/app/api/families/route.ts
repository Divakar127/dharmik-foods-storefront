import { NextResponse } from "next/server";
import { getFamilies } from "../../../lib/api";
export const dynamic = "force-dynamic";

/** Published product families for client-side search (the phone search screen). Briefly cacheable. */
export async function GET() {
  try {
    const { items } = await getFamilies();
    return NextResponse.json({ items }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } });
  } catch {
    return NextResponse.json({ items: [] }, { status: 503 });
  }
}
