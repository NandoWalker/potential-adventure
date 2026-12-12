// SINAL DE VOSTOK — tela de inventário e saque em grade: equipamento, bolsos, colete e mochila de um lado,
// o recipiente aberto do outro. Arrastar move, R gira durante o arraste, Ctrl/Shift+clique move rápido, botão direito abre ações.
import { ITENS, KINDS, SLOTS, QUICK, COMIDA, BALA, slotAccepts, dims, fits, findSpot, gridAdd, gridRemove, nestBad, itemWeight, mkItem } from './loot.js';
import { icon } from './icons.js';

const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const kg = v => v.toFixed(1).replace('.', ',');
const BAND = [['Leve', ''], ['Pesado', 'y'], ['Sobrecarregado', 'o'], ['Crítico', 'r']];
const EFEITO = ['', 'passos mais altos', 'não corre, anda mais devagar', 'muito lento, vasculha devagar'];
const USA0 = { bandagem: 'Enfaixar', atadura: 'Enfaixar', iodo: 'Desinfetar', alcool: 'Desinfetar', garrote: 'Apertar garrote', garrotemil: 'Apertar garrote', gaze: 'Tamponar',
  talamad: 'Imobilizar', talaalu: 'Imobilizar', kitcir: 'Operar', kitvet: 'Operar', ai2: 'Abrir', enfermaria: 'Tratar', esparadrapo: 'Aplicar', sutura: 'Suturar',
  antibiotico: 'Tomar', analgin: 'Tomar', iodeto: 'Tomar', calmante: 'Tomar', vitaminas: 'Tomar', promedol: 'Injetar', antirrad: 'Injetar', estimulante: 'Injetar', colirio: 'Pingar' };
const USA = new Proxy(USA0, { get: (o, k) => o[k] || (COMIDA[k] ? 'Comer' : ITENS[k] && ITENS[k].med ? 'Usar' : undefined) });
let CELL = 40;
const SABE = s => s === '?' ? '?' : s;
const AC = { carregar: '+', descarregar: '−', conferirp: '…' };
const TIPO = k => k.endsWith('p') ? 'perfurante' : k.endsWith('t') ? 'traçante' : 'comum';
// silhueta do personagem (fundo do painel de equipamento)
const SIL = '<svg viewBox="0 0 100 220" fill="currentColor"><circle cx="50" cy="20" r="14"/><path d="M33 40h34q12 2 14 14l6 62q1 6-5 7t-7-5l-6-50-1 58 4 84q0 8-8 8t-9-8l-5-74-5 74q-1 8-9 8t-8-8l4-84-1-58-6 50q-1 6-7 5t-5-7l6-62q2-12 14-14z"/></svg>';

export function makeInv(loot, hooks) {
  const I = {
    open: false, aba: 'eq', other: null, extra: [], drag: null, menu: null, grids: {},
    sub: '',
    itemEl(it, gid, x, y) {
      const d = ITENS[it.k], [w, h] = dims(it), el = document.createElement('div');
      el.className = 'it cat-' + d.cat + (it.hidden ? ' hid' : '');
      el.style.cssText = `left:${x * CELL}px;top:${y * CELL}px;width:${w * CELL - 2}px;height:${h * CELL - 2}px`;
      el.dataset.u = it.u; el.dataset.gid = gid;
      if (it.hidden) { el.innerHTML = '<span class="unk">?</span>'; return el; }
      const s = Math.min(w, h) * CELL * 0.62, rot = it.r ? 'transform:rotate(90deg);' : '';
      let html = `<i class="ic" style="width:${s}px;height:${s}px;${rot}">${icon(it.k)}</i>`;
      if (d.st > 1 && it.n > 1) html += `<b class="n">${it.n}</b>`;
      if (it.ch) html += `<b class="n">${it.ch}/${d.ch}</b>`;
      if (d.prot && d.prot.dur) html += `<b class="n">${Math.round(it.dur ?? d.prot.dur)}/${d.prot.dur}</b>`;
      if (d.arma && it.a) html += `<b class="n${it.a.travada || !it.a.pente ? ' lo' : ''}">${it.a.travada ? 'travada' : it.a.pente ? SABE(it.a.pente.sabe) : 'sem pente'}</b>`;
      if (d.pente) { const ac = hooks.acao(); if (ac && ac.pe === it) el.classList.add('acting'); html += `<b class="n${ac && ac.pe === it ? ' ac' : ''}">${ac && ac.pe === it ? AC[ac.tipo] : SABE(it.sabe)}</b>`; }
      if (BALA[it.k] && (BALA[it.k].tr || BALA[it.k].pen >= 0.45)) el.classList.add(BALA[it.k].tr ? 'bt' : 'bp');
      if (it.g) html += `<b class="n">${it.g.items.length ? kg(itemWeight(it) - d.p) + ' kg' : 'vazia'}</b>`;
      el.innerHTML = html + `<em class="nm">${esc(d.n)}</em>`;
      return el;
    },
    gridEl(gid, g) {
      const el = document.createElement('div'); el.className = 'grid'; el.dataset.gid = gid;
      el.style.width = g.w * CELL + 'px'; el.style.height = g.h * CELL + 'px'; this.grids[gid] = g;
      for (const e of g.items) el.appendChild(this.itemEl(e.it, gid, e.x, e.y));
      return el;
    },
    slotEl(s, label) {
      const it = loot.eq[s], el = document.createElement('div'); el.className = 'slot slot-' + s; el.dataset.slot = s;
      el.innerHTML = `<span class="sl">${label}</span>`; if (it) el.classList.add('has');
      if (it) { const ie = this.itemEl(it, 'slot:' + s, 0, 0); ie.style.cssText = 'left:0;top:0;width:100%;height:100%;margin:0'; const ic = ie.querySelector('.ic'); if (ic) { ic.style.transform = ''; ic.style.width = ic.style.height = Math.min(el.offsetHeight || CELL * 1.6, CELL * 1.6) * 0.7 + 'px'; } el.appendChild(ie); }
      return el;
    },
    renderSaude() { if (this.open && this.aba === 'saude' && !this.drag) $('#inv-saude').innerHTML = hooks.saude(); },
    trocaAba(a) { if (this.aba === a) return; this.aba = a; this.closeMenu(); this.render(); },
    findIt(u) {
      for (const gid in this.grids) { const g = this.grids[gid], e = g.items.find(e => e.it.u === u); if (e) return { gid, g, e, it: e.it }; }
      for (const s in loot.eq) if (loot.eq[s] && loot.eq[s].u === u) return { slot: s, it: loot.eq[s] };
      return null;
    },
    h3(html) { const h = document.createElement('h3'); h.innerHTML = html; return h; },
    render() {
      if (!this.open) return;
      if (this.drag) { this.dirty = true; return; }
      this.dirty = false; this.grids = {};
      const sd = this.aba === 'saude'; $('#p-other').hidden = $('#p-eq').hidden = sd; $('#p-saude').hidden = !sd;
      $$('.itabs [data-aba]').forEach(t => t.classList.toggle('on', t.dataset.aba === this.aba));
      if (sd) this.renderSaude();
      CELL = innerHeight < 820 || innerWidth < 1300 ? 34 : innerWidth >= 1760 && innerHeight >= 980 ? 46 : 40; document.documentElement.style.setProperty('--cell', CELL + 'px');
      // СНАРЯЖЕНИЕ: silhueta com os slots em volta, armas, atalhos e proteções
      const eq = $('#inv-eq'); eq.innerHTML = '';
      const doll = document.createElement('div'); doll.className = 'doll';
      for (const s of ['hat', 'face', 'coat', 'armor', 'rig', 'pack', 'hands', 'legs', 'feet']) doll.appendChild(this.slotEl(s, SLOTS[s]));
      const sil = document.createElement('div'); sil.className = 'sil'; sil.innerHTML = SIL; doll.appendChild(sil); eq.appendChild(doll);
      const ar = document.createElement('div'); ar.className = 'armas'; for (const s of ['prim', 'back', 'sec', 'melee']) ar.appendChild(this.slotEl(s, SLOTS[s])); eq.appendChild(ar);
      eq.appendChild(this.h3('Acesso rápido <small>teclas 4–7 · remédio e comida</small>'));
      const qs = document.createElement('div'); qs.className = 'quick'; QUICK.forEach((s, i) => qs.appendChild(this.slotEl(s, String(i + 4)))); eq.appendChild(qs);
      const pr = document.createElement('div'); pr.className = 'prot'; pr.innerHTML = hooks.prot().map(([n, v]) => `<div><span>${n}</span><i><b style="width:${Math.round(v * 100)}%"></b></i></div>`).join(''); eq.appendChild(pr);
      // ИНВЕНТАРЬ: bolsos, colete e mochila
      const cw = $('#inv-carry'); cw.innerHTML = '';
      cw.appendChild(this.h3('Bolsos')); cw.appendChild(this.gridEl('pockets', loot.pockets));
      for (const s of ['rig', 'pack']) {
        const it = loot.eq[s]; cw.appendChild(this.h3(it ? `${SLOTS[s]} <small>${esc(ITENS[it.k].n)}</small>` : `${SLOTS[s]} <small>nenhum</small>`));
        if (it && it.g) cw.appendChild(this.gridEl(s, it.g));
      }
      // ТРОФЕИ: recipiente aberto e contêineres abertos de dentro dele
      const ot = $('#inv-other'); ot.innerHTML = '';
      if (this.other) {
        const L = this.other, n = loot.hiddenLeft(L);
        ot.appendChild(this.h3(`${esc(KINDS[L.kind].n)} <small>${n ? `vasculhando… ${n} ${n > 1 ? 'itens' : 'item'}` : L.grid.items.length ? '' : 'vazio'}</small>`));
        if (n) { const b = document.createElement('div'); b.className = 'busca'; b.innerHTML = '<i id="inv-busca"></i>'; ot.appendChild(b); }
        ot.appendChild(this.gridEl('other', L.grid));
      } else if (!this.extra.length) ot.innerHTML = '<p class="nada">Nenhum recipiente aberto.<br><kbd>F</kbd> perto de um armário, caixote ou corpo.</p>';
      this.extra = this.extra.filter(x => this.locate(x.it));
      for (const x of this.extra) { ot.appendChild(this.h3(`${esc(ITENS[x.it.k].n)} <button class="mini" data-close="${x.it.u}">×</button>`)); ot.appendChild(this.gridEl('c:' + x.it.u, x.it.g)); }
      // rodapé: peso e vida
      const w = loot.weight(), cap = loot.cap, bd = loot.band();
      $('#inv-foot').innerHTML = `<div class="peso"><span>Peso <b class="w${BAND[bd][1]}">${kg(w)}</b> / ${cap} kg${bd ? ` · <em class="w${BAND[bd][1]}">${BAND[bd][0].toLowerCase()}: ${EFEITO[bd]}</em>` : ''}</span><i><b class="w${BAND[bd][1]}" style="width:${Math.min(100, w / (cap * 1.35) * 100)}%"></b><s style="left:${100 / 1.35 * 0.75}%"></s><s style="left:${100 / 1.35}%"></s></i></div><div class="vida">${hooks.cond()}</div>`;
    },
    // onde um item está (para saber se um contêiner aberto ainda existe)
    locate(it) {
      const walk = g => g.items.some(e => e.it === it || (e.it.g && walk(e.it.g)));
      if (Object.values(loot.eq).includes(it)) return true;
      if (walk(loot.pockets) || (this.other && walk(this.other.grid))) return true;
      return Object.values(loot.eq).some(e => e && e.g && walk(e.g));
    },
    show(L) { if (L) this.aba = 'eq'; document.body.classList.add('inv'); this.open = true; this.other = L || null; this.extra = []; $('#inv').hidden = false; this.render(); },
    hide() { if (!this.open) return; document.body.classList.remove('inv'); this.open = false; this.cancelDrag(); this.closeMenu(); $('#inv').hidden = true; $('#inv-tip').hidden = true; this.other = null; },
    changed() { this.render(); hooks.change(); },
    // ---- mover ----
    detach(f) { if (f.slot) { loot.eq[f.slot] = null; } else gridRemove(f.g, f.it); },
    canHold(gid, it) {
      if (gid.startsWith('c:') && gid.slice(2) === it.u) return false;
      if (gid !== 'other' && nestBad(it)) return false;
      if ((gid === 'rig' || gid === 'pack') && loot.eq[gid] === it) return false;
      const dono = gid === 'rig' || gid === 'pack' ? loot.eq[gid] : gid.startsWith('c:') ? (this.findIt(gid.slice(2)) || {}).it : null;
      if (dono && ITENS[dono.k].soMunicao && ITENS[it.k].cat !== 'municao') return false;   // bandoleira: só munição
      return true;
    },
    slotAccepts(s, it) { return slotAccepts(s, it); },
    freeSlot(it) { const d = ITENS[it.k]; if (!d.slot) return null; if (!loot.eq[d.slot]) return d.slot; return d.slot === 'prim' && !loot.eq.back ? 'back' : null; },
    moveTo(f, gid, x, y, r) {
      const g = this.grids[gid], it = f.it; if (!g || !this.canHold(gid, it)) return false;
      const d = ITENS[it.k], [w, h] = r ? [d.h, d.w] : [d.w, d.h];
      const over = g.items.find(e => e.it !== it && x < e.x + dims(e.it)[0] && x + w > e.x && y < e.y + dims(e.it)[1] && y + h > e.y);
      // balas soltas sobre um pente: carrega, uma por vez
      if (over && !over.it.hidden && ITENS[over.it.k].pente && BALA[it.k] && f.g) return hooks.carregar(over.it, it, f.g);
      // pente sobre a arma: encaixa (o pente que estava nela vai para onde este estava)
      if (over && !over.it.hidden && over.it.a && ITENS[it.k].pente) return this.inserir(f, over.it);
      // empilhar sobre item igual
      if (over && !over.it.hidden && over.it.k === it.k && d.st > 1 && over.it.n < d.st) { const m = Math.min(it.n, d.st - over.it.n); over.it.n += m; it.n -= m; if (!it.n) this.detach(f); return true; }
      // soltar sobre uma mochila/colete: entra nele
      if (over && over.it.g && !over.it.hidden && this.canHold('c:' + over.it.u, it) && !nestBad(it)) { const s = findSpot(over.it.g, it); if (s) { this.detach(f); it.r = s.r; over.it.g.items.push({ it, x: s.x, y: s.y }); return true; } }
      if (!fits(g, x, y, w, h, it)) return false;
      this.detach(f); it.r = r; g.items.push({ it, x, y }); return true;
    },
    inserir(f, arma) {
      const P = ITENS[f.it.k].pente; if (!P || ITENS[arma.k].arma !== P.arma) { hooks.toast('Esse pente não serve nessa arma.'); return false; }
      if (arma.a.pente === f.it) return false;
      const old = arma.a.pente, pos = f.e && { g: f.g, x: f.e.x, y: f.e.y };
      this.detach(f); arma.a.pente = f.it; f.it.r = 0;
      if (old) { const [w, h] = dims(old); if (pos && fits(pos.g, pos.x, pos.y, w, h)) pos.g.items.push({ it: old, x: pos.x, y: pos.y }); else if (!this.place(old)) hooks.drop({ it: old }, () => {}); }
      return true;
    },
    equip(f, s) {
      const it = f.it; if (ITENS[it.k].pente && loot.eq[s] && loot.eq[s].a) return this.inserir(f, loot.eq[s]);
      if (!this.slotAccepts(s, it)) return false;
      const old = loot.eq[s];
      if (old) { // troca: o antigo vai para onde estava o novo, ou para qualquer espaço
        if (f.slot) return false;
        if (nestBad(old) && f.gid !== 'other') return false;
        this.detach(f); loot.eq[s] = it; it.r = 0;
        if (!this.place(old, f.g)) { loot.eq[s] = old; f.g.items.push(f.e); return false; }
        return true;
      }
      this.detach(f); it.r = 0; loot.eq[s] = it; return true;
    },
    place(it, pref) {
      const order = [...(pref ? [pref] : []), ...loot.carryGrids().filter(g => !it.g || g !== it.g)];
      for (const g of order) { if (nestBad(it) && !(this.other && g === this.other.grid)) continue; const s = findSpot(g, it); if (s) { it.r = s.r; g.items.push({ it, x: s.x, y: s.y }); return true; } }
      return false;
    },
    // Ctrl/Shift+clique: do recipiente para você (equipa se o slot está livre) e de você para o recipiente
    quick(f) {
      const it = f.it, d = ITENS[it.k];
      if (f.gid === 'other' || (f.gid && f.gid.startsWith('c:') && this.other)) {
        const fs = this.freeSlot(it); if (fs) { this.detach(f); loot.eq[fs] = it; it.r = 0; return true; }
        return this.toCarry(f);
      }
      if (this.other) return this.toGrid(f, this.other.grid);
      const fs = !f.slot && this.freeSlot(it); if (fs) { this.detach(f); loot.eq[fs] = it; it.r = 0; return true; }
      return false;
    },
    toGrid(f, g) { const it = f.it, n0 = it.n; this.detach(f); const left = gridAdd(g, it); if (!left) return true; it.n = left; if (f.slot) loot.eq[f.slot] = it; else f.g.items.push(f.e); return left !== n0; },
    toCarry(f) {
      const it = f.it; if (nestBad(it)) return false;
      const n0 = it.n; this.detach(f);
      for (const g of loot.carryGrids()) if (!gridAdd(g, it)) return true;
      if (f.slot) loot.eq[f.slot] = it; else f.g.items.push(f.e);
      return it.n !== n0;
    },
    // ---- arrastar ----
    startDrag(e, el) {
      const f = this.findIt(el.dataset.u); if (!f || f.it.hidden) return;
      const r = el.getBoundingClientRect();
      const gh = el.cloneNode(true); gh.classList.add('ghost'); gh.style.left = r.left + 'px'; gh.style.top = r.top + 'px'; gh.style.display = 'none'; document.body.appendChild(gh);
      this.drag = { f, el, gh, r: f.it.r, ox: f.slot ? CELL / 2 : e.clientX - r.left, oy: f.slot ? CELL / 2 : e.clientY - r.top, sx: e.clientX, sy: e.clientY, moved: false, pid: e.pointerId };
    },
    moveDrag(e) {
      const D = this.drag; if (!D) return;
      if (!D.moved && Math.hypot(e.clientX - D.sx, e.clientY - D.sy) < 5) return;
      if (!D.moved) { D.moved = true; D.gh.style.display = ''; D.el.classList.add('dragging'); $('#inv-tip').hidden = true; }
      const d = ITENS[D.f.it.k], [w, h] = D.r ? [d.h, d.w] : [d.w, d.h];
      D.gh.style.width = w * CELL - 2 + 'px'; D.gh.style.height = h * CELL - 2 + 'px';
      const ic = D.gh.querySelector('.ic'); if (ic) { const s = Math.min(w, h) * CELL * 0.62; ic.style.width = ic.style.height = s + 'px'; ic.style.transform = D.r ? 'rotate(90deg)' : ''; }
      const nm = D.gh.querySelector('.nm'); if (nm) nm.style.display = '';
      // girar troca os lados: o ponto agarrado continua dentro do item
      const ox = Math.min(D.ox, w * CELL - 4), oy = Math.min(D.oy, h * CELL - 4); D.cx = ox; D.cy = oy;
      D.gh.style.left = e.clientX - ox + 'px'; D.gh.style.top = e.clientY - oy + 'px';
      this.preview(e);
    },
    target(e) {
      const D = this.drag; D.gh.style.display = 'none'; const el = document.elementFromPoint(e.clientX, e.clientY); D.gh.style.display = '';
      if (!el) return null;
      const pt = el.closest('[data-parte]'); if (pt) return { parte: pt.dataset.parte, el: pt };
      const sl = el.closest('[data-slot]'); if (sl) return { slot: sl.dataset.slot, el: sl };
      const ge = el.closest('.grid'); if (!ge) return { out: !el.closest('.ipanel, .itabs, .ifoot, .ihelp') };
      const r = ge.getBoundingClientRect(); return { gid: ge.dataset.gid, el: ge, x: Math.round((e.clientX - (D.cx ?? D.ox) - r.left) / CELL), y: Math.round((e.clientY - (D.cy ?? D.oy) - r.top) / CELL) };
    },
    clearPreview() { $$('.alvo-ok, .alvo-no').forEach(x => x.classList.remove('alvo-ok', 'alvo-no')); $$('.grid .pv').forEach(x => x.remove()); $$('.slot.ok, .slot.no').forEach(x => x.classList.remove('ok', 'no')); },
    preview(e) {
      this.clearPreview();
      const t = this.target(e), D = this.drag; if (!t) return;
      if (t.parte) { const c = this.meu(D.f) && !hooks.podeUsar(D.f.it.k, t.parte) ? 'alvo-ok' : 'alvo-no'; $$(`#inv-saude [data-parte="${t.parte}"]`).forEach(x => x.classList.add(c)); return; }
      if (t.slot) { const ar = loot.eq[t.slot], P = ITENS[D.f.it.k].pente; t.el.classList.add((P && ar && ar.a ? ITENS[ar.k].arma === P.arma : this.slotAccepts(t.slot, D.f.it)) ? 'ok' : 'no'); return; }
      if (t.gid) { const g = this.grids[t.gid], d = ITENS[D.f.it.k], [w, h] = D.r ? [d.h, d.w] : [d.w, d.h], ok = g && this.canHold(t.gid, D.f.it) && fits(g, t.x, t.y, w, h, D.f.it);
        const p = document.createElement('div'); p.className = 'pv ' + (ok ? 'ok' : 'no'); p.style.cssText = `left:${t.x * CELL}px;top:${t.y * CELL}px;width:${w * CELL}px;height:${h * CELL}px`; t.el.appendChild(p); }
    },
    endDrag(e) {
      const D = this.drag; if (!D) return;
      const t = D.moved ? this.target(e) || {} : {}; let ok = false;
      this.drag = null; D.gh.remove(); D.el.classList.remove('dragging'); this.clearPreview();
      if (!D.moved) { if (e.ctrlKey || e.shiftKey) { hooks.sound(this.quick(D.f)); this.changed(); } else if (this.dirty) this.render(); return; }
      if (t.parte) { ok = this.meu(D.f) && hooks.useOn(D.f.it.k, t.parte); hooks.sound(ok); if (this.dirty) this.render(); else this.renderSaude(); return; }
      if (t.slot) ok = this.equip(D.f, t.slot);
      else if (t.gid) ok = this.moveTo(D.f, t.gid, t.x, t.y, D.r);
      else if (t.out) ok = hooks.drop(D.f, () => this.detach(D.f));
      hooks.sound(ok); this.changed();
    },
    cancelDrag() { const D = this.drag; if (D) { D.gh.remove(); D.el.classList.remove('dragging'); this.drag = null; this.clearPreview(); if (this.dirty) this.render(); } },
    // ---- menu de ações ----
    meu(f) { return f.gid !== 'other' && !(f.gid || '').startsWith('c:') || (f.gid || '').startsWith('c:') && !this.other; },
    closeMenu() { $('#inv-menu').hidden = true; this.menu = null; },
    openMenu(e, el) {
      const f = this.findIt(el.dataset.u); if (!f || f.it.hidden) return;
      const it = f.it, d = ITENS[it.k], A = [], meu = this.meu(f);
      if (USA[it.k] && meu) A.push(['use', USA[it.k]]);
      if (USA[it.k] && !f.slot && QUICK.some(q => !loot.eq[q])) A.push(['quick', 'Pôr no acesso rápido']);
      if (d.nota) A.push(['read', 'Ler']);
      if (d.slot && !f.slot && this.slotAccepts(d.slot, it)) A.push(['equip', 'Equipar']);
      if (f.slot) A.push(['unequip', 'Desequipar']);
      if (it.g && !f.slot) A.push(['openc', 'Abrir']);
      if (d.caixa && meu) A.push(['openbox', 'Abrir a caixa']);
      if (d.pente && !it.hidden) {
        const tipos = [...new Set(loot.carryGrids().flatMap(g => g.items.map(e => e.it.k)).filter(k => BALA[k] && ITENS[k].cal === d.pente.cal))];
        if (it.m.length < d.pente.cap) for (const k of tipos) A.push(['load:' + k, 'Carregar: ' + TIPO(k)]);
        A.push(['unload', 'Descarregar']); A.push(['checkm', 'Conferir']);
      }
      if (d.arma && it.a && it.a.pente) A.push(['unmag', 'Tirar o pente']);
      if (d.st > 1 && it.n > 1) A.push(['split', 'Dividir']);
      if (f.gid === 'other') A.push(['take', 'Pegar']);
      else A.push(['drop', 'Largar no chão']);
      const m = $('#inv-menu'); m.innerHTML = A.map(([a, l]) => `<button data-m="${a}">${l}</button>`).join('');
      m.style.left = Math.min(e.clientX, innerWidth - 190) + 'px'; m.style.top = Math.min(e.clientY, innerHeight - A.length * 32 - 10) + 'px'; m.hidden = false;
      this.menu = f; $('#inv-tip').hidden = true;
    },
    menuAct(a) {
      const f = this.menu; this.closeMenu(); if (!f) return; const it = f.it, d = ITENS[it.k];
      if (a.startsWith('load:')) { const k = a.slice(5); for (const g of loot.carryGrids()) { const e = g.items.find(e => e.it.k === k); if (e) { hooks.carregar(it, e.it, g); break; } } return; }
      switch (a) {
        case 'use': hooks.use(it.k); break;
        case 'unload': hooks.descarregar(it); return;
        case 'checkm': hooks.conferirPente(it); return;
        case 'unmag': { const pe = it.a.pente; it.a.pente = null; if (!this.place(pe)) { it.a.pente = pe; hooks.toast('Sem espaço para o pente.'); } break; }
        case 'read': hooks.read(it.nota); return;
        case 'equip': this.equip(f, d.slot); break;
        case 'quick': this.equip(f, QUICK.find(q => !loot.eq[q])); break;
        case 'unequip': { loot.eq[f.slot] = null; if (!this.place(it)) { loot.eq[f.slot] = it; hooks.toast('Sem espaço para desequipar.'); } break; }
        case 'openc': if (!this.extra.find(x => x.it === it)) this.extra.push({ it }); break;
        case 'openbox': { const g = f.g, n = d.caixa, sol = mkItem(d.cal === 'm918' ? 'r918' : 'r762', n); gridRemove(g, it); const left = gridAdd(g, sol); if (left) { sol.n = left; if (loot.carryAdd(sol)) { gridRemove(g, sol); g.items.push(f.e); hooks.toast('Sem espaço para os cartuchos.'); } } break; }
        case 'split': { const h = Math.floor(it.n / 2), nw = mkItem(it.k, h); it.n -= h; const s = findSpot(f.g, nw); if (s) { nw.r = s.r; f.g.items.push({ it: nw, x: s.x, y: s.y }); } else { it.n += h; hooks.toast('Sem espaço para dividir.'); } break; }
        case 'take': if (!this.quick(f)) hooks.toast('Sem espaço.'); break;
        case 'drop': hooks.drop(f, () => this.detach(f)); break;
      }
      this.changed();
    },
    tip(e, el) {
      const t = $('#inv-tip'); if (!el || this.drag) { t.hidden = true; return; }
      const f = this.findIt(el.dataset.u); if (!f) { t.hidden = true; return; }
      const it = f.it, d = ITENS[it.k];
      if (it.hidden) t.innerHTML = 'Ainda não vasculhado…';
      else {
        const L = [`<b>${esc(d.n)}${it.n > 1 ? ' ×' + it.n : ''}</b>`, `<span class="mut">${kg(itemWeight(it))} kg${d.v ? ` · ≈ ${d.v * it.n} ₽` : ''}</span>`];
        if (d.arma && it.a) L.push(it.a.travada ? 'travada' : it.a.pente ? `${esc(ITENS[it.a.pente.k].n)}: ${it.a.pente.sabe === '?' ? 'não conferido' : it.a.pente.sabe}` : 'sem pente');
        if (d.pente) L.push(`${d.pente.cap} balas ${d.pente.cal === 'm918' ? '9×18' : '7,62×39'} · ${it.sabe === '?' ? 'não conferido' : it.sabe}`, '<span class="mut">solte balas sobre ele para carregar</span>');
        if (BALA[it.k]) L.push(`bala ${TIPO(it.k)}${BALA[it.k].tr ? ' · risco de luz no tiro' : ''}`);
        if (d.caixa) L.push(`${d.caixa} cartuchos`);
        if (d.grid) L.push(`espaço ${d.grid[0]}×${d.grid[1]}`);
        if (d.raro) L.push('<span class="raro">não é deste mundo</span>');
        if (USA[it.k]) L.push('<span class="mut">botão direito: ' + USA[it.k].toLowerCase() + '</span>');
        if (d.nota) L.push('<span class="mut">botão direito: ler</span>');
        t.innerHTML = L.join('<br>');
      }
      t.style.left = Math.min(e.clientX + 14, innerWidth - 240) + 'px'; t.style.top = Math.min(e.clientY + 14, innerHeight - 100) + 'px'; t.hidden = false;
    },
  };
  // eventos globais
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('#inv-menu')) I.closeMenu();
    if (!I.open || I.drag) return;
    const el = e.target.closest('#inv .it'); if (!el) return;
    if (e.button === 2) { e.preventDefault(); I.openMenu(e, el); return; }
    if (e.button === 0) { e.preventDefault(); I.startDrag(e, el); }
  });
  document.addEventListener('pointermove', e => { I.lastX = e.clientX; I.lastY = e.clientY; if (I.drag) I.moveDrag(e); else if (I.open && !I.menu) I.tip(e, e.target.closest && e.target.closest('#inv .it')); });
  document.addEventListener('pointerup', e => { if (I.drag) I.endDrag(e); });
  document.addEventListener('contextmenu', e => { if (e.target.closest('#inv, #inv-menu')) e.preventDefault(); });
  document.addEventListener('click', e => {
    const m = e.target.closest('[data-m]'); if (m) { I.menuAct(m.dataset.m); return; }
    const ab = e.target.closest('.itabs [data-aba]'); if (ab) { I.trocaAba(ab.dataset.aba); return; }
    const c = e.target.closest('[data-close]'); if (c) { I.extra = I.extra.filter(x => x.it.u !== c.dataset.close); I.render(); }
  });
  addEventListener('keydown', e => { if (I.drag && I.drag.moved && e.code === 'KeyR') { I.drag.r ^= 1; I.moveDrag({ clientX: I.lastX, clientY: I.lastY }); } });
  return I;
}
