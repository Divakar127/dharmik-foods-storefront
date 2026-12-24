/**
 * Shape of the dipper and of the honey hanging from it, in millimetres, with the drip leaving at the origin.
 * Written twice on purpose: once in TypeScript to build a starting mesh, once in GLSL so that every pixel
 * can move and shade the real surface. Keep the two in step.
 */
export const lean = .74, pitch = 4.9, headLength = 44, handleRadius = 3.9, handleLength = 150;
/** The dipper mesh carries the drip to this depth; the falling thread takes over just above it. */
export const neckDepth = 17, threadStart = 13;
export const axis = { x: Math.sin(lean), y: Math.cos(lean) };
/** Direction across the leaning axis that points most nearly down. */
const under = { x: axis.y, y: -axis.x };

const smooth = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const barrel = (y: number, half: number, power: number) => 15.5 * Math.max(0, 1 - ((y - 22) / half) ** 2) ** power;
const ridge = (y: number) => { const s = y / pitch - Math.floor(y / pitch); return smooth(.04, .2, s) * smooth(.74, .58, s); };
export const woodRadius = (y: number) => {
  if (y < -2 || y > handleLength) return 0;
  const outer = barrel(y, 24.5, .42), core = Math.max(outer - 5.4, 0), head = y < headLength ? core + (outer - core) * ridge(y) : 0;
  return Math.max(head, y > 20 ? handleRadius + 1.4 * smooth(58, 44, y) : 0);
};
/** A falling thread speeds up, so it thins as it drops. */
const dripRadius = (depth: number) => 4.7 * (1 + Math.max(depth, 0) / 5) ** -.5;
const coatRadius = (y: number, angle: number, down: number) => {
  const outer = barrel(y, 27, .5); if (outer <= 0) return 0;
  const uneven = Math.sin(angle * 2 + y * .21) * .5 + Math.sin(angle * 3 + y * .34 + 1.3) * .35 + Math.sin(angle + y * .13 + 4) * .4;
  const cling = 1.5 + .5 * uneven + 1.7 * Math.max(down, 0) - 8 * smooth(23 + uneven * 4, 38 + uneven * 4, y);
  return Math.max(outer + (-1.3 + 1.3 * (.5 - .5 * Math.cos((y / pitch + .11) * Math.PI * 2)) + cling) * smooth(0, 7, outer), 0);
};
/** Tip of the head, placed so that the lowest hanging point of the honey sits at the origin. */
export const tip = (() => {
  let low = Infinity, at = { x: 0, y: 0 };
  for (let y = -4; y < 30; y += .1) { const r = coatRadius(y, 0, 1), px = axis.x * y + under.x * r, py = axis.y * y + under.y * r; if (py < low) { low = py; at = { x: px, y: py }; } }
  return { x: -at.x, y: -at.y - .8 };
})();
const blend = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const beads = [{ along: 15, out: 15.5, size: 2.5 }, { along: 25, out: 16.4, size: 3 }].map(({ along, out, size }) => ({ x: tip.x + axis.x * along + under.x * out, y: tip.y + axis.y * along + under.y * out - 2.2, size }));

/** Below zero inside the honey. */
export function honeyField(x: number, y: number, z: number) {
  const dx = x - tip.x, dy = y - tip.y, along = dx * axis.x + dy * axis.y, across = dx * under.x + dy * under.y, radius = Math.hypot(across, z);
  // Most of the grid is empty air, well away from both the head and the drip.
  if ((radius > 24 || along < -9 || along > 48) && x * x + z * z > 200) return 6;
  let d = (radius - coatRadius(along, Math.atan2(z, across), across / Math.max(radius, .001))) * .75;
  // Close the tip: without this the field stays near zero all along the axis below it.
  const past = Math.max(-4 - along, 0); if (past > 0) d = Math.hypot(Math.max(d, 0), past) + Math.min(d, 0);
  d = blend(d, Math.max(Math.hypot(x, z) - dripRadius(-y), y - 4, -y - neckDepth), 9);
  for (const bead of beads) d = blend(d, Math.hypot(x - bead.x, (y - bead.y) / (y > bead.y ? 2.1 : 1.15), z) - bead.size, 4);
  return d;
}

const f = (value: number) => value.toFixed(5);
export const dripGLSL = `
float dripR(float depth){ return 4.7 * pow(1. + max(depth, 0.) / 5., -.5); }`;
export const fieldGLSL = `${dripGLSL}
const vec2 AX = vec2(${f(axis.x)}, ${f(axis.y)}), UN = vec2(${f(under.x)}, ${f(under.y)}), TIP = vec2(${f(tip.x)}, ${f(tip.y)});
float barrelR(float y, float h, float p){ float q = (y - 22.) / h; return 15.5 * pow(max(1. - q * q, 0.), p); }
float ridgeAt(float y){ float s = fract(y / ${f(pitch)}); return smoothstep(.04, .2, s) * (1. - smoothstep(.58, .74, s)); }
float woodR(float y){
  float outer = barrelR(y, 24.5, .42), core = max(outer - 5.4, 0.);
  float head = y < ${f(headLength)} && y > -2. ? mix(core, outer, ridgeAt(y)) : 0.;
  return max(head, y > 20. ? ${f(handleRadius)} + 1.4 * (1. - smoothstep(44., 58., y)) : 0.);
}
float joinR(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float beadR(vec3 p, vec2 c, float size){ vec2 q = p.xy - c; return length(vec3(q.x, q.y / (q.y > 0. ? 2.1 : 1.15), p.z)) - size; }
/** Same surface as honeyField(), with its swells creeping down towards the tip. */
float honeyF(vec3 p, float t){
  vec2 d = p.xy - TIP; float y = dot(d, AX), ac = dot(d, UN), r = max(length(vec2(ac, p.z)), .001), a = atan(p.z, ac);
  float uneven = sin(a * 2. + y * .21 + t * .5) * .5 + sin(a * 3. + y * .34 + 1.3 + t * .8) * .35 + sin(a + y * .13 + 4. + t * .33) * .4;
  float cling = 1.5 + .5 * uneven + 1.7 * max(ac / r, 0.) - 8. * smoothstep(23. + uneven * 4., 38. + uneven * 4., y);
  float outer = barrelR(y, 27., .5), shell = max(outer + (-1.3 + 1.3 * (.5 - .5 * cos((y / ${f(pitch)} + .11) * 6.28318)) + cling) * smoothstep(0., 7., outer), 0.);
  float body = (r - shell) * .75, past = max(-4. - y, 0.); if (past > 0.) body = length(vec2(max(body, 0.), past)) + min(body, 0.);
  float s = joinR(body, max(max(length(p.xz) - dripR(-p.y), p.y - 4.), -p.y - ${f(neckDepth)}), 9.);
  ${beads.map((bead, i) => `s = joinR(s, beadR(p, vec2(${f(bead.x)}, ${f(bead.y)} - .5 * sin(t * .6 + ${i}.)), ${f(bead.size)} + .25 * sin(t * .6 + ${i}.)), 4.);`).join("\n  ")}
  return s;
}
vec3 honeyG(vec3 p, float t){
  const vec2 e = vec2(1., -1.) * .3;
  return (e.xyy * honeyF(p + e.xyy, t) + e.yyx * honeyF(p + e.yyx, t) + e.yxy * honeyF(p + e.yxy, t) + e.xxx * honeyF(p + e.xxx, t)) / .36;
}
vec3 honeyN(vec3 p, float t){ return normalize(honeyG(p, t)); }`;
