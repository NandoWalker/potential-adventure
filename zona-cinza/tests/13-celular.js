// Celular deitado: controles de toque, inventário ao toque, painéis compactos
const { chromium, devices } = require('playwright');
const { GAME_URL, OUT } = require('./_env');
const DEV = process.argv[2] || 'Pixel 7 landscape';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices[DEV] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const tag = DEV.split(' ')[0].toLowerCase();
  const shot = async n => { await pg.waitForTimeout(250); await pg.screenshot({ path: OUT + 'm_' + tag + '_' + n + '.png', scale: 'css' }); };
  const log = async (t, fn, a) => { try { console.log(t, await pg.evaluate(fn, a)); } catch (e) { console.log(t, 'EXC', e.message.split('\n')[0]); } };
  const cdp = await ctx.newCDPSession(pg);
  const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(p => ({ x: p[0], y: p[1], id: p[2] || 0 })) });
  const tap = async (x, y) => { await T('touchStart', [[x, y]]); await pg.waitForTimeout(60); await T('touchEnd', []); await pg.waitForTimeout(80); };
  const tapSel = async sel => { const r = await pg.evaluate(s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, sel); if (!r) { console.log('sem', sel); return; } await tap(r[0], r[1]); };
  await pg.goto(GAME_URL); await pg.waitForTimeout(2000);
  const W = await pg.evaluate(() => [innerWidth, innerHeight]);
  await log('modo', () => JSON.stringify({ touch: TOUCHV, DPR, SC: +SC.toFixed(2), VW, VH, fs: !!document.querySelector('#menu [data-act=fs]') }));
  await shot('01_menu');
  await pg.evaluate(() => localStorage.clear()); await tapSel('[data-act=newgame]'); await pg.waitForTimeout(300); await shot('02_novojogo');
  await tapSel('#m-btns button.pri'); await pg.waitForTimeout(600); await tapSel('#m-btns button'); await pg.waitForTimeout(1200);
  await shot('03_base');
  // andar com o joystick esquerdo
  await log('andar', async () => { window.__x0 = HO.P.x; return 'ok'; });
  await T('touchStart', [[110, W[1] - 100]]); for (let i = 1; i <= 6; i++) { await T('touchMove', [[110 + i * 12, W[1] - 100]]); await pg.waitForTimeout(30); }
  await pg.waitForTimeout(800); await shot('04_base_andando');
  await log('andou', () => JSON.stringify({ dx: Math.round(HO.P.x - __x0), mv: TC.mv, shift: TC.shift }));
  await T('touchEnd', []); await pg.waitForTimeout(100);
  // tela toda anda no abrigo (fora do estande)
  await log('base zona dir', async () => { window.__y0 = HO.P.y; return 'ok'; });
  await T('touchStart', [[W[0] - 300, 200]]); await T('touchMove', [[W[0] - 300, 150]]); await pg.waitForTimeout(500); await T('touchEnd', []);
  await log('andou dir', () => JSON.stringify({ dy: Math.round(HO.P.y - __y0) }));
  // botão de interagir perto de uma estação
  await log('interagir', async () => { const s = HO.spotsNow().find(s => s.id === 'bancada' || s.k === 'st') || HO.spotsNow()[0]; HO.P.x = s.x; HO.P.y = s.y + 10; await new Promise(r => setTimeout(r, 400)); return JSON.stringify({ near: !!HO.near, btn: !document.querySelector('#tc [data-tb=use]').classList.contains('hidden'), lbl: document.querySelector('#tc [data-tb=use]').textContent }); });
  await shot('05_base_interagir');
  await tapSel('#tc [data-tb=use]'); await pg.waitForTimeout(500);
  await log('painel', () => JSON.stringify({ panel: !document.querySelector('#panel').classList.contains('hidden') || !!HO.act, tc: document.querySelector('#tc').classList.contains('hidden') }));
  await shot('06_base_painel');
  await pg.evaluate(() => closePanel && closePanel()); await pg.waitForTimeout(200);
  // inventário
  await tapSel('#tc [data-tb=inv]'); await pg.waitForTimeout(500);
  await log('inv aberto', () => JSON.stringify({ open: INV.open, CELL }));
  await shot('07_inv');
  // toque simples: ficha; toque duplo: transferência; segurar: ações; deslize: rolar
  const itPos = await pg.evaluate(() => { const el = [...document.querySelectorAll('#inv-stash .it')].find(e => !e.classList.contains('hid')); const r = el.getBoundingClientRect(); return { u: el.dataset.u, x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await tap(itPos.x, itPos.y); await pg.waitForTimeout(200);
  await log('toque ficha', () => JSON.stringify({ tip: !document.querySelector('#inv-tip').classList.contains('hidden'), txt: document.querySelector('#inv-tip').innerText.slice(0, 40) }));
  await shot('08_inv_ficha');
  await T('touchStart', [[itPos.x, itPos.y]]); await pg.waitForTimeout(700);
  await log('segurar menu', () => JSON.stringify({ menu: !document.querySelector('#inv-menu').classList.contains('hidden'), items: [...document.querySelectorAll('#inv-menu button')].map(b => b.textContent).slice(0, 5) }));
  await T('touchEnd', []); await pg.waitForTimeout(150); await shot('09_inv_menu');
  await tap(20, W[1] - 20); await pg.waitForTimeout(200);
  await log('rolar antes', () => { const c = document.querySelector('#inv-stash'); return JSON.stringify({ st: c.scrollTop, sh: c.scrollHeight, ch: c.clientHeight }); });
  await T('touchStart', [[itPos.x, itPos.y]]); for (let i = 1; i <= 5; i++) { await T('touchMove', [[itPos.x, itPos.y - i * 30]]); await pg.waitForTimeout(16); } await T('touchEnd', []); await pg.waitForTimeout(150);
  await log('rolar depois', () => { const c = document.querySelector('#inv-stash'); return JSON.stringify({ st: c.scrollTop, drag: !!INV.drag }); });
  await pg.evaluate(() => { document.querySelector('#inv-stash').scrollTop = 0; });
  // segurar e arrastar do depósito para a mochila
  const mv = await pg.evaluate(() => { const el = [...document.querySelectorAll('#inv-stash .it')].find(e => { const f = INV.findIt(e.dataset.u); return f && I[f.it.k].w === 1 && I[f.it.k].h === 1; }); const r = el.getBoundingClientRect(); const g = document.querySelector('#inv-carry .grid[data-gid=pack]') || document.querySelector('#inv-carry .grid'); const rg = g.getBoundingClientRect(); const f = INV.findIt(el.dataset.u); window.__mv = f.it; return { x: r.x + 8, y: r.y + 8, tx: rg.x + rg.width - 10, ty: rg.y + rg.height - 10, k: f.it.k, gid: g.dataset.gid }; });
  await T('touchStart', [[mv.x, mv.y]]); await pg.waitForTimeout(260);
  for (let i = 1; i <= 8; i++) { await T('touchMove', [[mv.x + (mv.tx - mv.x) * i / 8, mv.y + (mv.ty - mv.y) * i / 8]]); await pg.waitForTimeout(20); }
  await log('arrastando', () => JSON.stringify({ drag: !!INV.drag, moved: INV.drag && INV.drag.moved, rot: !document.querySelector('#tc-rot').classList.contains('hidden') }));
  await shot('10_inv_arrasto');
  await T('touchEnd', []); await pg.waitForTimeout(200);
  await log('arrastou', () => { const l = locateItem(__mv); return JSON.stringify({ where: l && (l.g === S.stash ? 'stash' : l.slot || 'outro'), inPack: l && l.g === S.eq.pack.g }); });
  // toque duplo transfere
  const dt2 = await pg.evaluate(() => { const el = [...document.querySelectorAll('#inv-stash .it')].find(e => !e.classList.contains('hid')); const r = el.getBoundingClientRect(); window.__dt = INV.findIt(el.dataset.u).it; return { x: r.x + 6, y: r.y + 6 }; });
  await tap(dt2.x, dt2.y); await pg.waitForTimeout(60); await tap(dt2.x, dt2.y); await pg.waitForTimeout(200);
  await log('toque duplo', () => { const l = locateItem(__dt); return JSON.stringify({ stash: !!(l && l.g === S.stash) }); });
  await tapSel('[data-act=closeinv]'); await pg.waitForTimeout(300);
  // ---------- incursão ----------
  await pg.evaluate(() => { S.eq.prim = mkItem('ak74'); S.eq.prim.mag = mkItem('mag_ak545'); S.eq.prim.mag.rd = 'N'.repeat(30); gridAdd(S.eq.pack.g, mkItem('f1', 2)); { const m2 = mkItem('mag_ak545'); m2.rd = 'N'.repeat(30); gridAdd(S.eq.pack.g, m2); } gridAdd(S.eq.pack.g, mkItem('flashlight')); S.hp = 100; S.clock = S.yr0 + 2 * 1440 + 11 * 60; RAID.start('lesnoye', false, { season: 'outono', wx: 'limpo', cond: null }); });
  await pg.waitForTimeout(1500); await pg.evaluate(() => { RAID.foes = []; document.querySelectorAll('.toast').forEach(t => t.remove()); });
  await shot('11_raid');
  await log('raid botoes', () => JSON.stringify([...document.querySelectorAll('#tc .tb')].filter(b => !b.classList.contains('hidden')).map(b => b.textContent)));
  await pg.evaluate(() => { TC.aim = 'manual'; });
  // mirar com o joystick direito e atirar na borda
  await log('mira0', () => JSON.stringify({ aim: +RAID.P.aim.toFixed(2), rounds: GUN.rounds(S.eq.prim) }));
  const rx = W[0] - 330, ry = W[1] - 110;
  await T('touchStart', [[rx, ry, 1]]); await T('touchMove', [[rx, ry - 30, 1]]); await pg.waitForTimeout(250);
  await log('mira cima', () => JSON.stringify({ aim: +RAID.P.aim.toFixed(2), down: M.down, rounds: GUN.rounds(S.eq.prim) }));
  await T('touchMove', [[rx, ry - 60, 1]]); await pg.waitForTimeout(400);
  await log('atirando', () => JSON.stringify({ aim: +RAID.P.aim.toFixed(2), down: M.down, rounds: GUN.rounds(S.eq.prim), hot: document.querySelector('#stk-am').classList.contains('hot') }));
  await shot('12_raid_tiro');
  await T('touchEnd', []); await pg.waitForTimeout(150);
  // andar e mirar ao mesmo tempo (dois dedos)
  await T('touchStart', [[110, W[1] - 100, 0]]); await T('touchMove', [[170, W[1] - 100, 0]]); await T('touchStart', [[170, W[1] - 100, 0], [rx, ry, 1]]); await T('touchMove', [[170, W[1] - 100, 0], [rx - 40, ry, 1]]); await pg.waitForTimeout(400);
  await log('dois dedos', () => JSON.stringify({ mv: TC.mv.m > 0, am: TC.am.on, aim: +RAID.P.aim.toFixed(2) }));
  await T('touchEnd', []); await pg.waitForTimeout(150);
  // solto: olha para onde anda
  await T('touchStart', [[110, W[1] - 100]]); await T('touchMove', [[110, W[1] - 160]]); await pg.waitForTimeout(900);
  await log('olha andando', () => JSON.stringify({ aim: +RAID.P.aim.toFixed(2) }));
  await T('touchEnd', []);
  // assistência de mira
  await log('assist', async () => { const R = RAID, P = R.P; R.foes = []; for (let k = 0; k < 6 && !R.foes.length; k++) R.spawnFoe('gray', 0); const e = R.foes[0]; e.x = P.x + 200; e.y = P.y - 11 + 12 + Math.tan(.12) * 200; e.st = 'idle'; e.cd = 99; e.va = 1; const fa = (R.fauna || []).filter(f => f.va > .5).length; const ep = [Math.round(e.x - P.x), Math.round(e.y - P.y)]; TC.am = { a: 0, m: .5, on: true }; const a1 = TC.aimAngle(R, P, .016); TC.assist = false; const a0 = TC.aimAngle(R, P, .016); TC.assist = true; TC.am = { a: 0, m: 0, on: false }; R.foes = []; return JSON.stringify({ ep, fa, alvo: .12, semAssist: +a0.toFixed(3), comAssist: +a1.toFixed(3) }); });
  // botões
  await tapSel('#tc [data-tb=crouch]'); await pg.waitForTimeout(150);
  await tapSel('#tc [data-tb=ads]'); await pg.waitForTimeout(200);
  await log('agachar mirar', () => JSON.stringify({ crouch: RAID.P.crouch, ads: RAID.P.ads, rdown: M.rdown }));
  await tapSel('#tc [data-tb=ads]'); await tapSel('#tc [data-tb=crouch]');
  await tapSel('#tc [data-tb=reload]'); await pg.waitForTimeout(150);
  await log('recarregar', () => JSON.stringify({ reload: RAID.P.reload > 0 }));
  await pg.waitForTimeout(3000);
  await tapSel('#tc [data-tb=swap]'); await pg.waitForTimeout(400);
  await log('trocar', () => JSON.stringify({ slot: RAID.P.wslot }));
  await tapSel('#tc [data-tb=swap]'); await pg.waitForTimeout(400); await tapSel('#tc [data-tb=swap]'); await pg.waitForTimeout(400);
  await log('slot', () => RAID.P.wslot);
  await log('contexto', () => { S.w.lb = 20; return 'ok'; }); await pg.waitForTimeout(300);
  await log('tratar visivel', () => JSON.stringify({ heal: !document.querySelector('#tc [data-tb=heal]').classList.contains('hidden'), gren: !document.querySelector('#tc [data-tb=gren]').classList.contains('hidden') }));
  await pg.evaluate(() => { S.w.lb = 0; });
  // atalho do rodapé e conferir munição
  await pg.evaluate(() => { S.eq.q0 = mkItem('bandage', 2); S.w.lb = 20; });
  await pg.waitForTimeout(300); await tapSel('#h-quick .qs'); await pg.waitForTimeout(200);
  await log('atalho', () => JSON.stringify({ use: RAID.P.use && RAID.P.use.name }));
  await pg.waitForTimeout(3500); await tapSel('#h-ammo'); await pg.waitForTimeout(200);
  await log('conferir', () => JSON.stringify({ chk: RAID.P.chk > 0 || RAID.P.chkShow > 0 }));
  // pegar algo no chão com o botão de interagir
  await log('chao', async () => { const R = RAID; window.__g0 = R.ground.length; R.ground.push({ x: R.P.x + 10, y: R.P.y, it: mkItem('bandage') }); await new Promise(r => setTimeout(r, 400)); return JSON.stringify({ near: !!R.near, lbl: document.querySelector('#tc [data-tb=use]').textContent }); });
  await shot('13_raid_chao');
  await tapSel('#tc [data-tb=use]'); await pg.waitForTimeout(400);
  await log('pegou', () => JSON.stringify({ antes: __g0 + 1, depois: RAID.ground.length }));
  // pausa com opções do celular
  await tapSel('#tc [data-tb=pause]'); await pg.waitForTimeout(300);
  await log('pausa', () => JSON.stringify([...document.querySelectorAll('#pause-btns button')].map(b => b.textContent)));
  await shot('14_pausa');
  await tapSel('[data-act=assist]'); await pg.waitForTimeout(200);
  await log('assist off', () => JSON.stringify({ assist: TC.assist, ls: localStorage.getItem('zonacinza.assist') }));
  await tapSel('[data-act=assist]'); await tapSel('[data-act=resume]'); await pg.waitForTimeout(200);
  // inventário na zona
  await tapSel('#tc [data-tb=inv]'); await pg.waitForTimeout(500); await shot('15_raid_inv');
  await tapSel('[data-act=closeinv]'); await pg.waitForTimeout(300);
  // em pé: aviso e pausa
  await pg.setViewportSize({ width: W[1], height: W[0] }); await pg.waitForTimeout(400);
  await log('retrato', () => JSON.stringify({ rot: getComputedStyle(document.querySelector('#rotate')).display, paused: !document.querySelector('#pause').classList.contains('hidden') }));
  await shot('16_retrato');
  await pg.setViewportSize({ width: W[0], height: W[1] }); await pg.waitForTimeout(400);
  await tapSel('[data-act=resume]'); await pg.waitForTimeout(200);
  // como jogar
  await tapSel('#tc [data-tb=pause]'); await pg.waitForTimeout(200); await tapSel('#pause [data-act=howto]'); await pg.waitForTimeout(300); await shot('17_howto');
  await log('howto', () => document.querySelector('#m-body').innerText.slice(0, 60));
  console.log('ERROS:', errs.length ? errs.join('\n') : 'nenhum'); await b.close();
})();
