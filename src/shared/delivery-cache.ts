import type { DeliveryCheck } from "./experience";

type Located = DeliveryCheck & { address?: string };
const freshness = 5 * 60 * 1000;
const checks = new Map<string, { value: Located; at: number }>();
const pending = new Map<string, Promise<Located>>();
let config: Promise<{ google_maps_configured?: boolean }> | undefined;

// The header and homepage picker share requests and recent results for this
// browser visit. Full addresses are never persisted to browser storage.
export function deliveryConfig() {
  return config ||= fetch("/api/shop/delivery/config", { cache: "no-store" }).then(async response => {
    if (!response.ok) throw new Error("Delivery configuration unavailable");
    return response.json();
  }).catch(error => { config = undefined; throw error; });
}

export function rememberDelivery(value: Located) {
  checks.set(value.pincode, { value, at: Date.now() });
}

export function deliveryCheck(pin: string) {
  const cached = checks.get(pin);
  if (cached && Date.now() - cached.at < freshness) return Promise.resolve(cached.value);
  const existing = pending.get(pin);
  if (existing) return existing;
  const request = fetch(`/api/shop/delivery/check?pincode=${encodeURIComponent(pin)}`, { cache: "no-store" }).then(async response => {
    const value = await response.json();
    if (!response.ok) throw new Error(typeof value.detail === "string" ? value.detail : "Delivery could not be checked. Try again.");
    rememberDelivery(value);
    return value as Located;
  }).finally(() => pending.delete(pin));
  pending.set(pin, request);
  return request;
}
