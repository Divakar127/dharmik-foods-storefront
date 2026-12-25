// The store's own tracking IDs, read when the server runs because most pages are built ahead of time.
// Both are public identifiers. Anything that isn't a well-formed ID is ignored.
export const dynamic = "force-dynamic";
export function GET() {
  const ga = (process.env.GA_MEASUREMENT_ID || "").trim(), pixel = (process.env.META_PIXEL_ID || "").trim();
  return Response.json({ ga: /^G-[A-Z0-9]{4,20}$/.test(ga) ? ga : "", pixel: /^\d{8,20}$/.test(pixel) ? pixel : "" }, { headers: { "Cache-Control": "public, max-age=300" } });
}
