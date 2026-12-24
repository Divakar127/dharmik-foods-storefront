import * as T from "three";
import { backWidth, frontWidth, labelHeight } from "./labels";
import { behindGLSL, coilGLSL, honeyFloor, paperBottom, paperRadius, type HoneyUniforms } from "./liquid";
import { roomGLSL } from "./studio";

/**
 * The jar is traced, not blended: every pixel follows its light through the thick wall, the heavy base, the air and the honey.
 * One function describes the glass as a solid of revolution. Millimetres, base at zero.
 */
export const glassRadius = 34, rimHeight = 80.5;
const f = (value: number) => value.toFixed(4);

const shapeGLSL = `
float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
float melt(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
/** Space inside the jar. The floor is bowled, so the corners of the base are the thickest glass. */
float hollow(vec2 q){ return melt(rbox(q - vec2(0., 38.5), vec2(30.2, ${f(38.5 - honeyFloor)}), q.y > 38.5 ? 7. : 12.), rbox(q - vec2(0., 90.), vec2(24.6, 30.), 1.), 2.5); }
/** Distances to the glass (x), the honey (y) and the inner wall (z). Worked out together, since a ray asks dozens of times. */
vec3 fields(vec3 p){
  vec2 q = vec2(length(p.xz), p.y); float cave = hollow(q);
  float d = rbox(q - vec2(0., 33.5), vec2(${f(glassRadius)}, 33.5), q.y > 33.5 ? 8. : 4.5);
  if (q.y > 58.) {
    float neck = rbox(q - vec2(0., 70.), vec2(28.1, ${f(rimHeight - 70)}), 1.5);
    if (uLid < .5 && abs(neck) < 3.) { float turn = fract((p.y - 71.) / 5.2 - atan(p.x, p.z) / 6.2831853); neck -= .8 * smoothstep(.3, .08, abs(turn - .5)) * smoothstep(70.6, 71.6, p.y) * smoothstep(78.6, 77.6, p.y); }
    d = melt(d, neck, 3.);
  }
  if (q.y < 4.) d = max(d, 62.6 - length(q + vec2(0., 60.)));
  float low = p.y - uLevel, top = low - dot(uTilt, p.xz) - .8 * smoothstep(-3.2, 0., cave), wet = top;
  if (uPour > .01) { if (abs(low) < 9.) top -= pool(p.xz) - dot(uTilt, p.xz); wet = top * .85; }
  if (uThread.w > .5) wet = min(wet, max(length(p.xz - coil(low)) - uThread.z * (1. + .5 * smoothstep(48., 80.5, p.y) + .5 * exp(-max(low, 0.) / 3.)), p.y - uThread.x) * .75);
  return vec3(max(d, -cave), max(wet, cave), cave);
}
/** Outward normal of the glass or the honey. A loop, because the shader compiler would copy four written-out calls. */
vec3 slope(vec3 p, bool liquid){
  vec3 sum = vec3(0.);
  for (int k = 0; k < 4; k++) { vec3 e = k == 0 ? vec3(1., -1., -1.) : k == 1 ? vec3(-1., -1., 1.) : k == 2 ? vec3(-1., 1., -1.) : vec3(1.), q = p + e * .04; vec3 at = fields(q); sum += e * (liquid ? at.y : at.x); }
  return normalize(sum);
}`;

/** Between the bowl and the shoulder both walls are plain cylinders, so a ray can cross in one exact step instead of creeping up on them. */
const strideGLSL = `
float stride(vec3 p, vec3 d, int medium){
  float low = medium == 0 ? max(24.2, uLevel + 5.) : 24.2, high = medium == 2 ? min(57., uLevel - 1.5) : 57.;
  if (p.y <= low || p.y >= high) return 0.;
  float a = max(dot(d.xz, d.xz), 1e-5), b = dot(p.xz, d.xz), c = dot(p.xz, p.xz), rise = ((d.y > 0. ? high : low) - p.y) / (abs(d.y) < 1e-4 ? (d.y < 0. ? -1e-4 : 1e-4) : d.y);
  if (medium == 0 && (c > 912.04 || (uThread.w > .5 && b < 0. && c - b * b / a < 36.))) return 0.;
  float inner = b * b - a * (c - 912.04), outer = b * b - a * (c - ${f(glassRadius ** 2)});
  float reach = medium != 1 || c < 912.04 ? (-b + sqrt(max(inner, 0.))) / a : b < 0. && inner > 0. ? (-b - sqrt(inner)) / a : (-b + sqrt(max(outer, 0.))) / a;
  return min(reach, rise);
}`;

/** Each heavy function is called in one place only: Windows compiles every call separately, and start-up would take many seconds. */
const traceGLSL = `
vec3 toRoom(vec3 d){ return normalize(vRot * d); }
/** What a ray meets after leaving the jar: the table, the lid, or the lit set behind. Bright field, dark cards at the sides. */
vec3 outside(vec3 p, vec3 d, float amber){
  vec3 w = toRoom(d), page = uPage + .035, lit = behind(w), table = page; float light = dot(uPage, vec3(.33)), away = 1.;
  if (d.y < -.015) {
    vec2 spot = p.xz + d.xz * max(p.y, 0.) / -d.y; float r = length(spot);
    // Honey light pooled on the table shows again in the base.
    table = page * mix(.42, 1., smoothstep(24., 62., r)) + uLight * exp(-uSigma * 24.) * .5 * uFull * exp(-dot(spot - vec2(6., 18.), spot - vec2(6., 18.)) / 900.); away = smoothstep(60., 220., r);
  }
  vec3 dark = mix(uPage * .16, uPage * 2.2 + .12, smoothstep(.12, .02, light)), set = mix(page * (1.05 + .1 * w.y), dark, smoothstep(.38, .72, abs(w.x)) * step(-.015, d.y));
  set = mix(set, room(w) * .55, smoothstep(-.35, .3, w.z)); set = mix(table, mix(set, lit * vec3(1.42, 1.3, 1.1), amber), away);
  return uLid > .5 && p.y > 66. && d.y > -.25 ? vec3(.05, .03, .02) : set;
}
vec3 trace(vec3 p, vec3 d){
  const float E = .04; int medium = 0, hits = 0, end = 0; vec3 through = vec3(1.), seen = vec3(0.); float amber = 0., paper = 0.; p -= d * .6;
  for (int i = 0; i < uSteps; i++) {
    vec3 at = fields(p); float g = at.x, h = at.y, cave = at.z, s = medium == 0 ? min(g, h) : medium == 1 ? -g : -h;
    if (s > E) {
      if (hits > 0) s = max(s, stride(p, d, medium));
      p += d * s; through *= exp(-(medium == 2 ? uSigma * (p.y > uLevel + 4. ? 5. : 1.) : medium == 1 ? vec3(.0042, .0016, .0028) : vec3(0.)) * s);
      if (medium == 0 && (hits > 0 ? dot(p.xz, p.xz) > ${f((glassRadius + 1.6) ** 2)} || p.y < -.8 || p.y > ${f(rimHeight + 1.4)} : i > 24)) { end = 1; break; }
    } else {
      hits++;
      bool liquid = medium == 2 || (medium == 0 && h < g); vec3 n = slope(p, liquid), face = medium == 0 ? n : -n; float into = -dot(face, d);
      if (into < 0.) p += face * E * 2.;
      else if (medium == 2 && cave > -.1) { medium = 1; p += n * .14; }
      // Honey bends light almost exactly as glass does, so the two join without a visible wall.
      else if (medium == 1 && abs(cave) < .1 && p.y < uLevel + .8 + dot(uTilt, p.xz)) { medium = 2; amber = 1.; p += n * .12; }
      else {
        float a = abs(atan(p.x, p.z));
        if (medium == 1 && uPaper > .5 && dot(p.xz, p.xz) > ${f((glassRadius - .7) ** 2)} && p.y > ${f(paperBottom)} && p.y < ${f(paperBottom + labelHeight)} && (a < ${f(frontWidth / 2 / paperRadius)} || 3.14159 - a < ${f(backWidth / 2 / paperRadius)})) { paper = .75 - .5 * toRoom(n).x + uGlow * .5; end = 2; break; }
        vec3 bent = refract(d, face, medium == 1 ? 1.52 : medium == 2 ? 1.49 : liquid ? .671 : .658), mirror = reflect(d, face); bool trapped = dot(bent, bent) < .01;
        if (medium == 0) { float lit = hits > 1 ? mix(.042, 1., pow(max(1. - into, 0.), 5.)) : 0.; if (lit > 0.) seen += through * lit * room(toRoom(mirror)); through *= 1. - lit; medium = liquid ? 2 : 1; if (liquid) amber = 1.; p -= face * E * 2.6; }
        else if (trapped) p += face * E * 2.6;
        else { through *= 1. - .96 * pow(1. - max(-dot(bent, face), 0.), 5.); medium = 0; p -= face * E * 2.6; }
        d = trapped ? mirror : bent;
      }
      if (max(through.r, max(through.g, through.b)) < .012) break;
    }
  }
  vec3 last = outside(p, d, amber); if (end == 0) last *= mix(vec3(.55), vec3(.95, .66, .36), amber);
  // Shade inside honey is orange, never grey-green.
  last *= mix(vec3(1.), vec3(1.06, .9, .7), amber); if (end == 2) last = uLight * mix(vec3(.55, .52, .47), vec3(.62, .46, .3), amber) * paper;
  return seen + through * last;
}`;

export function glassMaterial(uniforms: HoneyUniforms) {
  const material = new T.MeshPhysicalMaterial({ color: "#000000", roughness: .025, metalness: 0, ior: 1.52, envMapIntensity: 1.5 });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP; varying vec3 vEye; varying vec3 vNl; varying mat3 vRot;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position; vNl = objectNormal; vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; vRot = mat3(modelMatrix);");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vP; varying vec3 vEye; varying vec3 vNl; varying mat3 vRot;
        uniform vec3 uSigma, uLight, uPage; uniform vec4 uThread; uniform int uSteps; uniform vec2 uTilt; uniform float uGlow, uLevel, uPaper, uTime, uPour, uLid, uFull;\n${roomGLSL}\n${behindGLSL}\n${coilGLSL}\n${shapeGLSL}\n${strideGLSL}\n${traceGLSL}`)
      // Poured glass is never perfectly flat: a slow ripple keeps the reflections from looking computed.
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        float swirl = atan(vP.x, vP.z); vec3 ripple = vec3(sin(vP.y * .21 + swirl * 3.), sin(vP.y * .33 + swirl * 2.) * .6, cos(vP.y * .17 - swirl * 4.)) * .008; normal = normalize(normal + mat3(viewMatrix) * (vRot * ripple) / length(vRot[0]));`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        vec3 inside = trace(vP, normalize(vP - vEye));
        totalEmissiveRadiance += inside * (1. - .9 * pow(1. - abs(dot(normalize(vNl), normalize(vP - vEye))), 5.));`);
  };
  material.customProgramCacheKey = () => "honey-glass";
  return material;
}

/** Skin of the jar, closed over the mouth so that rays can also enter from above. */
export function glassGeometry(segments: number, steps: number) {
  const quarter = Math.PI / 2, arc = (cx: number, cy: number, r: number, from: number, to: number, count: number) => Array.from({ length: count + 1 }, (_, i) => { const a = from + (to - from) * i / count; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const profile = [[0, 0], ...arc(29.5, 4.5, 4.5, -quarter, 0, steps), [34, 20], [34, 40], ...arc(26, 59, 8, 0, quarter * .86, steps), [29, 67.8], [28.9, 70], [28.9, 78.8], ...arc(26.6, 79, 1.5, 0, quarter, 6), [0, rimHeight]];
  return new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(Math.max(r, .0001), y)), segments);
}
