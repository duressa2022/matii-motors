import * as THREE from 'three';
import { mesh, box, cyl, tube, rod, extrude, merge, moved, flipZ, group } from './kit.js';
import { wordmark } from './materials.js';

/** 90 degree V8 with its gearbox, crank along x, nose towards +x. Origin is the crank centre. */
export function createEngine(mats) {
  const root = new THREE.Group(), pulleys = [];
  const add = (geo, mat, pos, rot) => { const m = mesh(geo, mat, pos, rot); root.add(m); return m; };

  // Block and sump
  add(extrude([[-0.13, -0.12], [0.13, -0.12], [0.17, 0.02], [0.24, 0.13], [0.09, 0.22], [-0.09, 0.22], [-0.24, 0.13], [-0.17, 0.02]], 0.56, 0.012).rotateY(Math.PI / 2), mats.cast);
  add(box(0.5, 0.07, 0.27, 0.02), mats.alu, [0, -0.145, 0]);
  add(merge([...Array(9)].map((_, i) => moved(box(0.008, 0.055, 0.29, 0.003), -0.2 + i * 0.05, -0.145, 0))), mats.alu);

  for (const s of [-1, 1]) {
    const bank = new THREE.Group();
    bank.rotation.x = s * Math.PI / 4;
    root.add(bank);
    const b = (geo, mat, pos) => { const m = mesh(geo, mat, pos); bank.add(m); return m; };
    b(box(0.55, 0.13, 0.17, 0.012), mats.cast, [0, 0.2, 0]);
    b(box(0.55, 0.09, 0.205, 0.012), mats.alu, [0, 0.305, 0]);
    b(box(0.54, 0.065, 0.2, 0.028), mats.accent, [0, 0.375, 0]);
    for (const z of [-0.062, 0.062]) b(merge([...Array(5)].map((_, i) => moved(box(0.5, 0.008, 0.005, 0.002), 0, 0.409, z + (i - 2) * 0.011))), mats.machined);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.047), new THREE.MeshStandardMaterial({ map: wordmark('MATI'), transparent: true, metalness: 0.8, roughness: 0.3 }));
    plate.rotation.set(-Math.PI / 2, 0, s > 0 ? 0 : Math.PI); plate.position.set(0, 0.4095, 0); bank.add(plate);
    const bolts = [];
    for (let i = 0; i < 6; i++) for (const z of [-0.094, 0.094]) bolts.push(moved(cyl(0.007, 0.007, 0.022, 'y', 6), -0.24 + i * 0.096, 0.378, z));
    b(merge(bolts), mats.machined);

    // Headers: four runners sweeping into a collector
    const runners = [], flanges = [];
    for (let i = 0; i < 4; i++) {
      const x = 0.2 - i * 0.133;
      runners.push(tube([[x, 0.235, s * 0.32], [x - 0.005, 0.235, s * 0.39], [x - 0.05, 0.17, s * 0.425], [-0.22 + (0.2 - i * 0.133) * 0.25, 0.05, s * (0.405 - (i % 2) * 0.035)], [-0.36, -0.01, s * 0.36]], 0.0185, 40, 14));
      flanges.push(moved(box(0.07, 0.06, 0.012, 0.006), x, 0.235, s * 0.318));
    }
    add(merge(runners), mats.titanium); add(merge(flanges), mats.steel);
    add(tube([[-0.34, -0.005, s * 0.36], [-0.48, -0.02, s * 0.33], [-0.72, -0.02, s * 0.27], [-0.95, 0.0, s * 0.2]], 0.034, 32, 20), mats.titanium);

    // Inlet: throttle trumpets into a carbon plenum
    const tr = [];
    for (let i = 0; i < 4; i++) { const x = 0.2 - i * 0.133; tr.push(tube([[x, 0.255, s * 0.12], [x, 0.33, s * 0.1], [x, 0.375, s * 0.07]], 0.025, 14, 18)); }
    add(merge(tr), mats.machined);
  }
  add(box(0.54, 0.075, 0.2, 0.034), mats.carbon, [0, 0.41, 0]);
  add(box(0.4, 0.012, 0.09, 0.005), mats.accent, [0, 0.449, 0]);
  add(cyl(0.05, 0.05, 0.09, 'x'), mats.machined, [0.3, 0.415, 0]);
  add(new THREE.TorusGeometry(0.052, 0.007, 12, 40).rotateY(Math.PI / 2), mats.steel, [0.335, 0.415, 0]);

  // Front drive
  const px = 0.315;
  const wheels = [[0, -0.01, 0.085], [0.15, 0.1, 0.045], [0.12, 0.25, 0.04], [-0.12, 0.25, 0.04], [-0.15, 0.1, 0.05]];
  for (const [z, y, r] of wheels) {
    const p = group(mesh(cyl(r, r, 0.034, 'x', 48), mats.black), mesh(cyl(r * 0.82, r * 0.82, 0.038, 'x', 48), mats.machined), mesh(cyl(r * 0.3, r * 0.3, 0.05, 'x', 6), mats.steel));
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; p.add(mesh(cyl(r * 0.13, r * 0.13, 0.0395, 'x', 16), mats.liner, [0.0003, Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56])); }
    p.position.set(px, y, z); root.add(p); pulleys.push({ node: p, rate: 0.085 / r });
  }
  const belt = [];
  const hull = [[0, -0.01, 0.085, Math.PI, 2 * Math.PI], [0.15, 0.1, 0.045, -0.5, 0.4], [0.12, 0.25, 0.04, 0.2, 1.57], [-0.12, 0.25, 0.04, 1.57, 2.94], [-0.15, 0.1, 0.05, 2.74, 3.6]];
  for (const [z, y, r, a0, a1] of hull) for (let i = 0; i <= 8; i++) { const a = a0 + ((a1 - a0) * i) / 8; belt.push([px, y + Math.sin(a) * (r + 0.003), z + Math.cos(a) * (r + 0.003)]); }
  const beltGeo = tube(belt, 0.004, 240, 8, true); beltGeo.translate(-px, 0, 0); beltGeo.scale(3, 1, 1); beltGeo.translate(px, 0, 0);
  add(beltGeo, mats.rubber);

  // Gearbox
  add(cyl(0.2, 0.17, 0.12, 'x', 48), mats.cast, [-0.34, 0.03, 0]);
  add(cyl(0.165, 0.115, 0.42, 'x', 40), mats.alu, [-0.6, 0.02, 0]);
  add(merge([...Array(6)].map((_, i) => moved(cyl(0.166 - i * 0.008, 0.166 - i * 0.008, 0.009, 'x', 40), -0.44 - i * 0.055, 0.02, 0))), mats.cast);
  add(cyl(0.07, 0.07, 0.14, 'x', 32), mats.steel, [-0.86, 0.02, 0]);
  add(box(0.2, 0.12, 0.16, 0.03), mats.cast, [-0.72, -0.04, 0.12]);

  // Fluid lines
  add(tube([[0.27, 0.32, 0.1], [0.36, 0.37, 0.18], [0.3, 0.28, 0.33], [0.05, 0.12, 0.4]], 0.012, 48), mats.rubber);
  add(tube([[0.27, 0.32, -0.1], [0.37, 0.36, -0.2], [0.32, 0.2, -0.36], [0.1, 0.02, -0.38]], 0.012, 48), mats.rubber);
  return { root, pulleys };
}
