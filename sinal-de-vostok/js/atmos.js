// SINAL DE VOSTOK — ciclo de dia e noite: céu, névoa, luz do sol/lua, estrelas e cinzas no ar.
import * as THREE from '../vendor/three.module.min.js';

const c = h => new THREE.Color(h);
// hora, névoa/céu, cor da luz, intensidade, hemisfério céu, hemisfério chão, intensidade hemisfério, densidade da névoa, noite (0..1)
const K = [
  [0, '#0b121d', '#8aa6d8', 1.15, '#3a5080', '#161b22', .95, .022, 1],
  [5, '#0e1622', '#8aa6d8', 1.15, '#3a5080', '#161b22', .95, .022, 1],
  [6.5, '#6c6d76', '#ffb27a', 1.3, '#6c7a96', '#2b2a26', .6, .02, .55],
  [8, '#a2aaa8', '#ffe2b5', 2.8, '#9fb0c4', '#3a3a30', .85, .0135, 0],
  [12, '#b3bbb9', '#fff1d6', 3.3, '#a9bccf', '#3e3d33', .95, .012, 0],
  [15.5, '#aea796', '#ffd9a3', 2.9, '#a3b0bd', '#3d3a30', .85, .0135, 0],
  [17.2, '#a47c60', '#ff9a52', 2.4, '#8a8aa0', '#3a2f28', .65, .018, .12],
  [18.6, '#3c4256', '#ff7a45', 1.2, '#4a5a80', '#201c1c', .7, .021, .6],
  [19.8, '#101a2a', '#8aa6d8', 1.1, '#3a5080', '#161b22', .92, .023, 1],
  [24, '#0b121d', '#8aa6d8', 1.15, '#3a5080', '#161b22', .95, .022, 1],
].map(k => ({ h: k[0], fog: c(k[1]), sun: c(k[2]), si: k[3], hs: c(k[4]), hg: c(k[5]), hi: k[6], d: k[7], n: k[8] }));

export function sample(hour, out) {
  hour = ((hour % 24) + 24) % 24; let i = 0; while (i < K.length - 2 && hour >= K[i + 1].h) i++;
  const a = K[i], b = K[i + 1], t = (hour - a.h) / (b.h - a.h), s = t * t * (3 - 2 * t);
  out.fog.copy(a.fog).lerp(b.fog, s); out.sun.copy(a.sun).lerp(b.sun, s); out.hs.copy(a.hs).lerp(b.hs, s); out.hg.copy(a.hg).lerp(b.hg, s);
  out.si = a.si + (b.si - a.si) * s; out.hi = a.hi + (b.hi - a.hi) * s; out.density = (a.d + (b.d - a.d) * s) * .36; out.night = a.n + (b.n - a.n) * s; return out;
}

export function periodo(h) { h = ((h % 24) + 24) % 24; return h < 5 ? 'Madrugada' : h < 7 ? 'Amanhecer' : h < 12 ? 'Manhã' : h < 15.5 ? 'Dia' : h < 17.5 ? 'Tarde' : h < 19 ? 'Crepúsculo' : 'Noite'; }

export function buildAtmos(scene, renderer) {
  const env = { fog: new THREE.Color(), sun: new THREE.Color(), hs: new THREE.Color(), hg: new THREE.Color(), si: 1, hi: 1, density: .015, night: 0 };
  scene.fog = new THREE.FogExp2(0x888888, .015); scene.background = new THREE.Color();
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -34; sc.right = 34; sc.top = 34; sc.bottom = -34; sc.near = 1; sc.far = 220; sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; scene.add(sun, sun.target);

  // estrelas
  const sp = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u); const y = Math.abs(u) * .9 + .05; sp[i * 3] = Math.cos(a) * r * 400; sp[i * 3 + 1] = y * 400; sp[i * 3 + 2] = Math.sin(a) * r * 400; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const smat = new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }); const stars = new THREE.Points(sg, smat); stars.frustumCulled = false; scene.add(stars);

  // cinzas no ar
  const N = 700, ap = new Float32Array(N * 3), av = new Float32Array(N * 3); const BOX = 46;
  for (let i = 0; i < N; i++) { ap[i * 3] = (Math.random() - .5) * BOX; ap[i * 3 + 1] = Math.random() * 14; ap[i * 3 + 2] = (Math.random() - .5) * BOX; av[i * 3] = .5 + Math.random() * .6; av[i * 3 + 1] = -(.25 + Math.random() * .5); av[i * 3 + 2] = (Math.random() - .5) * .5; }
  const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(ap, 3));
  const amat = new THREE.PointsMaterial({ color: 0xc9c6bb, size: .09, transparent: true, opacity: .55, depthWrite: false }); const ash = new THREE.Points(ag, amat); ash.frustumCulled = false; scene.add(ash);

  function update(hour, dt, focus) {
    sample(hour, env);
    scene.background.copy(env.fog); scene.fog.color.copy(env.fog); scene.fog.density = env.density;
    hemi.color.copy(env.hs); hemi.groundColor.copy(env.hg); hemi.intensity = env.hi * 1.7; renderer.toneMappingExposure = 1.35 + .55 * env.night;
    // posição do sol (dia 6–19) ou da lua (19–6)
    const day = hour >= 6 && hour < 19; const u = day ? (hour - 6) / 13 : (((hour - 19 + 24) % 24) / 11);
    const az = -1.15 + u * 2.3 + (day ? 0 : Math.PI), el = Math.max(.2, Math.sin(u * Math.PI) * (day ? 1.0 : .85));
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el) * .8 - .2).normalize();
    sun.position.copy(focus).addScaledVector(dir, 90); sun.target.position.copy(focus);
    sun.color.copy(env.sun); sun.intensity = env.si;
    smat.opacity = Math.max(0, env.night - .25) * 1.2; stars.position.copy(focus);
    // cinzas
    const wx = 1.2 + Math.sin(hour * 3) * .3;
    for (let i = 0; i < N; i++) {
      const o = i * 3; ap[o] += av[o] * dt * wx; ap[o + 1] += av[o + 1] * dt; ap[o + 2] += av[o + 2] * dt + Math.sin(ap[o] * .3 + i) * .004;
      for (const k of [0, 2]) { const d = ap[o + k] - focus[k === 0 ? 'x' : 'z']; if (d > BOX / 2) ap[o + k] -= BOX; else if (d < -BOX / 2) ap[o + k] += BOX; }
      if (ap[o + 1] < 0) ap[o + 1] += 14;
    }
    ag.attributes.position.needsUpdate = true; ash.position.set(0, 0, 0); amat.opacity = .25 + .35 * (1 - env.night * .5);
  }
  return { env, update, sun, hemi };
}
