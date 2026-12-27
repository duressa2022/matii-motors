import * as THREE from 'three';
import { Surface, cutPanel } from './surface.js';
import { mesh, box, cyl, tube, extrude, merge, group } from './kit.js';
import { WHEELS } from './models.js';

const min = Math.min, max = Math.max;

/** Rounded rectangle, positive inside: [centre x, centre y, half width, half height, corner]. */
const pane = (px, py, [cx, cy, hx, hy, r]) => {
  const dx = Math.abs(px - cx) - hx + r, dy = Math.abs(py - cy) - hy + r;
  return r - Math.hypot(max(dx, 0), max(dy, 0)) - min(max(dx, dy), 0);
};

function lowerSurface(rows) {
  return new Surface(rows.map(([xc, xs, W, yb, ys, yc]) => {
    const h = ys - yb;
    const col = (zf, y) => [xc + (xs - xc) * Math.pow(zf, 3), y, W * zf];
    return [
      col(0.95, yb), col(0.99, yb + h * 0.05), col(1, yb + h * 0.22), col(0.992, yb + h * 0.5), col(0.998, yb + h * 0.78), col(0.992, yb + h * 0.94),
      col(0.955, ys + h * 0.012), col(0.86, ys * 0.8 + yc * 0.2 + h * 0.01), col(0.6, ys * 0.35 + yc * 0.65), col(0.3, yc), col(0, yc),
    ];
  }));
}

function upperSurface(rows) {
  return new Surface(rows.map(([xc, xs, Wb, yb, Wr, yr, yc]) => {
    const col = (z, y) => [xc + (xs - xc) * Math.pow(z / Wb, 2), y, z];
    return [
      col(Wb, yb - 0.06), col(Wb * 0.995, yb + 0.02), col(Wb * 0.55 + Wr * 0.45, yb * 0.55 + yr * 0.45), col(Wr * 1.015, yr - 0.03),
      col(Wr * 0.95, yr + 0.02), col(Wr * 0.68, yr * 0.3 + yc * 0.7 + 0.005), col(Wr * 0.34, yc), col(0, yc),
    ];
  }));
}

export function createBody(mats, spec, logo, quality = 1) {
  const lower = lowerSurface(spec.lower), upper = upperSurface(spec.upper);
  const GAP = 0.0026, res = { nu: Math.round(360 * quality), nv: Math.round(170 * quality) };

  const cowl = (z) => 1.02 - 0.2 * (z / 0.85) ** 2;
  const cabin = (x, z) => min(0.845 - z, cowl(z) - x, x + 2.38);
  const noseCut = (x, z) => x - (2.2 - 0.27 * (z / 0.95) ** 2);
  const hood = (x, z) => min(0.8 - 0.05 * max(0, x - 1.2) - z, x - cowl(z), -noseCut(x, z));
  const tail = (x) => -2.2 - x;
  const arch = (c, R) => (x, y) => { const p = spec.arch; return Math.pow(Math.pow(Math.abs(x - c.x), p) + Math.pow(Math.abs(y - c.y), p), 1 / p) - R; };
  const archF = arch(WHEELS.front, 0.446), archR = arch(WHEELS.rear, 0.446);
  const doorFront = (x) => x - 0.8, doorMid = (x) => x + 0.14, doorRear = (x, y) => x + 1.16 - 0.06 * (y - 0.8);
  const gate = (x, y, z) => min(0.79 - z, y - 0.63, -2.3 - x);
  const sill = 0.47, end = spec.lower[0][3];

  const cut = (mask, o) => cutPanel(lower, mask, { ...res, ...o });
  /** Painted skin plus a dark liner that closes the shut lines from behind. */
  const panel = (shape, holes = () => 1, sides = 'both', material = mats.paint) => {
    const g = group(mesh(cut((x, y, z) => min(shape(x, y, z) - GAP, holes(x, y, z)), { sides }), material));
    const liner = mesh(cut((x, y, z) => min(shape(x, y, z) + 0.012, holes(x, y, z)), { sides, inset: 0.02, fold: 0, nu: res.nu >> 1, nv: res.nv >> 1 }), mats.liner);
    liner.castShadow = false;
    g.add(liner);
    return g;
  };
  const behind = (shape, mat, inset, sides = 'both', o = {}) => mesh(cut(shape, { sides, inset, fold: 0, ...o }), mat);

  /** Find the skin at a given height and width, on the nose (dir 1) or tail (dir -1). */
  const lat = lower.lattice(res.nu, res.nv);
  const ends = { 1: [], '-1': [] };
  for (let i = 0; i < lat.points.length / 3; i++) { const x = lat.points[i * 3]; if (Math.abs(x) > 1.9 && lat.points[i * 3 + 1] < 1.09) ends[Math.sign(x)].push(i); }
  const skin = (y, z, dir) => {
    const side = z < 0 ? -1 : 1, az = Math.abs(z), q = lat.points;
    let best = 1e9, k = 0;
    for (const i of ends[dir]) {
      const d = (q[i * 3 + 1] - y) ** 2 + (q[i * 3 + 2] - az) ** 2;
      if (d < best) { best = d; k = i; }
    }
    let u = (Math.floor(k / (res.nv + 1)) / res.nu) * lower.uMax, v = ((k % (res.nv + 1)) / res.nv) * lower.vMax;
    const cu = (a) => max(0, min(lower.uMax, a)), cv = (a) => max(0, min(lower.vMax, a)), e = 0.01;
    for (let i = 0; i < 6; i++) {
      const p = lower.at(u, v), pu = lower.at(cu(u + e), v).sub(p).divideScalar(e), pv = lower.at(u, cv(v + e)).sub(p).divideScalar(e);
      const det = pu.y * pv.z - pu.z * pv.y; if (Math.abs(det) < 1e-5) break;
      const ey = y - p.y, ez = az - p.z;
      u = cu(u + max(-0.2, min(0.2, (ey * pv.z - ez * pv.y) / det))); v = cv(v + max(-0.2, min(0.2, (pu.y * ez - pu.z * ey) / det)));
    }
    const p = lower.at(u, v), n = lower.normal(u, v);
    return { p: new THREE.Vector3(p.x, p.y, p.z * side), n: new THREE.Vector3(n.x, n.y, n.z * side) };
  };
  /** A bar that follows the skin between two [z, y] points, sunk by depth. */
  const bar = (z0, y0, z1, y1, r, depth, mat, dir, both = true) => {
    const steps = max(4, Math.round(Math.hypot(z1 - z0, y1 - y0) / 0.06)), geos = [];
    for (const s of both ? [1, -1] : [1]) {
      const pts = [];
      for (let i = 0; i <= steps; i++) { const t = i / steps, h = skin(y0 + (y1 - y0) * t, s * (z0 + (z1 - z0) * t), dir); pts.push([h.p.x - h.n.x * depth, h.p.y, h.p.z - h.n.z * depth]); }
      geos.push(tube(pts, r, steps * 4, 10));
    }
    return mesh(merge(geos), mat);
  };
  const badge = (y, size, dir, lift = 0.006) => {
    const h = skin(y, 0, dir);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 0.9), new THREE.MeshStandardMaterial({ map: logo, transparent: true, metalness: 0.6, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.copy(h.p).addScaledVector(h.n, lift); m.rotation.y = dir * Math.PI / 2; m.renderOrder = 2;
    return m;
  };
  /** Inner wheel arch, so there is no daylight between tyre and body. */
  const archLiner = (c, s) => {
    const r = 0.49, m = mesh(new THREE.CylinderGeometry(r, r, 0.4, 48, 1, true, 0.02, Math.PI - 0.04).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), mats.liner, [c.x, c.y - 0.03, s * 0.76]);
    m.castShadow = false;
    m.add(new THREE.Mesh(new THREE.RingGeometry(0.2, r, 48, 1, 0, Math.PI), mats.liner));
    m.children[0].position.z = s * -0.19;
    return m;
  };

  // ---- Nose
  const { skirt } = spec, chrome = mats.chrome;
  const grille = (y, z) => pane(z, y, spec.grille), lamp = (y, z) => pane(z, y, spec.lamp);
  const intake = (y, z) => pane(z, y, spec.intake);
  const nose = panel((x, y, z) => min(noseCut(x, z), y - skirt.front), (x, y, z) => min(archF(x, y), -grille(y, z), -lamp(y, z), -intake(y, z)));
  nose.add(
    behind((x, y, z) => min(noseCut(x, z) + 0.004, skirt.front - 0.004 - y, y - end - 0.02, archF(x, y)), mats.trim, 0.004, 'both', { fold: 0.02 }),
    behind((x, y, z) => min(x - 1.7, max(grille(y, z), intake(y, z)) + 0.02), mats.grille, 0.05),
    behind((x, y, z) => min(x - 1.7, lamp(y, z) + 0.012), mats.gloss, 0.034),
  );
  const lens = behind((x, y, z) => min(x - 1.7, lamp(y, z) - 0.001), mats.lens, 0.003); lens.castShadow = false; lens.renderOrder = 4; nose.add(lens);
  const [, gy, gw] = spec.grille;
  for (const y of [gy - 0.024, gy, gy + 0.024]) nose.add(bar(0, y, gw - 0.015, y, 0.0065, 0.012, mats.machined, 1));
  nose.add(bar(0, spec.intake[1], 0.6, spec.intake[1], 0.008, 0.014, mats.machined, 1));
  for (const [z0, y0, z1, y1] of spec.drl) nose.add(bar(z0, y0, z1, y1, 0.0055, 0.012, mats.head, 1));
  const eye = (y, z, r) => {
    const h = skin(y, z, 1), g = group(mesh(cyl(r, r, 0.03, 'z'), chrome), mesh(cyl(r * 0.78, r * 0.78, 0.004, 'z'), mats.head, [0, 0, 0.016]));
    g.position.copy(h.p).addScaledVector(h.n, -0.03); g.rotation.y = Math.PI / 2; nose.add(g);
  };
  for (const s of [-1, 1]) for (const z of spec.eyes) eye(spec.lamp[1] + 0.006, s * z, 0.021);
  nose.add(badge(gy, 0.09, 1, 0.008));
  const fp = skin(0.7, 0, 1).p.x; nose.add(mesh(box(0.014, 0.115, 0.5, 0.005), mats.black, [fp + 0.002, 0.7, 0]), mesh(box(0.012, 0.095, 0.47, 0.004), mats.plate, [fp + 0.006, 0.7, 0]));

  // ---- Tail and tailgate
  const tl = (y, z) => pane(z, y, spec.tail), bandAt = (y, z) => pane(z, y, spec.band);
  const rear = panel((x, y, z) => min(tail(x), -gate(x, y, z), y - skirt.rear, -cabin(x, z)), (x, y, z) => min(archR(x, y), x < -2.2 ? -tl(y, z) : 1));
  rear.add(
    behind((x, y) => min(tail(x) + 0.004, skirt.rear - 0.004 - y, y - end - 0.02, archR(x, y)), mats.trim, 0.004, 'both', { fold: 0.02 }),
    behind((x, y, z) => min(-2.1 - x, tl(y, z) + 0.012), mats.tailGlass, 0.012),
  );
  for (const [z0, y0, z1, y1] of spec.tailLines) rear.add(bar(z0, y0, z1, y1, 0.0075, 0.009, mats.tail, -1));

  const tailgate = panel((x, y, z) => min(gate(x, y, z), -cabin(x, z)), (x, y, z) => min(-tl(y, z), -bandAt(y, z)));
  tailgate.add(behind((x, y, z) => min(-2.2 - x, bandAt(y, z) + 0.01), mats.gloss, 0.006));
  const plateAt = skin(0.76, 0, -1).p.x;
  tailgate.add(mesh(box(0.012, 0.125, 0.54, 0.005), mats.black, [plateAt - 0.002, 0.77, 0]), mesh(box(0.012, 0.105, 0.5, 0.004), mats.plate, [plateAt - 0.007, 0.77, 0]));
  tailgate.add(badge(spec.band[1], 0.085, -1, 0.005));

  const bonnet = panel((x, y, z) => hood(x, z));

  // ---- Sides
  const fenders = {}, frontDoors = {}, rearDoors = {}, quarters = {}, sills = {};
  for (const side of ['right', 'left']) {
    const s = side === 'right' ? 1 : -1, W = spec.lower[10][2];
    fenders[side] = panel((x, y, z) => min(-noseCut(x, z), -hood(x, z), -cabin(x, z), doorFront(x)), (x, y, z) => min(archF(x, y), z > 0.4 ? 1 : -1, y - sill + 0.02), side);
    fenders[side].add(archLiner(WHEELS.front, s));
    fenders[side].add(mesh(extrude([[0.83, 0.62], [0.9, 0.62], [0.93, 1.04], [0.85, 1.04]], 0.012, 0.004), mats.gloss, [0, 0, s * (W + 0.006)]), mesh(extrude([[0.848, 0.64], [0.862, 0.64], [0.885, 1.02], [0.868, 1.02]], 0.016, 0.003), chrome, [0, 0, s * (W + 0.009)]));

    const handle = (x) => mesh(box(0.21, 0.03, 0.01, 0.004), mats.gloss, [x, 1.0, s * (W + 0.002)]);
    frontDoors[side] = panel((x, y, z) => min(-doorFront(x), doorMid(x), y - sill, -cabin(x, z)), undefined, side);
    frontDoors[side].add(handle(0.0),
      mesh(extrude([[-0.02, -0.075], [0.09, -0.08], [0.13, -0.02], [0.11, 0.075], [0.02, 0.09], [-0.03, 0.04]], 0.2, 0.025, true), mats.paint, [0.6, 1.24, s * 1.075], [0, s * -0.1, 0]),
      mesh(box(0.004, 0.13, 0.165, 0.002), mats.machined, [0.566, 1.243, s * 1.075], [0, s * -0.1, 0]),
      mesh(box(0.07, 0.035, 0.16, 0.012), mats.gloss, [0.65, 1.165, s * 0.95]));
    rearDoors[side] = panel((x, y, z) => min(-doorMid(x), doorRear(x, y), y - sill, -cabin(x, z)), (x, y) => archR(x, y), side);
    rearDoors[side].add(handle(-0.96));
    quarters[side] = panel((x, y, z) => min(-doorRear(x, y), -tail(x), -cabin(x, z)), (x, y, z) => min(archR(x, y), z > 0.3 ? 1 : -1, y - sill + 0.02), side);
    quarters[side].add(archLiner(WHEELS.rear, s));

    sills[side] = group(behind((x, y) => min(sill - 0.003 - y, y - 0.38, x + 1.1, 1.1 - x, archF(x, y), archR(x, y)), mats.gloss, -0.004, side, { fold: 0.02 }));
    sills[side].add(mesh(box(1.7, 0.01, 0.01, 0.004), mats.machined, [0, 0.482, s * (W + 0.001)]));
  }

  // ---- Greenhouse. Column 3 of the patch is the roof rail.
  const cutUp = (mask, o) => cutPanel(upper, mask, { nu: Math.round(260 * quality), nv: Math.round(120 * quality), ...o });
  const RAIL = 3.1, { base, top } = spec.pillar, belt = base[1];
  const aPillar = (x, y) => base[0] + ((top[0] - base[0]) * (y - base[1])) / (top[1] - base[1]) - x;
  const inWind = (x, y, z, a, v) => min(a - spec.uWind, v - RAIL - 0.1, y - 1.1);
  const inBack = (x, y, z, a, v) => min(spec.uBack - a, v - RAIL - 0.12, y - belt - 0.06);
  const inSide = (x, y, z, a, v) => min(RAIL - 0.32 - v, y - belt, max(...spec.windows.map(([lo, hi]) => min(x - lo - (lo < -1.5 ? (y - belt) * 0.36 : 0), hi - x))), aPillar(x, y));
  const solid = (...a) => min(-inWind(...a), -inBack(...a), -inSide(...a), a[1] - 1.06, 14.7 - a[3], a[3] - 0.15);
  const isRoof = (x, y, z, a, v) => min(v - RAIL + 0.16, a - spec.uBack + 0.12, spec.uWind + 0.12 - a);
  const skinUp = (mask, mat) => group(mesh(cutUp(mask), mat), Object.assign(mesh(cutUp(mask, { inset: 0.016, fold: 0, nu: 130, nv: 60 }), mats.liner), { castShadow: false }));
  const roof = skinUp((...a) => min(solid(...a), isRoof(...a) - 0.001), mats.gloss);
  const pillarShape = (...a) => min(solid(...a), -isRoof(...a) - 0.001);
  const pillars = skinUp(pillarShape, mats.gloss);
  // Everything on the roof is seated on the patch itself
  const ul = upper.lattice(120, 60).points;
  const roofY = (x, z) => { let b = 1e9, y = 0; for (let k = 0; k < ul.length; k += 3) { if (ul[k + 1] < 1.6) continue; const d = (ul[k] - x) ** 2 + (ul[k + 2] - Math.abs(z)) ** 2; if (d < b) { b = d; y = ul[k + 1]; } } return y; };
  const back = spec.upper[4][0], edge = roofY(back + 0.05, 0);
  roof.add(mesh(extrude([[back + 0.2, edge + 0.018], [back - 0.13, edge - 0.02], [back - 0.14, edge - 0.036], [back + 0.1, edge - 0.03]], 1.3, 0.008), mats.gloss));
  const finX = back + 0.42;
  roof.add(mesh(extrude([[0.14, -0.015], [-0.03, 0.062], [-0.075, 0.058], [-0.08, -0.015]], 0.03, 0.01), mats.gloss, [finX, roofY(finX, 0), 0]));

  const glass = (mask, sides = 'both') => { const m = mesh(cutUp((...a) => mask(...a) + 0.03, { sides, inset: 0.009, fold: 0 }), mats.glass); m.castShadow = false; m.renderOrder = 5; return m; };
  return {
    nose, rear, tailgate, bonnet, fenders, frontDoors, rearDoors, quarters, sills, roof, pillars,
    windscreen: group(glass(inWind)), backlight: group(glass(inBack)),
    sideGlass: { right: group(glass(inSide, 'right')), left: group(glass(inSide, 'left')) },
  };
}
