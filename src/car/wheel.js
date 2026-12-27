import * as THREE from 'three';
import { mesh, cyl, box, extrude, merge, group } from './kit.js';
import { wordmark } from './materials.js';

/** Wheel facing +z, centred on its hub. Returns { root, spin } - only `spin` rolls. */
export function createWheel(mats, { radius, width, rim = 0.72, count = 7 }) {
  const rimR = radius * rim, w = width / 2, TAU = Math.PI * 2;
  const spin = new THREE.Group();

  // Tyre carcass, turned on a lathe
  const prof = [
    [rimR - 0.012, -w * 0.8], [rimR + 0.004, -w * 0.9], [rimR + 0.03, -w * 1.0], [radius - 0.035, -w * 1.0], [radius - 0.012, -w * 0.93], [radius - 0.002, -w * 0.8],
    ...[-0.52, -0.17, 0.17, 0.52].flatMap((g) => [[radius, (g - 0.045) * w], [radius - 0.009, (g - 0.035) * w], [radius - 0.009, (g + 0.035) * w], [radius, (g + 0.045) * w]]),
    [radius - 0.002, w * 0.8], [radius - 0.012, w * 0.93], [radius - 0.035, w * 1.0], [rimR + 0.03, w * 1.0], [rimR + 0.004, w * 0.9], [rimR - 0.012, w * 0.8],
  ].map((p) => new THREE.Vector2(...p));
  spin.add(mesh(new THREE.LatheGeometry(prof, 128).rotateX(Math.PI / 2), mats.rubber));

  // Shoulder sipes
  const sipe = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0035, 0.012, w * 0.19), mats.liner, 144);
  const o = new THREE.Object3D();
  for (let i = 0; i < 144; i++) {
    const a = (i / 72) * TAU, s = i < 72 ? 1 : -1;
    o.position.set(Math.cos(a) * (radius - 0.0072), Math.sin(a) * (radius - 0.0072), s * w * 0.675);
    o.rotation.set(0, 0, a - Math.PI / 2); o.rotateY(0.35 * s); o.updateMatrix(); sipe.setMatrixAt(i, o.matrix);
  }
  spin.add(sipe);

  // Sidewall lettering, wrapped round the ring
  const tex = document.createElement('canvas'); tex.width = tex.height = 2048;
  const g = tex.getContext('2d');
  g.scale(2, 2); g.translate(512, 512); g.fillStyle = '#d9d6cf'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '800 48px "Archivo Variable", Arial, sans-serif';
  const mid = 512 * ((radius + rimR - 0.006) / 2 / radius);
  for (const [text, start] of [['MATI', 0], ['MOTORS', Math.PI]]) {
    [...text].forEach((ch, i) => { g.save(); g.rotate(start + (i - (text.length - 1) / 2) * 0.125); g.translate(0, -mid); g.fillText(ch, 0, 0); g.restore(); });
  }
  const letters = new THREE.CanvasTexture(tex); letters.colorSpace = THREE.SRGBColorSpace; letters.anisotropy = 8;
  const ring = new THREE.Mesh(new THREE.RingGeometry(rimR + 0.03, radius - 0.036, 96), new THREE.MeshStandardMaterial({ map: letters, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
  const uv = ring.geometry.attributes.uv, rp = ring.geometry.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, rp.getX(i) / radius / 2 + 0.5, rp.getY(i) / radius / 2 + 0.5);
  ring.position.z = w + 0.0008;
  spin.add(ring);

  // Barrel and lip
  const barrel = [[rimR - 0.004, w * 0.93], [rimR - 0.018, w * 0.95], [rimR - 0.026, w * 0.8], [rimR - 0.034, w * 0.3], [rimR - 0.04, -w * 0.85], [rimR - 0.012, -w * 0.95]].map((p) => new THREE.Vector2(...p));
  const barrelMat = mats.rim.clone(); barrelMat.side = THREE.DoubleSide;
  spin.add(mesh(new THREE.LatheGeometry(barrel, 96).rotateX(Math.PI / 2), barrelMat));
  spin.add(mesh(new THREE.TorusGeometry(rimR - 0.011, 0.0045, 12, 128).translate(0, 0, w * 0.95), mats.machined));

  // Paired spokes, dished towards the hub
  const R = rimR - 0.02, wide = 7 / count;
  const spokes = [], faces = [];
  for (let i = 0; i < count; i++) for (const s of [-1, 1]) {
    const pts = [[s * 0.003, 0.04], [s * 0.026 * wide, 0.045], [s * 0.044 * wide, R * 0.6], [s * 0.074 * wide, R * 0.985], [s * 0.042 * wide, R * 0.995], [s * 0.017 * wide, R * 0.62]];
    if (s < 0) pts.reverse();
    for (const [list, depth, off, face] of [[spokes, 0.034, 0, false], [faces, 0.003, 0.0175, true]]) {
      const cx = s * 0.03 * wide;
      const geo = extrude(pts.map(([x, y]) => [cx + (x - cx) * (face ? 0.7 : 1), y * (face ? 0.985 : 1)]), depth, face ? 0.001 : 0.006);
      const p = geo.attributes.position;
      for (let k = 0; k < p.count; k++) { const rr = p.getY(k) / R; p.setZ(k, p.getZ(k) + off + w * (0.4 + 0.42 * rr)); }
      geo.computeVertexNormals();
      geo.rotateZ((i / count) * TAU);
      list.push(geo);
    }
  }
  spin.add(mesh(merge(spokes), mats.alloy), mesh(merge(faces), mats.machined));
  spin.add(mesh(cyl(0.05, 0.062, 0.05, 'z', 48), mats.rim, [0, 0, w * 0.42]));
  spin.add(mesh(cyl(0.026, 0.03, 0.03, 'z', 6), mats.accent, [0, 0, w * 0.42 + 0.036]));
  spin.add(mesh(cyl(0.013, 0.013, 0.004, 'z', 32), mats.machined, [0, 0, w * 0.42 + 0.052]));

  // Drilled, vented disc
  const dR = rimR * 0.8;
  const disc = new THREE.Shape().absarc(0, 0, dR, 0, TAU);
  disc.holes.push(new THREE.Path().absarc(0, 0, dR * 0.56, 0, TAU, true));
  for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU, r = dR * (0.67 + 0.12 * (i % 3)); disc.holes.push(new THREE.Path().absarc(Math.cos(a) * r, Math.sin(a) * r, 0.0042, 0, TAU, true)); }
  const discGeo = new THREE.ExtrudeGeometry(disc, { depth: 0.009, bevelEnabled: false, curveSegments: 48 });
  spin.add(mesh(discGeo, mats.steel, [0, 0, 0.012]), mesh(discGeo, mats.steel, [0, 0, -0.012]));
  spin.add(mesh(cyl(dR * 0.95, dR * 0.95, 0.014, 'z', 64), mats.black, [0, 0, 0.004]), mesh(cyl(dR * 0.57, dR * 0.5, 0.05, 'z', 48), mats.black, [0, 0, 0.02]));

  // Caliper stays still while the wheel turns
  const arc = [];
  for (let i = 0; i <= 16; i++) { const a = -0.55 + (i / 16) * 1.1; arc.push([Math.cos(a) * dR * 1.09, Math.sin(a) * dR * 1.09]); }
  for (let i = 16; i >= 0; i--) { const a = -0.55 + (i / 16) * 1.1; arc.push([Math.cos(a) * dR * 0.68, Math.sin(a) * dR * 0.68]); }
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.0156), new THREE.MeshBasicMaterial({ map: wordmark('MATI'), transparent: true }));
  label.position.set(dR * 0.9, 0, 0.0525); label.rotation.z = -Math.PI / 2;
  const caliper = group(mesh(extrude(arc, 0.084, 0.01), mats.accent, [0, 0, 0.008]), label);

  return { root: group(spin, caliper), spin, caliper };
}
