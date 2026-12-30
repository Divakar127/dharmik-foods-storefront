/** A small particle liquid: double-density relaxation (Clavet 2005) with extra drag between neighbours, so it moves like oil and not water. */
export type Bowl = { centreY: number; radius: number; rim: number };
const reach = .165, reach2 = reach * reach, restDensity = 5.2, stiffness = 26, nearStiffness = 52, thickness = .34, gravity = -6.2;

export function createFluid(max: number, bowl: Bowl) {
  const pos = new Float32Array(max * 3), old = new Float32Array(max * 3), vel = new Float32Array(max * 3);
  const table = 8192, heads = new Int32Array(table), next = new Int32Array(max), cells = new Int32Array(max * 3);
  const pairs = new Int32Array(max * 60), away = new Float32Array(max * 60 * 4), density = new Float32Array(max), near = new Float32Array(max);
  const inner = bowl.radius - .045;
  const lip = Math.sqrt(inner * inner - (bowl.centreY - bowl.rim) ** 2);
  let count = 0;
  const cell = (v: number) => Math.floor(v / reach);
  const hash = (x: number, y: number, z: number) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & (table - 1);

  function collide(i: number) {
    const a = i * 3, x = pos[a], y = pos[a + 1], z = pos[a + 2], dy = y - bowl.centreY, d = Math.hypot(x, dy, z);
    if (y < bowl.rim && d > inner ) { const s = inner / d; pos[a] = x * s; pos[a + 1] = bowl.centreY + dy * s; pos[a + 2] = z * s; }
    else if (y >= bowl.rim) { const out = Math.hypot(x, z); if (out > lip) { pos[a] = x * lip / out; pos[a + 2] = z * lip / out; } } // Nothing splashes over the edge.
  }

  function step(dt: number) {
    for (let i = 0, n = count * 3; i < n; i += 3) {
      vel[i + 1] += gravity * dt;
      for (let k = 0; k < 3; k++) { old[i + k] = pos[i + k]; pos[i + k] += vel[i + k] * dt; }
    }
    heads.fill(-1);
    for (let i = 0; i < count; i++) { const a = i * 3; for (let k = 0; k < 3; k++) cells[a + k] = cell(pos[a + k]); const h = hash(cells[a], cells[a + 1], cells[a + 2]); next[i] = heads[h]; heads[h] = i; }
    density.fill(0, 0, count); near.fill(0, 0, count);
    let found = 0; const limit = max * 30;
    for (let i = 0; i < count; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], cx = cells[i * 3], cy = cells[i * 3 + 1], cz = cells[i * 3 + 2];
      for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gy = cy - 1; gy <= cy + 1; gy++) for (let gz = cz - 1; gz <= cz + 1; gz++)
        for (let j = heads[hash(gx, gy, gz)]; j >= 0; j = next[j]) {
          if (j <= i || found >= limit) continue;
          // Two cells can share a hash: only count a neighbour from the cell it is really in.
          const b = j * 3; if (cells[b] !== gx || cells[b + 1] !== gy || cells[b + 2] !== gz) continue;
          const dx = pos[b] - x, dy = pos[b + 1] - y, dz = pos[b + 2] - z, d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= reach2 || d2 < 1e-10) continue;
          const d = Math.sqrt(d2), q = 1 - d / reach, q2 = q * q;
          density[i] += q2; density[j] += q2; near[i] += q2 * q; near[j] += q2 * q;
          pairs[found * 2] = i; pairs[found * 2 + 1] = j; away[found * 4] = dx / d; away[found * 4 + 1] = dy / d; away[found * 4 + 2] = dz / d; away[found * 4 + 3] = q; found++;
        }
    }
    const scale = dt * dt * .5;
    for (let p = 0; p < found; p++) {
      const i = pairs[p * 2], j = pairs[p * 2 + 1], q = away[p * 4 + 3];
      const push = Math.min(scale * ((stiffness * (density[i] + density[j] - 2 * restDensity)) * q + nearStiffness * (near[i] + near[j]) * q * q), reach * .2);
      for (let k = 0; k < 3; k++) { const m = away[p * 4 + k] * push; pos[i * 3 + k] -= m; pos[j * 3 + k] += m; }
    }
    for (let i = 0; i < count; i++) collide(i);
    for (let i = 0, n = count * 3; i < n; i++) vel[i] = Math.max(-6, Math.min(6, (pos[i] - old[i]) / dt));
    for (let p = 0; p < found; p++) {
      const i = pairs[p * 2] * 3, j = pairs[p * 2 + 1] * 3, w = thickness * .5 * away[p * 4 + 3];
      for (let k = 0; k < 3; k++) { const m = (vel[j + k] - vel[i + k]) * w; vel[i + k] += m; vel[j + k] -= m; }
    }
  }

  return {
    positions: pos, get count() { return count; }, get full() { return count >= max; }, step,
    add(x: number, y: number, z: number, vx: number, vy: number, vz: number) {
      if (count >= max) return;
      const a = count++ * 3; pos[a] = x; pos[a + 1] = y; pos[a + 2] = z; vel[a] = vx; vel[a + 1] = vy; vel[a + 2] = vz;
    },
    clear() { count = 0; },
  };
}
