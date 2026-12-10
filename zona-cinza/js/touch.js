// ============ ZONA CINZA — controles de toque (celular deitado) ============
// Joystick esquerdo anda (na borda corre). Joystick direito mira; empurrado até a borda, atira.
// Botões fixos à direita; botões de contexto só aparecem quando servem. O PC não muda nada.
const TC = {
  on: false, R: 56, // raio do joystick (px CSS)
  st: {}, // ponteiros ativos: id -> { k: 'mv'|'am', x0, y0 }
  mv: { x: 0, y: 0, m: 0 }, am: { a: 0, m: 0, on: false },
  face: 0, relT: 9, fireOn: false, fireT: 0, ads: false, shift: false, visT: 0, vis: {}, eLbl: '',
  assist: (() => { try { return localStorage.getItem('zonacinza.assist') !== '0'; } catch (e) { return true; } })(),

  // ---------- ligar ----------
  init() {
    const want = /[?&]touch\b/.test(location.search) || matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);
    if (want) this.enable();
    addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !this.on) this.enable(); }, true);
  },
  enable() {
    if (this.on) return; this.on = true; TOUCHV = true; document.body.classList.add('touch'); resize();
    this.build();
    const mb = $('#menu .mbtns'); if (mb && !mb.querySelector('[data-act=fs]')) mb.insertAdjacentHTML('beforeend', '<button data-act="fs">Tela cheia</button>');
    const ih = $('#inv .ihelp'); if (ih) ih.innerHTML = 'Toque: informações · toque duplo: transferir · segure e arraste: mover (botão GIRAR durante o arraste) · segure parado: ações · deslize rápido: rolar';
    const mp = $('#mapov p'); if (mp) mp.textContent = 'Toque para fechar o mapa';
    $('#mapov').addEventListener('pointerdown', () => { if (this.on) $('#mapov').classList.add('hidden'); });
    // atalhos da mochila, conferir munição
    $('#h-quick').addEventListener('pointerdown', e => { const q = e.target.closest('.qs'); if (!q) return; e.preventDefault(); AU.init(); PRESSED.add('Digit' + ([...q.parentNode.children].indexOf(q) + 4)); });
    $('#h-weap').addEventListener('pointerdown', e => { e.preventDefault(); PRESSED.add('KeyT'); });
  },
  build() {
    const B = (id, lbl, cls = '') => `<button class="tb ${cls}" data-tb="${id}">${lbl}</button>`;
    const d = document.createElement('div'); d.id = 'tc'; d.className = 'hidden';
    d.innerHTML = `<div class="tz" id="tz-l"></div><div class="tz" id="tz-r"></div>
      <div class="stk idle" id="stk-mv"><i></i></div><div class="stk idle" id="stk-am"><i></i></div>
      <div id="tc-top">${B('inv', 'Mochila')}${B('map', 'Mapa')}${B('exits', 'Saídas')}${B('light', 'Lanterna')}${B('char', 'Personagem')}${B('jour', 'Missões')}${B('pause', 'Pausa')}</div>
      <div id="tc-col">${B('crouch', 'Agachar')}${B('melee', 'Golpe')}${B('ads', 'Mirar')}${B('swap', 'Trocar arma')}${B('reload', 'Recarregar', 'big')}</div>
      <div id="tc-ctx">${B('gren', 'Granada')}${B('heal', 'Tratar')}${B('use', 'Interagir', 'pri')}</div>`;
    document.body.appendChild(d);
    document.body.insertAdjacentHTML('beforeend', '<button id="tc-rot" class="hidden">Girar</button><div id="rotate"><div><b>Gire o celular</b><br>O jogo é feito para a tela deitada.</div></div>');
    for (const z of ['tz-l', 'tz-r']) {
      const el = $('#' + z);
      el.addEventListener('pointerdown', e => this.down(e, z === 'tz-l' ? 'mv' : 'am', el));
      el.addEventListener('pointermove', e => this.move(e));
      el.addEventListener('pointerup', e => this.up(e)); el.addEventListener('pointercancel', e => this.up(e));
    }
    d.addEventListener('pointerdown', e => { const b = e.target.closest('[data-tb]'); if (!b) return; e.preventDefault(); e.stopPropagation(); AU.init(); this.press(b.dataset.tb, b); });
    d.addEventListener('contextmenu', e => e.preventDefault());
    $('#tc-rot').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const D = INV.drag; if (!D) return; D.r ^= 1; INV.moveDrag({ clientX: D.lx, clientY: D.ly, pointerId: D.pid }); });
  },

  // ---------- joysticks ----------
  down(e, k, el) {
    e.preventDefault(); AU.init();
    if (k === 'am' && !this.aimOK()) k = 'mv'; // no abrigo, fora do estande, a tela toda anda
    if (Object.values(this.st).some(s => s.k === k)) return;
    const R = this.R, x0 = clamp(e.clientX, R + 8, innerWidth - R - 8), y0 = clamp(e.clientY, R + 8, innerHeight - R - 8);
    this.st[e.pointerId] = { k, x0, y0 }; try { el.setPointerCapture(e.pointerId); } catch (er) { }
    const s = $('#stk-' + k); s.classList.remove('idle'); s.style.left = x0 + 'px'; s.style.top = y0 + 'px';
    this.move(e);
  },
  move(e) {
    const s = this.st[e.pointerId]; if (!s) return; e.preventDefault();
    let dx = e.clientX - s.x0, dy = e.clientY - s.y0; const l = Math.hypot(dx, dy), R = this.R, m = Math.min(1, l / R);
    const knob = $('#stk-' + s.k + ' i'); const kl = Math.min(l, R); knob.style.transform = `translate(${l ? dx / l * kl : 0}px,${l ? dy / l * kl : 0}px)`;
    if (s.k === 'mv') { if (m < .18) this.mv = { x: 0, y: 0, m: 0 }; else this.mv = { x: dx / l, y: dy / l, m }; $('#stk-mv').classList.toggle('hot', m > .92); }
    else { this.am.m = m; this.am.on = m > .22; if (this.am.on) this.am.a = Math.atan2(dy, dx); $('#stk-am').classList.toggle('hot', m >= .8); }
  },
  up(e) {
    const s = this.st[e.pointerId]; if (!s) return; delete this.st[e.pointerId];
    const el = $('#stk-' + s.k); el.classList.add('idle'); el.classList.remove('hot'); el.style.left = el.style.top = ''; $('#stk-' + s.k + ' i').style.transform = '';
    if (s.k === 'mv') this.mv = { x: 0, y: 0, m: 0 }; else { this.am.on = false; this.am.m = 0; this.relT = 0; }
  },
  release() { for (const id in this.st) this.up({ pointerId: id }); },
  aimOK() { return GAME.mode === 'raid' || (GAME.mode === 'base' && HO.inRange && !!HO.gun()); },

  // ---------- botões ----------
  press(id, b) {
    const R = GAME.mode === 'raid' ? RAID : null;
    switch (id) {
      case 'inv': PRESSED.add('Tab'); break;
      case 'pause': PRESSED.add('Escape'); break;
      case 'map': PRESSED.add('KeyM'); break;
      case 'exits': if (R) R.showExits = 6; break;
      case 'light': PRESSED.add('KeyL'); break;
      case 'char': PRESSED.add('KeyC'); break;
      case 'jour': PRESSED.add('KeyJ'); break;
      case 'crouch': PRESSED.add('KeyC'); break;
      case 'melee': PRESSED.add('KeyF'); break;
      case 'ads': this.ads = !this.ads; break;
      case 'swap': M.wheel += 1; break;
      case 'reload': PRESSED.add(R && this.jam() ? 'KeyB' : 'KeyR'); break;
      case 'gren': PRESSED.add('KeyG'); break;
      case 'heal': PRESSED.add('KeyH'); break;
      case 'use': PRESSED.add('KeyE'); break;
    }
  },
  jam() { const it = RAID.weapon && RAID.weapon(); return !!(it && it.jam); },

  // ---------- a cada quadro (antes da lógica) ----------
  frame(dt) {
    const play = (GAME.mode === 'raid' || GAME.mode === 'base') && !uiOpen() && !(GAME.mode === 'raid' && (RAID.dying > 0 || RAID.done));
    const tc = $('#tc'); if (tc) tc.classList.toggle('hidden', !play);
    const bm = GAME.mode === 'base'; if (bm !== this.bm) { this.bm = bm; document.body.classList.toggle('base-mode', bm); }
    $('#tc-rot').classList.toggle('hidden', !(INV.drag && INV.drag.moved && INV.drag.touch));
    if (innerHeight > innerWidth && GAME.mode === 'raid' && !isOpen('#pause') && !RAID.done) pauseMenu(); // em pé, a incursão pausa
    if (!play) { if (Object.keys(this.st).length) this.release(); if (this.shift) { KEYS.delete('ShiftLeft'); this.shift = false; } if (M.down && this.fireOn) { M.down = false; this.fireOn = false; } return; }
    if ((this.visT -= dt) <= 0) { this.visT = .15; this.updVis(); }
    // correr
    const run = this.mv.m > .92; if (run !== this.shift) { this.shift = run; if (run) KEYS.add('ShiftLeft'); else KEYS.delete('ShiftLeft'); }
    // atirar: joystick da mira na borda
    const aimOK = this.aimOK(); if (!aimOK && this.ads) this.ads = false;
    const fire = aimOK && this.am.on && this.am.m >= .8;
    if (fire) { if (!this.fireOn) { M.click = true; this.fireT = .2; } else if ((this.fireT -= dt) <= 0) { M.click = true; this.fireT = .2; } M.down = true; } // semiautomática: um disparo a cada toque simulado
    else if (this.fireOn) M.down = false;
    this.fireOn = fire;
    M.rdown = this.ads && aimOK;
    // ponto de mira na tela (câmera, granada e retícula)
    const H = GAME.mode === 'raid' ? RAID : HO, P = H.P; if (!P || !H.cam) return;
    const d = (this.ads ? 165 : 90) * SC, px = (P.x - H.cam.x) * SC, py = (P.y - 11 - H.cam.y) * SC;
    M.x = px + Math.cos(this.face) * d; M.y = py + Math.sin(this.face) * d;
  },
  // ângulo da mira: joystick direito (com assistência leve) ou, solto, para onde anda
  aimAngle(H, P, dt) {
    this.relT += dt;
    if (this.am.on) {
      let a = this.am.a;
      if (this.assist && GAME.mode === 'raid') a += this.pull(H, P, a);
      this.face = a;
    } else if (this.mv.m && this.relT > .35 && !this.ads) {
      const tgt = Math.atan2(this.mv.y, this.mv.x); let df = Math.atan2(Math.sin(tgt - this.face), Math.cos(tgt - this.face));
      this.face += clamp(df, -10 * dt, 10 * dt);
    }
    return this.face;
  },
  pull(R, P, a) { // puxa até 60% do caminho para o alvo visível mais próximo do ângulo (dentro de ~12°)
    const ws = R.ws, rng = ws ? Math.min(ws.range || 420, 460) : 70; let best = 0, bd = .21;
    const tst = (e, va) => { if (va < .5 || e.hp <= 0) return; const d = dist(e.x, e.y, P.x, P.y); if (d > rng) return; const t = Math.atan2(e.y - 12 - (P.y - 11), e.x - P.x), df = Math.atan2(Math.sin(t - a), Math.cos(t - a)); if (Math.abs(df) < bd) { bd = Math.abs(df); best = df; } };
    for (const e of R.foes) tst(e, e.va); for (const f of R.fauna || []) tst(f, f.va);
    return best * .6;
  },
  // mostra só o botão que serve
  updVis() {
    const raid = GAME.mode === 'raid', R = RAID, H = raid ? R : HO, P = H.P || {};
    const gun = raid ? !!R.ws : HO.inRange && !!HO.gun(), w = S.w || {};
    const V = {
      inv: 1, pause: 1, char: !raid, jour: !raid,
      map: raid && !!findCarry(it => I[it.k].map === R.map), exits: raid, light: raid && R.hasLight(true),
      crouch: raid, melee: raid && gun, ads: gun, swap: raid && ['prim', 'sec', 'melee'].filter(s => S.eq[s]).length > 1, reload: gun,
      gren: raid && carryCount('f1') > 0, heal: raid && !!(w.hb || w.lb || w.fl || w.fa || w.sprain || S.hp < maxHp() - 1),
      use: !!H.near && !(raid ? P.use : HO.act),
    };
    if (V.use !== this.vis.use) document.body.classList.toggle('has-use', !!V.use);
    for (const k in V) { const on = !!V[k]; if (this.vis[k] !== on) { this.vis[k] = on; const b = $(`#tc [data-tb=${k}]`); if (b) b.classList.toggle('hidden', !on); } }
    // rótulos e estados
    const set = (k, t) => { const b = $(`#tc [data-tb=${k}]`); if (b && b.textContent !== t) b.textContent = t; };
    if (V.use) { const p = $('#prompt'), t = p && !p.classList.contains('hidden') ? p.textContent.split(' · ')[0].replace(/^E\s+/, '').trim() : ''; set('use', t ? (t.length > 22 ? t.slice(0, 21) + '…' : t) : 'Interagir'); }
    if (raid) set('reload', this.jam() ? 'Desengasgar' : 'Recarregar');
    $('#tc [data-tb=reload]').classList.toggle('bad', raid && this.jam());
    $('#tc [data-tb=crouch]').classList.toggle('on', raid && !!P.crouch);
    $('#tc [data-tb=ads]').classList.toggle('on', this.ads);
    $('#tc [data-tb=light]').classList.toggle('on', raid && !!P.light);
    $('#stk-am').classList.toggle('hidden', !this.aimOK());
  },

  // ---------- tela cheia e opções ----------
  fs() {
    const el = document.documentElement, on = document.fullscreenElement || document.webkitFullscreenElement;
    if (on) { (document.exitFullscreen || document.webkitExitFullscreen || (() => { })).call(document); return; }
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) { toast('Este navegador não deixa o jogo em tela cheia. Gire o celular e esconda a barra do navegador.', 'bad'); return; }
    Promise.resolve(req.call(el)).then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => { }); }).catch(() => toast('A tela cheia foi bloqueada aqui (abra o link direto no navegador).', 'bad'));
  },
  how: `<h2>Controles no celular</h2><ul>
    <li><b>Joystick esquerdo:</b> andar; empurrado até a borda, correr.</li>
    <li><b>Joystick direito:</b> mirar; empurrado até a borda, atira (ou golpeia). Solto, o personagem olha para onde anda. Assistência de mira leve (liga e desliga na pausa).</li>
    <li><b>Botões à direita:</b> recarregar (vira desengasgar com a arma travada), trocar arma, mirar com precisão, golpe e agachar.</li>
    <li><b>Aparecem só quando servem:</b> interagir (com o nome da ação), tratar ferimento, granada, mapa, lanterna.</li>
    <li><b>Atalhos:</b> toque nos quadrados do rodapé. Toque na munição para conferir o número exato.</li>
    <li><b>Mochila:</b> toque mostra informações; toque duplo transfere; segure e arraste para mover (botão GIRAR); segure parado para as ações.</li>
  </ul>`,
};
ACT.fs = () => TC.fs();
ACT.assist = () => { TC.assist = !TC.assist; try { localStorage.setItem('zonacinza.assist', TC.assist ? '1' : '0'); } catch (e) { } pauseMenu(); };
{ const pm0 = pauseMenu; pauseMenu = function () { pm0(); if (!TOUCHV) return; $('#pause-btns').insertAdjacentHTML('beforeend', `<button data-act="assist">Assistência de mira: ${TC.assist ? 'ligada' : 'desligada'}</button><button data-act="fs">Tela cheia</button>`); }; }
{ const h0 = ACT.howto; ACT.howto = function () { if (TOUCHV) modal(TC.how + HOWTO); else h0.call(this); }; }
TC.init();
