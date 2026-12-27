import * as THREE from 'three';

/**
 * Body surfaces are uniform cubic B-spline patches over the right half of the
 * car (z >= 0). Because every panel is cut from the same patch, reflections run
 * unbroken across the shut lines once the car is assembled.
 *
 * net[row][col] = [x, y, z]; the last column lies on the centreline (z = 0).
 */
export class Surface {
  constructor(net) {
    const lerpEnd = (a, b) => a.map((v, i) => 2 * v - b[i]);
    const rows = net.map((r) => {
      const beforeCentre = r[r.length - 2];
      return [lerpEnd(r[0], r[1]), ...r, [beforeCentre[0], beforeCentre[1], -beforeCentre[2]]];
    });
    const ghost = (a, b) => a.map((p, i) => lerpEnd(p, b[i]));
    this.net = [ghost(rows[0], rows[1]), ...rows, ghost(rows.at(-1), rows.at(-2))];
    this.uMax = net.length - 1;
    this.vMax = net[0].length - 1;
    this.lattices = new Map();
  }

  /** Points (and, lazily, normals) on a regular grid, shared by every panel cut at that resolution. */
  lattice(nu, nv) {
    const key = `${nu}x${nv}`;
    let l = this.lattices.get(key);
    if (!l) {
      const p = new THREE.Vector3(), points = new Float64Array((nu + 1) * (nv + 1) * 3);
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) this.at((this.uMax * i) / nu, (this.vMax * j) / nv, p).toArray(points, (i * (nv + 1) + j) * 3);
      l = { points, normals: new Float64Array(points.length), done: new Uint8Array(points.length / 3) };
      this.lattices.set(key, l);
    }
    return l;
  }

  /** u in [0, uMax] runs tail to nose, v in [0, vMax] runs sill to centreline. */
  at(u, v, out = new THREE.Vector3()) {
    const iu = Math.min(Math.floor(u), this.uMax - 1);
    const iv = Math.min(Math.floor(v), this.vMax - 1);
    const bu = basis(u - iu);
    const bv = basis(v - iv);
    let x = 0, y = 0, z = 0;
    for (let i = 0; i < 4; i++) {
      const row = this.net[iu + i];
      for (let j = 0; j < 4; j++) {
        const w = bu[i] * bv[j];
        const p = row[iv + j];
        x += w * p[0]; y += w * p[1]; z += w * p[2];
      }
    }
    return out.set(x, y, z);
  }

  normal(u, v, out = new THREE.Vector3()) {
    const e = 0.01;
    const u0 = Math.max(0, u - e), u1 = Math.min(this.uMax, u + e);
    const v0 = Math.max(0, v - e), v1 = Math.min(this.vMax, v + e);
    const du = this.at(u1, v).sub(this.at(u0, v));
    const dv = this.at(u, v1).sub(this.at(u, v0));
    return out.crossVectors(dv, du).normalize().negate();
  }
}

function basis(t) {
  const t2 = t * t, t3 = t2 * t;
  return [(1 - 3 * t + 3 * t2 - t3) / 6, (4 - 6 * t2 + 3 * t3) / 6, (1 + 3 * t + 3 * t2 - 3 * t3) / 6, t3 / 6];
}

/**
 * Cut a panel out of a surface.
 * mask(x, y, z, u, v) is positive inside the panel. The cut follows mask = 0
 * exactly (each crossing is bisected on the surface), and open edges get a
 * folded return so the panel reads as solid metal.
 */
export function cutPanel(surface, mask, opts = {}) {
  const { nu = 300, nv = 150, inset = 0, fold = 0.018, sides = 'both' } = opts;
  const pos = [], nor = [], uvs = [], index = [];
  const ids = new Map();
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  const lat = surface.lattice(nu, nv);

  const f = (u, v) => { surface.at(u, v, p); return mask(p.x, p.y, p.z, u, v); };
  /** k is the grid index, or -1 for a point made by the cut. */
  const vert = (u, v, k) => {
    const key = k >= 0 ? k : `${Math.round(u * 1e5)},${Math.round(v * 1e5)}`;
    let id = ids.get(key);
    if (id === undefined) {
      id = pos.length / 3;
      ids.set(key, id);
      if (k >= 0) {
        if (!lat.done[k]) { surface.normal(u, v, n).toArray(lat.normals, k * 3); lat.done[k] = 1; }
        p.fromArray(lat.points, k * 3); n.fromArray(lat.normals, k * 3);
      } else { surface.at(u, v, p); surface.normal(u, v, n); }
      pos.push(p.x - n.x * inset, p.y - n.y * inset, Math.max(0, p.z - n.z * inset));
      nor.push(n.x, n.y, n.z);
      uvs.push(p.x * 6, (p.y + (p.z < 0.7 ? 0.7 - p.z : 0)) * 6);
    }
    return id;
  };
  const cross = (a, b) => {
    // Always walk the edge in the same direction so neighbours agree.
    if (a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])) [a, b] = [b, a];
    let lo = 0, hi = 1;
    const inside = a[2] > 0;
    for (let i = 0; i < 12; i++) {
      const m = (lo + hi) / 2;
      const val = f(a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m);
      if (val > 0 === inside) lo = m; else hi = m;
    }
    return [a[0] + (b[0] - a[0]) * lo, a[1] + (b[1] - a[1]) * lo, 0, -1];
  };

  const grid = [];
  for (let i = 0; i <= nu; i++) {
    const u = (surface.uMax * i) / nu;
    const row = [];
    for (let j = 0; j <= nv; j++) {
      const v = (surface.vMax * j) / nv;
      const k = i * (nv + 1) + j, q = lat.points;
      row.push([u, v, mask(q[k * 3], q[k * 3 + 1], q[k * 3 + 2], u, v), k]);
    }
    grid.push(row);
  }
  const tri = (a, b, c) => {
    const src = [a, b, c];
    if (a[2] <= 0 && b[2] <= 0 && c[2] <= 0) return;
    const poly = [];
    for (let k = 0; k < 3; k++) {
      const s = src[k], e = src[(k + 1) % 3];
      if (s[2] > 0) poly.push(s);
      if (s[2] > 0 !== e[2] > 0) poly.push(cross(s, e));
    }
    const id = poly.map((q) => vert(q[0], q[1], q[3]));
    for (let k = 1; k < id.length - 1; k++) {
      if (id[0] !== id[k] && id[k] !== id[k + 1] && id[0] !== id[k + 1]) index.push(id[0], id[k], id[k + 1]);
    }
  };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = grid[i][j], b = grid[i + 1][j], c = grid[i + 1][j + 1], d = grid[i][j + 1];
    tri(a, b, c); tri(a, c, d);
  }

  if (fold > 0) {
    const edges = new Map();
    const surfaceCount = index.length;
    for (let i = 0; i < surfaceCount; i += 3) for (let k = 0; k < 3; k++) {
      const a = index[i + k], b = index[i + ((k + 1) % 3)];
      const rev = `${b}_${a}`;
      if (edges.has(rev)) edges.delete(rev); else edges.set(`${a}_${b}`, [a, b]);
    }
    const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), E = new THREE.Vector3();
    for (const [a, b] of edges.values()) {
      A.fromArray(pos, a * 3); B.fromArray(pos, b * 3);
      if (A.z < 1e-4 && B.z < 1e-4) continue;
      N.fromArray(nor, a * 3);
      E.subVectors(B, A).cross(N).normalize();
      const base = pos.length / 3;
      for (const [q, id] of [[A, a], [B, b]]) {
        const nx = nor[id * 3], ny = nor[id * 3 + 1], nz = nor[id * 3 + 2];
        pos.push(q.x, q.y, q.z, q.x - nx * fold, q.y - ny * fold, q.z - nz * fold);
        nor.push(E.x, E.y, E.z, E.x, E.y, E.z);
        uvs.push(0, 0, 0, 0);
      }
      index.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }
  }

  return assemble(pos, nor, uvs, index, sides);
}

function assemble(pos, nor, uvs, index, sides) {
  let P = pos, N = nor, U = uvs, I = index;
  if (sides !== 'right') {
    const mp = [], mn = [], mi = [];
    for (let i = 0; i < pos.length; i += 3) { mp.push(pos[i], pos[i + 1], -pos[i + 2]); mn.push(nor[i], nor[i + 1], -nor[i + 2]); }
    for (let i = 0; i < index.length; i += 3) mi.push(index[i], index[i + 2], index[i + 1]);
    if (sides === 'left') { P = mp; N = mn; I = mi; }
    else {
      const off = pos.length / 3;
      P = pos.concat(mp); N = nor.concat(mn); U = uvs.concat(uvs);
      I = index.concat(mi.map((k) => k + off));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}
