import * as T from "three";
import { handleLength, headLength, honeyField, lean, tip, woodRadius } from "./drip";

/** Starting mesh for the honey by naive surface nets. The shader then moves every vertex onto the living surface. */
function honeyMesh(cell: number) {
  const min = [tip.x - 24, -20, -21.5], max = [tip.x + 52, tip.y + 52, 21.5];
  const [nx, ny, nz] = min.map((low, i) => Math.ceil((max[i] - low) / cell) + 1);
  const field = new Float32Array(nx * ny * nz), at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) field[at(i, j, k)] = honeyField(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
  const vertex = new Int32Array(field.length).fill(-1), position: number[] = [], normal: number[] = [], index: number[] = [];
  const corner = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const base = at(i, j, k); let x = 0, y = 0, z = 0, count = 0;
    for (const [a, b] of edges) {
      const u = field[base + corner[a]], v = field[base + corner[b]]; if (u < 0 === v < 0) continue;
      const s = u / (u - v); count++;
      x += (a & 1) + ((b & 1) - (a & 1)) * s; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * s; z += (a >> 2) + ((b >> 2) - (a >> 2)) * s;
    }
    if (!count) continue;
    const px = min[0] + (i + x / count) * cell, py = min[1] + (j + y / count) * cell, pz = min[2] + (k + z / count) * cell, e = .6;
    let gx = honeyField(px + e, py, pz) - honeyField(px - e, py, pz), gy = honeyField(px, py + e, pz) - honeyField(px, py - e, pz), gz = honeyField(px, py, pz + e) - honeyField(px, py, pz - e);
    const length = Math.hypot(gx, gy, gz) || 1; gx /= length; gy /= length; gz /= length;
    vertex[base] = position.length / 3; position.push(px, py, pz); normal.push(gx, gy, gz);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (flip) index.push(a, c, b, b, c, d); else index.push(a, b, c, b, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const here = field[at(i, j, k)] < 0;
    if (here !== field[at(i + 1, j, k)] < 0) quad(vertex[at(i, j - 1, k - 1)], vertex[at(i, j, k - 1)], vertex[at(i, j - 1, k)], vertex[at(i, j, k)], !here);
    if (here !== field[at(i, j + 1, k)] < 0) quad(vertex[at(i - 1, j, k - 1)], vertex[at(i, j, k - 1)], vertex[at(i - 1, j, k)], vertex[at(i, j, k)], here);
    if (here !== field[at(i, j, k + 1)] < 0) quad(vertex[at(i - 1, j - 1, k)], vertex[at(i, j - 1, k)], vertex[at(i - 1, j, k)], vertex[at(i, j, k)], !here);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3)); geometry.setAttribute("normal", new T.Float32BufferAttribute(normal, 3)); geometry.setIndex(index);
  return geometry;
}

function woodMaterial() {
  const material = new T.MeshPhysicalMaterial({ color: "#ffffff", roughness: .58, metalness: 0, clearcoat: .12, clearcoatRoughness: .5, envMapIntensity: .8 });
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vM;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvM = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vM;
        float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float n2(vec2 p){ vec2 i = floor(p), u = fract(p); u = u * u * (3. - 2. * u); return mix(mix(h2(i), h2(i + vec2(1, 0)), u.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), u.x), u.y); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float drift = n2(vec2(vM.y * .05, vM.x * .2)) * 3.;
        float rings = .5 + .5 * sin(length(vM.xz - vec2(9., -13.)) * 2.1 + drift);
        float pores = smoothstep(.62, .9, n2(vec2(atan(vM.x, vM.z) * 26., vM.y * .55))) * .6;
        diffuseColor.rgb = mix(vec3(.6, .335, .145), vec3(.41, .2, .075), rings * .55 + pores * .5);`);
  };
  material.customProgramCacheKey = () => "dipper-wood";
  return material;
}

export function createDipper(fine: boolean, coating: T.Material) {
  const points: T.Vector2[] = []; const add = (y: number) => points.push(new T.Vector2(Math.max(woodRadius(y), .0001), y));
  for (let y = -2; y < 62; y += fine ? .22 : .35) add(y);
  for (let y = 62; y <= handleLength - 8; y += 6) add(y);
  // Rounded end of the handle.
  for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; points.push(new T.Vector2(Math.max(5.2 * Math.cos(a), .0001), handleLength + 5.2 * Math.sin(a))); }
  const stick = new T.LatheGeometry(points, fine ? 72 : 44), wood = woodMaterial(), honey = honeyMesh(fine ? .95 : 1.3);
  const group = new T.Group(), stickMesh = new T.Mesh(stick, wood);
  stickMesh.position.set(tip.x, tip.y, 0); stickMesh.rotation.z = -lean; stickMesh.castShadow = stickMesh.receiveShadow = true;
  const coat = new T.Mesh(honey, coating); coat.frustumCulled = false; group.add(stickMesh, coat);
  return { group, dispose() { stick.dispose(); wood.dispose(); honey.dispose(); } };
}
