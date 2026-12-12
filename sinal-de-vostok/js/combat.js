// SINAL DE VOSTOK — combate: armas com pente e munição contadas, falhas, dispersão, traçantes e impactos;
// física comum de colisão e linha de visão (usada pelo personagem e pelos cinzentos).
import * as THREE from 'three';
import { clamp, lerp, softTexture } from './lib.js';
import { SOLTA, mkItem, gridAdd, gridRemove } from './loot.js';

// ---------- física comum ----------
export function collide(W, p, R) {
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
export function groundY(W, x, z) {
  const P = W.pondCol;
  if (P && x > P.pier[0] && x < P.pier[2] && z > P.pier[1] && z < P.pier[3]) return Math.max(W.height(x, z), W.pond.level + 0.22);
  return W.height(x, z);
}
export function interiorAt(W, x, z) {
  for (const I of W.interiors) { const r = I.rect; if (x > r[0] - 0.05 && x < r[2] + 0.05 && z > r[1] - 0.05 && z < r[3] + 0.05) return I.index; }
  return -1;
}
// fração [0..1] do segmento a→b até o primeiro obstáculo (paredes, troncos); 1 = livre
export function blockT(W, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az; let tmin = 1;
  const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz);
  for (const b of W.boxes) {
    if (b.x1 < x0 || b.x0 > x1 || b.z1 < z0 || b.z0 > z1) continue;
    let t0 = 0, t1 = tmin;
    if (Math.abs(dx) < 1e-9) { if (ax < b.x0 || ax > b.x1) continue; }
    else { let ta = (b.x0 - ax) / dx, tb = (b.x1 - ax) / dx; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) continue; }
    if (Math.abs(dz) < 1e-9) { if (az < b.z0 || az > b.z1) continue; }
    else { let ta = (b.z0 - az) / dz, tb = (b.z1 - az) / dz; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) continue; }
    if (t0 > 0.001 && t0 < tmin) tmin = t0;
  }
  const L2 = dx * dx + dz * dz;
  for (const c of W.circles) {
    if (c.x + c.r < x0 || c.x - c.r > x1 || c.z + c.r < z0 || c.z - c.r > z1) continue;
    const fx = ax - c.x, fz = az - c.z, bq = fx * dx + fz * dz, cq = fx * fx + fz * fz - c.r * c.r, disc = bq * bq - L2 * cq;
    if (disc < 0) continue; const t = (-bq - Math.sqrt(disc)) / L2; if (t > 0.001 && t < tmin) tmin = t;
  }
  return tmin;
}

// ---------- armas ----------
export const ARMAS = {
  pm: { n: 'Makarov PM', cal: 'm918', cap: 8, dano: 30, cad: 0.2, disp: 0.03, alc: 26, recarga: 1.7, falha: 0.012, ruido: 26, auto: false, recuo: 0.09 },
  akm: { n: 'AKM', cal: 'municao', cap: 30, dano: 46, cad: 0.1, disp: 0.042, alc: 48, recarga: 2.4, falha: 0.006, ruido: 44, auto: true, recuo: 0.06 },
};
const D3 = new THREE.Vector3();
export const CAIXA = { m918: 16, municao: 20 };          // balas por caixa
export const CAL = { m918: '9×18', municao: '7,62×39' };

// estimativa do pente, como quem confere no peso e na janela
export function estimativa(n, cap) {
  if (n <= 0) return 'vazio'; const f = n / cap;
  return f > 0.85 ? 'cheio' : f > 0.55 ? 'quase cheio' : f > 0.3 ? 'pela metade' : f > 0.12 ? 'menos da metade' : 'quase vazio';
}

export class Combate {
  constructor(scene, W, player, loot) {
    this.scene = scene; this.W = W; this.player = player; this.loot = loot; this.aliens = null;
    this.cd = 0; this.ordem = []; this.onEvent = null;
    // traçantes: segmentos com cor aditiva que se apagam
    const N = 24; this.tr = []; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    this.trLines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    this.trLines.frustumCulled = false; scene.add(this.trLines);
    for (let i = 0; i < N; i++) this.tr.push({ life: 0 });
    // clarão do cano (luz sempre presente; só muda a intensidade) e fagulhas/poeira dos impactos
    this.flash = new THREE.PointLight('#ffc27a', 0, 9, 2); scene.add(this.flash);
    const tx = softTexture(64);
    this.fx = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, color: '#c9c2ad', transparent: true, opacity: 0, depthWrite: false })); s.visible = true; scene.add(s); this.fx.push({ s, life: 0, max: 1 }); }
    this.muzzle = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, color: '#ffd59a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); scene.add(this.muzzle);
    this.mflash = 0;
  }
  ev(type, data) { if (this.onEvent) this.onEvent(type, data); }
  puff(x, y, z, color, size, life) {
    const f = this.fx.find(e => e.life <= 0) || this.fx[0];
    f.s.position.set(x, y, z); f.s.material.color.set(color); f.size = size; f.life = f.max = life; f.vy = 0.6;
  }
  tracer(a, b) {
    const t = this.tr.find(e => e.life <= 0) || this.tr[0]; const i = this.tr.indexOf(t);
    const P = this.trLines.geometry.attributes.position.array; P.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6); t.life = 0.07;
    this.trLines.geometry.attributes.position.needsUpdate = true;
  }
  // munição carregada: cartuchos soltos + caixas fechadas (bolsos, colete, mochila)
  reserva(cal) { return this.loot.count(SOLTA[cal]) + this.loot.count(cal) * CAIXA[cal]; }
  // tira cartuchos soltos primeiro; sem eles, abre uma caixa e o que sobra fica solto onde ela estava
  tirar(cal, n) {
    const L = this.loot, k = SOLTA[cal]; let got = n - L.take(k, n);
    while (got < n) {
      const box = L.find(cal); if (!box) break;
      gridRemove(box.g, box.it); const m = Math.min(n - got, CAIXA[cal]); got += m;
      if (CAIXA[cal] > m) { const r = mkItem(k, CAIXA[cal] - m); if (gridAdd(box.g, r)) L.carryAdd(r); }
    }
    return got;
  }
  // ---- ações ----
  sacar(id, equipar = false) {
    const pl = this.player; if (pl.dead || pl.acao) return;
    if (id && !pl.armas[id]) { this.ev('aviso', id === 'akm' ? 'Você não tem um fuzil.' : 'Sem pistola.'); return; }
    if (equipar && pl.slot === id) return;
    pl.slot = pl.slot === id ? null : id; pl.empunhar = 0.45; this.ev('saque', pl.slot);
  }
  recarregar() {
    const pl = this.player, a = pl.slot && pl.armas[pl.slot]; if (!a || pl.dead || pl.acao) return;
    const def = ARMAS[pl.slot];
    if (a.travada) { pl.acao = { tipo: 'destravar', t: 1.1, total: 1.1 }; this.ev('destravar'); return; }
    if (a.mag >= def.cap) { this.ev('aviso', 'O pente já está cheio.'); return; }
    if (this.reserva(def.cal) <= 0) { this.ev('aviso', `Sem munição ${CAL[def.cal]}.`); return; }
    const tr = def.recarga * (pl.bracoFerido() ? 1.4 : 1); pl.acao = { tipo: 'recarga', t: tr, total: tr }; this.ev('recarga', pl.slot);
  }
  conferir() {
    const pl = this.player, a = pl.slot && pl.armas[pl.slot]; if (!a || pl.dead || pl.acao) return;
    pl.acao = { tipo: 'conferir', t: 0.9, total: 0.9 }; this.ev('conferir');
  }
  usar(id) {
    const pl = this.player; if (pl.dead || pl.acao) return false;
    const USO = { bandagem: 2.6, iodo: 1.6, tushonka: 2.2, kasha: 2.2, racao: 2.6, pao: 1.6 };
    if (!USO[id]) return false;
    if (!this.loot.count(id)) { this.ev('aviso', 'Você não tem isso.'); return false; }
    if (id === 'bandagem' && !pl.sangra) { this.ev('aviso', 'Não há sangramento.'); return false; }
    pl.acao = { tipo: 'usar', item: id, t: USO[id], total: USO[id] }; this.ev('usar', id); return true;
  }
  concluir(ac) {
    const pl = this.player, a = pl.slot && pl.armas[pl.slot];
    if (ac.tipo === 'recarga' && a) { const def = ARMAS[pl.slot]; a.mag += this.tirar(def.cal, def.cap - a.mag); a.sabe = estimativa(a.mag, def.cap); this.ev('pente', a.sabe); }
    else if (ac.tipo === 'destravar' && a) { a.travada = false; this.ev('aviso', 'Arma destravada.'); }
    else if (ac.tipo === 'conferir' && a) { a.sabe = estimativa(a.mag, ARMAS[pl.slot].cap); this.ev('pente', a.sabe); }
    else if (ac.tipo === 'usar') {
      if (this.loot.take(ac.item, 1)) return;
      if (ac.item === 'bandagem') { pl.estancar(); pl.cura += 4; this.ev('aviso', 'Sangramento estancado.'); }
      else { const cura = { iodo: 12, tushonka: 8, kasha: 7, racao: 15, pao: 5 }[ac.item]; pl.cura += cura; this.ev('aviso', ac.item === 'iodo' ? 'Ferida desinfetada.' : 'Você come depressa, de pé.'); }
      this.ev('inv');
    }
  }
  // dispersão: mira firme, parado e agachado ajudam; correr, o susto, braço ferido e tontura atrapalham
  disp(def) {
    const pl = this.player, mov = clamp(pl.speed / 2, 0, 1.6), firme = clamp(pl.mirando / 0.6, 0, 1);
    return def.disp * (1 + mov * 1.4) * (pl.crouch ? 0.7 : 1) * lerp(2.2, 1, firme) * (1 + pl.recuo * 6) * (1 + pl.psi * 2) * (pl.bracoFerido() ? 1.6 : 1);
  }
  // ---- tiro ----
  atirar(aim) {
    const pl = this.player, id = pl.slot, a = id && pl.armas[id]; if (!a || pl.dead || pl.acao || pl.empunhar > 0.05 || this.cd > 0) return false;
    const def = ARMAS[id]; this.cd = def.cad;
    if (a.travada) { this.ev('seco'); this.ev('aviso', 'Arma travada — [R] para destravar.'); this.cd = 0.35; return false; }
    if (a.mag <= 0) { this.ev('seco'); this.cd = 0.3; a.sabe = 'vazio'; return false; }
    a.mag--;
    // falha: o cartucho não sai (desgaste e munição velha)
    if (Math.random() < def.falha * (1 + a.desgaste * 3)) { a.travada = true; this.ev('trava'); this.ev('aviso', 'Arma travou!'); return false; }
    a.desgaste = Math.min(1, a.desgaste + 0.0015);
    const sp = this.disp(def);
    pl.recuo = Math.min(0.5, pl.recuo + def.recuo);
    // a bala sai do cano em linha reta até o ponto mirado (em 3D: mirar a cabeça é mirar a cabeça) e desvia pela dispersão
    const m = pl.boca(), L = def.alc; D3.subVectors(aim, m).normalize();
    const g = () => Math.random() + Math.random() - 1, yaw = Math.atan2(D3.x, D3.z) + g() * sp, pit = Math.asin(clamp(D3.y, -1, 1)) + g() * sp * 0.7;
    D3.set(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit));
    let s = blockT(this.W, m.x, m.z, m.x + D3.x * L, m.z + D3.z * L) * L;
    for (let k = 0.5; k < s; k += 0.5) if (m.y + D3.y * k < this.W.height(m.x + D3.x * k, m.z + D3.z * k)) { s = k; break; }   // chão
    const h = this.aliens.raio(m, D3, s), alvo = h && h.al;
    if (h) s = h.t;
    const hx = m.x + D3.x * s, hy = m.y + D3.y * s, hz = m.z + D3.z * s;
    this.tracer(m, new THREE.Vector3(hx, hy, hz));
    this.flash.position.copy(m); this.flash.intensity = 25; this.mflash = 0.06; this.muzzle.position.copy(m);
    if (alvo) {
      alvo.ferir(def.dano * lerp(1, 0.75, s / L), pl.pos, h.p);
      this.puff(hx, hy, hz, '#aab0a0', 0.5, 0.35); this.ev('acerto', { cab: h.p === 'cab', parte: h.p, morto: alvo.dead });
    } else if (s < L - 0.01) this.puff(hx, Math.max(hy, this.W.height(hx, hz) + 0.1), hz, '#b9b2a0', 0.7, 0.5);
    this.ev('tiro', { id, x: m.x, z: m.z, r: def.ruido });
    if (a.mag === 0) a.sabe = 'vazio';
    return true;
  }
  update(dt, inp) {
    const pl = this.player;
    this.cd = Math.max(0, this.cd - dt);
    pl.recuo = Math.max(0, pl.recuo - dt * 1.6);
    const ordTiro = this.ordem.length > 0 && this.ordem[0].tipo === 'tiro';
    pl.mirando = (inp.mira || ordTiro) && pl.slot && !pl.acao ? pl.mirando + dt : 0;
    // ordens da pausa tática: executadas em sequência
    if (this.ordem.length && !pl.acao && pl.empunhar <= 0.05 && this.cd <= 0) {
      const o = this.ordem[0];
      if (o.tipo === 'tiro') {
        if (o.alvo.dead || !pl.slot) this.ordem.shift();
        else { inp.forcaMira = o.alvo.pos; if (pl.mirando > 0.25 || pl.slot === 'akm') { this.atirar(o.alvo.pos.clone().setY(o.alvo.pos.y + 1)); if (--o.n <= 0) this.ordem.shift(); } }
      } else { this.ordem.shift(); if (o.tipo === 'recarga') this.recarregar(); else if (o.tipo === 'usar') this.usar(o.item); else if (o.tipo === 'sacar') this.sacar(o.id, true); }
    }
    if (inp.fogo && inp.aimPt && !this.ordem.length) { const def = pl.slot && ARMAS[pl.slot]; if (def && (def.auto || !this._segura)) this.atirar(inp.aimPt); }
    this._segura = !!inp.fogo;
    if (pl.acao) { pl.acao.t -= dt; if (pl.acao.t <= 0) { const ac = pl.acao; pl.acao = null; this.concluir(ac); } }
    // efeitos
    this.mflash = Math.max(0, this.mflash - dt); this.flash.intensity = this.mflash > 0 ? 25 * this.mflash / 0.06 : 0;
    this.muzzle.material.opacity = this.mflash > 0 ? 0.9 : 0; this.muzzle.scale.setScalar(0.45 + Math.random() * 0.2);
    const C = this.trLines.geometry.attributes.color.array; let any = false;
    this.tr.forEach((t, i) => { const k = t.life > 0 ? t.life / 0.07 : 0; t.life = Math.max(0, t.life - dt); C.set([1 * k, 0.85 * k, 0.55 * k, 0.5 * k, 0.4 * k, 0.25 * k], i * 6); any = any || k > 0; });
    this.trLines.geometry.attributes.color.needsUpdate = true;
    for (const f of this.fx) { if (f.life <= 0) { f.s.material.opacity = 0; continue; } f.life -= dt; const k = 1 - f.life / f.max; f.s.material.opacity = 0.55 * (1 - k); f.s.scale.setScalar(f.size * (0.6 + k * 1.2)); f.s.position.y += f.vy * dt; }
  }
}
