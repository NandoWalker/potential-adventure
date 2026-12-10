'use strict';
// ============ ZONA CINZA — o abrigo (Posto 7): base andável, módulos, produção, comerciantes ============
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
    case 'horta': s = sprC(58, 40, b => {
      for (let r = 0; r < (lv >= 2 ? 3 : 2); r++) { const y = 6 + r * 12; b('#5f676b', 2, y + 8, 54, 3); b('#7d868b', 2, y + 8, 54, 1); for (let i = 0; i < 9; i++) { b(i % 3 ? '#4a7a3a' : '#6a9a4a', 4 + i * 6, y + 2, 4, 6); b('#8aba5a', 5 + i * 6, y + 2, 2, 2); } }
      b('#3a3f42', 0, 0, 2, 40); b('#3a3f42', 56, 0, 2, 40); b('#2a2b2d', 0, 0, 58, 3); b('#c9a0d0', 6, 3, 46, 1);
    }); break;
    case 'destilaria': s = sprC(40, 40, b => {
      b('#5b3a22', 0, 22, 16, 18); b('#6b4a2e', 0, 22, 16, 3); b('#3a3b38', 0, 28, 16, 1); b('#3a3b38', 0, 35, 16, 1);
      b('#b87333', 18, 14, 14, 18); b('#d08a4a', 19, 15, 4, 16); b('#8a5a2a', 18, 30, 14, 2); b('#b87333', 22, 6, 6, 8); b('#d08a4a', 23, 6, 2, 8);
      b('#b87333', 28, 6, 10, 2); b('#b87333', 36, 6, 2, 16); for (let i = 0; i < 4; i++) b('#d08a4a', 33, 10 + i * 3, 7, 1); b('#2a2b2d', 20, 32, 10, 8); b('#ff7a2a', 22, 35, 6, 2);
      if (lv >= 2) { b('#c9c3b1', 34, 26, 5, 10); b('#a9a397', 34, 26, 5, 2); }
    }); break;
    case 'ventilacao': s = sprC(36, 44, b => { b('#5f676b', 2, 0, 32, 32); b('#727a7e', 2, 0, 32, 2); b('#3e4446', 2, 30, 32, 2); for (let i = 0; i < 6; i++) b('#3e4446', 6, 5 + i * 4, 24, 2); b('#2a2b2d', 12, 32, 12, 12); b('#5f676b', 14, 34, 8, 8); }); break;
    case 'agua': s = sprC(30, 44, b => { b('#5f676b', 13, 0, 4, 18); b('#727a7e', 13, 0, 1, 18); b('#2f4a63', 3, 16, 24, 28); b('#3f5f7a', 5, 16, 4, 28); b('#22374a', 3, 22, 24, 2); b('#22374a', 3, 36, 24, 2); b('#8a8f8f', 24, 38, 6, 2); }); break;
    case 'tiro': s = sprC(44, 24, b => { b('#6b4c33', 0, 8, 44, 4); b('#3a2a1e', 2, 12, 3, 12); b('#3a2a1e', 39, 12, 3, 12); b('#3f4a33', 4, 2, 12, 6); b('#c9a34a', 6, 3, 8, 1); b('#2a2b2d', 22, 4, 10, 4); b('#b3261e', 34, 3, 6, 5); }); break;
    case 'estoque': { const n = 2 + lv * 2, w = n * 15; s = sprC(w, 32, (b, x) => { for (let i = 0; i < n; i++) { const p = prop('locker', i % 4); x.drawImage(p.c, 1 + i * 15, 33 - p.c.height); } }); break; }
    case 'alvo': s = sprC(20, 40, b => { b('#4a3626', 9, 26, 2, 14); b('#c9bf9a', 2, 7, 16, 21); b('#c9bf9a', 6, 0, 8, 8); b('#2a2b2d', 5, 12, 10, 10); b('#c9bf9a', 7, 14, 6, 6); b('#b3261e', 9, 16, 2, 2); }); break;
    case 'lab': s = sprC(60, 40, b => {
      b('#3a3f42', 0, 14, 60, 4); b('#5f676b', 0, 14, 60, 1); b('#2a2e30', 2, 18, 4, 22); b('#2a2e30', 54, 18, 4, 22); b('#4a5054', 6, 22, 20, 16); b('#5a6266', 7, 23, 8, 6); b('#5a6266', 16, 23, 8, 6);
      b('#2a2b2d', 8, 2, 5, 12); b('#6c7377', 9, 0, 3, 4); b('#1a1b1d', 6, 11, 10, 3); // microscópio
      b('rgba(190,210,220,.7)', 20, 4, 8, 10); b('#c79bff', 21, 8, 6, 5); b('#e8f0f0', 21, 5, 2, 3); // pote com amostra
      b('rgba(190,210,220,.7)', 31, 7, 4, 7); b('#5ab06a', 31, 10, 4, 4); b('rgba(190,210,220,.7)', 36, 9, 4, 5); b('#d9b13a', 36, 11, 4, 3);
      if (lv >= 2) { b('#2a2b2d', 42, 0, 14, 14); b('#1a2a1e', 43, 1, 12, 9); b('#7ee08a', 44, 3, 6, 1); b('#7ee08a', 44, 6, 9, 1); b('#3e4446', 46, 10, 6, 4); b('#6c7377', 30, 26, 20, 10); b('#8f969b', 31, 27, 18, 2); b('#c79bff', 38, 30, 4, 4); }
    }); break;
    case 'descont': s = sprC(40, 54, b => {
      b('#4a5054', 2, 4, 36, 48); b('#5f676b', 2, 4, 36, 3); b('#2a2e30', 2, 48, 36, 4); b('#3a3f42', 6, 10, 28, 30);
      x0(b); b('#d9b13a', 2, 40, 36, 3); for (let i = 0; i < 6; i++) b('#1a1b1d', 4 + i * 6, 40, 3, 3);
      b('#6c7377', 30, 0, 4, 6); b('#8a3a2a', 0, 18, 3, 12); b('#5bd15b', 33, 44, 2, 2);
      if (lv >= 2) { b('#2f4a63', 36, 22, 4, 26); b('#3f5f7a', 36, 22, 1, 26); b('#d1452b', 8, 44, 2, 2); }
      function x0(b) { b('rgba(150,190,200,.5)', 12, 14, 16, 16); b('rgba(220,240,240,.5)', 13, 15, 4, 6); b('#2a2e30', 11, 13, 18, 1); b('#2a2e30', 11, 30, 18, 1); b('#2a2e30', 11, 13, 1, 18); b('#2a2e30', 28, 13, 1, 18); }
    }); break;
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
  gun() { const it = S.eq.prim || S.eq.sec; return it && I[it.k].wp ? it : null; },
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
    if (id === 'lab') h += this.stationExtra(id, lv); // no laboratório, estudo e pesquisa vêm antes das receitas que eles liberam
    if (lv && ['bancada', 'medico', 'cozinha', 'lab'].includes(id)) h += this.craftHTML(id, lv);
    if (id !== 'lab') h += this.stationExtra(id, lv);
    if (id === 'estoque') h += '<div class="row"><button data-act="stash">Abrir o depósito</button></div>';
    if (id === 'bancada') h += `<h3>Armeiro</h3><p class="mut">Monte miras, silenciadores, coronhas, acessórios táticos e pentes; veja os números da arma e conserte${lv ? ' sem perder estado máximo' : ' (construa a bancada para consertar sem perda)'}.</p><div class="row"><button class="pri" data-act="gsopen">Abrir o armeiro</button></div>`;
    if (id === 'tiro' && lv) h += '<p>Entre no estande, equipe uma arma e atire nos alvos. Cada acerto treina Pontaria. A munição gasta é real.</p>';
    if (id === 'beliche') h += (lv ? `<p>Vida se recupera ${1 + lv}x mais rápido no abrigo (se estiver quente).</p>` + SV.sleepHTML() : '<p class="mut">Enquanto não houver beliche, durma no colchonete do dormitório.</p>');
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
      const nopq = r.pq && !ZB.done(r.pq), locked = r.lv > lv || nopq, ok = !locked && !cr && r.in.every(([k, n]) => haveCount(k) >= n) && (id !== 'lab' || BASE.powered());
      return `<div class="card ${locked ? 'lock' : ''}"><h4>${icon(r.out[0])} ${I[r.out[0]].n} x${r.out[1]}</h4>${reqChips(r.in)}<div class="mut">${SV.dur(this.craftTime(r))}${r.lv > lv ? ` · requer nível ${r.lv}` : ''}${nopq ? ` · pesquisa: ${PESQ[r.pq].n}` : ''}</div><div class="row"><button ${ok ? '' : 'disabled'} data-act="craft:${i}">Produzir</button></div></div>`;
    }).join('') + '</div>';
    return h;
  },
  // ---------- comerciantes ----------
  openTrader(tr) {
    const T0 = TRADERS[tr], ll = traderLL(tr), nx = LL_REQ[ll + 1];
    const h = `<div class="two"><div><p class="lore">"${T0.intro}"</p><div class="stat"><span>Nível de lealdade</span><b>${ll}</b></div><div class="stat"><span>Reputação</span><b>${(S.rep[tr] * 100).toFixed(0)}</b></div>
      ${nx ? `<p class="mut">Próximo nível de lealdade: personagem nível ${nx.lvl} e reputação ${nx.rep * 100}.</p>` : '<p class="good">Lealdade máxima.</p>'}
      <p class="mut">${T0.buys ? 'Compra: ' + T0.buys.join(', ') + '.' : 'Compra de tudo. Paga mais por material alienígena.'}</p>
      <div class="row"><button class="pri" data-act="trade:${tr}">Comerciar</button></div>${tr === 'volkov' && findSaco() ? `<h3>Troca do saco de lona</h3><p class="mut" style="font-size:12.5px">"Voltou vivo com o kit? Troco esse saco por uma mochila de verdade. Sem cobrar." O que estiver dentro passa para a nova.</p><div class="row">${['sacola', 'assalto', 'patrulha'].map(k => `<button data-act="saco:${k}" title="${esc(I[k].d)}">${I[k].n}</button>`).join('')}</div>` : ''}</div><div><h3>Missões</h3>${this.questsHTML(tr)}</div></div>`;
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
    const mul = (d.cat === 'alienígena' || d.cat === 'fragmento') && T0.buyAlien ? T0.buyAlien : T0.buyMul;
    return Math.max(1, Math.round(v * mul * ZB.sellMul(tr, it) * (hasPerk('negociante') ? 1.08 : 1) * (1 + S.rep[tr] * .1)));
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
    if (it.ct && tr === 'volkov') { toast('Volkov: "Isso está contaminado. Leve para a câmara antes."', 'bad'); return false; }
    if (it.g && !isEmptyItem(it)) { toast('Esvazie o contêiner antes de vender.', 'bad'); return false; }
    if (it === S.eq.belt) return false;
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
};
const fmtTime = s => { s = Math.max(0, Math.ceil(s)); const m = Math.floor(s / 60); return m ? `${m} min ${String(s % 60).padStart(2, '0')} s` : `${s} s`; };

// saco de lona (kit de saqueador) no depósito, porta-malas ou bagagem
function findSaco() { for (const g of [S.stash, S.trunk, ...carryGrids()]) if (g) for (const e of g.items) if (e.it.k === 'saco') return { g, it: e.it }; return S.eq.pack && S.eq.pack.k === 'saco' ? { slot: 'pack', it: S.eq.pack } : null; }
Object.assign(ACT, {
  saco(k) {
    const f = findSaco(); if (!f || !I[k] || !I[k].pk || I[k].pk.lv !== 1) return;
    const nw = mkItem(k);
    if (f.slot) S.eq.pack = nw; else { const e = f.g.items.find(e => e.it === f.it); gridRemove(f.g, f.it); if (gridAdd(S.stash, nw)) { f.g.items.push(e); toast('Libere espaço no depósito.', 'bad'); return; } }
    let lost = 0; for (const e of f.it.g ? f.it.g.items : []) if (gridAdd(nw.g, e.it) && gridAdd(S.stash, e.it)) lost++;
    AU.play('coins'); toast(`Volkov trocou o saco de lona por: <b>${I[k].n}</b>${f.slot ? ' (já equipada)' : ' (no depósito)'}.${lost ? ` ${lost} item(ns) não couberam.` : ''}`, 'good'); save(); HO.openTrader('volkov');
  },
  build(id) {
    const lv = S.mods[id] || 0, nx = MODS[id].lv[lv]; if (!HO.reqOK(nx)) return;
    for (const [k, n] of nx.req || []) takeItems(k, n); if (nx.rub) pay(nx.rub);
    S.mods[id] = lv + 1; if (id === 'estoque') S.stash.h = [30, 30, 44, 60][S.mods.estoque];
    AU.play('craft'); toast(`${MODS[id].n}: nível ${lv + 1} pronto.`, 'good'); gainXP(60 * (lv + 1), 'abrigo'); save(); HO.openStation(id); HO.hud();
  },
  craft(i) {
    const r = RECIPES[i]; if (S.crafts[r.st] || r.lv > (S.mods[r.st] || 0) || !r.in.every(([k, n]) => haveCount(k) >= n) || (r.pq && !ZB.done(r.pq)) || (r.st === 'lab' && !BASE.powered())) return;
    for (const [k, n] of r.in) takeItems(k, n);
    S.crafts[r.st] = { r: i, end: S.clock + HO.craftTime(r) }; AU.play('craft'); save(); HO.openStation(r.st);
  },
  collect(id) {
    const c = S.crafts[id]; if (!c || S.clock < c.end) return; const r = RECIPES[c.r];
    const test = JSON.parse(JSON.stringify(S.stash)); if (addMany(test, r.out[0], r.out[1])) { toast('Depósito cheio.', 'bad'); return; }
    if (I[r.out[0]].am) GUN.addAmmo(S.stash, r.out[0], r.out[1], 'A'); else addMany(S.stash, r.out[0], r.out[1]); delete S.crafts[id]; gainSk('artes', 6 + r.t / 60); gainXP(r.t / 6, 'abrigo');
    AU.play('pickup'); toast(`Produzido: ${I[r.out[0]].n} x${r.out[1]} (no depósito)`, 'good'); save(); HO.openStation(id);
  },
  stash() { closePanel(); INV.show(null); },
  trade(tr) { closePanel(); INV.show(HO.tradeOther(tr)); },
  trader(tr) { INV.hide(); HO.openTrader(tr); },
  qaccept(id) { questAccept(id); HO.reopen(); },
  qhand(id, i) { questHand(id, +i); HO.reopen(); },
  qclaim(id) { questClaim(id); HO.reopen(); HO.hud(); },
  perk(k) { const p = PERKS[k]; if (S.perks[k] || perkPts() <= 0 || (p.req && !S.perks[p.req])) return; S.perks[k] = 1; if (k === 'bolsos') S.pockets.w = 5; AU.play('level'); toast(`Talento aprendido: ${p.n}`, 'xp'); save(); HO.charPanel(); HO.hud(); },
});
HO.reopen = function () { const id = PANEL.id || ''; if (id.startsWith('tr:')) this.openTrader(id.slice(3)); else if (id === 'jour') this.journal(); };
