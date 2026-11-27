import { cookies } from "next/headers";
export const apiBase = process.env.API_URL || "http://localhost:8000";
export const sessionCookie = "df_customer_session";
export const cartCookie = "df_guest_cart";
export const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };
export function sameShopOrigin(request: Request) {
  const url = new URL(request.url);
  // Next may normalize request.url to localhost even when the browser uses 127.0.0.1.
  const host = request.headers.get("host") || url.host;
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim() || url.protocol.slice(0, -1);
  return ["http", "https"].includes(protocol) && request.headers.get("origin") === `${protocol}://${host}`;
}
export async function shopHeaders() {
  const jar = await cookies();
  const token = jar.get(sessionCookie)?.value;
  return { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), "X-Cart-Token": jar.get(cartCookie)?.value || "" };
}
