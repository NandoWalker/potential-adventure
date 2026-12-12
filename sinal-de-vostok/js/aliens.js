// SINAL DE VOSTOK — os cinzentos: vagam perto de onde caíram, percebem pela visão (a lanterna os atrai),
// ouvem tiros e passos, caçam, atacam com um pulso psíquico à distância e com as mãos de perto.
import * as THREE from 'three';
import { clone as skClone } from './vendor/jsm/utils/SkeletonUtils.js';
import { clamp, lerp, mulberry } from './lib.js';
import { collide, groundY, interiorAt, blockT } from './combat.js';
import { novoCorpo, ferirParte, volumes, raioParte } from './corpo.js';

// vida de cada parte e raios dos volumes de acerto (cabeça grande)
const VIDA = { cab: 40, tor: 90, be: 50, bd: 50, pe: 60, pd: 60 };
const RAIO = { cab: 0.17, cabUp: 0.16, tor: 0.17, be: 0.065, bd: 0.065, pe: 0.09, pd: 0.09 };

const RA = 0.3, ESC = 0.9;
const VW = 0.96 * ESC, VJ = 2.51 * ESC;   // velocidade natural dos clipes já na escala do cinzento
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Aliens {
  constructor(scene, W, gltf, clips) {
    this.scene = scene; this.W = W; this.list = []; this.rand = mulberry(77); this.onEvent = null;
    // clipes do personagem, sem trilhas de posição (só a pelve): o corpo do cinzento tem outras medidas
    const strip = n => { const c = clips.find(x => x.name === n).clone(); c.tracks = c.tracks.filter(t => !t.name.endsWith('.position') || t.name.startsWith('pelvis.')); return c; };
    this.clips = { idle: strip('Idle_Loop'), walk: strip('Walk_Loop'), run: strip('Jog_Fwd_Loop'), psi: strip('Spell_Simple_Shoot'), golpe: strip('Punch_Cross'), dor: strip('Hit_Chest'), morte: strip('Death01'), espreita: strip('Crouch_Idle_Loop') };
    this.base = gltf.scene;
    this.base.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (o.material.name === 'olho') { o.material.emissive = new THREE.Color('#1c1030'); } } });
    // pulso psíquico: anel violeta que corre até o alvo
    this.pulsos = [];
    const pm = new THREE.MeshBasicMaterial({ color: '#a77bff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 6, 20), pm.clone()); scene.add(m); this.pulsos.push({ m, t: 0 }); }
    // onde vivem: três perto da cratera, um na mata do norte, um que ronda a aldeia
    for (const [x, z, r] of [[58, -52, 9], [72, -64, 8], [60, -70, 8], [-24, 64, 14], [2, -36, 20]]) this.add(x, z, r);
  }
  ev(t, d) { if (this.onEvent) this.onEvent(t, d); }
  add(x, z, r) {
    const model = skClone(this.base), root = new THREE.Group(); model.scale.setScalar(ESC); root.add(model); this.scene.add(root);
    const mixer = new THREE.AnimationMixer(model), A = {};
    for (const k in this.clips) { const a = mixer.clipAction(this.clips[k]); a.play(); a.setEffectiveWeight(0); A[k] = a; if (['psi', 'golpe', 'dor', 'morte'].includes(k)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } }
    const al = {
      root, model, mixer, A, w: { idle: 1, walk: 0, run: 0, espreita: 0, psi: 0, golpe: 0, dor: 0, morte: 0 },
      pos: new THREE.Vector3(x, this.W.height(x, z), z), home: { x, z, r }, face: this.rand() * 6.28, speed: 0,
      corpo: novoCorpo(VIDA), vols: volumes(model, RAIO), dead: false, estado: 'vagar', alerta: 0, goal: null, espera: 1 + this.rand() * 3, cdPsi: 3 + this.rand() * 3, golpeT: 0, psiT: 0, dorT: 0, perdido: 0, visto: null, zig: this.rand() * 6, interior: -1,
      ferir: (d, from, parte) => this.ferir(al, d, from, parte),
    };
    al.A.idle.time = this.rand() * 2;
    this.list.push(al);
  }
  // efeitos: perna zerada manca, braço zerado enfraquece o golpe, cabeça ferida não solta o pulso psíquico
  manca(al) { const c = al.corpo, n = (c.pe.hp <= 0) + (c.pd.hp <= 0); return n === 2 ? 0.3 : n ? 0.5 : 1; }
  forca(al) { const c = al.corpo; return Math.max(0.3, (c.be.hp > 0 ? 0.5 : 0) + (c.bd.hp > 0 ? 0.5 : 0)); }
  // parte do corpo que o raio (da câmera ou da bala) atravessa primeiro
  raio(o, d, tmax) { let best = null; for (const al of this.list) { if (al.dead) continue; const h = raioParte(al.vols, o, d, tmax); if (h && (!best || h.t < best.t)) best = { al, p: h.p, t: h.t }; } return best; }
  ferir(al, d, from, parte = 'tor') {
    if (al.dead) return;
    const r = ferirParte(al.corpo, parte, d); al.dorT = parte === 'cab' ? 0.6 : 0.35; al.A.dor.reset().play();
    if (al.estado !== 'cacar') { al.estado = 'cacar'; al.alerta = 1; al.visto = from.clone(); al.perdido = 0; }
    if (r.morto) { al.dead = true; al.A.morte.reset().play(); al.golpeT = al.psiT = 0; this.ev('morte', al); }
    else this.ev('dor', al);
  }
  ouvir(x, z, r) {
    for (const al of this.list) { if (al.dead) continue; const d = Math.hypot(al.pos.x - x, al.pos.z - z); if (d > r) continue;
      if (al.estado === 'cacar') { if (!al.vendo) al.visto = new THREE.Vector3(x, 0, z); continue; }
      al.estado = 'investigar'; al.goal = { x: x + (this.rand() - 0.5) * 3, z: z + (this.rand() - 0.5) * 3 }; al.alerta = Math.max(al.alerta, 0.5); }
  }
  update(dt, pl, night) {
    for (const al of this.list) this.uma(al, dt, pl, night);
    for (const p of this.pulsos) {
      if (p.t <= 0) { p.m.material.opacity = 0; continue; }
      p.t -= dt; const k = 1 - p.t / p.max; p.m.position.lerpVectors(p.a, p.b, k); p.m.lookAt(p.b); p.m.material.opacity = 0.85 * (1 - k * 0.5); p.m.scale.setScalar(0.6 + k * 1.6);
      if (p.t <= 0 && p.hit) p.hit();
    }
  }
  pulso(a, b, hit) { const p = this.pulsos.find(x => x.t <= 0) || this.pulsos[0]; p.a = a; p.b = b; p.t = p.max = Math.max(0.15, a.distanceTo(b) / 22); p.hit = hit; }
  uma(al, dt, pl, night) {
    const W = this.W, p = al.pos;
    if (al.dead) { this.anima(al, dt, { morte: 1 }); return; }
    const dx = pl.pos.x - p.x, dz = pl.pos.z - p.z, d = Math.hypot(dx, dz);
    // ---- percepção ----
    al.vendo = false;
    if (!pl.dead && d < 34) {
      const lit = pl.lampOn && d < 24 && Math.abs(wrap(Math.atan2(-dx, -dz) - pl.aimYaw)) < 0.42;
      let alc = (night > 0.5 ? 9 : 17) * (pl.crouch ? 0.62 : 1) * (pl.interior >= 0 ? 0.7 : 1) + (pl.lampOn ? 9 : 0);
      if (lit) alc = Math.max(alc, 24);
      const fov = Math.abs(wrap(Math.atan2(dx, dz) - al.face)) < 1.15 || d < 2.5 || lit;
      if (d < alc && fov && blockT(W, p.x, p.z, pl.pos.x, pl.pos.z) >= 0.999) {
        al.vendo = true; al.alerta += dt * ((lit ? 2.2 : 1.1) * (1 - d / alc) + 0.35);
        if (al.alerta >= 1 && al.estado !== 'cacar') { al.estado = 'cacar'; al.perdido = 0; this.ev('viu', al); if (lit) al.espera = 0.6; }
      } else al.alerta = Math.max(0, al.alerta - dt * 0.15);
    }
    if (al.vendo && al.estado === 'cacar') { al.visto = pl.pos.clone(); al.perdido = 0; }
    // ---- decisão ----
    let alvo = null, vel = 0;
    al.cdPsi -= dt; al.espera -= dt;
    if (al.golpeT > 0) {                                   // golpe em andamento
      al.golpeT -= dt; if (al.golpeT <= 0.55 && !al.golpeu) { al.golpeu = true; if (d < 1.75 && !pl.dead) this.ev('golpe', al); }
    } else if (al.psiT > 0) {                              // pulso em andamento
      al.psiT -= dt; if (al.psiT <= 0.25 && !al.psiu) { al.psiu = true; if (al.vendo) this.pulso(p.clone().setY(p.y + 1.3), pl.pos.clone().setY(pl.pos.y + 1.2), () => { if (blockT(W, p.x, p.z, pl.pos.x, pl.pos.z) > 0.99 && !pl.dead) this.ev('psi', al); }); }
    } else if (al.estado === 'cacar') {
      if (!al.vendo) { al.perdido += dt; if (al.perdido > 7) { al.estado = 'investigar'; al.goal = al.visto ? { x: al.visto.x, z: al.visto.z } : null; } }
      if (al.vendo && d < 1.35 && !pl.dead) { al.golpeT = 1.0; al.golpeu = false; al.A.golpe.reset().play(); }
      else if (al.vendo && d > 6 && d < 20 && al.cdPsi <= 0 && al.corpo.cab.hp >= al.corpo.cab.max && this.rand() < dt * 1.5) { al.psiT = 0.55; al.psiu = false; al.cdPsi = 4 + this.rand() * 4; al.A.psi.reset().play(); this.ev('psicarga', al); }
      else if (al.espera > 0) vel = 0;                     // congela um instante quando a luz o encontra
      else if (al.visto) { alvo = al.visto; vel = d < 4 ? 3.0 : 4.1; }
    } else if (al.estado === 'investigar') {
      if (al.goal) { alvo = al.goal; vel = 1.7; if (Math.hypot(al.goal.x - p.x, al.goal.z - p.z) < 1) { al.goal = null; al.espera = 2 + this.rand() * 3; } }
      else if (al.espera <= 0) { al.estado = 'vagar'; al.alerta = 0; }
    } else {
      const r = al.home.r * (night > 0.5 ? 2.2 : 1);
      if (!al.goal && al.espera <= 0) { const a = this.rand() * 6.28, rr = Math.sqrt(this.rand()) * r; al.goal = { x: al.home.x + Math.cos(a) * rr, z: al.home.z + Math.sin(a) * rr }; }
      if (al.goal) { alvo = al.goal; vel = 0.85; if (Math.hypot(al.goal.x - p.x, al.goal.z - p.z) < 0.8) { al.goal = null; al.espera = 2 + this.rand() * 5; } }
    }
    if (al.dorT > 0) { al.dorT -= dt; vel *= 0.3; }
    vel *= this.manca(al);
    // ---- movimento ----
    let want = al.face;
    if (alvo) {
      let gx = alvo.x - p.x, gz = alvo.z - p.z; const gl = Math.hypot(gx, gz) || 1; gx /= gl; gz /= gl;
      if (al.estado === 'cacar' && d > 4) { al.zig += dt * 2.2; const s = Math.sin(al.zig) * 0.55; const nx = gx - gz * s, nz = gz + gx * s; const nl = Math.hypot(nx, nz); gx = nx / nl; gz = nz / nl; }
      const ox = p.x, oz = p.z; p.x += gx * vel * dt; p.z += gz * vel * dt; collide(W, p, RA);
      const moved = Math.hypot(p.x - ox, p.z - oz); if (vel > 0 && moved < vel * dt * 0.25 && al.goal && al.estado !== 'cacar') { al.goal = null; al.espera = 0.5; }
      al.speed = lerp(al.speed, moved / Math.max(dt, 1e-4), 1 - Math.exp(-10 * dt)); want = Math.atan2(gx, gz);
    } else al.speed = lerp(al.speed, 0, 1 - Math.exp(-10 * dt));
    if ((al.golpeT > 0 || al.psiT > 0 || (al.estado === 'cacar' && al.vendo && vel === 0)) && !pl.dead) want = Math.atan2(dx, dz);
    al.face += wrap(want - al.face) * (1 - Math.exp(-8 * dt));
    al.interior = interiorAt(W, p.x, p.z);
    const fy = al.interior >= 0 ? W.interiors[al.interior].floorY : groundY(W, p.x, p.z);
    p.y = Math.abs(fy - p.y) > 1.5 ? fy : lerp(p.y, fy, Math.min(1, dt * 12));
    al.root.position.copy(p); al.root.rotation.y = al.face;
    // ---- animação ----
    const s = al.speed, mv = clamp((s - 0.1) / 0.4, 0, 1), wr = clamp((s - 1.5) / 1.2, 0, 1);
    const tg = { idle: (1 - mv) * (al.estado === 'cacar' ? 0 : 1), espreita: (1 - mv) * (al.estado === 'cacar' ? 1 : 0), walk: mv * (1 - wr), run: mv * wr };
    if (al.golpeT > 0) { for (const k in tg) tg[k] *= 0.15; tg.golpe = 1; }
    if (al.psiT > 0) { for (const k in tg) tg[k] *= 0.15; tg.psi = 1; }
    if (al.dorT > 0) tg.dor = 0.8;
    al.A.walk.timeScale = s > 0.1 ? clamp(s / VW, 0.6, 2.4) : 1; al.A.run.timeScale = s > 0.1 ? clamp(s / VJ, 0.7, 1.9) : 1;
    this.anima(al, dt, tg);
  }
  anima(al, dt, tg) {
    const f = 1 - Math.exp(-9 * dt);
    for (const k in al.w) { al.w[k] = lerp(al.w[k], tg[k] || 0, k === 'morte' ? 1 : f); al.A[k].setEffectiveWeight(al.w[k]); }
    al.mixer.update(dt);
  }
  reset() { for (const al of this.list) if (!al.dead) { al.estado = 'vagar'; al.alerta = 0; al.goal = null; al.visto = null; al.pos.set(al.home.x, this.W.height(al.home.x, al.home.z), al.home.z); } }
}
