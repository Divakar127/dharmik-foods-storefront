import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { apiBase, cartCookie, cookieOptions, sessionCookie, shopHeaders, sameShopOrigin } from "../../../../lib/shop-server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function proxy(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  if (request.method !== "GET" && !sameShopOrigin(request)) {
    return NextResponse.json({ detail: "Invalid request origin" }, { status: 403 });
  }
  const route = (await params).path.join("/");
  const allowed: Record<string, string[]> = { "vendors/applications": ["POST"], "vendors/status": ["POST"], "contact/enquiries": ["POST"], "payments/config": ["GET"], "delivery/check": ["GET"], "delivery/config": ["GET"], "delivery/places": ["GET"], "delivery/place": ["POST"], "delivery/location": ["POST"], "auth/whatsapp/start": ["POST"], "auth/whatsapp/verify": ["POST"], "search/suggestions": ["GET"], "newsletter/subscribe": ["POST"], "newsletter/unsubscribe": ["POST"], "auth/config": ["GET"], "auth/name": ["PATCH"], "auth/me": ["GET", "PATCH"], "auth/logout": ["POST"], cart: ["GET"], "cart/items": ["PUT"], "cart/coupon": ["PUT"], orders: ["GET", "POST"], "delivery/slots": ["GET"], "cart/points": ["PUT"], "cart/recommendations": ["GET"], "account/rewards": ["GET"], "account/referral": ["POST"], "account/preferences": ["GET", "PUT"], "account/buy-again": ["GET"], "account/repeat-plans": ["GET"] };
  const dynamicRoute = /^orders\/[a-f0-9]{32}$/.test(route) ? ["GET"]
    : /^orders\/[a-f0-9]{32}\/(?:payment(?:\/(?:verify|status))?|cancel)$/.test(route) ? ["POST"]
    : /^orders\/[a-f0-9]{32}\/returns$/.test(route) ? ["GET", "POST"]
    : /^orders\/[a-f0-9]{32}\/(?:reorder|repeat)$/.test(route) ? ["POST"]
    : /^cart\/combos\/[a-f0-9]{32}$/.test(route) ? ["POST"]
    : /^products\/\d{1,9}\/restock-alerts$/.test(route) ? ["POST"]
    : /^products\/\d{1,9}\/recommendations$/.test(route) ? ["GET"]
    : /^account\/repeat-plans\/[a-f0-9]{32}$/.test(route) ? ["DELETE"]
    : /^products\/\d{1,9}\/reviews$/.test(route) ? ["GET"]
    : /^products\/\d{1,9}\/reviews\/me$/.test(route) ? ["GET", "PUT"] : [];
  if (!(allowed[route] || dynamicRoute).includes(request.method)) {
    return NextResponse.json({ detail: "Not found" }, { status: 404 });
  }
  const headers = await shopHeaders();
  let newCart = "";
  if (!headers["X-Cart-Token"] && route.startsWith("cart")) {
    newCart = randomBytes(32).toString("base64url"); headers["X-Cart-Token"] = newCart;
  }
  try {
    let text = request.method === "GET" ? undefined : await request.text();
    if (text && text.length > 16384) return NextResponse.json({ detail: "Request too large" }, { status: 413 });
    if (route === "auth/whatsapp/verify" && text) {
      let body;
      try { body = JSON.parse(text); } catch { return NextResponse.json({ detail: "Invalid request" }, { status: 400 }); }
      text = JSON.stringify({ ...body, guest_token: headers["X-Cart-Token"] || "" });
    }
    const upstream = await fetch(`${apiBase}/api/v1/${route}${new URL(request.url).search}`, { method: request.method, headers, body: text || undefined, cache: "no-store", signal: AbortSignal.timeout(20000) });
    if (route === "auth/whatsapp/verify" && upstream.ok) {
      const { token, user } = await upstream.json();
      const response = NextResponse.json({ user }, { headers: { "Cache-Control": "private, no-store" } });
      response.cookies.set(sessionCookie, token, { ...cookieOptions, maxAge: 7 * 86400 });
      response.cookies.set(cartCookie, "", { ...cookieOptions, maxAge: 0 });
      return response;
    }
    const response = new NextResponse(upstream.status === 204 ? null : await upstream.text(), { status: upstream.status,
      headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } });
    if (newCart) response.cookies.set(cartCookie, newCart, { ...cookieOptions, maxAge: 30 * 86400 });
    if (upstream.status === 401 || (route === "auth/logout" && upstream.ok)) response.cookies.set(sessionCookie, "", { ...cookieOptions, maxAge: 0 });
    if (route === "auth/logout" && upstream.ok) response.cookies.set(cartCookie, "", { ...cookieOptions, maxAge: 0 });
    return response;
  } catch { return NextResponse.json({ detail: "The shop service is unavailable. Please try again shortly." }, { status: 502 }); }
}
export { proxy as GET, proxy as PUT, proxy as POST, proxy as PATCH, proxy as DELETE };
