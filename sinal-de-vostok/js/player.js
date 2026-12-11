// SINAL DE VOSTOK — o personagem: modelo animado (Quaternius, CC0), andar relativo à câmera isométrica,
// mistura de animações pela velocidade, agachar, vasculhar, tronco que acompanha o mouse, colisão, lanterna e silhueta atrás de paredes.
import * as THREE from 'three';
import { clamp, lerp } from './lib.js';

const R = 0.34;
// velocidades do jogo (m/s)
const VWALK = 2.0, VRUN = 4.6, VCROUCH = 1.15;
// animações: velocidade natural do clipe (m/s) e fase em que o pé esquerdo está à frente
const LOCO = {
  walk: { clip: 'Walk_Loop', v: 0.96, off: 0 },
  jog: { clip: 'Jog_Fwd_Loop', v: 2.51, off: 0 },
  sprint: { clip: 'Sprint_Loop', v: 3.29, off: 0.85 },
  cwalk: { clip: 'Crouch_Fwd_Loop', v: 0.79, off: 0.13 },
};
const ALTO = new Set(['armario', 'prateleira', 'geladeira', 'portamalas', 'lixo']);
const UP = new THREE.Vector3(0, 1, 0);

export class Player {
  constructor(scene, W, q, gltf) {
    this.W = W; this.scene = scene;
    this.pos = new THREE.Vector3(10.5, 0, 4.6); this.pos.y = W.height(this.pos.x, this.pos.z);
    this.vel = new THREE.Vector3(); this.face = Math.PI; this.speed = 0; this.interior = -1; this.busy = 0; this.target = null;
    this.crouch = false; this.cw = 0; this.phase = 0; this.twist = 0; this.lean = 0; this.pitch = 0; this.aimYaw = Math.PI;
    this.lampOn = false; this.lampK = 0; this.onStep = null;
    const root = this.root = new THREE.Group(); scene.add(root);
    const model = this.model = gltf.scene; root.add(model);
    const skinned = [];
    model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (o.isSkinnedMesh) skinned.push(o); } });
    const bone = n => model.getObjectByName(n);
    this.bones = { sp1: bone('spine_01'), sp3: bone('spine_03'), neck: bone('neck_01'), head: bone('Head'), hand: bone('hand_r'), up: bone('upperarm_r'), low: bone('lowerarm_r') };
    model.updateMatrixWorld(true);

    // acessórios: montados no espaço do modelo em pose de repouso e presos aos ossos
    const mats = {}; const M = c => mats[c] || (mats[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, flatShading: true }));
    const extras = [];
    const put = (b, geo, c, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, M(c)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; model.add(m); m.updateMatrixWorld(true); b.attach(m); extras.push(m); return m; };
    const H = this.bones.head, S = this.bones.sp3, hz = -0.03;
    // ushanka: copa, topo, aba da frente dobrada, abas das orelhas
    put(H, new THREE.CylinderGeometry(0.106, 0.114, 0.12, 9), '#3e352b', 0, 1.79, hz);
    put(H, new THREE.SphereGeometry(0.106, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), '#4a3f33', 0, 1.849, hz).scale.set(1, 0.35, 1);
    put(H, new THREE.BoxGeometry(0.22, 0.055, 0.045), '#4f4538', 0, 1.765, hz + 0.112, -0.2);
    for (const s of [-1, 1]) put(H, new THREE.BoxGeometry(0.035, 0.12, 0.13), '#433a2f', s * 0.112, 1.705, hz - 0.01, 0, 0, s * 0.1);
    // mochila e saco de dormir
    put(S, new THREE.BoxGeometry(0.32, 0.38, 0.15), '#5a4b36', 0, 1.24, -0.33);
    put(S, new THREE.BoxGeometry(0.26, 0.11, 0.06), '#4d402e', 0, 1.14, -0.43);
    put(S, new THREE.BoxGeometry(0.3, 0.05, 0.17), '#4d402e', 0, 1.41, -0.33);
    put(S, new THREE.CylinderGeometry(0.065, 0.065, 0.42, 7), '#4b5440', 0, 1.49, -0.31, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) put(S, new THREE.BoxGeometry(0.04, 0.34, 0.02), '#2e2822', s * 0.11, 1.33, 0.2, -0.12);
    // lanterna na mão direita (em T, o antebraço aponta para -x)
    const hp = this.bones.hand.getWorldPosition(new THREE.Vector3()); model.worldToLocal(hp);
    put(this.bones.hand, new THREE.CylinderGeometry(0.03, 0.026, 0.2, 7), '#2b2b2a', hp.x - 0.09, hp.y - 0.02, hp.z + 0.02, 0, 0, Math.PI / 2).castShadow = false;
    this.torchLens = put(this.bones.hand, new THREE.CircleGeometry(0.03, 8), '#fff', hp.x - 0.195, hp.y - 0.02, hp.z + 0.02, 0, -Math.PI / 2, 0);
    this.torchLens.material = new THREE.MeshBasicMaterial({ color: '#fff3d6' });

    // animações
    const mixer = this.mixer = new THREE.AnimationMixer(model);
    const clip = n => gltf.animations.find(a => a.name === n);
    const act = (n, loop = true) => { const a = mixer.clipAction(clip(n)); a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = true; a.play(); a.setEffectiveWeight(0); return a; };
    this.A = { idle: act('Idle_Loop'), cidle: act('Crouch_Idle_Loop'), kneel: act('Fixing_Kneeling'), reach: act('Interact') };
    for (const k in LOCO) { const L = LOCO[k]; L.a = act(L.clip); L.a.timeScale = 0; L.d = L.a.getClip().duration; this.A[k] = L.a; }
    this.w = {}; for (const k in this.A) this.w[k] = 0; this.w.idle = 1;
    this.A.idle.time = Math.random() * 2;

    // lanterna
    const sp = this.spot = new THREE.SpotLight('#ffe8c4', 0, 30, 0.46, 0.55, 1.3);
    sp.castShadow = q.shadow > 0; sp.shadow.mapSize.set(512, 512); sp.shadow.bias = -0.0008; sp.shadow.camera.near = 0.3; sp.shadow.camera.far = 30;
    scene.add(sp, sp.target);
    this.glow = new THREE.PointLight('#ffd9a8', 0, 4.5, 2); scene.add(this.glow);
    // silhueta vista através de paredes (só desenha onde algo está na frente)
    const xm = new THREE.MeshBasicMaterial({ color: '#d0a648', transparent: true, opacity: 0.38, depthWrite: false, depthFunc: THREE.GreaterDepth, fog: false });
    this.xray = [];
    for (const o of skinned) { const x = new THREE.SkinnedMesh(o.geometry, xm); x.bind(o.skeleton, o.bindMatrix); x.frustumCulled = false; x.renderOrder = 10; x.visible = false; o.parent.add(x); this.xray.push(x); }
    for (const o of extras) { if (o === this.torchLens) continue; const x = new THREE.Mesh(o.geometry, xm); x.renderOrder = 10; x.visible = false; o.add(x); this.xray.push(x); }
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 24), new THREE.MeshBasicMaterial({ color: '#d0a648', transparent: true, opacity: 0, depthWrite: false }));
    this.ring.rotation.x = -Math.PI / 2; scene.add(this.ring);
    this._q = new THREE.Quaternion(); this._p = new THREE.Quaternion(); this._v = new THREE.Vector3();
  }
  setXray(v) { if (this._x !== v) { this._x = v; for (const x of this.xray) x.visible = v; } }
  toggleLamp() { this.lampOn = !this.lampOn; this.flick = 0.25; }
  toggleCrouch() { this.crouch = !this.crouch; }

  update(dt, inp, cam, t) {
    const az = cam.userData.az;
    const fx = -Math.sin(az), fz = -Math.cos(az), rx = Math.cos(az), rz = -Math.sin(az);
    let wx = fx * inp.f + rx * inp.r, wz = fz * inp.f + rz * inp.r; const wl = Math.hypot(wx, wz);
    if (wl > 0) { wx /= wl; wz /= wl; }
    const busy = this.busy > 0;
    if (busy) wx = wz = 0;
    if (inp.run && wl && this.crouch) this.crouch = false; // correr levanta
    const top = this.crouch ? VCROUCH : inp.run ? VRUN : VWALK;
    // inércia: arranca e freia com suavidade, mais pesado na corrida
    const acc = wl ? (inp.run ? 5 : 7) : 9;
    const k = 1 - Math.exp(-acc * dt);
    this.vel.x += (wx * top - this.vel.x) * k; this.vel.z += (wz * top - this.vel.z) * k;
    const p = this.pos; p.x += this.vel.x * dt; p.z += this.vel.z * dt;
    const ox = p.x - this.vel.x * dt, oz = p.z - this.vel.z * dt;
    this.collide(p);
    // velocidade real (após colisão): encostar na parede não faz andar no lugar
    const rs = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 1e-4);
    this.speed = lerp(this.speed, Math.min(rs, Math.hypot(this.vel.x, this.vel.z)), 1 - Math.exp(-14 * dt));
    // dentro de algum prédio?
    this.interior = -1;
    for (const I of this.W.interiors) { const r = I.rect; if (p.x > r[0] - 0.05 && p.x < r[2] + 0.05 && p.z > r[1] - 0.05 && p.z < r[3] + 0.05) { this.interior = I.index; break; } }
    const fy = this.interior >= 0 ? this.W.interiors[this.interior].floorY : this.groundY(p.x, p.z);
    p.y = Math.abs(fy - p.y) > 1.5 ? fy : lerp(p.y, fy, Math.min(1, dt * 14));

    // direção: o corpo segue o movimento; parado, vira para o mouse; vasculhando, encara o objeto
    let aimYaw = null;
    if (inp.aim) { const dx = inp.aim.x - p.x, dz = inp.aim.z - p.z; if (dx * dx + dz * dz > 0.3) aimYaw = Math.atan2(dx, dz); }
    let want = this.face, rate = 9;
    if (busy && this.target) { want = Math.atan2(this.target.x - p.x, this.target.z - p.z); rate = 7; }
    else if (this.speed > 0.35 && wl) want = Math.atan2(this.vel.x, this.vel.z);
    else if (aimYaw !== null) { const d0 = wrap(aimYaw - this.face); if (Math.abs(d0) > 1.0) want = aimYaw - Math.sign(d0) * 0.6; rate = 4; }
    const dYaw = wrap(want - this.face) * (1 - Math.exp(-rate * dt)); this.face += dYaw;
    // tronco e cabeça acompanham o mouse (até ~65°)
    const tw = busy || aimYaw === null ? 0 : clamp(wrap(aimYaw - this.face), -1.15, 1.15) * (this.speed > 2.8 ? 0.35 : 1);
    this.twist = lerp(this.twist, tw, 1 - Math.exp(-8 * dt));
    this.aimYaw = this.face + this.twist;
    // inclinação: para dentro da curva e para a frente ao acelerar
    const yawRate = dYaw / Math.max(dt, 1e-4);
    this.lean = lerp(this.lean, clamp(-yawRate * this.speed * 0.018, -0.16, 0.16), 1 - Math.exp(-6 * dt));
    this.root.position.copy(p); this.root.rotation.set(0, this.face, 0); this.model.rotation.z = this.lean;

    // ---- animação ----
    this.cw = lerp(this.cw, this.crouch && !busy ? 1 : 0, 1 - Math.exp(-7 * dt));
    const s = this.speed, st = 1 - this.cw;
    const tg = { idle: 0, walk: 0, jog: 0, sprint: 0, cidle: 0, cwalk: 0, kneel: 0, reach: 0 };
    if (busy) { tg[this.target && ALTO.has(this.target.kind) ? 'reach' : 'kneel'] = 1; }
    else {
      const mv = clamp((s - 0.12) / 0.5, 0, 1);
      const wj = clamp((s - 1.9) / 1.3, 0, 1), js = clamp((s - 3.6) / 1.0, 0, 1);
      tg.idle = st * (1 - mv); tg.walk = st * mv * (1 - wj); tg.jog = st * mv * wj * (1 - js); tg.sprint = st * mv * wj * js;
      tg.cidle = this.cw * (1 - mv); tg.cwalk = this.cw * mv;
    }
    const fade = 1 - Math.exp(-(busy || this._busy ? 6 : 10) * dt);
    if (busy && !this._busy) { const a = tg.kneel ? this.A.kneel : this.A.reach; a.time = tg.kneel ? 0.4 : 0; }
    this._busy = busy;
    for (const n in tg) { this.w[n] = lerp(this.w[n], tg[n], fade); this.A[n].setEffectiveWeight(this.w[n]); }
    // passadas sincronizadas: uma fase comum, avançada pela distância percorrida / comprimento do ciclo
    let cyc = 0, ws = 0;
    for (const n in LOCO) { const L = LOCO[n], w = this.w[n]; cyc += w * L.v * L.d; ws += w; }
    const prev = this.phase;
    if (ws > 0.02) this.phase += dt * s / (cyc / ws);
    for (const n in LOCO) { const L = LOCO[n]; L.a.time = (((this.phase + L.off) % 1) + 1) % 1 * L.d; }
    const half = x => Math.floor(x * 2);
    if (this.onStep && s > 0.5 && half(prev) !== half(this.phase)) this.onStep(s > 3.6, this.cw > 0.5);
    // braço da lanterna
    this.lampK = lerp(this.lampK, this.lampOn ? 1 : 0, Math.min(1, dt * 10));
    this.armK = lerp(this.armK || 0, this.lampOn && !busy ? 1 - 0.5 * clamp(s - 3.6, 0, 1) : 0, 1 - Math.exp(-8 * dt));
    this.mixer.update(dt);
    // torção de coluna/pescoço por cima da animação (sobre o eixo vertical do mundo)
    this.root.updateMatrixWorld(true);
    if (Math.abs(this.twist) > 0.002) { this.yaw(this.bones.sp1, this.twist * 0.35); this.yaw(this.bones.sp3, this.twist * 0.3); this.yaw(this.bones.neck, this.twist * 0.15); this.yaw(this.bones.head, this.twist * 0.2); }
    // braço da lanterna: aponta o antebraço para a mira, por cima da animação
    if (this.armK > 0.01) {
      const fx = Math.sin(this.aimYaw), fz = Math.cos(this.aimYaw), bob = Math.sin(this.phase * Math.PI * 4) * 0.04 * clamp(s / 2, 0, 1);
      this.aim(this.bones.up, this.bones.low, this._v.set(fx * 0.5 - fz * 0.28, -0.8, fz * 0.5 + fx * 0.28), this.armK);
      this.aim(this.bones.low, this.bones.hand, this._v.set(fx + fz * 0.12, 0.06 + bob - this.cw * 0.1, fz - fx * 0.12), this.armK);
    }

    // lanterna (pisca ao ligar); o facho segue a mira
    this.flick = Math.max(0, (this.flick || 0) - dt);
    const fl = this.flick > 0 ? (Math.sin(t * 90) > 0 ? 1 : 0.2) : 1;
    const sa = Math.sin(this.aimYaw), ca = Math.cos(this.aimYaw), hy = this.cw * -0.45;
    // a luz sai da frente do corpo: cabeça e braço ficam atrás dela e não fazem sombra no facho
    this.spot.position.set(p.x + sa * 0.62, p.y + 1.15 + hy, p.z + ca * 0.62);
    this.spot.target.position.set(p.x + sa * 9, p.y - 0.4, p.z + ca * 9);
    this.spot.intensity = 70 * this.lampK * fl;
    this.glow.position.set(p.x + sa * 1.3, p.y + 0.9 + hy, p.z + ca * 1.3); this.glow.intensity = 3 * this.lampK * fl;
    this.torchLens.material.color.setScalar(this.lampOn ? 1 : 0.25);
    this.ring.position.set(p.x, p.y + 0.04, p.z);
  }
  // gira um osso em torno do eixo vertical do mundo
  yaw(b, a) {
    b.parent.updateWorldMatrix(true, false);
    b.parent.getWorldQuaternion(this._p);
    this._q.setFromAxisAngle(UP, a);
    // q_local' = P^-1 * Ry * P * q_local
    b.quaternion.premultiply(this._p).premultiply(this._q).premultiply(this._p.invert());
  }
  // gira um osso para que o segmento até o filho aponte na direção dada (mundo), com peso k
  aim(b, child, dir, k) {
    b.updateWorldMatrix(true, false);
    const a = b.getWorldPosition(this._a || (this._a = new THREE.Vector3())), c = child.getWorldPosition(this._c || (this._c = new THREE.Vector3()));
    c.sub(a).normalize(); dir.normalize();
    this._q.setFromUnitVectors(c, dir); if (k < 1) this._q.slerp(this._i || (this._i = new THREE.Quaternion()), 1 - k);
    b.parent.getWorldQuaternion(this._p);
    b.quaternion.premultiply(this._p).premultiply(this._q).premultiply(this._p.invert());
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
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
