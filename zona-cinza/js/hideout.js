'use strict';
// ============ ZONA CINZA — o abrigo (Posto 7): base andável, módulos, produção, comerciantes ============
const BW = 36, BH = 26;
const ST_AT = {
  beliche: [2 * T + 24, 2 * T + 30], medico: [6 * T + 8, 2 * T + 30], cozinha: [10 * T, 2 * T + 30], agua: [2 * T, 10 * T + 28],
  gerador: [3 * T + 16, 14 * T + 30], bancada: [8 * T + 16, 14 * T + 30], ventilacao: [2 * T, 20 * T + 28],
  estoque: [15 * T, 2 * T + 30], radio: [21 * T, 2 * T + 30], tiro: [29 * T + 16, 23 * T + 24],
};
const TR_AT = { volkov: [26 * T, 3 * T + 26], irina: [29 * T + 16, 3 * T + 26], tolik: [33 * T, 3 * T + 26] };
const EXIT_AT = [18 * T, 2 * T + 30], BSPAWN = [18 * T, 7 * T];
const RANGE = { x0: 24 * T, x1: 35 * T, y0: 13 * T, y1: 25 * T }, TARGETS = [[26 * T, 15 * T + 24], [29 * T + 16, 15 * T + 24], [33 * T, 15 * T + 24]];
const B_LAMPS = [[6 * T, 6 * T], [6 * T, 18 * T], [18 * T, 7 * T], [18 * T, 18 * T], [29 * T + 16, 6 * T], [29 * T + 16, 19 * T]];
const B_KER = [[6 * T + 16, 16 * T + 20], [18 * T, 11 * T + 20], [29 * T, 7 * T + 8], [5 * T, 6 * T], [29 * T, 22 * T], [18 * T, 21 * T]];

// ---------- sprites das estações ----------
function sprC(w, h, fn) {
  const { c, x } = mk(w + 2, h + 2), b = (col, a, bb, ww, hh) => { x.fillStyle = col; x.fillRect(a + 1, bb + 1, ww, hh); };
  fn(b, x); outline(c, '#0f100e'); return { c, ax: Math.round((w + 2) / 2), ay: h + 1, w, h };
}
function stSpr(id, lv) {
  const k = 'st' + id + lv; if (ART[k]) return ART[k];
  let s;
  switch (id) {
    case 'gerador': s = sprC(56, 36, b => {
      if (lv >= 2) { b('#6b2a22', 0, 8, 12, 26); b('#8a3a2c', 2, 8, 3, 26); b('#4a1c16', 0, 30, 12, 4); b('#2a2b2d', 4, 4, 4, 4); b('#5f676b', 12, 20, 6, 2); }
      b('#1d1e1c', 12, 32, 44, 4); b('#46553a', 14, 12, 38, 20); b('#56664a', 14, 12, 38, 3); b('#333f2b', 14, 28, 38, 4);
      for (let i = 0; i < 6; i++) b('#2f3a28', 28 + i * 4, 17, 2, 9);
      b('#2a2b2d', 16, 16, 9, 8); b('#5bd15b', 17, 17, 2, 2); b('#d1452b', 21, 17, 2, 2); b('#c9a34a', 17, 21, 7, 1);
      b('#3a3b38', 46, 0, 4, 13); b('#222', 46, 0, 4, 2);
      if (lv >= 3) { b('#b87333', 34, 3, 9, 9); b('#d08a4a', 35, 4, 7, 1); b('#d08a4a', 35, 7, 7, 1); b('#a987e0', 37, 0, 3, 3); }
    }); break;
    case 'bancada': s = sprC(64, 38, b => {
      if (lv >= 2) { b('#3e2f22', 4, 0, 40, 16); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) b('#2a2018', 7 + i * 5, 3 + j * 5, 1, 1); b('#8d969b', 8, 3, 2, 10); b('#8d969b', 6, 3, 6, 2); b('#6b4226', 16, 4, 2, 9); b('#4c5256', 14, 3, 6, 3); b('#9a2a22', 24, 5, 3, 8); b('#8d969b', 32, 3, 8, 2); b('#8d969b', 35, 3, 2, 9); }
      b('#6b4c33', 0, 18, 64, 5); b('#7d5a3d', 0, 18, 64, 2); b('#3a2a1e', 2, 23, 4, 15); b('#3a2a1e', 58, 23, 4, 15); b('#4e3725', 2, 32, 60, 3);
      b('#4c5256', 6, 12, 9, 6); b('#2a2b2d', 9, 10, 3, 2); b('#6c7377', 6, 12, 9, 1); b('#8d969b', 22, 15, 12, 3); b('#9a2a22', 38, 13, 11, 5); b('#c4372c', 38, 13, 11, 1);
      b('#3a3a3a', 10, 33, 8, 5); b('#5a4a33', 40, 33, 12, 5);
      if (lv >= 3) { b('#5a6a6a', 48, 4, 15, 14); b('#3a4444', 48, 16, 15, 2); b('#c9a34a', 52, 9, 7, 2); b('#2a2b2d', 50, 6, 3, 3); }
    }); break;
    case 'medico': s = sprC(60, 36, b => {
      b('#d4d1c6', 42, 0, 17, 36); b('#a9a69b', 42, 0, 1, 36); b('#a9a69b', 42, 18, 17, 1); b('#b3261e', 49, 5, 3, 9); b('#b3261e', 46, 8, 9, 3);
      b('#8a8f8f', 2, 22, 34, 2); b('#5f676b', 4, 24, 2, 12); b('#5f676b', 32, 24, 2, 12); b('#d9d6cc', 2, 16, 34, 6); b('#b9b6ac', 2, 20, 34, 2); b('#efece2', 3, 14, 9, 4);
      if (lv >= 2) { b('#8a8f8f', 38, 4, 1, 32); b('#8a8f8f', 36, 4, 5, 1); b('#c9e3ef', 36, 5, 4, 7); b('#e8f4f8', 37, 6, 2, 2); }
      if (lv >= 3) { b('#3a3f48', 44, 22, 12, 10); b('#a987e0', 47, 25, 6, 3); }
    }); break;
    case 'cozinha': s = sprC(58, 40, b => {
      b('#cfc9bb', 0, 10, 26, 30); b('#e3ddd0', 0, 10, 26, 2); b('#2a2b2d', 2, 13, 9, 2); b('#2a2b2d', 14, 13, 9, 2); b('#a9a397', 3, 19, 20, 16); b('#2a2b2d', 6, 22, 14, 8); b('#d6a54a', 8, 24, 10, 2);
      b('#5f676b', 3, 4, 10, 7); b('#8a8f8f', 3, 4, 10, 2); b('#2a2b2d', 15, 7, 8, 4);
      b('#6b4c33', 30, 22, 28, 4); b('#3a2a1e', 31, 26, 3, 14); b('#3a2a1e', 54, 26, 3, 14); b('#c9bf9a', 34, 17, 6, 5); b('#d6a54a', 43, 18, 5, 4); b('#8a3a2a', 50, 16, 4, 6);
      if (lv >= 2) { b('#b87333', 38, 2, 10, 13); b('#d08a4a', 39, 3, 3, 11); b('#8a5a2a', 48, 6, 8, 1); b('#8a5a2a', 55, 6, 1, 10); }
    }); break;
    case 'beliche': s = sprC(lv >= 2 ? 64 : 30, 44, b => {
      const one = o => { b('#4a4f45', o, 0, 2, 44); b('#4a4f45', o + 28, 0, 2, 44); b('#3a3f35', o, 18, 30, 2); b('#3a3f35', o, 38, 30, 2); b('#5a6650', o + 2, 10, 26, 8); b('#6b2a24', o + 10, 10, 18, 7); b('#efece2', o + 3, 10, 6, 4); b('#5a6650', o + 2, 30, 26, 8); b('#3d4a5b', o + 10, 30, 18, 7); b('#efece2', o + 3, 30, 6, 4); };
      one(0); if (lv >= 2) one(34);
    }); break;
    case 'radio': s = sprC(48, 40, b => {
      if (lv >= 2) { b('#c9bf9a', 2, 0, 26, 14); b('#a89c74', 14, 0, 1, 14); b('#b3261e', 8, 4, 2, 2); b('#b3261e', 20, 8, 2, 2); b('#3e5a3a', 4, 9, 6, 3); }
      b('#5b6355', 0, 24, 48, 5); b('#3e4538', 2, 29, 3, 11); b('#3e4538', 43, 29, 3, 11);
      b('#2f3436', 4, 10, 30, 15); b('#41484b', 4, 10, 30, 2); b('#c9a34a', 7, 16, 4, 4); b('#c9a34a', 13, 16, 4, 4); b('#1f3a22', 20, 13, 11, 7); b('#5bd15b', 22, 16, 7, 1);
      b('#2a2b2d', 36, 16, 8, 8); b('#5f676b', 37, 17, 6, 6); b('#888', 32, 0, 1, 10);
    }); break;
    case 'ventilacao': s = sprC(36, 44, b => { b('#5f676b', 2, 0, 32, 32); b('#727a7e', 2, 0, 32, 2); b('#3e4446', 2, 30, 32, 2); for (let i = 0; i < 6; i++) b('#3e4446', 6, 5 + i * 4, 24, 2); b('#2a2b2d', 12, 32, 12, 12); b('#5f676b', 14, 34, 8, 8); }); break;
    case 'agua': s = sprC(30, 44, b => { b('#5f676b', 13, 0, 4, 18); b('#727a7e', 13, 0, 1, 18); b('#2f4a63', 3, 16, 24, 28); b('#3f5f7a', 5, 16, 4, 28); b('#22374a', 3, 22, 24, 2); b('#22374a', 3, 36, 24, 2); b('#8a8f8f', 24, 38, 6, 2); }); break;
    case 'tiro': s = sprC(44, 24, b => { b('#6b4c33', 0, 8, 44, 4); b('#3a2a1e', 2, 12, 3, 12); b('#3a2a1e', 39, 12, 3, 12); b('#3f4a33', 4, 2, 12, 6); b('#c9a34a', 6, 3, 8, 1); b('#2a2b2d', 22, 4, 10, 4); b('#b3261e', 34, 3, 6, 5); }); break;
    case 'estoque': { const n = 2 + lv * 2, w = n * 15; s = sprC(w, 32, (b, x) => { for (let i = 0; i < n; i++) { const p = prop('locker', i % 4); x.drawImage(p.c, 1 + i * 15, 33 - p.c.height); } }); break; }
    case 'alvo': s = sprC(20, 40, b => { b('#4a3626', 9, 26, 2, 14); b('#c9bf9a', 2, 7, 16, 21); b('#c9bf9a', 6, 0, 8, 8); b('#2a2b2d', 5, 12, 10, 10); b('#c9bf9a', 7, 14, 6, 6); b('#b3261e', 9, 16, 2, 2); }); break;
    case 'escada': s = sprC(64, 58, b => {
      b('#25261f', 0, 0, 64, 58); b('#8fa0a8', 10, 0, 44, 6); b('#6f7c82', 10, 6, 44, 3);
      for (let i = 0; i < 8; i++) { const y = 10 + i * 6; b(shade('#5a5c55', -.4 + i * .05), 8, y, 48, 5); b(shade('#6a6c64', -.4 + i * .05), 8, y, 48, 1); }
      b('#6c7377', 4, 0, 3, 58); b('#6c7377', 57, 0, 3, 58); b('#2f7a3a', 24, 0, 16, 6); b('#bde39a', 26, 2, 12, 2);
    }); break;
  }
  return ART[k] = s;
}

// ---------- o abrigo ----------
const HO = {
  Wd: null, P: { x: 0, y: 0, aim: Math.PI / 2, moving: false, phase: 0, cd: 0, reload: 0, stepT: 0 }, cam: { x: 0, y: 0 }, near: null, fx: [], tw: [0, 0, 0], hudT: 0, chkT: 0,
  sel: { map: 'lesnoye', when: 'now' },
  build() {
    const Wd = new World(BW, BH, 404, { indoor: true });
    Wd.rect(0, 0, BW, BH, G.FCONC);
    Wd.building({ x: 0, y: 0, w: BW, h: BH, mat: WM.BUNK, floor: G.FCONC, doors: [], win: 0, noRoof: true, kind: 'bunker', walls: [
      [12, 1, 12, 5, -1, -1], [12, 8, 12, 12, -1, -1], [12, 13, 12, 17, -1, -1], [12, 20, 12, 24, -1, -1], [1, 12, 4, 12, -1, -1], [7, 12, 11, 12, -1, -1],
      [23, 1, 23, 5, -1, -1], [23, 8, 23, 12, -1, -1], [23, 13, 23, 17, -1, -1], [23, 20, 23, 24, -1, -1], [24, 12, 27, 12, -1, -1], [30, 12, 34, 12, -1, -1]] });
    // pisos dos cômodos
    for (let y = 1; y < 12; y++) for (let x = 1; x < 12; x++) Wd.g[Wd.idx(x, y)] = G.FWOOD;
    for (let y = 1; y < 12; y++) for (let x = 24; x < 35; x++) Wd.g[Wd.idx(x, y)] = G.FLINO;
    for (let y = 1; y < 25; y++) for (let x = 13; x < 23; x++) Wd.g[Wd.idx(x, y)] = G.FTILE;
    Wd.decals.push({ x: 6 * T, y: 7 * T, draw: (g, lx, ly) => { const p = prop('rug', 1); g.drawImage(p.c, lx - p.c.width / 2, ly - p.c.height / 2); } });
    Wd.decals.push({ x: 18 * T, y: 9 * T, draw: (g, lx, ly) => { g.fillStyle = 'rgba(200,170,60,.35)'; for (let i = -1; i <= 1; i += 2) g.fillRect(lx + i * 40 - 2, ly - 60, 4, 140); } });
    for (let i = 0; i < 22; i++) { const sx = (13 + (i * 7) % 10) * T + (i * 13) % 28, sy = (3 + (i * 11) % 21) * T; Wd.decals.push({ x: sx, y: sy, draw: (g, lx, ly) => { g.fillStyle = 'rgba(0,0,0,.14)'; g.beginPath(); g.ellipse(lx, ly, 9 + i % 7, 4 + i % 4, 0, 0, TAU); g.fill(); } }); }
    // mobília
    for (const [k, x, y] of [['table', 18 * T, 11 * T + 26], ['chair', 16 * T + 18, 11 * T + 22], ['chair', 19 * T + 14, 11 * T + 22], ['bench', 14 * T + 8, 17 * T + 28], ['bench', 22 * T, 17 * T + 28],
      ['crate', 22 * T, 23 * T + 26], ['crate', 21 * T, 24 * T + 20], ['barrel', 14 * T, 23 * T + 26], ['crate_mil', 18 * T, 24 * T + 20], ['barrel', 10 * T + 16, 23 * T + 26], ['barrel', 11 * T + 8, 22 * T + 26],
      ['crate', 2 * T + 8, 23 * T + 26], ['toolbox', 6 * T, 23 * T + 26], ['shelf', 10 * T, 19 * T + 26], ['shelf', 5 * T, 10 * T + 26], ['wardrobe', 11 * T, 7 * T + 26], ['table', 26 * T, 5 * T + 28], ['table', 29 * T + 16, 5 * T + 28], ['table', 33 * T, 5 * T + 28],
      ['crate', 25 * T, 10 * T + 26], ['crate_mil', 33 * T, 10 * T + 26], ['barrel', 34 * T, 8 * T + 26], ['crate_mil', 27 * T, 20 * T + 26], ['crate_mil', 32 * T, 20 * T + 26], ['logs', 2 * T + 16, 17 * T + 28]]) Wd.prop(x, y, k, { v: x % 4 });
    this.Wd = Wd;
    this.spots = [...Object.entries(ST_AT).map(([id, [x, y]]) => ({ k: 'st', id, x, y })), ...Object.entries(TR_AT).map(([id, [x, y]]) => ({ k: 'tr', id, x, y: y + 2 * T })), { k: 'exit', x: EXIT_AT[0], y: EXIT_AT[1] }];
    // colisores das estações (fixos)
    const CW = { beliche: 30, medico: 56, cozinha: 56, agua: 26, gerador: 50, bancada: 60, ventilacao: 34, estoque: 60, radio: 44, tiro: 40 };
    for (const [id, [x, y]] of Object.entries(ST_AT)) Wd.cols.push({ x: x - CW[id] / 2, y: y - 26, w: CW[id], h: 26, m: 1, b: 0 });
    Wd.cols.push({ x: EXIT_AT[0] - 32, y: EXIT_AT[1] - 58, w: 64, h: 56, m: 1, b: 1 });
    for (const [x, y] of Object.values(TR_AT)) Wd.cols.push({ x: x - 8, y: y - 8, w: 16, h: 8, m: 1, b: 0 });
    Wd.finalize();
  },
  enter(cont) {
    if (!this.Wd) this.build();
    GAME.mode = 'base'; GAME.paused = false; INV.hide(); closePanel(); setZoom(1.3);
    $('#hud').classList.add('hidden'); $('#bhud').classList.remove('hidden'); $('#mapov').classList.add('hidden');
    [this.P.x, this.P.y] = BSPAWN; this.P.aim = Math.PI / 2; this.cam.x = this.P.x - VW / 2; this.cam.y = this.P.y - VH / 2;
    S.pockets.w = hasPerk('bolsos') ? 5 : 4; S.stash.h = [30, 30, 44, 60][S.mods.estoque] || 30;
    AU.setAmb('base'); this.hud(); save();
  },
  hud() {
    if (GAME.mode !== 'base') return;
    $('#bh-lv').textContent = S.level; $('#bh-xp').style.width = (100 * S.xp / xpForLevel(S.level)).toFixed(1) + '%'; $('#bh-rub').textContent = fmt(money());
    $('#bh-vit').innerHTML = `<b>${SV.stamp()}</b> · Vida <b>${Math.round(S.hp)}/${maxHp()}</b>`;
    const ch = SV.chipsHTML(false); if (this.chipsH !== ch) { this.chipsH = ch; $('#bh-st').innerHTML = ch; }
    const p = perkPts(); $('#bh-pts').textContent = p > 0 ? `${p} ponto(s) de talento — tecla C` : '';
  },
  gun() { const it = S.eq.prim || S.eq.sec; return it && I[it.k].wp ? it : null; },
  update(dt) {
    const P = this.P, Wd = this.Wd, ui = uiOpen();
    if ((this.chkT -= dt) <= 0) { this.chkT = 2; for (const id in S.crafts) { const c = S.crafts[id]; if (c && !c.told && S.clock >= c.end) { c.told = 1; toast(`${MODS[id].n}: produção pronta.`, 'good'); AU.play('beep'); } } }
    let ax = 0, ay = 0;
    if (!ui) { ax = (kd('KeyD') || kd('ArrowRight') ? 1 : 0) - (kd('KeyA') || kd('ArrowLeft') ? 1 : 0); ay = (kd('KeyS') || kd('ArrowDown') ? 1 : 0) - (kd('KeyW') || kd('ArrowUp') ? 1 : 0); }
    const spd = kd('ShiftLeft') ? 150 : 100; P.moving = !!(ax || ay);
    if (P.moving) { const l = Math.hypot(ax, ay); Wd.move(P, ax / l * spd * dt, ay / l * spd * dt, 6); P.phase += dt * spd / 14; if ((P.stepT -= dt * spd / 100) <= 0) { P.stepT = .38; AU.play('stephard', .35); } }
    M.wx = this.cam.x + M.x / SC; M.wy = this.cam.y + M.y / SC;
    if (!ui) P.aim = Math.atan2(M.wy - (P.y - 11), M.wx - P.x);
    // ponto de interação mais próximo
    let best = null, bd = 52;
    for (const s of this.spots) { const d = dist(P.x, P.y, s.x, s.y + (s.k === 'st' ? 10 : 0)); if (d < bd) { bd = d; best = s; } }
    this.near = best;
    if (!ui && best) {
      const t = best.k === 'st' ? `<b>E</b> ${MODS[best.id].n}${S.mods[best.id] ? ' · nível ' + S.mods[best.id] : ' · construir'}` : best.k === 'tr' ? `<b>E</b> Falar com ${TRADERS[best.id].n}` : '<b>E</b> Sair para a zona';
      hint(t);
    } else hint(null);
    if (!ui && kp('KeyE') && best) this.interact(best);
    if (!ui && kp('KeyC')) this.charPanel();
    if (!ui && kp('KeyJ')) this.journal();
    // estande de tiro
    this.inRange = S.mods.tiro && P.x > RANGE.x0 && P.x < RANGE.x1 && P.y > RANGE.y0 && P.y < RANGE.y1;
    P.cd -= dt;
    if (P.reload > 0 && (P.reload -= dt) <= 0) { const it = this.gun(); if (it && GUN.holder(it)) { GUN.fill(it); AU.play('chamber'); gainSk('armas', 1); } }
    if (this.inRange && !ui) {
      const it = this.gun();
      if (it && kp('KeyR')) { const wp = I[it.k].wp; if (!GUN.holder(it)) toast('Sem pente na arma (inventário → Armeiro).'); else if (GUN.rounds(it) < GUN.cap(it) && haveCount(AMMO_FOR(wp.cal))) { P.reload = wp.reload * (1 - skl('armas') * .02) * (hasPerk('maos') ? .8 : 1); AU.play('reload'); } else toast('Sem munição para recarregar.'); }
      if (it && M.down && P.cd <= 0 && P.reload <= 0) {
        const wp = I[it.k].wp;
        if (wp.auto || M.click) {
          if (!GUN.pop(it)) { if (M.click) AU.play('click'); P.cd = .25; }
          else {
            P.cd = wp.rate; const [mx, my] = muzzlePos(P.x, P.y, P.aim, wp.cls, false), ws = GUN.stats(it);
            const a = P.aim + (Math.random() - .5) * ws.spread * (M.rdown ? ws.ads * 2 : ws.hip) * (1 - skl('mira') * .02) * Math.PI / 180, r = Wd.ray(mx, my, a, ws.range); let bestD = r.d, hit = -1;
            TARGETS.forEach(([tx, ty], i) => { const t = rayRect(mx, my, Math.cos(a), Math.sin(a), tx - 8, ty - 36, 16, 26); if (t !== null && t < bestD) { bestD = t; hit = i; } });
            this.fx.push({ x0: mx, y0: my, x1: mx + Math.cos(a) * bestD, y1: my + Math.sin(a) * bestD, t: .07 });
            AU.play(wp.cls === 'pistol' ? 'pistol' : wp.cls, ws.noise < 400 ? .25 : .7);
            if (hit >= 0) { this.tw[hit] = .4; AU.play('hit', .5); gainSk('mira', .6); }
          }
        }
      }
    }
    for (let i = 0; i < 3; i++) this.tw[i] = Math.max(0, this.tw[i] - dt);
    this.fx = this.fx.filter(f => (f.t -= dt) > 0);
    if ((this.hudT -= dt) <= 0) { this.hudT = .5; this.hud(); }
  },
  draw() {
    const Wd = this.Wd, P = this.P, cam = this.cam, ww = Wd.W * T, wh = Wd.H * T;
    const tx = ww < VW ? (ww - VW) / 2 : clamp(P.x - VW / 2, 0, ww - VW), ty = wh < VH ? (wh - VH) / 2 : clamp(P.y - VH / 2, -20, wh - VH);
    cam.x += (tx - cam.x) * .15; cam.y += (ty - cam.y) * .15;
    const ents = [], t = GAME.t;
    for (const [id, [x, y]] of Object.entries(ST_AT)) {
      const lv = S.mods[id] || 0;
      if (lv) { const sp = stSpr(id, lv); ents.push({ y, draw: g => g.drawImage(sp.c, Math.round(x - sp.ax), Math.round(y - sp.ay)) }); }
      else ents.push({ y: y - 40, draw: g => { g.strokeStyle = 'rgba(214,204,170,.4)'; g.setLineDash([3, 3]); g.strokeRect(x - 20.5, y - 22.5, 41, 22); g.setLineDash([]); g.fillStyle = 'rgba(214,204,170,.4)'; g.fillRect(x - 1, y - 16, 2, 10); g.fillRect(x - 5, y - 12, 10, 2); } });
    }
    if (S.mods.tiro) TARGETS.forEach(([x, y], i) => { const sp = stSpr('alvo', 1), w = Math.sin(this.tw[i] * 40) * this.tw[i] * 4; ents.push({ y, draw: g => g.drawImage(sp.c, Math.round(x - sp.ax + w), Math.round(y - sp.ay)) }); });
    const es = stSpr('escada', 1); ents.push({ y: EXIT_AT[1], draw: g => g.drawImage(es.c, EXIT_AT[0] - es.ax, EXIT_AT[1] - es.ay) });
    for (const [id, [x, y]] of Object.entries(TR_AT)) { const L = TRADERS[id].look, d = dist(x, y, P.x, P.y); ents.push({ y, draw: g => drawHuman(g, x, y, { ...L, aim: d < 260 ? Math.atan2(P.y - y, P.x - x) : Math.PI / 2, moving: false, phase: 0 }) }); }
    ents.push({ y: P.y, draw: g => drawHuman(g, P.x, P.y, { ...playerLook(), aim: P.aim, moving: P.moving, phase: P.phase, gun: this.inRange ? gunKind(this.gun()) : null }) });
    drawWorld(Wd, cam, ents, { player: P });
    // tiros
    bx.setTransform(1, 0, 0, 1, -Math.floor(cam.x), -Math.floor(cam.y)); bx.globalCompositeOperation = 'lighter';
    for (const f of this.fx) { bx.strokeStyle = `rgba(255,220,150,${f.t * 8})`; bx.lineWidth = 1; bx.beginPath(); bx.moveTo(f.x0, f.y0); bx.lineTo(f.x1, f.y1); bx.stroke(); }
    bx.globalCompositeOperation = 'source-over'; bx.setTransform(1, 0, 0, 1, 0, 0);
    // luz: lampiões sem gerador, lâmpadas com gerador
    const gen = S.mods.gerador || 0, ox = -Math.floor(cam.x), oy = -Math.floor(cam.y);
    lightReset(['rgba(6,6,5,.74)', 'rgba(6,7,6,.5)', 'rgba(6,7,6,.4)', 'rgba(6,7,6,.32)'][gen]);
    const fl = .92 + Math.sin(t * 9) * .03 + Math.sin(t * 23) * .02;
    for (const [x, y] of B_KER) lightHole(x + ox, y + oy, 175 * fl, .95);
    if (gen) for (const [x, y] of B_LAMPS) lightHole(x + ox, y + oy, 300, .9);
    lightHole(P.x + ox, P.y - 10 + oy, 80, .4);
    bx.drawImage(lightC, 0, 0);
    bx.globalCompositeOperation = 'lighter';
    for (const [x, y] of B_KER) { glow(x + ox, y + oy, 100 * fl, 'rgba(255,150,60,A)', gen ? .05 : .1); bx.fillStyle = 'rgba(255,200,120,.9)'; bx.fillRect(x + ox - 1, y + oy - 3, 2, 3); }
    if (gen) for (const [x, y] of B_LAMPS) { glow(x + ox, y + oy, 40, 'rgba(255,240,200,A)', .12); bx.fillStyle = 'rgba(255,245,215,.9)'; bx.fillRect(x + ox - 2, y + oy - 1, 4, 2); }
    if (S.mods.radio) glow(ST_AT.radio[0] + ox, ST_AT.radio[1] - 20 + oy, 20, 'rgba(90,220,90,A)', .25 + Math.sin(t * 3) * .08);
    bx.globalCompositeOperation = 'source-over';
    if (SV.fade > 0) { bx.setTransform(1, 0, 0, 1, 0, 0); bx.fillStyle = `rgba(0,0,0,${Math.min(1, SV.fade)})`; bx.fillRect(0, 0, VW, VH); SV.fade -= .012; }
    blit();
    // nomes
    if (!uiOpen()) {
      for (const s of this.spots) {
        const d = dist(P.x, P.y, s.x, s.y); if (d > 170) continue;
        const sx = (s.x - cam.x) * SC, sy = (s.y - cam.y - (s.k === 'tr' ? 2 * T + 34 : s.k === 'exit' ? 62 : 48)) * SC;
        const name = s.k === 'st' ? MODS[s.id].n + (S.mods[s.id] ? ' ' + S.mods[s.id] : '') : s.k === 'tr' ? TRADERS[s.id].n : 'Saída para a zona';
        let col = s === this.near ? '#f3dca0' : '#bdb9a8'; if (s.k === 'st' && S.crafts[s.id] && S.clock >= S.crafts[s.id].end) col = '#bde39a';
        ctx.globalAlpha = clamp(1.6 - d / 110, .25, 1); label(name, sx, sy, col, 12); ctx.globalAlpha = 1;
      }
      if (this.inRange) { const it = this.gun(); label(it ? `${I[it.k].n} ${GUN.holder(it) ? GUN.rounds(it) + '/' + GUN.cap(it) : 'sem pente'} · clique atira · R recarrega o pente` : 'Equipe uma arma de fogo para treinar', cvs.width / 2, cvs.height - 50 * DPR, '#f3dca0', 13); }
    }
  },
  interact(s) {
    AU.play('ui');
    if (s.k === 'st') this.openStation(s.id);
    else if (s.k === 'tr') this.openTrader(s.id);
    else this.raidSelect();
  },
  // ---------- módulos ----------
  reqOK(L) {
    if (!L) return false;
    if ((L.req || []).some(([k, n]) => haveCount(k) < n)) return false;
    if (L.rub && money() < L.rub) return false;
    if (L.gen && (S.mods.gerador || 0) < L.gen) return false;
    for (const k in L.mods || {}) if ((S.mods[k] || 0) < L.mods[k]) return false;
    return true;
  },
  openStation(id) {
    const M0 = MODS[id], lv = S.mods[id] || 0, nx = M0.lv[lv];
    let h = `<p class="mut">${M0.d}</p>`;
    if (lv) h += `<h3>Efeitos atuais</h3><ul>${M0.lv.slice(0, lv).map(l => `<li>${l.fx}</li>`).join('')}</ul>`;
    if (nx) {
      h += `<h3>${lv ? 'Melhorar para o nível ' + (lv + 1) : 'Construir'}</h3><p>${nx.fx}</p>` + reqChips(nx.req || []);
      const ex = [];
      if (nx.rub) ex.push(`<span class="${money() >= nx.rub ? 'ok' : 'no'}">${icon('rub')}${fmt(nx.rub)} ₽</span>`);
      if (nx.gen) ex.push(`<span class="${(S.mods.gerador || 0) >= nx.gen ? 'ok' : 'no'}">Gerador nível ${nx.gen}</span>`);
      for (const k in nx.mods || {}) ex.push(`<span class="${(S.mods[k] || 0) >= nx.mods[k] ? 'ok' : 'no'}">${MODS[k].n} nível ${nx.mods[k]}</span>`);
      if (ex.length) h += `<div class="req">${ex.join('')}</div>`;
      h += `<div class="row"><button class="pri" data-act="build:${id}" ${this.reqOK(nx) ? '' : 'disabled'}>${lv ? 'Melhorar' : 'Construir'}</button></div>`;
    } else h += '<p class="good">Nível máximo.</p>';
    if (lv && ['bancada', 'medico', 'cozinha'].includes(id)) h += this.craftHTML(id, lv);
    if (id === 'agua' && lv) h += `<h3>Coletor</h3><p>${S.water.n} garrafa(s) prontas (máx. 3).</p><button data-act="water" ${S.water.n ? '' : 'disabled'}>Coletar</button>`;
    if (id === 'estoque') h += '<div class="row"><button data-act="stash">Abrir o depósito</button></div>';
    if (id === 'bancada') h += `<h3>Armeiro</h3><p class="mut">Monte miras, silenciadores, coronhas, acessórios táticos e pentes; veja os números da arma e conserte${lv ? ' sem perder estado máximo' : ' (construa a bancada para consertar sem perda)'}.</p><div class="row"><button class="pri" data-act="gsopen">Abrir o armeiro</button></div>`;
    if (id === 'tiro' && lv) h += '<p>Entre no estande, equipe uma arma e atire nos alvos. Cada acerto treina Pontaria. A munição gasta é real.</p>';
    if (id === 'beliche') h += (lv ? `<p>Vida se recupera ${1 + lv}x mais rápido no abrigo.</p>` : '') + SV.sleepHTML();
    panel(`${M0.n}${lv ? ' · nível ' + lv : ' · não construído'}`, h, () => this.openStation(id), 'st:' + id);
  },
  craftTime(r) { return r.t * (1 - skl('artes') * .02) * (hasPerk('engenho') ? .75 : 1) * ((S.mods.gerador || 0) >= 3 ? .8 : 1); },
  craftHTML(id, lv) {
    const cr = S.crafts[id]; let h = '<h3>Produção</h3>';
    if (cr) {
      const R0 = RECIPES[cr.r], left = cr.end - S.clock, tot = this.craftTime(R0);
      h += `<div class="card" style="margin-bottom:10px"><h4>${icon(R0.out[0])} ${I[R0.out[0]].n} x${R0.out[1]}</h4>` + (left > 0 ? `<div class="mut">Pronto em ${SV.dur(left)} (às ${SV.hhmm(cr.end)})</div><div class="prog"><i style="width:${100 * (1 - left / tot)}%"></i></div>` : `<div class="row"><button class="pri" data-act="collect:${id}">Coletar</button></div>`) + '</div>';
    }
    h += '<div class="cards">' + RECIPES.map((r, i) => [r, i]).filter(([r]) => r.st === id).map(([r, i]) => {
      const locked = r.lv > lv, ok = !locked && !cr && r.in.every(([k, n]) => haveCount(k) >= n);
      return `<div class="card ${locked ? 'lock' : ''}"><h4>${icon(r.out[0])} ${I[r.out[0]].n} x${r.out[1]}</h4>${reqChips(r.in)}<div class="mut">${SV.dur(this.craftTime(r))}${locked ? ` · requer nível ${r.lv}` : ''}</div><div class="row"><button ${ok ? '' : 'disabled'} data-act="craft:${i}">Produzir</button></div></div>`;
    }).join('') + '</div>';
    return h;
  },
  // ---------- comerciantes ----------
  openTrader(tr) {
    const T0 = TRADERS[tr], ll = traderLL(tr), nx = LL_REQ[ll + 1];
    const h = `<div class="two"><div><p class="lore">"${T0.intro}"</p><div class="stat"><span>Nível de lealdade</span><b>${ll}</b></div><div class="stat"><span>Reputação</span><b>${(S.rep[tr] * 100).toFixed(0)}</b></div>
      ${nx ? `<p class="mut">Próximo nível de lealdade: personagem nível ${nx.lvl} e reputação ${nx.rep * 100}.</p>` : '<p class="good">Lealdade máxima.</p>'}
      <p class="mut">${T0.buys ? 'Compra: ' + T0.buys.join(', ') + '.' : 'Compra de tudo. Paga mais por material alienígena.'}</p>
      <div class="row"><button class="pri" data-act="trade:${tr}">Comerciar</button></div></div><div><h3>Missões</h3>${this.questsHTML(tr)}</div></div>`;
    panel(`${T0.n} — ${T0.t}`, h, null, 'tr:' + tr);
  },
  questsHTML(tr, onlyActive) {
    const L = [];
    for (const q of QUESTS) {
      if (tr && q.tr !== tr) continue; if (!questVisible(q)) continue; const st = S.quests[q.id];
      if (onlyActive && (!st || st.st !== 'active')) continue;
      if (st && st.st === 'done') { L.push(`<div class="q done"><h4>✓ ${q.n}</h4></div>`); continue; }
      const head = `<h4>${q.n}${onlyActive ? ` <span class="mut">· ${TRADERS[q.tr].n}</span>` : ''}</h4><p>${q.d}</p>`, rw = `<div class="rw">Recompensa: ${rewardText(q.rw)}</div>`;
      if (st) {
        const ready = questReady(q);
        L.push(`<div class="q ${ready ? 'ready' : 'active'}">${head}<div class="obj">${q.obj.map((o, i) => `<div>${st.p[i] >= (o.n || 1) ? '✓' : '•'} ${objText(q, i)}${!onlyActive && o.t === 'hand' && st.p[i] < (o.n || 1) ? ` <button class="mini" data-act="qhand:${q.id}:${i}">Entregar</button>` : ''}</div>`).join('')}</div>${rw}${ready && !onlyActive ? `<div class="row"><button class="pri" data-act="qclaim:${q.id}">Concluir missão</button></div>` : ''}</div>`);
      } else if (q.lvl && S.level < q.lvl) L.push(`<div class="q locked">${head}<div class="mut">Requer nível ${q.lvl}.</div></div>`);
      else if (!onlyActive) L.push(`<div class="q">${head}${rw}<div class="row"><button data-act="qaccept:${q.id}">Aceitar</button></div></div>`);
    }
    return L.join('') || '<p class="mut">Nada por enquanto.</p>';
  },
  sellPrice(tr, it) {
    const T0 = TRADERS[tr], d = I[it.k];
    if (it.k === 'usd') return Math.round(it.n * d.p * .95);
    const v = itemValue(it);
    const mul = d.cat === 'alienígena' && T0.buyAlien ? T0.buyAlien : T0.buyMul;
    return Math.max(1, Math.round(v * mul * (hasPerk('negociante') ? 1.08 : 1) * (1 + S.rep[tr] * .1)));
  },
  tradeOther(tr) {
    const T0 = TRADERS[tr], ll = traderLL(tr), g = newGrid(8, 60), pm = (hasPerk('negociante') ? .92 : 1) * (1 - S.rep[tr] * .05);
    for (const [l, k, mul] of T0.stock) {
      if (l > ll) continue; const d = I[k], n = d.am ? Math.min(d.st, d.am === '12ga' ? 20 : 30) : 1, it = mkItem(k, n);
      it.price = Math.round(d.p * n * mul * pm); const s = findSpot(g, it); if (!s) continue; it.r = s.r; g.items.push({ it, x: s.x, y: s.y });
    }
    g.h = Math.max(6, ...g.items.map(e => e.y + dims(e.it)[1])) + 1;
    return { title: `${T0.n} · lealdade ${ll}`, sub: 'arraste para comprar · solte seus itens aqui para vender', grid: g, price: it => this.sellPrice(tr, it),
      onBuy: (f, t) => this.buy(tr, f, t), onSell: f => this.sell(tr, f), actions: `<button data-act="trader:${tr}">Missões e conversa</button>` };
  },
  buy(tr, f, t) {
    const it = f.it, price = it.price;
    if (money() < price) { toast('Rublos insuficientes.', 'bad'); return false; }
    const nw = JSON.parse(JSON.stringify(it)); reUid(nw); delete nw.price; nw.fir = false; nw.r = 0; if (nw.g) nw.g = newGrid(nw.g.w, nw.g.h);
    let ok = false; const d = I[nw.k];
    if (t && t.slot) { if (INV.slotAccepts(t.slot, nw) && !S.eq[t.slot]) { S.eq[t.slot] = nw; ok = true; } }
    else if (t && t.gid && t.gid !== 'other') { const g = INV.grids[t.gid]; if (g && INV.canHold(t.gid, nw)) { if (fits(g, t.x, t.y, d.w, d.h)) { g.items.push({ it: nw, x: t.x, y: t.y }); ok = true; } else ok = gridAdd(g, nw) === 0; } }
    if (!ok) ok = gridAdd(S.stash, nw) === 0;
    if (!ok) { toast('Sem espaço no depósito.', 'bad'); return false; }
    pay(price); AU.play('coins'); toast(`Comprado: ${d.n} (${fmt(price)} ₽)`); saveTimer = 1; return true;
  },
  sell(tr, f) {
    const it = f.it, d = I[it.k], T0 = TRADERS[tr];
    if (it.k === 'rub' || d.nosell) { toast('Isso não se vende.', 'bad'); return false; }
    if (it.k === 'usd' && T0.buys) { toast(`${T0.n} não troca dólares. Fale com o Tolik.`, 'bad'); return false; }
    if (T0.buys && !T0.buys.includes(d.cat)) { toast(`${T0.n} não compra ${d.cat}.`, 'bad'); return false; }
    if (it.g && !isEmptyItem(it)) { toast('Esvazie o contêiner antes de vender.', 'bad'); return false; }
    const p = this.sellPrice(tr, it); INV.detach(f); earn(p); S.stats.earned += p; S.rep[tr] = Math.min(1, S.rep[tr] + p / 4e6);
    AU.play('coins'); toast(`Vendido: ${d.n} por ${fmt(p)} ₽`); saveTimer = 1; return true;
  },
  // ---------- personagem ----------
  charPanel() {
    const need = xpForLevel(S.level), pts = perkPts(), st = S.stats;
    let h = `<div class="two"><div><h3>Batedor do Posto 7</h3>
      <div class="stat"><span>Nível</span><b>${S.level}</b></div><div class="prog"><i style="width:${100 * S.xp / need}%"></i></div><div class="mut" style="font-size:12px">${fmt(S.xp)} / ${fmt(need)} XP</div>
      <div class="stat"><span>Vida máxima</span><b>${maxHp()}</b></div><div class="stat"><span>Carga confortável</span><b>${carryCap()} kg</b></div><div class="stat"><span>Fôlego</span><b>${Math.round(maxStam())}</b></div>
      <div class="stat"><span>Dificuldade</span><b style="font-size:12px">${SV.diffText()}</b></div>
      <h3>Condição</h3>${SV.condHTML()}
      <div class="stat"><span>Incursões</span><b>${st.raids}</b></div><div class="stat"><span>Sobreviveu</span><b>${st.surv}</b></div><div class="stat"><span>Morreu / desaparecido</span><b>${st.deaths} / ${st.mia}</b></div>
      <div class="stat"><span>Cinzentos abatidos</span><b>${st.kills}</b></div><div class="stat"><span>Rublos em vendas</span><b>${fmt(st.earned)}</b></div>
      <h3>Habilidades (sobem com o uso)</h3>${Object.entries(SKILLS).map(([k, d]) => `<div class="sk" title="${esc(d.d)}"><span>${d.n}</span><b>${S.sk[k].lv}</b><div class="prog"><i style="width:${100 * S.sk[k].xp / skNeed(S.sk[k].lv)}%"></i></div></div>`).join('')}
      <p class="mut" style="font-size:12px">Passe o mouse sobre a habilidade para ver o efeito.</p></div>
      <div><h3>Talentos · ${pts} ponto(s) disponível(is)</h3><p class="mut" style="font-size:12px">1 ponto por nível. Cada talento exige o anterior da linha.</p>`;
    for (let tier = 1; tier <= 4; tier++) {
      h += `<h3>Fileira ${tier}</h3><div class="perks">` + Object.entries(PERKS).filter(([, p]) => p.tier === tier).map(([k, p]) => {
        const on = S.perks[k], can = !on && pts > 0 && (!p.req || S.perks[p.req]);
        return `<div class="perk ${on ? 'on' : ''}"><b>${p.n}</b>${p.d}${p.req ? `<div class="mut">requer ${PERKS[p.req].n}</div>` : ''}${can ? `<div class="row"><button class="mini" data-act="perk:${k}">Aprender</button></div>` : ''}</div>`;
      }).join('') + '</div>';
    }
    panel('Personagem', h + '</div></div>', null, 'char');
  },
  journal() { panel('Missões ativas', this.questsHTML(null, true) + '<p class="mut">Entregue itens e conclua missões falando com o comerciante.</p>', null, 'jour'); },
  // ---------- saída para a zona ----------
  raidSelect() {
    const sel = this.sel, P = S.eq, w = P.prim || P.sec, warn = [];
    if (!w) warn.push('Sem arma de fogo equipada.');
    else {
      const wp = I[w.k].wp, n = GUN.avail(carryGrids(), wp.cal), inW = GUN.rounds(w);
      if (!wp.internal) {
        const mags = [S.pockets, S.eq.rig && S.eq.rig.g].filter(Boolean).reduce((a, g) => a + g.items.filter(e => I[e.it.k].mg && GUN.magFits(w, e.it) && e.it.rd).length, 0);
        if (!w.mag) warn.push(`${I[w.k].n} está sem pente.`);
        if (!mags) warn.push(`Nenhum pente extra carregado no colete ou nos bolsos para ${I[w.k].n}: R não terá o que trocar.`);
        if (inW + n + mags * 5 < wp.mag) warn.push(`Pouca munição ${CAL[wp.cal].n}.`);
      } else if (inW + n < wp.mag) warn.push(`Pouca munição ${CAL[wp.cal].n} (${inW} na arma, ${n} na bagagem).`);
      if ((w.dur ?? 100) < 60) warn.push(`${I[w.k].n} está gasta (${Math.round(w.dur)}/100): vai travar mais. Conserte no armeiro.`);
    }
    if (!findCarry(it => I[it.k].med)) warn.push('Nenhum remédio na bagagem.');
    if (S.hp < maxHp() * .6) warn.push('Você está ferido.'); if (S.en < 50 || S.hy < 50) warn.push('Você está com fome ou sede: coma e beba antes (dá +4 kg de carga acima de 70).');
    const wd = S.w; if (wd.fa || wd.fl) warn.push('Você tem uma fratura sem tratar.'); if (wd.inf >= 10) warn.push('Você está com infecção.'); if (wd.sprain) warn.push('Tornozelo torcido.');
    const noCl = CLOTH_SLOTS.filter(k => !S.eq[k]).map(k => ({ hat: 'gorro', coat: 'casaco', gloves: 'luvas', boots: 'botas' })[k]); if (noCl.length) warn.push(`Sem ${noCl.join(', ')}: vai passar frio.`);
    if (!findCarry(it => it.k === 'matches') && findCarry(it => I[it.k].fire)) warn.push('Leva fogareiro ou lenha, mas não leva fósforos.');
    if (!P.pouch) warn.push('Sem bolso seguro.');
    let h = '<div class="cards">' + Object.entries(MAPS).map(([id, m]) => {
      const lock = S.level < m.lvl;
      return `<div class="card ${sel.map === id ? 'sel' : ''} ${lock ? 'lock' : ''}"><h4>${m.n} <span class="mut">· ${m.s}</span></h4><p style="font-size:13px">${m.d}</p><div class="mut" style="font-size:12px">Duração ${m.time / 60} min · risco ${'●'.repeat(m.risk)}${'○'.repeat(3 - m.risk)}${lock ? ` · requer nível ${m.lvl}` : ''}</div><div class="row"><button ${lock ? 'disabled' : ''} data-act="rsel:${id}">${sel.map === id ? 'Selecionado' : 'Selecionar'}</button></div></div>`;
    }).join('') + '</div>';
    const when = sel.when || 'now', wait = SV.waitFor(when), arr = S.clock + wait + TRAVEL_MIN, night = SV.isNight(arr), fatA = Math.min(100, S.fat + (wait + TRAVEL_MIN) * .07 * SV.dv('fat'));
    const opt = (k, t) => { const wa = SV.waitFor(k), a = S.clock + wa + TRAVEL_MIN; return `<button class="${when === k ? 'on' : ''}" data-act="rwhen:${k}">${t}<br><small>chega ${SV.hhmm(a)} · ${SV.isNight(a) ? 'noite' : 'dia'}${wa ? ' · espera ' + SV.dur(wa) : ''}</small></button>`; };
    h += `<h3>Hora · agora ${SV.stamp()}</h3><div class="tabs">${opt('now', 'Partir agora')}${opt('day', 'Chegar de dia')}${opt('night', 'Chegar à noite')}</div>
      <p class="mut" style="font-size:12px">A viagem leva 1 h. Chegada: <b>${SV.stamp(arr)}</b>, ${Math.round(SV.air(arr))} °C${night ? ' · noite: mais cinzentos, mais saque, +25% XP' : ''}. Cansaço ao chegar: ${Math.round(fatA)}%${wait > 180 ? '. Esperar acordado cansa; dormir nos beliches passa a noite descansando' : ''}.</p>`;
    if (fatA > 60) warn.push(`Você vai chegar ${fatA > 85 ? 'exausto' : 'cansado'}: o fôlego volta mais devagar.`);
    h += `<h3>Checagem</h3>${warn.length ? `<ul class="bad">${warn.map(x => `<li>${x}</li>`).join('')}</ul>` : '<p class="good">Equipamento em ordem.</p>'}<p class="mut">Se morrer: ${(DEATH_OPTS[S.diff.death] || DEATH_OPTS.pouch).toLowerCase()}.</p>`;
    h += '<div class="row"><button class="pri" data-act="rgo">Entrar na zona</button></div>';
    panel('Sair para a zona', h, null, 'raid');
  },
};
const fmtTime = s => { s = Math.max(0, Math.ceil(s)); const m = Math.floor(s / 60); return m ? `${m} min ${String(s % 60).padStart(2, '0')} s` : `${s} s`; };

Object.assign(ACT, {
  build(id) {
    const lv = S.mods[id] || 0, nx = MODS[id].lv[lv]; if (!HO.reqOK(nx)) return;
    for (const [k, n] of nx.req || []) takeItems(k, n); if (nx.rub) pay(nx.rub);
    S.mods[id] = lv + 1; if (id === 'estoque') S.stash.h = [30, 30, 44, 60][S.mods.estoque];
    AU.play('craft'); toast(`${MODS[id].n}: nível ${lv + 1} pronto.`, 'good'); gainXP(60 * (lv + 1), 'abrigo'); save(); HO.openStation(id); HO.hud();
  },
  craft(i) {
    const r = RECIPES[i]; if (S.crafts[r.st] || r.lv > (S.mods[r.st] || 0) || !r.in.every(([k, n]) => haveCount(k) >= n)) return;
    for (const [k, n] of r.in) takeItems(k, n);
    S.crafts[r.st] = { r: i, end: S.clock + HO.craftTime(r) }; AU.play('craft'); save(); HO.openStation(r.st);
  },
  collect(id) {
    const c = S.crafts[id]; if (!c || S.clock < c.end) return; const r = RECIPES[c.r];
    const test = JSON.parse(JSON.stringify(S.stash)); if (addMany(test, r.out[0], r.out[1])) { toast('Depósito cheio.', 'bad'); return; }
    if (I[r.out[0]].am) GUN.addAmmo(S.stash, r.out[0], r.out[1], 'A'); else addMany(S.stash, r.out[0], r.out[1]); delete S.crafts[id]; gainSk('artes', 6 + r.t / 60); gainXP(r.t / 6, 'abrigo');
    AU.play('pickup'); toast(`Produzido: ${I[r.out[0]].n} x${r.out[1]} (no depósito)`, 'good'); save(); HO.openStation(id);
  },
  water() { if (!S.water.n) return; const n = S.water.n; if (addMany(S.stash, 'water', n)) toast('Depósito cheio.', 'bad'); else { S.water.n = 0; toast(`+${n} garrafa(s) de água no depósito.`, 'good'); } save(); HO.openStation('agua'); },
  stash() { closePanel(); INV.show(null); },
  trade(tr) { closePanel(); INV.show(HO.tradeOther(tr)); },
  trader(tr) { INV.hide(); HO.openTrader(tr); },
  qaccept(id) { questAccept(id); HO.reopen(); },
  qhand(id, i) { questHand(id, +i); HO.reopen(); },
  qclaim(id) { questClaim(id); HO.reopen(); HO.hud(); },
  perk(k) { const p = PERKS[k]; if (S.perks[k] || perkPts() <= 0 || (p.req && !S.perks[p.req])) return; S.perks[k] = 1; if (k === 'bolsos') S.pockets.w = 5; AU.play('level'); toast(`Talento aprendido: ${p.n}`, 'xp'); save(); HO.charPanel(); HO.hud(); },
  rsel(m) { HO.sel.map = m; HO.raidSelect(); },
  rwhen(k) { HO.sel.when = k; HO.raidSelect(); },
  rgo() { const wait = SV.waitFor(HO.sel.when || 'now'); closePanel(); SV.advance(wait, { base: true }); SV.advance(TRAVEL_MIN, { travel: true }); HO.sel.when = 'now'; RAID.start(HO.sel.map, SV.isNight()); },
});
HO.reopen = function () { const id = PANEL.id || ''; if (id.startsWith('tr:')) this.openTrader(id.slice(3)); else if (id === 'jour') this.journal(); };
