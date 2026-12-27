import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function mesh(geo, mat, pos, rot) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  m.castShadow = true;
  return m;
}
export const box = (w, h, d, r = 0.01) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

/** Cylinder whose axis is 'x', 'y' or 'z'. */
export function cyl(r1, r2, len, axis = 'y', seg = 32) {
  const g = new THREE.CylinderGeometry(r1, r2, len, seg);
  if (axis === 'x') g.rotateZ(-Math.PI / 2);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  return g;
}
export const tube = (pts, r, seg = 32, rad = 12, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), closed, 'catmullrom', 0.4), seg, r, rad, closed);

export function rod(a, b, r, seg = 14) {
  const A = V(...a), B = V(...b), d = B.clone().sub(A);
  const g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  return g;
}
export function spring(r, wire, height, turns) {
  const pts = [];
  for (let i = 0; i <= turns * 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    pts.push(V(Math.cos(a) * r, (i / (turns * 14) - 0.5) * height, Math.sin(a) * r));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 18, wire, 8);
}
/** Extrude a 2D outline with a soft bevel, centred on its depth. */
export function extrude(points, depth, bevel = 0.008, smooth = false) {
  const s = new THREE.Shape();
  if (smooth) s.setFromPoints(new THREE.CatmullRomCurve3(points.map((p) => V(p[0], p[1], 0)), true, 'catmullrom', 0.5).getPoints(90).map((p) => new THREE.Vector2(p.x, p.y)));
  else s.setFromPoints(points.map((p) => new THREE.Vector2(...p)));
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, depth - 2 * bevel), bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 24 });
  g.translate(0, 0, -Math.max(0.001, depth - 2 * bevel) / 2);
  return g;
}
/** Merge many small geometries into one draw call. */
export const merge = (list) => mergeGeometries(list.map((g) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
  return n;
}));
export const moved = (g, x, y, z) => g.clone().translate(x, y, z);
export const flipZ = (g) => {
  const c = (g.index ? g.toNonIndexed() : g.clone()).scale(1, 1, -1);
  for (const a of Object.values(c.attributes)) {
    const s = a.itemSize, arr = a.array;
    for (let i = 0; i < a.count; i += 3) for (let k = 0; k < s; k++) {
      const t = arr[(i + 1) * s + k]; arr[(i + 1) * s + k] = arr[(i + 2) * s + k]; arr[(i + 2) * s + k] = t;
    }
  }
  return c;
};
export const group = (...kids) => { const g = new THREE.Group(); g.add(...kids.flat()); return g; };
