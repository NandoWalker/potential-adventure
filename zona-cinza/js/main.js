'use strict';
// ============ ZONA CINZA — estado, salvamento, missões, interface geral e laço principal ============
const SAVE_KEY = 'zonacinza.save.v1';
const GAME = { mode: 'load', paused: false, t: 0 };
let S = null;

// ---------- salvamento ----------
function newSave() {
  const s = { v: 7, ct: 0, str: 0, yr0: 0, wseed: rint(1, 999999), created: Date.now(), t: Date.now(), level: 1, xp: 0, perks: {}, sk: {}, hp: 100, en: 90, hy: 90,
    clock: CLOCK_START, fat: 10, heat: 100, wet: 0, warm: 0, w: newWounds(), diff: { ...DIFF.stalker, preset: 'stalker' },
    eq: { hat: null, helm: null, mask: null, coat: null, armor: null, rig: null, gloves: null, boots: null, pack: null, belt: null, prim: null, sec: null, melee: null, q0: null, q1: null, q2: null, q3: null, q4: null, q5: null },
    pockets: newGrid(4, 1), stash: newGrid(10, 30), mods: { estoque: 1 }, crafts: {}, water: { t: CLOCK_START, n: 0 },
    rep: { volkov: 0, irina: 0, tolik: 0 }, quests: {}, stats: { raids: 0, surv: 0, deaths: 0, mia: 0, kills: 0, elders: 0, earned: 0 }, intro: false };
  return fixSave(s);
}
function fixSave(s) {
  for (const k in SKILLS) if (!s.sk[k]) s.sk[k] = { lv: 0, xp: 0 };
  // v2: relógio do jogo, ferimentos, frio, cansaço, roupas e dificuldade
  for (const k of [...CLOTH_SLOTS]) if (!(k in s.eq)) s.eq[k] = null;
  if (s.clock == null) s.clock = CLOCK_START; if (s.fat == null) s.fat = 10; if (s.heat == null) s.heat = 100; if (s.wet == null) s.wet = 0; if (s.warm == null) s.warm = 0;
  s.w = Object.assign(newWounds(), s.w || {}); if (!s.diff) s.diff = { ...DIFF.stalker, preset: 'stalker' };
  for (const id in s.crafts) { const c = s.crafts[id]; if (c && c.end > 1e9) c.end = s.clock + Math.max(0, (c.end - Date.now()) / 1000); }
  if (!s.water || s.water.t > 1e9) s.water = { t: s.clock, n: s.water ? s.water.n : 0 };
  if ((s.v || 1) < 2) { for (const [k, n] of [['gorro', 1], ['telogreika', 1], ['luvas_la', 1], ['coturno', 1], ['primus', 1], ['kasha', 2], ['tea', 2], ['tourniquet', 1], ['splint', 1], ['pills', 1]]) addMany(s.stash, k, n); s.v = 2; s.migrated = 1; }
  // v3: pentes como itens, qualidade de munição, desgaste e acessórios
  if ((s.v || 1) < 3) {
    const fixW = it => {
      const d = I[it.k]; if (!d) return;
      if (d.wp) {
        const n = it.ammo || 0; delete it.ammo; if (it.dur == null) { it.dur = 100; it.dmax = 100; } if (it.dmax == null) it.dmax = 100;
        if (!it.att) { it.att = {}; for (const sl in d.wp.def || {}) it.att[sl] = mkItem(d.wp.def[sl]); }
        if (d.wp.internal) { if (it.rd == null) it.rd = 'N'.repeat(Math.min(n, d.wp.mag)); }
        else if (it.mag === undefined) { it.mag = mkItem(d.wp.mags[0]); it.mag.rd = 'N'.repeat(Math.min(n, I[d.wp.mags[0]].mg.cap)); }
      }
      if (it.g) for (const e of it.g.items) fixW(e.it);
    };
    for (const g of [s.stash, s.pockets]) for (const e of g.items) fixW(e.it); for (const k in s.eq) if (s.eq[k]) fixW(s.eq[k]);
    for (const [k, n] of [['mag_pm', 2], ['gunkit', 1]]) addMany(s.stash, k, n);
    s.v = 3; s.migrated = (s.migrated || 0) | 2;
  }
  // v4: abrigo em dois níveis, salas bloqueadas, diesel, refugiados, UAZ e seguro
  if ((s.v || 1) < 4) {
    const rooms = {}, M = s.mods || {}, open = id => rooms[id] = 1;
    if (M.gerador || M.ventilacao || M.agua) open('maq'); if (M.bancada) open('ofi'); if (M.medico) open('enf'); if (M.cozinha) open('ref'); if (M.tiro) open('tiro');
    s.rooms = rooms; for (const [k, n] of [['pa', 1], ['tabuas', 2], ['fuel', 1]]) addMany(s.stash, k, n);
    s.v = 4; s.migrated = (s.migrated || 0) | 4;
  }
  // v5: mochilas definem grade, bolsos seguros, atalhos e carga; o antigo bolso seguro sai; consumíveis empilham
  if ((s.v || 1) < 5) {
    const extra = [], bonus = [];
    if (s.eq.pouch) { const p = s.eq.pouch; if (p.g) extra.push(...p.g.items.map(e => e.it)); if (p.k === 'maleta') bonus.push('expedicao'); }
    delete s.eq.pouch;
    const scrub = g => { if (!g) return; g.items = g.items.filter(e => { if (e.it.k === 'pouch' || e.it.k === 'maleta') { if (e.it.g) extra.push(...e.it.g.items.map(x => x.it)); if (e.it.k === 'maleta') bonus.push('expedicao'); return false; } if (I[e.it.k].pk) extra.push(...fitPack(e.it)); return true; }); };
    for (const g of [s.stash, s.pockets, s.trunk, s.bau]) scrub(g);
    for (const k of ['rig', 'pack']) if (s.eq[k]) { if (I[s.eq[k].k].pk) extra.push(...fitPack(s.eq[k])); scrub(s.eq[k].g); }
    for (const g of [s.stash, s.trunk, s.bau]) if (g) compactGrid(g);
    for (const it of extra) gridAdd(s.stash, it); for (const k of bonus) addMany(s.stash, k, 1);
    s.v = 5; s.migrated = (s.migrated || 0) | 8; s.migBonus = bonus.length;
  }
  // v6: estações, clima e mundo vivo (Etapa 4) — o ano começa no outono do dia atual
  if (s.yr0 == null) s.yr0 = Math.floor((s.clock || 0) / 1440) * 1440;
  if (!s.wseed) s.wseed = rint(1, 999999);
  if ((s.v || 1) < 6) { s.v = 6; s.migrated = (s.migrated || 0) | 16; }
  // v7: pilhas, contaminação, fragmentos, estresse, arrombamento e laboratório (Etapa 4B)
  if (!('belt' in s.eq)) s.eq.belt = null; if (s.ct == null) s.ct = 0; if (s.str == null) s.str = 0;
  s.lab = Object.assign({ pts: 0, known: {}, done: {}, job: null }, s.lab || {}); s.desc = s.desc || { a: 0 };
  if ((s.v || 1) < 7) {
    const dev = it => { const d = I[it.k]; if (!d) return; if (d.dev && !('bat' in it)) it.bat = mkItem('pilha'); if (it.g) for (const e of it.g.items) dev(e.it); };
    for (const g of [s.stash, s.pockets, s.trunk, s.bau]) if (g) for (const e of g.items) dev(e.it); for (const k in s.eq) if (s.eq[k]) dev(s.eq[k]);
    for (const [k, n] of [['pilha', 3], ['gazua', 1], ['cistamina', 2]]) addMany(s.stash, k, n);
    s.v = 7; s.migrated = (s.migrated || 0) | 32;
  }
  for (let i = 0; i < QUICK_MAX; i++) if (!(('q' + i) in s.eq)) s.eq['q' + i] = null;
  for (const k in MODS) if (!(k in s.mods)) s.mods[k] = 0;
  for (const k in TRADERS) if (!(k in s.rep)) s.rep[k] = 0;
  BASE.fix(s);
  // novos ids para evitar colisão com o contador desta sessão
  const walk = g => { for (const e of g.items) { reUid(e.it); delete e.it.hidden; delete e.it.price; } };
  walk(s.stash); walk(s.pockets); walk(s.trunk); walk(s.bau); for (const k in s.eq) if (s.eq[k]) reUid(s.eq[k]); if (s.lab.job && s.lab.job.it) reUid(s.lab.job.it);
  return s;
}
function starterKit() {
  S.eq.sec = mkItem('makarov'); S.eq.sec.mag.rd = 'N'.repeat(8);
  S.eq.hat = mkItem('gorro'); S.eq.coat = mkItem('telogreika'); S.eq.gloves = mkItem('luvas_la'); S.eq.boots = mkItem('coturno');
  S.eq.melee = mkItem('pipe'); S.eq.pack = mkItem('sacola'); S.eq.q0 = mkItem('bandage', 2);
  const m2 = mkItem('mag_pm'); m2.rd = 'N'.repeat(8); gridAdd(S.pockets, m2); gridAdd(S.pockets, mkItem('bandage', 1)); gridAdd(S.pockets, mkItem('a918', 24));
  addMany(S.eq.pack.g, 'water', 1); addMany(S.eq.pack.g, 'tushonka', 1);
  for (const [k, n] of [['rub', 15000], ['a918', 60], ['mag_pm', 1], ['bandage', 3], ['ai2', 1], ['water', 3], ['tushonka', 2], ['kasha', 2], ['tea', 2], ['coffee', 1], ['hardhat', 1], ['firewood', 4], ['nails', 4], ['tabuas', 4], ['pa', 1], ['tape', 1], ['cloth', 2], ['matches', 2], ['knife', 1], ['primus', 1], ['tourniquet', 1], ['splint', 1], ['pills', 1], ['pilha', 3], ['cistamina', 1]]) addMany(S.stash, k, n);
}
function save() { if (!S || GAME.mode === 'raid') return; S.t = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
function saveForRaid() { S.t = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function loadSave() { try { const j = localStorage.getItem(SAVE_KEY); return j ? fixSave(JSON.parse(j)) : null; } catch (e) { return null; } }

// ---------- personagem ----------
const hasPerk = k => !!(S && S.perks[k]);
const skl = k => S.sk[k].lv;
const maxHp = () => 100 + (hasPerk('coracao') ? 20 : 0) + ZB.fx().hp;
const carryCap = () => Math.round((32 + skl('vigor') * .8 + (hasPerk('mula') ? 12 : 0) + packDef().cap + ZB.fx().cap + SV.capMod()) * 10) / 10;
const maxStam = () => 100 * (1 + skl('resist') * .02) * (hasPerk('pulmao') ? 1.3 : 1) * (S.fat > 85 ? .8 : 1) * (GAME.mode === 'raid' && RAID.rested ? 1.1 : 1) * ZB.fx().stam;
const perkPts = () => S.level - 1 - Object.keys(S.perks).length;
const skNeed = lv => 40 + lv * 30;
function gainSk(k, a) {
  const s = S.sk[k]; if (!s || s.lv >= 20) return;
  s.xp += a * (S.mods.ventilacao ? 1.2 : 1);
  if (s.xp >= skNeed(s.lv)) { s.xp -= skNeed(s.lv); s.lv++; toast(`${SKILLS[k].n} subiu para o nível ${s.lv}`, 'xp'); AU.play('quest', .5); }
}
function gainXP(n, why = 'outros') {
  n = Math.round(n); if (n <= 0) return;
  if (GAME.mode === 'raid') RAID.xp[why] = (RAID.xp[why] || 0) + n;
  S.xp += n;
  while (S.xp >= xpForLevel(S.level)) { S.xp -= xpForLevel(S.level); S.level++; toast(`<b>Nível ${S.level}!</b> +1 ponto de talento (C)`, 'xp'); AU.play('level'); }
}
function traderLL(tr) { let ll = 1; for (let l = 2; l <= 3; l++) if (S.level >= LL_REQ[l].lvl && S.rep[tr] >= LL_REQ[l].rep) ll = l; return ll; }
function playerLook() {
  const e = S.eq;
  const coat = e.coat ? { telogreika: '#454c3a', sobretudo: '#5a5446', parka: '#506244', capa: '#4f5a3a', tulup: '#8a6a48' }[e.coat.k] : '#6a6455';
  const hat = e.hat ? { ushanka: 'ushanka', ushanka_l: 'ushanka', gorro: 'gorro', balaclava: 'balaclava' }[e.hat.k] : null;
  return { jacket: coat || '#4b5638', pants: '#3b3f31', hat: e.helm ? null : hat, helm: e.helm ? I[e.helm.k].ic : null, mask: !!e.mask, armor: !!e.armor, pack: e.pack ? (I[e.pack.k].look || 'small') : null };
}
function gunKind(it) { if (!it) return null; const d = I[it.k]; return d.wp ? d.wp.cls : d.ml ? d.ml.spr : null; }

// ---------- itens: usar, localizar ----------
function locateItem(it) {
  for (const s in S.eq) if (S.eq[s] === it) return { slot: s, it };
  for (const g of [...carryGrids(), S.stash]) if (g.items.some(e => e.it === it)) return { g, it };
  return null;
}
function removeOne(it) { if (it.n > 1) { it.n--; return; } const f = locateItem(it); if (!f) return; if (f.slot) S.eq[f.slot] = null; else gridRemove(f.g, it); }
const haveCount = (k, fir) => gridCount(S.stash, k, fir) + carryCount(k, fir);
function takeItems(k, n, fir) { for (const g of [S.stash, ...carryGrids()]) { n = gridTake(g, k, n, fir); if (!n) break; } return n; }
function useItem(it, f) {
  const d = I[it.k], raid = GAME.mode === 'raid';
  if (d.fire) { if (raid) SV.lightFire(it); else toast('No abrigo, cozinhe na cozinha. Na zona, isto acende fogo.'); return; }
  if (d.sew) { if (raid) RAID.startUse(it, { t: 6, name: 'Remendando', fn: () => { if (locateItem(it) && SV.sew(it)) { ZB.sewCharge(it); onInvChange(); } } }); else if (SV.sew(it)) { ZB.sewCharge(it); if (INV.open) INV.render(); onInvChange(); } return; }
  if (d.smoke) { if (!raid) { toast('No abrigo não há estresse: guarde as papirosas para a zona ou para o escambo.'); return; } RAID.startUse(it, { t: 4, name: 'Fumando', fn: () => { if (!locateItem(it)) return; removeOne(it); S.str = Math.max(0, (S.str || 0) - d.smoke); toast('Uma tragada funda. Mais calmo.', 'good'); onInvChange(); } }); return; }
  if (!d.med && !d.fd) return;
  if (d.fd && !raid) { // no abrigo não há fome nem sede: só a refeição quente conta, como preparo para a incursão
    if (!d.fd.warm) { toast('No abrigo você não passa fome nem sede. Leve para a zona, ou coma algo quente antes de sair.'); return; }
    (S.comfort = S.comfort || {}).meal = S.clock; removeOne(it); AU.play(d.fd.hy > 20 ? 'drink' : 'eat'); toast('Refeição quente: na próxima incursão, fome e sede caem pela metade na primeira meia hora (vale por 6 h).', 'good');
    if (INV.open) INV.render(); onInvChange(); return;
  }
  if (d.med && !SV.medNeed(d)) { toast(SV.medWhy(d)); return; }
  if (raid) { RAID.startUse(it); return; }
  applyItem(it);
}
function applyItem(it) {
  const d = I[it.k], mh = maxHp(), mult = 1 + skl('medic') * .03 + (hasPerk('cirurgiao') ? .3 : 0), raid = GAME.mode === 'raid';
  let consume = true;
  if (d.med) {
    const m = d.med;
    SV.applyMed(d);
    if (d.ch) { it.ch = (it.ch ?? d.ch) - 1; consume = it.ch <= 0; }
    if (m.hp) {
      const need = mh - S.hp;
      if (m.res) { const used = Math.min(it.res, Math.max(0, need) / mult); S.hp = Math.min(mh, S.hp + used * mult); it.res -= used; consume = it.res <= .5; }
      else S.hp = Math.min(mh, S.hp + m.hp * mult);
    }
    if (raid) { const B = RAID.P.buffs; if (m.regen) B.regen = Math.max(B.regen || 0, m.regen); if (m.stim) B.stim = Math.max(B.stim || 0, m.stim); if (m.psiImm) B.psiImm = Math.max(B.psiImm || 0, m.psiImm); if (m.ctBlock) B.ctBlock = Math.max(B.ctBlock || 0, m.ctBlock); }
    gainSk('medic', 4); AU.play('heal');
  }
  if (d.fd) {
    const f = d.fd; SV.applyFood(d);
    if (f.psiImm && raid) RAID.P.buffs.psiImm = Math.max(RAID.P.buffs.psiImm || 0, f.psiImm);
    gainSk('metab', 3); AU.play(f.hy > 20 ? 'drink' : 'eat');
  }
  if (consume) removeOne(it);
  if (INV.open) INV.render(); onInvChange();
}
function dropToGround(f) { if (GAME.mode !== 'raid') return false; return RAID.drop(f); }
function onPickup(it) { }
let saveTimer = 0;
function onInvChange() { fixQuick(); if (GAME.mode === 'base') { saveTimer = .5; HO.hud(); } else if (GAME.mode === 'raid') RAID.hudT = 0; }

// ---------- missões ----------
const zoneText = (map, z) => z === 'posto' ? 'o posto militar' : z;
function questVisible(q) { return !q.req || q.req.every(r => S.quests[r] && S.quests[r].st === 'done'); }
function questReady(q) { const st = S.quests[q.id]; return st && st.st === 'active' && q.obj.every((o, i) => st.p[i] >= (o.n || 1)); }
function objText(q, i) {
  const o = q.obj[i], st = S.quests[q.id], p = st ? st.p[i] : 0, n = o.n || 1;
  switch (o.t) {
    case 'kill': return `Matar ${o.foe ? FOES[o.foe].n.toLowerCase() : 'cinzentos'}${o.map ? ' em ' + MAPS[o.map].n : ''}: ${p}/${n}`;
    case 'hand': return `Entregar ${I[o.item].n}${o.fir ? ' <span class="good">(✓ encontrado na zona)</span>' : ''}: ${p}/${n}`;
    case 'visit': return `Visitar ${zoneText(o.map, o.zone)} em ${MAPS[o.map].n}: ${p ? 'feito' : 'pendente'}`;
    case 'extract': return `Sobreviver e sair de ${MAPS[o.map].n}: ${p}/${n}`;
  }
  return '';
}
function questProgress(type, data) {
  for (const q of QUESTS) {
    const st = S.quests[q.id]; if (!st || st.st !== 'active') continue;
    q.obj.forEach((o, i) => {
      if (o.t !== type || st.p[i] >= (o.n || 1)) return;
      if (type === 'kill' && ((o.foe && o.foe !== data.foe) || (o.map && o.map !== data.map))) return;
      if ((type === 'visit' && (o.map !== data.map || o.zone !== data.zone)) || (type === 'extract' && o.map !== data.map)) return;
      st.p[i]++; toast(`Missão "${q.n}": ${objText(q, i)}`, 'good'); if (questReady(q)) { toast(`Missão "${q.n}" pronta para entregar a ${TRADERS[q.tr].n}`, 'xp'); AU.play('quest', .6); }
    });
  }
}
function questAccept(id) { const q = QUESTS.find(q => q.id === id); S.quests[id] = { st: 'active', p: q.obj.map(() => 0) }; AU.play('ui'); toast(`Missão aceita: ${q.n}`); save(); }
function questHand(id, i) {
  const q = QUESTS.find(q => q.id === id), o = q.obj[i], st = S.quests[id], need = (o.n || 1) - st.p[i], have = haveCount(o.item, o.fir);
  const n = Math.min(need, have); if (!n) { toast(`Você não tem ${I[o.item].n}${o.fir ? ' encontrado na zona' : ''}.`, 'bad'); AU.play('deny'); return; }
  takeItems(o.item, n, o.fir); st.p[i] += n; AU.play('coins'); toast(`Entregue: ${I[o.item].n} x${n}`); save();
}
function questClaim(id) {
  const q = QUESTS.find(q => q.id === id), rw = q.rw;
  const test = JSON.parse(JSON.stringify(S.stash)); let fail = 0;
  if (rw.rub) fail += addMany(test, 'rub', rw.rub); for (const [k, n] of rw.items || []) fail += addMany(test, k, n);
  if (fail) { toast('Libere espaço no depósito para receber a recompensa.', 'bad'); AU.play('deny'); return; }
  if (rw.rub) earn(rw.rub); for (const [k, n] of rw.items || []) addMany(S.stash, k, n); if (rw.ref) BASE.addRefs(rw.ref, S.clock + 30);
  S.rep[q.tr] = Math.min(1, S.rep[q.tr] + (rw.rep || 0)); S.quests[id].st = 'done'; gainXP(rw.xp || 0, 'missões');
  AU.play('quest'); toast(`Missão concluída: <b>${q.n}</b>`, 'xp'); save();
}
function rewardText(rw) { const L = []; if (rw.xp) L.push(`${fmt(rw.xp)} XP`); if (rw.rub) L.push(`${fmt(rw.rub)} ₽`); for (const [k, n] of rw.items || []) L.push(`${I[k].n}${n > 1 ? ' x' + n : ''}`); if (rw.rep) L.push(`+${(rw.rep * 100).toFixed(0)} reputação`); if (rw.ref) L.push(`+${rw.ref} morador${rw.ref > 1 ? 'es' : ''} no abrigo`); return L.join(' · '); }

// ---------- interface ----------
function toast(msg, cls = '') {
  const box = $('#toasts'), el = document.createElement('div'); el.className = 'toast ' + cls; el.innerHTML = msg; box.appendChild(el);
  setTimeout(() => el.remove(), 3600); while (box.children.length > (TOUCHV ? 3 : 5)) box.firstChild.remove();
}
function modal(html, btns = [['OK', null]]) {
  $('#m-body').innerHTML = html; const b = $('#m-btns'); b.innerHTML = '';
  btns.forEach(([l, fn, cls]) => { const e = document.createElement('button'); e.textContent = l; if (cls) e.className = cls; e.onclick = () => { closeModal(); if (fn) fn(); }; b.appendChild(e); });
  $('#modal').classList.remove('hidden');
}
const closeModal = () => $('#modal').classList.add('hidden');
const PANEL = { refresh: null, id: null };
function panel(title, html, refresh = null, id = null) { $('#p-title').textContent = title; $('#p-body').innerHTML = html; $('#panel').classList.remove('hidden'); PANEL.refresh = refresh; PANEL.id = id; }
function closePanel() { $('#panel').classList.add('hidden'); PANEL.refresh = null; PANEL.id = null; }
const isOpen = s => !$(s).classList.contains('hidden');
function uiOpen() { return INV.open || isOpen('#panel') || isOpen('#modal') || isOpen('#pause') || isOpen('#summary') || isOpen('#mapov') || isOpen('#menu'); }
function icon(k) { const d = I[k]; return `<img src="${INV.iconURL(d.ic)}" class="${d.ic.startsWith('p:') ? 'pix' : ''}" style="${d.tint ? 'filter:' + d.tint : ''}">`; }
function reqChips(list, fir) {
  return '<div class="req">' + list.map(([k, n]) => { const h = haveCount(k, fir); return `<span class="${h >= n ? 'ok' : 'no'}">${icon(k)}${esc(I[k].n)} ${Math.min(h, n)}/${n}</span>`; }).join('') + '</div>';
}
function hint(html) { const p = $('#prompt'); if (!html) { if (!p.classList.contains('hidden')) p.classList.add('hidden'); return; } if (p.innerHTML !== html) p.innerHTML = html; p.classList.remove('hidden'); }

// ---------- luz ----------
const lightC = document.createElement('canvas'), lx = lightC.getContext('2d');
function lightReset(ambient) {
  if (lightC.width !== VW || lightC.height !== VH) { lightC.width = VW; lightC.height = VH; }
  lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, VW, VH); lx.fillStyle = ambient; lx.fillRect(0, 0, VW, VH);
  lx.globalCompositeOperation = 'destination-out';
}
function lightHole(x, y, r, a, inner = 0) { const g = lx.createRadialGradient(x, y, r * inner, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); lx.fillStyle = g; lx.fillRect(x - r, y - r, r * 2, r * 2); }
function glow(x, y, r, col, a) { const g = bx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0)); bx.fillStyle = g; bx.fillRect(x - r, y - r, r * 2, r * 2); }
function blit() { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(buf, 0, 0, VW, VH, 0, 0, VW * SC, VH * SC); }
function label(text, sx, sy, col = '#e8e2cc', size = 12) {
  ctx.font = `600 ${Math.round(size * DPR)}px "Segoe UI", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  const hw = ctx.measureText(text).width / 2 + 6 * DPR; sx = clamp(sx, hw, cvs.width - hw); sy = Math.max(sy, (size + 6) * DPR);
  ctx.lineWidth = 3 * DPR; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(text, sx, sy); ctx.fillStyle = col; ctx.fillText(text, sx, sy);
}

// ---------- menu inicial ----------
const MENU = {
  Wd: null, t: 0,
  show() {
    GAME.mode = 'menu'; setZoom(1); $('#menu').classList.remove('hidden'); $('#bhud').classList.add('hidden'); $('#hud').classList.add('hidden'); hint(null);
    $('#b-cont').disabled = !hasSave(); AU.setAmb('menu');
    if (!this.Wd) setTimeout(() => { this.Wd = buildLesnoye(); }, 60);
  },
  draw(dt) {
    this.t += dt; bx.setTransform(1, 0, 0, 1, 0, 0); bx.fillStyle = '#000'; bx.fillRect(0, 0, VW, VH);
    if (this.Wd) {
      const Wd = this.Wd, cam = { x: clamp(20 * T + this.t * 9 % (Wd.W * T - VW - 40 * T), 0, Wd.W * T - VW), y: clamp(30 * T + Math.sin(this.t * .05) * 260, 0, Wd.H * T - VH) };
      drawWorld(Wd, cam, [], {}); drawRoofs(Wd, cam, -1);
      lightReset('rgba(6,8,14,.55)'); lightHole(VW * .7, VH * .45, VW * .5, .5); bx.drawImage(lightC, 0, 0);
      bx.globalAlpha = .07; bx.fillStyle = '#b9a6e0'; for (let i = 0; i < 3; i++) { const fx = (this.t * 14 * (i + 1) + i * 300) % (VW + 400) - 200; bx.beginPath(); bx.ellipse(fx, VH * (.3 + i * .22), 260, 50, 0, 0, TAU); bx.fill(); } bx.globalAlpha = 1;
    }
    blit();
  },
};
const INTRO = `<h2>Outubro de 1994</h2><div class="lore">
<p>Há seis meses, numa noite sem lua, uma luz cinzenta desceu sobre <b>Vostok-12</b>, uma cidade fechada que nem aparecia nos mapas. Quando o exército chegou, a cidade estava vazia. Não havia corpos. Só pegadas pequenas, de três dedos.</p>
<p>Agora o oblast inteiro está atrás do cordão. Lá dentro andam <b>eles</b>: pequenos, cinzentos, de olhos negros. Alguns leem pensamentos. Os mais velhos atravessam o espaço num piscar.</p>
<p>Você é um batedor do <b>Posto 7</b>, um velho bunker de defesa civil na borda da zona. Entre, pegue o que puder e saia vivo. O que você traz de volta paga a comida, as armas e as melhorias do abrigo.</p></div>`;
const HOWTO = `<h2>Como jogar</h2><ul>
<li><kbd>WASD</kbd> anda · <kbd>Shift</kbd> corre · <kbd>C</kbd> agacha (na zona) · mouse mira · clique atira · botão direito mira com precisão</li>
<li><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> trocam a arma · <kbd>4</kbd>–<kbd>9</kbd> usam os atalhos da mochila · <kbd>R</kbd> troca o pente (duas vezes: rápido, larga o vazio) · <kbd>B</kbd> desengasga · <kbd>T</kbd> confere a munição · <kbd>F</kbd> golpe rápido · <kbd>G</kbd> granada · <kbd>H</kbd> cura rápida</li>
<li><b>Pentes:</b> são itens com a munição dentro. R só usa pentes do colete de carga e dos bolsos. Arraste munição sobre um pente ou arma para encher (na zona, bala a bala; atirar interrompe). O HUD mostra só se está cheio, na metade ou no fim: T mostra o número exato.</li>
<li><b>Armas:</b> travam mais quando gastas ou com munição ruim (velha, úmida, artesanal); a da zona só revela a qualidade quando examinada ou usada. Armeiro (bancada ou Tab → arma) monta miras, silenciadores, coronhas, lanterna, laser, empunhadura e pentes; conserto de campo baixa o estado máximo, bancada e Volkov não.</li>
<li><b>Abrigo:</b> fabricar, cozinhar, organizar e se preparar. Fome, sede, cansaço e frio só existem na zona: toda incursão começa alimentado e descansado, e na volta a Irina trata os ferimentos. Dois níveis, o bunker e o pátio (escada no salão). Salas entulhadas pedem tábuas, pregos e pá; portas emperradas, parafusos e pé de cabra. Diesel move o gerador (≈1 galão a cada 10 h): luz e produção. Fogão a lenha aquece e cozinha.</li>
<li><b>Conforto:</b> comida quente antes de sair faz a fome e a sede caírem pela metade na primeira meia hora; dormir 4 h no beliche com o bunker a 14 °C ou mais dá +10% de fôlego na incursão.</li>
<li><b>UAZ (garagem):</b> destino, hora de chegada, seguro com Volkov (12% do valor; o que voltar chega em 24 h) ou um kit de saqueador grátis com saco de lona, sem bolso seguro (seu equipamento fica no abrigo; o que trouxer vai para o porta-malas, e o Volkov troca o saco por uma mochila).</li>
<li><b>Moradores:</b> refugiados chegam pelo rádio e por missões (até 8). Saem em expedições próprias e voltam com saque para o baú do salão.</li>
<li><kbd>E</kbd> interage e vasculha · <kbd>Tab</kbd> inventário · <kbd>L</kbd> lanterna · <kbd>M</kbd> mapa (precisa do item) · <kbd>O</kbd> mostra as extrações</li>
<li><b>Extração:</b> vá até uma das saídas listadas no canto e fique 7 s dentro dela. Algumas pedem chave ou pagamento.</li>
<li><b>Morte:</b> no padrão, perde tudo o que levou, menos o que está nos <b>bolsos seguros da mochila</b> (a regra muda conforme a dificuldade escolhida). O tempo da incursão acabou? Desaparecido: mesma regra.</li>
<li><b>Mochilas:</b> cada uma define a grade, os bolsos seguros, os atalhos (teclas 4–9: remédio, comida, granada) e a carga extra. Saqueador tem mais espaço e bolsos seguros; Combate, mais carga e o colete pesa metade; Tática, mais atalhos e uso 25% mais rápido. Só se troca a mochila no abrigo. Comida, remédios e materiais empilham.</li>
<li><b>✓ encontrado na zona:</b> itens trazidos da zona. Algumas missões só aceitam esses.</li>
<li><b>Módulos:</b> construa com materiais e rublos, produza itens, negocie com 3 comerciantes e cumpra missões. Ganhe níveis para talentos; as habilidades sobem com o uso.</li>
<li><b>Grays:</b> os comuns atacam de perto; os psíquicos atacam a mente à distância (máscara de gás reduz); os anciões se teleportam.</li>
<li><b>Relógio:</b> no abrigo 1 s = 1 min de jogo; cada viagem leva 1 h; à noite (20h–6h) a zona é escura e mais perigosa. Dormir passa o tempo.</li>
<li><b>Frio (na zona):</b> gorro, casaco, luvas e botas isolam; capacete sobre o gorro aquece menos; roupa molhada (lama, água) quase não aquece. Fogareiro ou lenha + fósforos acendem fogo na zona: aquece, seca e cozinha (E perto do fogo).</li>
<li><b>Ferimentos:</b> sangramento leve (bandagem), hemorragia (torniquete ou kit cirúrgico), fraturas (tala), dor (analgésico), torção (bandagem), infecção (antibiótico). <kbd>H</kbd> trata o mais grave primeiro. Na volta ao abrigo, a Irina trata tudo.</li>
<li><b>Peso:</b> leve, pesado, sobrecarregado e crítico. A mochila dá carga extra; comer e beber bem dá +4 kg; Vigor sobe a carga.</li>
<li><b>Estações:</b> o ano tem 28 dias, 7 por estação, começando no outono. No inverno faz de −5 a −20 °C, mais frio à noite e com vento: com roupa de inverno (peles) dá para a incursão inteira; sem ela, o frio morde em 10–15 min. Neve marca pegadas (as suas e as dos bichos; Grays seguem rastro fresco) e os rios congelam.</li>
<li><b>Tempo:</b> cada incursão tem o seu: chuva molha e abafa passos, neblina encurta a visão sua e a dos Grays, vento esfria e cobre ruído, nevasca faz tudo isso junto. A previsão de 7 janelas aparece no UAZ.</li>
<li><b>Condições (UAZ):</b> ninho ativo, comboio abatido ou tempestade psíquica são anunciados antes de sair: mais saque (+1 item por contêiner) e XP, sem kit de saqueador. Na tempestade, o rádio portátil (ligado, com pilha) avisa 75 s antes de cada onda; sem ele, só a sirene, 25 s antes: fique sob um teto. Depois da onda caem cristais psíquicos.</li>
<li><b>Caça:</b> lobos e cães atacam em bando, o javali investe (pode fraturar), o cervo foge. Com faca, facão ou machadinha, <kbd>E</kbd> na carcaça esfola: carne (cozinhe), gordura e pele. Peles viram roupa de inverno na bancada ou vão para a venda.</li>
<li><b>Bilhetes e chaves:</b> bilhetes achados na zona apontam esconderijos enterrados; com o bilhete na bagagem o esconderijo aparece no lugar e no mapa. Chaves têm usos contados e abrem portas trancadas, armários e cofres. Pontos quentes (losangos no mapa) têm saque melhor e guarda; corpos de soldados e stalkers trazem o que usavam.</li>
<li><b>Pilhas:</b> lanterna, dosímetro, detector e rádio portátil gastam pilha (a lanterna, só acesa). Arraste a pilha sobre o aparelho para trocar. Molhado, o aparelho falha: a lanterna pisca, o detector erra. A pilha recarregável recarrega no abrigo com o gerador ligado.</li>
<li><b>Contaminação (na zona):</b> perto de colmeias e distorções, e carregando fragmentos ou material alienígena fora da caixa blindada, o corpo se contamina. Alta: nariz sangra, vultos e perda de vida. Máscara reduz; cistamina e injeção descontaminante tratam; zera na volta. O dosímetro mostra o número.</li>
<li><b>Fragmentos:</b> invisíveis, perto das distorções psíquicas (o ar treme). Só um detector os acha: bipa mais rápido perto e revela a cerca de 2 m. Presos no cinto, dão um bônus e uma penalidade; o efeito só se sabe estudando no laboratório. Fora da caixa blindada, voltam contaminados (valem menos; a câmara do abrigo limpa sozinha).</li>
<li><b>Estresse (na zona):</b> sobe no escuro sem luz, ferido, vendo Grays, em distorções e na tempestade. Alto: mira treme, sons falsos e visão escura. Fogo, papirosa (menu: Fumar) e samogon acalmam. Sangue Frio ajuda. Zera na volta.</li>
<li><b>Arrombar e desmontar:</b> sem chave, <kbd>E</kbd> arromba com gazua (silencioso, parado, pode quebrar) ou com pé de cabra (rápido e barulhento; cofre não). Cadeados guardam saque melhor. Botão direito → Desmontar vira armas, roupas e aparelhos em peças (Sucateiro rende mais).</li>
<li><b>Laboratório:</b> atrás da porta blindada do bunker (corte a solda com o gerador ligado). Estuda fragmentos, analisa amostras e pesquisa receitas: injeções, caixa blindada, detectores melhores e cintos com mais encaixes.</li>
<li><b>Cópia do progresso:</b> o progresso fica só neste navegador. No menu ou na pausa do abrigo, exporte um código (copiar ou baixar) e guarde; para voltar, importe. <b>Conjuntos</b> (botão no inventário do abrigo e no UAZ) guardam o seu equipamento e montam de novo com um toque, puxando do depósito.</li>
<li><b>Ícones</b> no canto só aparecem quando algo está fora do normal. Detalhes em Tab → Condição.</li></ul>`;

function startNewGame(diff) {
  S = newSave(); S.diff = diff; starterKit(); save(); $('#menu').classList.add('hidden'); HO.enter('new');
  modal(INTRO, [['Entrar no abrigo', () => toast((TOUCHV ? 'O botão Mochila abre o inventário.' : 'Tab abre o inventário.') + ' Várias salas estão entulhadas: leve tábuas, pregos e a pá até a porta' + (TOUCHV ? '' : ' (E)') + '. O colchonete fica no salão; a escada sobe para o pátio e a garagem do UAZ.'), 'pri']]);
}
// ---------- ações dos botões ----------
Object.assign(ACT, {
  continue() {
    S = loadSave(); if (!S) return; $('#menu').classList.add('hidden'); HO.enter('cont');
    if (S.migrated) {
      const m = S.migrated; delete S.migrated; save(); let h = '';
      if (m & 1) h += '<h2>Atualização: sobrevivência</h2><p>Agora há relógio do jogo, frio e roupas, ferimentos (sangramento leve e forte, fraturas, dor, infecção), cansaço e sono, comida crua e cozida e faixas de peso.</p><p>Foram deixados no depósito: gorro, telogreika, luvas, coturnos, fogareiro, trigo-sarraceno, chá, torniquete, tala e analgésicos. Vista as roupas antes de sair.</p>';
      if (m & 2) h += `<h2>Atualização: armas</h2><p>Pentes agora são itens com a munição dentro: <kbd>R</kbd> troca pelo pente mais cheio do colete ou dos bolsos (duas vezes R: larga o vazio no chão, mais rápido). Arraste munição sobre o pente para enchê-lo.</p><p>Armas travam (<kbd>B</kbd> desengasga), gastam com o uso e aceitam acessórios (bancada → Armeiro). <kbd>T</kbd> confere a munição. Munição achada na zona pode ser velha ou úmida.</p><p>A munição que estava nas suas armas foi para pentes. No depósito: 2 pentes PM e um kit de reparo de campo.</p>`;
      if (m & 4) h += `<h2>Atualização: o abrigo</h2><p>O Posto 7 agora tem dois níveis: o bunker embaixo e o pátio com a garagem em cima (escada no salão). Salas fechadas precisam de trabalho: entulho (tábuas, pregos e pá) ou porta emperrada (parafusos e pé de cabra). As salas dos módulos que você já tinha foram abertas.</p><p>O gerador gasta diesel (cerca de 1 galão a cada 10 h com tudo ligado); sem diesel, a luz cai, a produção para e o bunker esfria. O fogão a lenha aquece sem eletricidade. Abrigo frio: sem cura e mais cansaço.</p><p>A incursão sai do UAZ, na garagem: escolha destino, horário, seguro (Volkov) ou um kit de saqueador. Refugiados chegam pelo rádio e por missões e trazem saque para o baú.</p><p>No depósito: pá de sapador, 2 tábuas e 1 galão de diesel.</p>`;
      if (m & 8) h += `<h2>Atualização: mochilas e preparo</h2><p>Fome, sede, cansaço e frio agora só existem na zona: toda incursão começa alimentado e descansado, e na volta a Irina trata os ferimentos. Comida quente antes de sair e uma noite no beliche com o bunker aquecido dão bônus na incursão. O UAZ não gasta mais diesel.</p><p>A mochila agora define a grade, os <b>bolsos seguros</b> (voltam com você se morrer), os <b>atalhos</b> (teclas 4 a 9: remédio, comida, granada) e a carga extra. Há três estilos: Saqueador (espaço), Combate (carga; o colete pesa metade) e Tática (atalhos). O antigo bolso seguro saiu: o conteúdo foi para o depósito${S.migBonus ? ', e a maleta virou uma Mochila de expedição' : ''}. Comida, remédios e materiais agora empilham; o depósito foi reorganizado.</p>`;
      if (m & 16) h += `<h2>Atualização: o mundo</h2><p>O ano agora tem estações de 7 dias, começando no outono de hoje. O inverno é duro: neve, rios congelados e −5 a −20 °C. Cada incursão tem o seu tempo (chuva, neblina, vento, nevasca), e o UAZ mostra a previsão e as condições especiais: ninho ativo, comboio abatido e tempestade psíquica.</p><p>Na zona há lobos, cães, javalis e cervos para caçar e esfolar, bilhetes que levam a esconderijos, portas e cofres trancados que pedem chave (as chaves agora têm usos), pontos quentes e corpos com equipamento. A bancada faz roupas de pele.</p>`;
      if (m & 32) h += `<h2>Atualização: a zona cinza</h2><p>Lanternas, dosímetros, detectores e rádios agora gastam <b>pilha</b>. Há <b>contaminação</b> perto das colmeias e das distorções psíquicas, <b>fragmentos</b> invisíveis que só o detector acha (presos no cinto, dão bônus e penalidade), <b>estresse</b>, <b>arrombamento</b> (gazua ou pé de cabra) e <b>desmontagem</b> de itens. O <b>laboratório</b> do bunker pode ser aberto: estuda fragmentos e pesquisa receitas. Cinco habilidades novas: Sangue Frio, Remendo, Sucateiro, Eletrônica e Arrombamento.</p><p>Foram deixados no depósito: 3 pilhas, 1 estojo de gazuas e 2 cistaminas. Suas lanternas ganharam pilha nova.</p>`;
      delete S.migBonus; modal(h);
    }
  },
  newgame() {
    if (hasSave()) modal('<h2>Novo jogo</h2><p>Isto apaga o progresso salvo. Continuar?</p>', [['Cancelar'], ['Apagar e começar', () => SV.diffModal(), 'pri']]); else SV.diffModal();
  },
  howto() { modal(HOWTO); },
  compact() { const ok = compactGrid(S.stash); INV.render(); save(); toast(ok ? 'Pilhas juntas e depósito organizado.' : 'Não deu para reorganizar: o depósito está cheio demais.'); },
  closeinv() { INV.hide(); }, closepanel() { closePanel(); },
  resume() { $('#pause').classList.add('hidden'); GAME.paused = false; },
  mute() { AU.setMute(!AU.muted); try { localStorage.setItem('zonacinza.mute', AU.muted ? '1' : ''); } catch (e) { } pauseMenu(); },
  tomenu() { save(); $('#pause').classList.add('hidden'); GAME.paused = false; MENU.show(); },
  abandon() { $('#pause').classList.add('hidden'); GAME.paused = false; RAID.finish('dead', 'Você abandonou a incursão.'); },
  sumclose() { $('#summary').classList.add('hidden'); HO.enter('raid'); },
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; AU.init();
  const [a, ...args] = b.dataset.act.split(':'); if (ACT[a]) { ACT[a](...args); AU.play('ui', .6); }
});
function pauseMenu() {
  const raid = GAME.mode === 'raid';
  $('#pause-btns').innerHTML = `<button class="pri" data-act="resume">Continuar</button><button data-act="mute">Som: ${AU.muted ? 'desligado' : 'ligado'}</button>` +
    (raid ? '<button data-act="abandon">Abandonar a incursão (conta como morte)</button>' : '<button data-act="diffedit">Dificuldade (quantidade de inimigos e mais)</button><button data-act="tomenu">Salvar e voltar ao menu</button>') + '<button data-act="howto">Como jogar</button>';
  $('#pause').classList.remove('hidden'); GAME.paused = raid;
}

// ---------- teclas globais ----------
function globalKeys() {
  if (kp('Escape')) {
    if (isOpen('#modal')) closeModal();
    else if (INV.open) INV.hide();
    else if (isOpen('#mapov')) $('#mapov').classList.add('hidden');
    else if (isOpen('#panel')) closePanel();
    else if (isOpen('#pause')) ACT.resume();
    else if (GAME.mode === 'base' || GAME.mode === 'raid') pauseMenu();
  }
  if (GAME.mode !== 'base' && GAME.mode !== 'raid') return;
  if (isOpen('#modal') || isOpen('#pause') || isOpen('#summary')) return;
  if (kp('Tab') || kp('KeyI')) { if (INV.open) INV.hide(); else if (!isOpen('#panel')) { if (GAME.mode === 'raid') RAID.openInv(); else INV.show(null); } }
}

// ---------- laço ----------
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - lastT) / 1000); lastT = now; GAME.t += dt;
  try {
    if (TOUCHV) TC.frame(dt);
    globalKeys();
    if (GAME.mode === 'base') { if (!isOpen('#pause') && !isOpen('#modal')) SV.advance(dt, { base: true }); HO.update(dt); HO.draw(); }
    else if (GAME.mode === 'raid') { if (!GAME.paused) RAID.update(dt); RAID.draw(); }
    else if (GAME.mode === 'menu') MENU.draw(dt);
    if (saveTimer > 0 && (saveTimer -= dt) <= 0) save();
    if (PANEL.refresh && (PANEL.rt = (PANEL.rt || 0) - dt) <= 0) { PANEL.rt = 1; if (isOpen('#panel')) PANEL.refresh(); }
  } catch (err) { console.error(err); }
  endFrameInput();
  requestAnimationFrame(frame);
}
addEventListener('beforeunload', () => save());
try { AU.muted = !!localStorage.getItem('zonacinza.mute'); } catch (e) { }
loadImages(() => { $('#loading').classList.add('hidden'); MENU.show(); requestAnimationFrame(frame); });
