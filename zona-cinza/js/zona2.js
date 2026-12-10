'use strict';
// ============ ZONA CINZA — Etapa 4B: pilhas e aparelhos, contaminação, distorções e fragmentos, estresse, arrombamento, desmontagem e laboratório ============
// Tudo o que pesa no corpo (contaminação e estresse) existe só na zona: zera ao voltar ao abrigo. O abrigo só cuida dos itens.

const FR_KEYS = ['fr_veu', 'fr_lastro', 'fr_tepida', 'fr_sutura', 'fr_eco', 'fr_ancora', 'fr_redoma', 'fr_pulso'];
const PICK_OK = ['armario', 'caixa', 'ferramentas', 'militar', 'eletronica', 'deposito', 'medico'];
const FX0 = { sight: 1, stam: 1, cap: 0, cold: 1, warm: 0, thirst: 1, food: 1, regen: 0, ctAdd: 0, noise: 1, strMul: 1, sway: 1, spd: 1, psi: 1, hp: 0 };

const ZB = {
  // ---------- pilhas e aparelhos ----------
  cellE(c) { return c ? c.e ?? 100 : 0; },
  powered(it) { return !!(it && it.bat && this.cellE(it.bat) > 0); },
  carried(fn) { const L = []; for (const it of quickItems()) if (fn(it)) L.push(it); for (const g of carryGrids()) for (const e of g.items) if (fn(e.it)) L.push(e.it); return L; },
  devs(test) { return this.carried(it => { const d = I[it.k].dev; return !!d && test(d, it); }); },
  light() { const L = this.devs(d => d.light); return L.find(it => this.powered(it)) || L[0] || null; },
  dosi() { return this.devs(d => d.n === 'dosímetro').find(it => this.powered(it)) || null; },
  radio() { return this.devs(d => d.n === 'rádio').find(it => this.powered(it)) || null; },
  detector() { return this.devs(d => d.det).filter(it => this.powered(it)).sort((a, b) => I[b.k].dev.det - I[a.k].dev.det)[0] || null; },
  lightWhy() { const L = this.light(); return L ? 'A lanterna está sem pilha. Arraste uma pilha sobre ela.' : 'Você não tem lanterna (de mão ou presa à arma).'; },
  drain(it, dt, mul = 1) {
    const b = it.bat; if (!b || this.cellE(b) <= 0) return;
    b.e = Math.max(0, this.cellE(b) - I[it.k].dev.drain * dt * mul * (1 - skl('eletro') * .02) * (S.wet > 40 ? 1.2 : 1));
    gainSk('eletro', .004 * dt);
    if (b.e <= 0) { toast(`A pilha do ${I[it.k].dev.n} acabou.`, 'bad'); AU.play('click', .5); }
  },
  // grades onde procurar pilhas soltas (na base inclui o depósito)
  cellGrids() { return GAME.mode === 'base' ? [...carryGrids(), S.stash] : carryGrids(); },
  bestCell(dev) {
    let best = null;
    for (const g of this.cellGrids()) for (const e of g.items) if (I[e.it.k].bat && this.cellE(e.it) > 0 && (!best || this.cellE(e.it) > this.cellE(best.it))) best = { g, it: e.it, e };
    if (!best) return null; if (dev.bat && this.cellE(dev.bat) >= this.cellE(best.it) - .5) return null;
    return best.it;
  },
  give(it) { if (INV.place(it)) return true; if (GAME.mode === 'raid' && RAID.P) { RAID.ground.push({ x: RAID.P.x + rnd(-10, 10), y: RAID.P.y + rnd(-4, 10), it }); toast(`${I[it.k].n} foi para o chão.`); return true; } if (!gridAdd(S.stash, it)) return true; toast('Sem espaço: perdido.', 'bad'); return false; },
  swapCell(dev, cell, g, e) {
    const old = dev.bat; if (g) gridRemove(g, cell); dev.bat = cell; cell.r = 0;
    if (old) { if (g && e && fits(g, e.x, e.y, 1, 1, null)) { old.r = 0; g.items.push({ it: old, x: e.x, y: e.y }); } else this.give(old); }
    gainSk('eletro', 1); AU.play('click');
  },
  batIn(dev) { const c = this.bestCell(dev); if (!c) return; for (const g of this.cellGrids()) { const e = g.items.find(x => x.it === c); if (e) { this.swapCell(dev, c, g, e); toast(`${I[dev.k].n}: pilha trocada (${Math.round(this.cellE(c))}%).`); return; } } },
  batOut(dev) { const b = dev.bat; if (!b) return; dev.bat = null; if (!this.give(b)) dev.bat = b; else AU.play('click'); },
  // arrastar uma pilha sobre o aparelho
  combine(f, tgt) {
    const d = I[f.it.k], td = I[tgt.k];
    if (d.bat && td.dev) { if (f.slot) return false; this.swapCell(tgt, f.it, f.g, f.e || (f.g && f.g.items.find(x => x.it === f.it))); toast(`${td.n}: pilha colocada (${Math.round(this.cellE(f.it))}%).`); return true; }
    return null;
  },

  // ---------- fragmentos presos no cinto ----------
  fx() {
    const b = S.eq && S.eq.belt; if (!b || !b.g || !b.g.items.length) return FX0;
    const m = { ...FX0 };
    for (const e of b.g.items) switch (e.it.k === 'frag_x' ? e.it.ft : e.it.k) {
      case 'fr_veu': m.sight *= .7; m.stam *= .85; break;
      case 'fr_lastro': m.cap += 8; m.cold *= 1.25; break;
      case 'fr_tepida': m.warm += 6; m.thirst *= 1.4; break;
      case 'fr_sutura': m.regen += .2; m.ctAdd += .03; break;
      case 'fr_eco': m.noise *= .7; m.strMul *= 1.3; break;
      case 'fr_ancora': m.sway *= .6; m.spd *= .92; break;
      case 'fr_redoma': m.psi *= .65; m.hp -= 10; break;
      case 'fr_pulso': m.stam *= 1.25; m.food *= 1.3; break;
    }
    return m;
  },
  mkFrag(fir = true) { const it = mkItem('frag_x', 1, fir); it.ft = pick(FR_KEYS); return it; },

  // ---------- zona: início ----------
  start(R) {
    const Wd = R.Wd, P = R.P; R.dz = []; R.frags = []; R.ghosts = []; R.flick = 0; R.det = null;
    this.beepT = 0; this.clickT = 0; this.ghostT = rnd(8, 16); this.falseT = rnd(6, 12); this.bleedT = rnd(30, 60); this.emitT = 0; this.emit = 0; this.ctSrc = 0; this.humV = 0; this.zoneIn = false;
    S.ct = 0; S.str = 0;
    const n = rint(4, 6) + (R.cond === 'tempestade' ? 2 : 0);
    for (let tries = 0; tries < 900 && R.dz.length < n; tries++) { const z = this.spot(R, 500, tries); if (z) { R.dz.push(z); this.seed(R, z, chance(.5) ? 1 : 2); } }
    if (R.cond === 'tempestade') for (const z of R.dz) if (chance(.5)) this.seed(R, z, 1);
  },
  // ponto ao ar livre para uma distorção: metade perto das colmeias
  spot(R, minP, tries) {
    const Wd = R.Wd, P = R.P, ns = Wd.nests;
    let x, y;
    if (ns.length && chance(.55)) { const nb = pick(ns), a = rnd(TAU), r = rnd(160, 420); x = nb.x + Math.cos(a) * r; y = nb.y + Math.sin(a) * r; }
    else { x = rint(3, Wd.W - 4) * T + 16; y = rint(3, Wd.H - 4) * T + 16; }
    const tx = Math.floor(x / T), ty = Math.floor(y / T); if (!Wd.inb(tx, ty)) return null; const k = Wd.idx(tx, ty);
    if (Wd.solid[k] || Wd.bld[k] >= 0 || R.block[k] || dist(x, y, P.x, P.y) < minP) return null;
    if (R.dz.some(z => dist(z.x, z.y, x, y) < 320)) return null;
    if (R.exits.some(e => x > e.x - 80 && x < e.x + e.w + 80 && y > e.y - 80 && y < e.y + e.h + 80)) return null;
    return { x, y, r: rnd(70, 105), ph: rnd(TAU), seed: rnd(100) };
  },
  seed(R, z, n) {
    const Wd = R.Wd;
    for (let i = 0, t = 0; i < n && t < 60; t++) {
      const a = rnd(TAU), r = rnd(.15, .9) * z.r, x = z.x + Math.cos(a) * r, y = z.y + Math.sin(a) * r, tx = Math.floor(x / T), ty = Math.floor(y / T);
      if (!Wd.inb(tx, ty) || Wd.solid[Wd.idx(tx, ty)] || R.block[Wd.idx(tx, ty)]) continue;
      R.frags.push({ x, y, z, it: this.mkFrag() }); i++;
    }
  },
  // depois da tempestade: metade das distorções muda de lugar e surgem fragmentos novos
  afterStorm(R) {
    let moved = 0;
    for (const z of R.dz) {
      if (chance(.5)) { for (let t = 0; t < 200; t++) { const nz = this.spot(R, 300, t); if (!nz) continue; const old = R.frags.filter(f => f.z === z); R.frags = R.frags.filter(f => f.z !== z); Object.assign(z, nz); this.seed(R, z, Math.max(1, old.length)); moved++; break; } }
      this.seed(R, z, 1);
    }
    return moved;
  },

  // ---------- zona: tique ----------
  tick(R, dt) {
    const P = R.P, fx = this.fx(), inside = R.Wd.inside(P.x, P.y) >= 0;
    // lanterna (pisca molhada)
    R.flick = Math.max(0, R.flick - dt);
    if (P.light && !(R.ws && R.ws.light)) { const L = this.light(); if (L && this.powered(L)) { this.drain(L, dt); if (S.wet > 40 && R.flick <= 0 && chance(dt * .5 * (1 - skl('eletro') * .04))) R.flick = rnd(.08, .4); } }
    const dos = this.dosi(); if (dos) this.drain(dos, dt);
    const rad = this.radio(); if (rad) this.drain(rad, dt);
    // distorções
    let inZ = null, near = 1e9;
    for (const z of R.dz) { const d = dist(P.x, P.y, z.x, z.y); near = Math.min(near, d - z.r); if (d < z.r) inZ = z; }
    const hum = clamp(1 - Math.max(0, near) / 260, 0, 1) * .05; this.humV += (hum - this.humV) * Math.min(1, dt * 3); AU.setHum(this.humV);
    if (inZ && !R.done && !R.dying) {
      if (!this.zoneIn) { toast('O ar treme e o ouvido zumbe: você entrou numa distorção psíquica.', 'bad'); AU.play('psi', .5); }
      let m = 1 - (S.eq.mask ? I[S.eq.mask.k].psi || 0 : 0); if (hasPerk('mente')) m *= .75; m *= fx.psi;
      if (!(P.buffs.psiImm > 0)) { S.hp -= .55 * m * dt; R.lastHit = 'Uma distorção psíquica esmagou sua mente.'; }
      P.psi = Math.max(P.psi, .5);
    }
    this.zoneIn = !!inZ;
    // contaminação
    if ((this.emitT -= dt) <= 0) { this.emitT = .5; this.emit = this.emitCalc(); }
    let env = 0;
    for (const n of R.Wd.nests) { const d = dist(P.x, P.y, n.x, n.y); if (d < 170) env += .4 * (1 - d / 170); }
    for (const z of R.dz) { const d = dist(P.x, P.y, z.x, z.y); if (d < z.r) env += .45 * (1 - .5 * d / z.r); }
    if (R.storm && R.storm.st === 'wave' && !inside) env += .3;
    const mask = S.eq.mask ? I[S.eq.mask.k].psi || 0 : 0, blk = P.buffs.ctBlock > 0 ? .4 : 1;
    const gain = (env * (1 - mask) + this.emit) * blk + fx.ctAdd, ct0 = S.ct;
    S.ct = clamp(S.ct + (gain > .005 ? gain : -.02) * dt, 0, 100); this.ctSrc = env + this.emit;
    if (ct0 < 60 && S.ct >= 60) toast(dos ? 'Dosímetro: contaminação 60. O corpo começa a reagir: cistamina ou injeção.' : 'Náusea, gosto de metal na boca, vultos no canto do olho. Algo cinzento está entrando em você.', 'bad');
    if (ct0 < 85 && S.ct >= 85) toast('Contaminação grave: você está perdendo vida.', 'bad');
    if (S.ct >= 60) { S.hp -= (S.ct >= 85 ? .3 : .1) * dt; if (S.hp < 12) R.lastHit = 'A contaminação cinzenta consumiu você.';
      if ((this.bleedT -= dt) <= 0) { this.bleedT = rnd(45, 90); if (!S.w.lb && !S.w.hb) { S.w.lb = rnd(20, 40); toast('O nariz sangra: a contaminação está alta.', 'bad'); } } }
    if (dos && this.ctSrc > .02 && (this.clickT -= dt) <= 0) { this.clickT = clamp(.5 / (this.ctSrc * 5), .05, 1.2) * rnd(.6, 1.4); AU.play('click', .18); }
    if (fx.regen && S.hp > 0) S.hp = Math.min(maxHp(), S.hp + fx.regen * dt);
    if (S.hp > maxHp()) S.hp = maxHp(); // Redoma tira vida máxima
    // estresse
    this.strTick(R, dt, inZ, fx);
    // detector e fragmentos
    this.detTick(R, dt);
    // alucinações
    this.ghostTick(R, dt);
  },
  // contaminação que vem da bagagem: fragmentos e material alienígena fora da caixa blindada, itens contaminados
  emitCalc() {
    let e = 0;
    const visit = (it, sh, belt) => {
      const d = I[it.k];
      if (!sh) { if (d.frag) e += belt ? .015 : .03; else if (d.cat === 'alienígena') e += .006 * (d.st > 1 ? it.n : 1); else if (it.ct) e += .002 * (d.st > 1 ? it.n : 1); }
      if (it.g) for (const x of it.g.items) visit(x.it, sh || !!d.lead, false);
    };
    for (const g of carryGrids()) for (const x of g.items) visit(x.it, false, false);
    for (const it of quickItems()) visit(it, false, false);
    for (const [s] of SLOTS) { const it = S.eq[s]; if (!it) continue; if (it.ct) e += .003; if (s === 'belt' && it.g) for (const x of it.g.items) visit(x.it, false, true); }
    return Math.min(.15, e);
  },
  // ---------- estresse ----------
  strTick(R, dt, inZ, fx) {
    const P = R.P, h = S.hp / maxHp(); let up = 0;
    if (R.night && !P.light && !(R.fireHeat > 0)) up += R.Wd.inside(P.x, P.y) >= 0 ? .12 : .2;
    if (h < .4) up += .05 + .25 * (1 - h / .4);
    let seen = 0; for (const e of R.foes) if (e.va > .3 && dist(e.x, e.y, P.x, P.y) < 320) seen++;
    if (seen) up += .3 + .15 * Math.min(3, seen - 1);
    if (inZ) up += .4;
    if (R.storm && R.storm.st === 'wave') up += .6;
    if (S.ct >= 60) up += .1;
    up *= (1 - skl('sangue') * .03) * fx.strMul;
    const s0 = S.str;
    if (up > 0) { S.str = Math.min(100, S.str + up * dt); if (S.str > 35) gainSk('sangue', .05 * dt * (P.moving || P.cd > 0 ? 1.5 : 1)); }
    else S.str = Math.max(0, S.str - (.18 + (R.fireHeat > 0 ? .5 : 0) + (R.night ? 0 : .06)) * (1 + skl('sangue') * .04) * dt);
    if (s0 < 70 && S.str >= 70) toast('As mãos tremem e o coração dispara. Fumar, samogon ou fogo acalmam.', 'bad');
    if (S.str > 80 && (this.heartT = (this.heartT || 0) - dt) <= 0) { this.heartT = 1.1; AU.play('heart', .35); }
    if (S.str > 70 && (this.falseT -= dt) <= 0) { this.falseT = rnd(6, 14); AU.play(pick(['gray', 'step', 'growl', 'grayalert', 'stepwood']), rnd(.2, .45), rnd(-1, 1)); }
  },
  onHurt(dmg, kind) { S.str = Math.min(100, (S.str || 0) + (kind === 'psi' ? 10 : dmg * .7) * (1 - skl('sangue') * .03)); },
  swayAdd() { return GAME.mode === 'raid' && S.str > 50 ? .02 + (S.str - 50) / 50 * .05 : 0; },
  spreadMul() { return GAME.mode === 'raid' && S.str > 50 ? 1 + (S.str - 50) / 250 : 1; },
  coneMul() { return S.str > 85 ? .85 : 1; },
  // ---------- detector ----------
  detTick(R, dt) {
    const P = R.P, D = this.detector(); R.det = null;
    if (!D) return;
    this.drain(D, dt);
    const lv = I[D.k].dev.det, rv = [0, 48, 64, 96][lv], range = 380;
    let best = null, bd = 1e9; for (const f of R.frags) { const d = dist(P.x, P.y, f.x, f.y); if (d < bd) { bd = d; best = f; } }
    if (!best || bd > range) return;
    R.det = { f: best, d: bd, lv };
    const wetFail = S.wet > 40 && chance(dt * .8 * (1 - skl('eletro') * .04));
    if ((this.beepT -= dt) <= 0) { this.beepT = (.1 + 1.4 * bd / range) * (wetFail ? rnd(.3, 2) : 1); AU.play('beep', .35 + .45 * (1 - bd / range)); }
    if (bd < rv && !wetFail) this.reveal(R, best);
  },
  reveal(R, f) {
    R.frags.splice(R.frags.indexOf(f), 1); R.ground.push({ x: f.x, y: f.y, it: f.it, frag: 1 });
    for (let j = 0; j < 14; j++) R.parts.push({ x: f.x + rnd(-6, 6), y: f.y - rnd(0, 14), z: 0, vx: rnd(-18, 18), vy: rnd(-34, -6), vz: 0, t: rnd(.5, 1), col: '#c9b4ff', s: 1, glow: 1 });
    AU.play('psi', .35); toast('O detector achou um fragmento!', 'xp'); gainXP(40, 'busca'); gainSk('eletro', 2);
  },
  // ---------- alucinações (contaminação alta ou pânico) ----------
  ghostTick(R, dt) {
    for (const g of R.ghosts) g.t -= dt; R.ghosts = R.ghosts.filter(g => g.t > 0);
    if (S.ct < 60 && S.str < 75) return;
    if ((this.ghostT -= dt) > 0) return;
    this.ghostT = rnd(5, 12) * (S.ct >= 85 || S.str >= 90 ? .6 : 1);
    const P = R.P, a = P.aim + rnd(-1.2, 1.2), r = rnd(140, 260);
    R.ghosts.push({ x: P.x + Math.cos(a) * r, y: P.y + Math.sin(a) * r, t: rnd(.5, 1.1), max: 1, face: a + Math.PI, seed: rnd(100), type: chance(.7) ? 'gray' : 'psi' });
    AU.play(chance(.5) ? 'gray' : 'grayalert', .3, R.pan(P.x + Math.cos(a) * r));
  },

  // ---------- desenho na zona ----------
  drawWorld(R, g) { // em coordenadas do mundo, antes da luz
    for (const z of R.dz) {
      const t = R.t + z.ph, pul = .5 + .5 * Math.sin(t * 1.7);
      const gr = g.createRadialGradient(z.x, z.y, 0, z.x, z.y, z.r); gr.addColorStop(0, `rgba(140,105,225,${.24 + pul * .1})`); gr.addColorStop(.65, 'rgba(120,90,200,.13)'); gr.addColorStop(1, 'rgba(120,90,200,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(z.x, z.y, z.r, z.r * .7, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(20,14,30,.18)'; g.beginPath(); g.ellipse(z.x, z.y + 2, z.r * .32, z.r * .22, 0, 0, TAU); g.fill(); // chão queimado no centro
      g.lineWidth = 1;
      for (let k = 0; k < 2; k++) { const s2 = (t * .35 + k * .5) % 1; g.strokeStyle = `rgba(215,195,255,${(1 - s2) * (.4 + pul * .15)})`; g.beginPath(); g.ellipse(z.x, z.y, z.r * (.15 + .8 * s2), z.r * (.1 + .56 * s2), 0, 0, TAU); g.stroke(); } // ondas que se abrem
      for (let k = 0; k < 4; k++) { const yy = z.y - z.r * .35 + k * z.r * .22, w = z.r * (.5 - Math.abs(k - 1.5) * .12); g.strokeStyle = `rgba(235,225,255,${.16 + .08 * Math.sin(t * 2 + k)})`; g.beginPath(); for (let i = 0; i <= 8; i++) { const xx = z.x - w + i * w / 4; const y2 = yy + Math.sin(t * 4 + i * 1.3 + k) * 2; i ? g.lineTo(xx, y2) : g.moveTo(xx, y2); } g.stroke(); } // ar tremido
      for (let i = 0; i < 18; i++) { const a = t * (.4 + i * .05) + i * 2.1, rr = z.r * (.2 + .65 * ((i * 37 + z.seed) % 10) / 10); g.fillStyle = `rgba(230,215,255,${.55 + .3 * Math.sin(t * 3 + i)})`; g.fillRect(Math.round(z.x + Math.cos(a) * rr), Math.round(z.y + Math.sin(a) * rr * .7 - 4 - 4 * Math.sin(t * 2 + i)), i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
    }
    for (const gh of R.ghosts) { const al = Math.min(1, gh.t * 3) * (.25 + Math.random() * .2); g.globalAlpha = al; drawGray(g, gh.x, gh.y, { type: gh.type, face: gh.face, moving: false, phase: 0, t: R.t, seed: gh.seed, charge: 0, hurt: 0 }); g.globalAlpha = 1; }
    for (const gi of R.ground) if (gi.frag) { const a = .35 + .25 * Math.sin(R.t * 5 + gi.x); g.fillStyle = `rgba(200,170,255,${a})`; g.fillRect(Math.round(gi.x) - 4, Math.round(gi.y) - 1, 8, 1); }
  },
  drawGlow(R, g, ox, oy) { // aditivo, depois da luz
    for (const z of R.dz) if (dist(z.x, z.y, R.P.x, R.P.y) < 700) glow(z.x + ox, z.y - 6 + oy, z.r * .9, 'rgba(150,110,240,A)', (R.night ? .18 : .11) + Math.sin(R.t * 1.7 + z.ph) * .04);
    for (const gi of R.ground) if (gi.frag) glow(gi.x + ox, gi.y - 4 + oy, 10, 'rgba(190,150,255,A)', .35 + Math.sin(R.t * 4) * .1);
    const d = R.det; if (d && d.lv >= 3) for (const f of R.frags) { const dd = dist(f.x, f.y, R.P.x, R.P.y); if (dd < 128) glow(f.x + ox, f.y - 3 + oy, 9, 'rgba(120,230,140,A)', .35 + Math.sin(R.t * 8) * .15); }
  },
  drawVignette(R, vg) {
    if (S.str > 70) vg('rgba(0,0,0,A)', .15 + (S.str - 70) / 30 * .5 + Math.sin(R.t * 2) * .05); // a visão fecha com o medo
    if (S.ct >= 60) vg('rgba(90,70,140,A)', .12 + (S.ct - 60) / 40 * .2 + Math.sin(R.t * 1.3) * .04);
  },
  drawOverlay(R, ox, oy) { // seta do detector com bússola, em coordenadas da tela
    const d = R.det, P = R.P; if (!d || d.lv < 2) return;
    const a = Math.atan2(d.f.y - P.y, d.f.x - P.x), cx = (P.x + ox) * SC, cy = (P.y - 10 + oy) * SC, r = 34 * DPR;
    ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.rotate(a); ctx.fillStyle = `rgba(126,224,138,${.55 + .35 * (1 - d.d / 380)})`;
    ctx.beginPath(); ctx.moveTo(8 * DPR, 0); ctx.lineTo(-5 * DPR, -5 * DPR); ctx.lineTo(-5 * DPR, 5 * DPR); ctx.fill(); ctx.restore();
  },
  // ---------- estados (HUD) ----------
  states(raid) {
    const L = []; if (!raid) return L;
    const dos = this.dosi(), ct = S.ct || 0, st = S.str || 0;
    if (dos && ct >= 1) L.push(['p:st_ct', `Contaminação ${Math.round(ct)}`, ct >= 85 ? 'r' : ct >= 60 ? 'o' : ct >= 30 ? 'y' : 'p', 'Medida pelo dosímetro. Acima de 60: sangramento, alucinações e perda de vida. Cistamina, injeção descontaminante, máscara e caixa blindada.']);
    else if (ct >= 60) L.push(['p:st_ct', ct >= 85 ? 'Contaminação grave' : 'Mal-estar cinzento', ct >= 85 ? 'r' : 'o', 'Contaminação alta (sem dosímetro não dá para medir). Cistamina ou injeção descontaminante; saia de perto das colmeias e distorções.']);
    if (st > 50) L.push(['p:st_str', st > 85 ? 'Pânico' : st > 70 ? 'Apavorado' : 'Tenso', st > 85 ? 'r' : st > 70 ? 'o' : 'y', 'Mira treme; acima de 70, sons falsos; acima de 85, a visão escurece. Fogo, papirosa e samogon acalmam.']);
    if (RAID.det) L.push(['p:st_det', 'Detector ' + '▮'.repeat(1 + Math.round(3 * (1 - RAID.det.d / 380))), 'g', 'Fragmento por perto. Chegue mais perto para revelá-lo.']);
    const low = this.devs(() => true).filter(it => it.bat && this.cellE(it.bat) > 0 && this.cellE(it.bat) < 15 && (I[it.k].dev.light ? RAID.P.light : true));
    if (low.length) L.push(['p:st_bat', 'Pilha fraca', 'y', low.map(it => I[it.k].n).join(', ')]);
    return L;
  },
  condRows(row) {
    const dos = this.dosi();
    return row('Contaminação', dos ? Math.round(S.ct || 0) : S.ct >= 60 ? 'alta (sem dosímetro)' : '? (sem dosímetro)', S.ct >= 60 ? 'bad' : S.ct >= 30 ? 'am' : '') + row('Estresse', Math.round(S.str || 0) + '%', S.str > 70 ? 'bad' : S.str > 50 ? 'am' : '');
  },
  // ---------- rádio e tempestade ----------
  stormWarn() { return this.radio() ? 75 : 25; },

  // ---------- fim da incursão ----------
  // fragmentos e material alienígena fora da caixa blindada voltam contaminados; dentro dela, voltam limpos
  markCt() {
    const visit = (it, sh) => {
      const d = I[it.k];
      if (sh) delete it.ct; else if (d.frag || d.cat === 'alienígena') it.ct = 1;
      if (it.g) for (const x of it.g.items) visit(x.it, sh || !!d.lead);
    };
    for (const g of carryGrids()) for (const x of g.items) visit(x.it, false);
    for (const it of quickItems()) visit(it, false);
    for (const [s] of SLOTS) { const it = S.eq[s]; if (!it) continue; if (s === 'belt' && it.g) for (const x of it.g.items) visit(x.it, false); }
  },
  end(R) { this.markCt(); S.ct = 0; S.str = 0; AU.setHum(0); },

  // ---------- arrombamento ----------
  tool(kind) {
    const gz = findCarry(it => it.k === 'gazua'), cb = (S.eq.melee && S.eq.melee.k === 'crowbar') ? S.eq.melee : (findCarry(it => it.k === 'crowbar') || {}).it;
    if (gz) return { k: 'gazua', it: gz.it };
    if (cb && kind !== 'cofre') return { k: 'crowbar', it: cb };
    return null;
  },
  pickable(lock) { return lock !== 'lab'; },
  lockName(lock) { return lock === 'cad' ? 'cadeado' : keyName(lock); },
  hintC(c) { return this.hint(c.name, c.lock, c.kind); },
  hint(name, lock, kind) {
    if (!this.pickable(lock)) return `🔒 ${name} · fechadura eletrônica: precisa de ${keyName(lock)}`;
    const t = this.tool(kind);
    if (t) return `<b>E</b> Arrombar: ${name} · ${t.k === 'gazua' ? 'gazua (silencioso, parado)' : 'pé de cabra (barulho)'}${lock !== 'cad' ? ` <span class="mut">· ou ${keyName(lock)}</span>` : ''}`;
    return `🔒 ${name} · ${lock === 'cad' ? 'cadeado: gazua ou pé de cabra' : `precisa de ${keyName(lock)}${kind === 'cofre' ? ' ou gazua' : ', gazua ou pé de cabra'}`}`;
  },
  pickStart(R, o) { // o: { c } contêiner ou { L } porta
    const kind = o.c ? o.c.kind : 'porta', lock = o.c ? o.c.lock : o.L.lock, t = this.tool(kind);
    if (!this.pickable(lock) || !t) { AU.play('deny'); toast(o.c && o.c.kind === 'cofre' && !t ? 'Cofre trancado: precisa da chave ou de gazuas.' : `Trancado. Precisa de: ${this.lockName(lock)}.`, 'bad'); return; }
    const lk = skl('arromb'), gz = t.k === 'gazua', dur = (gz ? 7 : 3.5) * (1 - lk * (gz ? .03 : .02)) * (kind === 'cofre' ? 1.5 : 1);
    if (!gz) { R.noise(R.P.x, R.P.y, 380 * (1 - lk * .02)); AU.play('hit', .6); }
    R.startUse(null, { t: dur, name: gz ? 'Arrombando com gazua…' : 'Forçando com o pé de cabra…', still: true, stillMsg: 'Interrompido: fique parado para arrombar.', fn: () => this.pickDone(R, o, t) });
  },
  pickDone(R, o, t) {
    const lk = skl('arromb');
    if (t.k === 'gazua') {
      if (chance(.22 * (1 - lk * .04))) { const left = (t.it.ch ?? I.gazua.ch) - 1; useCharge(t.it); gainSk('arromb', 2); AU.play('ric', .4); toast(left > 0 ? `A gazua quebrou na fechadura. Restam ${left} no estojo. Tente de novo.` : 'A última gazua quebrou.', 'bad'); return; }
      AU.play('click', .7);
    } else { R.noise(R.P.x, R.P.y, 420 * (1 - lk * .02)); AU.play('door', 1); }
    gainSk('arromb', 6); gainXP(25, 'busca');
    if (o.c) { o.c.unlocked = true; toast(`Aberto: ${o.c.name}.`, 'good'); R.interact({ k: 'c', c: o.c }); }
    else this.openDoor(R, o.L, t.k === 'gazua' ? 'destrancada com gazua' : 'arrombada');
  },
  openDoor(R, L, how) {
    const Wd = R.Wd, k = Wd.idx(L.tx, L.ty);
    L.open = true; Wd.wk[k] = 2; Wd.solid[k] = 0; Wd.buildSegs(); Wd.chunks.delete(Math.floor(L.tx / CH) + ',' + Math.floor(L.ty / CH));
    toast(`${L.name}: ${how}.`, 'good');
  },
  padlock(R, c) { // cadeados aleatórios: saque um pouco melhor
    if (c.lock || c.fixed || c.stash || c.carc || !PICK_OK.includes(c.kind) || !chance(.14)) return false;
    c.lock = 'cad'; c.name += ' (cadeado)'; return true;
  },

  // ---------- desmontar (Sucateiro) ----------
  disOut(it) {
    const d = I[it.k], k = it.k;
    if (it.price || d.nosell || ['missão', 'chave', 'mapa', 'bilhete', 'dinheiro', 'fragmento', 'alienígena', 'munição', 'médico', 'provisão'].includes(d.cat)) return null;
    if (d.wp) return [['gunparts', d.wp.cls === 'pistol' ? 1 : 2], ['mola', 1], ['scrap', 1]];
    if (d.mg) return [['mola', 1], ['scrap', 1]];
    if (d.at) return [['bolts', 1], ['scrap', 1]];
    if (d.ar) return [['cloth', 2], ['scrap', 2]];
    if (d.cl) return [['cloth', Math.max(1, Math.round(d.w * d.h / 3))]];
    if (d.pk || d.slot === 'rig' || d.slot === 'belt') return [['cloth', 2], ['bolts', 1]];
    if (d.dev) return [['wires', 1], ['scrap', 1], ...(d.dev.det ? [['circuit', 1]] : []), ...(d.dev.n === 'rádio' ? [['tube', 1]] : [])];
    if (d.lead) return [['scrap', 3], ['bolts', 1]];
    return { watch: [['mola', 2]], primus: [['scrap', 1], ['bolts', 1]], battery: [['wires', 1], ['scrap', 2]], gunkit: [['gunparts', 1]], sewkit: [['cloth', 1]], gazua: [['mola', 1]] }[k] || null;
  },
  dismantle(f) {
    const it = f.it, d = I[it.k];
    if (it.g && !isEmptyItem(it)) { toast('Esvazie antes de desmontar.', 'bad'); return; }
    const go = () => { // na zona o item pode ter mudado de lugar durante os 4 s
      if (GAME.mode !== 'raid') { this.doDis(f); return; }
      const loc = locateItem(it); if (!loc) return; this.doDis(loc.slot ? { slot: loc.slot, it } : { g: loc.g, it, e: loc.g.items.find(x => x.it === it) });
    };
    const ask = () => { if (GAME.mode === 'raid') { INV.hide(); RAID.startUse(null, { t: 4 * (1 - skl('sucata') * .02), name: 'Desmontando ' + d.n.toLowerCase(), still: true, stillMsg: 'Interrompido: fique parado para desmontar.', fn: go }); } else go(); };
    if (itemValue(it) > 15000) modal(`<h2>Desmontar</h2><p>Desmontar ${esc(d.n)} (vale ~${fmt(itemValue(it))} ₽)? Ele vira peças e some.</p>`, [['Cancelar'], ['Desmontar', ask, 'pri']]);
    else ask();
  },
  doDis(f) {
    const it = f.it, d = I[it.k], out = this.disOut(it); if (!out) return;
    // o que estava encaixado volta inteiro
    if (it.mag) { this.give(it.mag); it.mag = null; }
    if (it.rd) GUN.empty(it);
    if (it.att) for (const s in it.att) if (it.att[s]) { this.give(it.att[s]); it.att[s] = null; }
    if (it.bat) { this.give(it.bat); it.bat = null; }
    INV.detach(f);
    const p = Math.min(.95, .55 + skl('sucata') * .025), got = {};
    out.forEach(([k, n], i) => { for (let j = 0; j < n; j++) if ((i === 0 && j === 0) || chance(p)) got[k] = (got[k] || 0) + 1; });
    for (const k in got) { let left = got[k]; while (left > 0) { const x = mkItem(k, Math.min(left, I[k].st)); left -= x.n; if (f.g && !gridAdd(f.g, x)) continue; this.give(x); } }
    gainSk('sucata', 4); AU.play('craft', .6);
    toast(`${d.n} desmontado: ${Object.entries(got).map(([k, n]) => `${I[k].n} x${n}`).join(', ')}.`, 'good');
    if (INV.open) INV.render(); onInvChange();
  },
  // remendo: chance de não gastar o uso do kit
  sewCharge(it) { const d = I[it.k]; if (chance(skl('costura') * .025)) { toast('Bem remendado: sobrou linha, o kit não gastou.', 'good'); return; } it.ch = (it.ch ?? d.ch) - 1; if (it.ch <= 0) removeOne(it); },

  // ---------- inspecionar ----------
  inspect(it) {
    const d = I[it.k], L = [];
    if (d.dev) L.push(`Pilha: ${it.bat ? Math.round(this.cellE(it.bat)) + '% (' + I[it.bat.k].n.toLowerCase() + ')' : '<span class="bad">sem pilha</span>'} · gasta ${d.dev.light ? 'só acesa' : 'ligado na bagagem'}, cerca de ${Math.round(100 / (d.dev.drain * 60))} min de zona por pilha`);
    if (d.bat) L.push(`Carga ${Math.round(this.cellE(it))}%${d.bat === 2 ? ' · recarrega no abrigo com o gerador ligado (cerca de 6 h)' : ''}`);
    if (d.lead) L.push('Só guarda fragmentos e material alienígena. Cheia, ainda entra na mochila e no colete.');
    if (d.slot === 'belt') L.push(`${d.grid[0]} encaixe(s) para fragmentos`);
    if (it.k === 'frag_x') L.push('<span class="am">Efeito desconhecido.</span> Estude no laboratório do abrigo para revelar o bônus e a penalidade (e valorizar a peça).');
    else if (d.frag && d.frag.b) L.push(`<span class="good">Bônus:</span> ${d.frag.b}`, `<span class="bad">Penalidade:</span> ${d.frag.p}`, 'Age preso no cinto de fragmentos. Fora da caixa blindada, contamina quem o carrega.');
    if (d.med && d.med.ct) L.push(`Contaminação ${d.med.ct}`); if (d.med && d.med.ctBlock) L.push(`Absorção de contaminação -60% por ${Math.round(d.med.ctBlock / 60)} min`); if (d.med && d.med.str) L.push(`Estresse ${d.med.str}`);
    if (d.fd && d.fd.str) L.push(`Estresse ${d.fd.str}`); if (d.smoke) L.push(`Na zona: fumar tira ${d.smoke} de estresse`);
    if (it.ct) L.push('<span class="ctx">Contaminado.</span> Os comerciantes pagam pouco (o Volkov recusa). A câmara de descontaminação do abrigo limpa sozinha.');
    if (this.disOut(it)) L.push(`Desmontável: ${this.disOut(it).map(([k, n]) => I[k].n.toLowerCase() + (n > 1 ? ' x' + n : '')).join(', ')} (Sucateiro aumenta o rendimento)`);
    return L;
  },
  // ---------- comércio ----------
  sellMul(tr, it) { return it.ct ? (tr === 'irina' ? .5 : .3) : 1; },

  // ---------- abrigo: laboratório, câmara de descontaminação e recarga ----------
  lab() { return S.lab || (S.lab = { pts: 0, known: {}, done: {}, job: null }); },
  done(pq) { return !!(S.lab && S.lab.done[pq]); },
  spdLab() { return (S.mods.lab || 0) >= 2 ? .5 : 1; },
  baseGrids() { return [S.stash, S.trunk, S.bau, S.pockets, { items: Object.values(S.eq).filter(it => it && it.k).map(it => ({ it })) }].filter(Boolean); }, // equipados entram como pseudo-grade (o walk desce nas mochilas)
  walk(grids, fn) { const v = it => { fn(it); if (it.bat) fn(it.bat); if (it.g) for (const x of it.g.items) v(x.it); }; for (const g of grids) for (const e of g.items) v(e.it); },
  sim(dt, p) { // dt minutos de relógio, p minutos com energia
    if (!S || dt <= 0) return;
    if (S.hp > maxHp()) S.hp = maxHp();
    const off = dt - p, Lb = this.lab();
    if (Lb.job && S.clock - dt < Lb.job.end) Lb.job.end += off;
    const c = S.crafts && S.crafts.lab; if (c && S.clock - dt < c.end) c.end += off;
    if (Lb.job && S.clock >= Lb.job.end) this.jobDone();
    if (p > 0) {
      const ch = p * 100 / 360; this.walk(this.baseGrids(), it => { if (I[it.k].bat === 2 && (it.e ?? 100) < 100) it.e = Math.min(100, (it.e ?? 100) + ch); });
      const lv = S.mods.descont || 0, D = S.desc || (S.desc = { a: 0 });
      if (lv) {
        D.a += p / (lv >= 2 ? 40 : 120); let n = 0;
        while (D.a >= 1) { let hit = null; this.walk(this.baseGrids(), it => { if (!hit && it.ct) hit = it; }); if (!hit) { D.a = 0; break; } delete hit.ct; D.a--; n++; }
        if (n) BASE.say(`Câmara de descontaminação: ${n} item(ns) limpo(s).`, 'good');
      }
    }
  },
  pending() { let n = 0; this.walk(this.baseGrids(), it => { if (it.ct) n++; }); return n; },
  jobDone() {
    const Lb = this.lab(), j = Lb.job; Lb.job = null;
    if (j.t === 'study') {
      const it = j.it, k = it.ft || pick(FR_KEYS), first = !Lb.known[k]; it.k = k; delete it.ft; Lb.known[k] = 1; Lb.pts += first ? 2 : 1;
      BASE.deliver(it, `Laboratório: o fragmento era ${I[k].n}. ${I[k].frag.b} / ${I[k].frag.p} (+${first ? 2 : 1} pesquisa)`);
    } else if (j.t === 'ana') { Lb.pts += j.pts; BASE.say(`Laboratório: amostra analisada (+${j.pts} ponto(s) de pesquisa).`, 'good'); }
    else if (j.t === 'pesq') { Lb.done[j.id] = 1; BASE.say(`Laboratório: pesquisa concluída — ${PESQ[j.id].n}. Receita liberada no laboratório.`, 'good'); }
  },
  unknownFrags() { const L = []; for (const g of [S.stash, S.trunk, S.bau, ...carryGrids(), S.eq.belt && S.eq.belt.g].filter(Boolean)) for (const e of g.items) if (e.it.k === 'frag_x') L.push({ g, it: e.it }); return L; },
  labHTML(lv) {
    const Lb = this.lab(), pw = BASE.powered(), j = Lb.job;
    let h = `<h3>Bancada de análise</h3><div class="stat"><span>Pontos de pesquisa</span><b>${Lb.pts}</b></div>`;
    if (j) { const left = j.end - S.clock, tot = j.dur; h += `<div class="card" style="margin:8px 0"><h4>${j.t === 'study' ? 'Estudando um fragmento' : j.t === 'ana' ? 'Analisando amostra' : 'Pesquisa: ' + PESQ[j.id].n}</h4><div class="mut">${pw ? `Pronto em ${SV.dur(left)} (às ${SV.hhmm(j.end)})` : '<span class="bad">Parado: sem energia.</span>'}</div><div class="prog"><i style="width:${100 * clamp(1 - left / tot, 0, 1)}%"></i></div></div>`; }
    const busy = !!j || !pw, uf = this.unknownFrags().length;
    h += `<div class="cards"><div class="card"><h4>${icon('frag_x')} Estudar fragmento</h4><p class="mut" style="font-size:12px">Revela bônus e penalidade e valoriza a peça. ${uf} desconhecido(s) no depósito e na bagagem.</p><div class="mut">${SV.dur(360 * this.spdLab())}</div><div class="row"><button data-act="lstudy" ${busy || !uf ? 'disabled' : ''}>Estudar</button></div></div>`;
    for (const [k, n, pts, t] of [['gtissue', 2, 1, 120], ['implant', 1, 2, 180], ['psicrystal', 1, 1, 120]]) h += `<div class="card"><h4>${icon(k)} Analisar ${I[k].n.toLowerCase()}</h4>${reqChips([[k, n]])}<div class="mut">${SV.dur(t * this.spdLab())} · +${pts} ponto(s)</div><div class="row"><button data-act="lana:${k}" ${busy || haveCount(k) < n ? 'disabled' : ''}>Analisar</button></div></div>`;
    h += '</div><h3>Pesquisas</h3><div class="cards">';
    for (const id in PESQ) {
      const q = PESQ[id], done = Lb.done[id], lock = q.lv > lv || (q.req && !Lb.done[q.req]), ok = !done && !lock && !busy && Lb.pts >= q.pts;
      const r = RECIPES.find(r => r.pq === id);
      h += `<div class="card ${lock && !done ? 'lock' : ''}"><h4>${done ? '✓ ' : ''}${r ? icon(r.out[0]) : ''} ${q.n}</h4><p class="mut" style="font-size:12px">${q.d}</p>${done ? '<div class="good">Receita liberada abaixo.</div>' : `<div class="mut">${q.pts} ponto(s) · ${SV.dur(q.h * 60 * this.spdLab())}${q.lv > lv ? ` · laboratório nível ${q.lv}` : ''}${q.req && !Lb.done[q.req] ? ` · antes: ${PESQ[q.req].n}` : ''}</div><div class="row"><button data-act="lpesq:${id}" ${ok ? '' : 'disabled'}>Pesquisar</button></div>`}</div>`;
    }
    h += '</div>';
    const kn = FR_KEYS.filter(k => Lb.known[k]);
    h += `<h3>Fragmentos conhecidos (${kn.length}/${FR_KEYS.length})</h3>` + (kn.length ? `<ul>${kn.map(k => `<li><b>${I[k].n}</b>: <span class="good">${I[k].frag.b}</span> <span class="bad">${I[k].frag.p}</span></li>`).join('')}</ul>` : '<p class="mut">Nenhum ainda. Fragmentos se escondem perto das distorções psíquicas da zona: só um detector os acha.</p>');
    return h;
  },
  descHTML(lv) {
    const n = this.pending(), pw = BASE.powered(), D = S.desc || { a: 0 };
    return `<h3>Câmara</h3><p>${n ? `<b>${n}</b> item(ns) contaminado(s) no abrigo (depósito, porta-malas, baú e bagagem).` : 'Nenhum item contaminado guardado.'} ${pw ? (n ? `Próximo limpo em ${SV.dur((1 - D.a) * (lv >= 2 ? 40 : 120))}.` : '') : '<span class="bad">Sem energia: parada.</span>'}</p><p class="mut" style="font-size:12px">Contaminam: material alienígena e fragmentos trazidos fora da caixa blindada. Contaminados valem menos (o Volkov nem compra). Nada a fazer: a câmara limpa sozinha.</p>`;
  },
  startJob(job) { const Lb = this.lab(); if (Lb.job || !BASE.powered() || !S.mods.lab) return false; Lb.job = { ...job, end: S.clock + job.dur }; AU.play('craft'); save(); HO.openStation('lab'); return true; },
};

// pilhas arrastadas sobre aparelhos
{ const gc = GUN.combine.bind(GUN); GUN.combine = (f, tgt) => { const r = ZB.combine(f, tgt); return r !== null ? r : gc(f, tgt); }; }
// produção passiva do abrigo: recarga, descontaminação e laboratório
{ const sim0 = BASE.sim.bind(BASE); BASE.sim = function () {
  if (!S || !S.bs) return sim0(); const dt = S.clock - S.bs.t, on = this.powered(), p = on && dt > 0 ? Math.min(dt, S.bs.fuel / this.rate()) : 0;
  sim0(); ZB.sim(Math.max(0, dt), p);
}; }
// painéis do laboratório e da câmara
{ const se0 = HO.stationExtra; HO.stationExtra = function (id, lv) { let h = se0.call(this, id, lv); if (id === 'lab' && lv) h += ZB.labHTML(lv); if (id === 'descont' && lv) h += ZB.descHTML(lv); return h; }; }
Object.assign(ACT, {
  lstudy() { const f = ZB.unknownFrags()[0]; if (!f || ZB.lab().job || !BASE.powered() || !S.mods.lab) return; gridRemove(f.g, f.it); delete f.it.price; ZB.startJob({ t: 'study', it: f.it, dur: 360 * ZB.spdLab() }); },
  lana(k) { const n = k === 'gtissue' ? 2 : 1, pts = k === 'implant' ? 2 : 1, t = k === 'implant' ? 180 : 120; if (haveCount(k) < n || ZB.lab().job || !BASE.powered()) return; if (ZB.startJob({ t: 'ana', pts, dur: t * ZB.spdLab() })) takeItems(k, n); },
  lpesq(id) { const q = PESQ[id], Lb = ZB.lab(); if (!q || Lb.done[id] || Lb.pts < q.pts || q.lv > (S.mods.lab || 0) || (q.req && !Lb.done[q.req])) return; if (ZB.startJob({ t: 'pesq', id, dur: q.h * 60 * ZB.spdLab() })) { Lb.pts -= q.pts; save(); HO.openStation('lab'); } },
});
