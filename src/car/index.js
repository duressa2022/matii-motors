import * as THREE from 'three';
import { createMaterials } from './materials.js';
import { createWheel } from './wheel.js';
import { createEngine } from './engine.js';
import { createAxle, createFrame, createFloor } from './chassis.js';
import { createSeat, createBench, createCockpit } from './cabin.js';
import { createBody } from './body.js';
import { CAR, WHEELS } from './models.js';

/** Scroll stage each group of parts belongs to. Matches the sections in index.html. */
export const STAGE = { hero: 0, wheels: 1, ends: 2, engine: 3, chassis: 4, cabin: 5, body: 6, glass: 7, night: 8, finish: 9, end: 10 };

const easeOut = (t) => 1 - Math.pow(1 - t, 4);
const clamp01 = (t) => Math.max(0, Math.min(1, t));

export async function createCar({ logo, quality = 1, onProgress = () => {} } = {}) {
  const breathe = async (p) => { onProgress(p); await new Promise((r) => setTimeout(r)); };
  const mats = createMaterials();
  const root = new THREE.Group();
  const parts = [], wheels = [];

  /**
   * from: where the part starts, relative to its home. order: 0..1 within the stage.
   * apart: offset used by "Take it apart".
   */
  const part = (obj, stage, { from = [0, 0, 0], turn = [0, 0, 0], order = 0, apart = [0, 0, 0], pivot }) => {
    let node = obj;
    if (pivot) { node = new THREE.Group(); obj.position.set(-pivot[0], -pivot[1], -pivot[2]); node.add(obj); node.position.set(...pivot); }
    const p = { node, stage, order, from: new THREE.Vector3(...from), turn, apart: new THREE.Vector3(...apart), home: node.position.clone(), rot: node.rotation.clone() };
    parts.push(p); root.add(node);
    return p;
  };

  await breathe(0.04);
  part(createAxle(mats, 'front'), STAGE.ends, { from: [5.5, 0, 0], order: 0, apart: [0.35, -0.02, 0] });
  part(createAxle(mats, 'rear'), STAGE.ends, { from: [-5.5, 0, 0], order: 0.1, apart: [-0.35, -0.02, 0] });
  const engine = createEngine(mats);
  engine.root.position.set(1.36, 0.64, 0);
  const enginePart = part(engine.root, STAGE.engine, { from: [0, 3.6, 0], turn: [0, 1.5, 0], apart: [0.35, 1.0, 0] });
  await breathe(0.15);
  part(createFrame(mats), STAGE.chassis, { from: [0, 3.4, 0], turn: [0, 0, 0.12], apart: [0, 0.1, 0] });
  part(createFloor(mats), STAGE.cabin, { from: [0, 3.2, 0], order: 0, apart: [0, 0.35, 0] });
  const cockpit = createCockpit(mats); cockpit.position.set(0, 0.36, 0);
  part(cockpit, STAGE.cabin, { from: [0, 3.2, 0], order: 0.12, apart: [0.1, 0.6, 0] });
  const bench = createBench(mats); bench.position.set(-0.86, 0.62, 0);
  part(bench, STAGE.cabin, { from: [0, 3, 0], order: 0.5, apart: [-0.2, 0.6, 0] });
  for (const s of [-1, 1]) {
    const seat = createSeat(mats); seat.position.set(0.05, 0.6, s * 0.38);
    part(seat, STAGE.cabin, { from: [0, 3, 0], turn: [0, s * 1.2, 0], order: s < 0 ? 0.25 : 0.4, apart: [0, 0.6, 0] });
  }

  await breathe(0.35);
  for (const end of ['front', 'rear']) for (const s of [1, -1]) {
    const c = WHEELS[end], wheel = createWheel(mats, { radius: WHEELS.r, width: WHEELS.w, ...CAR.wheel });
    const holder = new THREE.Group();
    holder.add(wheel.root);
    if (s < 0) wheel.root.rotation.y = Math.PI;
    // Calipers sit behind the front axle and ahead of the rear one
    wheel.caliper.rotation.z = (end === 'front') === (s > 0) ? Math.PI : 0;
    holder.position.set(c.x, c.y, s * c.z);
    const hero = end === 'front' && s > 0, dir = end === 'front' ? 1 : -1;
    const p = part(holder, STAGE.wheels, { from: [dir * 6, 0, 0], order: hero ? 0 : end === 'rear' ? (s > 0 ? 0.1 : 0.35) : 0.55, apart: [0, 0, s * 0.95] });
    p.hero = hero;
    wheels.push({ ...wheel, part: p, side: s, end, holder });
  }
  await breathe(0.45);
  const body = createBody(mats, CAR, logo, quality);
  part(body.nose, STAGE.ends, { from: [6, 0, 0], order: 0.45, apart: [1.05, 0, 0] });
  part(body.rear, STAGE.ends, { from: [-6, 0, 0], order: 0.55, apart: [-0.8, 0, 0] });
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    const near = s > 0 ? 0 : 0.05;
    part(body.sills[side], STAGE.body, { from: [0, 0, s * 4.8], order: near, apart: [0, -0.02, s * 0.5] });
    part(body.quarters[side], STAGE.body, { from: [-1, 0.4, s * 5], order: 0.08 + near, apart: [-0.4, 0.05, s * 0.8] });
    part(body.fenders[side], STAGE.body, { from: [1, 0.4, s * 5], order: 0.18 + near, apart: [0.35, 0.05, s * 0.8] });
    part(body.rearDoors[side], STAGE.body, { from: [0.3, 0.2, s * 4.8], turn: [0, s * 0.9, 0], order: 0.3 + near, apart: [-0.1, 0.05, s * 1.35], pivot: [-0.14, 0.8, s * 0.97] });
    part(body.frontDoors[side], STAGE.body, { from: [0.4, 0.2, s * 4.8], turn: [0, s * 0.9, 0], order: 0.4 + near, apart: [0.1, 0.05, s * 1.35], pivot: [0.8, 0.8, s * 0.97] });
    part(body.sideGlass[side], STAGE.glass, { from: [0, 0.5, s * 4.8], order: 0.4 + near, apart: [0, 0.7, s * 0.7] });
  }
  part(body.tailgate, STAGE.body, { from: [-4, 0.6, 0], order: 0.5, apart: [-1.5, 0.05, 0] });
  part(body.bonnet, STAGE.body, { from: [0.6, 3.4, 0], turn: [0, 0, -0.5], order: 0.58, apart: [0.9, 0.95, 0] });
  part(body.pillars, STAGE.body, { from: [0, 3.4, 0], order: 0.66, apart: [0, 0.95, 0] });
  part(body.roof, STAGE.body, { from: [0, 3.6, 0], order: 0.78, apart: [0, 1.45, 0] });
  part(body.windscreen, STAGE.glass, { from: [1.2, 3.2, 0], turn: [0, 0, 0.3], order: 0, apart: [0.6, 0.95, 0] });
  part(body.backlight, STAGE.glass, { from: [-3, 2.4, 0], turn: [0, 0, -0.3], order: 0.2, apart: [-0.6, 0.95, 0] });
  await breathe(0.92);
  root.traverse((o) => { if (o.isMesh) o.receiveShadow = o.material !== mats.glass; });

  const cover = { value: 0 };
  /** Pose every part for scroll position s (in stages). apart is 0..1. */
  function pose(s, apart, roll) {
    for (const p of parts) {
      const start = p.stage - 0.62 + p.order * 0.42;
      const raw = p.hero ? 1 : clamp01((s - start) / 0.42);
      const t = easeOut(raw), k = 1 - t;
      p.node.visible = raw > 0;
      p.node.position.copy(p.home).addScaledVector(p.from, k).addScaledVector(p.apart, apart);
      p.node.rotation.set(p.rot.x + p.turn[0] * k, p.rot.y + p.turn[1] * k, p.rot.z + p.turn[2] * k);
      p.k = k;
    }
    for (const w of wheels) w.spin.rotation.z = w.side * -((w.part.from.x * w.part.k) / WHEELS.r + roll);
    cover.value = clamp01((s - (STAGE.chassis - 0.5)) / 0.5);
  }

  return { root, mats, parts, wheels, engine, enginePart, pose, cover };
}
