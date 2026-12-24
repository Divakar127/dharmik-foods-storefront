import * as T from "three";
import { dripGLSL, fieldGLSL, neckDepth } from "./drip";

/** Honey is drawn by working out how far light travels through it, so thin parts glow and thick parts go dark. All lengths in mm. */

/** Floor and highest level of the honey, and where the paper sits, measured from the base of the jar. */
export const honeyFloor = 12, fullLevel = 62.5, paperBottom = 13.5, paperRadius = 34.15;

/** How strongly each colour is absorbed. Seen through `swatchDepth` of honey it matches the catalogue swatch; the mildest honeys are the clearest. */
export function absorption(swatch: string, strength: number) {
  const swatchDepth = strength === 1 ? 92 : strength === 2 ? 68 : 48;
  const colour = new T.Color(swatch), per = (value: number) => -Math.log(Math.max(value, .002)) / swatchDepth;
  return new T.Vector3(per(colour.r), per(colour.g), per(colour.b));
}

export function honeyUniforms() {
  return {
    uSigma: { value: new T.Vector3() }, uLight: { value: new T.Color("#fff") }, uGlow: { value: 0 }, uTime: { value: 0 },
    /** Fill level, how far the paper is on, whether honey is landing, and the slow lean of the surface. */
    uLevel: { value: fullLevel }, uPaper: { value: 0 }, uPour: { value: 0 }, uTilt: { value: new T.Vector2() },
    /** Page colour seen through clear glass, whether the lid is on, how full the jar is (0 to 1), and the thread inside the jar: top, unused, radius, on or off. */
    uPage: { value: new T.Color("#fff") }, uLid: { value: 0 }, uFull: { value: 0 }, uThread: { value: new T.Vector4() },
    /** How long a ray may be followed through the jar. */
    uSteps: { value: 72 },
    /** One hanging thread: where it starts and ends, how wide it is, and how it swings behind the dipper. */
    uTop: { value: 0 }, uEnd: { value: -100 }, uWidth: { value: 1 }, uBulb: { value: 0 }, uLoose: { value: 0 }, uSway: { value: new T.Vector2() },
  };
}
export type HoneyUniforms = ReturnType<typeof honeyUniforms>;

const f = (value: number) => value.toFixed(4);
const coilTurn = 8.5, coilRadius = 2.9, coilHeight = 5, coilTurns = 3.6;

const vertexHead = `
varying vec3 vP; varying vec3 vEye; varying vec3 vNl; varying mat3 vRot; varying float vThick;
uniform float uTime, uLevel, uPour, uTop, uEnd, uWidth, uBulb, uLoose; uniform vec2 uTilt, uSway;`;
const eye = "vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; vRot = mat3(modelMatrix);";
const threadGLSL = `${dripGLSL}
vec2 around(float a){ return vec2(cos(a), sin(a)); }
/** Centre line and radius. From 0 to .5 the thread falls; from .5 to 1 it lies down in the coil it has just made. */
vec4 rope(float s){
  float land = uPour, phase = uTime * ${f(coilTurn)}, contact = uEnd + land * ${f(coilHeight)};
  float fall = min(s / mix(1., .5, land), 1.); fall = 1. - pow(1. - fall, mix(1.6, 1.25, land));
  float y = mix(uTop, contact, fall), depth = -y, low = y - contact, down = max(depth - ${f(neckDepth - 3)}, 0.);
  // Time since this bit of honey left the dipper. Swells keep their honey, so they stretch as they speed up.
  float born = uTime - (sqrt(196. + 440. * max(depth, 0.)) - 14.) / 220.;
  float width = mix(1., uWidth, smoothstep(12., 38., depth)), beat = mod(born, 2.6) - 1.3, swell = 1. + smoothstep(16., 60., depth) * (.13 * sin(born * 9.) + .09 * sin(born * 15.3 + 2.));
  float r = max(dripR(depth), 1.1) * swell * width + smoothstep(22., 44., depth) * 1.15 * exp(-beat * beat / .0032) * width;
  r *= mix(1., smoothstep(-.4, 9., uTop - y), uLoose);
  // Surface tension gathers the free end into a teardrop, joined to its thread by a long smooth shoulder.
  if (uBulb > .01) {
    float b = uBulb, up = max(low - b, 0.) / (b * 1.7), bead = b * exp(-.5 * up * up) * mix(smoothstep(0., 5.5, uTop - y), 1., uLoose), body = pow(r * r * r + bead * bead * bead, .33333);
    float k = clamp(low / b, 0., 1.); r = body * sqrt(k * (2. - k));
  }
  vec2 swing = uSway * pow(down / 70., 1.6) * mix(1., smoothstep(0., 34., low), land);
  vec2 c = swing + around(phase - low * .1) * ${f(coilRadius)} * exp(-low / 5.) * land;
  if (s > .5 && land > .01) {
    float age = (s - .5) * 2. * ${f(coilTurns)}, a = age * 6.28318, k = age / ${f(coilTurns)};
    c = around(phase - a) * ${f(coilRadius)} * (1. + .3 * age); y = uEnd + land * ${f(coilHeight)} * (pow(1. - k, 1.15) - .55 * k * k);
    r = mix(r, 1.5, smoothstep(0., .8, age)) * (1. + .1 * k); return vec4(c.x, y, c.y, r * land + .02);
  }
  return vec4(c.x, y, c.y, max(r, .02));
}
vec3 frameOut(float s){
  float low = rope(s).y - uEnd - uPour * ${f(coilHeight)}, a = uTime * ${f(coilTurn)} - max(low, 0.) * .1;
  if (s > .5 && uPour > .01) a = uTime * ${f(coilTurn)} - (s - .5) * 2. * ${f(coilTurns)} * 6.28318;
  vec2 o = around(a); return vec3(o.x, 0., o.y);
}
vec3 skin(float s, float side){
  vec4 c = rope(s); vec3 tangent = normalize(rope(min(s + .002, 1.)).xyz - rope(max(s - .002, 0.)).xyz + vec3(0., -1e-5, 0.)), o = frameOut(s);
  o = normalize(o - tangent * dot(o, tangent)); return c.xyz + (o * cos(side) + cross(tangent, o) * sin(side)) * c.w;
}`;
/** The honey surface inside the jar: a soft mound that still remembers the coils that sank into it, and the thread feeding it. */
export const coilGLSL = `
float pool(vec2 p){
  float r = length(p), a = atan(p.y, p.x), phase = uTime * ${f(coilTurn)};
  float mound = 3.1 * exp(-r * r / 46.) + .8 * exp(-r * r / 260.);
  float rings = .42 * sin(r * 2.1 + a - phase) * exp(-r / 6.5) * smoothstep(1.5, 4., r) + .16 * sin(r * .8 - uTime * 2.4) * exp(-r / 13.);
  return uPour * (mound + rings) + dot(uTilt, p);
}
vec2 coil(float low){ float a = uTime * ${f(coilTurn)} - low * .1; return vec2(cos(a), sin(a)) * ${f(coilRadius)} * exp(-max(low, 0.) / 5.) * uPour; }`;

const kinds = {
  coat: { head: fieldGLSL, normal: "", shape: "for (int i = 0; i < 2; i++) { vec3 g = honeyG(transformed, uTime); transformed -= clamp(honeyF(transformed, uTime) / max(length(g), .3), -1.2, 1.2) * normalize(g); } vThick = 0.; vP = transformed;" },
  thread: {
    head: threadGLSL, shape: "transformed = skin(position.y, position.x); vThick = rope(position.y).w * (1. + 2.4 * uPour * smoothstep(.42, .8, position.y)); vP = transformed;",
    normal: `float s = position.y; vec3 along = skin(min(s + .0015, 1.), position.x) - skin(max(s - .0015, 0.), position.x), round = skin(s, position.x + .05) - skin(s, position.x - .05);
      objectNormal = cross(round, along); float size = length(objectNormal); objectNormal = size > 1e-7 ? objectNormal / size : vec3(0., -1., 0.);`,
  },
};

export const behindGLSL = `
/** Light arriving from behind, by direction: a soft wall, a low sun and a tall window. */
vec3 behind(vec3 w){
  // Shade leans to amber: plain darkening would turn pale honey olive.
  vec3 wall = mix(vec3(.8, .54, .29), vec3(1.06), smoothstep(-.8, .6, w.y));
  float sun = pow(max(dot(w, normalize(vec3(.3, .28, -1.))), 0.), 9.);
  wall *= mix(vec3(1.), vec3(.66, .36, .15), smoothstep(.3, .97, abs(w.x)));
  float window = smoothstep(.2, .06, abs(w.x + .62)) * smoothstep(.85, .2, abs(w.y));
  return uLight * (wall + window * .5) + vec3(1., .9, .7) * sun * (.45 + uGlow * 1.7);
}`;
const fragmentHead = `
varying vec3 vP; varying vec3 vEye; varying vec3 vNl; varying mat3 vRot; varying float vThick;
uniform vec3 uSigma, uLight; uniform vec2 uTilt; uniform float uGlow, uLevel, uPaper, uTime, uPour;
${behindGLSL}`;
const shade = {
  coat: `
  vec3 hn = honeyN(vP, uTime), hd = normalize(vP - vEye); hn = normalize(hn - hd * max(dot(hn, hd) + .16, 0.)); vec3 hr = refract(hd, hn, .672); float face = max(-dot(hn, hd), 0.);
  // Follow the bent ray until it meets wood or comes out of the honey again.
  float path = .3, wood = 0., along = 0., near = 9., reach = .3; bool clear = false;
  for (int i = 0; i < COAT_STEPS; i++) {
    vec3 q = vP + hr * reach; vec2 d = q.xy - TIP; along = dot(d, AX); float w = length(vec2(dot(d, UN), q.z)) - woodR(along); near = min(near, w);
    if (w < .02) { if (!clear) path = reach + w; wood = 1.; break; }
    if (!clear) { float h = honeyF(q, uTime); path = reach; if (h > 0.) { path = max(reach - h, .2); clear = true; } }
    // Out in the air again: there may still be wood further on, across a groove.
    reach += clear ? clamp(w * .8, .4, 5.) : clamp(w * .75, .3, 2.2);
  }
  // Rays that only just miss the wood still pick up its colour, so the edge between the two stays soft.
  wood = max(wood, exp(-max(near, 0.) / 1.6));
  float seen = 13. * (1. - exp(-path / 13.)), light = max(dot(normalize(vRot * hn), normalize(vec3(-.45, .72, .55))), 0.);
  vec3 timber = vec3(1.12, .72, .33) * uLight * (.5 + .7 * light) * mix(.55, 1., ridgeAt(along));
  vec3 honeyLight = mix(behind(normalize(vRot * hr)) * exp(-uSigma * seen * 5.6), timber * exp(-uSigma * seen * 8.5), wood);
  honeyLight *= 1. - .6 * pow(1. - face, 4.); vec3 shape = hn;`,
  thread: `
  vec3 hn = normalize(vNl), hd = normalize(vP - vEye); hn = normalize(hn - hd * max(dot(hn, hd) + .16, 0.)); vec3 hr = refract(hd, hn, .672); float face = max(-dot(hn, hd), 0.);
  float seen = 2. * vThick * sqrt(1. - (1. - face * face) * .45); seen = 13. * (1. - exp(-seen / 13.));
  vec3 honeyLight = behind(normalize(vRot * hr)) * exp(-uSigma * seen * 5.6 * (1. + .6 * smoothstep(12., 70., -vP.y))) * (1. - .6 * pow(1. - face, 4.)), shape = hn;`,
};

export function honeyMaterial(kind: keyof typeof kinds, uniforms: HoneyUniforms, fine = true) {
  const material = new T.MeshPhysicalMaterial({ color: "#000000", roughness: .05, metalness: 0, ior: 1.49, envMapIntensity: 1.25 });
  const { head, normal, shape } = kinds[kind], share = kind === "coat" ? fieldGLSL : "";
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${vertexHead}\n${head}`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\n${normal}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${shape}\nvNl = objectNormal; ${eye}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n#define COAT_STEPS ${fine ? 18 : 11}\n${fragmentHead}\n${share}`)
      // Reflections must follow the exact liquid surface, not the triangles underneath it.
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${shade[kind]}\nnormal = normalize(mat3(viewMatrix) * (vRot * shape));`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += honeyLight;");
  };
  material.customProgramCacheKey = () => `honey-${kind}-${fine}`;
  return material;
}

/** Grid for one thread: `position.x` is the angle round it, `position.y` runs from 0 at the top to 1 at the end. */
export function threadGeometry(rows: number, sides: number) {
  const position: number[] = [], normal: number[] = [], index: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= sides; i++) {
    position.push(i / sides * Math.PI * 2, j / rows, 0); normal.push(0, 0, 1);
    if (i < sides && j < rows) { const q = j * (sides + 1) + i, w = q + sides + 1; index.push(q, q + 1, w, w, q + 1, w + 1); }
  }
  const geometry = new T.BufferGeometry(); geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3)); geometry.setAttribute("normal", new T.Float32BufferAttribute(normal, 3)); geometry.setIndex(index);
  return geometry;
}
