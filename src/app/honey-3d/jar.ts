import * as T from "three";
import { glassGeometry, glassMaterial } from "./glass";
import { backWidth, drawLidStamp, frontWidth, labelHeight, sheetSplit } from "./labels";
import { honeyFloor, honeyUniforms, paperBottom, paperRadius, type HoneyUniforms } from "./liquid";

/** Round 250 g honey jar: thick clear glass with a heavy base, closed by a turned walnut lid. Millimetres, base at zero. */
export const jarHeight = 87;
const quarter = Math.PI / 2;

/**
 * Oiled walnut, cut from one block: the grain is worked out in three dimensions, so the lines on top run over the edge
 * and turn into end grain on the sides, as they do on a real turned lid.
 */
function walnutMaterial(stamp: T.Texture) {
  const material = new T.MeshPhysicalMaterial({ color: "#ffffff", roughness: .46, metalness: 0, clearcoat: .4, clearcoatRoughness: .38, envMapIntensity: .9 });
  material.onBeforeCompile = shader => {
    shader.uniforms.uStamp = { value: stamp };
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vM; varying vec3 vMn; varying mat3 vRot;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvM = position; vMn = objectNormal; vRot = mat3(modelMatrix);");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vM; varying vec3 vMn; varying mat3 vRot; uniform sampler2D uStamp; float grain = 0.;
        float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float n3(vec3 x){ vec3 i = floor(x), u = fract(x); u = u * u * (3. - 2. * u); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), u.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), u.x), u.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), u.x), mix(h3(i + vec3(0, 1, 1)), h3(i + 1.), u.x), u.y), u.z); }
        float stampAt(vec2 p){ return texture2D(uStamp, vec2(p.x, -p.y) / 60. + .5).r; }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        // The tree's middle lies below the lid and a little behind it.
        vec3 q = vM + vec3(0., 0., 5.); q.yz += (vec2(n3(q * vec3(.022, .05, .05)), n3(q * vec3(.026, .06, .06) + 9.)) - .5) * 15.;
        float age = length(vec2(q.y - 52., q.z * .82)) / 2.7 + n3(vec3(q.x * .03, q.yz * .12)) * 1.3, year = fract(age), id = floor(age);
        float late = smoothstep(.3, .93, year) * smoothstep(1., .95, year), tone = .55 + .75 * h3(vec3(id, 3., 1.));
        float side = abs(normalize(vMn).x), fine = 1. - smoothstep(.12, .5, length(fwidth(vM)));
        float fibre = n3(vec3(vM.x * .35, vM.yz * 7.)), pore = smoothstep(.7, .82, n3(vec3(vM.x * mix(.3, 4., side * side), vM.yz * 4.2))) * (.3 + .7 * late) * fine;
        float figure = n3(vec3(vM.x * .09, vM.yz * .035) + 4.);
        vec3 wood = mix(vec3(.135, .062, .029), vec3(.042, .018, .009), clamp(late * tone + .22 * (fibre - .5) * fine, 0., 1.)); wood *= .8 + .42 * figure; wood = mix(wood, vec3(.026, .012, .006), pore * .55); wood *= 1. - .3 * side * side;
        float burn = step(.9, normalize(vMn).y) * stampAt(vM.xz); wood = mix(wood, vec3(.016, .008, .005), burn * .86); grain = fibre * .12 - pore * .45 - burn * 1.4;
        diffuseColor.rgb = wood;`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + .16 * (.5 - fibre) + .25 * pore + .25 * burn, .2, 1.);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        vec3 gx = dFdx(-vViewPosition), gy = dFdy(-vViewPosition), r1 = cross(gy, normal), r2 = cross(normal, gx); float det = dot(gx, r1);
        normal = normalize(abs(det) * normal - sign(det) * (dFdx(grain) * r1 + dFdy(grain) * r2) * .008 * fine);`);
  };
  material.customProgramCacheKey = () => "walnut-lid";
  return material;
}

/** What the jar does to the table: a tight dark contact line, a soft shadow, and amber light focused through the honey. */
function groundMaterial(uniforms: HoneyUniforms, presence: { value: number }) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uSigma: uniforms.uSigma, uLight: uniforms.uLight, uLevel: uniforms.uLevel, uGlow: uniforms.uGlow, uShow: presence },
    vertexShader: "varying vec2 vG; void main(){ vG = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 vG; uniform vec3 uSigma, uLight; uniform float uLevel, uGlow, uShow;
      void main(){
        float r = length(vG), full = smoothstep(${honeyFloor.toFixed(1)}, 48., uLevel);
        float contact = 1. - smoothstep(28., 37.5, r), soft = exp(-pow(max(r - 24., 0.) / 17., 2.));
        // Light comes from behind and to the left, so the glow falls forward and to the right.
        vec2 q = vG - vec2(9., 24.); q = vec2(dot(q, vec2(.94, -.34)), dot(q, vec2(.34, .94)));
        float glow = exp(-dot(q / vec2(30., 24.), q / vec2(30., 24.))), d = length(q / vec2(25., 20.));
        float focus = exp(-pow((d - .8) / .24, 2.)) * .6 + exp(-pow((q.x + 3.) / 5., 2.)) * exp(-pow(q.y / 22., 2.)) * .7;
        vec3 amber = uLight * exp(-uSigma * 26.) * 1.15;
        float dark = clamp(soft * .3 + contact * .42, 0., .72), light = clamp((glow * .5 + focus * glow * .55) * full * (1. + .5 * uGlow), 0., .9);
        float a = 1. - (1. - dark) * (1. - light);
        gl_FragColor = vec4((amber * light + vec3(.045, .022, .008) * dark * (1. - light)) / max(a, .001), a * uShow);
        #include <colorspace_fragment>
      }`,
  });
}

/** Piece of a cylinder that carries one label. */
function paper(width: number, turn: number, from: number, to: number, segments: number) {
  const position: number[] = [], normal: number[] = [], uv: number[] = [], index: number[] = [], reach: number[] = [];
  for (let i = 0; i <= segments; i++) for (let j = 0; j < 2; j++) {
    const s = i / segments, a = (s - .5) * width / paperRadius + turn;
    position.push(Math.sin(a) * paperRadius, paperBottom + j * labelHeight, Math.cos(a) * paperRadius); normal.push(Math.sin(a), 0, Math.cos(a)); uv.push(from + (to - from) * s, j); reach.push(Math.abs(s - .5) * 2);
    if (i < segments && j === 0) { const q = i * 2; index.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3)); geometry.setAttribute("normal", new T.Float32BufferAttribute(normal, 3)); geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); geometry.setAttribute("reach", new T.Float32BufferAttribute(reach, 1)); geometry.setIndex(index);
  return geometry;
}

export function createJarKit(segments: number, stampPixels: number, fine: boolean) {
  const steps = fine ? 12 : 7, arc = (cx: number, cy: number, r: number, from: number, to: number) => Array.from({ length: 7 }, (_, i) => { const a = from + (to - from) * i / 6; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const lathe = (points: number[][]) => new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(Math.max(r, .0001), y)), segments);
  const skin = glassGeometry(segments, steps);
  const lidShape = lathe([[0, 68.6], [30.4, 68.6], ...arc(31, 69.3, .7, -quarter, 0), [31.7, 74], [31.7, 80], ...arc(29.9, 85.2, 1.8, 0, quarter), [26, 87.02], [12, 87.02], [0, 87.02]]);
  const seal = lathe([[27, 67.5], [30.2, 67.5], [30.6, 67.8], [30.6, 68.4], [30.2, 68.7]]);
  const frontPaper = paper(frontWidth, 0, 0, sheetSplit, 48), backPaper = paper(backWidth, Math.PI, sheetSplit, 1, 48);
  const table = new T.PlaneGeometry(200, 170); table.rotateX(-quarter);

  const stamp = new T.CanvasTexture(drawLidStamp(stampPixels)); stamp.anisotropy = 8;
  const walnut = walnutMaterial(stamp), rubber = new T.MeshStandardMaterial({ color: "#14110f", roughness: .62, metalness: 0 });
  const shared = [skin, lidShape, seal, frontPaper, backPaper, table, stamp, walnut, rubber];

  const build = () => {
    const uniforms = honeyUniforms(), glass = glassMaterial(uniforms), group = new T.Group(), lid = new T.Group();
    [new T.Mesh(lidShape, walnut), new T.Mesh(seal, rubber)].forEach(mesh => { mesh.castShadow = true; lid.add(mesh); });
    // Glass is the costly part, so it is drawn last: whatever the label and lid cover is never traced.
    const vessel = new T.Mesh(skin, glass); vessel.renderOrder = 2; group.add(vessel, lid);
    // Turning happens about the middle of the jar.
    group.children.forEach(child => { child.position.y = -jarHeight / 2; });
    // The table tips with the jar but does not spin with it.
    const ground = new T.Group(), presence = { value: 0 }, light = groundMaterial(uniforms, presence), pool = new T.Mesh(table, light); pool.position.y = -jarHeight / 2; pool.renderOrder = -1; ground.add(pool);
    const wrap = { value: 0 }; let print: T.MeshPhysicalMaterial | null = null, textures: T.Texture[] = [];
    return {
      group, lid, ground, presence, uniforms, wrap, get labelled() { return print !== null; },
      addLabels(colour: T.Texture, mask: T.Texture) {
        textures = [colour, mask];
        const material = print = new T.MeshPhysicalMaterial({ map: colour, metalnessMap: mask, roughnessMap: mask, bumpMap: mask, bumpScale: .5, metalness: 1, roughness: 1 });
        material.onBeforeCompile = shader => {
          shader.uniforms.uWrap = wrap;
          // The paper rolls out from its middle and presses down as it lands.
          shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute float reach; varying float vReach; varying vec2 vSheet; uniform float uWrap;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvReach = reach; vSheet = vec2(uv.x * 124., position.y); transformed.xz *= 1. + .16 * (1. - uWrap) * (.3 + reach * reach);");
          shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", `#include <common>\nvarying float vReach; varying vec2 vSheet; uniform float uWrap;
              float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
              float n2(vec2 p){ vec2 i = floor(p), u = fract(p); u = u * u * (3. - 2. * u); return mix(mix(h2(i), h2(i + vec2(1, 0)), u.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), u.x), u.y); }`)
            .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (vReach > uWrap) discard;")
            // Laid paper: fine fibres, and edges that dip where the sheet meets the glass.
            .replace("#include <color_fragment>", `#include <color_fragment>
              float fibre = n2(vSheet * vec2(3.2, 9.)) * .6 + n2(vSheet * vec2(11., 4.)) * .4, near = 1. - smoothstep(.12, .5, fwidth(vSheet.y));
              diffuseColor.rgb *= 1. + (fibre - .5) * .1 * near; vec2 lip = vec2((1. - vReach) * 31., min(vSheet.y - ${paperBottom.toFixed(1)}, ${(paperBottom + labelHeight).toFixed(1)} - vSheet.y));
              diffuseColor.rgb *= .78 + .22 * smoothstep(0., .55, min(lip.x, lip.y));`);
        };
        material.customProgramCacheKey = () => "honey-label";
        const sheets = new T.Group(); [frontPaper, backPaper].forEach(geometry => { const mesh = new T.Mesh(geometry, material); mesh.receiveShadow = true; sheets.add(mesh); });
        sheets.position.y = -jarHeight / 2; group.add(sheets);
      },
      dispose() { glass.dispose(); light.dispose(); print?.dispose(); textures.forEach(item => item.dispose()); },
    };
  };
  return { build, dispose() { shared.forEach(item => item.dispose()); } };
}
export type Jar = ReturnType<ReturnType<typeof createJarKit>["build"]>;
