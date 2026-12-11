// SINAL DE VOSTOK — atmosfera: relógio, sol e lua com sombras, céu, névoa, tempo (limpo, nublado, chuva, neblina) e partículas.
import * as THREE from 'three';
import { clamp, lerp, smooth, softTexture, mulberry } from './lib.js';

// hora, cor do sol, força do sol, céu, chão (luz ambiente), força ambiente, cor da névoa
const KEYS = [
  [0, '#93acdf', 1.3, '#3a4a6c', '#101218', 0.95, '#121722'],
  [4.6, '#93acdf', 1.2, '#3a4a6c', '#101218', 0.92, '#161c2a'],
  [5.6, '#c27a5e', 1.0, '#666d88', '#2e2925', 1.0, '#545160'],
  [6.8, '#f2a46c', 3.4, '#9aa8b8', '#544a38', 1.3, '#918e88'],
  [9, '#ffe2bd', 4.8, '#b2bec8', '#5e5542', 1.45, '#a2a7a5'],
  [13, '#fff3df', 5.2, '#bcc6ce', '#625946', 1.5, '#aaafad'],
  [16.5, '#ffd6a0', 4.7, '#adb6bd', '#5e5441', 1.42, '#9f9e97'],
  [18.3, '#f59a5e', 3.8, '#958ca0', '#544538', 1.3, '#8c776f'],
  [19.4, '#c0604a', 1.2, '#565470', '#272123', 1.05, '#433d4b'],
  [20.4, '#93acdf', 1.2, '#3c4766', '#111318', 0.95, '#19202d'],
  [24, '#93acdf', 1.3, '#3a4a6c', '#101218', 0.95, '#121722'],
].map(k => [k[0], new THREE.Color(k[1]), k[2], new THREE.Color(k[3]), new THREE.Color(k[4]), k[5], new THREE.Color(k[6])]);
export const TEMPOS = ['limpo', 'nublado', 'chuva', 'neblina'];
const ALVO = { limpo: [0, 0, 0], nublado: [1, 0, 0.2], chuva: [1, 1, 0.45], neblina: [0.6, 0, 1] };
const NOME = { limpo: 'céu limpo', nublado: 'nublado', chuva: 'chuva', neblina: 'neblina' };

export class Atmos {
  constructor(scene, renderer, world, q, hour) {
    this.scene = scene; this.renderer = renderer; this.W = world; this.q = q;
    this.hour = hour; this.day = 1; this.weather = 'nublado'; this.mix = [1, 0, 0.2]; this.wet = 0; this.t = 0;
    this.rand = mulberry(77);
    this.hemi = new THREE.HemisphereLight('#fff', '#444', 0.6); scene.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight('#fff', 2);
    sun.castShadow = q.shadow > 0; sun.shadow.mapSize.set(q.shadow || 512, q.shadow || 512);
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.09; sun.shadow.camera.near = 1; sun.shadow.camera.far = 300;
    scene.add(sun, sun.target);
    scene.fog = new THREE.Fog('#888', 60, 200); scene.background = new THREE.Color('#888');
    this.dir = new THREE.Vector3(); this.fogC = new THREE.Color(); this.tmp = new THREE.Color(); this.sunC = new THREE.Color();
    this.night = 0; this.lampsOn = 0; this.light = 1;
    this.mkRain(); this.mkDust(); this.mkMist(); this.mkLeaves(); this.mkSmoke(); this.mkSpores();
    this.signal = { next: 8, step: -1, t: 0, glow: 0 };
  }
  get label() { return NOME[this.weather]; }
  clock() { const h = Math.floor(this.hour), m = Math.floor((this.hour - h) * 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }
  setWeather(w) { this.weather = w; }
  cycleWeather() { this.setWeather(TEMPOS[(TEMPOS.indexOf(this.weather) + 1) % TEMPOS.length]); }

  // ---------- partículas ----------
  mkRain() {
    const N = this.q.rain, pos = new Float32Array(N * 6), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#b4bcc4', transparent: true, opacity: 0, fog: false, depthWrite: false }));
    this.rain.frustumCulled = false; this.rain.visible = false; this.scene.add(this.rain);
    this.drops = Array.from({ length: N }, () => ({ x: 0, y: -999, z: 0, v: 0 }));
  }
  mkDust() {
    const N = 110, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    this.dust = new THREE.Points(g, new THREE.PointsMaterial({ color: '#f1e3c4', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.dust.frustumCulled = false; this.scene.add(this.dust);
    this.motes = Array.from({ length: N }, () => ({ x: (this.rand() - 0.5) * 50, y: this.rand() * 4, z: (this.rand() - 0.5) * 50, p: this.rand() * 6 }));
  }
  mkMist() {
    const tex = softTexture(128); this.mist = [];
    for (let i = 0; i < 30; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#ccc', transparent: true, opacity: 0, depthWrite: false, fog: false }));
      const sc = 12 + this.rand() * 14; s.scale.set(sc, sc * 0.55, 1); s.userData = { x: (this.rand() - 0.5) * 90, z: (this.rand() - 0.5) * 90, y: 0.6 + this.rand() * 1.6, a: 0.5 + this.rand() * 0.5 };
      this.scene.add(s); this.mist.push(s);
    }
  }
  mkLeaves() {
    const N = 130, g = new THREE.PlaneGeometry(0.17, 0.11);
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 }), N);
    const pal = ['#a8873a', '#94702e', '#7d5a2b', '#b59a4c', '#6f6a33'].map(c => new THREE.Color(c));
    for (let i = 0; i < N; i++) m.setColorAt(i, pal[i % pal.length]);
    m.frustumCulled = false; m.castShadow = false; this.scene.add(m); this.leaves = m;
    this.leaf = Array.from({ length: N }, () => ({ x: 0, y: -99, z: 0, vy: 0, ph: this.rand() * 6, rest: this.rand() * 6, gy: 0, rx: 0, rz: 0 }));
    this.nearBirch = []; this.nbT = 0; this.o3 = new THREE.Object3D();
  }
  mkSmoke() {
    const tex = softTexture(64); this.smoke = [];
    for (const c of this.W.chimneys) for (let i = 0; i < 26; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#888', transparent: true, opacity: 0, depthWrite: false }));
      s.userData = { o: c, age: i / 26 * 8, life: 8 }; this.scene.add(s); this.smoke.push(s);
    }
  }
  mkSpores() {
    const N = 180, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    this.spores = new THREE.Points(g, new THREE.PointsMaterial({ color: '#b896ff', size: 3, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.spores.frustumCulled = false; this.scene.add(this.spores);
    this.spore = Array.from({ length: N }, () => ({ a: this.rand() * 6.28, r: 1 + this.rand() * 9, y: this.rand() * 5, s: (0.1 + this.rand() * 0.4) * (this.rand() < 0.5 ? -1 : 1), p: this.rand() * 6 }));
  }

  // ---------- quadro a quadro ----------
  update(dt, target, cam, zoom, timeScale) {
    this.t += dt;
    const prevH = this.hour;
    this.hour += dt * timeScale / 20;                   // 1 hora de jogo = 20 s
    if (this.hour >= 24) { this.hour -= 24; this.day++; }
    if (prevH < 6 && this.hour >= 6) { const r = this.rand(); this.setWeather(r < 0.35 ? 'limpo' : r < 0.65 ? 'nublado' : r < 0.85 ? 'chuva' : 'neblina'); }
    const h = this.hour;
    const fk = Math.min(1, dt * timeScale / 12), al = ALVO[this.weather];
    for (let i = 0; i < 3; i++) this.mix[i] = lerp(this.mix[i], al[i], fk);
    const [cl, rn, fg] = this.mix;
    this.wet = clamp(this.wet + (rn > 0.3 ? dt * timeScale / 25 : -dt * timeScale / 120), 0, 1);

    // interpola as chaves da paleta
    let i = 0; while (KEYS[i + 1][0] <= h) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = (h - a[0]) / (b[0] - a[0]);
    const sunC = this.sunC.lerpColors(a[1], b[1], t);
    let sunI = lerp(a[2], b[2], t), hemiI = lerp(a[5], b[5], t);
    this.fogC.lerpColors(a[6], b[6], t);
    this.hemi.color.lerpColors(a[3], b[3], t); this.hemi.groundColor.lerpColors(a[4], b[4], t);

    // sol de dia, lua de noite; a troca acontece com a luz quase apagada
    const sf = smooth(5.15, 5.85, h) * (1 - smooth(19.15, 19.85, h));
    this.night = 1 - smooth(5.4, 7.0, h) * (1 - smooth(18.2, 20.0, h));
    // direção da luz em passos de 2 min de jogo: girando a cada quadro, a sombra não fica presa aos texels e cintila
    const hq = Math.round(h * 30) / 30;
    if (sf > 0.5) {
      const k = clamp((hq - 5.5) / 14, 0, 1), el = Math.sin(k * Math.PI) * 0.92 + 0.12, az = k * Math.PI;
      this.dir.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az) * 0.8 + 0.25).normalize();
    } else {
      const k = ((hq + 4.5) % 24) / 10;
      this.dir.set(-Math.cos(k * 2.2) * 0.6, 0.78, 0.45 + Math.sin(k * 2.2) * 0.3).normalize();
    }
    sunI *= Math.abs(sf * 2 - 1) * lerp(1, 0.22, cl) * lerp(1, 0.75, rn);
    hemiI *= lerp(1, 1.3, cl * (1 - this.night));
    // tempo ruim deixa a névoa acinzentada
    const lum = this.fogC.r * 0.3 + this.fogC.g * 0.55 + this.fogC.b * 0.15;
    this.fogC.lerp(this.tmp.setRGB(lum, lum, lum * 1.03), cl * 0.55); this.fogC.multiplyScalar(lerp(1, 0.82, rn));
    this.sun.color.copy(sunC); this.sun.intensity = sunI; this.hemi.intensity = hemiI;
    this.light = clamp(sunI / 5 + hemiI * 0.3, 0, 1.2);

    // névoa de profundidade: a câmera ortográfica está a D do alvo; o fundo da tela fica mais longe
    const D = cam.userData.dist, vis = lerp(1, 0.38, fg) * lerp(1, 0.72, rn) * lerp(1, 0.8, this.night);
    this.scene.fog.color.copy(this.fogC); this.scene.background.copy(this.fogC);
    const hz = 1 - vis; this.scene.fog.near = D - zoom * (0.6 + 1.2 * hz); this.scene.fog.far = D + zoom * (3.4 * vis + 0.6) + 18 * vis;

    // sombra acompanha o jogador, presa à grade de texels para não tremer
    // tamanho em degraus: mudar a cada quadro (zoom suave) muda o texel e faz a sombra cintilar
    const ext = Math.ceil((zoom * 1.9 + 8) / 4) * 4, sc = this.sun.shadow.camera;
    if (sc.right !== ext) { sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.updateProjectionMatrix(); }
    const texel = 2 * ext / this.sun.shadow.mapSize.x, fwd = this.dir, rt = V1.set(0, 1, 0).cross(fwd).normalize(), up = V2.copy(fwd).cross(rt);
    const u = target.dot(rt), v = target.dot(up), st = V3.copy(target).addScaledVector(rt, Math.round(u / texel) * texel - u).addScaledVector(up, Math.round(v / texel) * texel - v);
    this.sun.target.position.copy(st); this.sun.position.copy(st).addScaledVector(this.dir, 120);

    // chuva molha tudo: menos áspero e mais escuro
    for (const m of this.W.wetMats) { m.roughness = lerp(m.userData.r0 ?? (m.userData.r0 = m.roughness), 0.42, this.wet * 0.8); m.color.setScalar(lerp(1, 0.72, this.wet)); }
    if (this.W.water) this.W.water.emissive.copy(this.fogC).multiplyScalar(0.3);
    const wind = 0.25 + rn * 0.55 + cl * 0.15;
    if (this.W.windU) { this.W.windU.value = this.t; this.W.windS.value = wind; }

    // postes e janelas acesas
    this.lampsOn = Math.max(1 - smooth(5.6, 6.6, h), smooth(18.7, 19.6, h));
    for (const L of this.W.lamps) {
      let f = 1; if (L.flick) { L.t -= dt; if (L.t < 0) { L.t = this.rand() < 0.2 ? 0.05 + this.rand() * 0.15 : 0.3 + this.rand() * 3; L.base = L.base > 0.5 && this.rand() < 0.5 ? 0.15 : 1; } f = L.base; }
      L.light.intensity = 30 * this.lampsOn * f; L.sp.material.opacity = 0.42 * this.lampsOn * f;
    }
    for (const m of this.W.litMats) m.emissiveIntensity = (0.12 + this.night * 1.6) * (0.92 + Math.sin(this.t * 7.3) * 0.04 + Math.sin(this.t * 2.1) * 0.04);

    this.updRain(dt, target, rn); this.updDust(dt, target, cl, rn); this.updMist(dt, target, fg, rn, wind);
    this.updLeaves(dt, target, wind); this.updSmoke(dt, wind); this.updCrash(dt, target);
  }
  updRain(dt, T, rn) {
    const on = rn > 0.03; this.rain.visible = on; if (!on) return;
    this.rain.material.opacity = 0.42 * rn * (1 - this.night * 0.45);
    const pos = this.rain.geometry.attributes.position.array, n = Math.floor(this.drops.length * Math.min(1, rn * 1.3)), wx = 2.2;
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i], j = i * 6;
      if (i >= n) { pos[j + 1] = pos[j + 4] = -999; continue; }
      d.y -= d.v * dt; d.x += wx * dt;
      if (d.y < T.y - 2) { d.x = T.x + (this.rand() - 0.5) * 80; d.z = T.z + (this.rand() - 0.5) * 80; d.y = T.y + 14 + this.rand() * 14; d.v = 24 + this.rand() * 8; }
      pos[j] = d.x; pos[j + 1] = d.y; pos[j + 2] = d.z; pos[j + 3] = d.x - wx * 0.03; pos[j + 4] = d.y + 0.75; pos[j + 5] = d.z;
    }
    this.rain.geometry.attributes.position.needsUpdate = true;
  }
  updDust(dt, T, cl, rn) {
    const day = 1 - this.night, op = day * (1 - cl * 0.7) * (1 - rn) * 0.28; this.dust.visible = op > 0.02; if (!this.dust.visible) return;
    this.dust.material.opacity = op;
    const pos = this.dust.geometry.attributes.position.array;
    this.motes.forEach((m, i) => {
      m.x += Math.sin(this.t * 0.3 + m.p) * dt * 0.25 + dt * 0.15; m.y += Math.sin(this.t * 0.5 + m.p * 2) * dt * 0.12; m.z += Math.cos(this.t * 0.27 + m.p) * dt * 0.2;
      if (m.x - T.x > 25) m.x -= 50; else if (m.x - T.x < -25) m.x += 50; if (m.z - T.z > 25) m.z -= 50; else if (m.z - T.z < -25) m.z += 50;
      pos[i * 3] = m.x; pos[i * 3 + 1] = T.y + 0.3 + ((m.y % 4) + 4) % 4; pos[i * 3 + 2] = m.z;
    });
    this.dust.geometry.attributes.position.needsUpdate = true;
  }
  updMist(dt, T, fg, rn, wind) {
    const h = this.hour, dawn = smooth(4.3, 5.8, h) * (1 - smooth(7.6, 9.6, h)), dusk = smooth(19, 21, h) * 0.5 + (1 - smooth(3, 5, h)) * 0.5;
    const amt = clamp(Math.max(dawn, fg * 0.95, dusk * 0.55) * (1 - rn * 0.3), 0, 1);
    const c = this.tmp.copy(this.fogC).multiplyScalar(1.18);
    for (const s of this.mist) {
      const u = s.userData; u.x += wind * dt * 0.9;
      if (u.x - T.x > 45) u.x -= 90; else if (u.x - T.x < -45) u.x += 90;
      if (u.z - T.z > 45) u.z -= 90; else if (u.z - T.z < -45) u.z += 90;
      s.position.set(u.x, this.W.height(u.x, u.z) + u.y, u.z); s.material.color.copy(c); s.material.opacity = amt * 0.2 * u.a; s.visible = amt > 0.02;
    }
  }
  updLeaves(dt, T, wind) {
    this.nbT -= dt;
    if (this.nbT < 0) { this.nbT = 2; this.nearBirch = this.W.birches.filter(([x, z]) => Math.abs(x - T.x) < 26 && Math.abs(z - T.z) < 26); }
    const o = this.o3, m = this.leaves;
    this.leaf.forEach((L, i) => {
      if (L.y < -50 || (L.rest <= 0 && L.y <= L.gy + 0.02)) {
        L.rest -= dt;
        if (L.rest < 0 && this.nearBirch.length) {
          const [bx, bz] = this.nearBirch[Math.floor(this.rand() * this.nearBirch.length)];
          L.x = bx + (this.rand() - 0.5) * 2.4; L.z = bz + (this.rand() - 0.5) * 2.4; L.gy = this.W.height(L.x, L.z) + 0.03; L.y = L.gy + 3.5 + this.rand() * 2;
          L.vy = 0.55 + this.rand() * 0.45; L.rest = 6 + this.rand() * 8;
        }
      } else if (L.y > L.gy + 0.02) {
        L.y = Math.max(L.gy, L.y - L.vy * dt); L.x += (Math.sin(this.t * 2 + L.ph) * 0.7 + wind * 1.6) * dt; L.z += Math.cos(this.t * 1.7 + L.ph) * 0.4 * dt;
        L.gy = this.W.height(L.x, L.z) + 0.03; L.rx = this.t * 3 + L.ph; L.rz = Math.sin(this.t * 2.3 + L.ph) * 1.2;
      } else { L.rx = Math.PI / 2; L.rz = L.ph; L.rest -= dt; }
      o.position.set(L.x, L.y, L.z); o.rotation.set(L.rx, L.ph, L.rz); o.scale.setScalar(L.y < -50 ? 0 : 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }
  updSmoke(dt, wind) {
    const c = this.tmp.copy(this.fogC).lerp(V4c.set('#8a8784'), 0.45).multiplyScalar(0.55 + this.light * 0.6);
    for (const s of this.smoke) {
      const u = s.userData; u.age += dt; if (u.age > u.life) u.age -= u.life;
      const k = u.age / u.life;
      s.position.set(u.o.x + wind * u.age * 0.9 + Math.sin(u.age * 1.3 + u.o.z) * 0.2, u.o.y + u.age * 0.62, u.o.z + Math.cos(u.age * 0.9) * 0.2);
      const sc = 0.5 + k * 2.6; s.scale.set(sc, sc, 1);
      s.material.opacity = smooth(0, 0.08, k) * (1 - smooth(0.35, 1, k)) * 0.42; s.material.color.copy(c);
    }
  }
  // o objeto da cratera pulsa; a cada tanto, o sinal: três pulsos longos e um curto
  updCrash(dt, T) {
    const C = this.W.crash; if (!C) return;
    const near = Math.hypot(T.x - C.x, T.z - C.z) < 90; this.spores.visible = near;
    const S = this.signal; S.t += dt; let g = 0;
    if (S.step < 0) { if (S.t > S.next) { S.step = 0; S.t = 0; } }
    else {
      const seq = [[0.9, 0.5], [0.9, 0.5], [0.9, 0.5], [0.3, 2]], [on, off] = seq[S.step];
      if (S.t < on) g = Math.sin(S.t / on * Math.PI); else if (S.t > on + off) { S.step++; S.t = 0; if (S.step >= seq.length) { S.step = -1; S.next = 14 + this.rand() * 10; } }
    }
    S.glow = g; this.signalNow = g;
    const p = 0.5 + Math.sin(this.t * 1.3) * 0.5;
    C.light.intensity = 26 + p * 16 + g * 90; C.glow.emissiveIntensity = 1.5 + p * 0.9 + g * 4;
    if (!near) return;
    const pos = this.spores.geometry.attributes.position.array;
    this.spore.forEach((s, i) => {
      s.a += s.s * dt * (1 + g * 3); s.y += dt * (0.15 + g * 0.8); if (s.y > 6) s.y = 0;
      const r = s.r + Math.sin(this.t + s.p) * 0.5;
      pos[i * 3] = C.x + Math.cos(s.a) * r; pos[i * 3 + 1] = C.y + 0.3 + s.y; pos[i * 3 + 2] = C.z + Math.sin(s.a) * r;
    });
    this.spores.geometry.attributes.position.needsUpdate = true;
  }
}
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), V4c = new THREE.Color();
