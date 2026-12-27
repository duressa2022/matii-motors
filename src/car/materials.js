import * as THREE from 'three';

const canvasTexture = (w, h, draw, { repeat, srgb = true } = {}) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.anisotropy = 8;
  return t;
};

const twill = (light, dark) => (g) => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const warp = (x + y) % 4 < 2;
    const grd = warp ? g.createLinearGradient(0, y * 16, 0, y * 16 + 16) : g.createLinearGradient(x * 16, 0, x * 16 + 16, 0);
    grd.addColorStop(0, dark); grd.addColorStop(0.5, light); grd.addColorStop(1, dark);
    g.fillStyle = warp ? grd : dark;
    g.fillRect(x * 16, y * 16, 16, 16);
  }
};

export const wordmark = (text, { color = '#fff', w = 1024, h = 160, weight = 800, spacing = 0.12 } = {}) =>
  canvasTexture(w, h, (g) => {
    g.fillStyle = color;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const size = h * 0.78;
    g.font = `${weight} ${size}px "Archivo Variable", Arial, sans-serif`;
    g.letterSpacing = `${size * spacing}px`;
    g.fillText(text, w / 2 + (size * spacing) / 2, h / 2 + size * 0.05);
  });

const std = (o) => new THREE.MeshStandardMaterial(o);
const phys = (o) => new THREE.MeshPhysicalMaterial(o);

export function createMaterials() {
  const carbonMap = canvasTexture(128, 128, twill('#34363a', '#101113'), { repeat: [5, 5] });
  const mesh = canvasTexture(64, 64, (g) => {
    g.fillStyle = '#020202'; g.fillRect(0, 0, 64, 64);
    g.strokeStyle = '#3a3b3d'; g.lineWidth = 7;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke();
  }, { repeat: [8, 8] });

  return {
    paint: phys({ color: '#0082a5', metalness: 0.5, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.025, side: THREE.DoubleSide }),
    liner: std({ color: '#0b0b0c', roughness: 0.9, side: THREE.DoubleSide }),
    carbon: phys({ map: carbonMap, metalness: 0.2, roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }),
    grille: std({ map: mesh, roughness: 0.6, metalness: 0.5, side: THREE.DoubleSide }),
    glass: phys({ color: '#07090b', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.84, clearcoat: 1, envMapIntensity: 1, side: THREE.DoubleSide, depthWrite: false }),
    trim: std({ color: '#1b1c1e', roughness: 0.72, metalness: 0.1, side: THREE.DoubleSide }),
    frame: std({ color: '#26292c', roughness: 0.5, metalness: 0.6 }),
    plate: std({ color: '#eceae4', roughness: 0.5 }),
    tailGlass: phys({ color: '#4a0508', roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide }),
    rubber: std({ color: '#17171a', roughness: 0.82 }),
    alloy: std({ color: '#b9bcc0', metalness: 0.95, roughness: 0.28 }),
    chrome: std({ color: '#eef0f2', metalness: 1, roughness: 0.08 }),
    lens: phys({ color: '#aeb8bf', roughness: 0.02, transparent: true, opacity: 0.22, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }),
    rim: phys({ color: '#2b2c2f', metalness: 0.95, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15 }),
    machined: std({ color: '#d5d7da', metalness: 1, roughness: 0.2 }),
    alu: std({ color: '#a9acb1', metalness: 0.95, roughness: 0.42 }),
    cast: std({ color: '#7d8085', metalness: 0.8, roughness: 0.62 }),
    steel: std({ color: '#5a5c61', metalness: 1, roughness: 0.32 }),
    titanium: std({ color: '#9a8a80', metalness: 1, roughness: 0.28 }),
    black: std({ color: '#141416', metalness: 0.3, roughness: 0.55 }),
    gloss: phys({ color: '#08080a', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide }),
    accent: phys({ color: '#a3834f', metalness: 0.6, roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
    leather: std({ color: '#e3ded4', roughness: 0.62 }),
    suede: std({ color: '#1d1d20', roughness: 0.96 }),
    head: std({ color: '#ffffff', emissive: '#f3f7ff', emissiveIntensity: 0.6, roughness: 0.3 }),
    tail: std({ color: '#5a0207', emissive: '#ff0a12', emissiveIntensity: 0.5, roughness: 0.3 }),
    screen: std({
      color: '#000', emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.2,
      emissiveMap: canvasTexture(512, 160, (g) => {
        g.fillStyle = '#060607'; g.fillRect(0, 0, 512, 160);
        g.strokeStyle = '#e8e6e1'; g.lineWidth = 5;
        g.beginPath(); g.arc(120, 84, 56, Math.PI * 0.8, Math.PI * 2.2); g.stroke();
        g.strokeStyle = '#0aa6d0'; g.beginPath(); g.arc(120, 84, 56, Math.PI * 1.9, Math.PI * 2.2); g.stroke();
        g.fillStyle = '#fff'; g.font = '700 44px Arial'; g.textAlign = 'center'; g.fillText('N', 120, 100);
        g.fillRect(250, 50, 200, 4); g.fillRect(250, 80, 140, 4); g.fillRect(250, 110, 170, 4);
      }),
    }),
  };
}
