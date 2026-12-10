'use strict';
// ============ ZONA CINZA — garagem do UAZ: destino, equipamento (próprio ou kit de saqueador), seguro e viagem ============
// Kit de saqueador: grátis, fraco, sem bolso seguro, só de dia. O que extrair vai para o porta-malas; o seu equipamento fica no abrigo.
// Seguro (Volkov): 12% do valor. Se morrer, cada item segurado volta com 70% (Lesnoye) ou 55% (Vostok-12) de chance, 24 h depois.
// UAZ gasta meio galão por viagem (ida e volta). Sem diesel, vai a pé: 2 h para ir e 2 h para voltar.

const INS_FEE = .12, INS_DELAY = 1440, UAZ_TANK = 2, UAZ_TRIP = .5, FOOT_MIN = 120;
// eq: slot → [item, estado 0–1]; items: [item, qtd, cartuchos no pente]
const KITS = [
  { n: 'Caçador', d: 'Mosin velha e roupa de trabalho.', eq: { prim: ['mosin', .6], coat: ['telogreika', .45], hat: ['gorro', .6], boots: ['galocha', .5], melee: ['knife', 1] }, items: [['a76254', 10], ['bandage', 1], ['water', 1]] },
  { n: 'Pistoleiro', d: 'Makarov, dois pentes e uma sacola.', eq: { sec: ['makarov', .7], pack: ['sacola', 1], coat: ['sobretudo', .4], gloves: ['luvas_la', .5], boots: ['coturno', .45], melee: ['pipe', 1] }, items: [['mag_pm', 1, 8], ['a918', 16], ['bandage', 1], ['tushonka', 1]] },
  { n: 'Espingardeiro', d: 'IZh-81 e colete de carga.', eq: { prim: ['izh81', .65], rig: ['rig', 1], hat: ['ushanka', .5], boots: ['coturno', .5], melee: ['hatchet', 1] }, items: [['a12', 12], ['ai2', 1], ['water', 1]] },
  { n: 'Vigia', d: 'TT-33, capa de chuva e sacola.', eq: { sec: ['tokarev', .6], pack: ['sacola', 1], coat: ['capa', .5], hat: ['gorro', .5], boots: ['galocha', .6], melee: ['knife', 1] }, items: [['mag_tt', 1, 8], ['a76225', 16], ['bandage', 2]] },
  { n: 'Miliciano', d: 'SKS gasta e telogreika.', eq: { prim: ['sks', .55], coat: ['telogreika', .5], gloves: ['luvas_la', .4], boots: ['coturno', .4], melee: ['pipe', 1] }, items: [['a76239', 20], ['bandage', 1], ['tea', 1]] },
];

const UAZ = {
  sel: { map: 'lesnoye', when: 'now', kit: -1, ins: {} }, insBack: 0,
  kits() { const p = Math.floor(S.clock / 720); if (S.kits.p !== p || S.kits.list.length < 3) { S.kits = { p, list: KITS.map((_, i) => i).sort(() => Math.random() - .5).slice(0, 3) }; if (!S.kits.list.includes(this.sel.kit)) this.sel.kit = -1; } return S.kits.list; },
  trip() { return S.uaz.f >= UAZ_TRIP - 1e-6 ? TRAVEL_MIN : FOOT_MIN; },
  insList() {
    const L = [], add = (it, where) => { const d = I[it.k]; if (d.nosell || it.k === 'rub' || it.k === 'usd') return; const v = itemValue(it); if (v >= 1500) L.push({ it, v, where }); };
    for (const s in S.eq) if (s !== 'pouch' && S.eq[s]) add(S.eq[s], 'equipado');
    for (const g of [S.pockets, S.eq.rig && S.eq.rig.g, S.eq.pack && S.eq.pack.g]) if (g) for (const e of g.items) add(e.it, 'bagagem');
    return L.sort((a, b) => b.v - a.v);
  },
  kitBuild(i) {
    const K = KITS[i], eq = {}; for (const s in S.eq) eq[s] = null; const pockets = newGrid(hasPerk('bolsos') ? 5 : 4, 1);
    for (const [slot, [k, fr]] of Object.entries(K.eq)) {
      const it = mkItem(k), d = I[k];
      if (d.cl) it.dur = Math.max(1, Math.round(d.cl.dur * fr * rnd(.85, 1.1)));
      if (d.wp) { it.dmax = rint(72, 88); it.dur = Math.round(it.dmax * fr); const h = GUN.holder(it); if (h) h.o.rd = 'N'.repeat(h.cap); }
      eq[slot] = it;
    }
    for (const [k, n, rd] of K.items) {
      const it = I[k].am ? GUN.mkAmmo(k, n, 'N') : mkItem(k, n); if (rd) it.rd = 'N'.repeat(rd);
      for (const g of [eq.rig && eq.rig.g, pockets, eq.pack && eq.pack.g]) if (g && !gridAdd(g, it)) break;
    }
    return { eq, pockets };
  },
  kitText(i) { const K = KITS[i]; return [...Object.values(K.eq).map(([k]) => I[k].n), ...K.items.map(([k, n]) => I[k].n + (n > 1 ? ' x' + n : ''))].join(', '); },
  warnings(kit) {
    const warn = [];
    if (kit < 0) {
      const P = S.eq, w = P.prim || P.sec;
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
      const noCl = CLOTH_SLOTS.filter(k => !S.eq[k]).map(k => ({ hat: 'gorro', coat: 'casaco', gloves: 'luvas', boots: 'botas' })[k]); if (noCl.length) warn.push(`Sem ${noCl.join(', ')}: vai passar frio.`);
      if (!findCarry(it => it.k === 'matches') && findCarry(it => I[it.k].fire)) warn.push('Leva fogareiro ou lenha, mas não leva fósforos.');
      if (!P.pouch) warn.push('Sem bolso seguro.');
    }
    if (S.hp < maxHp() * .6) warn.push('Você está ferido.'); if (S.en < 50 || S.hy < 50) warn.push('Você está com fome ou sede: coma e beba antes (dá +4 kg de carga acima de 70).');
    const wd = S.w; if (wd.fa || wd.fl) warn.push('Você tem uma fratura sem tratar.'); if (wd.inf >= 10) warn.push('Você está com infecção.'); if (wd.sprain) warn.push('Tornozelo torcido.');
    return warn;
  },
  open() {
    const sel = this.sel, kits = this.kits(), when = sel.when || 'now', trip = this.trip(), wait = SV.waitFor(when, trip), arr = S.clock + wait + trip, night = SV.isNight(arr);
    if (night && sel.kit >= 0) sel.kit = -1;
    const kit = sel.kit, foot = trip > TRAVEL_MIN, fatA = Math.min(100, S.fat + (wait + trip) * .07 * SV.dv('fat') + (foot ? 6 : 0)), warn = this.warnings(kit);
    let h = '<h3>Destino</h3><div class="cards">' + Object.entries(MAPS).map(([id, m]) => {
      const lock = S.level < m.lvl;
      return `<div class="card ${sel.map === id ? 'sel' : ''} ${lock ? 'lock' : ''}"><h4>${m.n} <span class="mut">· ${m.s}</span></h4><p style="font-size:13px">${m.d}</p><div class="mut" style="font-size:12px">Duração ${m.time / 60} min · risco ${'●'.repeat(m.risk)}${'○'.repeat(3 - m.risk)} · seguro devolve ${Math.round(m.ins * 100)}%${lock ? ` · requer nível ${m.lvl}` : ''}</div><div class="row"><button ${lock ? 'disabled' : ''} data-act="rsel:${id}">${sel.map === id ? 'Selecionado' : 'Selecionar'}</button></div></div>`;
    }).join('') + '</div>';
    const opt = (k, t) => { const wa = SV.waitFor(k, trip), a = S.clock + wa + trip; return `<button class="${when === k ? 'on' : ''}" data-act="rwhen:${k}">${t}<br><small>chega ${SV.hhmm(a)} · ${SV.isNight(a) ? 'noite' : 'dia'}${wa ? ' · espera ' + SV.dur(wa) : ''}</small></button>`; };
    h += `<h3>Hora · agora ${SV.stamp()}</h3><div class="tabs">${opt('now', 'Partir agora')}${opt('day', 'Chegar de dia')}${opt('night', 'Chegar à noite')}</div>
      <p class="mut" style="font-size:12px">${foot ? '<span class="am">Sem diesel no UAZ: vai a pé, 2 h para ir e 2 h para voltar.</span>' : 'De UAZ: 1 h para ir e 1 h para voltar.'} Chegada: <b>${SV.stamp(arr)}</b>, ${Math.round(SV.air(arr))} °C${night ? ' · noite: mais cinzentos, mais saque, +25% XP' : ''}. Cansaço ao chegar: ${Math.round(fatA)}%.</p>`;
    if (fatA > 60) warn.push(`Você vai chegar ${fatA > 85 ? 'exausto' : 'cansado'}: o fôlego volta mais devagar.`);
    // equipamento
    const w = S.eq.prim || S.eq.sec;
    h += `<h3>Equipamento</h3><div class="cards kits"><div class="card ${kit < 0 ? 'sel' : ''}"><h4>Meu equipamento</h4><p style="font-size:13px">${w ? I[w.k].n : 'sem arma de fogo'} · ${carryWeight().toFixed(1).replace('.', ',')} kg</p><div class="mut" style="font-size:12px">Se morrer: ${(DEATH_OPTS[S.diff.death] || DEATH_OPTS.pouch).toLowerCase()}. Dá para pôr seguro.</div><div class="row"><button data-act="ukit:-1">${kit < 0 ? 'Escolhido' : 'Escolher'}</button></div></div>`;
    h += kits.map(i => `<div class="card ${kit === i ? 'sel' : ''} ${night ? 'lock' : ''}"><h4>Kit · ${KITS[i].n}</h4><p style="font-size:13px">${KITS[i].d}</p><div class="mut" style="font-size:12px">${this.kitText(i)}.<br>Grátis · sem bolso seguro · o que trouxer vai para o porta-malas.${night ? ' <b>Só de dia.</b>' : ''}</div><div class="row"><button ${night ? 'disabled' : ''} data-act="ukit:${i}">${kit === i ? 'Escolhido' : 'Escolher'}</button></div></div>`).join('') + '</div>';
    h += `<p class="mut" style="font-size:12px">Os kits de saqueador mudam a cada 12 h. Com um kit, o seu equipamento fica guardado no abrigo e não corre risco.</p>`;
    // seguro
    if (kit < 0) {
      const L = this.insList(), on = L.filter(x => sel.ins[x.it.u]), cost = Math.round(on.reduce((a, x) => a + x.v, 0) * INS_FEE), m = MAPS[sel.map];
      h += `<h3>Seguro · Volkov</h3><p class="mut" style="font-size:12px">${Math.round(INS_FEE * 100)}% do valor de cada item. Se você morrer ou sumir em ${m.n}, cada item segurado tem ${Math.round(m.ins * 100)}% de chance de voltar, 24 h depois (mochilas e coletes voltam vazios; segure o conteúdo à parte).</p>`;
      h += L.length ? `<div class="insl">${L.map(x => `<button class="${sel.ins[x.it.u] ? 'on' : ''}" data-act="uins:${x.it.u}">${icon(x.it.k)}<span>${esc(I[x.it.k].n)}${x.it.n > 1 ? ' x' + x.it.n : ''}</span><small>${x.where} · ${fmt(x.v)} ₽ → ${fmt(Math.round(x.v * INS_FEE))} ₽</small></button>`).join('')}</div>
        <div class="row"><button data-act="uinsall:1">Segurar tudo</button><button data-act="uinsall:0">Nenhum</button><span class="${cost > money() ? 'bad' : ''}" style="margin-left:auto">Total: <b>${fmt(cost)} ₽</b> (${on.length} item(ns))</span></div>` : '<p class="mut">Nada de valor para segurar.</p>';
    }
    // UAZ
    const fuel = haveCount('fuel');
    h += `<h3>UAZ-469</h3><div class="stat"><span>Tanque</span><b>${S.uaz.f.toFixed(1).replace('.', ',')} / ${UAZ_TANK} galões</b></div><div class="prog"><i style="width:${100 * S.uaz.f / UAZ_TANK}%"></i></div>
      <p class="mut" style="font-size:12px">Ida e volta gastam meio galão.</p><div class="row"><button data-act="ufuel" ${fuel && S.uaz.f <= UAZ_TANK - 1 + 1e-6 ? '' : 'disabled'}>Abastecer 1 galão (você tem ${fuel})</button><button data-act="utrunk">Porta-malas (${S.trunk.items.length})</button></div>`;
    h += `<h3>Checagem</h3>${warn.length ? `<ul class="bad">${warn.map(x => `<li>${x}</li>`).join('')}</ul>` : '<p class="good">Tudo em ordem.</p>'}`;
    h += `<div class="row"><button class="pri" data-act="rgo">${foot ? 'Partir a pé' : 'Partir no UAZ'}</button></div>`;
    panel('Garagem · UAZ-469', h, null, 'raid');
  },
  go() {
    const sel = this.sel, kit = sel.kit, trip = this.trip(), wait = SV.waitFor(sel.when || 'now', trip);
    if (S.level < MAPS[sel.map].lvl) return;
    if (kit >= 0 && SV.isNight(S.clock + wait + trip)) { toast('Kit de saqueador só de dia.', 'bad'); return; }
    this.clearIns();
    let cost = 0, chosen = [];
    if (kit < 0) { chosen = this.insList().filter(x => sel.ins[x.it.u]); cost = Math.round(chosen.reduce((a, x) => a + x.v, 0) * INS_FEE); if (cost > money()) { toast('Rublos insuficientes para o seguro.', 'bad'); AU.play('deny'); return; } }
    closePanel();
    if (cost) { pay(cost); for (const x of chosen) x.it.ins = 1; S.rep.volkov = Math.min(1, S.rep.volkov + cost / 8e6); toast(`Seguro pago ao Volkov: ${fmt(cost)} ₽ (${chosen.length} item(ns)).`); }
    SV.advance(wait, { base: true });
    if (trip === TRAVEL_MIN) S.uaz.f = Math.max(0, Math.round((S.uaz.f - UAZ_TRIP) * 100) / 100); else S.fat = Math.min(100, S.fat + 6);
    SV.advance(trip, { travel: true });
    if (kit >= 0) { const K = this.kitBuild(kit); S.kitBak = { eq: S.eq, pockets: S.pockets, n: KITS[kit].n }; S.eq = K.eq; S.pockets = K.pockets; S.kits.list = []; }
    sel.when = 'now'; sel.ins = {}; sel.kit = -1; this.insBack = 0;
    if (trip === TRAVEL_MIN) AU.play('engine');
    RAID.trip = trip; RAID.start(sel.map, SV.isNight());
  },
  clearIns() { const clr = it => { delete it.ins; if (it.g) for (const e of it.g.items) clr(e.it); }; for (const s in S.eq) if (S.eq[s]) clr(S.eq[s]); for (const e of S.pockets.items) clr(e.it); },
  // morte com o próprio equipamento: sorteia o que o seguro devolve
  insureLoss(keep) {
    this.insBack = 0; if (S.kitBak) return;
    const p = MAPS[RAID.map].ins || .6, back = [];
    const take = it => { if (it.ins && chance(p)) { const c = JSON.parse(JSON.stringify(it)); delete c.ins; if (c.g) c.g = newGrid(c.g.w, c.g.h); delete c.jam; c.fir = false; reUid(c); back.push(c); } if (it.g) for (const e of it.g.items) take(e.it); };
    for (const s in S.eq) if (S.eq[s] && !keep.includes(s)) take(S.eq[s]);
    for (const e of S.pockets.items) take(e.it);
    for (const c of back) S.insQ.push({ at: S.clock + INS_DELAY + (RAID.trip || TRAVEL_MIN), it: c });
    this.insBack = back.length;
  },
  // fim da saída: com kit, o que voltou vai ao porta-malas e o equipamento próprio volta ao corpo
  afterRaid(kind) {
    const B = S.kitBak;
    if (B) {
      delete S.kitBak; let lost = 0;
      if (kind === 'extract') { const all = []; for (const s in S.eq) if (S.eq[s]) all.push(S.eq[s]); for (const e of S.pockets.items) all.push(e.it); for (const it of all) { delete it.jam; if (gridAdd(S.trunk, it) && gridAdd(S.stash, it)) lost++; } }
      S.eq = B.eq; S.pockets = B.pockets;
      if (lost) BASE.news.push([`O porta-malas e o depósito lotaram: ${lost} item(ns) ficaram para trás.`, 'bad']);
    }
    this.clearIns();
  },
};

Object.assign(ACT, {
  rsel(m) { UAZ.sel.map = m; UAZ.open(); },
  rwhen(k) { UAZ.sel.when = k; UAZ.open(); },
  ukit(i) { UAZ.sel.kit = +i; UAZ.open(); },
  uins(u) { UAZ.sel.ins[u] = !UAZ.sel.ins[u]; UAZ.open(); },
  uinsall(on) { UAZ.sel.ins = {}; if (+on) for (const x of UAZ.insList()) UAZ.sel.ins[x.it.u] = true; UAZ.open(); },
  ufuel() { if (!haveCount('fuel') || S.uaz.f > UAZ_TANK - 1 + 1e-6) return; HO.doAct('Abastecendo o UAZ', 3, 'pour', () => { if (!haveCount('fuel')) return; takeItems('fuel', 1); S.uaz.f = Math.min(UAZ_TANK, S.uaz.f + 1); save(); UAZ.open(); }, { aim: Math.atan2(UAZ_AT[1] - HO.P.y, UAZ_AT[0] - HO.P.x) }); AU.play('pour'); },
  utrunk() { closePanel(); INV.show({ title: 'Porta-malas do UAZ', sub: 'o que você trouxe com o kit de saqueador', grid: S.trunk }); },
  rgo() { UAZ.go(); },
});
