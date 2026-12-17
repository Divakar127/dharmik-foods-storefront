// Draws one studio-style illustration per product-family variety and writes
// public/varieties/<family>/<variety>.webp (960×600). Run: node scripts/variety-art.mjs
// The subject stays inside the centre square so square product crops still work.
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "varieties");
const W = 960, H = 600, CX = 480, TABLE = 418;

export const varieties = {
  honey: [
    ["Coffee Blossom Honey", "#a9661f", "coffee"], ["Jamun Honey", "#7a3e16", "jamun"], ["Litchi Honey", "#f3d27a", "litchi"],
    ["Moringa Honey", "#c9862e", "moringa"], ["Multiflora Honey", "#dba140", "flowers"], ["Tulsi Honey", "#e9b955", "tulsi"], ["Wild Forest Honey", "#5a2c10", "forest"],
  ],
  "honey-soaked": [
    ["Amla in Honey", "#9fae5a", "amla"], ["Dates in Honey", "#5a3420", "dates"], ["Dry Fruit Mix in Honey", "#a8743a", "dryfruit"], ["Figs in Honey", "#7a4b3a", "figs"],
    ["Garlic in Honey", "#e8dcc0", "garlic"], ["Ginger in Honey", "#d9b25c", "ginger"], ["Olives in Honey", "#6b7a3a", "olives"],
  ],
  eggs: [
    ["Brown Eggs", "#b07a52", "hen"], ["Country Chicken Eggs", "#d8b48a", "country"], ["Duck Eggs", "#cfd8cf", "duck"], ["Free-range Eggs", "#e3c9a3", "hen"],
    ["Kadaknath Eggs", "#b9a58c", "country"], ["Quail Eggs", "#c9b99a", "quail"], ["White Eggs", "#f2efe8", "hen"],
  ],
  "heritage-rice": [
    ["Karuppu Kavuni Rice", "#2b1d26", "long"], ["Kattuyanam Rice", "#7a2e2a", "long"], ["Kichili Samba Rice", "#e0d2b0", "short"], ["Mappillai Samba Rice", "#9a3d2e", "long"],
    ["Poongar Rice", "#c99a7a", "long"], ["Seeraga Samba Rice", "#e9dfc4", "tiny"], ["Thooyamalli Rice", "#f1ead8", "long"],
  ],
  millets: [
    ["Barnyard Millet (Kuthiraivali)", "#efe6cf", 3.4], ["Foxtail Millet (Thinai)", "#e5c76b", 3.2], ["Finger Millet (Ragi)", "#8a4a3a", 3.0], ["Browntop Millet", "#c4a373", 3.4],
    ["Pearl Millet (Kambu)", "#8e8a7a", 4.6], ["Little Millet (Samai)", "#e8d9a8", 3.0], ["Kodo Millet (Varagu)", "#b8955e", 3.8],
  ],
  "horse-gram": [
    ["Native Black Kollu", "#2f2a26", "whole"], ["Hill Red Kollu", "#9a4a32", "whole"], ["Organic Brown Kollu", "#86603f", "whole"], ["Brown Kollu", "#7a5236", "whole"],
    ["Kollu Podi", "#8a5a35", "podi"], ["Kollu Rasam Mix", "#a3532f", "rasam"], ["Kollu Soup Mix", "#9b6a3e", "soup"], ["Kollu Kanji Mix", "#bfa27a", "kanji"],
    ["Split Kollu Dal", "#b98b55", "split"], ["Kollu Flour", "#c9ad86", "flour"], ["Sprouted Brown Kollu", "#a8865a", "sprouted"], ["Sprouted Red Kollu", "#b0705a", "sprouted"],
  ],
  "cold-pressed-oils": [
    ["Black Sesame Oil", "#5f4518", "blacksesame"], ["Coconut Oil", "#f4efe0", "coconut"], ["Gingelly (Sesame) Oil", "#b98a2c", "sesame"], ["Groundnut Oil", "#d9b44a", "groundnut"],
    ["Mustard Oil", "#c8a12c", "mustard"], ["Sunflower Oil", "#e9cf73", "sunflower"],
  ],
};

export const slugify = name => name.toLowerCase().replace(/\(.*?\)/g, m => m.slice(1, -1)).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* ---------- colour + random helpers ---------- */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHex = rgb => "#" + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
const dark = (c, t) => mix(c, "#1a1008", t), light = (c, t) => mix(c, "#ffffff", t);
const lum = c => { const [r, g, b] = hex(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
function rng(seed) { let h = 1779033703 ^ seed.length; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 3432918353), h = h << 13 | h >>> 19;
  return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
const f = n => n.toFixed(1);

/* ---------- scene ---------- */
// Per-family framing (x, y, width; height = width / 1.6) so each subject fills the frame.
const frames = { honey: [124, 138, 712], "honey-soaked": [124, 138, 712], "cold-pressed-oils": [128, 128, 704], eggs: [196, 226, 568], "heritage-rice": [176, 214, 608], millets: [176, 214, 608], "horse-gram": [176, 214, 608] };
function scene(swatch, body, family) {
  const [vx, vy, vw] = frames[family];
  const warm = family === "eggs" ? "#efe6d6" : "#f3ead9";
  const bgA = mix(swatch, "#fbf8f1", 0.86), bgB = mix(swatch, warm, 0.72), top = mix(swatch, "#d7c19c", 0.8), front = mix(swatch, "#c4a97f", 0.78);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${vx} ${vy} ${vw} ${vw / 1.6}">
<defs>
 <radialGradient id="bg" cx="50%" cy="36%" r="75%"><stop offset="0" stop-color="${bgA}"/><stop offset="1" stop-color="${bgB}"/></radialGradient>
 <linearGradient id="table" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${front}"/></linearGradient>
 <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
 <filter id="blur3"><feGaussianBlur stdDeviation="3"/></filter>
 <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .07 0"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<ellipse cx="${CX}" cy="250" rx="420" ry="230" fill="#ffffff" opacity=".16" filter="url(#soft)"/>
<rect y="${TABLE}" width="${W}" height="${H - TABLE}" fill="url(#table)"/>
<rect y="${TABLE}" width="${W}" height="3" fill="#ffffff" opacity=".28"/>
${body}
<rect width="${W}" height="${H}" filter="url(#grain)"/>
</svg>`;
}
const shadow = (cx, cy, rx, ry, o = 0.22) => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="#2a1a0c" opacity="${o}" filter="url(#soft)"/>`;

/* ---------- small ingredients ---------- */
function leaf(x, y, s, rot, c) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${s})"><path d="M0 0 C 10 -14 34 -16 52 0 C 34 16 10 14 0 0 Z" fill="${c}"/><path d="M2 0 L 48 0" stroke="${dark(c, 0.35)}" stroke-width="1.4" opacity=".6"/></g>`;
}
function bean(x, y, s, rot, c) { // coffee bean
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><ellipse rx="${f(9 * s)}" ry="${f(6.5 * s)}" fill="${c}"/><path d="M${f(-8 * s)} 0 C ${f(-3 * s)} ${f(-2.5 * s)} ${f(3 * s)} ${f(2.5 * s)} ${f(8 * s)} 0" stroke="${dark(c, 0.5)}" stroke-width="${f(1.6 * s)}" fill="none"/><ellipse cx="${f(-2 * s)}" cy="${f(-3 * s)}" rx="${f(3 * s)}" ry="${f(1.2 * s)}" fill="#fff" opacity=".18"/></g>`;
}
function berry(x, y, r, c) {
  return `<g><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}"/><circle cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.35)}" r="${f(r * 0.28)}" fill="#fff" opacity=".35"/></g>`;
}
function flower(x, y, r, c, centre = "#e8b23a") {
  let p = ""; for (let i = 0; i < 5; i++) { const a = i * 72 * Math.PI / 180; p += `<ellipse cx="${f(x + Math.cos(a) * r * 0.62)}" cy="${f(y + Math.sin(a) * r * 0.62)}" rx="${f(r * 0.5)}" ry="${f(r * 0.34)}" transform="rotate(${i * 72} ${f(x + Math.cos(a) * r * 0.62)} ${f(y + Math.sin(a) * r * 0.62)})" fill="${c}"/>`; }
  return `<g>${p}<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.3)}" fill="${centre}"/></g>`;
}
function litchi(x, y, r) {
  let d = ""; const R = rng(`l${x}${y}`); for (let i = 0; i < 14; i++) d += `<circle cx="${f(x + (R() - 0.5) * r * 1.4)}" cy="${f(y + (R() - 0.5) * r * 1.4)}" r="1.6" fill="#7e1c26" opacity=".5"/>`;
  return `<g><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#c63c4b"/>${d}<circle cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.4)}" r="${f(r * 0.25)}" fill="#fff" opacity=".25"/></g>`;
}
function honeycomb(x, y, s) {
  let cells = ""; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const cx = x + c * 17 * s + (r % 2) * 8.5 * s, cy = y + r * 15 * s;
    cells += `<polygon points="${[0, 60, 120, 180, 240, 300].map(a => `${f(cx + Math.cos((a + 30) * Math.PI / 180) * 9 * s)},${f(cy + Math.sin((a + 30) * Math.PI / 180) * 9 * s)}`).join(" ")}" fill="#e2a531" stroke="#a8691a" stroke-width="${f(1.6 * s)}"/>`; }
  return `<g>${cells}</g>`;
}
function dipper(x, y, rot, honey) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})">${shadow(40, 16, 120, 10, 0.18)}<rect x="-40" y="-5" width="150" height="10" rx="5" fill="#b9874f"/><rect x="-40" y="-5" width="150" height="4" rx="2" fill="#d8a56a" opacity=".7"/>
  <g transform="translate(-62 0)"><ellipse rx="26" ry="20" fill="#b07a42"/>${[-14, -5, 4, 13].map(o => `<rect x="${o - 3}" y="-20" width="6" height="40" rx="3" fill="#8c5c2c" opacity=".55"/>`).join("")}<ellipse rx="26" ry="20" fill="${honey}" opacity=".45"/><path d="M-6 18 Q -4 34 -8 44" stroke="${honey}" stroke-width="7" stroke-linecap="round" fill="none" opacity=".85"/></g></g>`;
}

/* ---------- vessels ---------- */
function jar({ cx, bottom, w, h, fill, level = 0.86, label = true, lid = "#c8963e", inner = "", id }) {
  const x = cx - w / 2, y = bottom - h, r = w * 0.14, lh = h * 0.13, fillTop = bottom - h * level;
  return `<g>
 ${shadow(cx, bottom + 4, w * 0.62, 16)}
 <clipPath id="${id}"><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(r)}"/></clipPath>
 <rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(r)}" fill="#ffffff" opacity=".28"/>
 <g clip-path="url(#${id})">
  <rect x="${f(x)}" y="${f(fillTop)}" width="${f(w)}" height="${f(bottom - fillTop)}" fill="${fill}"/>
  <rect x="${f(x)}" y="${f(fillTop)}" width="${f(w)}" height="${f(bottom - fillTop)}" fill="url(#glassShade-${id})"/>
  <ellipse cx="${f(cx)}" cy="${f(fillTop)}" rx="${f(w / 2)}" ry="${f(w * 0.06)}" fill="${light(fill, 0.25)}" opacity=".8"/>
  ${inner}
 </g>
 <linearGradient id="glassShade-${id}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".35" stop-color="#fff" stop-opacity=".12"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>
 <rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(r)}" fill="none" stroke="#ffffff" stroke-width="3" opacity=".7"/>
 <rect x="${f(x + w * 0.1)}" y="${f(y + h * 0.16)}" width="${f(w * 0.07)}" height="${f(h * 0.66)}" rx="${f(w * 0.035)}" fill="#fff" opacity=".45"/>
 <rect x="${f(x + w * 0.2)}" y="${f(y + h * 0.2)}" width="${f(w * 0.025)}" height="${f(h * 0.4)}" rx="3" fill="#fff" opacity=".3"/>
 ${label ? `<rect x="${f(cx - w * 0.33)}" y="${f(y + h * 0.42)}" width="${f(w * 0.66)}" height="${f(h * 0.3)}" rx="8" fill="#f3e7cc"/><rect x="${f(cx - w * 0.33)}" y="${f(y + h * 0.42)}" width="${f(w * 0.66)}" height="${f(h * 0.3)}" rx="8" fill="none" stroke="#c9ac78" stroke-width="2"/>
 <rect x="${f(cx - w * 0.27)}" y="${f(y + h * 0.47)}" width="${f(w * 0.54)}" height="${f(h * 0.2)}" rx="5" fill="none" stroke="#2f5b3b" stroke-width="1.6" opacity=".5"/>
 ${leaf(cx - 16, y + h * 0.57, 0.62, -20, "#2f5b3b")}<circle cx="${f(cx)}" cy="${f(y + h * 0.57)}" r="4" fill="#2f5b3b" opacity=".0"/>` : ""}
 <rect x="${f(cx - w * 0.45)}" y="${f(y - lh + 6)}" width="${f(w * 0.9)}" height="${f(lh)}" rx="10" fill="${lid}"/>
 <rect x="${f(cx - w * 0.45)}" y="${f(y - lh + 6)}" width="${f(w * 0.9)}" height="${f(lh * 0.35)}" rx="8" fill="#fff" opacity=".22"/>
 ${Array.from({ length: 14 }, (_, i) => `<rect x="${f(cx - w * 0.42 + i * w * 0.062)}" y="${f(y - lh + 10)}" width="3" height="${f(lh - 8)}" fill="${dark(lid, 0.3)}" opacity=".35"/>`).join("")}
</g>`;
}

function bowl({ cx, rimY, w, depth, clay = "#b8774a", heap = "", heapH = 60, heapColor }) {
  const rx = w / 2, ry = w * 0.13;
  return `<g>
 ${shadow(cx, rimY + depth + 10, rx * 0.95, 18, 0.26)}
 <ellipse cx="${f(cx)}" cy="${f(rimY)}" rx="${f(rx)}" ry="${f(ry)}" fill="${dark(clay, 0.45)}"/>
 ${heapColor ? `<path d="M${f(cx - rx * 0.96)} ${f(rimY)} C ${f(cx - rx * 0.7)} ${f(rimY - heapH * 1.05)} ${f(cx + rx * 0.7)} ${f(rimY - heapH * 1.05)} ${f(cx + rx * 0.96)} ${f(rimY)} A ${f(rx * 0.96)} ${f(ry * 0.96)} 0 0 1 ${f(cx - rx * 0.96)} ${f(rimY)} Z" fill="${heapColor}"/>` : ""}
 ${heap}
 <path d="M${f(cx - rx)} ${f(rimY)} A ${f(rx)} ${f(ry)} 0 0 0 ${f(cx + rx)} ${f(rimY)} C ${f(cx + rx)} ${f(rimY + depth * 0.85)} ${f(cx + rx * 0.5)} ${f(rimY + depth)} ${f(cx)} ${f(rimY + depth)} C ${f(cx - rx * 0.5)} ${f(rimY + depth)} ${f(cx - rx)} ${f(rimY + depth * 0.85)} ${f(cx - rx)} ${f(rimY)} Z" fill="url(#clay)"/>
 <linearGradient id="clay" x1="0" x2="1"><stop offset="0" stop-color="${dark(clay, 0.25)}"/><stop offset=".35" stop-color="${light(clay, 0.12)}"/><stop offset="1" stop-color="${dark(clay, 0.4)}"/></linearGradient>
 <path d="M${f(cx - rx)} ${f(rimY)} A ${f(rx)} ${f(ry)} 0 0 0 ${f(cx + rx)} ${f(rimY)}" stroke="${light(clay, 0.3)}" stroke-width="5" fill="none"/>
 <path d="M${f(cx - rx * 0.78)} ${f(rimY + depth * 0.45)} A ${f(rx * 0.85)} ${f(ry * 1.2)} 0 0 0 ${f(cx + rx * 0.78)} ${f(rimY + depth * 0.45)}" stroke="${dark(clay, 0.35)}" stroke-width="2" fill="none" opacity=".35"/>
</g>`;
}

/** Particles heaped inside a bowl opening: dome above the rim, clipped to the rim ellipse below it. */
function heapPoints(R, cx, rimY, rx, ry, heapH, n) {
  const pts = [];
  while (pts.length < n) {
    const u = (R() * 2 - 1) * 0.94, x = cx + u * rx, s = Math.sqrt(Math.max(0, 1 - u * u));
    const top = rimY - heapH * Math.pow(s, 1.2) - 2, bot = rimY + ry * s * 0.9;
    pts.push([x, top + R() * (bot - top)]);
  }
  return pts.sort((a, b) => a[1] - b[1]);
}
function grainShape(kind, x, y, c, R) {
  const rot = R() * 180, v = (R() - 0.5) * 0.22, col = v > 0 ? light(c, v) : dark(c, -v);
  if (kind === "long") return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><ellipse rx="9.5" ry="3.1" fill="${col}"/><ellipse cx="-2" cy="-1" rx="5" ry="1" fill="#fff" opacity=".28"/></g>`;
  if (kind === "short") return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><ellipse rx="7" ry="3.4" fill="${col}"/><ellipse cx="-1.5" cy="-1" rx="3.5" ry="1" fill="#fff" opacity=".28"/></g>`;
  if (kind === "tiny") return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><ellipse rx="5.2" ry="2.6" fill="${col}"/><ellipse cx="-1" cy="-.8" rx="2.4" ry=".8" fill="#fff" opacity=".3"/></g>`;
  if (kind === "seed") return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><ellipse rx="7.2" ry="5.2" fill="${col}"/><ellipse cx="2.5" cy="0" rx="1.6" ry="1" fill="${light(c, 0.5)}" opacity=".7"/><ellipse cx="-2" cy="-2" rx="2.6" ry="1.2" fill="#fff" opacity=".2"/></g>`;
  if (kind === "split") return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><path d="M-7 0 A 7 5 0 0 1 7 0 Z" fill="${col}"/><path d="M-7 0 A 7 5 0 0 0 7 0 Z" fill="${light(col, 0.25)}"/></g>`;
  if (kind === "sprout") return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><path d="M5 1 C 12 4 15 10 13 16" stroke="#f4ecd2" stroke-width="2.4" fill="none" stroke-linecap="round"/><ellipse rx="7" ry="5" fill="${col}"/><ellipse cx="-2" cy="-2" rx="2.6" ry="1.2" fill="#fff" opacity=".2"/></g>`;
  return `<g><circle cx="${f(x)}" cy="${f(y)}" r="${kind}" fill="${col}"/><circle cx="${f(x - kind * 0.3)}" cy="${f(y - kind * 0.35)}" r="${f(kind * 0.35)}" fill="#fff" opacity=".3"/></g>`;
}
function powder(R, cx, rimY, rx, ry, heapH, c, flecks = []) {
  let s = `<path d="M${f(cx - rx * 0.95)} ${f(rimY)} C ${f(cx - rx * 0.55)} ${f(rimY - heapH * 1.3)} ${f(cx + rx * 0.55)} ${f(rimY - heapH * 1.3)} ${f(cx + rx * 0.95)} ${f(rimY)} A ${f(rx * 0.95)} ${f(ry * 0.95)} 0 0 1 ${f(cx - rx * 0.95)} ${f(rimY)} Z" fill="${c}"/>
  <path d="M${f(cx - rx * 0.55)} ${f(rimY - heapH * 0.55)} C ${f(cx - rx * 0.3)} ${f(rimY - heapH * 0.98)} ${f(cx + rx * 0.05)} ${f(rimY - heapH * 1.02)} ${f(cx + rx * 0.2)} ${f(rimY - heapH * 0.92)}" stroke="#fff" stroke-width="10" opacity=".18" fill="none" stroke-linecap="round" filter="url(#blur3)"/>`;
  for (const [x, y] of heapPoints(R, cx, rimY, rx * 0.9, ry, heapH * 0.95, 420)) s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.8 + R() * 1.2)}" fill="${R() > 0.5 ? light(c, 0.15) : dark(c, 0.15)}" opacity=".6"/>`;
  for (const [col, n, r] of flecks) for (const [x, y] of heapPoints(R, cx, rimY, rx * 0.85, ry, heapH * 0.9, n)) s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * (0.6 + R() * 0.6))}" fill="${col}"/>`;
  return s;
}
function chilli(x, y, rot, s = 1) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${s})"><path d="M0 0 C 18 -8 46 -6 62 6 C 44 2 18 6 2 10 Z" fill="#a8231c"/><path d="M6 2 C 20 -3 38 -2 50 3" stroke="#fff" stroke-width="2" opacity=".25" fill="none"/><path d="M0 4 C -6 2 -10 -2 -12 -6" stroke="#4f6b2a" stroke-width="3.5" stroke-linecap="round" fill="none"/></g>`;
}

/* ---------- families ---------- */
const draw = {
  honey([name, c, accent], R) {
    const honey = mix(c, "#f1a62a", lum(c) < 0.35 ? 0.15 : 0.05);
    let back = "", front = "";
    const sprinkle = fn => { for (let i = 0; i < 3; i++) back += fn(250 + i * 40 + R() * 20, TABLE + 40 + R() * 40, i, "back"); for (let i = 0; i < 3; i++) front += fn(640 + i * 42 + R() * 20, TABLE + 70 + R() * 50, i, "front"); };
    if (accent === "coffee") { sprinkle((x, y) => bean(x, y, 1.15, R() * 180, "#4a2a17")); front += flower(705, TABLE + 34, 16, "#fbf7ee"); back += flower(300, TABLE + 18, 13, "#fbf7ee"); }
    if (accent === "jamun") sprinkle((x, y) => berry(x, y, 13, "#3c1a3a"));
    if (accent === "litchi") { back += litchi(282, TABLE + 52, 24); front += litchi(680, TABLE + 92, 26) + litchi(730, TABLE + 70, 22); }
    if (accent === "moringa") { for (let i = 0; i < 8; i++) front += leaf(620 + i * 14, TABLE + 60 + (i % 2) * 22, 0.42, -30 + i * 12, "#5d8a3a"); for (let i = 0; i < 6; i++) back += leaf(250 + i * 14, TABLE + 34 + (i % 2) * 18, 0.38, 200 + i * 10, "#6b9a44"); }
    if (accent === "flowers") { const cs = ["#f2c14e", "#e86a5a", "#f7f3ea", "#c690d6"]; for (let i = 0; i < 5; i++) front += flower(620 + i * 32, TABLE + 60 + R() * 60, 12 + R() * 4, cs[i % 4]); for (let i = 0; i < 3; i++) back += flower(258 + i * 36, TABLE + 26 + R() * 30, 11, cs[(i + 1) % 4]); }
    if (accent === "tulsi") { for (let i = 0; i < 5; i++) front += leaf(625 + i * 22, TABLE + 66 + R() * 40, 0.6, -40 + R() * 80, "#3f7a35"); back += `<path d="M270 ${TABLE + 70} L 300 ${TABLE + 4}" stroke="#5a3b5c" stroke-width="4" stroke-linecap="round"/>` + Array.from({ length: 6 }, (_, i) => `<circle cx="${270 + i * 5}" cy="${TABLE + 60 - i * 11}" r="5" fill="#8a5a8c"/>`).join("") + leaf(250, TABLE + 66, 0.55, 200, "#3f7a35"); }
    if (accent === "forest") { back += honeycomb(236, TABLE + 20, 1.2); for (let i = 0; i < 4; i++) front += leaf(630 + i * 26, TABLE + 70 + R() * 40, 0.8, -60 + R() * 120, "#2d4a24"); }
    return back + jar({ cx: CX, bottom: TABLE + 58, w: 210, h: 250, fill: honey, lid: "#c8963e", id: "j" }) + dipper(560, TABLE + 104, -14, honey) + front;
  },
  "honey-soaked"([name, c, kind], R) {
    const honey = "#e0a33a", piece = (x, y, s) => {
      const r = R() * 360;
      if (kind === "amla") return `<g><circle cx="${f(x)}" cy="${f(y)}" r="${f(17 * s)}" fill="${c}"/>${[0, 60, 120].map(a => `<path d="M${f(x)} ${f(y - 17 * s)} Q ${f(x + Math.cos(a) * 9 * s)} ${f(y)} ${f(x)} ${f(y + 17 * s)}" stroke="${dark(c, 0.3)}" stroke-width="1.2" fill="none" opacity=".5" transform="rotate(${a + r} ${f(x)} ${f(y)})"/>`).join("")}<circle cx="${f(x - 6 * s)}" cy="${f(y - 6 * s)}" r="${f(4 * s)}" fill="#fff" opacity=".35"/></g>`;
      if (kind === "dates") return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)})"><ellipse rx="${f(24 * s)}" ry="${f(11 * s)}" fill="${c}"/><path d="M${f(-16 * s)} -2 Q 0 ${f(-6 * s)} ${f(16 * s)} 0" stroke="${dark(c, 0.4)}" stroke-width="1.5" fill="none"/><ellipse cx="${f(-6 * s)}" cy="${f(-4 * s)}" rx="${f(8 * s)}" ry="${f(2 * s)}" fill="#fff" opacity=".25"/></g>`;
      if (kind === "figs") return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)})"><path d="M0 ${f(-22 * s)} C ${f(14 * s)} ${f(-10 * s)} ${f(20 * s)} ${f(14 * s)} 0 ${f(18 * s)} C ${f(-20 * s)} ${f(14 * s)} ${f(-14 * s)} ${f(-10 * s)} 0 ${f(-22 * s)} Z" fill="${c}"/>${Array.from({ length: 8 }, () => `<circle cx="${f((R() - 0.5) * 18 * s)}" cy="${f((R() - 0.2) * 20 * s)}" r="1.4" fill="#e9c27a" opacity=".7"/>`).join("")}</g>`;
      if (kind === "garlic") return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)})"><path d="M${f(-14 * s)} ${f(8 * s)} C ${f(-14 * s)} ${f(-8 * s)} ${f(-2 * s)} ${f(-20 * s)} ${f(6 * s)} ${f(-22 * s)} C ${f(4 * s)} ${f(-10 * s)} ${f(14 * s)} 0 ${f(10 * s)} ${f(10 * s)} Z" fill="${c}"/><path d="M${f(-8 * s)} ${f(6 * s)} C ${f(-8 * s)} ${f(-6 * s)} 0 ${f(-14 * s)} ${f(4 * s)} ${f(-17 * s)}" stroke="#fff" stroke-width="2" opacity=".45" fill="none"/></g>`;
      if (kind === "ginger") return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)})"><path d="M${f(-20 * s)} 0 C ${f(-20 * s)} ${f(-12 * s)} ${f(-4 * s)} ${f(-14 * s)} 0 ${f(-6 * s)} C ${f(6 * s)} ${f(-18 * s)} ${f(22 * s)} ${f(-10 * s)} ${f(18 * s)} ${f(4 * s)} C ${f(14 * s)} ${f(14 * s)} ${f(-18 * s)} ${f(12 * s)} ${f(-20 * s)} 0 Z" fill="${light(c, 0.2)}" stroke="${dark(c, 0.45)}" stroke-width="2"/><path d="M${f(-12 * s)} ${f(2 * s)} L ${f(10 * s)} ${f(2 * s)}" stroke="${dark(c, 0.3)}" stroke-width="1.2" opacity=".5"/></g>`;
      if (kind === "olives") return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)})"><ellipse rx="${f(17 * s)}" ry="${f(12 * s)}" fill="${c}"/><ellipse cx="${f(-5 * s)}" cy="${f(-4 * s)}" rx="${f(6 * s)}" ry="${f(2.5 * s)}" fill="#fff" opacity=".3"/></g>`;
      // dry fruit mix: almonds, cashews, raisins
      const t = Math.floor(R() * 3);
      if (t === 0) return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)})"><path d="M${f(-18 * s)} 0 C ${f(-8 * s)} ${f(-12 * s)} ${f(10 * s)} ${f(-10 * s)} ${f(20 * s)} 0 C ${f(10 * s)} ${f(10 * s)} ${f(-8 * s)} ${f(12 * s)} ${f(-18 * s)} 0 Z" fill="#a8693a"/></g>`;
      if (t === 1) return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)})"><path d="M${f(-14 * s)} ${f(-6 * s)} C ${f(-20 * s)} ${f(14 * s)} ${f(12 * s)} ${f(18 * s)} ${f(16 * s)} ${f(-2 * s)} C ${f(10 * s)} ${f(6 * s)} ${f(-6 * s)} ${f(6 * s)} ${f(-6 * s)} ${f(-8 * s)} Z" fill="#ead6a8"/></g>`;
      return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)})"><ellipse rx="${f(9 * s)}" ry="${f(7 * s)}" fill="#4a2632"/><path d="M${f(-5 * s)} 0 Q 0 ${f(-3 * s)} ${f(5 * s)} 0" stroke="#2a1218" stroke-width="1.2" fill="none"/></g>`;
    };
    let inner = ""; for (let i = 0; i < 16; i++) inner += piece(380 + R() * 200, TABLE - 160 + R() * 210, 1.15);
    inner += `<rect x="370" y="${TABLE - 200}" width="220" height="260" fill="${honey}" opacity=".32"/>`;
    let front = ""; for (let i = 0; i < 3; i++) front += piece(630 + i * 46, TABLE + 70 + R() * 50, 1.1);
    let back = ""; for (let i = 0; i < 2; i++) back += piece(265 + i * 44, TABLE + 44 + R() * 30, 1.0);
    return back + jar({ cx: CX, bottom: TABLE + 58, w: 230, h: 240, fill: mix(honey, c, 0.2), level: 0.9, label: false, lid: "#a57a3c", inner, id: "j" })
      + `<path d="M${CX - 105} ${TABLE - 196} q 20 18 40 4 q 18 22 48 2" stroke="#8a6a3a" stroke-width="3" fill="none" opacity=".0"/>`
      + `<g transform="translate(${CX + 86} ${TABLE - 150}) rotate(12)"><path d="M0 0 L -22 30" stroke="#8a6a3a" stroke-width="2.5"/><rect x="-46" y="28" width="48" height="30" rx="5" fill="#f3e7cc" stroke="#c9ac78" stroke-width="2"/>${leaf(-36, 43, 0.4, -15, "#2f5b3b")}</g>` + front;
  },
  eggs([name, c, kind], R) {
    const egg = (x, y, s, rot) => {
      const rx = 30 * s, ry = 40 * s; let sp = "";
      if (kind === "quail") for (let i = 0; i < 16; i++) sp += `<ellipse cx="${f((R() - 0.5) * rx * 1.6)}" cy="${f((R() - 0.5) * ry * 1.6)}" rx="${f(2 + R() * 4)}" ry="${f(1.5 + R() * 3)}" fill="#3d2b1f" opacity="${f(0.55 + R() * 0.35)}"/>`;
      if (kind === "country" || kind === "hen") for (let i = 0; i < 6; i++) sp += `<circle cx="${f((R() - 0.5) * rx * 1.4)}" cy="${f((R() - 0.5) * ry * 1.4)}" r="1.2" fill="${dark(c, 0.3)}" opacity=".35"/>`;
      return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><clipPath id="e${f(x)}${f(y)}"><path d="M0 ${f(-ry)} C ${f(rx * 0.9)} ${f(-ry)} ${f(rx)} ${f(ry * 0.35)} ${f(rx * 0.85)} ${f(ry * 0.6)} C ${f(rx * 0.6)} ${f(ry)} ${f(-rx * 0.6)} ${f(ry)} ${f(-rx * 0.85)} ${f(ry * 0.6)} C ${f(-rx)} ${f(ry * 0.35)} ${f(-rx * 0.9)} ${f(-ry)} 0 ${f(-ry)} Z"/></clipPath>
      <g clip-path="url(#e${f(x)}${f(y)})"><rect x="${f(-rx)}" y="${f(-ry)}" width="${f(rx * 2)}" height="${f(ry * 2)}" fill="${c}"/>${sp}<ellipse cx="${f(rx * 0.55)}" cy="${f(ry * 0.4)}" rx="${f(rx * 0.9)}" ry="${f(ry * 0.9)}" fill="#000" opacity=".14"/><ellipse cx="${f(-rx * 0.35)}" cy="${f(-ry * 0.4)}" rx="${f(rx * 0.32)}" ry="${f(ry * 0.3)}" fill="#fff" opacity=".45"/></g></g>`;
    };
    const s = kind === "quail" ? 0.55 : kind === "duck" ? 1.12 : kind === "country" ? 0.86 : 1;
    const n = kind === "quail" ? 11 : kind === "duck" ? 4 : 5;
    // woven nest
    let nest = shadow(CX, TABLE + 70, 210, 20, 0.28) + `<ellipse cx="${CX}" cy="${TABLE + 20}" rx="200" ry="58" fill="#7a5532"/>`;
    for (let i = 0; i < 90; i++) { const L = 240 + R() * 150, y = TABLE - 2 + R() * 46, bend = -10 + R() * 20; nest += `<path d="M${f(CX - L / 2)} ${f(y)} q ${f(L / 2)} ${f(bend + 10)} ${f(L)} ${f(-4 + R() * 8)}" stroke="${["#c99a5c", "#a57444", "#e0bd7d", "#8a6038"][i % 4]}" stroke-width="${f(2 + R() * 2.5)}" fill="none" opacity=".85" stroke-linecap="round"/>`; }
    const slots = [];
    if (n === 11) for (let i = 0; i < n; i++) slots.push([CX - 120 + (i % 6) * 48 + (Math.floor(i / 6) * 24), TABLE - 10 - Math.floor(i / 6) * 40 + R() * 6]);
    else if (n === 4) slots.push([CX - 100, TABLE - 8], [CX + 100, TABLE - 8], [CX - 34, TABLE - 40], [CX + 40, TABLE - 2]);
    else slots.push([CX - 130, TABLE - 4], [CX + 130, TABLE - 4], [CX - 62, TABLE - 46], [CX + 58, TABLE - 40], [CX - 2, TABLE + 4]);
    const eggs = slots.sort((a, b) => a[1] - b[1]).map(([x, y]) => egg(x, y - 20, s, -25 + R() * 50)).join("");
    let rim = ""; for (let i = 0; i < 70; i++) { const L = 300 + R() * 110, y = TABLE + 6 + R() * 44; rim += `<path d="M${f(CX - L / 2)} ${f(y - 8)} q ${f(L / 2)} ${f(22 + R() * 10)} ${f(L)} 0" stroke="${["#b98a52", "#94683c", "#d6b072"][i % 3]}" stroke-width="${f(2.5 + R() * 2)}" fill="none" stroke-linecap="round"/>`; }
    let straw = ""; for (let i = 0; i < 6; i++) straw += `<path d="M${f(620 + R() * 120)} ${f(TABLE + 110 + R() * 40)} l ${f(30 + R() * 30)} ${f(-8 + R() * 16)}" stroke="#d6b072" stroke-width="2.5" stroke-linecap="round"/>`;
    return nest + eggs + rim + straw + (kind !== "quail" ? egg(700, TABLE + 96, s * 0.9, 70) : egg(690, TABLE + 104, s, 60) + egg(730, TABLE + 92, s, 20));
  },
  "heritage-rice"([name, c, kind], R) {
    const rx = 165, ry = rx * 0.26 * 0.5, rimY = TABLE - 18, heapH = 64;
    let heap = ""; for (const [x, y] of heapPoints(R, CX, rimY, rx, 21, heapH, kind === "tiny" ? 1400 : 1000)) heap += grainShape(kind, x, y, c, R);
    let spill = ""; for (let i = 0; i < 70; i++) spill += grainShape(kind, 610 + R() * 150 * R() + R() * 40, TABLE + 80 + R() * 60, c, R);
    let scoop = `<g transform="translate(680 ${TABLE + 58}) rotate(-12)">${shadow(0, 22, 90, 12, 0.2)}<path d="M-70 0 C -70 30 40 34 40 0 Z" fill="#a8763f"/><ellipse cx="-15" cy="0" rx="55" ry="12" fill="#7f5528"/><rect x="38" y="-6" width="110" height="12" rx="6" fill="#b98a52"/></g>`;
    let sc = ""; for (let i = 0; i < 60; i++) sc += grainShape(kind, 640 + R() * 90, TABLE + 46 + R() * 14 - (R() * 16), c, R);
    let back = ""; for (let i = 0; i < 2; i++) back += `<g transform="translate(${255 + i * 24} ${TABLE + 40}) rotate(${-70 + i * 18})"><path d="M0 0 L 120 0" stroke="#c9a764" stroke-width="2.5"/>${Array.from({ length: 9 }, (_, k) => `<ellipse cx="${20 + k * 11}" cy="${k % 2 ? -5 : 5}" rx="6" ry="3" fill="#d9b86c" transform="rotate(${k % 2 ? -30 : 30} ${20 + k * 11} ${k % 2 ? -5 : 5})"/>`).join("")}</g>`;
    return back + bowl({ cx: CX, rimY, w: rx * 2, depth: 120, heap, heapH, heapColor: dark(c, 0.12) }) + scoop + sc + spill;
  },
  millets([name, c, r], R) {
    const rx = 165, rimY = TABLE - 18, heapH = 66;
    let heap = ""; for (const [x, y] of heapPoints(R, CX, rimY, rx, 21, heapH, 1700)) heap += grainShape(r, x, y, c, R);
    let spill = ""; for (let i = 0; i < 120; i++) spill += grainShape(r, 600 + R() * 170 * R() + R() * 30, TABLE + 76 + R() * 70, c, R);
    let sprig = `<g transform="translate(250 ${TABLE + 70}) rotate(-62)"><path d="M0 0 L 150 0" stroke="#a89060" stroke-width="3"/>${Array.from({ length: 22 }, (_, k) => `<circle cx="${60 + k * 4}" cy="${(k % 3 - 1) * 5}" r="${f(r * 1.05)}" fill="${c}"/>`).join("")}</g>` + leaf(270, TABLE + 70, 1.1, -100, "#8aa05a");
    return sprig + bowl({ cx: CX, rimY, w: rx * 2, depth: 120, clay: "#a86c45", heap, heapH, heapColor: dark(c, 0.15) }) + spill;
  },
  "horse-gram"([name, c, form], R) {
    const rx = 165, rimY = TABLE - 18, heapH = 62;
    let heap = "", side = "", heapColor = dark(c, 0.15);
    const seeds = kind => { for (const [x, y] of heapPoints(R, CX, rimY, rx, 21, heapH, 820)) heap += grainShape(kind, x, y, c, R); for (let i = 0; i < 26; i++) side += grainShape(kind, 610 + R() * 140, TABLE + 80 + R() * 60, c, R); };
    if (form === "whole") seeds("seed");
    if (form === "split") seeds("split");
    if (form === "sprouted") { seeds("sprout"); side += leaf(640, TABLE + 70, 0.5, -30, "#7da04a"); }
    if (form === "flour") { heap = powder(R, CX, rimY, rx, 21, heapH, light(c, 0.12)); heapColor = ""; side = `<path d="M620 ${TABLE + 120} C 650 ${TABLE + 70} 720 ${TABLE + 70} 750 ${TABLE + 120} Z" fill="${light(c, 0.12)}"/>` + Array.from({ length: 10 }, () => grainShape("seed", 630 + R() * 120, TABLE + 140 + R() * 20, "#7a5236", R)).join(""); }
    if (form === "podi") { heap = powder(R, CX, rimY, rx, 21, heapH, c, [["#b8331f", 60, 2.6], ["#3d2a1e", 40, 2], ["#e9dcc0", 30, 2.4]]); heapColor = ""; side = chilli(630, TABLE + 96, -10) + chilli(660, TABLE + 126, 8, 0.8); }
    if (form === "rasam") { heap = powder(R, CX, rimY, rx, 21, heapH, c, [["#c23a22", 80, 2.4], ["#2b1e16", 50, 1.8]]); heapColor = ""; side = chilli(620, TABLE + 100, -6) + leaf(690, TABLE + 130, 0.7, -20, "#3f6a2c") + leaf(720, TABLE + 110, 0.6, 30, "#3f6a2c") + Array.from({ length: 12 }, () => `<circle cx="${f(640 + R() * 120)}" cy="${f(TABLE + 140 + R() * 20)}" r="4" fill="#2b1e16"/>`).join(""); }
    if (form === "soup") { heap = powder(R, CX, rimY, rx, 21, heapH, c, [["#2b1e16", 70, 1.8], ["#6f8a3a", 40, 2]]); heapColor = ""; side = Array.from({ length: 14 }, () => `<circle cx="${f(630 + R() * 120)}" cy="${f(TABLE + 100 + R() * 50)}" r="${f(3.4 + R())}" fill="#2b1e16"/><circle cx="${f(630 + R() * 120)}" cy="${f(TABLE + 100 + R() * 50)}" r="2" fill="#fff" opacity=".0"/>`).join("") + leaf(700, TABLE + 80, 0.7, 10, "#5c8a3a"); }
    if (form === "kanji") { heap = powder(R, CX, rimY, rx, 21, heapH, c, [["#efe4c8", 90, 2.6], ["#7a5236", 50, 3]]); heapColor = ""; side = Array.from({ length: 30 }, () => grainShape("seed", 620 + R() * 140, TABLE + 90 + R() * 60, "#7a5236", R)).join(""); }
    let spoon = `<g transform="translate(250 ${TABLE + 86}) rotate(-8)">${shadow(40, 20, 100, 10, 0.18)}<ellipse cx="0" cy="0" rx="40" ry="16" fill="#a8763f"/><ellipse cx="0" cy="-2" rx="32" ry="10" fill="${form === "whole" || form === "split" || form === "sprouted" ? dark(c, 0.1) : c}"/><rect x="36" y="-5" width="120" height="10" rx="5" fill="#b98a52"/></g>`;
    return spoon + bowl({ cx: CX, rimY, w: rx * 2, depth: 120, clay: "#9c6a46", heap, heapH, heapColor }) + side;
  },
  "cold-pressed-oils"([name, c, src], R) {
    const oil = lum(c) > 0.85 ? "#efe6c8" : c, cx = CX + 10, bottom = TABLE + 56, w = 150, h = 300;
    const x0 = cx - w / 2, neckW = 44, shoulder = bottom - h + 120;
    const path = `M${x0} ${bottom - 24} Q ${x0} ${bottom} ${x0 + 24} ${bottom} L ${x0 + w - 24} ${bottom} Q ${x0 + w} ${bottom} ${x0 + w} ${bottom - 24} L ${x0 + w} ${shoulder} C ${x0 + w} ${shoulder - 50} ${cx + neckW / 2} ${shoulder - 60} ${cx + neckW / 2} ${shoulder - 100} L ${cx + neckW / 2} ${bottom - h + 10} L ${cx - neckW / 2} ${bottom - h + 10} L ${cx - neckW / 2} ${shoulder - 100} C ${cx - neckW / 2} ${shoulder - 60} ${x0} ${shoulder - 50} ${x0} ${shoulder} Z`;
    const level = shoulder - 50;
    let bottle = `${shadow(cx, bottom + 4, w * 0.62, 14)}<clipPath id="b"><path d="${path}"/></clipPath>
    <path d="${path}" fill="#fff" opacity=".25"/>
    <g clip-path="url(#b)"><rect x="${x0}" y="${level}" width="${w}" height="${bottom - level}" fill="${oil}" opacity="${lum(c) > 0.85 ? 0.85 : 0.92}"/><rect x="${x0}" y="${level}" width="${w}" height="8" fill="#fff" opacity=".35"/>
    <rect x="${x0}" y="${bottom - h}" width="${w * 0.22}" height="${h}" fill="#000" opacity=".12"/><rect x="${x0 + w * 0.8}" y="${bottom - h}" width="${w * 0.2}" height="${h}" fill="#000" opacity=".18"/></g>
    <path d="${path}" fill="none" stroke="#fff" stroke-width="3" opacity=".75"/>
    <rect x="${x0 + 16}" y="${shoulder - 10}" width="10" height="${bottom - shoulder - 10}" rx="5" fill="#fff" opacity=".45"/>
    <rect x="${cx - neckW / 2 - 4}" y="${bottom - h - 26}" width="${neckW + 8}" height="40" rx="8" fill="#b88a55"/><rect x="${cx - neckW / 2 - 4}" y="${bottom - h - 26}" width="${neckW + 8}" height="12" rx="6" fill="#d4a876"/>
    <path d="M${cx - neckW / 2} ${bottom - h + 22} q ${neckW / 2} 10 ${neckW} 0" stroke="#8a6a3a" stroke-width="3" fill="none"/>
    <rect x="${x0 + 18}" y="${shoulder + 44}" width="${w - 36}" height="88" rx="8" fill="#f3e7cc" stroke="#c9ac78" stroke-width="2"/>${leaf(cx - 16, shoulder + 88, 0.62, -20, "#2f5b3b")}`;
    const dish = `<g>${shadow(290, TABLE + 112, 74, 10, 0.2)}<ellipse cx="290" cy="${TABLE + 96}" rx="72" ry="20" fill="#e9e1d2"/><ellipse cx="290" cy="${TABLE + 94}" rx="56" ry="13" fill="${oil}"/><ellipse cx="272" cy="${TABLE + 90}" rx="20" ry="3" fill="#fff" opacity=".5"/><path d="M218 ${TABLE + 96} C 222 ${TABLE + 118} 358 ${TABLE + 118} 362 ${TABLE + 96}" fill="#d6ccbb"/></g>`;
    let acc = "";
    const seedPile = (col, n, r, x, y) => { let s = ""; for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()) * 46; s += grainShape(r, x + Math.cos(a) * d * 1.6, y + Math.sin(a) * d * 0.5, col, R); } return s; };
    if (src === "coconut") acc = `<g transform="translate(690 ${TABLE + 86})">${shadow(0, 30, 80, 12, 0.22)}<ellipse rx="70" ry="44" fill="#6e4a2c"/><ellipse cy="-6" rx="58" ry="32" fill="#fbf7ee"/><ellipse cy="-4" rx="44" ry="22" fill="#f1ebdc"/>${Array.from({ length: 30 }, () => `<path d="M${f(-70 + R() * 140)} ${f(20 + R() * 18)} l ${f(6 + R() * 6)} ${f(4)}" stroke="#4a2e18" stroke-width="1.4"/>`).join("")}</g>`;
    if (src === "sesame") acc = seedPile("#d9b46a", 150, "tiny", 690, TABLE + 104);
    if (src === "blacksesame") acc = seedPile("#2b2522", 150, "tiny", 690, TABLE + 104);
    if (src === "mustard") acc = seedPile("#7a4a24", 180, 3, 690, TABLE + 104) + seedPile("#c9a13a", 60, 3, 700, TABLE + 100);
    if (src === "groundnut") { for (let i = 0; i < 7; i++) { const x = 640 + R() * 110, y = TABLE + 80 + R() * 60, r = R() * 180; acc += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)})"><path d="M-22 0 C -22 -14 -8 -14 -4 -6 C 0 -14 22 -14 22 0 C 22 14 0 14 -4 6 C -8 14 -22 14 -22 0 Z" fill="#c9a06a"/><path d="M-18 -2 L 18 -2 M -18 4 L 18 4" stroke="#a37a46" stroke-width="1.2" opacity=".6"/></g>`; } }
    if (src === "sunflower") { let p = ""; for (let i = 0; i < 18; i++) p += `<ellipse cx="0" cy="-44" rx="10" ry="24" fill="#f2b81c" transform="rotate(${i * 20})"/>`; acc = `<g transform="translate(700 ${TABLE + 84}) scale(1 .62)">${p}<circle r="32" fill="#5a3a1a"/>${Array.from({ length: 40 }, () => `<circle cx="${f((R() - 0.5) * 50)}" cy="${f((R() - 0.5) * 50)}" r="2" fill="#2e1d0c"/>`).join("")}</g>`; }
    return dish + bottle + acc;
  },
};

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const only = process.argv[2];
  for (const [family, list] of Object.entries(varieties)) {
    if (only && only !== family) continue;
    mkdirSync(join(root, family), { recursive: true });
    for (const variety of list) {
      const svg = scene(variety[1], draw[family](variety, rng(variety[0])), family);
      const out = join(root, family, `${slugify(variety[0])}.webp`);
      await sharp(Buffer.from(svg)).webp({ quality: 84, effort: 6 }).toFile(out);
      if (process.env.SVG) writeFileSync(out.replace(/\.webp$/, ".svg"), svg);
      console.log(out.split("public")[1].replaceAll("\\", "/"));
    }
  }
}
