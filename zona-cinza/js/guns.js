'use strict';
// ============ ZONA CINZA — armas: pentes, munição incerta, travamento, desgaste, acessórios e armeiro ============
// Cartuchos dentro de pentes/armas ficam numa string (it.rd): cada letra é um cartucho, o último é o do topo.
// n nova · a artesanal · v velha · u úmida. Maiúscula = qualidade conhecida; minúscula = desconhecida.
// Pilhas de munição: it.q (qualidade) e it.qk (conhecida). Sem it.q = nova e conhecida.
const GUN = {
  sel: null,
  wp: it => it && I[it.k].wp,
  // ---------- munição ----------
  ch: a => (a.q && !a.qk ? a.q : (a.q || 'n').toUpperCase()),
  rank: a => (a.q && !a.qk ? 2 : { n: 0, a: 1, v: 3, u: 4 }[a.q || 'n']),
  mkAmmo(k, n, c, fir = false) { const it = mkItem(k, n, fir), q = c.toLowerCase(), known = c !== q; if (!(q === 'n' && known)) { it.q = q; it.qk = known; } return it; },
  addAmmo(g, k, n, c) { let left = n; while (left > 0) { const it = GUN.mkAmmo(k, Math.min(left, I[k].st), c), m = it.n, r = gridAdd(g, it); left -= m - r; if (r) return left; } return 0; },
  qTag(a) { if (a.q && !a.qk) return '?'; return a.q && a.q !== 'n' ? AMMO_Q[a.q].n : ''; },
  qText(a) { return a.q && !a.qk ? 'qualidade desconhecida (examine ou use para descobrir)' : 'munição ' + AMMO_Q[a.q || 'n'].n; },
  lootQ() { const r = Math.random(); return r < .6 ? 'n' : r < .85 ? 'v' : 'u'; },
  // ---------- recipientes de munição ----------
  holder(it) {
    if (!it) return null; const d = I[it.k];
    if (d.mg) return { o: it, cap: d.mg.cap, cal: d.mg.cal };
    if (d.wp) { if (d.wp.internal) return { o: it, cap: d.wp.mag, cal: d.wp.cal }; if (it.mag) return GUN.holder(it.mag); }
    return null;
  },
  rounds(it) { const h = GUN.holder(it); return h ? (h.o.rd || '').length : 0; },
  cap(it) { const h = GUN.holder(it); return h ? h.cap : 0; },
  pop(it) { const h = GUN.holder(it); if (!h || !h.o.rd) return null; const c = h.o.rd.slice(-1); h.o.rd = h.o.rd.slice(0, -1); return c; },
  magFits: (w, m) => !!(GUN.wp(w) && GUN.wp(w).mags && GUN.wp(w).mags.includes(m.k)),
  // munição disponível nas grades e retirada (melhor qualidade primeiro)
  avail(grids, cal) { const k = AMMO_FOR(cal); return grids.reduce((s, g) => s + gridCount(g, k), 0); },
  take(grids, cal, n) {
    const k = AMMO_FOR(cal); let out = ''; const L = [];
    for (const g of grids) for (const e of g.items) if (e.it.k === k) L.push({ g, it: e.it });
    L.sort((a, b) => GUN.rank(a.it) - GUN.rank(b.it) || a.it.n - b.it.n);
    for (const x of L) { if (out.length >= n) break; const m = Math.min(n - out.length, x.it.n); out += GUN.ch(x.it).repeat(m); x.it.n -= m; if (!x.it.n) gridRemove(x.g, x.it); }
    return out;
  },
  srcGrids() { return GAME.mode === 'raid' ? carryGrids() : [S.stash, ...carryGrids()]; },
  fill(it) { // enche na hora com a melhor munição disponível. Retorna cartuchos colocados.
    const h = GUN.holder(it); if (!h) return 0; h.o.rd = h.o.rd || '';
    const s = GUN.take(GUN.srcGrids(), h.cal, h.cap - h.o.rd.length); h.o.rd += s; return s.length;
  },
  empty(it) { // devolve os cartuchos como pilhas
    const h = GUN.holder(it); if (!h || !h.o.rd) return 0; const k = AMMO_FOR(h.cal), cnt = {};
    for (const c of h.o.rd) cnt[c] = (cnt[c] || 0) + 1; const n = h.o.rd.length; h.o.rd = '';
    for (const c in cnt) { let left = cnt[c]; while (left > 0) { const a = GUN.mkAmmo(k, Math.min(left, I[k].st), c); left -= a.n; GUN.give(a); } }
    return n;
  },
  // ---------- guardar itens soltos ----------
  give(it) {
    for (const g of GUN.srcGrids()) { if (it.g && !isEmptyItem(it) && g !== S.stash) continue; if (!gridAdd(g, it)) return true; }
    if (GAME.mode === 'raid' && RAID.P) { RAID.ground.push({ x: RAID.P.x + rnd(-10, 10), y: RAID.P.y + rnd(-4, 10), it }); toast(`${I[it.k].n} foi para o chão.`); return true; }
    toast('Sem espaço no depósito.', 'bad'); return false;
  },
  stow(it) { // pente trocado na recarga: mochila → colete → bolsos → chão
    const e = S.eq; for (const g of [e.pack && e.pack.g, e.rig && e.rig.g, S.pockets]) if (g && !gridAdd(g, it)) return true;
    RAID.ground.push({ x: RAID.P.x + rnd(-8, 8), y: RAID.P.y + rnd(-2, 8), it }); return false;
  },
  // ---------- desgaste e travamento ----------
  wearF: it => 1 + Math.pow(Math.max(0, 85 - (it.dur ?? 100)) / 15, 2),
  jamP(it, c = 'N') { const wp = GUN.wp(it); return GUN_WEAR[wp.cls].jam * GUN.wearF(it) * AMMO_Q[c.toLowerCase()].jam * (wp.internal ? .5 : 1); },
  jam100: (it, c) => 1 - Math.pow(1 - GUN.jamP(it, c), 100),
  // ---------- acessórios e números finais ----------
  fits(w, part) { const wp = GUN.wp(w), at = I[part.k].at; if (!wp || !at) return false; const f = (wp.fit || {})[at.slot]; return !!f && at.fit.includes(f); },
  stats(it) {
    const wp = I[it.k].wp, A = it.att || {};
    const s = { dmg: wp.dmg, spread: wp.spread, ads: .5, hip: 1, move: .5, recoil: wp.recoil, noise: wp.noise, range: wp.range, flash: wp.sup ? .2 : 1, look: .45, cone: .5, adsSpd: .6, light: 0, laser: 0, scope: 0 };
    for (const sl in A) {
      const a = A[sl]; if (!a) continue; const fx = I[a.k].at.fx;
      if (fx.dmg) s.dmg *= fx.dmg; if (fx.adsSpread) s.ads *= fx.adsSpread; if (fx.recoil) s.recoil *= fx.recoil; if (fx.noise) s.noise *= fx.noise; if (fx.flash) s.flash *= fx.flash;
      if (fx.hip) { s.hip *= fx.hip; s.laser = 1; } if (fx.move) s.move *= fx.move; if (fx.light) s.light = 1; if (fx.look) { s.look = fx.look; s.scope = 1; } if (fx.adsCone) s.cone = fx.adsCone; if (fx.adsMove) s.adsSpd *= fx.adsMove;
    }
    if ((wp.fit || {}).stock && !A.stock) { s.recoil *= 1.35; s.ads *= 1.25; }
    return s;
  },
  has(it, k) { const wp = GUN.wp(it); return !!(wp && GUN.stats(it)[k]); },
  spreadNow(it, P) {
    const s = GUN.stats(it);
    return s.spread * (P.moving ? 1 + s.move : 1) * (P.crouch ? .75 : 1) * (P.ads ? s.ads : s.hip) * (1 - skl('mira') * .02) * (hasPerk('olho') ? .85 : 1) * SV.spreadMul() + P.bloom;
  },
  approx(it) {
    const n = GUN.rounds(it), c = GUN.cap(it), f = c ? n / c : 0;
    if (!n) return 'Vazio'; if (f >= .999) return 'Cheio'; if (f > .6) return 'Mais da metade'; if (f > .35) return 'Metade'; return 'Pouco';
  },
  // ---------- montar e desmontar ----------
  insertMag(w, f) { // f: { it, g? slot? } do pente arrastado
    const m = f.it; if (!GUN.magFits(w, m)) return false;
    INV.detach(f); const old = w.mag; w.mag = m; m.r = 0; if (old) GUN.give(old); AU.play('reload'); return true;
  },
  setPart(w, slot, part) { // part já retirado de onde estava (ou null para tirar)
    if (slot === 'mag') { const old = w.mag; w.mag = part; if (old) GUN.give(old); return; }
    w.att = w.att || {}; const old = w.att[slot]; w.att[slot] = part || null; if (part) part.r = 0; if (old) GUN.give(old);
  },
  attachFrom(w, f) {
    const part = f.it, slot = I[part.k].at.slot;
    if (GAME.mode === 'raid') { RAID.startUse(part, { t: 3, name: 'Montando ' + I[part.k].n, still: true, fn: () => { const lf = locateItem(part); if (!lf || !GUN.owned(w)) return; INV.detach(lf); GUN.setPart(w, slot, part); AU.play('chamber'); toast(`${I[part.k].n} montado em ${I[w.k].n}.`); if (INV.open) INV.render(); GUN.refresh(); onInvChange(); } }); return true; }
    INV.detach(f); GUN.setPart(w, slot, part); AU.play('chamber'); return true;
  },
  owned(it) { // está com o jogador (equipado, na bagagem ou, no abrigo, no depósito)?
    for (const s in S.eq) if (S.eq[s] === it || (S.eq[s] && S.eq[s].mag === it)) return true;
    for (const g of GUN.srcGrids()) for (const e of g.items) if (e.it === it || e.it.mag === it) return true;
    return false;
  },
  // ---------- combinações no inventário (arrastar A sobre B) ----------
  combine(f, tgt) {
    const it = f.it, d = I[it.k], td = I[tgt.k];
    if (d.am) {
      const h = GUN.holder(tgt); if (!h || h.cal !== d.am) return null; if (h.o.rd.length >= h.cap) { toast('Já está cheio.'); return false; }
      if (GAME.mode === 'raid') { RAID.fillStart(tgt, it, f.g); return true; }
      const m = Math.min(it.n, h.cap - h.o.rd.length); h.o.rd += GUN.ch(it).repeat(m); it.n -= m; if (!it.n) INV.detach(f); AU.play('reload'); return true;
    }
    if (d.mg && td.wp) { if (!GUN.magFits(tgt, it)) { toast('Esse pente não serve nessa arma.'); return false; } return GUN.insertMag(tgt, f); }
    if (d.at && td.wp) { if (!GUN.fits(tgt, it)) { toast('Esse acessório não encaixa nessa arma.'); return false; } return GUN.attachFrom(tgt, f); }
    return null;
  },
  loadStart(tgt) { // abrigo: na hora · zona: bala a bala, em segundo plano
    if (GAME.mode === 'raid') { RAID.fillStart(tgt, null, null); return true; }
    const n = GUN.fill(tgt); if (!n) { toast('Sem munição compatível.'); return false; } AU.play('reload'); return true;
  },
  // ---------- conserto ----------
  kit() { const gs = GUN.srcGrids(); for (const g of gs) for (const e of g.items) if (e.it.k === 'gunkit') return e.it; return null; },
  kitFix(w) {
    const kit = GUN.kit(); if (!kit) { toast('Sem kit de reparo.'); return; }
    const amt = Math.min((w.dmax ?? 100) - (w.dur ?? 100), kit.ch ?? I.gunkit.ch); if (amt <= .5) { toast('A arma já está no estado máximo.'); return; }
    const go = () => {
      if (!locateItem(kit) || !GUN.owned(w)) return;
      const a = Math.min((w.dmax ?? 100) - w.dur, kit.ch ?? I.gunkit.ch), loss = a * .2 * (1 - skl('armas') * .03);
      w.dmax = Math.max(10, (w.dmax ?? 100) - loss); w.dur = Math.min(w.dmax, w.dur + a); kit.ch = Math.round((kit.ch ?? I.gunkit.ch) - a);
      if (kit.ch <= 0) removeOne(kit); gainSk('armas', 3); AU.play('chamber');
      toast(`${I[w.k].n}: estado ${Math.round(w.dur)}/${Math.round(w.dmax)} (máximo caiu ${loss.toFixed(1)}).`, 'good');
      if (INV.open) INV.render(); GUN.refresh(); onInvChange();
    };
    if (GAME.mode === 'raid') RAID.startUse(kit, { t: 8 * (1 - skl('armas') * .02), name: 'Consertando ' + I[w.k].n, still: true, fn: go }); else go();
  },
  benchCost(w) { const miss = (w.dmax ?? 100) - (w.dur ?? 100); return { miss, parts: Math.ceil(miss / 50), tape: 1 }; },
  benchFix(w) {
    const c = GUN.benchCost(w); if (c.miss <= .5) return; if ((S.mods.bancada || 0) < 1) { toast('Precisa da bancada.'); return; }
    if (haveCount('gunparts') < c.parts || haveCount('tape') < 1) { toast('Faltam peças de armamento ou fita.', 'bad'); return; }
    takeItems('gunparts', c.parts); takeItems('tape', 1); w.dur = w.dmax ?? 100; gainSk('artes', 3); gainSk('armas', 2); AU.play('chamber');
    toast(`${I[w.k].n} consertada na bancada (${Math.round(w.dur)}/${Math.round(w.dmax ?? 100)}).`, 'good'); save(); GUN.refresh();
  },
  volkovCost: w => Math.max(100, Math.round(((w.dmax ?? 100) - (w.dur ?? 100)) * I[w.k].p * .0025 / 10) * 10),
  volkovFix(w) {
    const c = GUN.volkovCost(w); if ((w.dmax ?? 100) - (w.dur ?? 100) <= .5) return;
    if (!pay(c)) { toast('Rublos insuficientes.', 'bad'); return; }
    w.dur = w.dmax ?? 100; AU.play('coins'); toast(`Volkov consertou ${I[w.k].n} por ${fmt(c)} ₽.`, 'good'); save(); GUN.refresh();
  },
  // ---------- tela do armeiro ----------
  allGuns() {
    const L = []; for (const s of ['prim', 'sec']) if (S.eq[s] && I[S.eq[s].k].wp) L.push(S.eq[s]);
    for (const g of GUN.srcGrids()) for (const e of g.items) if (I[e.it.k].wp) L.push(e.it);
    return L;
  },
  parts(w, slot) { // peças compatíveis que o jogador tem
    const L = [];
    for (const g of GUN.srcGrids()) for (const e of g.items) { const d = I[e.it.k]; if (slot === 'mag' ? d.mg && GUN.magFits(w, e.it) : d.at && d.at.slot === slot && GUN.fits(w, e.it)) L.push(e.it); }
    return L;
  },
  slots(w) { const wp = GUN.wp(w), L = []; for (const [s, n] of MOD_SLOTS) if (s === 'mag' ? wp.mags : (wp.fit || {})[s]) L.push([s, n]); return L; },
  statRows(w) {
    const s = GUN.stats(w), wp = GUN.wp(w), pct = v => Math.round(v * 100) + '%';
    return [['Dano', `${Math.round(s.dmg)}${wp.pellets ? ' x' + wp.pellets : ''}`], ['Cadência', `${Math.round(60 / wp.rate)}/min${wp.auto ? ' (auto)' : ''}`],
      ['Dispersão sem mirar', (s.spread * s.hip).toFixed(1) + '°'], ['Dispersão mirando', (s.spread * s.ads).toFixed(1) + '°'], ['Recuo', s.recoil.toFixed(1)],
      ['Ruído', Math.round(s.noise) + (s.noise < 400 ? ' (silenciosa)' : '')], ['Clarão do tiro', pct(s.flash)], ['Alcance', s.range],
      ['Capacidade', wp.internal ? `${wp.mag} (interna)` : w.mag ? `${GUN.cap(w)} (pente)` : 'sem pente'], ['Peso', itemWeight(w).toFixed(2) + ' kg'],
      ['Estado', `${Math.round(w.dur ?? 100)} / ${Math.round(w.dmax ?? 100)}`], ['Chance de travar em 100 tiros', `${pct(GUN.jam100(w))} com munição nova · ${pct(GUN.jam100(w, 'u'))} com úmida`]];
  },
  smith(w) {
    const guns = GUN.allGuns(); if (!w || !guns.includes(w)) w = guns[0]; GUN.sel = w || null;
    if (!w) { panel('Armeiro', '<p class="mut">Nenhuma arma de fogo com você.</p>', null, 'gs'); return; }
    const raid = GAME.mode === 'raid', d = I[w.k];
    let h = `<div class="gs"><div class="gs-list">${guns.map(g => `<button class="${g === w ? 'on' : ''}" data-act="gs:${g.u}">${icon(g.k)}<span>${esc(I[g.k].n)}<small>${Math.round(g.dur ?? 100)}/${Math.round(g.dmax ?? 100)}</small></span></button>`).join('')}</div><div class="gs-main">`;
    h += `<div class="gs-head">${icon(w.k)}<div><h3>${esc(d.n)}</h3><div class="mut">${CAL[d.wp.cal].n} · ${raid ? 'cada troca leva 3 s parado' : 'trocas na hora'}</div><div class="gs-dur"><i style="width:${w.dur ?? 100}%"></i><b style="left:${w.dmax ?? 100}%"></b></div></div></div>`;
    h += '<h3>Encaixes</h3><div class="gs-slots">';
    for (const [s, n] of GUN.slots(w)) {
      const cur = s === 'mag' ? w.mag : (w.att || {})[s], opts = GUN.parts(w, s);
      h += `<div class="gs-slot"><span class="mut">${n}</span><div class="gs-cur">${cur ? `${icon(cur.k)}<b>${esc(I[cur.k].n)}</b>${s === 'mag' ? ` <small>${GUN.rounds(cur)}/${I[cur.k].mg.cap}</small>` : ''} <button class="mini" data-act="gsoff:${s}">Tirar</button>` : '<i class="mut">vazio</i>'}</div>
        <div class="gs-opts">${opts.map(p => `<button class="mini" data-act="gson:${p.u}" title="${esc(I[p.k].n)}">${icon(p.k)}${esc(I[p.k].n)}${s === 'mag' ? ` ${GUN.rounds(p)}/${I[p.k].mg.cap}` : ''}</button>`).join('') || '<small class="mut">nenhuma peça compatível com você</small>'}</div></div>`;
    }
    h += '</div><h3>Números</h3><div class="gs-stats">' + GUN.statRows(w).map(([a, b]) => `<div class="stat"><span>${a}</span><b>${b}</b></div>`).join('') + '</div>';
    const miss = (w.dmax ?? 100) - (w.dur ?? 100), kit = GUN.kit();
    h += '<h3>Conserto</h3>';
    if (miss <= .5) h += '<p class="good">No estado máximo.</p>';
    else {
      h += '<div class="row">';
      if (kit) { const a = Math.min(miss, kit.ch ?? I.gunkit.ch); h += `<button data-act="gskit">Kit de campo: +${Math.round(a)} (máximo cai ${(a * .2 * (1 - skl('armas') * .03)).toFixed(1)}) · ${kit.ch ?? I.gunkit.ch} pontos</button>`; }
      else h += '<span class="mut">Sem kit de reparo de campo.</span>';
      if (!raid) {
        const c = GUN.benchCost(w), okB = (S.mods.bancada || 0) >= 1 && haveCount('gunparts') >= c.parts && haveCount('tape') >= 1;
        h += `<button data-act="gsbench" ${okB ? '' : 'disabled'}>Bancada: ${c.parts} peça(s) de armamento + 1 fita${(S.mods.bancada || 0) < 1 ? ' (construa a bancada)' : ''}</button>`;
        h += `<button data-act="gsvolkov" ${money() >= GUN.volkovCost(w) ? '' : 'disabled'}>Volkov: ${fmt(GUN.volkovCost(w))} ₽</button>`;
      }
      h += '</div><p class="mut" style="font-size:12px">Kit de campo baixa o estado máximo. Bancada e Volkov restauram sem perda. Arma gasta trava mais e vale menos.</p>';
    }
    panel('Armeiro', h + '</div></div>', () => GUN.smith(GUN.sel), 'gs');
  },
  refresh() { if (PANEL.id === 'gs') GUN.smith(GUN.sel); },
  findPart(u) { for (const g of GUN.srcGrids()) for (const e of g.items) if (e.it.u === u) return { g, it: e.it, e }; return null; },
};
Object.assign(ACT, {
  gsopen() { INV.hide(); GUN.smith(GUN.sel); },
  gs(u) { GUN.smith(GUN.allGuns().find(g => g.u === u)); },
  gson(u) {
    const w = GUN.sel, f = GUN.findPart(u); if (!w || !f) return; const d = I[f.it.k];
    if (d.mg ? !GUN.magFits(w, f.it) : !(d.at && GUN.fits(w, f.it))) { toast('Essa peça não serve nessa arma.'); return; }
    if (d.mg) { GUN.insertMag(w, f); GUN.refresh(); return; }
    GUN.attachFrom(w, f); if (GAME.mode !== 'raid') { save(); GUN.refresh(); }
  },
  gsoff(s) {
    const w = GUN.sel; if (!w) return;
    const go = () => { if (!GUN.owned(w)) return; const p = s === 'mag' ? w.mag : (w.att || {})[s]; if (!p) return; if (s === 'mag') w.mag = null; else w.att[s] = null; GUN.give(p); AU.play('chamber'); GUN.refresh(); onInvChange(); };
    if (GAME.mode === 'raid' && s !== 'mag') RAID.startUse(w, { t: 3, name: 'Desmontando', still: true, fn: go }); else go();
    if (GAME.mode !== 'raid') save();
  },
  gskit() { if (GUN.sel) GUN.kitFix(GUN.sel); },
  gsbench() { if (GUN.sel) GUN.benchFix(GUN.sel); },
  gsvolkov() { if (GUN.sel) GUN.volkovFix(GUN.sel); },
});
