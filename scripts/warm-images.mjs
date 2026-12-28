// Prepares the store's pictures in advance.
//
// The store makes a small copy of a picture the first time someone needs that size, which takes
// 1 to 3 seconds. The copies live inside the running app, so every release starts without them.
// This opens each picture once in the sizes shoppers use, so no shopper has to wait for that.
//
//   node scripts/warm-images.mjs            prepare everything on the live store
//   node scripts/warm-images.mjs --dry-run  only show how many pictures would be opened
//   node scripts/warm-images.mjs --minutes 5 --site http://localhost:3000 --api http://localhost:8000
//
// It is safe to run at any time: it only reads, and pictures that are ready are skipped quickly.
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";

const uploads = "https://dharmikfoodsuploads.blob.core.windows.net/dharmik-foods-media/"; // as in src/shared/image-folders.ts
const folders = /^\/(media|uploads|food|campaigns|families|varieties|brand|about|departments)\//;
const quality = 75;

// Widths must exist in next.config.ts. The most used come first, so a run that is cut short still helps.
export const steps = [
  { photos: "main", width: 1280 }, // product page on most phones and on sharp laptop screens
  { photos: "main", width: 640 },  // product page on laptops, product cards on phones
  { photos: "main", width: 384 },  // product cards on laptops
  { photos: "main", width: 1080 }, // product page on smaller phones
  { photos: "more", width: 1280 },
  { photos: "more", width: 640 },
  { photos: "all", width: 96 },    // small photos under the product
  { photos: "all", width: 192 },
  { photos: "more", width: 1080 },
  { photos: "main", width: 828 },  // product cards on sharp laptop screens
  { photos: "all", width: 1920 },  // zoom
];

/** The address the optimizer is asked for, or null for a picture it does not resize. */
export function optimizable(src) {
  const path = src?.startsWith(uploads) ? `/uploads/${src.slice(uploads.length)}` : src;
  return path && folders.test(path) && !path.includes("?") && !/\.svg$/i.test(path) ? path : null;
}

/** Every picture and size to open, without repeats, most useful first. */
export function plan(products) {
  const main = new Set(products.map(product => optimizable(product.image_url)).filter(Boolean));
  const more = new Set(products.flatMap(product => product.gallery_images ?? []).map(optimizable).filter(path => path && !main.has(path)));
  const sets = { main: [...main], more: [...more], all: [...main, ...more] };
  return steps.flatMap(({ photos, width }) => sets[photos].map(path => `/_next/image?url=${encodeURIComponent(path)}&w=${width}&q=${quality}`));
}

async function loadProducts(api) {
  const products = [];
  let listed = 0;
  for (let page = 1; ; page++) {
    const response = await fetch(`${api}/api/v1/products?page=${page}&page_size=100`, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`The product list answered ${response.status}`);
    const { items, total } = await response.json();
    listed += items.length;
    products.push(...items.flatMap(item => [item, ...(item.variants ?? []).filter(pack => pack.id !== item.id)])); // other pack sizes have their own pages
    if (!items.length || listed >= total) return products;
  }
}

const rest = ms => new Promise(resolve => setTimeout(resolve, ms));

/** One picture at a time, with a rest after each new copy: the store, API and warehouse share one small server. */
export async function warm(site, addresses, { minutes, log = console.log }) {
  const end = Date.now() + minutes * 60000, count = { made: 0, ready: 0, failed: 0, left: 0 };
  let failuresInARow = 0;
  for (const [index, address] of addresses.entries()) {
    if (Date.now() > end || failuresInARow >= 8) { count.left = addresses.length - index; break; }
    const started = Date.now();
    try {
      const response = await fetch(site + address, { headers: { Accept: "image/webp,image/*" }, signal: AbortSignal.timeout(30000) });
      await response.arrayBuffer();
      if (!response.ok) throw new Error(`answered ${response.status}`);
      failuresInARow = 0;
      if (response.headers.get("x-nextjs-cache") === "HIT") count.ready++;
      else { count.made++; await rest(Math.min(2000, (Date.now() - started) / 2)); }
    } catch (error) {
      count.failed++; failuresInARow++;
      log(`Failed: ${address} (${error.message})`);
      await rest(3000);
    }
    if ((index + 1) % 200 === 0) log(`${index + 1} of ${addresses.length}: ${count.made} prepared, ${count.ready} were ready`);
  }
  return count;
}

async function main() {
  const { values } = parseArgs({ options: {
    site: { type: "string", default: "https://dharmik-foods-store.azurewebsites.net" },
    api: { type: "string", default: "https://dharmik-foods-api.azurewebsites.net" },
    minutes: { type: "string", default: "50" },
    "dry-run": { type: "boolean", default: false },
  } });
  const minutes = Number(values.minutes);
  if (!(minutes > 0)) throw new Error("--minutes must be a number above 0");
  const products = await loadProducts(values.api), addresses = plan(products);
  console.log(`${products.length} products, ${addresses.length} pictures and sizes`);
  if (values["dry-run"]) return;
  const started = Date.now(), count = await warm(values.site, addresses, { minutes });
  console.log(`Done in ${((Date.now() - started) / 60000).toFixed(1)} minutes: ${count.made} prepared, ${count.ready} were ready, ${count.failed} failed, ${count.left} not reached`);
  if (count.failed) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main().catch(error => { console.error(error.message); process.exitCode = 1; });
