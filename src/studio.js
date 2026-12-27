import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';


export function createStudio(canvas, { reflections = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = backdrop();
  scene.environment = lightTent(renderer);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);

  const key = new THREE.DirectionalLight('#fffaf2', 2.2);
  key.position.set(1.5, 7, 2.8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -4.4, right: 4.4, top: 4.2, bottom: -4.2, near: 1, far: 14 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012; key.shadow.radius = 7;
  scene.add(key);

  // The floor is only ever a shadow and a reflection, so it melts into the backdrop
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.26 }));
  shadow.receiveShadow = true; shadow.position.y = 0.0015; shadow.renderOrder = -2;
  scene.add(shadow);

  let mirror = null;
  if (reflections) {
    mirror = new Reflector(new THREE.PlaneGeometry(16, 16), {
      textureWidth: 1024, textureHeight: 1024, multisample: 0, clipBias: 0.001,
      shader: {
        name: 'PolishedFloor',
        uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, strength: { value: 0.2 } },
        vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
          void main(){ vUv = textureMatrix * vec4(position,1.); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `uniform sampler2D tDiffuse; uniform float strength; varying vec4 vUv; varying vec3 vW;
          float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
          void main(){
            vec2 uv = vUv.xy / vUv.w; vec3 c = vec3(0.); float a = h(gl_FragCoord.xy)*6.283;
            for(int i=0;i<12;i++){ float r = sqrt((float(i)+.5)/12.)*.009; float t = a + float(i)*2.39996; c += min(texture2D(tDiffuse, uv + r*vec2(cos(t),sin(t))).rgb, vec3(4.)); }
            float fade = smoothstep(6.5, 1.5, length(vW.xz*vec2(.8,1.)));
            gl_FragColor = vec4(c/12., strength*fade);
          }`,
      },
    });
    mirror.material.transparent = true; mirror.material.depthWrite = false;
    mirror.rotation.x = -Math.PI / 2; mirror.renderOrder = -3;
    scene.add(mirror);
  }

  // Soft occlusion under the tyres and, once there is a floorpan, under the car
  const blob = softTexture();
  const contact = (w, d) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', alphaMap: blob, transparent: true, depthWrite: false, opacity: 0.5 }));
    m.renderOrder = -1; m.position.y = 0.002;
    return m;
  };
  const under = contact(6.0, 2.9); scene.add(under);

  // Headlamp throw
  // Warm edge light for the opening shot
  const rim = new THREE.DirectionalLight('#ffc98a', 0); rim.position.set(6, 3.2, -1.5); scene.add(rim);

  const beamMat = new THREE.MeshBasicMaterial({ color: '#dfe8ff', alphaMap: beamTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 5).rotateX(-Math.PI / 2).translate(5.45, 0.004, 0), beamMat);
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ff1018', alphaMap: roundTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2).rotateX(-Math.PI / 2).translate(-3.2, 0.004, 0), glowMat);
  scene.add(beam, glow);

  // The vehicle's name, standing behind it in the studio
  let title = null;
  const name = (text) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 }));
    const c = document.createElement('canvas'), g = c.getContext('2d'), font = '600 400px "Archivo Variable", Arial, sans-serif';
    c.width = 2048; g.font = font; g.fontStretch = 'expanded'; g.letterSpacing = '-8px';
    const size = Math.min(640, (400 * 2000) / g.measureText(text).width);
    c.height = Math.ceil(size * 0.76);
    g.font = font.replace('400px', `${size}px`); g.fontStretch = 'expanded'; g.letterSpacing = `${-size / 50}px`;
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillText(text, 1024, size * 0.735);
    m.material.map = new THREE.CanvasTexture(c); m.material.map.colorSpace = THREE.SRGBColorSpace; m.material.map.anisotropy = 8;
    m.userData.ratio = c.height / c.width; m.renderOrder = -4; m.visible = false; scene.add(m); title = m;
  };
  const away = new THREE.Vector3();
  /** Hold the name behind the car, square to the camera and as wide as the frame allows. */
  function showName(at, opacity) {
    const m = title;
    m.visible = opacity > 0.004;
    if (!m.visible) return;
    away.subVectors(at, camera.position).setY(0).normalize();
    const depth = camera.position.distanceTo(at) + 3.4;
    const wide = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * depth * camera.aspect * 0.9;
    const w = Math.min(wide * 0.93, 1.45 / m.userData.ratio), h = w * m.userData.ratio;
    m.scale.set(w, h, 1); m.position.copy(at).addScaledVector(away, 3.4); m.position.y = 1.95 + h * 0.08;
    m.quaternion.copy(camera.quaternion); m.material.opacity = opacity;
  }

  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.55, 1);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /**
   * night: 0 is the bright studio, 1 is lights out. lamps drives the car's own lights.
   * opening: 1 on the first screen, a dark room with the subject still well lit.
   */
  function light(night, lamps, mats, opening = 0) {
    scene.backgroundIntensity = 1 - 0.965 * Math.max(night, opening);
    scene.environmentIntensity = (1 - 0.7 * night) * (1 - 0.35 * opening);
    key.intensity = 2.2 * (1 - 0.94 * night) * (1 - 0.6 * opening);
    rim.intensity = 5 * opening;
    shadow.material.opacity = 0.26 + 0.3 * night;
    if (mirror) mirror.material.uniforms.strength.value = 0.2 + 0.25 * night;
    mats.head.emissiveIntensity = 0.6 + lamps * 9;
    mats.tail.emissiveIntensity = 0.5 + lamps * 6;
    beamMat.opacity = 0.5 * lamps * night; glowMat.opacity = 0.35 * lamps * night;
    beam.visible = glow.visible = beamMat.opacity > 0.001;
    bloom.enabled = night > 0.02; bloom.strength = 0.3 * night;
  }

  function resize(w, h, dpr) {
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr); composer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  return { renderer, scene, camera, contact, under, light, name, showName, resize, render: () => composer.render() };
}

/** Studio sweep: a deeper grey overhead falling to a pale floor. */
function backdrop() {
  const c = document.createElement('canvas'); c.width = 8; c.height = 512;
  const g = c.getContext('2d'), r = g.createLinearGradient(0, 0, 0, 512);
  for (const [at, col] of [[0, '#939ba1'], [0.3, '#adb4b9'], [0.52, '#cfd4d7'], [0.68, '#e3e6e8'], [1, '#eef0f1']]) r.addColorStop(at, col);
  g.fillStyle = r; g.fillRect(0, 0, 8, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function softTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), d = g.createImageData(256, 256);
  const s = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const ex = Math.min(1, Math.min(x, 255 - x) / 72), ey = Math.min(1, Math.min(y, 255 - y) / 84), i = (y * 256 + x) * 4;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = 255 * s(ex) * s(ey); d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return new THREE.CanvasTexture(c);
}

function roundTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 8; i++) { const v = Math.round(255 * (1 - i / 8) ** 2); r.addColorStop(i / 8, `rgb(${v},${v},${v})`); }
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function beamTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), d = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const t = x / 255; let v = 0;
    for (const s of [-1, 1]) { const off = (y / 255 - 0.5) * 5 - s * (0.7 + t * 0.15), w = 0.18 + t * 1.0; v += Math.exp(-(off * off) / (w * w)); }
    v *= Math.min(1, t * 9) * Math.pow(1 - t, 1.7) * Math.min(1, Math.min(y, 255 - y) / 40);
    const i = (y * 256 + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.min(255, 200 * v); d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return new THREE.CanvasTexture(c);
}

/** A photographer's light tent: long overhead bank, side strips and black flags for contrast. */
function lightTent(renderer) {
  const s = new THREE.Scene();
  const panel = (w, h, pos, look, v) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v * 0.98), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); s.add(m);
  };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: new THREE.Color(0.42, 0.42, 0.42) })));
  panel(40, 40, [0, -3, 0], [0, 0, 0], 0.3);
  panel(9, 2.6, [0, 7, 0], [0, 0, 0], 9);
  panel(12, 1.1, [0, 4.2, 8], [0, 0.5, 0], 5);
  panel(12, 1.1, [0, 4.2, -8], [0, 0.5, 0], 5);
  panel(16, 1.5, [0, 0.6, 9.5], [0, 0.6, 0], 0.03);
  panel(16, 1.5, [0, 0.6, -9.5], [0, 0.6, 0], 0.03);
  panel(1.2, 5, [10, 3, 4], [0, 1, 0], 6);
  panel(1.2, 5, [-10, 3, -4], [0, 1, 0], 6);
  panel(5, 1.2, [10, 0.5, -2], [0, 0.5, 0], 0.03);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const t = pmrem.fromScene(s, 0.012).texture;
  pmrem.dispose();
  return t;
}
