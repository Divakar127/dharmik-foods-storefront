import { apiBase } from "../../../../../lib/shop-server";
export const runtime = "nodejs";
export async function POST(request: Request) {
  // Webhooks use a raw-body HMAC checked by the backend, not browser cookies or CSRF.
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = []; let size = 0;
  if (!reader) return new Response(null, { status: 400 });
  while (true) {
    const { value, done } = await reader.read(); if (done) break;
    size += value.length;
    if (size > 262144) { await reader.cancel(); return new Response(null, { status: 413 }); }
    chunks.push(value);
  }
  try {
    const upstream = await fetch(`${apiBase}/api/v1/payments/razorpay/webhook`, {
      method: "POST", headers: { "Content-Type": "application/json", "X-Razorpay-Signature": request.headers.get("x-razorpay-signature") || "" },
      body: Buffer.concat(chunks), cache: "no-store", signal: AbortSignal.timeout(20000)
    });
    return new Response(await upstream.text(), { status: upstream.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch { return new Response(null, { status: 503 }); }
}
