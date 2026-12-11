'use strict';
// ============ ZONA CINZA — incursão: saque, Grays, combate, visão, extração ============
const FOE_MIX = { lesnoye: [['gray', .74], ['psi', .23], ['elder', .03]], vostok: [['gray', .55], ['psi', .33], ['elder', .12]] };
const LOOSE = ['armario', 'caixa', 'mesa', 'medico', 'geladeira', 'eletronica', 'bolsa', 'ferramentas'];
const GRAY_BLOOD = ['#26343b', '#334650', '#1d282d'];
function wpick(list) { let t = 0; for (const [, w] of list) t += w; let r = Math.random() * t; for (const [k, w] of list) if ((r -= w) <= 0) return k; return list[list.length - 1][0]; }
function lootQty(k) {
  const d = I[k]; if (k === 'rub') return Math.round(rint(300, 4500) / 50) * 50; if (k === 'usd') return rint(5, 80);
  if (d.am) return Math.min(d.st, d.am === '12ga' ? rint(4, 12) : rint(10, 35)); if (d.st > 1) return rint(1, Math.min(3, d.st)); return 1;
}
function rollItem(k) {
  const d = I[k], it = mkItem(k, lootQty(k), true);
  if (d.wp) { it.dmax = rint(70, 100); it.dur = Math.round(rnd(35, it.dmax)); const h = GUN.holder(it); if (h && chance(.35)) h.o.rd = GUN.lootQ().repeat(rint(1, h.cap)); }
  if (d.mg && chance(.4)) it.rd = GUN.lootQ().repeat(rint(1, d.mg.cap));
  if (d.am) { it.q = GUN.lootQ(); it.qk = false; }
  if (d.ar) it.dur = Math.round(d.ar.dur * rnd(.35, 1)); if (d.med && d.med.res) it.res = Math.round(d.med.hp * rnd(.4, 1)); if (k === 'bilhete') ZN.note(it); return it;
}
function groundIcon(it) {
  const d = I[it.k], key = 'gi' + d.ic + (d.tint || ''); if (ART[key]) return ART[key];
  const src = d.ic.startsWith('p:') ? procIcon(d.ic.slice(2)) : IMG[d.ic], w0 = src.width || src.naturalWidth || 32, h0 = src.height || src.naturalHeight || 32, sc = 18 / Math.max(w0, h0);
  const { c, x } = mk(Math.ceil(w0 * sc) + 2, Math.ceil(h0 * sc) + 2); x.imageSmoothingEnabled = true; if (d.tint) x.filter = d.tint; x.drawImage(src, 1, 1, w0 * sc, h0 * sc); x.filter = 'none';
  outline(c, '#151611'); return ART[key] = c;
}
const keyName = lock => (Object.values(I).find(d => d.key === lock) || { n: 'chave' }).n;
const hasKey = lock => !!findCarry(it => I[it.k].key === lock);

const RAID = {
  Wd: null, P: null, foes: [], conts: [], ground: [], fx: [], parts: [], decals: [], proj: [], noises: [], xp: {}, cam: { x: 0, y: 0 }, fauna: [], tracks: [], stashes: {}, wx: null, cond: null, storm: null, condMul: 1,
  start(mapId, night, opts = {}) {
    INV.hide(); closePanel(); hint(null);
    S.stats.raids++; SV.restore(); saveForRaid();
    setZoom(1); this.map = mapId; this.night = night; const zo = ZN.begin(this, mapId, opts), Wd = this.Wd = MAP_BUILD[mapId](zo), sp = pick(Wd.spawns);
    this.P = { x: sp.x, y: sp.y, aim: 0, moving: false, phase: 0, crouch: false, stam: maxStam(), buffs: {}, psi: 0, hurt: 0, wslot: S.eq.prim ? 'prim' : S.eq.sec ? 'sec' : 'melee', cd: 0, reload: 0, use: null, swing: 0, bloom: 0, light: false, stepT: 0, ads: false, sprint: false, rl: null, unjam: 0, chk: 0, chkShow: 0, fill: null };
    this.cam = { x: clamp(sp.x - VW / 2, 0, Wd.W * T - VW), y: clamp(sp.y - VH / 2, 0, Wd.H * T - VH) };
    this.exits = Wd.exits.filter(e => sp.exits.includes(e.id)).map(e => ({ ...e, paid: false }));
    Object.assign(this, { t: 0, timeLeft: MAPS[mapId].time, xp: {}, kills: 0, searchedN: 0, fx: [], parts: [], decals: [], proj: [], noises: [], extractT: 0, done: false, dying: 0, visit: {}, zoneT: 0,
      shake: 0, red: 0, muzzle: 0, flowT: 0, waveT: night ? 100 : 150, showExits: 14, hudT: 0, searching: null, near: null, mapC: null, noAmmoTold: 0, fires: [], fireHeat: 0, fireDry: 0, clock0: S.clock });
    // bloqueios grandes (veículos, móveis) para a busca de caminho
    this.block = new Uint8Array(Wd.W * Wd.H);
    for (const c of Wd.cols) { if (c.w * c.h < 260) continue; for (let ty = Math.floor(c.y / T); ty <= Math.floor((c.y + c.h) / T); ty++) for (let tx = Math.floor(c.x / T); tx <= Math.floor((c.x + c.w) / T); tx++) { const cx = tx * T + 16, cy = ty * T + 16; if (Wd.inb(tx, ty) && cx > c.x && cx < c.x + c.w && cy > c.y && cy < c.y + c.h) this.block[Wd.idx(tx, ty)] = 1; } }
    this.flow = new Int16Array(Wd.W * Wd.H);
    // saque
    this.ground = []; for (const c of Wd.conts) this.fill(c);
    this.conts = [...Wd.conts];
    let tries = 0; const nLoose = mapId === 'vostok' ? 36 : 26;
    while (this.ground.length < nLoose && tries++ < 4000) {
      const tx = rint(1, Wd.W - 2), ty = rint(1, Wd.H - 2), k = Wd.idx(tx, ty); if (Wd.bld[k] < 0 || Wd.wall[k] || this.block[k]) continue;
      const tab = LOOT[pick(LOOSE)].filter(e => e[1] > 0); this.ground.push({ x: tx * T + rint(8, 24), y: ty * T + rint(12, 26), it: rollItem(wpick(tab)) });
    }
    // cinzentos
    // equilíbrio: Lesnoye (fácil) bem mais vazio que Vostok-12; tudo escala com a dificuldade (quantidade de cinzentos)
    QOL.hits = [];
    this.foes = []; const easy = mapId !== 'vostok'; this.easy = easy; this.waveT = (easy ? 240 : 150) * (night ? .75 : 1) / SV.dv('foes'); this.foeCap = Math.max(4, Math.round((easy ? 12 : 22) * SV.dv('foes')));
    const n0 = this.scN((easy ? 5 : 11) + (night ? (easy ? 3 : 4) : 0));
    for (let i = 0; i < n0; i++) this.spawnFoe(null, 520);
    for (const ns of Wd.nests) for (let i = 0, k = this.scN(this.cond === 'ninho' ? (easy ? 3 : 4) : (easy ? 1 : 2)); i < k; i++) this.spawnFoe(chance(.5) ? 'psi' : 'gray', 420, ns);
    if (mapId === 'vostok' && chance(.6)) this.spawnFoe('elder', 650);
    ZN.start(this); ZB.start(this);
    GAME.mode = 'raid'; GAME.paused = false;
    $('#bhud').classList.add('hidden'); $('#hud').classList.remove('hidden'); $('#summary').classList.add('hidden');
    AU.setAmb(night ? 'night' : 'raid');
    toast(`${MAPS[mapId].n} · ${SV.stamp()} (${night ? 'noite' : 'dia'}, ${this.wx.n.toLowerCase()}, ${Math.round(ZN.airNow(false))} °C) — chegue a uma das saídas (canto superior direito).`);
    if (this.cond) toast(`<b style="color:${CONDS[this.cond].col}">${CONDS[this.cond].n}.</b> ${CONDS[this.cond].d}`);
    if (night) toast(this.hasLight(true) ? 'L acende a lanterna.' : 'Está escuro. Uma lanterna ajudaria (L).');
  },
  fill(c) {
    const K = CONT_KIND[c.kind], tab = LOOT[c.table].filter(e => e[1] > 0), kk = c.kk || K.k, n = rint(kk[0], kk[1]) + (this.night && chance(.5) ? 1 : 0) + (this.cond ? 1 : 0);
    c.grid = newGrid(K.g[0], K.g[1]); c.searched = false;
    for (const [k, q] of c.fixed || []) addMany(c.grid, k, q, true);
    ZN.bodyGear(this, c);
    const pad = ZB.padlock(this, c);
    for (let i = 0; i < n + (pad ? 1 : 0); i++) gridAdd(c.grid, rollItem(wpick(tab)));
    for (const e of c.grid.items) e.it.hidden = true;
  },
  scN(n) { const v = n * SV.dv('foes'); return Math.floor(v) + (Math.random() < v % 1 ? 1 : 0); }, // quantidade escalada pela dificuldade (fração vira sorteio)
  spawnFoe(type, minD = 500, near = null) {
    const Wd = this.Wd, P = this.P;
    for (let tries = 0; tries < 40; tries++) {
      const base = near || pick(Wd.foeSpawns), x = base.x + rnd(-80, 80), y = base.y + rnd(-80, 80), tx = Math.floor(x / T), ty = Math.floor(y / T);
      if (!Wd.inb(tx, ty) || Wd.solidAt(x, y, SOL.MOVE) || this.block[Wd.idx(tx, ty)] || dist(x, y, P.x, P.y) < minD) continue;
      const tp = type || wpick(FOE_MIX[this.map]), hp = FOES[tp].hp * (this.night ? 1.1 : 1);
      this.foes.push({ type: tp, x, y, hp, max: hp, st: 'idle', face: rnd(TAU), t: rnd(10), phase: 0, moving: false, cd: rnd(.5, 1.5), charge: 0, home: { x, y }, tgt: null, seen: 99, wanderT: rnd(0, 3), blinkCd: rnd(3, 6), hurt: 0, seed: rnd(100), stuck: 0, chirpT: rnd(3, 12), strafe: chance(.5) ? 1 : -1, va: 0, lx: x, ly: y });
      return true;
    }
    return false;
  },
  // ---------- utilidades ----------
  pan(x) { return clamp((x - this.P.x) / 420, -1, 1); },
  vol(x, y, r = 600) { return clamp(1 - dist(x, y, this.P.x, this.P.y) / r, 0, 1); },
  noise(x, y, r) { this.noises.push({ x, y, r }); },
  weapon() { return S.eq[this.P.wslot] || null; },
  targets() { return this.fauna.length ? this.foes.concat(this.fauna) : this.foes; }, // cinzentos e animais
  hasLight(any) { if (ZB.powered(ZB.light())) return true; if (any) return ['prim', 'sec'].some(s => GUN.has(S.eq[s], 'light')); return !!(this.ws && this.ws.light); },
  visCone() {
    const P = this.P, ws = this.ws;
    const wc = this.wx ? this.wx.cone : 1;
    if (this.night) return P.light && !(this.flick > 0) ? (ws && ws.light ? [430 * Math.max(.7, wc), .34] : [340 * Math.max(.7, wc), .42]) : [0, 0];
    return [(ws && ws.scope && P.ads ? 780 : 620) * wc * ZB.coneMul(), P.ads ? (ws ? ws.cone : .5) : .78];
  },
  blood(x, y, n, cols = GRAY_BLOOD, a = 0) { for (let i = 0; i < n; i++) { const an = a + rnd(-1, 1), s = rnd(20, 90); this.parts.push({ x, y, z: 8, vx: Math.cos(an) * s, vy: Math.sin(an) * s * .6, vz: rnd(20, 70), t: rnd(.4, .8), col: pick(cols), s: 1 + (Math.random() < .3) }); } },
  decal(x, y, r, col, a = .7) { this.decals.push({ x, y, r, col, a, rx: rnd(.7, 1.3) }); if (this.decals.length > 160) this.decals.shift(); },
  computeFlow() {
    const Wd = this.Wd, W = Wd.W, f = this.flow, q = new Int32Array(W * Wd.H); f.fill(-1);
    const sx = Math.floor(this.P.x / T), sy = Math.floor(this.P.y / T); if (!Wd.inb(sx, sy)) return;
    let h = 0, t = 0; const s0 = Wd.idx(sx, sy); f[s0] = 0; q[t++] = s0;
    while (h < t) {
      const k = q[h++], x = k % W, y = (k / W) | 0, d = f[k]; if (d > 80) continue;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (!Wd.inb(nx, ny)) continue; const nk = ny * W + nx; if (f[nk] >= 0 || (Wd.solid[nk] & SOL.MOVE) || this.block[nk]) continue; f[nk] = d + 1; q[t++] = nk; }
    }
  },
  flowDir(e) {
    const Wd = this.Wd, f = this.flow, tx = Math.floor(e.x / T), ty = Math.floor(e.y / T); if (!Wd.inb(tx, ty)) return null;
    const d0 = f[Wd.idx(tx, ty)]; if (d0 <= 0) return null;
    let best = d0, bx2 = 0, by2 = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = tx + dx, ny = ty + dy; if (!Wd.inb(nx, ny)) continue; const v = f[Wd.idx(nx, ny)]; if (v < 0 || v >= best) continue;
      if (dx && dy && (f[Wd.idx(tx + dx, ty)] < 0 || f[Wd.idx(tx, ty + dy)] < 0)) continue; best = v; bx2 = dx; by2 = dy;
    }
    if (!bx2 && !by2) return null;
    return [(tx + bx2) * T + 16 - e.x, (ty + by2) * T + 16 - e.y];
  },
  // ---------- atualização ----------
  update(dt) {
    const P = this.P, Wd = this.Wd, ui = uiOpen();
    this.t += dt; this.timeLeft -= dt; this.showExits -= dt;
    if (this.dying > 0) { this.dying -= dt; if (this.dying <= 0) this.finish('dead', this.deathMsg); this.updFx(dt); return; }
    if (this.done) return;
    if (this.timeLeft <= 0) { this.finish('mia', 'O tempo acabou. O cordão fechou as saídas.'); return; }
    M.wx = this.cam.x + M.x / SC; M.wy = this.cam.y + M.y / SC;
    // ---- jogador ----
    let ax = 0, ay = 0;
    if (!ui) { ax = (kd('KeyD') || kd('ArrowRight') ? 1 : 0) - (kd('KeyA') || kd('ArrowLeft') ? 1 : 0); ay = (kd('KeyS') || kd('ArrowDown') ? 1 : 0) - (kd('KeyW') || kd('ArrowUp') ? 1 : 0); if (TOUCHV && TC.mv.m) { ax = TC.mv.x; ay = TC.mv.y; } }
    if (!ui && (kp('KeyC') || kp('ControlLeft'))) { P.crouch = !P.crouch; AU.play('step', .4); }
    P.ads = !ui && M.rdown;
    const wIt = this.weapon(); this.ws = wIt && I[wIt.k].wp ? GUN.stats(wIt) : null;
    const wt = carryWeight(), cap = carryCap(), over = wt / cap, band = SV.band(over), ms = maxStam(), gt = Wd.G(Math.floor(P.x / T), Math.floor(P.y / T)), wade = gt === G.WATER;
    this.band = band; this.gt = gt;
    P.moving = !!(ax || ay);
    P.sprint = P.moving && kd('ShiftLeft') && P.stam > 4 && band < 2 && SV.canSprint() && !wade && !P.ads && !P.use && !P.reload && !ui;
    if (P.sprint && P.crouch) P.crouch = false;
    let spd = P.sprint ? 152 : P.crouch ? 50 : 92;
    if (P.ads) spd *= this.ws ? this.ws.adsSpd : .6; if (P.use) spd *= .45; if (band === 2) spd *= .8; if (band === 3) spd *= .5; if (wade) spd *= .55; spd *= SV.speedMul();
    if (P.buffs.stim > 0) spd *= 1.1; if (S.en <= 0 || S.hy <= 0) spd *= .85;
    const regen = (band >= 3 ? 0 : band === 2 ? .7 : 1) * (S.fat > 85 ? .4 : S.fat > 60 ? .7 : 1) * (S.w.inf >= 30 ? .8 : 1);
    if (P.sprint && !(P.buffs.stim > 0)) P.stam -= 17 * (band === 1 ? 1.25 * (1 - skl('vigor') * .02) : 1) * dt; else P.stam = Math.min(ms, P.stam + (P.moving ? 8 : 14) * regen * dt);
    if (P.moving) {
      const l = Math.hypot(ax, ay); Wd.move(P, ax / l * spd * dt, ay / l * spd * dt, 6); P.phase += dt * spd / 14;
      if (P.sprint) gainSk('resist', .5 * dt); if (P.crouch) gainSk('furt', .45 * dt); if (band >= 1) gainSk('vigor', .25 * dt);
      if (!S.w.sprain && ROUGH.includes(gt) && ((P.sprint && band >= 1) || band >= 2) && chance(dt * .006 * SV.dv('inj') * (1 - skl('vigor') * .04))) {
        S.w.sprain = 1; S.hp -= 3; S.w.pain = Math.max(S.w.pain, 25); AU.play('hurt', .6); toast('Você torceu o tornozelo! Bandagem resolve.', 'bad');
      }
      if ((P.stepT -= dt * spd / 92) <= 0) {
        P.stepT = .36;
        const snd = gt === G.FWOOD ? 'stepwood' : gt === G.ICE ? 'stephard' : ZN.snowy(Wd, P.x, P.y) ? 'stepsnow' : [G.ROAD, G.FCONC, G.FTILE, G.FLINO, G.GRAVEL, G.RAIL].includes(gt) ? 'stephard' : 'step';
        AU.play(snd, P.crouch ? .2 : P.sprint ? .8 : .45);
        if (wade) for (let i = 0; i < 5; i++) this.parts.push({ x: P.x + rnd(-6, 6), y: P.y + rnd(-1, 2), z: 1, vx: rnd(-20, 20), vy: rnd(-8, 8), vz: rnd(10, 30), t: rnd(.2, .4), col: '#9ab8c8', s: 1 });
        this.noise(P.x, P.y, (P.sprint ? 300 : P.crouch ? 55 : 150) * (1 - skl('furt') * .02) * (hasPerk('sombra') ? .7 : 1) * [1, 1.15, 1.3, 1.4][band] * (wade ? 1.4 : 1) * (this.wx ? this.wx.step : 1) * ZB.fx().noise);
      }
    }
    const sw = SV.sway() + (P.psi > 0 ? .09 * Math.min(1, P.psi) : 0);
    if (!ui) P.aim = (TOUCHV ? TC.aimAngle(this, P, dt) : Math.atan2(M.wy - (P.y - 11), M.wx - P.x)) + (sw ? (Math.sin(this.t * 1.7) * .7 + Math.sin(this.t * 4.3) * .3) * sw : 0);
    // ---- armas ----
    if (!ui) {
      const sw = s => { if (S.eq[s] && P.wslot !== s) { P.wslot = s; P.reload = 0; P.rl = null; P.unjam = 0; P.chk = 0; P.chkShow = 0; P.cd = Math.max(P.cd, .3); AU.play('chamber', .5); } };
      if (kp('Digit1')) sw('prim'); if (kp('Digit2')) sw('sec'); if (kp('Digit3')) sw('melee');
      if (M.wheel) { const order = ['prim', 'sec', 'melee'].filter(s => S.eq[s]); if (order.length) sw(order[(order.indexOf(P.wslot) + (M.wheel > 0 ? 1 : order.length - 1)) % order.length]); }
    }
    if (!S.eq[P.wslot]) P.wslot = S.eq.prim ? 'prim' : S.eq.sec ? 'sec' : 'melee';
    P.cd -= dt; P.swing = Math.max(0, P.swing - dt); P.bloom = Math.max(0, P.bloom - dt * 9);
    if (P.reload > 0 && (P.reload -= dt) <= 0) this.finishReload();
    if (P.unjam > 0 && (P.unjam -= dt) <= 0) this.finishUnjam();
    if (P.chk > 0 && (P.chk -= dt) <= 0) { P.chk = 0; P.chkShow = 4; gainSk('armas', .3); }
    P.chkShow = Math.max(0, P.chkShow - dt);
    if (P.fill) this.fillTick(dt);
    if (P.use && P.use.still && P.moving) { const u = P.use; P.use = null; toast(u.stillMsg || 'Interrompido: fique parado para mexer na arma.'); }
    if (P.use && (P.use.t -= dt) <= 0) { const u = P.use; P.use = null; if (u.fn) u.fn(); else if (locateItem(u.it)) applyItem(u.it); }
    if (!ui && !P.use) {
      const it = this.weapon(), d = it && I[it.k];
      if (kp('KeyR')) this.startReload();
      if (kp('KeyB')) this.startUnjam();
      if (kp('KeyT') && d && d.wp && !P.chk && P.reload <= 0) { P.chk = P.chkMax = 1 * (1 - skl('armas') * .02) * SV.reloadMul(); AU.play('click', .35); }
      if (M.click && P.reload > 0 && P.rl && P.rl.kind === 'int' && d && d.wp && GUN.rounds(it) > 0) { P.reload = 0; P.rl = null; }
      if (kp('KeyF')) this.swing(true);
      if (kp('KeyG')) this.throwGrenade();
      if (kp('KeyH')) this.quickHeal();
      for (let i = 0; i < quickN(); i++) if (kp('Digit' + (i + 4))) this.useQuick(i);
      if (M.down && P.cd <= 0 && P.reload <= 0 && P.unjam <= 0 && !P.sprint) {
        if (d && d.wp) { if (d.wp.auto || M.click) this.fire(it); }
        else if (M.click || M.down) this.swing(false);
      }
    }
    if (!ui && kp('KeyL')) { if (this.hasLight()) { P.light = !P.light; AU.play('click'); } else toast(ZB.lightWhy()); }
    if (P.light && !this.hasLight()) P.light = false;
    if (!ui && kp('KeyM')) this.toggleMap(); else if (kp('KeyM') && isOpen('#mapov')) $('#mapov').classList.add('hidden');
    if (kp('KeyO')) this.showExits = 6;
    // ---- interação ----
    this.near = null; let bd = 46;
    for (const c of this.conts) { const d = dist(P.x, P.y, c.x, c.y + 4); if (d < bd) { bd = d; this.near = { k: 'c', c }; } }
    for (const g of this.ground) { const d = dist(P.x, P.y, g.x, g.y); if (d < Math.min(bd, 30)) { bd = d; this.near = { k: 'g', g }; } }
    const nd = ZN.nearDoor(this, P); if (nd && nd.d < bd) { bd = nd.d; this.near = { k: 'door', L: nd.L }; }
    let inEx = null; for (const ex of this.exits) if (P.x > ex.x && P.x < ex.x + ex.w && P.y > ex.y && P.y < ex.y + ex.h) inEx = ex;
    const nf = SV.fireTick(dt, this); if (nf && (!this.near || bd > 30)) this.near = { k: 'fire', f: nf };
    if (inEx && inEx.pay && !inEx.paid) this.near = { k: 'pay', ex: inEx };
    if (!ui && this.near) {
      const n = this.near; let h;
      if (n.k === 'c') h = n.c.lock && !hasKey(n.c.lock) && !n.c.unlocked ? ZB.hintC(n.c) : n.c.carc && !n.c.skinned ? `<b>E</b> Esfolar: ${n.c.name}${ZN.blade() ? '' : ' <span class="bad">(precisa de faca)</span>'}` : `<b>E</b> ${n.c.searched ? 'Abrir' : n.c.stash ? 'Desenterrar' : 'Vasculhar'}: ${n.c.name}`;
      else if (n.k === 'door') h = ZN.doorHint(n.L);
      else if (n.k === 'g') h = `<b>E</b> Pegar ${I[n.g.it.k].n}${n.g.it.n > 1 ? ' x' + n.g.it.n : ''} · <b>Tab</b> ver o chão`;
      else if (n.k === 'fire') h = `<b>E</b> ${n.f.kind === 'fogueira' ? 'Fogueira' : 'Fogareiro'}: cozinhar · ${Math.ceil(n.f.t)} s`;
      else h = `<b>E</b> Pagar ${fmt(n.ex.pay)} ₽ (${n.ex.n})`;
      hint(h);
    } else hint(null);
    if (!ui && kp('KeyE') && this.near) this.interact(this.near);
    // vasculhar
    const c = this.searching;
    if (c) {
      if (!INV.open || INV.other?.grid !== c.grid) this.searching = null;
      else if (dist(P.x, P.y, c.x, c.y) > 64) { INV.hide(); this.searching = null; }
      else if (!c.searched) {
        c.revealT = (c.revealT || 0) + dt * (1 + skl('busca') * .03) * (hasPerk('faro') ? 1.35 : 1) * (band >= 3 ? .6 : 1);
        while (c.revealT >= .85) {
          c.revealT -= .85; const h = c.grid.items.find(e => e.it.hidden);
          if (!h) { c.searched = true; this.searchedN++; gainXP(20, 'busca'); if (INV.other) INV.other.sub = ''; INV.render(); break; }
          delete h.it.hidden; gainSk('busca', 1.5); AU.play('search', .7); INV.render();
          if (!c.grid.items.some(e => e.it.hidden)) { c.searched = true; this.searchedN++; gainXP(20, 'busca'); if (INV.other) INV.other.sub = ''; INV.render(); break; }
        }
      }
    }
    // ---- extração ----
    if (inEx && !(inEx.key && !hasKey(inEx.key)) && !(inEx.pay && !inEx.paid)) {
      this.extractT += dt; if (this.extractT >= 7) { this.extract(inEx); return; }
    } else this.extractT = 0;
    this.inEx = inEx;
    // ---- vitais ----
    SV.raidTick(dt, P, { inside: Wd.inside(P.x, P.y) >= 0, gt, band, fireHeat: this.fireHeat, fireDry: this.fireDry });
    if ((S.w.hb || S.w.lb) && Math.random() < dt * (S.w.hb ? 4 : 1.5)) this.decal(P.x + rnd(-4, 4), P.y + rnd(-2, 3), rnd(1.5, 3), '#5a1a14', .8);
    for (const k in P.buffs) P.buffs[k] = Math.max(0, P.buffs[k] - dt);
    if (P.buffs.regen > 0) S.hp = Math.min(maxHp(), S.hp + 1.2 * dt);
    P.psi = Math.max(0, P.psi - dt); P.hurt = Math.max(0, P.hurt - dt);
    if (S.hp <= 0) { this.die(this.lastHit || (S.w.hb || S.w.lb ? 'Você sangrou até morrer.' : S.heat < 12 ? 'Você morreu de frio.' : S.w.inf >= 70 ? 'A infecção venceu.' : 'Você morreu.')); return; }
    if (S.hp < maxHp() * .25 && (this.heartT = (this.heartT || 0) - dt) <= 0) { this.heartT = .9; AU.play('heart', .6); }
    // ---- zonas (missões e nomes) ----
    if ((this.zoneT -= dt) <= 0) {
      this.zoneT = .5;
      for (const z of Wd.zones) if (P.x > z.x && P.x < z.x + z.w && P.y > z.y && P.y < z.y + z.h && !this.visit[z.id]) { this.visit[z.id] = 1; toast(`<span class="mut">Local:</span> ${z.name}`); questProgress('visit', { map: this.map, zone: z.id }); }
    }
    // ---- ondas ----
    if ((this.waveT -= dt) <= 0) { this.waveT = (this.easy ? rnd(240, 330) : rnd(130, 190)) * (this.night ? .75 : 1) / SV.dv('foes'); if (this.foes.length < this.foeCap) { const nb = ZN.waveSpot(this); for (let i = 0, n = this.easy ? rint(1, 2) : rint(2, 3); i < n; i++) this.spawnFoe(null, 560, nb); } }
    // ---- inimigos ----
    if ((this.flowT -= dt) <= 0) { this.flowT = .3; this.computeFlow(); }
    ZN.update(this, dt); ZB.tick(this, dt);
    for (const nz of this.noises) for (const e of this.foes) if (e.st !== 'chase' && dist(e.x, e.y, nz.x, nz.y) < nz.r * FOES[e.type].hear * (this.wx ? this.wx.hear : 1)) { e.st = 'search'; e.tgt = { x: nz.x + rnd(-30, 30), y: nz.y + rnd(-30, 30) }; e.searchT = 10; }
    this.noises.length = 0;
    for (const e of this.foes) this.updFoe(e, dt);
    for (let i = 0; i < this.foes.length; i++) for (let j = i + 1; j < this.foes.length; j++) { const a = this.foes[i], b = this.foes[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy; if (d2 < 144 && d2 > .01) { const d = Math.sqrt(d2), p = (12 - d) / 2; Wd.move(a, -dx / d * p, -dy / d * p, 5); Wd.move(b, dx / d * p, dy / d * p, 5); } }
    // ---- projéteis ----
    for (const p of this.proj) {
      p.t -= dt;
      if (p.k === 'psi') {
        const a = Math.atan2(P.y - 10 - p.y, P.x - p.x), cur = Math.atan2(p.vy, p.vx), na = cur + clamp(angDiff(cur, a), -1, 1) * dt * .9, sp = Math.hypot(p.vx, p.vy);
        p.vx = Math.cos(na) * sp; p.vy = Math.sin(na) * sp; p.x += p.vx * dt; p.y += p.vy * dt;
        if (Math.random() < .5) this.parts.push({ x: p.x, y: p.y, z: 0, vx: rnd(-10, 10), vy: rnd(-10, 10), vz: 0, t: .35, col: '#b99be8', s: 1, glow: 1 });
        if (Wd.solidAt(p.x, p.y, SOL.BULLET)) p.t = 0;
        else if (dist(p.x, p.y, P.x, P.y - 10) < 10) { p.t = 0; this.hurtPlayer(p.dmg, 'psi', 'Um cinzento psíquico destruiu sua mente.', { x: p.x - p.vx, y: p.y - p.vy }); }
      } else if (p.k === 'gren') {
        const f = Math.exp(-2 * dt), nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
        if (Wd.solidAt(nx, p.y, SOL.MOVE)) p.vx *= -.5; else p.x = nx; if (Wd.solidAt(p.x, ny, SOL.MOVE)) p.vy *= -.5; else p.y = ny;
        p.vx *= f; p.vy *= f; p.z = Math.max(0, p.z + p.vz * dt); p.vz -= 400 * dt; if (p.z <= 0 && p.vz < 0) p.vz = -p.vz * .35;
        if (p.t <= 0) this.explode(p.x, p.y);
      }
    }
    this.proj = this.proj.filter(p => p.t > 0);
    this.updFx(dt);
    // câmera
    const look = P.ads ? (this.ws ? this.ws.look : .45) : .2, tx = P.x - VW / 2 + (M.x / SC - VW / 2) * look, ty = P.y - 10 - VH / 2 + (M.y / SC - VH / 2) * look;
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 8); this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 8);
    this.cam.x = clamp(this.cam.x, 0, Wd.W * T - VW); this.cam.y = clamp(this.cam.y, -16, Wd.H * T - VH);
    this.shake = Math.max(0, this.shake - dt * 20); this.red = Math.max(0, this.red - dt * 1.5); QOL.tickHits(dt); this.muzzle = Math.max(0, this.muzzle - dt);
    if ((this.hudT -= dt) <= 0) { this.hudT = .1; this.hud(); }
  },
  updFx(dt) {
    for (const p of this.parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.z !== undefined && p.vz) { p.z += p.vz * dt; p.vz -= 260 * dt; if (p.z <= 0) { p.z = 0; p.vz = 0; p.vx *= .2; p.vy *= .2; if (p.blood) { } } } }
    this.parts = this.parts.filter(p => p.t > 0); if (this.parts.length > 500) this.parts.splice(0, this.parts.length - 500);
    this.fx = this.fx.filter(f => (f.t -= dt) > 0);
  },
  // ---------- inimigos ----------
  updFoe(e, dt) {
    const P = this.P, Wd = this.Wd, F = FOES[e.type], d = dist(e.x, e.y, P.x, P.y), ang = Math.atan2(P.y - e.y, P.x - e.x);
    e.t += dt; e.cd -= dt; e.hurt = Math.max(0, e.hurt - dt); e.blinkCd -= dt;
    const losP = d < 760 && Wd.los(e.x, e.y - 8, P.x, P.y - 8); e.losP = losP; // (mira automática no celular usa)
    // o jogador vê o inimigo?
    const cone = this.visCone();
    let v = losP && (d < (this.night ? 82 : 96) || (d < cone[0] && Math.abs(angDiff(P.aim, Math.atan2(e.y - P.y, e.x - P.x))) < cone[1] + .08));
    if (losP && ((this.night && e.charge > 0 && d < 320) || (this.muzzle > .02 && d < 230))) v = true;
    e.va += ((v ? 1 : 0) - e.va) * Math.min(1, dt * 10);
    // o inimigo vê o jogador?
    const sight = F.sight * ZB.fx().sight * (this.night ? (P.light ? 1 : .55) : 1) * (P.crouch ? .72 : 1) * (this.wx ? this.wx.sight : 1);
    const sees = losP && d < sight && (d < 70 || e.st === 'chase' || Math.abs(angDiff(e.face, ang)) < (e.st === 'idle' ? 1.1 : 2.2));
    if (sees) { if (e.st !== 'chase') { e.st = 'chase'; AU.play('grayalert', this.vol(e.x, e.y, 700) * .8, this.pan(e.x)); for (const o of this.foes) if (o !== e && o.st !== 'chase' && dist(o.x, o.y, e.x, e.y) < 220) { o.st = 'search'; o.tgt = { x: P.x, y: P.y }; o.searchT = 10; } } e.seen = 0; e.last = { x: P.x, y: P.y }; }
    else e.seen += dt;
    if (e.st === 'chase' && e.seen > 1.6) { e.st = 'search'; e.tgt = e.last || { x: P.x, y: P.y }; e.searchT = 9; }
    if ((e.chirpT -= dt) <= 0) { e.chirpT = rnd(5, 14); if (d < 520) AU.play('gray', this.vol(e.x, e.y, 520) * .55, this.pan(e.x)); }
    // ataque em preparação
    if (e.charge > 0) {
      e.charge -= dt; e.face = ang; e.moving = false;
      if (e.charge <= 0) {
        if (e.atk === 'melee') { AU.play('swing', this.vol(e.x, e.y, 300), this.pan(e.x)); if (d < (F.reach || 22) + 12 && losP) this.hurtPlayer(F.dmg * (this.night ? 1.1 : 1), 'melee', `Um ${F.n.toLowerCase()} te pegou de perto.`, e); }
        else { const sp = 235, a = Math.atan2(P.y - 10 - (e.y - 16), P.x - e.x); this.proj.push({ k: 'psi', x: e.x, y: e.y - 16, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 2.6, dmg: F.dmg }); }
      }
      return;
    }
    let mx = 0, my = 0, spd = F.spd * (this.night ? 1.08 : 1);
    if (e.st === 'chase') {
      const ranged = F.ranged && (e.type === 'psi' || d > 80);
      if (ranged && sees && d < 330) {
        if (e.type === 'psi') { spd *= .7; if (d < 150) { mx = -Math.cos(ang); my = -Math.sin(ang); } else if (d > 250) { mx = Math.cos(ang); my = Math.sin(ang); } else { mx = -Math.sin(ang) * e.strafe; my = Math.cos(ang) * e.strafe; if (Math.random() < dt * .4) e.strafe *= -1; } }
        else { mx = Math.cos(ang); my = Math.sin(ang); spd *= .6; }
        if (e.cd <= 0) { e.charge = e.type === 'elder' ? .8 : 1; e.atk = 'psi'; e.cd = F.rate + rnd(.2, .8); AU.play('psi', this.vol(e.x, e.y, 500) * .6, this.pan(e.x)); }
      } else {
        if (sees) { mx = Math.cos(ang); my = Math.sin(ang); } else { const f = this.flowDir(e); if (f) [mx, my] = f; else { mx = Math.cos(ang); my = Math.sin(ang); } }
        if (sees && d < (F.reach || 22) + 8 && e.cd <= 0) { e.charge = e.type === 'elder' ? .45 : .35; e.atk = 'melee'; e.cd = F.rate; }
      }
      if (F.blink && e.blinkCd <= 0 && (!sees || d > 190)) this.blink(e);
    } else if (e.st === 'search') {
      e.searchT -= dt; const tg = e.tgt;
      if (tg && dist(e.x, e.y, tg.x, tg.y) > 14) { mx = tg.x - e.x; my = tg.y - e.y; spd *= .75; }
      else if (Math.random() < dt) e.tgt = { x: e.x + rnd(-80, 80), y: e.y + rnd(-80, 80) };
      if (e.searchT <= 0 || e.stuck > 1.5) { e.st = 'idle'; e.home = { x: e.x, y: e.y }; e.stuck = 0; }
    } else {
      if ((e.wanderT -= dt) <= 0) { e.wanderT = rnd(2.5, 6); const tx = e.home.x + rnd(-110, 110), ty = e.home.y + rnd(-110, 110); e.tgt = Wd.solidAt(tx, ty, SOL.MOVE) ? null : { x: tx, y: ty }; }
      if (e.tgt && dist(e.x, e.y, e.tgt.x, e.tgt.y) > 10) { mx = e.tgt.x - e.x; my = e.tgt.y - e.y; spd *= .35; }
      if (e.stuck > 1) { e.tgt = null; e.stuck = 0; }
    }
    if (mx || my) {
      const l = Math.hypot(mx, my), x0 = e.x, y0 = e.y; Wd.move(e, mx / l * spd * dt, my / l * spd * dt, 5);
      const moved = dist(x0, y0, e.x, e.y); e.stuck = moved < spd * dt * .25 ? e.stuck + dt : Math.max(0, e.stuck - dt);
      e.face = sees ? ang : Math.atan2(my, mx); e.moving = true; e.phase += dt * spd / 13;
    } else { e.moving = false; if (sees) e.face = ang; }
  },
  blink(e) {
    const P = this.P, Wd = this.Wd; e.blinkCd = rnd(5, 8);
    for (let i = 0; i < 14; i++) {
      const a = rnd(TAU), r = rnd(60, 110), x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r;
      if (Wd.solidAt(x, y, SOL.MOVE) || !Wd.los(x, y - 8, P.x, P.y - 8)) continue;
      for (const [px, py] of [[e.x, e.y], [x, y]]) for (let j = 0; j < 14; j++) this.parts.push({ x: px + rnd(-6, 6), y: py - rnd(0, 24), z: 0, vx: rnd(-20, 20), vy: rnd(-40, -5), vz: 0, t: rnd(.3, .7), col: '#c9b4ff', s: 1, glow: 1 });
      e.x = x; e.y = y; e.lx = x; e.ly = y; AU.play('blink', this.vol(x, y, 600), this.pan(x)); e.cd = Math.max(e.cd, .4); return;
    }
  },
  hurtPlayer(dmg, kind, msg, src) {
    const P = this.P; if (this.done || this.dying) return;
    if (kind === 'psi') {
      if (P.buffs.psiImm > 0) { toast('A mente resistiu (imunidade).', 'good'); return; }
      let m = 1 - (S.eq.mask ? I[S.eq.mask.k].psi || 0 : 0); if (hasPerk('mente')) m *= .75; dmg *= m * ZB.fx().psi; P.psi = 2.6; AU.play('psihit');
    } else {
      const r = Math.random(); let blocked = false;
      if (r < .15 && S.eq.helm && S.eq.helm.dur > 0) { const a = I[S.eq.helm.k].ar; S.eq.helm.dur = Math.max(0, S.eq.helm.dur - dmg * .5); dmg *= 1 - a.cls * .15; blocked = true; }
      else if (r < .72 && S.eq.armor && S.eq.armor.dur > 0) { const a = I[S.eq.armor.k].ar; S.eq.armor.dur = Math.max(0, S.eq.armor.dur - dmg * .4); dmg *= 1 - a.cls * .12; blocked = true; }
      SV.injure(kind, dmg, blocked);
      AU.play('hurt'); this.blood(P.x, P.y - 10, 6, ['#6a1d16', '#4a140f']);
    }
    ZB.onHurt(dmg, kind); S.hp -= dmg; P.hurt = .3; QOL.hit(this, src, dmg); QOL.vib(Math.round(clamp(25 + dmg * 3, 30, 140))); this.shake = Math.min(8, this.shake + 4); this.red = Math.min(1, this.red + .5); this.lastHit = msg;
    if (P.use) { P.use = null; toast('Interrompido.'); }
    if (S.hp <= 0) this.die(msg);
  },
  hitFoe(e, dmg, a) {
    if (e.fa) { ZN.hitAnimal(this, e, dmg, a); return; }
    e.hp -= dmg; e.hurt = .15; this.blood(e.x, e.y - 10, 5, GRAY_BLOOD, a);
    if (e.st !== 'chase') { e.st = 'chase'; e.seen = 0; e.last = { x: this.P.x, y: this.P.y }; }
    if (e.hp <= 0) this.killFoe(e);
  },
  killFoe(e) {
    const F = FOES[e.type]; this.foes.splice(this.foes.indexOf(e), 1);
    AU.play('graydie', this.vol(e.x, e.y, 700), this.pan(e.x)); gainXP(F.xp * (this.night ? 1.25 : 1) * this.condMul, 'abates'); this.kills++; S.stats.kills++; if (e.type === 'elder') S.stats.elders++;
    questProgress('kill', { foe: e.type, map: this.map });
    const g = newGrid(3, 3); for (const [k, p] of F.drop) if (chance(p)) addMany(g, k, 1, true); for (const x of g.items) x.it.hidden = true;
    this.conts.push({ x: e.x, y: e.y, kind: 'corpo', name: 'Corpo de ' + F.n.toLowerCase(), grid: g, searched: !g.items.length, corpse: { type: e.type, rot: chance(.5) ? Math.PI / 2 : -Math.PI / 2 } });
    this.decal(e.x, e.y, rnd(6, 9), GRAY_BLOOD[1], .8); this.blood(e.x, e.y - 8, 12);
  },
  // ---------- combate do jogador ----------
  fire(it) {
    const P = this.P, d = I[it.k], wp = d.wp, ws = GUN.stats(it);
    if (it.jam) { if (M.click) { AU.play('click'); if (this.t - this.noAmmoTold > 2) { this.noAmmoTold = this.t; toast('Arma travada — aperte B para desengasgar.', 'bad'); } } P.cd = .25; return; }
    if (!wp.internal && !it.mag) { if (M.click) { AU.play('click'); toast('Sem pente na arma — R coloca um.'); } P.cd = .3; return; }
    const c = GUN.pop(it);
    if (!c) { if (M.click) { AU.play('click'); if (this.t - this.noAmmoTold > 3) { this.noAmmoTold = this.t; toast('Arma vazia — R recarrega.'); } } P.cd = .25; return; }
    P.chk = 0; if (P.fill) this.fillStop('Enchimento interrompido.');
    const q = c.toLowerCase(), Q = AMMO_Q[q], known = c !== q;
    // falha: o cartucho não dispara
    if (chance(Q.mis * (wp.internal && wp.cls === 'pistol' ? .5 : 1))) {
      it.jam = 'falha'; P.cd = .3; AU.play('click', 1);
      toast(`Falha de disparo!${known ? '' : ` Cartucho ${Q.n}.`} B para desengasgar.`, 'bad'); return;
    }
    P.cd = wp.rate;
    it.dur = Math.max(0, (it.dur ?? 100) - GUN_WEAR[wp.cls].wear * (q === 'v' || q === 'u' ? 1.3 : 1));
    const [mx, my] = muzzlePos(P.x, P.y, P.aim, wp.cls, P.crouch);
    const spread = GUN.spreadNow(it, P) + (P.psi > 0 ? 4 : 0);
    P.bloom = Math.min(12, P.bloom + ws.recoil * .55);
    let hit = false;
    for (let i = 0, n = wp.pellets || 1; i < n; i++) {
      const a = P.aim + (Math.random() - .5) * spread * Math.PI / 180 * (n > 1 ? 1.7 : 1), cs = Math.cos(a), sn = Math.sin(a), r = this.Wd.ray(mx, my, a, ws.range);
      let best = r.d, tgt = null;
      for (const e of this.targets()) { const ex = e.x - mx, ey = e.y - (e.fa ? 6 : 9) - my, t = ex * cs + ey * sn; if (t < 0 || t > best) continue; const px = ex - cs * t, py = ey - sn * t, rr = e.fa ? FAUNA[e.kind].r : e.type === 'elder' ? 10 : 8; if (px * px + py * py < rr * rr) { best = t; tgt = e; } }
      const x1 = mx + cs * best, y1 = my + sn * best; this.fx.push({ k: 'tr', x0: mx, y0: my, x1, y1, t: .06 });
      if (tgt) { this.hitFoe(tgt, ws.dmg * Q.dmg * CAL[wp.cal].dmg * (1 - .35 * best / ws.range), a); hit = true; }
      else if (r.wall) { for (let j = 0; j < 4; j++) this.parts.push({ x: x1, y: y1, z: 0, vx: rnd(-60, 60) - cs * 40, vy: rnd(-60, 60) - sn * 40, vz: 0, t: rnd(.1, .25), col: '#ffd890', s: 1, glow: 1 }); if (chance(.15)) AU.play('ric', .3 * this.vol(x1, y1), this.pan(x1)); }
    }
    if (hit) { gainSk('mira', 1); AU.play('hit', .4); this.hitMark = .15; }
    if (ws.flash > .3) this.fx.push({ k: 'mf', x: mx, y: my, a: P.aim, t: .05 * ws.flash }); this.muzzle = .07 * ws.flash; QOL.vib(wp.auto ? 9 : 16, .05);
    AU.play(wp.cls === 'pistol' ? 'pistol' : wp.cls, ws.noise < 400 ? .3 : 1); this.noise(P.x, P.y, ws.noise); this.shake = Math.min(6, this.shake + ws.recoil * .35);
    gainSk('armas', .05);
    // travamento: o tiro sai, mas a arma não ejeta/alimenta
    if (chance(GUN.jamP(it, c))) { it.jam = 'trava'; AU.play('click', .8); toast(`A arma travou!${known ? '' : ` Cartucho ${Q.n}?`} B para desengasgar.`, 'bad'); }
    else if (!GUN.rounds(it)) toast(wp.internal ? 'Arma vazia.' : 'Pente vazio.');
  },
  swing(quick) {
    const P = this.P; if (P.cd > 0 && !quick) return; if (quick && P.cd > 0) return;
    const it = S.eq.melee, ml = it ? I[it.k].ml : { dmg: 9, rate: .5, reach: 20 };
    P.cd = ml.rate * SV.meleeMul(); P.swing = .25; P.swingK = it ? ml.spr : null; AU.play('swing'); this.noise(P.x, P.y, 80);
    let best = null, bd = 1e9;
    for (const e of this.targets()) { const d = dist(P.x, P.y, e.x, e.y); if (d > ml.reach + 14) continue; const a = Math.atan2(e.y - 9 - (P.y - 11), e.x - P.x); if (Math.abs(angDiff(P.aim, a)) < 1.05 && d < bd) { bd = d; best = e; } }
    if (best) { this.hitFoe(best, ml.dmg * (1 + skl('forca') * .02), P.aim); gainSk('forca', 1.5); AU.play('hit', .8); this.shake = Math.min(6, this.shake + 2); }
  },
  reloadTime(wp) { return wp.reload * (1 - skl('armas') * .02) * (hasPerk('maos') ? .8 : 1) * SV.reloadMul(); },
  magCands(it) { // pentes compatíveis com munição: só colete e bolsos
    const L = []; for (const g of [S.pockets, S.eq.rig && S.eq.rig.g]) if (g) for (const e of g.items) if (I[e.it.k].mg && GUN.magFits(it, e.it) && e.it.rd) L.push(e.it);
    return L.sort((a, b) => b.rd.length - a.rd.length);
  },
  startReload() {
    const P = this.P, it = this.weapon(); if (!it || !I[it.k].wp) return; const wp = I[it.k].wp;
    if (P.reload > 0) { if (P.rl && P.rl.kind === 'mag' && !P.rl.quick) { P.rl.quick = true; P.reload = Math.max(.1, P.reload - P.reloadMax * .3); toast('Recarga rápida: o pente velho vai ao chão.'); } return; }
    if (it.jam) { toast('Arma travada — aperte B para desengasgar.', 'bad'); return; }
    if (P.fill) this.fillStop();
    if (wp.internal) {
      if (GUN.rounds(it) >= wp.mag) return;
      if (!GUN.avail(carryGrids(), wp.cal)) { toast(`Sem munição ${CAL[wp.cal].n} na bagagem.`, 'bad'); AU.play('deny'); return; }
      P.rl = { kind: 'int' }; P.reload = P.reloadMax = this.reloadTime(wp) / wp.mag; AU.play('reload', .6); return;
    }
    const cands = this.magCands(it), best = cands[0], cur = it.mag ? GUN.rounds(it) : -1;
    if (!best) {
      const inPack = [S.eq.pack, S.eq.pouch].some(c => c && c.g && c.g.items.some(e => I[e.it.k].mg && GUN.magFits(it, e.it) && e.it.rd));
      toast(inPack ? 'Pentes cheios só na mochila: passe-os para o colete ou os bolsos.' : GUN.avail(carryGrids(), wp.cal) ? 'Nenhum pente carregado. Encha um pente (arraste munição sobre ele).' : `Sem pentes carregados nem munição ${CAL[wp.cal].n}.`, 'bad');
      AU.play('deny'); return;
    }
    if (best.rd.length <= cur) { toast('Este já é o seu pente mais cheio.'); return; }
    P.rl = { kind: 'mag', nm: best, quick: false }; P.reload = P.reloadMax = this.reloadTime(wp); AU.play('reload');
  },
  finishReload() {
    const P = this.P, it = this.weapon(), rl = P.rl; P.rl = null; if (!it || !I[it.k].wp || !rl) return; const wp = I[it.k].wp;
    if (rl.kind === 'int') {
      const s = GUN.take(carryGrids(), wp.cal, 1); if (s) { it.rd = (it.rd || '') + s; AU.play('click', .5); }
      if (GUN.rounds(it) < wp.mag && GUN.avail(carryGrids(), wp.cal)) { P.rl = rl; P.reload = P.reloadMax = this.reloadTime(wp) / wp.mag; }
      else { AU.play('chamber'); gainSk('armas', 1); }
      return;
    }
    const f = findCarry(x => x === rl.nm); if (!f) return;
    gridRemove(f.g, rl.nm); const old = it.mag; it.mag = rl.nm; rl.nm.r = 0;
    if (old) { if (rl.quick) this.ground.push({ x: P.x + rnd(-8, 8), y: P.y + rnd(-2, 8), it: old }); else if (!GUN.stow(old)) toast('Sem espaço: o pente foi ao chão.'); }
    AU.play('chamber'); gainSk('armas', 2); onInvChange();
  },
  startUnjam() {
    const P = this.P, it = this.weapon(); if (!it || !it.jam || P.unjam > 0) return;
    P.unjam = P.unjamMax = (it.jam === 'falha' ? .8 : 1.6) * (1 - skl('armas') * .03) * SV.reloadMul(); P.reload = 0; P.rl = null; AU.play('reload', .7);
  },
  finishUnjam() {
    const it = this.weapon(); if (!it || !it.jam) return;
    if (it.jam === 'trava') GUN.pop(it); // o cartucho preso sai fora
    it.jam = null; gainSk('armas', 1.5); AU.play('chamber');
  },
  // encher pente (ou carga interna) bala a bala, em segundo plano
  fillStart(tgt, src, sg) {
    const h = GUN.holder(tgt); if (!h) return;
    if (!src && !GUN.avail(carryGrids(), h.cal)) { toast(`Sem munição ${CAL[h.cal].n} na bagagem.`); return; }
    this.P.fill = { tgt, src, sg, t: 0 }; toast(`Enchendo ${I[h.o.k].n}… (atirar interrompe)`);
  },
  fillStop(msg) { this.P.fill = null; if (msg) toast(msg); },
  fillTick(dt) {
    const F = this.P.fill, h = GUN.holder(F.tgt);
    if (!h || !GUN.owned(F.tgt) && !(INV.other && INV.other.grid.items.some(e => e.it === F.tgt))) return this.fillStop();
    if (this.P.use || this.P.reload > 0) return;
    if ((F.t += dt) < .3 * (1 - skl('armas') * .03) * SV.reloadMul()) return; F.t = 0;
    if (h.o.rd.length >= h.cap) { AU.play('chamber', .6); gainSk('armas', 1); onInvChange(); return this.fillStop(`${I[h.o.k].n}: cheio.`); }
    let c = '';
    if (F.src) { if (F.src.n > 0) { c = GUN.ch(F.src); F.src.n--; if (!F.src.n && F.sg) gridRemove(F.sg, F.src); } }
    else c = GUN.take(carryGrids(), h.cal, 1);
    if (!c) { onInvChange(); return this.fillStop(`${I[h.o.k].n}: ${h.o.rd.length}/${h.cap} — acabou a munição.`); }
    h.o.rd += c; AU.play('click', .25); if (INV.open) INV.render();
  },
  throwGrenade() {
    const P = this.P; if (!carryCount('f1')) { toast('Sem granadas.'); return; } if (P.cd > 0) return;
    carryTake('f1', 1); gainSk('forca', 1); const d = Math.min(240 * (1 + skl('forca') * .03) * (S.w.fa ? .7 : 1), dist(P.x, P.y, M.wx, M.wy)), a = Math.atan2(M.wy - P.y, M.wx - P.x), v = d * 1.9;
    this.proj.push({ k: 'gren', x: P.x, y: P.y - 4, z: 10, vz: 120, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 2.2 }); P.cd = .6; AU.play('throw');
  },
  explode(x, y) {
    AU.play('boom', this.vol(x, y, 1200) + .2, this.pan(x)); this.noise(x, y, 1100); this.shake = 12; if (dist(x, y, this.P.x, this.P.y) < 320) QOL.vib(70); this.decal(x, y, 16, '#14120f', .75);
    this.fx.push({ k: 'boom', x, y, t: .45 }); for (let i = 0; i < 40; i++) { const a = rnd(TAU), s = rnd(40, 220); this.parts.push({ x, y, z: 4, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rnd(20, 120), t: rnd(.3, .9), col: pick(['#ffd27a', '#ff9a3a', '#3a3632', '#5a5550']), s: 1 + (i % 3 === 0), glow: i % 2 }); }
    const R = I.f1.gr.r, D = I.f1.gr.dmg;
    for (const e of [...this.targets()]) { const d = dist(x, y, e.x, e.y); if (d < R && this.Wd.los(x, y - 4, e.x, e.y - 6)) this.hitFoe(e, D * (1 - d / R), Math.atan2(e.y - y, e.x - x)); }
    const dp = dist(x, y, this.P.x, this.P.y); if (dp < R && this.Wd.los(x, y - 4, this.P.x, this.P.y - 6)) this.hurtPlayer(D * .7 * (1 - dp / R), 'boom', 'A sua própria granada.', { x, y });
  },
  quickHeal() {
    const w = S.w, fc = ks => { for (const k of ks) { const f = findCarry(it => it.k === k); if (f) return f; } return null; };
    // ordem: hemorragia → sangramento → fratura → torção → vida
    const steps = [
      [w.hb, ['tourniquet', 'surgkit', 'medbox'], 'Hemorragia e nada para conter: torniquete, kit cirúrgico ou estojo médico.'],
      [w.lb, ['bandage', 'impband', 'medbox', 'surgkit'], 'Sem bandagens.'],
      [w.fl || w.fa, ['splint', 'surgkit'], 'Sem tala para a fratura.'],
      [w.sprain, ['bandage', 'impband'], 'Sem bandagem para a torção.'],
      [S.hp < maxHp() - 1, ['ai2', 'medbox', 'surgkit', 'bandage'], 'Sem remédios.'],
    ];
    let miss = null;
    for (const [need, ks, msg] of steps) { if (!need) continue; const f = fc(ks); if (f) { this.startUse(f.it); return; } miss = miss || msg; }
    toast(miss || 'Nada para tratar.', miss ? 'bad' : '');
  },
  // atalhos (teclas 4–9): remédio, comida ou granada guardados na mochila
  useQuick(i) {
    const it = S.eq['q' + i]; if (!it) { toast(`Atalho ${i + 4} vazio. No inventário, arraste remédio, comida ou granada para os atalhos.`); return; }
    if (I[it.k].cat === 'granada') { this.throwGrenade(); return; }
    if (this.P.use) return; useItem(it);
  },
  startUse(it, o = null) {
    const P = this.P;
    P.rl = null; P.chk = 0;
    if (o) { P.use = { it, t: o.t, max: o.t, name: o.name, fn: o.fn, still: o.still, stillMsg: o.stillMsg }; P.reload = 0; AU.play('search', .4); return; }
    const d = I[it.k], base = d.med ? d.med.time : d.fd ? d.fd.time : 1;
    P.use = { it, t: base * (d.med ? (1 - skl('medic') * .02) * (hasPerk('cirurgiao') ? .7 : 1) : 1) * (packDef().t === 'tat' && quickItems().includes(it) ? .75 : 1), max: 0, name: d.n }; P.use.max = P.use.t; P.reload = 0;
    AU.play(d.fd ? 'eat' : 'heal', .5);
  },
  // ---------- interação ----------
  interact(n) {
    if (n.k === 'c') {
      const c = n.c; if (c.lock && !c.unlocked && !hasKey(c.lock)) { ZB.pickStart(this, { c }); return; }
      if (c.carc && !c.skinned) { ZN.skinStart(this, c); return; }
      if (c.lock && !c.unlocked) { c.unlocked = true; AU.play('door'); toast(`Destrancado com ${keyName(c.lock)}.${ZN.useKey(c.lock)}`); }
      if (c.stash) ZN.openStash(this, c);
      this.searching = c; if (!c.grid.items.some(e => e.it.hidden) && !c.searched) { c.searched = true; this.searchedN++; }
      INV.show({ title: c.name, sub: c.searched ? (c.grid.items.length ? '' : 'vazio') : 'vasculhando…', grid: c.grid, onClose: () => { this.searching = null; } });
      AU.play('search');
    } else if (n.k === 'g') this.pickUp(n.g);
    else if (n.k === 'fire') SV.firePanel(n.f);
    else if (n.k === 'door') ZN.unlock(this, n.L);
    else if (n.k === 'pay') { const ex = n.ex; if (carryCount('rub') < ex.pay) { toast(`Você precisa de ${fmt(ex.pay)} ₽ na bagagem.`, 'bad'); AU.play('deny'); return; } carryTake('rub', ex.pay); ex.paid = true; AU.play('coins'); toast(`${ex.n}: pago. Espere no local.`, 'good'); }
  },
  pickUp(gi) {
    const it = gi.it, d = I[it.k];
    if (d.slot && !S.eq[d.slot] && INV.slotAccepts(d.slot, it)) { S.eq[d.slot] = it; this.ground.splice(this.ground.indexOf(gi), 1); AU.play('pickup'); toast(`Equipado: ${d.n}`); onInvChange(); return; }
    if (it.g && !isEmptyItem(it)) { toast('Sem espaço. Use Tab para ver o chão.'); return; }
    const n0 = it.n, left = carryAdd(it);
    if (!left) { this.ground.splice(this.ground.indexOf(gi), 1); AU.play('pickup'); toast(`+ ${d.n}${n0 > 1 ? ' x' + n0 : ''}`); }
    else if (left < n0) { AU.play('pickup'); toast(`Pegou parte: ${d.n} x${n0 - left}`); }
    else { AU.play('deny'); toast('Sem espaço na bagagem.', 'bad'); }
    onInvChange();
  },
  openInv() {
    const P = this.P, near = this.ground.filter(g => dist(g.x, g.y, P.x, P.y) < 56);
    if (!near.length) { INV.show(null); return; }
    const g = newGrid(6, 10), map = new Map();
    for (const gi of near) { const s = findSpot(g, gi.it); if (!s) continue; gi.it.r = s.r; g.items.push({ it: gi.it, x: s.x, y: s.y }); map.set(gi.it, gi); }
    INV.show({ title: 'Chão', ground: true, grid: g, onClose: () => {
      const keep = new Set(g.items.map(e => e.it)); this.ground = this.ground.filter(gi => !map.has(gi.it) || keep.has(gi.it));
      for (const e of g.items) if (!map.has(e.it)) this.ground.push({ x: P.x + rnd(-10, 10), y: P.y + rnd(-4, 10), it: e.it });
    } });
  },
  drop(f) {
    const it = f.it;
    if (INV.other && INV.other.ground) { const g = INV.other.grid, s = findSpot(g, it); if (s) { INV.detach(f); it.r = s.r; g.items.push({ it, x: s.x, y: s.y }); AU.play('drop'); return true; } }
    INV.detach(f); this.ground.push({ x: this.P.x + rnd(-10, 10), y: this.P.y + rnd(-4, 10), it }); AU.play('drop'); return true;
  },
  // ---------- fim ----------
  extract(ex) {
    AU.play('extract'); gainXP(450 * MAPS[this.map].risk * (this.night ? 1.25 : 1) * this.condMul, 'extração'); S.stats.surv++; questProgress('extract', { map: this.map });
    const km = ex.key ? ZN.useKey(ex.key) : '';
    this.finish('extract', `Você saiu por: ${ex.n}.${km}`);
  },
  die(msg) { if (this.dying || this.done) return; this.dying = 1.6; QOL.vib([90, 60, 260]); this.deathMsg = msg; AU.play('death'); INV.hide(); closePanel(); hint(null); },
  finish(kind, msg) {
    if (this.done) return; this.done = true; INV.hide(); closePanel(); hint(null); $('#mapov').classList.add('hidden'); ZN.end(); ZB.end(this);
    for (const s of ['prim', 'sec']) if (S.eq[s]) delete S.eq[s].jam; for (const g of carryGrids()) for (const e of g.items) delete e.it.jam;
    let firV = 0, firN = 0; const walk = g => { for (const e of g.items) { delete e.it.hidden; if (e.it.fir) { firV += itemValue(e.it); firN++; } if (e.it.g) walk(e.it.g); } };
    for (const g of carryGrids()) walk(g); for (const s in S.eq) if (S.eq[s] && S.eq[s].fir) { firV += itemValue(S.eq[s]); firN++; }
    let title, cls; const kitRun = !!S.kitBak;
    if (kind === 'extract') { title = 'Sobreviveu'; cls = 'good'; QOL.vib([40, 50, 40]); if (kitRun) msg = (msg ? msg + ' ' : '') + 'O que você trouxe ficou no porta-malas do UAZ.'; }
    else {
      const rule = S.diff.death || 'pouch', keep = rule === 'equip' ? ['hat', 'helm', 'mask', 'coat', 'armor', 'gloves', 'boots', 'prim', 'sec', 'melee'] : rule === 'clothes' ? [...CLOTH_SLOTS] : [];
      const sg = safeGrid(), safe = sg ? sg.items.map(e => e.it) : []; if (sg) sg.items = []; // bolsos seguros voltam com você
      UAZ.insureLoss(keep);
      for (const s in S.eq) if (!keep.includes(s)) S.eq[s] = null; S.pockets.items = [];
      let saved = 0; for (const it of safe) { delete it.ins; delete it.jam; if (!gridAdd(S.stash, it)) saved++; }
      this.lostText = kitRun ? 'kit de saqueador perdido (o seu equipamento ficou no abrigo)' : { pouch: 'perdido (ficam os bolsos seguros)', clothes: 'perdido (ficam as roupas e os bolsos seguros)', equip: 'bagagem perdida (fica o que estava vestido, as armas e os bolsos seguros)' }[rule] + (saved ? ` · ${saved} item(ns) dos bolsos seguros no depósito` : '') + (UAZ.insBack ? ` · seguro: ${UAZ.insBack} item(ns) voltam em 24 h` : '');
      title = kind === 'mia' ? 'Desaparecido' : 'Morto em ação'; cls = 'bad'; S.hp = maxHp() * .35; S.w = newWounds();
      if (kind === 'mia') S.stats.mia++; else S.stats.deaths++;
    }
    UAZ.afterRaid(kind);
    S.hp = Math.max(1, S.hp); const raidMin = S.clock - this.clock0; SV.advance(this.trip || TRAVEL_MIN, { travel: true });
    const xpT = Object.values(this.xp).reduce((a, b) => a + b, 0), m = Math.floor(this.t / 60), s = Math.floor(this.t % 60);
    $('#sum-body').innerHTML = `<div class="big ${cls}">${title}</div><p class="mut">${MAPS[this.map].n} · ${this.night ? 'noite' : 'dia'} · ${this.wx.n.toLowerCase()}${this.cond ? ' · ' + CONDS[this.cond].n.toLowerCase() : ''} · ${m} min ${String(s).padStart(2, '0')} s · na zona ${SV.dur(raidMin)} · de volta: ${SV.stamp()}</p>${msg ? `<p>${esc(msg)}</p>` : ''}
      <div class="sumgrid"><div class="stat"><span>Cinzentos abatidos</span><b>${this.kills}</b></div><div class="stat"><span>Contêineres vasculhados</span><b>${this.searchedN}</b></div>${this.hunted ? `<div class="stat"><span>Animais abatidos</span><b>${this.hunted}</b></div>` : ''}
      ${kind === 'extract' ? `<div class="stat"><span>Itens da zona trazidos</span><b>${firN}</b></div><div class="stat"><span>Valor estimado</span><b>${fmt(firV)} ₽</b></div>` : `<div class="stat"><span>Equipamento</span><b class="bad">${this.lostText}</b></div>`}
      ${Object.entries(this.xp).map(([k, v]) => `<div class="stat"><span>XP · ${k}</span><b>${fmt(v)}</b></div>`).join('')}<div class="stat"><span>XP total</span><b class="am">${fmt(xpT)}</b></div></div>
      <div class="mrow"><button class="pri" data-act="sumclose">Voltar ao abrigo</button></div>`;
    $('#summary').classList.remove('hidden'); $('#hud').classList.add('hidden');
    GAME.mode = 'summary'; AU.setAmb('menu'); save();
  },
  // ---------- mapa ----------
  toggleMap() {
    if (isOpen('#mapov')) { $('#mapov').classList.add('hidden'); return; }
    if (!findCarry(it => I[it.k].map === this.map)) { toast(`Você não tem o mapa de ${MAPS[this.map].n}.`); AU.play('deny'); return; }
    if (!this.mapC) {
      const Wd = this.Wd, k = 4, { c, x } = mk(Wd.W * k, Wd.H * k), col = { [G.GRASS]: '#3a4430', [G.DIRT]: '#5a4a33', [G.ROAD]: '#56574f', [G.GRAVEL]: '#66625a', [G.WATER]: '#1f2e33', [G.MUD]: '#3a3226', [G.FIELD]: '#6a6036', [G.RAIL]: '#4a4138', [G.SAND]: '#6b5e44', [G.ICE]: '#8fa6b0' };
      if (Wd.season === 'inverno') Object.assign(col, { [G.GRASS]: '#b4bdc2', [G.DIRT]: '#a7aeb2', [G.FIELD]: '#bfc6c9', [G.MUD]: '#9aa1a5', [G.SAND]: '#b9bfc1', [G.ROAD]: '#6e716d', [G.GRAVEL]: '#8a8c88' });
      for (let y = 0; y < Wd.H; y++) for (let xx = 0; xx < Wd.W; xx++) { const i = Wd.idx(xx, y); x.fillStyle = Wd.wall[i] ? '#1c1d1a' : Wd.bld[i] >= 0 ? '#7a705c' : col[Wd.g[i]] || '#3a4430'; x.fillRect(xx * k, y * k, k, k); }
      x.fillStyle = 'rgba(20,34,18,.55)'; for (const o of Wd.objs) if (o.tree) x.fillRect(o.x / T * k - 1, o.y / T * k - 2, 3, 3);
      for (const f of Wd.fen) { x.fillStyle = f.kind === 'conc' ? '#8a8c86' : '#5a5246'; x.fillRect(f.tx * k, f.ty * k + 1, k, 2); }
      this.mapC = c;
    }
    $('#mapov').classList.remove('hidden'); this.drawMap();
  },
  drawMap() {
    const mc = $('#mapc'), Wd = this.Wd, k = 4, sc = 2; mc.width = Wd.W * k * sc; mc.height = Wd.H * k * sc; const x = mc.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(this.mapC, 0, 0, mc.width, mc.height); x.font = '600 13px sans-serif'; x.textAlign = 'center';
    for (const ex of this.exits) { const X = ex.x / T * k * sc, Y = ex.y / T * k * sc, W = ex.w / T * k * sc, H = ex.h / T * k * sc; x.fillStyle = 'rgba(120,220,100,.35)'; x.fillRect(X, Y, W, H); x.strokeStyle = '#8fe07a'; x.strokeRect(X, Y, W, H); const tw = x.measureText(ex.n).width / 2 + 4, ly = Y < 30 ? Y + H + 16 : Y - 6; x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,.75)'; x.strokeText(ex.n, clamp(X + W / 2, tw, mc.width - tw), clamp(ly, 14, mc.height - 6)); x.fillStyle = '#d8ffc8'; x.fillText(ex.n, clamp(X + W / 2, tw, mc.width - tw), clamp(ly, 14, mc.height - 6)); }
    if ((S.mods.radio || 0) >= 2) for (const n of Wd.nests) { x.fillStyle = '#b28cf0'; x.beginPath(); x.arc(n.x / T * k * sc, n.y / T * k * sc, 6, 0, TAU); x.fill(); }
    ZN.drawMap(this, x, k, sc);
    x.font = '600 12px sans-serif';
    for (const z of Wd.zones) { const tw = x.measureText(z.name).width / 2 + 4, zx = clamp((z.x + z.w / 2) / T * k * sc, tw, mc.width - tw), zy = clamp((z.y + z.h / 2) / T * k * sc, 14, mc.height - 24); x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,.7)'; x.strokeText(z.name, zx, zy); x.fillStyle = 'rgba(240,230,200,.85)'; x.fillText(z.name, zx, zy); }
    const P = this.P; x.fillStyle = '#ffdf6a'; x.beginPath(); x.arc(P.x / T * k * sc, P.y / T * k * sc, 5, 0, TAU); x.fill(); x.strokeStyle = '#000'; x.lineWidth = 2; x.stroke();
  },
  // ---------- HUD ----------
  hud() {
    const P = this.P, mh = maxHp(), it = this.weapon(), d = it && I[it.k];
    const tm = Math.max(0, this.timeLeft), el = $('#h-timer'); el.textContent = `${String(Math.floor(tm / 60)).padStart(2, '0')}:${String(Math.floor(tm % 60)).padStart(2, '0')}`; el.classList.toggle('low', tm < 120);
    const ex = $('#h-exits'); ex.style.opacity = this.showExits > 0 || kd('KeyO') ? 1 : 0;
    ex.innerHTML = '<div class="mut" style="font-size:11px">SAÍDAS (O)</div>' + this.exits.map(e => `<div>${e.n}${e.key ? ` <span class="${hasKey(e.key) ? 'good' : 'bad'}">· chave</span>` : ''}${e.pay ? ` <span class="am">· ${fmt(e.pay)} ₽</span>` : ''}</div>`).join('');
    const bar = (s, v) => { $(`#h-vit .${s} i`).style.width = clamp(v * 100, 0, 100) + '%'; };
    bar('hp', S.hp / mh); bar('st', P.stam / maxStam());
    $('#h-vit .hp span').textContent = `Vida ${Math.ceil(S.hp)}`;
    const sh = SV.chipsHTML(true) + (P.crouch ? '<span>Agachado</span>' : '') + (P.light ? `<span>Lanterna${this.flick > 0 ? ' (falhando)' : ''}</span>` : '');
    if (this.chipsH !== sh) { this.chipsH = sh; $('#h-status').innerHTML = sh; }
    const ck = `${SV.stamp()} · ${Math.round(ZN.airNow(this.Wd.inside(P.x, P.y) >= 0))} °C · ${this.wx.n}${this.cond ? ' · ' + CONDS[this.cond].n : ''}`; if ($('#h-clock').textContent !== ck) $('#h-clock').textContent = ck;
    ZN.hud(this);
    $('#h-wn').textContent = d ? d.n : 'Mãos vazias';
    if (d && d.wp) {
      const wp = d.wp, more = wp.internal ? `+${GUN.avail(carryGrids(), wp.cal)} soltas` : `+${this.magCands(it).length} pente(s)`;
      const st = it.jam ? '<span class="bad">TRAVADA · B</span>' : !wp.internal && !it.mag ? '<span class="bad">sem pente</span>' : P.chkShow > 0 ? `${GUN.rounds(it)}<small> / ${GUN.cap(it)}</small>` : `<span class="appx">${GUN.approx(it)}</span>`;
      $('#h-ammo').innerHTML = `${st}<small> · ${more}</small>`;
    } else $('#h-ammo').innerHTML = '<small>corpo a corpo</small>';
    const qh = Array.from({ length: quickN() }, (_, i) => { const q = S.eq['q' + i]; return `<span class="qs${q ? '' : ' e'}"><b>${i + 4}</b>${q ? `<img src="${INV.iconURL(I[q.k].ic)}" class="${I[q.k].ic.startsWith('p:') ? 'pix' : ''}"${I[q.k].tint ? ` style="filter:${I[q.k].tint}"` : ''}>${q.n > 1 ? `<i>${q.n}</i>` : ''}` : ''}</span>`; }).join('');
    if (qh !== this.qhC) { this.qhC = qh; $('#h-quick').innerHTML = qh; }
    const bd = SV.band(carryWeight() / carryCap()); $('#h-wt').innerHTML = `<span class="w${bd}">${carryWeight().toFixed(1)} / ${carryCap()} kg · ${SV.BAND[bd][0].toLowerCase()}</span>${carryCount('f1') ? ` · granadas ${carryCount('f1')}` : ''}`;
    const pr = $('#h-prog');
    const fh = P.fill && GUN.holder(P.fill.tgt);
    if (P.use || P.reload > 0 || P.unjam > 0 || P.chk > 0 || fh) {
      pr.classList.remove('hidden');
      const f = P.use ? 1 - P.use.t / P.use.max : P.unjam > 0 ? 1 - P.unjam / P.unjamMax : P.chk > 0 ? 1 - P.chk / P.chkMax : P.reload > 0 ? (P.rl && P.rl.kind === 'int' ? GUN.rounds(it) / GUN.cap(it) : 1 - P.reload / P.reloadMax) : fh.o.rd.length / fh.cap;
      pr.querySelector('i').style.width = clamp(f * 100, 0, 100) + '%';
      pr.querySelector('span').textContent = P.use ? P.use.name : P.unjam > 0 ? 'Desengasgando…' : P.chk > 0 ? 'Conferindo a munição…' : P.reload > 0 ? (P.rl && P.rl.kind === 'int' ? `Carregando ${GUN.rounds(it)}/${GUN.cap(it)}` : P.rl && P.rl.quick ? 'Recarga rápida…' : 'Trocando o pente…') : `Enchendo ${I[fh.o.k].n} ${fh.o.rd.length}/${fh.cap}`;
    }
    else pr.classList.add('hidden');
    const xe = $('#h-extract');
    if (this.inEx) { xe.classList.remove('hidden'); const e = this.inEx; xe.innerHTML = e.key && !hasKey(e.key) ? `<span class="bad">${e.n}: precisa de ${keyName(e.key)}</span>` : e.pay && !e.paid ? `<span class="am">${e.n}: pague ${fmt(e.pay)} ₽ (E)</span>` : `${e.n}<br>Extraindo… ${Math.max(0, 7 - this.extractT).toFixed(1)} s`; }
    else xe.classList.add('hidden');
    if (isOpen('#mapov')) this.drawMap();
  },
  // ---------- desenho ----------
  draw() {
    const Wd = this.Wd, P = this.P; if (!Wd) return;
    const cam = { x: this.cam.x + (Math.random() - .5) * this.shake + (P.psi > 0 ? Math.sin(this.t * 2.3) * 3 * P.psi : 0), y: this.cam.y + (Math.random() - .5) * this.shake };
    const ox = -Math.floor(cam.x), oy = -Math.floor(cam.y), ents = [], inB = Wd.inside(P.x, P.y);
    ZN.ents(this, ents);
    for (const c of this.conts) if (c.corpse) ents.push({ y: c.y - 6, draw: g => { const F = grayFrame(c.corpse.type, 0, 0, false); g.save(); g.translate(Math.round(c.x), Math.round(c.y - 4)); g.rotate(c.corpse.rot); g.drawImage(F.c, -F.ox + 4, -F.oy + 6); g.restore(); } });
    for (const f of this.fires) ents.push({ y: f.y, draw: g => SV.drawFire(g, f, this.t) });
    for (const gi of this.ground) ents.push({ y: gi.y - 2, draw: g => { const ic = groundIcon(gi.it); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(gi.x - ic.width / 2 + 1, gi.y - 2, ic.width - 2, 3); g.drawImage(ic, Math.round(gi.x - ic.width / 2), Math.round(gi.y - ic.height)); if (this.near && this.near.g === gi) { g.fillStyle = `rgba(255,230,150,${.5 + Math.sin(this.t * 8) * .3})`; g.fillRect(Math.round(gi.x) - 1, Math.round(gi.y - ic.height - 5), 2, 2); } } });
    for (const e of this.foes) if (e.va > .03) ents.push({ y: e.y, draw: g => { g.globalAlpha = e.va; drawGray(g, e.x, e.y, { type: e.type, face: e.face, moving: e.moving, phase: e.phase, t: e.t, seed: e.seed, charge: e.charge, hurt: e.hurt }); g.globalAlpha = 1; } });
    if (!this.dying) {
      const it = this.weapon(), gk = P.swing > 0 && P.swingK ? P.swingK : gunKind(it), sw = P.swing > 0 ? Math.sin((1 - P.swing / .25) * Math.PI) * 1.6 - .8 : 0;
      ents.push({ y: P.y, draw: g => {
        drawHuman(g, P.x, P.y, { ...playerLook(), aim: P.aim, moving: P.moving, phase: P.phase, crouch: P.crouch, gun: P.use ? null : gk, swing: sw, hurt: P.hurt });
        if (this.gt === G.WATER) { g.fillStyle = 'rgba(38,58,66,.78)'; g.fillRect(Math.round(P.x) - 8, Math.round(P.y) - 7, 16, 8); g.strokeStyle = `rgba(170,200,210,${.45 + Math.sin(this.t * 5) * .15})`; g.lineWidth = 1; g.beginPath(); g.ellipse(P.x, P.y - 6, 9 + Math.sin(this.t * 3) * 1.5, 3, 0, 0, TAU); g.stroke(); }
      } });
    } else ents.push({ y: P.y, draw: g => { const F = humanFrame(playerLook(), 0, 0, false); g.save(); g.translate(Math.round(P.x), Math.round(P.y - 4)); g.rotate(Math.PI / 2 * Math.min(1, (1.6 - this.dying) * 2)); g.drawImage(F.c, -F.ox, -F.oy + 6); g.restore(); } });
    drawWorld(Wd, cam, ents, { player: P, underlay: g => { ZN.drawTracks(this, g); for (const d of this.decals) { g.globalAlpha = d.a; g.fillStyle = d.col; g.beginPath(); g.ellipse(d.x, d.y, d.r * d.rx, d.r * .6, 0, 0, TAU); g.fill(); } g.globalAlpha = 1; } });
    // efeitos no mundo
    const g = bx; g.setTransform(1, 0, 0, 1, ox, oy);
    for (const p of this.proj) if (p.k === 'gren') { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(p.x - 2, p.y - 1, 4, 2); g.fillStyle = '#3f4a33'; g.fillRect(p.x - 2, p.y - 3 - p.z, 4, 4); if ((p.t * 6 | 0) % 2) { g.fillStyle = '#ff5a3a'; g.fillRect(p.x, p.y - 4 - p.z, 1, 1); } }
    ZB.drawWorld(this, g);
    for (const p of this.parts) if (!p.glow) { g.fillStyle = p.col; g.fillRect(Math.round(p.x), Math.round(p.y - (p.z || 0)), p.s, p.s); if (p.z === 0 && GRAY_BLOOD.includes(p.col) && Math.random() < .02) this.decal(p.x, p.y, 1.5, p.col, .6); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    // luz e visão
    this.vis = visPoly(Wd, P.x, P.y - 8, 640);
    const night = this.night, px = P.x + ox, py = P.y - 10 + oy;
    lightReset(night ? 'rgba(3,5,10,.94)' : 'rgba(9,11,13,.6)');
    lx.save(); lx.beginPath(); const V = this.vis; for (let i = 0; i < V.length; i += 2) { const x = V[i] + ox, y = V[i + 1] + oy; i ? lx.lineTo(x, y) : lx.moveTo(x, y); } lx.closePath(); lx.clip();
    lx.fillStyle = `rgba(0,0,0,${night ? .2 : .45})`; lx.fillRect(0, 0, VW, VH);
    const cone = (len, half, a0) => { const gr = lx.createRadialGradient(px, py, 0, px, py, len); gr.addColorStop(0, `rgba(0,0,0,${a0})`); gr.addColorStop(.75, `rgba(0,0,0,${a0 * .9})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); lx.fillStyle = gr; lx.beginPath(); lx.moveTo(px, py); lx.arc(px, py, len, P.aim - half, P.aim + half); lx.closePath(); lx.fill(); };
    const [cl, ch] = this.visCone();
    if (!night) { cone(cl + 20, ch, 1); cone(cl + 20, ch + .12, .5); lightHole(px, py, 100, 1, .5); }
    else { lightHole(px, py, 90, .75, .3); if (P.light && !(this.flick > 0)) { cone(cl + 10, ch, 1); cone(cl + 10, ch + .13, .5); } }
    if (this.muzzle > 0) lightHole(px, py, 200, .9 * Math.min(1, this.muzzle / .07));
    for (const f of this.fires) { const fl = .85 + Math.sin(this.t * 13 + f.x) * .08 + Math.sin(this.t * 31) * .05, big = f.kind === 'fogueira'; lightHole(f.x + ox, f.y - 4 + oy, (big ? 130 : 60) * fl, (night ? .95 : .5) * clamp(f.t / 10, .3, 1), .1); }
    for (const f of this.fx) if (f.k === 'boom') lightHole(f.x + ox, f.y + oy, 260, f.t / .45);
    lx.restore();
    bx.drawImage(lightC, 0, 0);
    // telhados por cima da escuridão
    bx.filter = night ? 'brightness(.3)' : 'brightness(.85)'; drawRoofs(Wd, cam, inB); bx.filter = 'none';
    // brilhos aditivos
    g.setTransform(1, 0, 0, 1, ox, oy); g.globalCompositeOperation = 'lighter';
    for (const f of this.fx) {
      if (f.k === 'tr') { g.strokeStyle = `rgba(255,225,160,${f.t * 9})`; g.lineWidth = 1; g.beginPath(); g.moveTo(f.x0, f.y0); g.lineTo(f.x1, f.y1); g.stroke(); }
      else if (f.k === 'mf') { glow(f.x + ox, f.y + oy, 22, 'rgba(255,200,110,A)', .9); g.fillStyle = '#fff3c8'; g.fillRect(f.x - 1, f.y - 1, 3, 3); }
      else if (f.k === 'boom') { const r = (1 - f.t / .45) * 90; glow(f.x + ox, f.y + oy, r + 20, 'rgba(255,170,70,A)', f.t * 2); }
    }
    if (this.ws && this.ws.laser && !this.dying && !P.sprint && !P.use) { const wpn = this.weapon(), cls = I[wpn.k].wp.cls, [mx, my] = muzzlePos(P.x, P.y, P.aim, cls, P.crouch), r = Wd.ray(mx, my, P.aim, this.ws.range), x1 = mx + Math.cos(P.aim) * r.d, y1 = my + Math.sin(P.aim) * r.d; g.strokeStyle = `rgba(255,40,30,${night ? .5 : .28})`; g.lineWidth = 1; g.beginPath(); g.moveTo(mx, my); g.lineTo(x1, y1); g.stroke(); glow(x1 + ox, y1 + oy, 5, 'rgba(255,60,40,A)', .9); }
    for (const f of this.fires) if (Wd.los(P.x, P.y - 8, f.x, f.y - 4)) glow(f.x + ox, f.y - 5 + oy, f.kind === 'fogueira' ? 46 : 22, 'rgba(255,150,60,A)', (night ? .32 : .16) * (.9 + Math.sin(this.t * 13 + f.x) * .1));
    for (const p of this.proj) if (p.k === 'psi') { glow(p.x + ox, p.y + oy, 18, 'rgba(180,140,255,A)', .7); g.fillStyle = '#efe4ff'; g.fillRect(p.x - 1, p.y - 1, 3, 3); }
    for (const p of this.parts) if (p.glow) { g.fillStyle = p.col; g.globalAlpha = clamp(p.t * 3, 0, 1); g.fillRect(Math.round(p.x), Math.round(p.y - (p.z || 0)), p.s, p.s); g.globalAlpha = 1; }
    for (const e of this.foes) if (e.charge > 0 && (e.va > .1 || night)) { const losP = dist(e.x, e.y, P.x, P.y) < 360 && Wd.los(e.x, e.y - 14, P.x, P.y - 8); if (losP) glow(e.x + ox, e.y - 17 + oy, 16, 'rgba(190,150,255,A)', .5 + Math.sin(this.t * 30) * .15); }
    ZB.drawGlow(this, g, ox, oy);
    if (night) for (const n of Wd.nests) if (dist(n.x, n.y, P.x, P.y) < 500) glow(n.x + ox, n.y - 8 + oy, 40, 'rgba(160,120,240,A)', .12 + Math.sin(this.t * 2) * .04);
    g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0);
    // zonas de extração
    for (const ex of this.exits) {
      const X = ex.x + ox, Y = ex.y + oy; if (X > VW + 20 || Y > VH + 20 || X + ex.w < -20 || Y + ex.h < -20) continue;
      bx.strokeStyle = `rgba(140,230,120,${.35 + Math.sin(this.t * 3) * .15})`; bx.setLineDash([4, 4]); bx.strokeRect(X + .5, Y + .5, ex.w - 1, ex.h - 1); bx.setLineDash([]);
      bx.fillStyle = 'rgba(140,230,120,.07)'; bx.fillRect(X, Y, ex.w, ex.h);
    }
    ZN.drawWeather(this, cam);
    // vinhetas
    const vg = (col, a) => { const gr = bx.createRadialGradient(VW / 2, VH / 2, VH * .35, VW / 2, VH / 2, VW * .7); gr.addColorStop(0, col.replace('A', 0)); gr.addColorStop(1, col.replace('A', a)); bx.fillStyle = gr; bx.fillRect(0, 0, VW, VH); };
    if (this.red > 0) vg('rgba(160,20,10,A)', this.red * .7);
    if (S.hp < maxHp() * .3) vg('rgba(120,0,0,A)', .35 + Math.sin(this.t * 6) * .1);
    if (P.psi > 0) vg('rgba(120,70,200,A)', Math.min(.6, P.psi * .3));
    if (S.heat < 35) vg('rgba(200,225,245,A)', (35 - S.heat) / 35 * .45 + Math.sin(this.t * 9) * .03);
    ZB.drawVignette(this, vg);
    if (S.fat > 85) { const c = (this.t % 9) / 9; if (c > .9) { bx.fillStyle = `rgba(0,0,0,${Math.sin((c - .9) / .1 * Math.PI) * .75})`; bx.fillRect(0, 0, VW, VH); } }
    if (this.dying) { bx.fillStyle = `rgba(0,0,0,${clamp(1 - this.dying / 1.6, 0, 1) * .9})`; bx.fillRect(0, 0, VW, VH); }
    blit();
    // sobreposições nítidas
    if (!uiOpen() && !this.dying && !this.done && GAME.mode === 'raid') {
      for (const ex of this.exits) { const sx = (ex.x + ex.w / 2 + ox) * SC, sy = (ex.y + ox * 0 + oy) * SC; if (sx > 0 && sx < cvs.width && sy > 0 && sy < cvs.height) label(ex.n, sx, sy - 4 * DPR, '#bde39a', 11); }
      if ((S.mods.radio || 0) >= 1) for (const ex of this.exits) {
        const cx = ex.x + ex.w / 2, cy = ex.y + ex.h / 2, sx = (cx + ox) * SC, sy = (cy + oy) * SC; if (sx > 0 && sx < cvs.width && sy > 0 && sy < cvs.height) continue;
        const a = Math.atan2(cy - P.y, cx - P.x), cs = Math.cos(a), sn = Math.sin(a), hwx = cvs.width / 2 - 90 * DPR, hwy = cvs.height / 2 - 120 * DPR;
        const k = Math.min(Math.abs(cs) > 1e-3 ? hwx / Math.abs(cs) : 1e9, Math.abs(sn) > 1e-3 ? hwy / Math.abs(sn) : 1e9), hx = cvs.width / 2 + cs * k, hy = cvs.height / 2 + sn * k;
        ctx.save(); ctx.translate(hx, hy); ctx.rotate(a); ctx.fillStyle = 'rgba(140,230,120,.8)'; ctx.beginPath(); ctx.moveTo(10 * DPR, 0); ctx.lineTo(-6 * DPR, -6 * DPR); ctx.lineTo(-6 * DPR, 6 * DPR); ctx.fill(); ctx.restore();
        label(`${ex.n} ${Math.round(dist(P.x, P.y, cx, cy) / T * 1.5)} m`, hx, hy - 10 * DPR, '#bde39a', 10);
      }
      ZB.drawOverlay(this, ox, oy); QOL.drawHits(this, ox, oy);
      // mira
      const it = this.weapon(), wp = it && I[it.k].wp;
      if (wp) {
        const spread = GUN.spreadNow(it, P);
        const dd = dist(P.x, P.y, M.wx, M.wy), r = Math.max(4, Math.tan(spread * Math.PI / 360) * dd) * SC;
        ctx.strokeStyle = this.hitMark > 0 ? 'rgba(255,120,90,.95)' : 'rgba(230,225,200,.75)'; ctx.lineWidth = 1.5 * DPR;
        for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) { ctx.beginPath(); ctx.moveTo(M.x + Math.cos(a) * r, M.y + Math.sin(a) * r); ctx.lineTo(M.x + Math.cos(a) * (r + 6 * DPR), M.y + Math.sin(a) * (r + 6 * DPR)); ctx.stroke(); }
        ctx.fillStyle = 'rgba(230,225,200,.9)'; ctx.fillRect(M.x - DPR, M.y - DPR, 2 * DPR, 2 * DPR);
      } else { ctx.strokeStyle = 'rgba(230,225,200,.6)'; ctx.lineWidth = 1.5 * DPR; ctx.beginPath(); ctx.arc(M.x, M.y, 5 * DPR, 0, TAU); ctx.stroke(); }
      this.hitMark = Math.max(0, (this.hitMark || 0) - 1 / 60);
    }
  },
};
