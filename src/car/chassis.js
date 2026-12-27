import * as THREE from 'three';
import { mesh, box, cyl, tube, rod, spring, extrude, merge, moved, group } from './kit.js';
import { WHEELS } from './models.js';

/** Double wishbones, coilovers, uprights and driveshafts for one axle. */
export function createAxle(mats, end) {
  const { x, y, z } = WHEELS[end], g = new THREE.Group(), dir = end === 'front' ? 1 : -1;
  const hub = z - WHEELS.w / 2 - 0.01, arms = [], frame = [];
  for (const s of [-1, 1]) {
    const lo = [x, y - 0.13, s * hub], hi = [x - 0.02, y + 0.15, s * (hub - 0.03)];
    for (const dx of [-0.19, 0.19]) { arms.push(rod([x + dx, y - 0.12, s * 0.34], lo, 0.018)); arms.push(rod([x + dx * 0.8, y + 0.13, s * 0.42], hi, 0.014)); }
    arms.push(rod([x - 0.13 * dir, y - 0.02, s * 0.3], [x - 0.12 * dir, y - 0.02, s * hub], 0.01));
    g.add(mesh(box(0.1, 0.36, 0.05, 0.02), mats.alu, [x, y, s * hub]), mesh(cyl(0.065, 0.065, 0.09, 'z'), mats.steel, [x, y, s * (hub + 0.04)]));
    for (const p of [lo, hi]) g.add(mesh(new THREE.SphereGeometry(0.023, 16, 12), mats.steel, p));
    const top = new THREE.Vector3(x + 0.07, y + 0.44, s * 0.47), bot = new THREE.Vector3(x + 0.07, y - 0.1, s * (hub - 0.19));
    const c = group(mesh(spring(0.056, 0.0095, 0.32, 6), mats.accent, [0, 0.09, 0]), mesh(cyl(0.028, 0.028, 0.36, 'y'), mats.machined, [0, 0.08, 0]), mesh(cyl(0.037, 0.037, 0.24, 'y'), mats.black, [0, -0.16, 0]), mesh(cyl(0.064, 0.064, 0.012, 'y'), mats.black, [0, -0.07, 0]), mesh(cyl(0.064, 0.05, 0.024, 'y'), mats.black, [0, 0.26, 0]));
    c.position.copy(top).add(bot).multiplyScalar(0.5);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bot).normalize());
    g.add(c, mesh(rod([x, y, s * 0.1], [x, y, s * hub], 0.019), mats.steel));
    for (const zz of [0.2, hub - 0.07]) g.add(mesh(merge([0, 1, 2, 3].map((i) => moved(cyl(0.045 - i * 0.004, 0.045 - i * 0.004, 0.012, 'z', 24), x, y, s * (zz + i * 0.016)))), mats.rubber));
    for (const dx of [-0.24, 0.24]) frame.push(rod([x + dx, y - 0.13, s * 0.34], [x + dx, y + 0.1, s * 0.42], 0.018));
  }
  for (const dx of [-0.24, 0.24]) frame.push(rod([x + dx, y - 0.13, -0.36], [x + dx, y - 0.13, 0.36], 0.02));
  // Differential
  g.add(mesh(new THREE.SphereGeometry(0.105, 32, 20), mats.cast, [x, y, 0]), mesh(cyl(0.05, 0.07, 0.16, 'x'), mats.cast, [x - 0.12 * dir, y, 0]));
  if (end === 'front') {
    g.add(mesh(cyl(0.024, 0.024, 0.6, 'z'), mats.alu, [x - 0.13, y - 0.04, 0]));
    g.add(mesh(box(0.05, 0.44, 0.86, 0.01), mats.black, [2.06, 0.76, 0]), mesh(merge([...Array(28)].map((_, i) => moved(box(0.055, 0.41, 0.004, 0.001), 2.06, 0.76, -0.4 + i * 0.0296))), mats.alu));
    g.add(mesh(box(0.05, 0.1, 1.1, 0.015), mats.alu, [2.18, 0.6, 0]));
  } else g.add(mesh(box(0.05, 0.1, 1.2, 0.015), mats.alu, [-2.4, 0.56, 0]));
  g.add(mesh(merge(arms), mats.black), mesh(merge(frame), mats.steel));
  return g;
}

/** Ladder frame, driveline and exhaust. */
export function createFrame(mats) {
  const g = new THREE.Group(), add = (geo, mat, pos, rot) => g.add(mesh(geo, mat, pos, rot));
  const topY = [[2.15, 0.62], [1.95, 0.62], [1.75, 0.66], [1.15, 0.66], [0.85, 0.5], [-0.9, 0.5], [-1.15, 0.66], [-1.8, 0.66], [-2.1, 0.6], [-2.38, 0.6]];
  const rail = [...topY, ...topY.slice().reverse().map(([x, y]) => [x, y - 0.12])].reverse();
  for (const s of [-1, 1]) add(extrude(rail, 0.075, 0.008), mats.frame, [0, 0, s * 0.45]);
  for (const [x, y] of [[0.62, 0.43], [0.0, 0.43], [-0.62, 0.43], [-1.86, 0.58], [-2.3, 0.54]]) add(box(0.09, 0.075, 0.86, 0.012), mats.frame, [x, y, 0]);
  for (const s of [-1, 1]) for (const x of [0.62, 0.0, -0.62]) add(box(0.08, 0.05, 0.34, 0.012), mats.frame, [x, 0.46, s * 0.65]);
  // Propshafts, tank, exhaust
  add(cyl(0.035, 0.035, 1.72, 'x'), mats.steel, [-0.46, 0.4, 0]);
  add(cyl(0.028, 0.028, 0.8, 'x'), mats.steel, [0.9, 0.36, 0.15]);
  add(box(0.6, 0.17, 0.34, 0.05), mats.black, [-0.62, 0.4, -0.24]);
  for (const s of [-1, 1]) add(tube([[0.5, 0.56, s * 0.2], [0.2, 0.4, s * 0.24], [-0.9, 0.38, s * 0.25], [-1.3, 0.62, s * 0.27], [-1.7, 0.62, s * 0.28], [-1.95, 0.45, s * 0.42], [-2.38, 0.43, s * 0.6]], 0.026, 100, 14), mats.titanium);
  add(cyl(0.08, 0.08, 0.6, 'z', 36), mats.titanium, [-1.99, 0.45, 0]);
  return g;
}

/** Floor, tunnel, bulkhead and load bed. Arrives with the cabin so the rails can be seen first. */
export function createFloor(mats) {
  const g = new THREE.Group(), add = (geo, mat, pos) => g.add(mesh(geo, mat, pos));
  add(box(1.95, 0.018, 1.7, 0.006), mats.black, [-0.17, 0.525, 0]);
  add(box(1.75, 0.09, 0.3, 0.04), mats.black, [-0.17, 0.56, 0]);
  add(extrude([[0.8, 0.52], [0.86, 0.52], [1.0, 0.76], [1.0, 1.06], [0.95, 1.06], [0.95, 0.78]], 1.62, 0.01), mats.black);
  add(extrude([[-1.12, 0.52], [-1.14, 0.8], [-2.34, 0.8], [-2.34, 0.775], [-1.17, 0.775], [-1.15, 0.52]], 1.16, 0.008), mats.black);
  return g;
}
