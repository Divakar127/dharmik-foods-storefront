import * as T from "three";
import { labelHeight, labelWidth, panels } from "./labels";

/** 330 ml sleek can, dimensions in millimetres. */
const bodyRadius = 28.75;
const printBottom = 5.4;
const height = 146;
const mm = 1 / bodyRadius;
const lidLevel = 141.1;
export const canHeight = height * mm;

const smooth = (t: number) => t * t * (3 - 2 * t);
const ramp = (a: number, b: number, x: number) => smooth(Math.min(Math.max((x - a) / (b - a), 0), 1));
const lathe = (points: [number, number][], segments: number) =>
  new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(Math.max(r, .0001) * mm, (y - height / 2) * mm)), segments, Math.PI);

function printedWall(segments: number) {
  const points: [number, number][] = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; points.push([26 + 2.75 * Math.sin(t * Math.PI / 2), printBottom + 7.6 * t]); }
  points.push([bodyRadius, 40], [bodyRadius, 80], [bodyRadius, 124]);
  for (let i = 1; i <= 18; i++) { const t = i / 18; points.push([bodyRadius - 3.75 * smooth(t), 124 + 14 * t]); }
  const geometry = lathe(points, segments);
  // Lathe spreads V evenly by point; the artwork needs it proportional to height.
  const position = geometry.attributes.position, uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (position.getY(i) / mm + height / 2 - printBottom) / labelHeight);
  return geometry;
}

function base(segments: number) {
  const points: [number, number][] = [];
  for (let i = 0; i <= 14; i++) { const r = 20.5 * i / 14; points.push([r, 10.5 - 8.5 * (r / 20.5) ** 2.4]); }
  points.push([21.4, .8], [22.3, .1], [23.2, 0], [24, .5], [24.8, 2], [26, printBottom]);
  return lathe(points, segments);
}

/** Neck, rolled double seam, chuck wall and countersink, ending where the panel begins. */
function seam(segments: number) {
  return lathe([[25, 138], [24.95, 139.4], [25.1, 140.4], [25.6, 141.1], [26.5, 141.5], [27, 141.9], [27.2, 142.6], [27.2, 144.4], [27.05, 145.2], [26.7, 145.8], [26.3, 146], [25.9, 145.9], [25.6, 145.4], [25.4, 144.4], [24.9, 141.4], [24.5, 139.8], [24.1, 139.2], [23.6, 139], [23.1, 139.2], [22.75, 139.8], [22.4, 140.9], [22, 141.3], [21.4, 141.45], [20.6, 141.35], [20, lidLevel]], segments);
}

/** Lid panel with its recessed deck, scored mouth and stiffening beads pressed into the sheet. */
function lidPanel(columns: number, rows: number) {
  const level = (x: number, z: number) => {
    const deck = ((Math.abs(x) / 13.4) ** 2.6 + (Math.abs(z - .6) / 17.8) ** 2.6) ** (1 / 2.6);
    const mouth = Math.hypot(x / 8.4, (z - 8.6) / 7.6);
    const score = Math.exp(-(((mouth - 1) * 8 / .42) ** 2)), bead = Math.exp(-(((mouth - .72) * 8 / .75) ** 2)) * ramp(5, 9, z);
    const ribs = Math.exp(-(((Math.abs(x) - 15.7) / .75) ** 2)) * ramp(10, 7, Math.abs(z));
    return -.62 * ramp(1.03, .95, deck) - .3 * score * ramp(-.5, 2, z) + .3 * bead + .42 * ribs;
  };
  const position: number[] = [], index: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
    const r = 20 * j / rows, a = i / columns * Math.PI * 2, x = r * Math.sin(a), z = r * Math.cos(a);
    position.push(x * mm, (lidLevel + level(x, z) - height / 2) * mm, z * mm);
    if (i < columns && j < rows) { const q = j * (columns + 1) + i, w = q + columns + 1; index.push(q, w, q + 1, w, w + 1, q + 1); }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3)); geometry.setIndex(index); geometry.computeVertexNormals();
  return geometry;
}

function tab() {
  const outline = new T.Shape();
  outline.moveTo(7.4, 7);
  outline.bezierCurveTo(7.4, 12.6, 4.6, 14.4, 0, 14.4); outline.bezierCurveTo(-4.6, 14.4, -7.4, 12.6, -7.4, 7);
  outline.bezierCurveTo(-7.4, 2, -6.7, -3, -6.1, -6.4); outline.bezierCurveTo(-5.4, -9.8, -3, -11, 0, -11);
  outline.bezierCurveTo(3, -11, 5.4, -9.8, 6.1, -6.4); outline.bezierCurveTo(6.7, -3, 7.4, 2, 7.4, 7);
  const finger = new T.Path(); finger.moveTo(4.9, 7.6);
  finger.bezierCurveTo(4.9, 4.4, 3.2, 3.6, 0, 3.6); finger.bezierCurveTo(-3.2, 3.6, -4.9, 4.4, -4.9, 7.6);
  finger.bezierCurveTo(-4.9, 10.8, -3.2, 12, 0, 12); finger.bezierCurveTo(3.2, 12, 4.9, 10.8, 4.9, 7.6);
  // The C-shaped slit frees the tongue that the rivet holds, as on a stay-on tab.
  const slit = new T.Path(); slit.absarc(0, -2.4, 4.1, -.35, Math.PI + .35, false); slit.absarc(0, -2.4, 3.55, Math.PI + .35, -.35, true); slit.closePath();
  outline.holes.push(finger, slit);
  const geometry = new T.ExtrudeGeometry(outline, { depth: .35, bevelEnabled: true, bevelThickness: .5, bevelSize: .5, bevelSegments: 5, curveSegments: 24 });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

/** Fine concentric or straight brushing, so the aluminium does not look like chrome. */
function brushed(material: T.MeshPhysicalMaterial, pattern: "rings" | "lines") {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vM;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvM = position;");
    const along = pattern === "rings" ? "length(vM.xz) * 420." : "vM.x * 9.";
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vM; float grain(float x){ float i = floor(x); return mix(fract(sin(i * 91.7) * 4375.5), fract(sin((i + 1.) * 91.7) * 4375.5), smoothstep(0., 1., fract(x))); }")
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\nfloat gq = ${along}; float g = mix(grain(gq), .5, smoothstep(.4, 1.2, fwidth(gq))); roughnessFactor *= .8 + .45 * g; diffuseColor.rgb *= .93 + .1 * g;`);
  };
  material.customProgramCacheKey = () => `brushed-${pattern}`;
  return material;
}

/** Geometry and metal are shared; each drink only brings its own printed wall material. */
export function createCanKit(segments: number) {
  const metal = brushed(new T.MeshPhysicalMaterial({ color: "#b9bec1", metalness: 1, roughness: .3, side: T.DoubleSide }), "rings");
  const tabMetal = brushed(new T.MeshPhysicalMaterial({ color: "#d6dadc", metalness: 1, roughness: .24 }), "lines");
  const wall = printedWall(segments), bottom = base(segments), rim = seam(segments), deck = lidPanel(segments, segments > 100 ? 110 : 64), pull = tab();
  const rivet = new T.LatheGeometry([[0, 1.05], [1.3, 1], [2, .75], [2.35, .3], [2.4, 0]].reverse().map(([r, y]) => new T.Vector2(Math.max(r, .0001), y)), 28);
  return {
    build(colour: T.Texture, mask: T.Texture) {
      const print = new T.MeshPhysicalMaterial({ map: colour, metalnessMap: mask, roughnessMap: mask, metalness: 1, roughness: 1, clearcoat: .65, clearcoatRoughness: .2 });
      const group = new T.Group(), panel = (lidLevel - .62 - height / 2) * mm;
      const tabMesh = new T.Mesh(pull, tabMetal); tabMesh.scale.setScalar(mm); tabMesh.position.set(0, panel + .75 * mm, -2.6 * mm); tabMesh.rotation.x = .018;
      const rivetMesh = new T.Mesh(rivet, tabMetal); rivetMesh.scale.setScalar(mm); rivetMesh.position.set(0, panel + 1.45 * mm, -.2 * mm);
      group.add(new T.Mesh(wall, print), new T.Mesh(bottom, metal), new T.Mesh(rim, metal), new T.Mesh(deck, metal), tabMesh, rivetMesh);
      group.traverse(node => { if (node instanceof T.Mesh) { node.castShadow = true; node.receiveShadow = true; } });
      return { group, print };
    },
    dispose() { [metal, tabMetal, wall, bottom, rim, deck, pull, rivet].forEach(item => item.dispose()); },
  };
}

/** Bead drawn from its glint, rim and pooled light; true refraction would need an extra render pass. `body` above 0 fills it with juice. */
export function createDropletMaterial(body = 0) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: body > 0, uniforms: { uTint: { value: new T.Color("#ffffff") }, uBody: { value: body } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 p = modelViewMatrix * instanceMatrix * vec4(position,1.); vV = normalize(-p.xyz);
      mat3 m = mat3(instanceMatrix); vec3 s = vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
      vN = normalize(normalMatrix * (m * (normal / s))); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV; uniform vec3 uTint; uniform float uBody;
      void main(){ vec3 n = normalize(vN); float f = 1. - max(dot(n, vV), 0.);
      float glint = pow(max(dot(n, normalize(vec3(-.45,.65,.62))), 0.), 38.);
      float pool = smoothstep(.1, -.75, n.y) * .4; float shade = smoothstep(.0,.9,n.y) * .22;
      float a = clamp(glint + pool + shade + f * f * .25, 0., .95);
      vec3 water = mix(vec3(.02,.05,.04), vec3(1.), clamp((glint + pool) / max(a,.001), 0., 1.));
      vec3 juice = uTint * (.62 + pool * 1.5 - shade * .6 + f * .15) + glint;
      gl_FragColor = vec4(mix(water, juice, step(.001, uBody)), max(a, uBody));
      #include <colorspace_fragment>
      }`,
  });
}

/** Cold-can droplets: flattened beads on the straight wall, kept off the small print so it stays readable. */
export function createCondensation(count: number, random: () => number) {
  const geometry = new T.SphereGeometry(1, 12, 8), material = createDropletMaterial();
  const mesh = new T.InstancedMesh(geometry, material, count);
  const matrix = new T.Matrix4(), turn = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
  for (let i = 0; i < count;) {
    const across = random() * labelWidth;
    if (Math.abs(across - panels.nutrition) < 22 || (Math.abs(across - panels.ingredients) < 20 && random() < .85)) continue;
    const angle = (across / labelWidth - .5) * Math.PI * 2, size = .008 + .032 * random() ** 4;
    const y = ((14 + random() * 110) - height / 2) * mm;
    turn.setFromAxisAngle(up, angle);
    matrix.compose(new T.Vector3(Math.sin(angle), y, Math.cos(angle)), turn, new T.Vector3(size, size * (1 + random() * .5), size * .5));
    mesh.setMatrixAt(i++, matrix);
  }
  return { mesh, dispose() { geometry.dispose(); material.dispose(); mesh.dispose(); } };
}
