// SINAL DE VOSTOK — combate: armas com pente e munição contadas, falhas, dispersão, traçantes e impactos;
// física comum de colisão e linha de visão (usada pelo personagem e pelos cinzentos).
import * as THREE from 'three';
import { clamp, lerp, softTexture } from './lib.js';
import { SOLTA, ITENS, COMIDA, BALA, estimativa, mkItem, gridRemove } from './loot.js';
export { estimativa };
const INV_ACAO = new Set(['carregar', 'descarregar', 'conferirp']);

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
export const CAL = { m918: '9×18', municao: '7,62×39' };

export class Combate {
  constructor(scene, W, player, loot) {
    this.scene = scene; this.W = W; this.player = player; this.loot = loot; this.aliens = null;
    this.cd = 0; this.onEvent = null;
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
  tracer(a, b, tr) {
    const t = this.tr.find(e => e.life <= 0) || this.tr[0]; const i = this.tr.indexOf(t);
    const P = this.trLines.geometry.attributes.position.array; P.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6); t.life = t.max = tr ? 0.3 : 0.06; t.b = tr ? 1.8 : 0.55;
    this.trLines.geometry.attributes.position.needsUpdate = true;
  }
  // pentes carregados prontos para a recarga: só no colete de carga e nos bolsos (a mochila fica nas costas)
  prontos(id) {
    const L = this.loot, gs = [L.eq.rig && L.eq.rig.g, L.pockets].filter(Boolean), out = [];
    for (const g of gs) for (const e of g.items.slice().sort((a, b) => a.y - b.y || a.x - b.x)) { const P = ITENS[e.it.k].pente; if (P && P.arma === id && e.it.m.length && !e.it.hidden) out.push({ g, it: e.it }); }
    return out;
  }
  soltas(cal) { let n = 0; for (const k in BALA) if (ITENS[k].cal === cal) n += this.loot.count(k); return n; }
  // ações de inventário (carregar/descarregar/conferir pente) param se você sacar, recarregar ou atirar
  interromper() { const pl = this.player; if (pl.acao && INV_ACAO.has(pl.acao.tipo)) { pl.acao = null; this.ev('inv'); } }
  // ---- ações ----
  sacar(id, equipar = false) {
    const pl = this.player; this.interromper(); if (pl.dead || pl.acao) return;
    if (id && !pl.armas[id]) { this.ev('aviso', id === 'akm' ? 'Você não tem um fuzil.' : 'Sem pistola.'); return; }
    if (equipar && pl.slot === id) return;
    pl.slot = pl.slot === id ? null : id; pl.empunhar = 0.45; this.ev('saque', pl.slot);
  }
  // R: troca pelo próximo pente carregado do colete/bolsos; o vazio volta para o inventário. R de novo durante a troca: larga o velho no chão (mais rápido)
  recarregar() {
    const pl = this.player; this.interromper();
    if (pl.acao && pl.acao.tipo === 'recarga' && !pl.acao.rapida) { const ac = pl.acao; ac.rapida = true; ac.t *= 0.65; ac.total *= 0.65; this.ev('aviso', 'Troca rápida: o pente velho vai para o chão.'); return; }
    const a = pl.slot && pl.armas[pl.slot]; if (!a || pl.dead || pl.acao) return;
    const def = ARMAS[pl.slot];
    if (a.travada) { pl.acao = { tipo: 'destravar', t: 1.1, total: 1.1 }; this.ev('destravar'); return; }
    const nv = this.prontos(pl.slot)[0];
    if (!nv) { this.ev('aviso', 'Nenhum pente carregado no colete ou nos bolsos.'); return; }
    const tr = def.recarga * this.saude.recarga() * (a.pente ? 1 : 0.7); pl.acao = { tipo: 'recarga', novo: nv.it, t: tr, total: tr }; this.ev('recarga', pl.slot);
  }
  conferir() {
    const pl = this.player; this.interromper(); const a = pl.slot && pl.armas[pl.slot]; if (!a || pl.dead || pl.acao) return;
    if (!a.pente) { this.ev('aviso', 'A arma está sem pente.'); return; }
    pl.acao = { tipo: 'conferir', t: 0.9, total: 0.9 }; this.ev('conferir');
  }
  // ---- pentes no inventário ----
  // balas soltas (src, na grade g) para dentro do pente, uma por vez
  carregar(pe, src, g) {
    const pl = this.player; if (pl.dead) return false;
    if (pl.acao && !INV_ACAO.has(pl.acao.tipo)) { this.ev('aviso', 'Termine o que está fazendo.'); return false; }
    const P = ITENS[pe.k].pente; if (ITENS[src.k].cal !== P.cal || !BALA[src.k]) { this.ev('aviso', 'Essa munição não serve nesse pente.'); return false; }
    if (pe.m.length >= P.cap) { this.ev('aviso', 'O pente já está cheio.'); return false; }
    const t = 0.5 * this.saude.recarga(); pl.acao = { tipo: 'carregar', pe, src, g, t, total: t }; this.ev('inv'); return true;
  }
  descarregar(pe) {
    const pl = this.player; if (pl.dead) return false;
    if (pl.acao && !INV_ACAO.has(pl.acao.tipo)) { this.ev('aviso', 'Termine o que está fazendo.'); return false; }
    if (!pe.m.length) { pe.sabe = 'vazio'; this.ev('aviso', 'O pente está vazio.'); this.ev('inv'); return false; }
    const t = 0.3 * this.saude.recarga(); pl.acao = { tipo: 'descarregar', pe, t, total: t }; this.ev('inv'); return true;
  }
  conferirPente(pe) {
    const pl = this.player; if (pl.dead) return false;
    if (pl.acao && !INV_ACAO.has(pl.acao.tipo)) { this.ev('aviso', 'Termine o que está fazendo.'); return false; }
    pl.acao = { tipo: 'conferirp', pe, t: 1.2, total: 1.2 }; this.ev('inv'); return true;
  }
  usar(id, parte) {
    const pl = this.player; if (pl.dead || pl.acao) return false;
    const m = ITENS[id] && ITENS[id].med, c = COMIDA[id]; if (!m && !c) return false;
    if (!this.loot.count(id)) { this.ev('aviso', 'Você não tem isso.'); return false; }
    if (m) { const nao = this.saude.podeUsar(id, parte); if (nao) { this.ev('aviso', nao); return false; } } else if (parte) { this.ev('aviso', 'Isso não é remédio.'); return false; }
    const t = (m || c).t; pl.acao = { tipo: 'usar', item: id, parte, t, total: t }; this.ev('usar', id); return true;
  }
  concluir(ac) {
    const pl = this.player, a = pl.slot && pl.armas[pl.slot];
    const L = this.loot, P = ac.pe && ITENS[ac.pe.k].pente;
    if (ac.tipo === 'recarga' && a) {
      const f = this.prontos(pl.slot).find(x => x.it === ac.novo); if (!f) { this.ev('aviso', 'O pente sumiu do colete.'); return; }
      gridRemove(f.g, f.it); const velho = a.pente; a.pente = f.it;
      if (velho) { if (ac.rapida || L.carryAdd(velho)) this.ev('larga', velho); }
      this.ev('pente', a.pente.sabe === '?' ? 'não conferido' : a.pente.sabe); this.ev('inv');
    }
    else if (ac.tipo === 'destravar' && a) { a.travada = false; this.ev('aviso', 'Arma destravada.'); }
    else if (ac.tipo === 'conferir' && a && a.pente) { a.pente.sabe = estimativa(a.pente.m.length, ITENS[a.pente.k].pente.cap); this.ev('pente', a.pente.sabe); }
    else if (ac.tipo === 'carregar') {
      const { pe, src, g } = ac; if (!g.items.some(e => e.it === src) || !src.n || pe.m.length >= P.cap) { this.ev('inv'); return; }
      pe.m.push(src.k); src.n--; if (!src.n) gridRemove(g, src);
      pe.sabe = estimativa(pe.m.length, P.cap);   // quem carrega sabe quanto pôs
      if (src.n && pe.m.length < P.cap) pl.acao = { ...ac, t: ac.total }; else this.ev('aviso', pe.m.length >= P.cap ? 'Pente cheio.' : 'Acabaram as balas.');
      this.ev('inv');
    }
    else if (ac.tipo === 'descarregar') {
      const pe = ac.pe, k = pe.m.pop(); if (!k) return;
      if (L.carryAdd(mkItem(k, 1))) { pe.m.push(k); this.ev('aviso', 'Sem espaço para as balas.'); this.ev('inv'); return; }
      pe.sabe = estimativa(pe.m.length, P.cap);
      if (pe.m.length) pl.acao = { ...ac, t: ac.total }; else this.ev('aviso', 'Pente descarregado.');
      this.ev('inv');
    }
    else if (ac.tipo === 'conferirp') { ac.pe.sabe = estimativa(ac.pe.m.length, P.cap); this.ev('aviso', `${ITENS[ac.pe.k].n}: ${ac.pe.sabe}.`); this.ev('inv'); }
    else if (ac.tipo === 'usar') {
      if (!this.loot.gastar(ac.item)) return;
      if (COMIDA[ac.item]) { pl.cura += COMIDA[ac.item].cura; this.ev('aviso', 'Você come depressa, de pé.'); }
      else { const r = this.saude.aplicar(ac.item, ac.parte); this.ev('aviso', r[0].toUpperCase() + r.slice(1) + '.'); }
      this.ev('inv');
    }
  }
  // dispersão: mira firme, parado e agachado ajudam; correr, o susto, braço ferido e tontura atrapalham
  disp(def) {
    const pl = this.player, mov = clamp(pl.speed / 2, 0, 1.6), firme = clamp(pl.mirando * this.saude.mira() / 0.6, 0, 1);
    return def.disp * (1 + mov * 1.4) * (pl.crouch ? 0.7 : 1) * lerp(2.2, 1, firme) * (1 + pl.recuo * 6) * (1 + pl.psi * 2) * this.saude.tremor();
  }
  // ---- tiro ----
  atirar(aim) {
    const pl = this.player, id = pl.slot, a = id && pl.armas[id]; if (!a || pl.dead || pl.acao || pl.empunhar > 0.05 || this.cd > 0) return false;
    const def = ARMAS[id]; this.cd = def.cad;
    if (a.travada) { this.ev('seco'); this.ev('aviso', 'Arma travada — [R] para destravar.'); this.cd = 0.35; return false; }
    const pe = a.pente;
    if (!pe || !pe.m.length) { this.ev('seco'); this.cd = 0.3; if (pe) pe.sabe = 'vazio'; return false; }
    const bala = BALA[pe.m.pop()];
    // falha: o cartucho não sai (desgaste da arma e pente velho)
    if (Math.random() < def.falha * (1 + a.desgaste * 3) * (1 + pe.gasto * 2)) { a.travada = true; this.ev('trava'); this.ev('aviso', 'Arma travou!'); return false; }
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
    this.tracer(m, new THREE.Vector3(hx, hy, hz), bala.tr);
    this.flash.position.copy(m); this.flash.intensity = 25; this.mflash = 0.06; this.muzzle.position.copy(m);
    if (alvo) {
      alvo.ferir(def.dano * bala.dano * lerp(1, 0.75, s / L), pl.pos, h.p);
      this.puff(hx, hy, hz, '#aab0a0', 0.5, 0.35); this.ev('acerto', { cab: h.p === 'cab', parte: h.p, morto: alvo.dead });
    } else if (s < L - 0.01) this.puff(hx, Math.max(hy, this.W.height(hx, hz) + 0.1), hz, '#b9b2a0', 0.7, 0.5);
    this.ev('tiro', { id, x: m.x, z: m.z, r: def.ruido });
    if (!pe.m.length) pe.sabe = 'vazio';
    return true;
  }
  update(dt, inp) {
    const pl = this.player;
    this.cd = Math.max(0, this.cd - dt);
    pl.recuo = Math.max(0, pl.recuo - dt * 1.6);
    pl.mirando = inp.mira && pl.slot && !pl.acao ? pl.mirando + dt : 0;
    if (inp.fogo && pl.acao && INV_ACAO.has(pl.acao.tipo)) this.interromper();
    if (inp.fogo && inp.aimPt) { const def = pl.slot && ARMAS[pl.slot]; if (def && (def.auto || !this._segura)) this.atirar(inp.aimPt); }
    this._segura = !!inp.fogo;
    if (pl.acao) { pl.acao.t -= dt; if (pl.acao.t <= 0) { const ac = pl.acao; pl.acao = null; this.concluir(ac); } }
    // efeitos
    this.mflash = Math.max(0, this.mflash - dt); this.flash.intensity = this.mflash > 0 ? 25 * this.mflash / 0.06 : 0;
    this.muzzle.material.opacity = this.mflash > 0 ? 0.9 : 0; this.muzzle.scale.setScalar(0.45 + Math.random() * 0.2);
    const C = this.trLines.geometry.attributes.color.array; let any = false;
    this.tr.forEach((t, i) => { const k = t.life > 0 ? t.life / t.max * t.b : 0; t.life = Math.max(0, t.life - dt); C.set([1 * k, 0.75 * k, 0.45 * k, 0.6 * k, 0.35 * k, 0.2 * k], i * 6); any = any || k > 0; });
    this.trLines.geometry.attributes.color.needsUpdate = true;
    for (const f of this.fx) { if (f.life <= 0) { f.s.material.opacity = 0; continue; } f.life -= dt; const k = 1 - f.life / f.max; f.s.material.opacity = 0.55 * (1 - k); f.s.scale.setScalar(f.size * (0.6 + k * 1.2)); f.s.position.y += f.vy * dt; }
  }
}
