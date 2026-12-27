import { readTheme } from "../../../lib/api";

// Pages that are already open ask here which look is live, so a change in the warehouse
// reaches them without a reload. The answer comes from the same cache as the pages
// (force-dynamic would bypass that cache and send every check to the backend).
export const revalidate = 0;
const headers = { "Cache-Control": "no-store" };
export async function GET() {
  try { return Response.json({ theme: await readTheme() }, { headers }); }
  catch { return Response.json({ detail: "Theme unavailable" }, { status: 503, headers }); }
}
