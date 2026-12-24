import * as T from "three";
import type { AnchorId, DrinkId } from "./drinks";

const TAU = Math.PI * 2;
type Random = () => number;
type RGB = [number, number, number];
const rgb = (hex: string): RGB => { const c = new T.Color(hex); return [c.r, c.g, c.b]; };
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const step = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const bell = (x: number, width: number) => Math.exp(-((x / width) ** 2));

/**
 * Every fruit is modelled in its "cut frame": the knife passes through y = 0,
 * `top` is the part above it and `bottom` the part below.
 */
export type Fruit = {
  group: T.Group;
  top: T.Group;
  bottom: T.Group;
  /** The upward-facing cut surface, used for pointer hits. */
  face: T.Mesh;
  anchors: Record<AnchorId, T.Vector3>;
  layout: { heroScale: number; heroY: number; heroRoll: number; openScale: number; lift: [x: number, y: number] };
  ripple: (x: number, z: number) => void;
  tick: (time: number) => void;
  dispose: () => void;
};

const glsl = `
float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec3 h33(vec3 p){ return vec3(h3(p), h3(p + 19.7), h3(p + 41.3)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float pores(vec3 x){ vec3 i = floor(x), f = fract(x); float d = 1.;
  for(int a=-1;a<=1;a++) for(int b=-1;b<=1;b++) for(int c=-1;c<=1;c++){ vec3 g = vec3(a,b,c); vec3 o = g + h33(i+g)*.8 - f; d = min(d, dot(o,o)); } return sqrt(d); }
vec3 cells(vec2 x){ vec2 i = floor(x), f = fract(x); float d1 = 8., d2 = 8., id = 0.;
  for(int a=-1;a<=1;a++) for(int b=-1;b<=1;b++){ vec2 g = vec2(a,b); vec3 r = h33(vec3(i+g, 3.)); vec2 o = g + r.xy*.85 - f; float d = dot(o,o);
    if(d < d1){ d2 = d1; d1 = d; id = r.z; } else d2 = min(d2, d); } return vec3(sqrt(d1), sqrt(d2), id); }`;

const bump = (height: string) => `
{ float hh = ${height}; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1);
  vec3 relief = normalize(abs(dt) * normal - sign(dt) * (dFdx(hh) * r1 + dFdy(hh) * r2));
  // Screen-space relief turns to noise edge-on, so fade it out there.
  normal = normalize(mix(normal, relief, smoothstep(.12, .6, abs(dot(normal, normalize(vViewPosition)))))); }`;

/** Skin: colour comes from the mesh, `surface` adds per-pixel tint (x) and relief (y). */
function skinMaterial(options: T.MeshPhysicalMaterialParameters, surface: string) {
  const material = new T.MeshPhysicalMaterial({ vertexColors: true, ...options });
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vP; ${glsl}\nvec2 surfaceAt(vec3 p){ ${surface} }`)
      .replace("#include <color_fragment>", "#include <color_fragment>\nvec2 sk = surfaceAt(vP); diffuseColor.rgb *= sk.x;")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>${bump("sk.y")}`);
  };
  material.customProgramCacheKey = () => surface;
  return material;
}

/** Wet cut surface. `flesh` returns colour (rgb) and relief (a); touching it sends ripples through the juice. */
function cutMaterial(flesh: string, clock: { value: number }, ripples: T.Vector3[]) {
  const material = new T.MeshPhysicalMaterial({ roughness: .42, clearcoat: .5, clearcoatRoughness: .14, side: T.DoubleSide });
  material.onBeforeCompile = shader => {
    shader.uniforms.uTime = clock; shader.uniforms.uRipples = { value: ripples };
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 place; varying vec2 vC; varying vec3 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvC = place; vP = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec2 vC; varying vec3 vP; uniform float uTime; uniform vec3 uRipples[5]; ${glsl}
float pool(vec2 p){ float h = 0.; for(int i = 0; i < 5; i++){ float age = uTime - uRipples[i].z; if(age < 0. || age > 3.) continue;
  float d = distance(p, uRipples[i].xy), w = d - age * .5; h += sin(w * 36.) * .013 * exp(-age * 1.4) * exp(-pow(w * 5., 2.)); } return h; }
vec4 fleshAt(vec2 c, vec3 p){ ${flesh} }`)
      .replace("#include <color_fragment>", "#include <color_fragment>\nvec4 fl = fleshAt(vC, vP); diffuseColor.rgb = fl.rgb;")
      // Wet flesh lets light through, so its shaded side never goes fully dark.
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += fl.rgb * .16;")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>${bump("(fl.a + pool(vP.xz)) * (gl_FrontFacing ? 1. : -1.)")}`);
  };
  material.customProgramCacheKey = () => flesh;
  return material;
}

/** Closed skin built once, then indexed as two halves so shading runs unbroken across the cut. */
function splitSkin(columns: number, rows: number, split: "rows" | "columns", surface: (u: number, v: number, p: T.Vector3) => RGB) {
  const width = columns + 1, position = new Float32Array(width * (rows + 1) * 3), colour = new Float32Array(position.length), p = new T.Vector3();
  for (let j = 0, k = 0; j <= rows; j++) for (let i = 0; i <= columns; i++, k += 3) { const tone = surface(i === columns ? 0 : i / columns, j / rows, p); p.toArray(position, k); colour.set(tone, k); }
  const halves: [number[], number[]] = [[], []];
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    const a = j * width + i, b = a + width;
    halves[(split === "rows" ? j < rows / 2 : i < columns / 2) ? 0 : 1].push(a, b, a + 1, b, b + 1, a + 1);
  }
  const whole = new T.BufferGeometry(), place = new T.BufferAttribute(position, 3);
  whole.setAttribute("position", place); whole.setIndex(halves[0].concat(halves[1])); whole.computeVertexNormals();
  const normal = whole.attributes.normal as T.BufferAttribute, n = new T.Vector3(), m = new T.Vector3();
  const middle = Math.floor(rows / 2) * width + Math.floor(columns / 8);
  const outward = n.fromBufferAttribute(normal, middle).dot(p.fromBufferAttribute(place, middle)) > 0;
  for (let j = 0; j <= rows; j++) {
    const a = j * width, b = a + columns;
    n.fromBufferAttribute(normal, a).add(m.fromBufferAttribute(normal, b)).normalize(); normal.setXYZ(a, n.x, n.y, n.z); normal.setXYZ(b, n.x, n.y, n.z);
  }
  if (!outward) for (let i = 0; i < normal.count; i++) normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
  const tones = new T.BufferAttribute(colour, 3);
  return halves.map(index => {
    if (!outward) for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", place); geometry.setAttribute("normal", normal); geometry.setAttribute("color", tones); geometry.setIndex(index);
    return geometry;
  }) as [T.BufferGeometry, T.BufferGeometry];
}

/** Flat cut surface facing up. `place` carries the coordinates each flesh shader wants. */
function cutFace(columns: number, rows: number, at: (u: number, v: number, p: T.Vector3) => [number, number]) {
  const position: number[] = [], place: number[] = [], index: number[] = [], p = new T.Vector3();
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
    place.push(...at(i / columns, j / rows, p)); position.push(p.x, 0, p.z);
    if (i < columns && j < rows) { const a = j * (columns + 1) + i, b = a + columns + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3)); geometry.setAttribute("place", new T.Float32BufferAttribute(place, 2));
  // Winding depends on the parameterisation, so check one triangle and flip if it faces down.
  const middle = Math.floor(index.length / 12) * 6;
  const t = index.slice(middle, middle + 3).map(i => new T.Vector3(position[i * 3], 0, position[i * 3 + 2]));
  if (t[1].sub(t[0]).cross(t[2].sub(t[0])).y < 0) for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  geometry.setIndex(index);
  geometry.setAttribute("normal", new T.Float32BufferAttribute(position.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  return geometry;
}

type Blade = { from: T.Vector3; along: T.Vector3; face: T.Vector3; length: number; width: number; curl: number; fold: number; base: RGB; tip: RGB; round?: number };

/** Leaves and bracts: tapered, folded strips that curl back over their length. */
function foliage(blades: Blade[], segments: number) {
  const position: number[] = [], colour: number[] = [], index: number[] = [];
  const side = new T.Vector3(), out = new T.Vector3(), p = new T.Vector3(), spine = new T.Vector3(), direction = new T.Vector3();
  for (const blade of blades) {
    const start = position.length / 3;
    side.crossVectors(blade.along, blade.face).normalize(); spine.copy(blade.from);
    for (let s = 0; s <= segments; s++) {
      const t = s / segments, angle = blade.curl * t;
      direction.copy(blade.along).multiplyScalar(Math.cos(angle)).addScaledVector(blade.face, Math.sin(angle));
      out.copy(blade.face).multiplyScalar(Math.cos(angle)).addScaledVector(blade.along, -Math.sin(angle));
      if (s) spine.addScaledVector(direction, blade.length / segments);
      const w = blade.width * (blade.round ? Math.sin(Math.PI * Math.min(t * .97 + .03, 1)) ** blade.round : (1 - t ** 1.7) * (.7 + .5 * Math.sin(Math.PI * Math.min(t * 1.5, 1))));
      for (let c = -2; c <= 2; c++) {
        const x = c / 2; p.copy(spine).addScaledVector(side, x * w).addScaledVector(out, -Math.abs(x) * w * blade.fold);
        position.push(p.x, p.y, p.z);
        const tone = mix(blade.base, blade.tip, t), rib = c === 0 ? 1.28 : Math.abs(c) === 2 ? .82 : 1; colour.push(tone[0] * rib, tone[1] * rib, tone[2] * rib);
        if (s < segments && c < 2) { const a = start + s * 5 + c + 2; index.push(a, a + 1, a + 5, a + 5, a + 1, a + 6); }
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3)); geometry.setAttribute("color", new T.Float32BufferAttribute(colour, 3));
  geometry.setIndex(index); geometry.computeVertexNormals();
  return geometry;
}

const leafMaterial = () => new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, clearcoat: .25, clearcoatRoughness: .4, side: T.DoubleSide });

function assemble(options: { skin: [T.BufferGeometry, T.BufferGeometry]; skinMaterial: T.Material; face: T.BufferGeometry; flesh: string; anchors: Fruit["anchors"]; layout: Fruit["layout"]; extras: (add: (half: "top" | "bottom", object: T.Mesh) => void) => void }): Fruit {
  const top = new T.Group(), bottom = new T.Group(), group = new T.Group(); group.add(top, bottom);
  const clock = { value: 0 }, ripples = Array.from({ length: 5 }, () => new T.Vector3(0, 0, -100));
  const cut = cutMaterial(options.flesh, clock, ripples), face = new T.Mesh(options.face, cut);
  top.add(new T.Mesh(options.skin[0], options.skinMaterial), new T.Mesh(options.face, cut)); bottom.add(new T.Mesh(options.skin[1], options.skinMaterial), face);
  options.extras((half, object) => (half === "top" ? top : bottom).add(object));
  group.traverse(node => { if (node instanceof T.Mesh) { node.castShadow = true; node.receiveShadow = true; } });
  let next = 0;
  return {
    group, top, bottom, face, anchors: options.anchors, layout: options.layout,
    tick(time) { clock.value = time; },
    ripple(x, z) { ripples[next].set(x, z, clock.value); next = (next + 1) % ripples.length; },
    dispose() {
      const seen = new Set<{ dispose: () => void }>();
      group.traverse(node => { if (node instanceof T.Mesh) { seen.add(node.geometry); seen.add(node.material); if (node instanceof T.InstancedMesh) seen.add(node); } });
      seen.forEach(item => item.dispose());
    },
  };
}

function orange(high: boolean, random: Random): Fruit {
  const place = (u: number, v: number, p: T.Vector3) => {
    const theta = v * Math.PI, a = u * TAU, s = Math.sin(theta), c = Math.cos(theta);
    const r = 1 - .075 * bell(theta, .2) - .04 * bell(Math.PI - theta, .13) + .008 * Math.sin(a * 3 + 1) * s + .006 * Math.sin(a * 5) * s;
    return p.set(r * s * Math.cos(a), r * c * .95, r * s * Math.sin(a));
  };
  const deep = rgb("#f06a00"), light = rgb("#ff8f12"), crown = rgb("#b98a1c");
  const skin = splitSkin(high ? 160 : 96, high ? 120 : 72, "rows", (u, v, p) => { place(u, v, p); return mix(mix(deep, light, .5 + .5 * Math.sin(p.x * 2.4 + p.y * 3.1 + p.z * 1.7)), crown, .75 * bell(v * Math.PI, .16)); });
  const face = cutFace(high ? 160 : 96, 6, (u, v, p) => { place(u % 1, .5, p).multiplyScalar(v); return [u, v]; });
  const flesh = `
    float r = c.y, a = c.x * 10. + (n3(vec3(p.xz * 2.2, 1.)) - .5) * .22, f = fract(a) - .5, id = mod(floor(a), 10.);
    float wall = (.5 - abs(f)) * .628 * r - .011, rim = .872 - r + (n3(vec3(p.xz * 5., id)) - .5) * .02, heart = r - .1;
    float k = .05, e = -k * log(exp(-wall / k * 1.6) + exp(-rim / k) + exp(-heart / k)) ; float seg = smoothstep(-.03, -.012, e);
    vec3 v = cells(vec2(r * 6.5 + id * 3.1, f * mix(5., 11., r) + id * 7.)); float sac = smoothstep(.0, .22, v.y - v.x);
    vec3 pulp = mix(vec3(.9,.245,.004), vec3(1.,.47,.03), v.z * .7 + .3 * n3(p * 9.)); pulp = mix(pulp * 1.12 + vec3(.03,.06,.01), pulp, sac);
    vec3 pith = mix(vec3(1.,.77,.45), vec3(1.,.86,.62), n3(p * 14.)); vec3 peel = vec3(.94,.24,.002);
    vec3 o = mix(pith, pulp, seg); o = mix(o, peel, smoothstep(.945, .962, r));
    return vec4(o, seg * (.006 + sac * .009));`;
  return assemble({
    skin, face, flesh,
    skinMaterial: skinMaterial({ roughness: .42, clearcoat: .35, clearcoatRoughness: .35 }, "float d = pores(p * 21.); float dip = smoothstep(.05, .42, d); return vec2(.8 + .2 * dip + (n3(p * 3.) - .5) * .1, dip * .011 + n3(p * 60.) * .003);"),
    anchors: { skin: new T.Vector3(-.93, -.28, .2), flesh: new T.Vector3(.66, 0, .1), core: new T.Vector3(0, 0, .02) },
    layout: { heroScale: 1.55, heroY: -.05, heroRoll: -.32, openScale: 1.5, lift: [1.75, .5] },
    extras(add) {
      const greens = leafMaterial(), up = new T.Vector3(0, 1, 0), blades: Blade[] = [];
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3, along = new T.Vector3(Math.cos(a), .16, Math.sin(a)).normalize(); blades.push({ from: new T.Vector3(0, .885, 0), along, face: up, length: .13, width: .05, curl: .3, fold: .1, base: rgb("#6f8a35"), tip: rgb("#4b6424") }); }
      const leaf = new T.Vector3(.8, .55, .35).normalize();
      blades.push({ from: new T.Vector3(.02, 1.03, 0), along: leaf, face: new T.Vector3(-.5, .8, 0).normalize(), length: 1, width: .25, curl: -.95, fold: .3, base: rgb("#2f6b22"), tip: rgb("#478a2c"), round: .8 });
      add("top", new T.Mesh(foliage(blades, 16), greens));
      const stem = new T.Mesh(new T.CylinderGeometry(.026, .04, .19, 12), new T.MeshStandardMaterial({ color: "#6a6330", roughness: .8 })); stem.position.y = .96; stem.rotation.z = random() * .1; add("top", stem);
    },
  });
}

function pineapple(high: boolean, random: Random): Fruit {
  // Two crossing spirals (8 one way, 13 the other), as on the real fruit. Both are whole numbers so the pattern closes.
  const s1 = 1.9, s2 = 1.52, half = 1.3;
  const eye = (a: number, y: number) => { const u = 8 * a + s1 * y, v = -13 * a + s2 * y, f = Math.abs((u - Math.floor(u)) * 2 - 1), g = Math.abs((v - Math.floor(v)) * 2 - 1); return { ridge: (1 - f ** 3.2) * (1 - g ** 3.2), centre: Math.exp(-(f * f + g * g) * 7) }; };
  const profile = (v: number) => { const c = Math.cos(v * Math.PI), y = half * Math.sign(c) * Math.abs(c) ** .88; return { y, r: .95 * Math.sin(Math.max(v * Math.PI, 0)) ** .6 * (1 - .05 * y) }; };
  const groove = rgb("#4c4a1c"), gold = rgb("#e2951d"), green = rgb("#8d8c2b"), scar = rgb("#8a4d16");
  const surface = (u: number, v: number, p: T.Vector3): RGB => {
    const { y, r } = profile(v), pattern = eye(u, y), swell = Math.min(r * 2, 1), radius = r + (pattern.ridge * .1 - .06 + pattern.centre * .025) * swell;
    p.set(Math.max(radius, 0) * Math.cos(u * TAU), y, Math.max(radius, 0) * Math.sin(u * TAU));
    return mix(mix(groove, mix(gold, green, step(-.5, 1.25, y) * .85), step(.02, .42, pattern.ridge)), scar, pattern.centre * .7);
  };
  const skin = splitSkin(high ? 440 : 240, high ? 260 : 140, "rows", surface);
  const face = cutFace(high ? 220 : 120, 6, (u, v, p) => { surface(u % 1, .5, p); p.multiplyScalar(v); return [u, v]; });
  const flesh = `
    float r = c.y, a = c.x * 6.28318, w = n3(p * 3.) - .5; float fibre = n3(vec3(cos(a) * 34., sin(a) * 34., r * 5.)), fine = n3(vec3(cos(a) * 90., sin(a) * 90., r * 11.));
    vec3 o = mix(vec3(1.,.56,.045), vec3(1.,.74,.16), fibre * .7 + fine * .3);
    float cell = c.x * 13. + r * .9, f = abs(fract(cell) - .5), slit = smoothstep(.13, .03, f) * smoothstep(.56, .68, r) * smoothstep(.88, .8, r); o = mix(o, vec3(.86,.36,.015), slit * .75);
    float inner = c.x * 8. - r * .7, slit2 = smoothstep(.09, .02, abs(fract(inner) - .5)) * smoothstep(.4, .48, r) * smoothstep(.62, .55, r); o = mix(o, vec3(.93,.46,.03), slit2 * .5);
    float core = smoothstep(.3, .24, r + w * .05); o = mix(o, mix(vec3(1.,.8,.33), vec3(1.,.88,.5), fine), core); o = mix(o, vec3(1.,.66,.1), smoothstep(.035, .0, abs(r - .28 + w * .05)) * .4);
    float edge = smoothstep(.885, .915, r + w * .03); o = mix(o, vec3(.93,.72,.27), edge); o = mix(o, vec3(.2,.13,.03), smoothstep(.955, .975, r));
    return vec4(o, (fibre * .6 + fine * .4) * .016 * (1. - core * .6) - slit * .012);`;
  return assemble({
    skin, face, flesh,
    skinMaterial: skinMaterial({ roughness: .62, clearcoat: .18, clearcoatRoughness: .5 }, "float a = n3(p * 9.), b = n3(p * 34.), d = n3(p * 80.); return vec2(.72 + .34 * a + .2 * b, a * .008 + b * .01 + d * .003);"),
    anchors: { skin: new T.Vector3(-.93, -.45, .2), flesh: new T.Vector3(.6, 0, .45), core: new T.Vector3(0, 0, .04) },
    layout: { heroScale: 1.04, heroY: -.62, heroRoll: -.2, openScale: 1.4, lift: [1.95, .5] },
    extras(add) {
      const bracts: { top: Blade[]; bottom: Blade[] } = { top: [], bottom: [] }, base = new T.Vector3(), above = new T.Vector3(), out = new T.Vector3();
      for (let i = -12; i < 24; i++) for (let j = -24; j < 12; j++) {
        const u = i + .5, v = j + .5, y = (13 * u + 8 * v) / (13 * s1 + 8 * s2), a = (u - s1 * y) / 8;
        if (a < 0 || a >= 1 || Math.abs(y) > half * .93 || Math.abs(y) < .06) continue;
        const c = Math.sign(y) * (Math.abs(y) / half) ** (1 / .88), row = Math.acos(c) / Math.PI;
        surface(a, row, base); surface(a, Math.max(row - .02, 0), above);
        out.set(Math.cos(a * TAU), y * .25, Math.sin(a * TAU)).normalize();
        const along = above.sub(base).normalize().addScaledVector(out, .12).normalize();
        const facing = out.clone().addScaledVector(along, -out.dot(along)).normalize();
        bracts[y > 0 ? "top" : "bottom"].push({ from: base.clone().addScaledVector(out, -.012), along: along.clone(), face: facing, length: .15 + random() * .05, width: .055, curl: .5 + random() * .3, fold: .35, base: rgb("#a5752c"), tip: rgb("#d9c08a") });
      }
      const greens = leafMaterial(); greens.roughness = .58;
      add("top", new T.Mesh(foliage(bracts.top, 5), greens)); add("bottom", new T.Mesh(foliage(bracts.bottom, 5), greens));
      const count = high ? 78 : 52, crown: Blade[] = [];
      for (let i = 0; i < count; i++) {
        const t = i / count, a = i * 2.39996, lean = 1.12 - t * 1.02 + (random() - .5) * .12, spread = .26 * (1 - t) + .02;
        const radial = new T.Vector3(Math.cos(a), 0, Math.sin(a)), along = radial.clone().multiplyScalar(Math.sin(lean)).setY(Math.cos(lean)).normalize();
        const facing = radial.clone().multiplyScalar(Math.cos(lean)).setY(-Math.sin(lean)).normalize();
        const length = .55 + .75 * Math.sin(Math.PI * Math.min(.18 + t * .62, 1)) + random() * .16;
        crown.push({ from: radial.multiplyScalar(spread).setY(half - .07 + t * .26), along, face: facing, length, width: .085 + .035 * (1 - t), curl: .75 * (1 - t * .7) + random() * .25, fold: -.55, base: mix(rgb("#9fae62"), rgb("#4c7a35"), Math.min(t * 3, 1)), tip: mix(rgb("#2f6338"), rgb("#6f8f4a"), random() * .7) });
      }
      add("top", new T.Mesh(foliage(crown, high ? 12 : 8), greens));
    },
  });
}

function strawberry(high: boolean, random: Random): Fruit {
  // The stem runs along X, so the knife (y = 0) cuts it lengthwise and shows the pale heart.
  const body = (theta: number, a: number, p: T.Vector3) => {
    const c = Math.cos(theta), s = Math.sin(theta), r = .97 * s ** .92 * (1 - .24 * Math.max(-c, 0) ** 1.2) * (1 + .015 * Math.sin(a * 3 + 2));
    return p.set((c > 0 ? c * .84 : c * 1.42) - .17 * bell(theta, .36) + .1, r * Math.sin(a) * .93, r * Math.cos(a));
  };
  const count = 190, seeds: { p: T.Vector3; out: T.Vector3; along: T.Vector3; size: number }[] = [];
  const q = new T.Vector3(), w = new T.Vector3();
  for (let i = 0; i < count; i++) {
    const theta = Math.acos(1 - 2 * (i + .5) / count), a = i * 2.39996 % TAU, p = body(theta, a, new T.Vector3());
    if (theta < .4 || Math.abs(p.y) < .075) continue;
    const along = body(theta + .01, a, q).clone().sub(p).normalize(), around = body(theta, a + .01, w).clone().sub(p).normalize();
    const out = around.cross(along).normalize(); if (out.dot(p) < 0) out.negate();
    seeds.push({ p, out, along, size: .8 + random() * .3 - .25 * step(2.4, 3.1, theta) });
  }
  const red = rgb("#cf0c18"), dark = rgb("#8f0410"), pale = rgb("#f0a28a");
  const skin = splitSkin(high ? 300 : 180, high ? 190 : 110, "columns", (u, v, p) => {
    body(v * Math.PI, u * TAU, p); let dip = 0, away = q.set(0, 0, 0);
    for (const seed of seeds) { const dx = p.x - seed.p.x; if (dx > .17 || dx < -.17) continue; const d = seed.p.distanceToSquared(p); if (d < .028) { const depth = Math.exp(-d / .0042); if (depth > dip) { dip = depth; away = seed.out; } } }
    p.addScaledVector(away, -.042 * dip);
    return mix(mix(red, dark, dip * .75), pale, .8 * bell(v * Math.PI, .3));
  });
  const face = cutFace(48, high ? 120 : 80, (u, v, p) => { body(v * Math.PI, 0, p); p.y = 0; p.z *= (u * 2 - 1) * .992; return [v, u * 2 - 1]; });
  const flesh = `
    float s = c.x, t = c.y, w = n3(p * 4.) - .5; vec2 q = vec2(p.x + .02, p.z); float d = length(q * vec2(.72, 1.25)) + w * .06; float a = atan(q.y, q.x);
    float width = sin(clamp(s, 0., 1.) * 3.14159), edge = min((1. - abs(t)) * width * .95, min(s, 1. - s) * 3.);
    vec3 o = mix(vec3(.96,.33,.22), vec3(.84,.06,.045), smoothstep(.2, .85, d)); o = mix(vec3(.62,.006,.012), o, smoothstep(.0, .13, edge));
    float veins = pow(abs(cos(a * 9. + w * 3.)), 26.) * smoothstep(.22, .34, d) * smoothstep(.05, .2, edge); o = mix(o, vec3(1.,.66,.52), veins * .55);
    float heart = smoothstep(.36, .2, d); o = mix(o, vec3(1.,.73,.6), heart); float hollow = smoothstep(.085, .05, length(q * vec2(.34, 1.3)) + w * .03); o = mix(o, vec3(.9,.42,.33), hollow);
    o *= .92 + .16 * n3(p * 38.); return vec4(o, n3(p * 30.) * .006 + veins * .006 - hollow * .03);`;
  return assemble({
    skin, face, flesh,
    skinMaterial: skinMaterial({ roughness: .3, clearcoat: .75, clearcoatRoughness: .16 }, "return vec2(.9 + .2 * n3(p * 6.), n3(p * 24.) * .004);"),
    anchors: { skin: new T.Vector3(-.98, -.2, .32), flesh: new T.Vector3(.5, 0, .5), core: new T.Vector3(-.05, 0, .05) },
    layout: { heroScale: 1.55, heroY: -.05, heroRoll: Math.PI / 2 - .34, openScale: 1.5, lift: [1.8, .5] },
    extras(add) {
      const pip = new T.SphereGeometry(1, 12, 8), pipMaterial = new T.MeshPhysicalMaterial({ color: "#e8b84e", roughness: .42, clearcoat: .4 }), basis = new T.Matrix4(), turn = new T.Quaternion(), side = new T.Vector3(), matrix = new T.Matrix4();
      (["top", "bottom"] as const).forEach(name => {
        const mine = seeds.filter(seed => seed.p.y > 0 === (name === "top")), mesh = new T.InstancedMesh(pip, pipMaterial, mine.length);
        mine.forEach((seed, i) => { basis.makeBasis(side.crossVectors(seed.along, seed.out).normalize(), seed.along, seed.out); turn.setFromRotationMatrix(basis); mesh.setMatrixAt(i, matrix.compose(q.copy(seed.p).addScaledVector(seed.out, -.026), turn, w.set(.021, .036, .017).multiplyScalar(seed.size))); });
        add(name, mesh);
      });
      const blades: { top: Blade[]; bottom: Blade[] } = { top: [], bottom: [] }, axis = new T.Vector3(1, 0, 0);
      for (let i = 0; i < 14; i++) {
        const a = (i + .5) / 14 * TAU, radial = new T.Vector3(0, Math.sin(a), Math.cos(a)), long = i % 2 === 0;
        blades[radial.y > 0 ? "top" : "bottom"].push({ from: radial.clone().multiplyScalar(.05).setX(.79), along: radial.clone().addScaledVector(axis, long ? .42 : .75).normalize(), face: axis.clone().addScaledVector(radial, long ? -.42 : -.75).normalize(), length: (long ? .72 : .5) + random() * .1, width: long ? .15 : .11, curl: (long ? -.75 : .35) + random() * .3, fold: .3, base: rgb("#5f9437"), tip: rgb("#2f6a24"), round: .7 });
      }
      const greens = leafMaterial();
      add("top", new T.Mesh(foliage(blades.top, 12), greens)); add("bottom", new T.Mesh(foliage(blades.bottom, 12), greens));
      const curve = new T.CatmullRomCurve3([new T.Vector3(.74, .03, 0), new T.Vector3(1, .05, .01), new T.Vector3(1.2, .12, .05), new T.Vector3(1.36, .24, .08)]);
      add("top", new T.Mesh(new T.TubeGeometry(curve, 20, .032, 10), new T.MeshStandardMaterial({ color: "#7c9a45", roughness: .6 })));
    },
  });
}

export function createFruit(id: DrinkId, high: boolean, random: Random): Fruit {
  return { orange, pineapple, strawberry }[id](high, random);
}
