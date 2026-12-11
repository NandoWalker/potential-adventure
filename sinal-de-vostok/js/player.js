// SINAL DE VOSTOK — o personagem: modelo low-poly, andar relativo à câmera isométrica, colisão, lanterna e silhueta atrás de paredes.
import * as THREE from 'three';
import { clamp, lerp } from './lib.js';

const R = 0.34;

export class Player {
  constructor(scene, W, q) {
    this.W = W; this.scene = scene;
    this.pos = new THREE.Vector3(10.5, 0, 4.6); this.pos.y = W.height(this.pos.x, this.pos.z);
    this.vel = new THREE.Vector3(); this.face = Math.PI; this.phase = 0; this.speed = 0; this.interior = -1; this.busy = 0;
    this.lampOn = false; this.lampK = 0; this.onStep = null;
    const root = this.root = new THREE.Group(); scene.add(root);
    const mats = {}; const M = c => mats[c] || (mats[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.88 }));
    const box = (parent, w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
    const pivot = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); root.add(g); return g; };
    this.legs = [-1, 1].map(s => { const g = pivot(s * 0.13, 0.93, 0); box(g, 0.17, 0.82, 0.2, 0, -0.42, 0, '#393b33'); box(g, 0.19, 0.16, 0.3, 0, -0.86, 0.04, '#1e1c19'); return g; });
    this.body = pivot(0, 0.93, 0);
    box(this.body, 0.5, 0.64, 0.3, 0, 0.36, 0, '#4d513e');
    for (let k = 0; k < 4; k++) box(this.body, 0.51, 0.02, 0.31, 0, 0.14 + k * 0.14, 0, '#3f4333');
    box(this.body, 0.52, 0.07, 0.32, 0, 0.05, 0, '#2a2520');
    box(this.body, 0.3, 0.08, 0.26, 0, 0.7, 0, '#3f4333');
    box(this.body, 0.38, 0.48, 0.2, 0, 0.4, -0.25, '#5a4b36'); box(this.body, 0.34, 0.1, 0.12, 0, 0.28, -0.36, '#4d402e');
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.42, 6), M('#4b5440')); roll.rotation.z = Math.PI / 2; roll.position.set(0, 0.7, -0.25); roll.castShadow = true; this.body.add(roll);
    this.head = new THREE.Group(); this.head.position.set(0, 0.8, 0); this.body.add(this.head);
    box(this.head, 0.23, 0.25, 0.24, 0, 0.13, 0, '#a98f78');
    box(this.head, 0.29, 0.13, 0.3, 0, 0.3, -0.01, '#3e352b'); box(this.head, 0.3, 0.05, 0.08, 0, 0.27, 0.14, '#4a4034');
    box(this.head, 0.05, 0.15, 0.2, -0.14, 0.16, -0.02, '#3e352b'); box(this.head, 0.05, 0.15, 0.2, 0.14, 0.16, -0.02, '#3e352b');
    this.arms = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 0.31, 0.62, 0); this.body.add(g); box(g, 0.14, 0.56, 0.16, 0, -0.28, 0, '#474b39'); box(g, 0.11, 0.12, 0.12, 0, -0.6, 0.01, '#a2897a'); return g; });
    const torch = box(this.arms[1], 0.07, 0.07, 0.22, 0, -0.6, 0.12, '#2b2b2a');
    this.torchLens = new THREE.Mesh(new THREE.CircleGeometry(0.035, 8), new THREE.MeshBasicMaterial({ color: '#fff3d6' })); this.torchLens.position.set(0, -0.6, 0.235); this.arms[1].add(this.torchLens);
    // lanterna
    const sp = this.spot = new THREE.SpotLight('#ffe8c4', 0, 30, 0.46, 0.55, 1.3);
    sp.castShadow = q.shadow > 0; sp.shadow.mapSize.set(512, 512); sp.shadow.bias = -0.0008; sp.shadow.camera.near = 0.3; sp.shadow.camera.far = 30;
    scene.add(sp, sp.target);
    this.glow = new THREE.PointLight('#ffd9a8', 0, 4.5, 2); scene.add(this.glow);
    // silhueta vista através de paredes (só desenha onde algo está na frente)
    const xm = new THREE.MeshBasicMaterial({ color: '#d0a648', transparent: true, opacity: 0.38, depthWrite: false, depthFunc: THREE.GreaterDepth, fog: false });
    this.xray = [];
    const ms = []; root.traverse(o => { if (o.isMesh && o !== this.torchLens) ms.push(o); });
    for (const o of ms) { const x = new THREE.Mesh(o.geometry, xm); x.renderOrder = 10; x.visible = false; o.add(x); this.xray.push(x); }
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 24), new THREE.MeshBasicMaterial({ color: '#d0a648', transparent: true, opacity: 0, depthWrite: false }));
    this.ring.rotation.x = -Math.PI / 2; scene.add(this.ring);
  }
  setXray(v) { if (this._x !== v) { this._x = v; for (const x of this.xray) x.visible = v; } }
  toggleLamp() { this.lampOn = !this.lampOn; this.flick = 0.25; }

  update(dt, inp, cam, t) {
    const az = cam.userData.az;
    const fx = -Math.sin(az), fz = -Math.cos(az), rx = Math.cos(az), rz = -Math.sin(az);
    let wx = fx * inp.f + rx * inp.r, wz = fz * inp.f + rz * inp.r; const wl = Math.hypot(wx, wz);
    if (wl > 0) { wx /= wl; wz /= wl; }
    if (this.busy > 0) { wx = wz = 0; }
    const top = inp.run ? 5.4 : 3.0, acc = wl ? 12 : 16;
    this.vel.x = lerp(this.vel.x, wx * top, Math.min(1, acc * dt)); this.vel.z = lerp(this.vel.z, wz * top, Math.min(1, acc * dt));
    const p = this.pos; p.x += this.vel.x * dt; p.z += this.vel.z * dt;
    this.collide(p);
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    // dentro de algum prédio?
    this.interior = -1;
    for (const I of this.W.interiors) { const r = I.rect; if (p.x > r[0] - 0.05 && p.x < r[2] + 0.05 && p.z > r[1] - 0.05 && p.z < r[3] + 0.05) { this.interior = I.index; break; } }
    const fy = this.interior >= 0 ? this.W.interiors[this.interior].floorY : this.groundY(p.x, p.z);
    p.y = Math.abs(fy - p.y) > 1.5 ? fy : lerp(p.y, fy, Math.min(1, dt * 14));
    // virar para o cursor; sem cursor, para onde anda
    let want = this.face;
    if (inp.aim) { const dx = inp.aim.x - p.x, dz = inp.aim.z - p.z; if (dx * dx + dz * dz > 0.25) want = Math.atan2(dx, dz); }
    else if (this.speed > 0.3) want = Math.atan2(this.vel.x, this.vel.z);
    let d = want - this.face; d = Math.atan2(Math.sin(d), Math.cos(d)); this.face += d * Math.min(1, dt * 12);
    this.root.position.copy(p); this.root.rotation.y = this.face;
    // passos: pernas e braços balançam; para trás, o passo inverte
    const back = Math.sign(this.vel.x * Math.sin(this.face) + this.vel.z * Math.cos(this.face)) || 1;
    const prev = this.phase; this.phase += dt * this.speed * 2.3 * back;
    if (this.onStep && Math.floor(prev / Math.PI) !== Math.floor(this.phase / Math.PI) && this.speed > 0.5) this.onStep(this.speed > 4);
    const sw = Math.sin(this.phase) * clamp(this.speed / 3, 0, 1.25) * 0.55;
    this.legs[0].rotation.x = sw; this.legs[1].rotation.x = -sw;
    this.arms[0].rotation.x = -sw * 0.8; this.arms[1].rotation.x = this.lampOn ? -1.1 + sw * 0.1 : sw * 0.8;
    this.body.position.y = 0.93 + Math.abs(Math.cos(this.phase)) * 0.035 * clamp(this.speed / 3, 0, 1);
    this.body.rotation.x = inp.run ? 0.12 : 0.03;
    this.head.rotation.y = Math.sin(t * 0.4) * 0.08 * (this.speed < 0.2 ? 1 : 0);
    if (this.busy > 0) { this.body.rotation.x = 0.35; this.arms[0].rotation.x = this.arms[1].rotation.x = -0.9 + Math.sin(t * 9) * 0.2; }
    // lanterna (pisca ao ligar)
    this.flick = Math.max(0, (this.flick || 0) - dt);
    const fl = this.flick > 0 ? (Math.sin(t * 90) > 0 ? 1 : 0.2) : 1;
    this.lampK = lerp(this.lampK, this.lampOn ? 1 : 0, Math.min(1, dt * 14));
    const s = Math.sin(this.face), c = Math.cos(this.face);
    this.spot.position.set(p.x + s * 0.35, p.y + 1.25, p.z + c * 0.35);
    this.spot.target.position.set(p.x + s * 9, p.y - 0.4, p.z + c * 9);
    this.spot.intensity = 70 * this.lampK * fl; this.spot.visible = this.lampK > 0.01;
    this.glow.position.set(p.x + s * 0.8, p.y + 1.0, p.z + c * 0.8); this.glow.intensity = 4 * this.lampK * fl;
    this.torchLens.material.color.setScalar(this.lampOn ? 1 : 0.25);
    this.ring.position.set(p.x, p.y + 0.04, p.z);
  }
  groundY(x, z) {
    const P = this.W.pondCol;
    if (P && x > P.pier[0] && x < P.pier[2] && z > P.pier[1] && z < P.pier[3]) return Math.max(this.W.height(x, z), this.W.pond.level + 0.22);
    return this.W.height(x, z);
  }
  collide(p) {
    const W = this.W;
    for (let it = 0; it < 2; it++) {
      for (const b of W.boxes) {
        if (p.x < b.x0 - R || p.x > b.x1 + R || p.z < b.z0 - R || p.z > b.z1 + R) continue;
        const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
        if (d >= R) continue;
        if (d > 1e-5) { p.x = cx + dx / d * R; p.z = cz + dz / d * R; }
        else { const l = p.x - b.x0, r = b.x1 - p.x, t = p.z - b.z0, bb = b.z1 - p.z, m = Math.min(l, r, t, bb); if (m === l) p.x = b.x0 - R; else if (m === r) p.x = b.x1 + R; else if (m === t) p.z = b.z0 - R; else p.z = b.z1 + R; }
      }
      for (const c of W.circles) {
        const dx = p.x - c.x, dz = p.z - c.z, rr = c.r + R; if (Math.abs(dx) > rr || Math.abs(dz) > rr) continue;
        const d = Math.hypot(dx, dz); if (d < rr && d > 1e-5) { p.x = c.x + dx / d * rr; p.z = c.z + dz / d * rr; }
      }
      const P = W.pondCol;
      if (P) { const onPier = p.x > P.pier[0] - 0.2 && p.x < P.pier[2] && p.z > P.pier[1] && p.z < P.pier[3];
        const dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz);
        if (!onPier && d < P.r) { p.x = P.x + dx / d * P.r; p.z = P.z + dz / d * P.r; }
        if (onPier && d < P.r) p.z = clamp(p.z, P.pier[1] + R * 0.6, P.pier[3] - R * 0.6); }
    }
    p.x = clamp(p.x, -W.bounds, W.bounds); p.z = clamp(p.z, -W.bounds, W.bounds);
  }
}
