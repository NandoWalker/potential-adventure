'use strict';
// ============ ZONA CINZA — inventário em grade (modelo + interface) ============
// item: { u, k, n, r, fir, dur, res, g, q/qk (munição), rd (cartuchos), mag, att, dmax (armas) }  grade: { w, h, items:[{it,x,y}] }
const newGrid = (w, h) => ({ w, h, items: [] });
function mkItem(k, n = 1, fir = false) {
  const d = I[k]; if (!d) throw new Error('item ' + k);
  const it = { u: uid(), k, n: Math.min(n, d.st), r: 0, fir };
  if (d.wp) { it.dur = 100; it.dmax = 100; it.att = {}; for (const s in d.wp.def || {}) it.att[s] = mkItem(d.wp.def[s]); if (d.wp.internal) it.rd = ''; else if (d.wp.mags) it.mag = mkItem(d.wp.mags[0]); }
  if (d.mg) it.rd = '';
  if (d.dev) it.bat = mkItem('pilha'); if (d.bat) it.e = 100;
  if (d.ar) it.dur = d.ar.dur; if (d.cl) it.dur = d.cl.dur; if (d.ch) it.ch = d.ch; if (d.med && d.med.res) it.res = d.med.hp; if (d.grid) it.g = newGrid(d.grid[0], d.grid[1]); if (d.pk && d.pk.safe) it.sg = newGrid(d.pk.safe, 1);
  return it;
}
const sameQ = (a, b) => (a.q || 'n') === (b.q || 'n') && (!a.q || !!a.qk) === (!b.q || !!b.qk) && !a.ct === !b.ct;
// contêiner cheio não entra em outro contêiner — exceto a caixa blindada, que só guarda itens soltos
const nestBad = it => !!(it.g && !isEmptyItem(it) && !I[it.k].lead);
function reUid(it) { it.u = uid(); if (it.mag) reUid(it.mag); if (it.bat) reUid(it.bat); if (it.att) for (const s in it.att) if (it.att[s]) reUid(it.att[s]); if (it.g) for (const e of it.g.items) reUid(e.it); if (it.sg) for (const e of it.sg.items) reUid(e.it); }
const dims = it => { const d = I[it.k]; return it.r ? [d.h, d.w] : [d.w, d.h]; };
function fits(g, x, y, w, h, ignore) {
  if (x < 0 || y < 0 || x + w > g.w || y + h > g.h) return false;
  for (const e of g.items) { if (e.it === ignore) continue; const [ew, eh] = dims(e.it); if (x < e.x + ew && x + w > e.x && y < e.y + eh && y + h > e.y) return false; }
  return true;
}
function findSpot(g, it, ignore) {
  const d = I[it.k];
  for (const r of d.w === d.h ? [0] : [0, 1]) { const [w, h] = r ? [d.h, d.w] : [d.w, d.h]; for (let y = 0; y <= g.h - h; y++) for (let x = 0; x <= g.w - w; x++) if (fits(g, x, y, w, h, ignore)) return { x, y, r }; }
  return null;
}
// adiciona (empilha primeiro). Retorna quantos sobraram (0 = tudo entrou).
function gridAdd(g, it) {
  const d = I[it.k];
  if (d.st > 1) for (const e of g.items) { if (e.it.k !== it.k || e.it.fir !== it.fir || e.it.n >= d.st || !sameQ(e.it, it)) continue; const m = Math.min(it.n, d.st - e.it.n); e.it.n += m; it.n -= m; if (d.ch) e.it.ch = Math.min(e.it.ch ?? d.ch, it.ch ?? d.ch); if (!it.n) return 0; }
  const s = findSpot(g, it); if (!s) return it.n;
  it.r = s.r; g.items.push({ it, x: s.x, y: s.y }); return 0;
}
const gridRemove = (g, it) => { const i = g.items.findIndex(e => e.it === it); if (i >= 0) g.items.splice(i, 1); return i >= 0; };
const gridCount = (g, k, fir) => g.items.reduce((s, e) => s + (e.it.k === k && (!fir || e.it.fir) ? e.it.n : 0), 0);
function gridTake(g, k, n, fir) {
  for (const e of [...g.items].sort((a, b) => a.it.n - b.it.n)) { if (!n) break; if (e.it.k !== k || (fir && !e.it.fir)) continue; const m = Math.min(n, e.it.n); e.it.n -= m; n -= m; if (!e.it.n) gridRemove(g, e.it); }
  return n;
}
function addMany(g, k, n, fir = false) { // cria pilhas
  const d = I[k]; let left = n;
  while (left > 0) { const it = mkItem(k, Math.min(left, d.st), fir); const take = it.n; const rest = gridAdd(g, it); left -= take - rest; if (rest) return left; }
  return 0;
}
// gasta uma carga (ex.: um palito); numa pilha, abre a próxima caixa
function useCharge(it) { const d = I[it.k]; it.ch = (it.ch ?? d.ch) - 1; if (it.ch > 0) return; if (it.n > 1) { it.n--; it.ch = d.ch; return; } const f = locateItem(it); if (f) { if (f.slot) S.eq[f.slot] = null; else gridRemove(f.g, it); } }
const isEmptyItem = it => !it.g || !it.g.items.length;
const rdCal = it => { const d = I[it.k]; return d.mg ? d.mg.cal : d.wp ? d.wp.cal : null; };
function itemWeight(it) {
  let w = (I[it.k].wt || 0) * (I[it.k].st > 1 ? it.n : 1); if (it.g) for (const e of it.g.items) w += itemWeight(e.it); if (it.sg) for (const e of it.sg.items) w += itemWeight(e.it);
  if (it.rd) w += it.rd.length * (I[AMMO_FOR(rdCal(it))].wt || 0); if (it.mag) w += itemWeight(it.mag); if (it.bat) w += itemWeight(it.bat); if (it.att) for (const s in it.att) if (it.att[s]) w += itemWeight(it.att[s]);
  return w;
}
function itemValue(it) {
  const d = I[it.k]; let v = d.p * it.n;
  if (d.am) v *= it.q && !it.qk ? .85 : { n: 1, a: .8, v: .5, u: .5 }[it.q || 'n'];
  if (d.wp) v *= .35 + .65 * (it.dur ?? 100) / 100;
  if (it.rd) v += it.rd.length * I[AMMO_FOR(rdCal(it))].p * .85; if (it.mag) v += itemValue(it.mag); if (it.att) for (const s in it.att) if (it.att[s]) v += itemValue(it.att[s]);
  if (d.ar) v *= .4 + .6 * it.dur / d.ar.dur; if (d.cl) v *= .3 + .7 * it.dur / d.cl.dur; if (d.ch && it.ch != null) v *= .3 + .7 * it.ch / d.ch; if (d.bat) v *= .25 + .75 * (it.e ?? 100) / 100; if (it.bat) v += itemValue(it.bat); if (d.med && d.med.res) v *= .3 + .7 * it.res / d.med.hp; return v; }

// ---------- jogador ----------
const SLOTS = [['hat', 'Gorro'], ['helm', 'Capacete'], ['mask', 'Máscara'], ['coat', 'Casaco'], ['armor', 'Colete'], ['rig', 'Colete de carga'], ['gloves', 'Luvas'], ['boots', 'Botas'], ['pack', 'Mochila'], ['belt', 'Cinto de fragmentos'], ['prim', 'Arma principal'], ['sec', 'Pistola'], ['melee', 'Corpo a corpo']];
// mochila: grade (do item), bolsos seguros (it.sg, 1x1 cada), atalhos (S.eq.q0…q5, teclas 4–9) e carga extra
const NOPACK = { t: '', lv: 0, safe: 0, quick: 1, cap: 0 }, QUICK_MAX = 6, QUICK_CATS = ['médico', 'provisão', 'granada'];
const packDef = () => (S.eq.pack && I[S.eq.pack.k].pk) || NOPACK;
const safeGrid = () => (S.eq.pack && S.eq.pack.sg) || null;
const quickN = () => Math.min(QUICK_MAX, packDef().quick);
const quickItems = () => { const L = []; for (let i = 0; i < QUICK_MAX; i++) if (S.eq['q' + i]) L.push(S.eq['q' + i]); return L; };
function carryGrids() { const e = S.eq, r = [S.pockets]; for (const s of ['rig', 'pack']) if (e[s] && e[s].g) r.push(e[s].g); const sg = safeGrid(); if (sg) r.push(sg); return r; }
const bagGrids = () => carryGrids().filter(g => g !== safeGrid());
const carryCount = (k, fir) => carryGrids().reduce((s, g) => s + gridCount(g, k, fir), 0) + quickItems().reduce((s, it) => s + (it.k === k && (!fir || it.fir) ? it.n : 0), 0);
function carryTake(k, n) { for (let i = 0; i < QUICK_MAX && n; i++) { const it = S.eq['q' + i]; if (it && it.k === k) { const m = Math.min(n, it.n); it.n -= m; n -= m; if (!it.n) S.eq['q' + i] = null; } } for (const g of carryGrids()) { if (!n) break; n = gridTake(g, k, n); } return n; }
function carryAdd(it) { let left = it.n; for (const g of bagGrids()) { left = gridAdd(g, it); if (!left) return 0; } return left; }
function findCarry(pred) { for (const it of quickItems()) if (pred(it)) return { g: null, it }; for (const g of carryGrids()) for (const e of g.items) if (pred(e.it)) return { g, it: e.it }; return null; }
function carryWeight() { let w = 0; const half = packDef().t === 'com'; for (const s in S.eq) if (S.eq[s]) w += itemWeight(S.eq[s]) * (half && s === 'armor' ? .5 : 1); for (const e of S.pockets.items) w += itemWeight(e.it); return w; }
// a mochila mudou: atalhos que sobraram voltam para a bagagem (ou depósito / chão)
function fixQuick() {
  for (let i = quickN(); i < QUICK_MAX; i++) { const it = S.eq['q' + i]; if (!it) continue; S.eq['q' + i] = null;
    const left = carryAdd(it); if (!left) continue; it.n = left; if (GAME.mode === 'base') { if (gridAdd(S.stash, it)) toast(`Sem espaço para ${I[it.k].n}.`, 'bad'); } else RAID.ground.push({ x: RAID.P.x, y: RAID.P.y + 6, it }); }
}
// ajusta grade e bolsos seguros de uma mochila à definição atual; devolve o que não coube
function fitPack(it) {
  const d = I[it.k], out = []; if (!d.pk) return out;
  const fit = (old, w, h) => { const g = newGrid(w, h); if (old) for (const e of old.items) if (gridAdd(g, e.it)) out.push(e.it); return g; };
  if (it.g && (it.g.w !== d.grid[0] || it.g.h !== d.grid[1])) it.g = fit(it.g, d.grid[0], d.grid[1]);
  if (d.pk.safe ? !it.sg || it.sg.w !== d.pk.safe : it.sg) { if (d.pk.safe) it.sg = fit(it.sg, d.pk.safe, 1); else { if (it.sg) out.push(...it.sg.items.map(e => e.it)); delete it.sg; } }
  return out;
}
// junta pilhas e reorganiza uma grade (desfaz se algo não couber)
function compactGrid(g) {
  const items = g.items.map(e => e.it), bak = g.items; g.items = [];
  items.sort((a, b) => { const [aw, ah] = dims(a), [bw, bh] = dims(b); return bw * bh - aw * ah || (a.k < b.k ? -1 : 1); });
  for (const it of items) { const n = it.n; if (gridAdd(g, it)) { it.n = n; g.items = bak; return false; } }
  return true;
}
const money = () => gridCount(S.stash, 'rub');
function pay(n) { if (money() < n) return false; gridTake(S.stash, 'rub', n); return true; }
function earn(n, k = 'rub') { return addMany(S.stash, k, n) === 0; }

// ---------- interface ----------
let CELL = 46;
const INV = {
  open: false, other: null, menu: null, drag: null, extra: [],
  iconURL(ic) {
    if (ic.startsWith('p:')) { const n = ic.slice(2); return ART['url' + n] || (ART['url' + n] = procIcon(n).toDataURL()); }
    return ICON_SRC[ic] || '';
  },
  itemEl(it, gid, x, y) {
    const d = I[it.k], [w, h] = dims(it), el = document.createElement('div');
    el.className = 'it cat-' + d.cat.replace(/[^a-z]/g, '') + (it.price ? ' has-pr' : '');
    el.style.cssText = `left:${x * CELL}px;top:${y * CELL}px;width:${w * CELL - 2}px;height:${h * CELL - 2}px`;
    el.dataset.u = it.u; el.dataset.gid = gid;
    const pix = d.ic.startsWith('p:'), url = this.iconURL(d.ic);
    const rot = it.r ? `transform:rotate(90deg);width:${h * CELL - 8}px;height:${w * CELL - 8}px;` : `width:${w * CELL - 8}px;height:${h * CELL - 8}px;`;
    let html = `<img src="${url}" class="${pix ? 'pix' : ''}" style="${rot}${d.tint ? 'filter:' + d.tint : ''}" draggable="false">`;
    if (d.st > 1 && it.n > 1) html += `<b class="n">${it.k === 'rub' || it.k === 'usd' ? fmt(it.n) : it.n}</b>`;
    if (d.wp) html += `<b class="n">${d.wp.internal || it.mag ? `${GUN.rounds(it)}/${GUN.cap(it)}` : 'sem pente'}</b>${it.jam ? '<s class="aq q-u">travada</s>' : ''}`;
    if (d.mg) html += `<b class="n">${(it.rd || '').length}/${d.mg.cap}</b>`;
    if (d.am && GUN.qTag(it)) html += `<s class="aq q-${it.qk ? it.q : 'x'}">${GUN.qTag(it)}</s>`;
    if (d.ar || d.cl || d.wp) { const r = it.dur / (d.ar || d.cl ? (d.ar || d.cl).dur : 100); html += `<i class="bar"><i style="width:${100 * r}%;${r < .3 ? 'background:var(--red)' : ''}"></i></i>`; }
    if (d.ch) html += `<b class="n">${it.ch ?? d.ch}/${d.ch}</b>`;
    if (d.bat) html += `<b class="n${(it.e ?? 100) < 15 ? ' lo' : ''}">${Math.round(it.e ?? 100)}%</b>`;
    if (d.dev) html += it.bat ? `<b class="n${(it.bat.e ?? 100) < 15 ? ' lo' : ''}">${Math.round(it.bat.e ?? 100)}%</b>` : '<b class="n lo">sem pilha</b>';
    if (it.k === 'frag_x') html += '<s class="aq q-x">?</s>';
    if (it.ct) html += '<s class="ctg" title="contaminado">cont.</s>';
    if (d.med && d.med.res) html += `<b class="n">${Math.round(it.res)}</b>`;
    if (it.fir) html += '<s class="fir">✓</s>';
    if (it.price) html += `<b class="pr">${fmt(it.price)} ₽</b>`;
    if (it.hidden) html = '<span class="unk">?</span>';
    if (it.hidden) el.classList.add('hid');
    el.innerHTML = html + `<em class="nm">${esc(d.n)}</em>`;
    return el;
  },
  gridEl(gid, g, opts = {}) {
    const el = document.createElement('div'); el.className = 'grid'; el.dataset.gid = gid;
    el.style.width = g.w * CELL + 'px'; el.style.height = g.h * CELL + 'px';
    this.grids[gid] = g;
    for (const e of g.items) el.appendChild(this.itemEl(e.it, gid, e.x, e.y));
    return el;
  },
  grids: {}, owners: {},
  slotEl(s, label) {
    const it = S.eq[s], el = document.createElement('div'); el.className = 'slot slot-' + s; el.dataset.slot = s;
    el.innerHTML = `<span class="sl">${label}</span>`; if (it) el.classList.add('has');
    if (it) { const ie = this.itemEl(it, 'slot:' + s, 0, 0); ie.style.cssText = 'left:0;top:0;width:100%;height:100%'; const img = ie.querySelector('img'); if (img) { img.style.width = '86%'; img.style.height = '74%'; if (it.r) img.style.transform = ''; } el.appendChild(ie); }
    return el;
  },
  findIt(u) {
    for (const gid in this.grids) { const g = this.grids[gid], e = g.items.find(e => e.it.u === u); if (e) return { gid, g, e, it: e.it }; }
    for (const s in S.eq) if (S.eq[s] && S.eq[s].u === u) return { slot: s, it: S.eq[s] };
    return null;
  },
  render() {
    if (!this.open) return;
    if (this.drag) { this.dirty = true; return; }
    this.dirty = false; this.grids = {}; fixQuick();
    CELL = TOUCHV ? (innerHeight < 480 ? 32 : 38) : innerWidth >= 1760 ? 46 : innerWidth >= 1460 ? 42 : innerWidth >= 1200 ? 38 : 34; document.documentElement.style.setProperty('--cell', CELL + 'px');
    const root = $('#inv'), inRaid = GAME.mode === 'raid';
    $('#inv-title').textContent = inRaid ? 'Inventário' : 'Equipamento e depósito';
    const w = carryWeight(), cap = carryCap();
    const bd = SV.band(w / cap);
    $('#inv-stats').innerHTML = `Peso <b class="w${bd}">${w.toFixed(1)} / ${cap} kg · ${SV.BAND[bd][0].toLowerCase()}</b> <span class="mut" style="font-size:11px">(pesado acima de ${(cap * .75).toFixed(0)}, sobrecarregado acima de ${cap.toFixed(0)}, crítico acima de ${(cap * 1.35).toFixed(0)})</span>` + (inRaid ? '' : ` · Rublos <b>${fmt(money())}</b> · <b>${SV.stamp()}</b>`);
    // equipamento
    const eq = $('#inv-eq'); eq.innerHTML = '<h3>Personagem</h3>';
    const sg = document.createElement('div'); sg.className = 'slots'; for (const [s, l] of SLOTS) sg.appendChild(this.slotEl(s, l)); eq.appendChild(sg);
    const qh = document.createElement('h3'); qh.innerHTML = `Atalhos <small>${TOUCHV ? "toque no rodapé da tela" : "teclas 4–" + (3 + quickN())} · remédio, comida, granada</small>`; eq.appendChild(qh);
    const qs = document.createElement('div'); qs.className = 'slots quick'; for (let i = 0; i < quickN(); i++) qs.appendChild(this.slotEl('q' + i, String(i + 4))); eq.appendChild(qs);
    const h = document.createElement('h3'); h.textContent = 'Bolsos'; eq.appendChild(h); eq.appendChild(this.gridEl('pockets', S.pockets));
    const ch = document.createElement('h3'); ch.textContent = 'Condição'; eq.appendChild(ch); const cd = document.createElement('div'); cd.className = 'cond'; cd.innerHTML = SV.condHTML(); eq.appendChild(cd);
    // contêineres carregados
    const cw = $('#inv-carry'); cw.innerHTML = '';
    for (const [s, l] of [['rig', 'Colete de carga'], ['pack', 'Mochila'], ['belt', 'Cinto']]) {
      const it = S.eq[s]; if (s === 'belt' && !it) continue; const hh = document.createElement('h3'); hh.innerHTML = it ? `${l}: ${esc(I[it.k].n)}${s === 'belt' ? ' <small>fragmentos presos aqui agem sobre você</small>' : ''}` : `${l}: vazio`; cw.appendChild(hh);
      if (it && it.g) cw.appendChild(this.gridEl(s, it.g));
    }
    { const p = packDef(), sgr = safeGrid(), hh = document.createElement('h3'); hh.innerHTML = `Bolsos seguros <small>${p.safe ? 'voltam com você se morrer' : S.eq.pack ? 'esta mochila não tem' : 'sem mochila'}</small>`; cw.appendChild(hh);
      if (sgr) cw.appendChild(this.gridEl('pouch', sgr)); }
    // depósito (só na base)
    const stc = $('#inv-stash'); stc.innerHTML = '';
    if (!inRaid) { const hh = document.createElement('h3'); hh.innerHTML = `Depósito ${S.stash.w}x${S.stash.h} <button class="mini" data-act="compact">juntar pilhas</button>`; stc.appendChild(hh); stc.appendChild(this.gridEl('stash', S.stash)); }
    // outro painel
    const ot = $('#inv-other'); ot.innerHTML = '';
    if (this.other) {
      const hh = document.createElement('h3'); hh.innerHTML = esc(this.other.title) + (this.other.sub ? ` <small>${this.other.sub}</small>` : ''); ot.appendChild(hh);
      const sc = document.createElement('div'); sc.className = 'scroll'; sc.appendChild(this.gridEl('other', this.other.grid)); ot.appendChild(sc);
      if (this.other.actions) { const a = document.createElement('div'); a.className = 'row'; a.innerHTML = this.other.actions; ot.appendChild(a); }
    }
    for (const x of this.extra) { const hh = document.createElement('h3'); hh.innerHTML = `${esc(I[x.it.k].n)} <button class="mini" data-close="${x.it.u}">×</button>`; ot.appendChild(hh); ot.appendChild(this.gridEl('c:' + x.it.u, x.it.g)); }
    root.classList.toggle('raid', inRaid);
  },
  show(other) { this.open = true; this.other = other || null; this.extra = []; $('#inv').classList.remove('hidden'); this.render(); },
  hide() { this.open = false; this.cancelDrag(); this.closeMenu(); $('#inv').classList.add('hidden'); $('#inv-tip').classList.add('hidden'); if (this.other && this.other.onClose) this.other.onClose(); this.other = null; },
  // ---- mover itens ----
  detach(f) { if (f.slot) { S.eq[f.slot] = null; } else gridRemove(f.g, f.it); },
  canHold(gid, it) { // regra: não colocar contêiner cheio dentro de outro contêiner, nem dentro de si mesmo
    if (gid.startsWith('c:') && gid.slice(2) === it.u) return false;
    if (['rig', 'pack', 'pouch', 'pockets'].includes(gid) || gid.startsWith('c:')) { if (nestBad(it)) return false; if (it.g && S.eq[gid] === it) return false; }
    if (gid === 'belt' && !I[it.k].frag) return false;
    if (gid.startsWith('c:')) { const h = this.findIt(gid.slice(2)); if (h && I[h.it.k].lead && (it.g || !['alienígena', 'fragmento'].includes(I[it.k].cat))) return false; if (h && I[h.it.k].slot === 'belt' && !I[it.k].frag) return false; }
    if (gid === 'other' && this.other && (this.other.noPut || this.other.onSell)) return false;
    return true;
  },
  slotAccepts(s, it) {
    const d = I[it.k];
    if (s[0] === 'q' && s.length === 2) return +s[1] < quickN() && QUICK_CATS.includes(d.cat) && !d.grid;
    if (d.slot !== s) return false;
    if (s === 'pack' && GAME.mode === 'raid') return false; // a mochila define os bolsos seguros: só se troca no abrigo
    return true;
  },
  moveTo(f, gid, x, y, r) {
    const g = this.grids[gid], it = f.it; if (!g || !this.canHold(gid, it)) return false;
    const d = I[it.k], [w, h] = r ? [d.h, d.w] : [d.w, d.h];
    // empilhar sobre item igual
    const over = g.items.find(e => e.it !== it && x < e.x + dims(e.it)[0] && x + w > e.x && y < e.y + dims(e.it)[1] && y + h > e.y);
    if (over && over.it.k === it.k && d.st > 1 && over.it.n < d.st && sameQ(over.it, it)) { const m = Math.min(it.n, d.st - over.it.n); over.it.n += m; it.n -= m; if (!it.n) this.detach(f); if (!over.it.fir || !it.fir) over.it.fir = over.it.fir && it.fir; return true; }
    // munição sobre pente/arma, pente sobre arma, acessório sobre arma
    if (over && over.it !== it) { const c = GUN.combine(f, over.it); if (c !== null) return c; }
    // item dentro de contêiner (mochila no depósito)
    if (over && over.it.g && over.it !== it && this.canHold('c:' + over.it.u, it)) { const s = findSpot(over.it.g, it); if (s) { this.detach(f); it.r = s.r; over.it.g.items.push({ it, x: s.x, y: s.y }); return true; } }
    if (!fits(g, x, y, w, h, it)) return false;
    if (f.slot) { this.detach(f); } else if (f.g !== g) this.detach(f); else gridRemove(g, it);
    it.r = r; g.items.push({ it, x, y }); return true;
  },
  equip(f, s) {
    const it = f.it; if (!this.slotAccepts(s, it)) return false;
    const old = S.eq[s];
    if (old) { // troca: o antigo vai para onde estava o novo, ou para qualquer espaço
      if (f.slot) return false;
      this.detach(f); S.eq[s] = it; it.r = 0;
      if (!this.place(old, f.g)) { S.eq[s] = old; this.place(it, f.g); return false; }
      return true;
    }
    this.detach(f); it.r = 0; S.eq[s] = it; return true;
  },
  place(it, pref) { // coloca em qualquer grade disponível
    const order = pref ? [pref, ...carryGrids(), ...(GAME.mode === 'base' ? [S.stash] : [])] : [...carryGrids(), ...(GAME.mode === 'base' ? [S.stash] : [])];
    for (const g of order) { if (nestBad(it) && g !== S.stash && !(this.other && g === this.other.grid)) continue; const s = findSpot(g, it); if (s) { it.r = s.r; g.items.push({ it, x: s.x, y: s.y }); return true; } }
    return false;
  },
  quick(f) { // shift+clique: transfere entre jogador, depósito e o outro painel
    const it = f.it, d = I[it.k];
    if (f.gid === 'other') {
      if (this.other.onBuy) return this.other.onBuy(f, null);
      if (d.slot && !S.eq[d.slot] && this.slotAccepts(d.slot, it)) { this.detach(f); S.eq[d.slot] = it; it.r = 0; this.picked(it); return true; }
      return this.toCarry(f) && (this.picked(it), true);
    }
    if (this.other && this.other.onSell) return this.other.onSell(f);
    if (this.other && !this.other.noPut) return this.toGrid(f, this.other.grid);
    if (GAME.mode === 'base') {
      if (f.gid === 'stash') { if (d.slot && !S.eq[d.slot] && this.slotAccepts(d.slot, it)) { this.detach(f); S.eq[d.slot] = it; it.r = 0; return true; } return this.toCarry(f); }
      return this.toGrid(f, S.stash);
    }
    return false;
  },
  toGrid(f, g) {
    const it = f.it; if (!g) return false;
    if (g !== S.stash && !(this.other && g === this.other.grid) && nestBad(it)) return false;
    const n0 = it.n; this.detach(f); const left = gridAdd(g, it); if (!left) return true;
    it.n = left; if (f.slot) S.eq[f.slot] = it; else f.g.items.push(f.e); return left !== n0;
  },
  toCarry(f) {
    const it = f.it; if (nestBad(it)) return false;
    const n0 = it.n; this.detach(f);
    for (const g of carryGrids()) if (!gridAdd(g, it)) return true;
    if (f.slot) S.eq[f.slot] = it; else f.g.items.push(f.e);
    return it.n !== n0;
  },
  picked(it) { if (GAME.mode === 'raid') { AU.play('pickup'); if (typeof onPickup === 'function') onPickup(it); } },
  // ---- arrastar ----
  startDrag(e, el) {
    const f = this.findIt(el.dataset.u); if (!f || f.it.hidden) return;
    const r = el.getBoundingClientRect(), gx = Math.floor((e.clientX - r.left) / CELL), gy = Math.floor((e.clientY - r.top) / CELL);
    const gh = el.cloneNode(true); gh.classList.add('ghost'); gh.style.left = r.left + 'px'; gh.style.top = r.top + 'px'; document.body.appendChild(gh);
    el.classList.add('dragging');
    const D = this.drag = { f, el, gh, r: f.it.r, gx: f.slot ? 0 : gx, gy: f.slot ? 0 : gy, ox: e.clientX - r.left, oy: e.clientY - r.top, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, pid: e.pointerId, touch: e.pointerType === 'touch', t0: performance.now() };
    if (D.touch) { // toque: deslize rápido rola, segurar e arrastar move, segurar parado abre as ações
      gh.style.display = 'none'; el.classList.remove('dragging');
      D.arm = setTimeout(() => { if (this.drag === D && !D.moved) el.classList.add('armed'); }, 170);
      D.lp = setTimeout(() => { if (this.drag !== D || D.moved) return; this.cancelDrag(); this.openMenu({ clientX: D.sx, clientY: D.sy }, el); AU.play('ui', .5); }, 520);
    }
  },
  moveDrag(e) {
    const D = this.drag; if (!D) return;
    if (D.scroll) { const c = D.scroll; c.v.scrollTop = c.t0 - (e.clientY - D.sy); if (c.h) c.h.scrollLeft = c.l0 - (e.clientX - D.sx); return; }
    if (!D.moved && Math.hypot(e.clientX - D.sx, e.clientY - D.sy) < (D.touch ? 9 : 5)) return;
    if (D.touch && !D.moved) {
      clearTimeout(D.lp); clearTimeout(D.arm);
      if (performance.now() - D.t0 < 170) { const v = D.el.closest('.inv-col, .pbox') || D.el.parentNode, h = D.el.closest('.ibody'); D.scroll = { v, h, t0: v.scrollTop, l0: h ? h.scrollLeft : 0 }; D.el.classList.remove('armed'); return this.moveDrag(e); }
      D.gh.style.display = ''; D.el.classList.add('dragging'); D.el.classList.remove('armed');
    }
    D.moved = true; D.lx = e.clientX; D.ly = e.clientY;
    const [w, h] = D.r ? [I[D.f.it.k].h, I[D.f.it.k].w] : [I[D.f.it.k].w, I[D.f.it.k].h];
    D.gh.style.width = w * CELL - 2 + 'px'; D.gh.style.height = h * CELL - 2 + 'px';
    const img = D.gh.querySelector('img'); if (img) { const ww = w * CELL - 8, hh = h * CELL - 8; img.style.transform = D.r ? 'rotate(90deg)' : ''; img.style.width = (D.r ? hh : ww) + 'px'; img.style.height = (D.r ? ww : hh) + 'px'; }
    D.gh.style.left = e.clientX - D.gx * CELL - CELL / 2 + 'px'; D.gh.style.top = e.clientY - D.gy * CELL - CELL / 2 + 'px';
    this.preview(e);
  },
  target(e, D = this.drag) {
    D.gh.style.display = 'none'; const el = document.elementFromPoint(e.clientX, e.clientY); D.gh.style.display = '';
    if (!el || el.closest('#tc-rot')) return null;
    const sl = el.closest('[data-slot]'); if (sl) return { slot: sl.dataset.slot, el: sl };
    const ge = el.closest('.grid'); if (!ge) return { out: !el.closest('#inv .panel, .inv-col') };
    const r = ge.getBoundingClientRect(); return { gid: ge.dataset.gid, el: ge, x: Math.floor((e.clientX - r.left) / CELL) - D.gx, y: Math.floor((e.clientY - r.top) / CELL) - D.gy };
  },
  preview(e) {
    $$('.grid .pv, .slot.ok, .slot.no').forEach(x => x.classList.contains('pv') ? x.remove() : x.classList.remove('ok', 'no'));
    const t = this.target(e); if (!t) return; const D = this.drag;
    if (t.slot) { t.el.classList.add(this.slotAccepts(t.slot, D.f.it) ? 'ok' : 'no'); return; }
    if (t.gid) { const g = this.grids[t.gid], d = I[D.f.it.k], [w, h] = D.r ? [d.h, d.w] : [d.w, d.h], ok = g && this.canHold(t.gid, D.f.it) && fits(g, t.x, t.y, w, h, D.f.it); const p = document.createElement('div'); p.className = 'pv ' + (ok ? 'ok' : 'no'); p.style.cssText = `left:${t.x * CELL}px;top:${t.y * CELL}px;width:${w * CELL}px;height:${h * CELL}px`; t.el.appendChild(p); }
  },
  endDrag(e) {
    const D = this.drag; if (!D) return; this.drag = null; D.gh.remove(); D.el.classList.remove('dragging', 'armed'); clearTimeout(D.lp); clearTimeout(D.arm); $$('.grid .pv').forEach(x => x.remove()); $$('.slot.ok,.slot.no').forEach(x => x.classList.remove('ok', 'no'));
    if (D.scroll) { if (this.dirty) this.render(); return; }
    if (!D.moved && D.touch) { // toque simples mostra a ficha; toque duplo transfere
      const now = performance.now(), L = this.lastTap;
      if (L && L.u === D.f.it.u && now - L.t < 340) { this.lastTap = null; this.tip(e, null); if (this.quick(D.f)) AU.play('ui'); this.render(); }
      else { this.lastTap = { u: D.f.it.u, t: now }; this.tip(e, D.el); if (this.dirty) this.render(); }
      return;
    }
    if (!D.moved) { if (e.shiftKey) { if (this.quick(D.f)) AU.play('ui'); this.render(); } if (this.dirty) this.render(); return; }
    const t = this.target(e, D); let ok = false;
    if (t && t.slot) { const tw = S.eq[t.slot], c = tw && tw !== D.f.it && D.f.gid !== 'other' ? GUN.combine(D.f, tw) : null; ok = c !== null ? c : D.f.gid === 'other' && this.other && this.other.onBuy ? this.other.onBuy(D.f, t) : this.equip(D.f, t.slot); }
    else if (t && t.gid) {
      if (D.f.gid === 'other' && t.gid !== 'other' && this.other && this.other.onBuy) ok = this.other.onBuy(D.f, t);
      else if (t.gid === 'other' && D.f.gid !== 'other' && this.other && this.other.onSell) ok = this.other.onSell(D.f);
      else ok = this.moveTo(D.f, t.gid, t.x, t.y, D.r);
      if (ok && D.f.gid === 'other' && t.gid !== 'other') this.picked(D.f.it);
    } else if (t && t.out && GAME.mode === 'raid') ok = dropToGround(D.f);
    AU.play(ok ? 'ui' : 'deny', ok ? 1 : .6);
    this.render(); if (typeof onInvChange === 'function') onInvChange();
  },
  cancelDrag() { const D = this.drag; if (D) { clearTimeout(D.lp); clearTimeout(D.arm); D.gh.remove(); D.el.classList.remove('dragging', 'armed'); this.drag = null; $$('.grid .pv').forEach(x => x.remove()); if (this.dirty) this.render(); } },
  // ---- menu de contexto ----
  closeMenu() { $('#inv-menu').classList.add('hidden'); this.menu = null; },
  openMenu(e, el) {
    const f = this.findIt(el.dataset.u); if (!f || f.it.hidden) return;
    const it = f.it, d = I[it.k], A = [];
    if (f.gid === 'other' && this.other && this.other.onBuy) { A.push(['buy', `Comprar (${fmt(it.price)} ₽)`], ['info', 'Inspecionar']); }
    else {
    if ((d.med || d.fd) && f.gid !== 'other') A.push(['use', d.fd ? 'Consumir' : 'Usar']);
    if (d.fire && f.gid !== 'other' && GAME.mode === 'raid') A.push(['use', d.fire.kind === 'fogueira' ? 'Acender fogueira' : 'Acender fogareiro']);
    if (d.sew && f.gid !== 'other') A.push(['use', 'Remendar roupa']);
    if (d.smoke && f.gid !== 'other' && GAME.mode === 'raid') A.push(['use', 'Fumar']);
    if (d.dev && it.bat && f.gid !== 'other') A.push(['batout', 'Tirar a pilha']);
    if (d.dev && f.gid !== 'other') { const b = ZB.bestCell(it); if (b) A.push(['batin', `Pôr pilha (${Math.round(b.e ?? 100)}%)`]); }
    if (d.slot && !f.slot && this.slotAccepts(d.slot, it)) A.push(['equip', 'Equipar']);
    if (f.slot && (f.slot !== 'pack' || GAME.mode === 'base')) A.push(['unequip', 'Desequipar']);
    if (it.g && !f.slot) A.push(['openc', 'Abrir']);
    if (f.gid !== 'other') {
      const h = GUN.holder(it);
      if (h && h.o.rd.length < h.cap) A.push(['load', d.mg ? 'Encher o pente' : 'Carregar']);
      if (h && h.o.rd.length) A.push(['unload', d.mg ? 'Esvaziar o pente' : 'Descarregar']);
      if (d.wp && it.mag) A.push(['magout', 'Tirar o pente']);
      if (d.wp) A.push(['gsmith', 'Armeiro']);
      if (d.wp && (it.dmax ?? 100) - (it.dur ?? 100) > .5 && GUN.kit()) A.push(['wkit', 'Consertar com kit']);
      if (d.am && it.q && !it.qk) A.push(['aexam', 'Examinar a munição']);
    }
    if (d.st > 1 && it.n > 1) A.push(['split', 'Dividir']);
    if (f.gid !== 'other' && !f.slot && ZB.disOut(it)) A.push(['dis', 'Desmontar']);
    if (this.other && this.other.onSell && f.gid !== 'other' && !d.nosell) A.push(['sell', `Vender (${fmt(this.other.price(it))} ₽)`]);
    if (f.gid === 'other') A.push(['take', 'Pegar']);
    if (GAME.mode === 'base' && f.gid !== 'other' && f.gid !== 'stash' && !this.other) A.push(['tostash', 'Mandar ao depósito']);
    if (GAME.mode === 'raid' && f.gid !== 'other' && f.slot !== 'pack') A.push(['drop', 'Largar no chão']);
    if (GAME.mode === 'base' && !d.nosell && f.gid !== 'other') A.push(['trash', 'Descartar']);
    A.push(['info', 'Inspecionar']);
    }
    const m = $('#inv-menu'); m.innerHTML = A.map(([a, l]) => `<button data-m="${a}">${l}</button>`).join('');
    m.style.left = Math.min(e.clientX, innerWidth - 190) + 'px'; m.style.top = Math.min(e.clientY, innerHeight - A.length * 32 - 10) + 'px'; m.classList.remove('hidden');
    this.menu = f;
  },
  menuAct(a) {
    const f = this.menu; this.closeMenu(); if (!f) return; const it = f.it, d = I[it.k];
    switch (a) {
      case 'use': if (typeof useItem === 'function') useItem(it, f); this.hide(); return;
      case 'equip': this.equip(f, d.slot); break;
      case 'unequip': { S.eq[f.slot] = null; if (!this.place(it)) { S.eq[f.slot] = it; toast('Sem espaço para desequipar.'); } break; }
      case 'openc': if (!this.extra.find(x => x.it === it)) this.extra.push({ it }); break;
      case 'unload': if (GUN.empty(it)) AU.play('reload'); break;
      case 'load': { const h = GUN.holder(it); if (!GUN.avail(GUN.srcGrids(), h.cal)) { toast('Sem munição ' + CAL[h.cal].n + '.'); break; } GUN.loadStart(it); break; }
      case 'magout': { const m = it.mag; it.mag = null; GUN.give(m); AU.play('reload'); break; }
      case 'gsmith': this.hide(); GUN.smith(it); return;
      case 'wkit': GUN.kitFix(it); break;
      case 'aexam': { const go = () => { if (!locateItem(it)) return; it.qk = true; if (it.q === 'n') { delete it.q; delete it.qk; } toast(`${d.n}: ${GUN.qText(it)}.`); gainSk('armas', .5); if (INV.open) INV.render(); };
        if (GAME.mode === 'raid') RAID.startUse(it, { t: 1.5, name: 'Examinando a munição', fn: go }); else go(); break; }
      case 'split': { const h = Math.floor(it.n / 2), nw = mkItem(it.k, h, it.fir); it.n -= h; const g = f.g || S.pockets, s = findSpot(g, nw); if (s) { nw.r = s.r; g.items.push({ it: nw, x: s.x, y: s.y }); } else { it.n += h; toast('Sem espaço para dividir.'); } break; }
      case 'sell': this.other.onSell(f); break;
      case 'buy': this.other.onBuy(f, null); break;
      case 'tostash': if (!this.toGrid(f, S.stash)) toast('Depósito cheio.'); break;
      case 'take': if (!this.quick(f)) toast('Sem espaço.'); break;
      case 'drop': dropToGround(f); break;
      case 'trash': modal(`<h2>Descartar</h2><p>Descartar ${d.n}? O item some de vez.</p>`, [['Cancelar'], ['Descartar', () => { this.detach(f); this.render(); if (typeof onInvChange === 'function') onInvChange(); }, 'pri']]); return;
      case 'info': this.inspect(it); return;
      case 'batout': ZB.batOut(it); break;
      case 'batin': ZB.batIn(it); break;
      case 'dis': ZB.dismantle(f); return;
    }
    this.render(); if (typeof onInvChange === 'function') onInvChange();
  },
  inspect(it) {
    const d = I[it.k], L = [];
    if (d.wp) {
      const w = d.wp; L.push(`Calibre ${CAL[w.cal].n} · ${w.internal ? `carga interna de ${w.mag}` : 'pentes: ' + w.mags.map(m => I[m].n).join(', ')}`);
      for (const [a, b] of GUN.statRows(it)) L.push(`${a}: ${b}`);
      const A = Object.values(it.att || {}).filter(Boolean); if (A.length) L.push('Acessórios: ' + A.map(a => I[a.k].n).join(', '));
      if (it.jam) L.push('<span class="bad">Travada — tecla B na zona</span>');
    }
    if (d.mg) L.push(`Calibre ${CAL[d.mg.cal].n} · ${(it.rd || '').length}/${d.mg.cap} cartuchos`, 'Arraste munição sobre o pente para enchê-lo. Na zona, R troca pelo pente mais cheio do colete ou dos bolsos.');
    if (d.am) L.push(`Calibre ${CAL[d.am].n} · ${GUN.qText(it)}`);
    if (d.at) { const fx = d.at.fx, F = []; if (fx.adsSpread) F.push(`dispersão mirando ${Math.round((fx.adsSpread - 1) * 100)}%`); if (fx.hip) F.push(`dispersão sem mirar ${Math.round((fx.hip - 1) * 100)}%`); if (fx.recoil) F.push(`recuo ${Math.round((fx.recoil - 1) * 100)}%`); if (fx.noise) F.push(`ruído ${fx.noise > 1 ? '+' : ''}${Math.round((fx.noise - 1) * 100)}%`); if (fx.flash) F.push(`clarão ${Math.round((fx.flash - 1) * 100)}%`); if (fx.dmg) F.push(`dano ${Math.round((fx.dmg - 1) * 100)}%`); if (fx.move) F.push(`dispersão andando ${Math.round((fx.move - 1) * 100)}%`); if (fx.look) F.push('enxerga mais longe mirando'); if (fx.light) F.push('lanterna na arma (L)');
      L.push(`Encaixe: ${MOD_SLOTS.find(m => m[0] === d.at.slot)[1].toLowerCase()} · serve em: ${Object.keys(I).filter(k => I[k].wp && GUN.fits({ k }, { k: it.k })).map(k => I[k].n).join(', ')}`, F.join(' · ')); }
    if (d.ml) L.push(`Dano ${d.ml.dmg} · golpe a cada ${d.ml.rate}s · silenciosa`);
    if (d.ar) L.push(`Classe ${d.ar.cls} · durabilidade ${Math.round(it.dur)}/${d.ar.dur}`);
    if (d.psi) L.push(`Reduz ${d.psi * 100}% do dano psíquico`);
    if (d.grid) L.push(`Espaço interno ${d.grid[0]}x${d.grid[1]}`);
    if (d.med) { const m = d.med; if (m.hp) L.push(`Cura ${m.res ? 'até ' : ''}${m.hp} de vida`); if (m.bleed) L.push('Estanca sangramento'); if (m.regen) L.push(`Regenera vida por ${m.regen}s`); if (m.stim) L.push(`Fôlego infinito e +10% de velocidade por ${m.stim}s`); if (m.psiImm) L.push(`Imunidade psíquica por ${m.psiImm}s`); }
    if (d.fd) { const f = d.fd; if (f.en) L.push(`Energia ${f.en > 0 ? '+' : ''}${f.en}`); if (f.hy) L.push(`Hidratação ${f.hy > 0 ? '+' : ''}${f.hy}`); if (f.warm) L.push(`Comida quente: aquece por ${Math.round(f.warm / 60)} min`); if (f.fat) L.push(`Cansaço ${f.fat}`); }
    if (d.cook) L.push(`Cozinhe no fogo (zona) ou na cozinha (abrigo): vira ${I[d.cook].n}`);
    if (d.cl) { const c = d.cl; L.push(`Isolamento +${c.ins} °C${d.slot === 'hat' && !c.under ? ' (sob capacete, 60%)' : ''} · protege da água ${Math.round(c.wp * 100)}%`, `Estado ${Math.round(it.dur)}/${c.dur} (gasta com golpes${d.slot === 'boots' ? ' e com a caminhada' : ''}; kit de costura remenda)`); }
    if (d.fire) L.push(`${d.fire.kind === 'fogueira' ? 'Fogueira' : 'Fogareiro'}: dura ${Math.round(d.fire.t / 60)} min, aquece num raio de ${Math.round(d.fire.r / T * 1.5)} m`);
    if (d.ch) L.push(`Usos restantes ${it.ch ?? d.ch}/${d.ch}`);
    if (it.k === 'bilhete') L.push(ZN.noteText(it));
    L.push(...ZB.inspect(it));
    if (d.med) { const m = d.med; if (m.hbleed) L.push('Contém sangramento forte'); if (m.frac) L.push('Imobiliza fratura'); if (m.sprain) L.push('Enfaixa torção'); if (m.pk) L.push(`Tira a dor por ${Math.round(m.pk / 60)} min`); if (m.antib) L.push('Cura infecção'); if (m.fat) L.push(`Cansaço ${m.fat}`); if (m.dirty) L.push(`Risco de infecção ${Math.round(m.dirty * 100)}%`); }
    L.push(`Peso ${itemWeight(it).toFixed(2)} kg · valor ~${fmt(itemValue(it))} ₽`);
    if (it.fir) L.push('✓ Encontrado na zona');
    modal(`<h2>${esc(d.n)}</h2><p class="mut">${esc(d.cat)}</p>${d.d ? `<p>${esc(d.d)}</p>` : ''}<ul>${L.map(x => `<li>${x}</li>`).join('')}</ul>`);
  },
  tip(e, el) {
    const t = $('#inv-tip'); if (!el || this.drag) { t.classList.add('hidden'); return; }
    const f = this.findIt(el.dataset.u); if (!f) return;
    const it = f.it, d = I[it.k];
    t.innerHTML = it.hidden ? 'Ainda não vasculhado…' : `<b>${esc(d.n)}</b><br><span class="mut">${esc(d.cat)} · ${itemWeight(it).toFixed(1)} kg · ~${fmt(itemValue(it))} ₽</span>${d.wp ? `<br>${CAL[d.wp.cal].n} · ${d.wp.internal || it.mag ? GUN.rounds(it) + '/' + GUN.cap(it) : 'sem pente'} · estado ${Math.round(it.dur ?? 100)}/${Math.round(it.dmax ?? 100)}` : ''}${d.mg ? `<br>${CAL[d.mg.cal].n} · ${(it.rd || '').length}/${d.mg.cap}` : ''}${d.am ? `<br>${GUN.qText(it)}` : ''}${it.fir ? '<br>✓ encontrado na zona' : ''}${it.ct ? '<br><span class="ctx">contaminado</span>' : ''}${d.dev ? `<br>${it.bat ? 'pilha ' + Math.round(it.bat.e ?? 100) + '%' : 'sem pilha'}` : ''}${it.price ? `<br><span class="am">Preço: ${fmt(it.price)} ₽</span>` : ''}`;
    t.style.left = Math.min(e.clientX + 14, innerWidth - 240) + 'px'; t.style.top = Math.min(e.clientY + 14, innerHeight - 90) + 'px'; t.classList.remove('hidden');
  },
};
// eventos globais do inventário
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('#inv-menu')) INV.closeMenu();
  if (e.target.closest('#tc-rot')) return;
  if (INV.drag) return; // segundo dedo durante o arraste
  const el = e.target.closest('.it'); if (!el || !e.target.closest('#inv, .trade')) { if (e.pointerType === 'touch') INV.tip(e, null); return; }
  if (e.button === 2) { e.preventDefault(); INV.openMenu(e, el); return; }
  if (e.button === 0) { e.preventDefault(); INV.startDrag(e, el); }
});
document.addEventListener('pointermove', e => { if (INV.drag) { if (e.pointerId === INV.drag.pid) INV.moveDrag(e); } else if (e.pointerType !== 'touch' && (INV.open || $('.trade:not(.hidden)'))) INV.tip(e, e.target.closest && e.target.closest('.it')); });
document.addEventListener('pointerup', e => { if (INV.drag && e.pointerId === INV.drag.pid) INV.endDrag(e); });
document.addEventListener('pointercancel', e => { if (INV.drag && e.pointerId === INV.drag.pid) INV.cancelDrag(); });
document.addEventListener('contextmenu', e => { if (e.target.closest('#inv, .trade, #inv-menu')) e.preventDefault(); });
document.addEventListener('click', e => {
  const m = e.target.closest('[data-m]'); if (m) { INV.menuAct(m.dataset.m); return; }
  const c = e.target.closest('[data-close]'); if (c) { INV.extra = INV.extra.filter(x => x.it.u !== c.dataset.close); INV.render(); }
});
addEventListener('keydown', e => { if (INV.drag && e.code === 'KeyR') { INV.drag.r ^= 1; INV.moveDrag({ clientX: INV.lastX, clientY: INV.lastY }); } });
addEventListener('pointermove', e => { INV.lastX = e.clientX; INV.lastY = e.clientY; });
