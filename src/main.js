import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/noto-sans-ethiopic';
import './style.css';
import * as THREE from 'three';
import Lenis from 'lenis';
import { createStudio } from './studio.js';
import { t, onLanguage } from './i18n.js';
import { CONTACT } from './contact.js';
import { createCar, STAGE } from './car/index.js';
import { CAR } from './car/models.js';

const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 800px), (pointer: coarse)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

/**
 * One camera set-up per section. az 0 looks at the right flank, 90 at the nose, -90 at the tail.
 * wide and tall push the subject away from the text on landscape and portrait screens,
 * as a fraction of the frame [right, down]. fit is how strongly tall screens pull the camera back.
 */
const SHOTS = [
  { az: 33, el: 3, d: 1.95, at: [1.45, 0.4, 0.85], wide: [0.2, 0.06], tall: [0.14, 0.24], fit: 0.44 }, // hero
  { az: 38, el: 13, d: 9.0, at: [0, 0.42, 0], wide: [0.17, 0], tall: [0, 0.14] },         // wheels
  { az: 47, el: 13, d: 10.4, at: [0, 0.65, 0], wide: [-0.19, 0], tall: [0, 0.14] },       // front and rear
  { az: 62, el: 21, d: 6.9, at: [0.9, 0.92, 0], wide: [0.19, 0], tall: [0, 0.15], fit: 1.0 }, // engine
  { az: -48, el: 24, d: 10.4, at: [-0.1, 0.65, 0], wide: [-0.19, 0], tall: [0, 0.14] },   // chassis
  { az: 40, el: 34, d: 8.6, at: [0.05, 0.75, 0], wide: [0.19, 0], tall: [0, 0.15] },      // cabin
  { az: 44, el: 11, d: 10.6, at: [0, 0.85, 0], wide: [-0.19, 0], tall: [0, 0.14] },       // body
  { az: -40, el: 14, d: 10.4, at: [0, 0.85, 0], wide: [0.19, 0], tall: [0, 0.14] },       // glass
  { az: 58, el: 5, d: 9.2, at: [0.1, 1.2, 0], wide: [0, 0], tall: [0, 0.06], fit: 0.94 }, // lights
  { az: 38, el: 9, d: 9.8, at: [0, 1.12, 0], wide: [0, 0], tall: [0, -0.04], fit: 0.94 },    // finish
  { az: -57, el: 5, d: 9.2, at: [0, 0.95, 0], wide: [0.21, 0], tall: [0, 0.008], fit: 0.94 }, // footer: driving away
];

// Order matches the paint names in i18n.js
const PAINTS = [
  ['gold', '#ab916b', 0.75], ['pearl', '#e4e4e0', 0.05], ['black', '#0b0c0d', 0.4],
  ['navy', '#062f45', 0.5], ['teal', '#04708f', 0.45], ['silver', '#a4a8ac', 0.8],
];

// Contact links, only for the details that have been filled in
{
  const links = [['call', CONTACT.phone, `tel:${CONTACT.phone.replace(/[^+\d]/g, '')}`], ['telegram', CONTACT.telegram, `https://t.me/${CONTACT.telegram}`], ['email', CONTACT.email, `mailto:${CONTACT.email}`]].filter((l) => l[1]);
  $('#contact').hidden = !links.length;
  const made = links.map(([key, , href]) => { const a = document.createElement('a'); a.href = href; $('#contact').append(a); return [a, key]; });
  made.forEach(([a, key]) => { a.textContent = key === 'telegram' ? 'Telegram' : key === 'email' ? CONTACT.email : CONTACT.phone; });
}

start().catch((err) => {
  console.error(err);
  document.documentElement.classList.add('no-3d');
  $('#loader').hidden = true;
});

async function start() {
  await Promise.race([document.fonts.load('800 60px "Archivo Variable"'), new Promise((r) => setTimeout(r, 2500))]);
  const studio = createStudio($('#stage'), { reflections: !small });
  const { camera, scene } = studio;
  const bar = $('#loader i');
  const t0 = performance.now();
  const logo = await new THREE.TextureLoader().loadAsync('/logo-white.png');
  logo.colorSpace = THREE.SRGBColorSpace; logo.anisotropy = 8;
  const car = await createCar({ logo, quality: small ? 0.55 : 0.8, onProgress: (p) => { bar.style.transform = `scaleX(${p})`; } });
  if (import.meta.env.DEV) console.info(`car built in ${Math.round(performance.now() - t0)} ms`);
  studio.name(CAR.label.toUpperCase());
  scene.add(car.root);
  for (const w of car.wheels) { w.contact = studio.contact(0.98, 0.66); scene.add(w.contact); }

  const lenis = new Lenis({ lerp: calm ? 1 : 0.09, anchors: true });
  const sections = $$('main [data-stage]'), stops = $$('[data-stage]'), index = $('#index'), nav = $$('#index a');
  let tops = [], W = 1, H = 1, dpr = Math.min(devicePixelRatio, small ? 1.5 : 1.75);

  const measure = () => {
    W = innerWidth; H = innerHeight;
    tops = stops.map((el) => el.getBoundingClientRect().top + scrollY);
    studio.resize(W, H, dpr);
  };
  addEventListener('resize', measure); measure();

  /** Scroll position in stages: 3.0 means section 3 is at the top of the window. */
  const stageAt = (y) => {
    let i = 0;
    while (i < tops.length - 2 && y >= tops[i + 1]) i++;
    return clamp(i + (y - tops[i]) / (tops[i + 1] - tops[i]), 0, tops.length - 1);
  };

  // Finish controls
  // A shared link carries its paint: ?paint=navy#finish
  let chosen = Math.max(0, PAINTS.findIndex(([id]) => id === new URLSearchParams(location.search).get('paint')));
  const paint = new THREE.Color(PAINTS[chosen][1]);
  car.mats.paint.color.copy(paint);
  let paintMetal = PAINTS[chosen][2], apart = 0, apartGoal = 0, lampsGoal = 1, lamps = 0;
  const swatches = $('#paints');
  const usePaint = (i) => {
    chosen = i; paint.set(PAINTS[i][1]); paintMetal = PAINTS[i][2]; $('#paint-name').textContent = t('paints')[i];
    [...swatches.children].forEach((c, k) => c.setAttribute('aria-pressed', k === i));
  };
  PAINTS.forEach(([, hex], i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.style.setProperty('--c', hex); b.setAttribute('aria-pressed', i === chosen);
    b.onclick = () => usePaint(i);
    swatches.append(b);
  });
  onLanguage(() => {
    $('#paint-name').textContent = t('paints')[chosen];
    [...swatches.children].forEach((b, i) => { b.title = t('paints')[i]; b.setAttribute('aria-label', b.title); });
    $('#share').textContent = t('share')[0];
  });
  $('#share').onclick = async () => {
    const url = `${location.origin}${location.pathname}?paint=${PAINTS[chosen][0]}#finish`;
    try {
      if (small && navigator.share) { await navigator.share({ title: `Mati Motors: ${CAR.label}`, url }); return; }
      await navigator.clipboard.writeText(url);
      $('#share').textContent = t('share')[1];
      setTimeout(() => { $('#share').textContent = t('share')[0]; }, 2000);
    } catch (err) { if (err.name !== 'AbortError') prompt('Mati Motors', url); }
  };
  const toggle = (el, on, key, fn) => {
    let v = on;
    onLanguage(() => { el.textContent = t(key)[+v]; });
    el.onclick = () => { v = !v; el.textContent = t(key)[+v]; el.setAttribute('aria-pressed', v); fn(v); };
  };
  toggle($('#apart'), false, 'apart', (v) => { apartGoal = +v; });
  toggle($('#lamps'), true, 'lamps', (v) => { lampsGoal = +v; });

  // Drag to turn the car, only in the finish section so page scrolling stays free elsewhere
  const pad = $('#turntable');
  let yaw = 0, yawGoal = 0, last = null;
  pad.addEventListener('pointerdown', (e) => { last = e.clientX; pad.setPointerCapture(e.pointerId); });
  pad.addEventListener('pointermove', (e) => { if (last !== null) { yawGoal -= (e.clientX - last) * 0.35; last = e.clientX; } });
  for (const k of ['pointerup', 'pointercancel']) pad.addEventListener(k, () => { last = null; });
  pad.addEventListener('keydown', (e) => { const d = { ArrowLeft: 15, ArrowRight: -15 }[e.key]; if (d) { e.preventDefault(); yawGoal += d; } });

  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  if (!small && !calm) addEventListener('pointermove', (e) => { pointer.x = e.clientX / W - 0.5; pointer.y = e.clientY / H - 0.5; });

  const at = new THREE.Vector3(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3();
  const mix = THREE.MathUtils.lerp;
  function frame(s, dt, time) {
    const i = Math.min(Math.floor(s), SHOTS.length - 2), A = SHOTS[i], B = SHOTS[i + 1], raw = s - i, t = smooth(raw);
    const finish = smooth(clamp((s - 8.4) / 0.6));
    const ending = 1 - smooth(clamp((s - 9.2) / 0.4)), onStand = s > 8.6 && s < 9.4;
    if (!onStand && last === null) yawGoal = damp(yawGoal, 0, 4, dt);
    yaw = damp(yaw, yawGoal, 8, dt);
    apart = damp(apart, onStand ? apartGoal : 0, 3.2, dt);

    pointer.sx = damp(pointer.sx, pointer.x, 3, dt); pointer.sy = damp(pointer.sy, pointer.y, 3, dt);
    const drift = calm ? 0 : Math.sin(raw * Math.PI * 2) * 2.5;
    const az = THREE.MathUtils.degToRad(mix(A.az, B.az, t) + drift + yaw * finish + pointer.sx * 5);
    const el = THREE.MathUtils.degToRad(Math.max(2, mix(A.el, B.el, t) + pointer.sy * 3 + apart * 9));
    // Tall screens step back far enough to keep the whole car in frame
    const tall = W / H < 1.35 ? Math.pow(1.35 / (W / H), mix(A.fit ?? 0.88, B.fit ?? 0.88, t)) : 1;
    const d = mix(A.d, B.d, t) * tall * (1 + apart * 0.6);
    at.lerpVectors(a3.fromArray(A.at), b3.fromArray(B.at), t); at.y += apart * 0.35;
    camera.position.set(at.x + d * Math.cos(el) * Math.sin(az), at.y + d * Math.sin(el), at.z + d * Math.cos(el) * Math.cos(az));
    camera.lookAt(at);
    const side = W / H >= 1 ? 'wide' : 'tall';
    camera.setViewOffset(W, H, -mix(A[side][0], B[side][0], t) * W, -mix(A[side][1], B[side][1], t) * H, W, H);

    studio.showName(at, finish * ending * (1 - apart) * 0.9);
    car.pose(s, apart, calm ? 0 : s < 1 ? s * 5 + time * 0.25 * (1 - s) : 5);
    // The engine turns over while it has the stage
    const run = calm ? 0 : clamp(1 - Math.abs(s - STAGE.engine - 0.15) * 2.2);
    for (const p of car.engine.pulleys) p.node.rotation.x -= dt * 14 * run * p.rate;
    car.engine.root.position.y += Math.sin(time * 70) * 0.0009 * run;

    for (const w of car.wheels) {
      w.contact.position.x = w.holder.position.x; w.contact.position.z = w.holder.position.z;
      w.contact.visible = w.holder.visible;
      w.contact.material.opacity = 0.62;
    }
    studio.under.material.opacity = 0.62 * car.cover.value * (1 - apart * 0.6);

    const night = smooth(clamp((s - 7.45) / 0.4)) * (1 - smooth(clamp((s - 8.5) / 0.4))) + smooth(clamp((s - 9.3) / 0.45));
    const opening = 1 - smooth(clamp((s - 0.25) / 0.5));
    lamps = damp(lamps, clamp((s - 7.8) / 0.12) * (onStand ? lampsGoal : 1), 9, dt);
    studio.light(night, lamps, car.mats, opening);
    car.mats.paint.color.lerp(paint, 1 - Math.exp(-5 * dt));
    car.mats.paint.metalness = damp(car.mats.paint.metalness, paintMetal, 5, dt);
    document.documentElement.classList.toggle('night', Math.max(night, opening) > 0.5);

    const active = clamp(Math.round(s), 0, sections.length - 1);
    sections.forEach((el, k) => {
      const off = s - k;
      const inn = k === 0 ? 1 : smooth(clamp((off + 0.2) / 0.18)), out = 1 - smooth(clamp((off - 0.3) / 0.25));
      const c = el.firstElementChild, o = inn * out;
      c.style.opacity = o; c.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      c.style.transform = calm ? '' : `translateY(${(1 - inn) * 40 - (1 - out) * 40}px)`;
    });
    const steps = s > 0.45 && s < 8.6;
    index.style.opacity = +steps; index.style.visibility = steps ? 'visible' : 'hidden';
    nav.forEach((n) => {
      const k = +n.dataset.to;
      n.style.setProperty('--p', clamp((s - k + 0.6) / 0.9));
      if (k === active) n.setAttribute('aria-current', 'step'); else n.removeAttribute('aria-current');
    });
  }

  // Compile everything up front so no part stutters as it first appears
  car.pose(9, 0, 0); studio.light(0, 0, car.mats);
  await studio.renderer.compileAsync(scene, camera);
  bar.style.transform = 'scaleX(1)';
  document.documentElement.classList.add('ready');

  let prev = performance.now(), slow = 0, frames = 0;
  let shown = stageAt(scrollY);
  studio.renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.1, (now - prev) / 1000); prev = now;
    lenis.raf(now);
    shown = calm ? stageAt(scrollY) : damp(shown, stageAt(scrollY), 9, dt);
    frame(shown, dt, now / 1000);
    studio.render();
    // Trade resolution for smoothness on slower machines
    slow += dt; if (++frames === 50) { if (slow / 50 > 1 / 38 && dpr > 0.8) { dpr = Math.max(0.8, dpr * 0.82); studio.resize(W, H, dpr); } slow = frames = 0; }
  });

  if (import.meta.env.DEV) window.__matii = { car, studio, lenis, jump: (s) => { const i = Math.min(Math.floor(s), tops.length - 2); lenis.scrollTo(tops[i] + (s - i) * (tops[i + 1] - tops[i]), { immediate: true, force: true }); shown = s; },
    // Freeze the loop and draw one frame, for screenshots
    still: (s, o = {}) => { studio.renderer.setAnimationLoop(null); if ('apart' in o) apartGoal = o.apart; if ('yaw' in o) yawGoal = o.yaw; for (let i = 0; i < 40; i++) frame(s, 0.1, 0); if (o.cam) { camera.clearViewOffset(); camera.position.set(...o.cam); camera.lookAt(...o.at); } studio.render(); } };
}
