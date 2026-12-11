'use strict';
// ============ ZONA CINZA — conveniências: cópia do progresso, conjuntos de equipamento, direção do dano e vibração ============
const BAK_KEY = 'zonacinza.save.bak';
const QOL = {
  // ---------------------------------------------------------------------------------------------
  // cópia do progresso: um código de texto (ZC1.<g|p>.<soma>.<base64>) que dá para copiar, baixar e importar
  // ---------------------------------------------------------------------------------------------
  hash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, '0'); },
  async pack(json) {
    const raw = new TextEncoder().encode(json); let bytes = raw, z = 'p';
    if (window.CompressionStream) try { bytes = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); z = 'g'; } catch (e) { bytes = raw; z = 'p'; }
    let b = ''; for (let i = 0; i < bytes.length; i += 0x8000) b += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return `ZC1.${z}.${this.hash(json)}.${btoa(b)}`;
  },
  async unpack(code) {
    code = String(code || '').trim();
    if (code.startsWith('{')) return code; // JSON puro também vale
    const m = code.replace(/\s+/g, '').match(/^ZC1\.([gp])\.([0-9a-f]{8})\.([A-Za-z0-9+/=]+)$/); if (!m) throw new Error('fmt');
    if (m[1] === 'g' && !window.DecompressionStream) throw new Error('gz');
    let json; try { // código cortado ou alterado: base64 ou compressão quebram, ou a soma não bate
      const bin = atob(m[3]), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const out = m[1] === 'g' ? new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : bytes;
      json = new TextDecoder().decode(out);
    } catch (e) { throw new Error('sum'); }
    if (this.hash(json) !== m[2]) throw new Error('sum');
    return json;
  },
  rawSave() { try { return localStorage.getItem(SAVE_KEY); } catch (e) { return null; } },
  rawBak() { try { return localStorage.getItem(BAK_KEY); } catch (e) { return null; } },
  desc(o) {
    const st = o.stats || {}, day = o.clock != null && o.yr0 != null ? Math.floor((o.clock - o.yr0) / 1440) + 1 : null;
    return `Nível <b>${o.level || 1}</b> · ${st.raids || 0} incursões (${st.surv || 0} com extração) · ${fmt(gridCount(o.stash, 'rub'))} ₽ no depósito${day ? ` · dia ${day}` : ''}${o.t ? ` · salvo em ${new Date(o.t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}` : ''}`;
  },
  async backup() {
    if (S && GAME.mode === 'base') save();
    const json = this.rawSave(), bak = this.rawBak(); let o = null; try { o = json && JSON.parse(json); } catch (e) { }
    let h = `<h2>Cópia do progresso</h2><p class="mut">O progresso fica guardado só neste navegador. Guarde uma cópia: se limpar o navegador, trocar de aparelho ou abrir o jogo em outro lugar, é só importar.</p>`;
    h += o ? `<h3>Exportar</h3><p style="font-size:13px">${this.desc(o)}</p><textarea id="bk-out" class="bk" readonly rows="3">gerando…</textarea>
      <div class="row"><button class="pri" data-act="bkcopy">Copiar código</button><button data-act="bkfile">Baixar arquivo</button><span class="mut" id="bk-size" style="font-size:12px;margin-left:auto"></span></div>`
      : '<p class="mut">Ainda não há progresso salvo para exportar.</p>';
    h += `<h3>Importar</h3><textarea id="bk-in" class="bk" rows="3" placeholder="Cole aqui o código (começa com ZC1.)"></textarea>
      <div class="row"><button data-act="bkimp">Importar o código colado</button><button data-act="bkopen">Abrir arquivo</button>${bak ? '<button data-act="bkundo">Recuperar o progresso anterior</button>' : ''}</div>
      <input type="file" id="bk-file" accept=".txt,.json,text/plain" style="display:none">`;
    modal(h, [['Fechar']]);
    $('#bk-file').onchange = e => { const f = e.target.files && e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => this.importCode(String(r.result)); r.onerror = () => toast('Não deu para ler o arquivo.', 'bad'); r.readAsText(f); };
    if (o) { const code = await this.pack(json), t = $('#bk-out'); if (t) { t.value = code; $('#bk-size').textContent = `${Math.ceil(code.length / 1024)} KB de texto`; } if (S) S.bkRaids = (S.stats || {}).raids || 0; }
  },
  copy() {
    const t = $('#bk-out'); if (!t || !t.value.startsWith('ZC1')) return;
    const ok = () => toast('Código copiado. Guarde num lugar seguro (bloco de notas, e-mail para você mesmo).', 'good');
    const old = () => { t.focus(); t.select(); try { t.setSelectionRange(0, t.value.length); } catch (e) { } let r = false; try { r = document.execCommand('copy'); } catch (e) { } if (r) ok(); else toast('Não deu para copiar sozinho: o código ficou selecionado; copie pelo menu do navegador.', 'bad'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(ok, old); else old();
  },
  download() {
    const t = $('#bk-out'); if (!t || !t.value.startsWith('ZC1')) return;
    try {
      const d = new Date(), p = n => String(n).padStart(2, '0'), a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([t.value], { type: 'text/plain' })); a.download = `zona-cinza-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.txt`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      toast('Arquivo enviado para download. Se nada aparecer (alguns aplicativos bloqueiam), use Copiar código.');
    } catch (e) { toast('Este navegador não deixou baixar. Use Copiar código.', 'bad'); }
  },
  async importCode(code) {
    let json, o;
    try { json = await this.unpack(code); o = JSON.parse(json); if (!o || typeof o !== 'object' || !o.eq || !o.stash || !o.sk || !Array.isArray(o.stash.items)) throw new Error('inv'); }
    catch (e) { toast(e.message === 'sum' ? 'Código incompleto ou alterado: copie de novo, inteiro.' : e.message === 'gz' ? 'Este navegador não consegue abrir este código (é muito antigo).' : 'Isto não é um código de progresso do ZONA CINZA.', 'bad'); return; }
    const had = !!this.rawSave();
    modal(`<h2>Importar progresso</h2><p>${this.desc(o)}</p><p>${had ? 'Isto substitui o progresso atual. O atual fica guardado e pode ser recuperado aqui mesmo (Recuperar o progresso anterior).' : 'Não há progresso neste navegador; este passa a ser o seu.'}</p>`,
      [['Cancelar'], ['Importar', () => this.apply(json, 'Progresso importado.'), 'pri']]);
  },
  apply(json, msg) {
    try { const cur = this.rawSave(); if (cur && cur !== json) localStorage.setItem(BAK_KEY, cur); localStorage.setItem(SAVE_KEY, json); }
    catch (e) { toast('Não deu para gravar no navegador (sem espaço ou bloqueado).', 'bad'); return; }
    $('#pause').classList.add('hidden'); GAME.paused = false; if (INV.open) INV.hide(); closePanel();
    MENU.show(); ACT.continue(); toast(msg, 'good');
  },
  undo() {
    const b = this.rawBak(); if (!b) return; let o = null; try { o = JSON.parse(b); } catch (e) { }
    modal(`<h2>Recuperar o progresso anterior</h2><p>Volta ao progresso que existia antes da última importação ou do último novo jogo${o ? ':<br>' + this.desc(o) : ''}.</p><p>O progresso atual fica guardado no lugar dele.</p>`,
      [['Cancelar'], ['Recuperar', () => this.apply(b, 'Progresso anterior recuperado.'), 'pri']]);
  },
  // lembrete gentil: depois de algumas incursões sem cópia
  remind() { if (!S || !S.stats) return; const n = S.stats.raids - (S.bkRaids || 0); if (n >= 6 && (S.stats.raids % 6 === 0)) toast(`Dica: guarde uma cópia do progresso (${TOUCHV ? 'Pausa' : 'Esc'} → Cópia do progresso). Ele fica só neste navegador.`); },

  // ---------------------------------------------------------------------------------------------
  // conjuntos de equipamento: guarda o que está usando e monta de novo puxando do depósito
  // ---------------------------------------------------------------------------------------------
  SET_MAX: 4,
  grids() { return { pockets: S.pockets, rig: S.eq.rig && S.eq.rig.g, pack: S.eq.pack && S.eq.pack.g, pouch: safeGrid() }; },
  snap(n) {
    const slots = {}; for (const [s] of SLOTS) if (S.eq[s]) slots[s] = { k: S.eq[s].k, u: S.eq[s].u };
    const carry = [], add = (k, n, w) => { const c = carry.find(c => c.k === k && c.w === w); if (c) c.n += n; else carry.push({ k, n, w }); };
    for (let i = 0; i < QUICK_MAX; i++) { const it = S.eq['q' + i]; if (it) add(it.k, it.n, 'q' + i); }
    const G = this.grids(); for (const w in G) if (G[w]) for (const e of G[w].items) add(e.it.k, I[e.it.k].st > 1 ? e.it.n : 1, w);
    return { n, slots, carry };
  },
  setDesc(K) {
    const s = K.slots, parts = ['prim', 'sec', 'armor', 'rig', 'pack'].filter(x => s[x] && I[s[x].k]).map(x => I[s[x].k].n);
    const n = K.carry.filter(c => I[c.k]).reduce((a, c) => a + c.n, 0);
    return esc(parts.join(' · ') || 'sem armas nem colete') + (n ? ` · ${n} ${n > 1 ? 'itens' : 'item'} dentro` : '');
  },
  sets() {
    if (!S.sets) S.sets = [];
    const base = GAME.mode === 'base';
    let h = `<h2>Conjuntos de equipamento</h2><p class="mut">Guarde o que está usando (armas, roupas, colete, mochila e o que vai dentro) e monte de novo com um toque, puxando do depósito. Pentes e armas do conjunto saem carregados com a munição do depósito. O que não faz parte do conjunto continua com você; se a mochila ou o colete de carga forem trocados, o que estava neles vai para o depósito.</p>`;
    h += S.sets.length ? S.sets.map((K, i) => `<div class="qset"><input class="qset-n" data-set="${i}" value="${esc(K.n)}" maxlength="24" aria-label="Nome do conjunto"><div class="mut" style="font-size:12px">${this.setDesc(K)}</div>
      <div class="row"><button class="pri" data-act="seteq:${i}" ${base ? '' : 'disabled'}>Montar</button><button data-act="setsave:${i}">Trocar pelo atual</button><button data-act="setdel:${i}">Apagar</button></div></div>`).join('')
      : '<p class="mut">Nenhum conjunto salvo ainda.</p>';
    if (S.sets.length < this.SET_MAX) h += `<div class="row"><button data-act="setnew">Salvar o equipamento atual como conjunto</button></div>`;
    else h += `<p class="mut" style="font-size:12px">Máximo de ${this.SET_MAX} conjuntos. Troque um pelo atual ou apague.</p>`;
    modal(h, [['Fechar']]);
    document.querySelectorAll('#m-body .qset-n').forEach(e => e.addEventListener('change', () => { const K = S.sets[+e.dataset.set]; if (K) { K.n = e.value.trim().slice(0, 24) || K.n; save(); this.refresh(); } }));
  },
  setNew() { if (!S.sets) S.sets = []; if (S.sets.length >= this.SET_MAX) return; S.sets.push(this.snap('Conjunto ' + (S.sets.length + 1))); save(); toast('Conjunto salvo.', 'good'); this.sets(); this.refresh(); },
  setSave(i) { const K = S.sets[i]; if (!K) return; S.sets[i] = this.snap(K.n); save(); toast(`“${K.n}” atualizado com o equipamento atual.`, 'good'); this.sets(); this.refresh(); },
  setDel(i) { const K = S.sets[i]; if (!K) return; modal(`<h2>Apagar conjunto</h2><p>Apagar “${esc(K.n)}”? Os itens não são afetados.</p>`, [['Cancelar', () => this.sets()], ['Apagar', () => { S.sets.splice(i, 1); save(); this.sets(); this.refresh(); }, 'pri']]); },
  refresh() { if (INV.open) INV.render(); if (PANEL.id === 'raid' && isOpen('#panel')) UAZ.open(); },
  // tira um contêiner do corpo: o conteúdo vai solto para o depósito (assim o conjunto acha o que precisa)
  unload(it) { if (!it || !it.g) return; for (const e of [...it.g.items]) if (!gridAdd(S.stash, e.it)) gridRemove(it.g, e.it); if (it.sg) for (const e of [...it.sg.items]) if (!gridAdd(S.stash, e.it)) gridRemove(it.sg, e.it); },
  // do depósito: até n unidades do item k (pentes mais cheios e armas mais inteiras primeiro)
  take(k, n) {
    const d = I[k], score = it => (it.mag ? it.mag.rd.length : 0) + (it.rd ? it.rd.length : 0) + (it.dur ?? 0) / 100 + (it.fir ? 0 : .01), out = [];
    for (const it of S.stash.items.filter(e => e.it.k === k).map(e => e.it).sort((a, b) => score(b) - score(a))) {
      if (n <= 0) break;
      if (d.st > 1 && it.n > n) { const p = JSON.parse(JSON.stringify(it)); reUid(p); p.n = n; it.n -= n; out.push(p); n = 0; }
      else { gridRemove(S.stash, it); out.push(it); n -= d.st > 1 ? it.n : 1; }
    }
    return out;
  },
  // coloca no lugar indicado; se não der, em qualquer lugar carregado; devolve o que sobrou
  put(it, w) {
    if (w[0] === 'q') {
      const s = w, cur = S.eq[s];
      if (!cur && INV.slotAccepts(s, it)) { S.eq[s] = it; it.r = 0; return 0; }
      if (cur && cur.k === it.k && sameQ(cur, it) && cur.n < I[it.k].st) { const m = Math.min(it.n, I[it.k].st - cur.n); cur.n += m; it.n -= m; if (!it.n) return 0; }
    } else { const g = this.grids()[w]; if (g && INV.canHold(w, it)) { const left = gridAdd(g, it); if (!left) return 0; } }
    if (nestBad(it)) return it.n;
    return carryAdd(it);
  },
  setEquip(i) {
    const K = S.sets && S.sets[i]; if (!K || GAME.mode !== 'base') return;
    const miss = {}, room = [], note = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
    // 1) peças do corpo: mochila e colete de carga primeiro (definem as grades)
    const order = ['pack', 'rig', ...SLOTS.map(s => s[0]).filter(s => s !== 'pack' && s !== 'rig')];
    for (const s of order) {
      const want = K.slots[s]; if (!want || !I[want.k]) continue; const cur = S.eq[s]; if (cur && cur.k === want.k) continue;
      const it = S.stash.items.find(e => e.it.u === want.u)?.it || this.take(want.k, 1)[0];
      if (!it) { note(miss, want.k); continue; }
      gridRemove(S.stash, it);
      if (cur) { if (!findSpot(S.stash, cur)) { gridAdd(S.stash, it); room.push(I[cur.k].n); continue; } this.unload(cur); if (gridAdd(S.stash, cur)) { gridAdd(S.stash, it); room.push(I[cur.k].n); continue; } }
      S.eq[s] = it; it.r = 0; if (s === 'pack') for (const o of fitPack(it)) gridAdd(S.stash, o);
    }
    fixQuick();
    // 2) o que vai dentro: completa o que falta, item por item
    const need = {}; for (const c of K.carry) if (I[c.k]) need[c.k] = (need[c.k] || 0) + c.n;
    for (const k in need) {
      let def = need[k] - carryCount(k); if (def <= 0) continue;
      for (const c of K.carry.filter(c => c.k === k)) {
        if (def <= 0) break; let want = Math.min(c.n, def);
        for (const it of this.take(k, want)) {
          const n0 = I[k].st > 1 ? it.n : 1, left = this.put(it, c.w);
          if (left) { it.n = left; gridAdd(S.stash, it); room.push(I[k].n); }
          const got = I[k].st > 1 ? n0 - left : left ? 0 : 1; want -= got; def -= got;
        }
        if (want > 0 && !S.stash.items.some(e => e.it.k === k)) { note(miss, k, want); def -= want; }
      }
    }
    // 3) carrega armas e pentes do conjunto com a munição do depósito
    let rounds = 0;
    for (const s of ['prim', 'sec']) if (S.eq[s] && K.slots[s]) rounds += GUN.fill(S.eq[s]) || 0;
    for (const g of carryGrids()) for (const e of g.items) if (I[e.it.k].mg && K.carry.some(c => c.k === e.it.k)) rounds += GUN.fill(e.it) || 0;
    onInvChange(); save(); this.refresh();
    const ml = Object.entries(miss).map(([k, n]) => `${I[k].n}${n > 1 ? ' ×' + n : ''}`), rl = [...new Set(room)];
    if (ml.length || rl.length) modal(`<h2>${esc(K.n)}</h2><p>Montado com o que havia no depósito${rounds ? ` (${rounds} cartuchos carregados)` : ''}.</p>${ml.length ? `<p class="bad">Faltou no depósito: ${esc(ml.join(', '))}.</p>` : ''}${rl.length ? `<p class="bad">Sem espaço para: ${esc(rl.join(', '))}.</p>` : ''}`);
    else toast(`“${esc(K.n)}” montado${rounds ? ` · ${rounds} cartuchos carregados` : ''}.`, 'good');
  },
  // linha na tela do UAZ
  uazRow() {
    const L = S.sets || [];
    return `<div class="row qset-uaz"><span class="mut" style="font-size:12px">Montar conjunto salvo:</span>${L.map((K, i) => `<button data-act="seteq:${i}">${esc(K.n)}</button>`).join('')}<button data-act="sets">${L.length ? 'Gerenciar' : 'Criar conjunto'}</button></div>`;
  },

  // ---------------------------------------------------------------------------------------------
  // direção do dano: marca vermelha em volta do personagem, apontando de onde veio
  // ---------------------------------------------------------------------------------------------
  hits: [],
  hit(R, src, dmg) {
    const P = R.P; if (!src || !P) return; const a = Math.atan2(src.y - (P.y - 10), src.x - P.x);
    const old = this.hits.find(h => Math.abs(angDiff(h.a, a)) < .3); if (old) { old.t = 1.4; old.a = a; old.k = Math.min(1, old.k + .3); } else this.hits.push({ a, t: 1.4, k: clamp(.5 + dmg / 30, .5, 1) });
  },
  tickHits(dt) { for (const h of this.hits) h.t -= dt; this.hits = this.hits.filter(h => h.t > 0); },
  drawHits(R, ox, oy) {
    if (!this.hits.length) return; const P = R.P, px = (P.x + ox) * SC, py = (P.y - 10 + oy) * SC, rad0 = Math.min(cvs.width, cvs.height) * .3;
    ctx.save(); ctx.lineCap = 'round';
    for (const h of this.hits) {
      const al = clamp(h.t / .9, 0, 1) * h.k, cs = Math.cos(h.a), sn = Math.sin(h.a);
      // perto da borda do mapa o personagem não fica no centro: o raio encolhe para a marca não sair da tela
      const ex = cs > 1e-3 ? (cvs.width - px) / cs : cs < -1e-3 ? -px / cs : 1e9, ey = sn > 1e-3 ? (cvs.height - py) / sn : sn < -1e-3 ? -py / sn : 1e9;
      const rad = Math.max(36 * DPR, Math.min(rad0, Math.min(ex, ey) - 26 * DPR));
      ctx.strokeStyle = `rgba(230,40,20,${al * .85})`; ctx.lineWidth = 7 * DPR; ctx.beginPath(); ctx.arc(px, py, rad, h.a - .3, h.a + .3); ctx.stroke();
      ctx.fillStyle = `rgba(255,90,60,${al})`; ctx.save(); ctx.translate(px + Math.cos(h.a) * (rad + 12 * DPR), py + Math.sin(h.a) * (rad + 12 * DPR)); ctx.rotate(h.a);
      ctx.beginPath(); ctx.moveTo(9 * DPR, 0); ctx.lineTo(-5 * DPR, -8 * DPR); ctx.lineTo(-5 * DPR, 8 * DPR); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  },

  // ---------------------------------------------------------------------------------------------
  // vibração (celular; o navegador ou o aplicativo podem bloquear)
  // ---------------------------------------------------------------------------------------------
  vibOn: (() => { try { return localStorage.getItem('zonacinza.vib') !== '0'; } catch (e) { return true; } })(),
  vibT: 0,
  vib(p, gap = 0) {
    if (!TOUCHV || !this.vibOn || !navigator.vibrate) return; const now = performance.now(); if (gap && now < this.vibT) return; this.vibT = now + gap * 1000;
    try { navigator.vibrate(p); } catch (e) { }
  },
};

// ---------- ligações com o resto do jogo ----------
Object.assign(ACT, {
  backup() { QOL.backup(); }, bkcopy() { QOL.copy(); }, bkfile() { QOL.download(); },
  bkimp() { const t = $('#bk-in'); if (!t || !t.value.trim()) { toast('Cole o código no campo de importar.', 'bad'); return; } QOL.importCode(t.value); },
  bkopen() { const f = $('#bk-file'); if (f) { f.value = ''; f.click(); } }, bkundo() { QOL.undo(); },
  sets() { QOL.sets(); }, setnew() { QOL.setNew(); }, setsave(i) { QOL.setSave(+i); }, setdel(i) { QOL.setDel(+i); }, seteq(i) { QOL.setEquip(+i); },
  vibr() { QOL.vibOn = !QOL.vibOn; try { localStorage.setItem('zonacinza.vib', QOL.vibOn ? '1' : '0'); } catch (e) { } if (QOL.vibOn) QOL.vib(60); pauseMenu(); },
});
// novo jogo guarda o progresso anterior (dá para recuperar na Cópia do progresso)
{ const ng = startNewGame; startNewGame = function (diff) { try { const cur = localStorage.getItem(SAVE_KEY); if (cur) localStorage.setItem(BAK_KEY, cur); } catch (e) { } ng(diff); }; }
// pausa: cópia do progresso (no abrigo) e vibração (no celular)
{ const pm = pauseMenu; pauseMenu = function () { pm(); const B = $('#pause-btns'), raid = GAME.mode === 'raid';
  if (!raid) { const ref = B.querySelector('[data-act=tomenu]'); ref && ref.insertAdjacentHTML('beforebegin', '<button data-act="backup">Cópia do progresso (exportar e importar)</button>'); }
  if (TOUCHV) B.insertAdjacentHTML('beforeend', `<button data-act="vibr">Vibração: ${QOL.vibOn ? 'ligada' : 'desligada'}</button>`); }; }
// inventário no abrigo: botão dos conjuntos
{ const r0 = INV.render; INV.render = function () { r0.call(this); if (!this.open) return; const h = $('#inv .ihead'); let b = $('#inv-sets');
  if (!b) { h.querySelector('.x').insertAdjacentHTML('beforebegin', '<button class="mini" id="inv-sets" data-act="sets">Conjuntos</button>'); b = $('#inv-sets'); }
  b.classList.toggle('hidden', GAME.mode !== 'base'); }; }
// lembrete de cópia ao voltar da zona
{ const sc = ACT.sumclose; ACT.sumclose = function () { sc.call(this); QOL.remind(); }; }
