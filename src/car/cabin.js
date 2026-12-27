import * as THREE from 'three';
import { mesh, box, cyl, tube, extrude, merge, moved, group } from './kit.js';

export function createSeat(mats) {
  const g = new THREE.Group();
  const cushion = [[0.27, 0.12], [0.25, 0.19], [0.05, 0.15], [-0.14, 0.13], [-0.2, 0.2], [-0.33, 0.62], [-0.38, 0.8], [-0.44, 0.8], [-0.43, 0.6], [-0.31, 0.16], [-0.24, 0.05], [0.1, 0.05]];
  g.add(mesh(extrude(cushion, 0.36, 0.03, true), mats.leather));
  const bolster = [[0.27, 0.1], [0.25, 0.23], [0.04, 0.225], [-0.08, 0.23], [-0.18, 0.4], [-0.27, 0.62], [-0.36, 0.72], [-0.43, 0.66], [-0.36, 0.3], [-0.26, 0.04], [0.1, 0.03]];
  for (const s of [-1, 1]) g.add(mesh(extrude(bolster, 0.08, 0.03, true), mats.suede, [0, 0, s * 0.2]));
  const flutes = [];
  for (let i = 0; i < 6; i++) flutes.push(tube([[-0.186, 0.24, 0], [-0.245, 0.4, 0], [-0.305, 0.58, 0]].map(([x, y]) => [x, y, (i - 2.5) * 0.045]), 0.013, 20, 8));
  g.add(mesh(merge(flutes), mats.leather));
  g.add(mesh(extrude([[-0.26, 0.02], [-0.33, 0.16], [-0.46, 0.6], [-0.475, 0.82], [-0.45, 0.82], [-0.42, 0.6], [-0.3, 0.12]], 0.4, 0.012, true), mats.carbon));
  g.add(mesh(box(0.4, 0.03, 0.36, 0.01), mats.black, [0.02, 0.015, 0]));
  for (const s of [-1, 1]) g.add(mesh(box(0.006, 0.42, 0.045, 0.002), mats.accent, [-0.262, 0.5, s * 0.085], [0, 0, 0.33]));
  return g;
}

export function createCockpit(mats) {
  const g = new THREE.Group(), add = (geo, mat, pos, rot) => { const m = mesh(geo, mat, pos, rot); g.add(m); return m; };
  add(extrude([[0.98, 0.42], [0.99, 0.74], [0.8, 0.79], [0.6, 0.77], [0.53, 0.72], [0.58, 0.63], [0.72, 0.57], [0.8, 0.42]], 1.34, 0.025), mats.suede);
  add(extrude([[0.6, 0.62], [0.545, 0.7], [0.56, 0.71], [0.615, 0.63]], 1.3, 0.006), mats.leather);
  add(box(0.012, 0.09, 0.3, 0.005), mats.screen, [0.535, 0.785, -0.36], [0, 0, 0.2]);
  add(box(0.012, 0.12, 0.2, 0.005), mats.gloss, [0.5, 0.65, 0], [0, 0, 0.4]);
  // Centre console
  add(extrude([[0.62, 0.3], [0.6, 0.6], [0.48, 0.62], [0.2, 0.46], [-0.36, 0.43], [-0.38, 0.28]], 0.2, 0.025), mats.suede);
  add(box(0.5, 0.012, 0.13, 0.005), mats.carbon, [-0.05, 0.458, 0], [0, 0, 0.035]);
  add(cyl(0.024, 0.028, 0.03, 'y'), mats.machined, [0.08, 0.478, 0]);
  for (let i = 0; i < 3; i++) add(cyl(0.01, 0.01, 0.018, 'y'), mats.machined, [-0.04 - i * 0.04, 0.475, 0]);

  // Steering wheel
  const w = new THREE.Group();
  const pts = [];
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push([Math.cos(a) * 0.172, Math.max(-0.128, Math.sin(a) * 0.165), 0]); }
  w.add(mesh(tube(pts, 0.0155, 120, 16, true), mats.suede), mesh(box(0.09, 0.075, 0.035, 0.016), mats.black, [0, 0, 0.018]));
  w.add(mesh(merge([moved(box(0.28, 0.03, 0.014, 0.006), 0, 0.005, 0.01), moved(box(0.035, 0.12, 0.014, 0.006), 0, -0.07, 0.01)]), mats.carbon));
  w.add(mesh(box(0.02, 0.03, 0.036, 0.004), mats.accent, [0, 0.165, 0]), mesh(cyl(0.022, 0.022, 0.05, 'z'), mats.black, [0, 0, -0.03]));
  w.position.set(0.4, 0.68, -0.36); w.rotation.set(0, -Math.PI / 2, 0); w.rotateX(-0.36); g.add(w);
  g.add(mesh(cyl(0.026, 0.026, 0.2, 'x'), mats.black, [0.52, 0.65, -0.36], [0, 0, -0.36]));
  return g;
}

/** Three-place rear bench. */
export function createBench(mats) {
  const g = new THREE.Group();
  const base = [[0.26, 0.1], [0.25, 0.2], [0.05, 0.2], [-0.2, 0.17], [-0.24, 0.08], [0.1, 0.05]];
  const back = [[-0.12, 0.14], [-0.2, 0.36], [-0.29, 0.66], [-0.38, 0.66], [-0.36, 0.4], [-0.27, 0.1]];
  for (const z of [-0.45, 0, 0.45]) {
    const w = z ? 0.46 : 0.42;
    g.add(mesh(extrude(base, w, 0.03, true), mats.leather, [0, 0, z]), mesh(extrude(back, w, 0.03, true), mats.leather, [0, 0, z]));
    g.add(mesh(box(0.08, 0.15, 0.24, 0.035), mats.leather, [-0.35, 0.77, z], [0, 0, 0.12]), mesh(cyl(0.007, 0.007, 0.1), mats.machined, [-0.34, 0.68, z]));
  }
  g.add(mesh(box(0.42, 0.06, 1.3, 0.02), mats.black, [0.02, 0.04, 0]));
  return g;
}
