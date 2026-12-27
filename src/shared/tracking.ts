/**
 * Visitor tracking (Google Analytics and Meta Pixel). Nothing here runs unless the
 * store has set its IDs and the visitor has agreed; see components/visitor-tracking.tsx.
 */
export type TrackingConfig = { ga: string; pixel: string };
export type TrackedItem = { id: number; name: string; price: string | number; quantity: number };
type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...args: unknown[]) => void; queue: unknown[]; push: unknown; loaded: boolean; version: string; disablePushState: boolean };
declare global { interface Window { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; fbq?: Fbq; _fbq?: Fbq } }

const choiceKey = "df_tracking", ordersKey = "df_tracked_orders";
export const choiceEvent = "df-tracking-choice";
export type Choice = "yes" | "no" | null;
export function readChoice(): Choice {
  try { const saved = localStorage.getItem(choiceKey); return saved === "yes" || saved === "no" ? saved : null; } catch { return "no"; }
}
export function saveChoice(choice: "yes" | "no") {
  try { localStorage.setItem(choiceKey, choice); } catch {}
  window.dispatchEvent(new Event(choiceEvent));
}

let active: TrackingConfig | null = null;
let state: "checking" | "on" | "off" = "checking";
// A page can report something before we know whether this visitor agreed. Those reports
// wait here, and are dropped, not sent later, when there is no earlier agreement.
let waiting: (() => void)[] = [];

export function trackingOff() { state = "off"; waiting = []; }

export function trackingOn(config: TrackingConfig) {
  if (state === "on") return;
  active = config;
  if (config.ga) {
    window.dataLayer = window.dataLayer || [];
    // Google's tag reads the arguments object itself, so this cannot be an arrow function.
    window.gtag = function gtag() { window.dataLayer!.push(arguments); }; // eslint-disable-line prefer-rest-params
    window.gtag("js", new Date());
    // Also covers events Google records by itself, which would otherwise use the full address.
    window.gtag("set", page(location.pathname));
    window.gtag("config", config.ga, { send_page_view: false });
    load(`https://www.googletagmanager.com/gtag/js?id=${config.ga}`);
  }
  if (config.pixel) {
    const fbq = function (...args: unknown[]) { if (fbq.callMethod) fbq.callMethod(...args); else fbq.queue.push(args); } as Fbq;
    fbq.queue = []; fbq.push = fbq; fbq.loaded = true; fbq.version = "2.0";
    fbq.disablePushState = true; // Page views are reported once, by us.
    window.fbq = window._fbq = fbq;
    fbq("set", "autoConfig", false, config.pixel); // No automatic reading of buttons and forms.
    fbq("init", config.pixel);
    load("https://connect.facebook.net/en_US/fbevents.js");
  }
  state = "on";
  const ready = waiting; waiting = [];
  ready.forEach(run => run());
}

function load(src: string) {
  const script = document.createElement("script");
  script.async = true; script.src = src;
  document.head.appendChild(script);
}

/** Address without order numbers, searches or sign-in codes; only campaign tags are kept. */
function page(path: string) {
  const kept = new URLSearchParams();
  new URLSearchParams(location.search).forEach((value, key) => { if (/^(utm_[a-z_]+|gclid|gbraid|wbraid)$/.test(key)) kept.set(key, value); });
  const query = kept.toString();
  return { page_location: location.origin + path.replace(/^\/orders\/.+/, "/orders/order") + (query ? `?${query}` : "") };
}

function whenAllowed(run: () => void) {
  if (state === "on") run();
  else if (state === "checking" && waiting.length < 20) waiting.push(run);
}

export function trackPage(path: string) {
  whenAllowed(() => {
    if (active!.ga) { window.gtag!("set", page(path)); window.gtag!("event", "page_view", { page_title: document.title, ...page(path) }); }
    if (active!.pixel && !path.startsWith("/orders/")) window.fbq!("track", "PageView");
  });
}

/** A page opened from a printed scan code, so the store can see which stall signs work. */
export function trackScan(code: string) {
  whenAllowed(() => { if (active!.ga) window.gtag!("event", "stall_scan", { scan_code: code, ...page(location.pathname) }); });
}

const names = { view_item: "ViewContent", add_to_cart: "AddToCart", begin_checkout: "InitiateCheckout", purchase: "Purchase" } as const;

export function track(event: keyof typeof names, items: TrackedItem[], total?: string | number, orderNumber?: string) {
  whenAllowed(() => {
    const value = Math.round((total === undefined ? items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0) : Number(total)) * 100) / 100;
    if (active!.ga) window.gtag!("event", event, { currency: "INR", value, ...page(location.pathname), ...(orderNumber ? { transaction_id: orderNumber } : {}),
      items: items.map(item => ({ item_id: String(item.id), item_name: item.name, price: Number(item.price), quantity: item.quantity })) });
    if (active!.pixel) window.fbq!("track", names[event], { currency: "INR", value, content_type: "product", content_ids: items.map(item => String(item.id)),
      contents: items.map(item => ({ id: String(item.id), quantity: item.quantity })) }, orderNumber ? { eventID: orderNumber } : undefined);
  });
}

/** Reports a confirmed order once on this device, however often its page is opened. */
export function trackPurchase(order: { number: string; created_at: string; total: string; items: { product_id: number; name: string; unit_price: string; quantity: number }[] }) {
  if (Date.now() - new Date(order.created_at).getTime() > 24 * 3600_000) return;
  whenAllowed(() => {
    try {
      const done: string[] = JSON.parse(localStorage.getItem(ordersKey) || "[]");
      if (done.includes(order.number)) return;
      localStorage.setItem(ordersKey, JSON.stringify([...done, order.number].slice(-20)));
    } catch { return; }
    track("purchase", order.items.map(item => ({ id: item.product_id, name: item.name, price: item.unit_price, quantity: item.quantity })), order.total, order.number);
  });
}

/** Stops tracking and removes its cookies. The page reloads, because loaded scripts cannot be unloaded. */
export function stopTracking() {
  const wasOn = state === "on";
  trackingOff();
  const domains = ["", ...location.hostname.split(".").map((_, index, parts) => `; domain=.${parts.slice(index).join(".")}`)];
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0].trim();
    if (/^(_ga|_gid|_gat|_gcl|_fbp|_fbc)/.test(name)) for (const domain of domains) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
  }
  saveChoice("no");
  if (wasOn) location.reload();
}
