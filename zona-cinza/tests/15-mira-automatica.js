// mira automática (celular) + editor de dificuldade no abrigo
const { chromium, devices } = require('playwright');
const { GAME_URL, OUT } = require('./_env');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7 landscape'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const shot = async n => { await pg.waitForTimeout(250); await pg.screenshot({ path: OUT + 'aa_' + n + '.png', scale: 'css' }); };
  const log = async (t, fn, a) => { try { console.log(t, await pg.evaluate(fn, a)); } catch (e) { console.log(t, 'EXC', e.message.split('\n')[0]); } };
  const cdp = await ctx.newCDPSession(pg);
  const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(p => ({ x: p[0], y: p[1], id: p[2] || 0 })) });
  const tap = async (x, y) => { await T('touchStart', [[x, y]]); await pg.waitForTimeout(60); await T('touchEnd', []); await pg.waitForTimeout(80); };
  const ctr = sel => pg.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, sel);
  const tapSel = async sel => { await pg.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'nearest' }); }, sel); const r = await ctr(sel); if (!r) { console.log('sem', sel); return; } await tap(r[0], r[1]); };
  await pg.goto(GAME_URL); await pg.waitForTimeout(1500);
  const W = await pg.evaluate(() => [innerWidth, innerHeight]);
  await pg.evaluate(() => localStorage.clear()); await tapSel('[data-act=newgame]'); await pg.waitForTimeout(300);
  await log('slider', () => JSON.stringify([...document.querySelectorAll('#m-body .dsl')].map(l => l.querySelector('span').textContent + ' ' + (l.querySelector('input') ? l.querySelector('input').min + '-' + l.querySelector('input').max : '')).filter(t => /inimigos/i.test(t))));
  await tapSel('#m-btns button.pri'); await pg.waitForTimeout(600); await tapSel('#m-btns button'); await pg.waitForTimeout(1000);
  // ---------- editor de dificuldade (pausa no abrigo) ----------
  await tapSel('#tc [data-tb=pause]'); await pg.waitForTimeout(300);
  await log('pausa abrigo', () => JSON.stringify([...document.querySelectorAll('#pause-btns button')].map(b => b.textContent)));
  await tapSel('[data-act=diffedit]'); await pg.waitForTimeout(300);
  await log('editor', () => JSON.stringify({ h2: document.querySelector('#m-body h2').textContent, foes: document.querySelector('#m-body [data-dk=foes]').value, pre: S.diff.preset }));
  await shot('01_dif_editor');
  await pg.evaluate(() => { const e = document.querySelector('#m-body [data-dk=foes]'); e.value = .4; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await log('saída do slider', () => document.querySelector('#m-body [data-dk=foes]').nextElementSibling.textContent);
  await tapSel('#m-btns button.pri'); await pg.waitForTimeout(300);
  await log('salvo', () => JSON.stringify({ diff: S.diff, saved: JSON.parse(localStorage.getItem(SAVE_KEY) || '{}').diff?.foes, modal: !document.querySelector('#modal').classList.contains('hidden'), paused: isOpen('#pause') }));
  await log('diffText', () => typeof SV.diffText === 'function' ? SV.diffText() : 'n/d');
  await pg.evaluate(() => { document.querySelectorAll('#pause:not(.hidden) [data-act=resume]').forEach(b => b.click()); });
  await pg.evaluate(() => { S.diff.foes = 1; });
  // ---------- incursão com mira automática ----------
  await pg.evaluate(() => { S.eq.prim = mkItem('ak74'); S.eq.prim.mag = mkItem('mag_ak545'); S.eq.prim.mag.rd = 'N'.repeat(30); S.hp = 100; S.clock = S.yr0 + 2 * 1440 + 11 * 60; RAID.start('lesnoye', false, { season: 'outono', wx: 'limpo', cond: null }); });
  await pg.waitForTimeout(1200); await pg.evaluate(() => { RAID.foes = []; RAID.fauna = []; document.querySelectorAll('.toast').forEach(t => t.remove()); });
  await pg.waitForTimeout(300);
  await log('modo', () => JSON.stringify({ aim: TC.aim, auto: TC.auto(), fire: !document.querySelector('#tc-fire').classList.contains('hidden'), fireTxt: document.querySelector('#tc-fire').textContent, stkAm: !document.querySelector('#stk-am').classList.contains('hidden'), body: document.body.classList.contains('aim-auto') }));
  await shot('02_raid_sem_alvo');
  // zona direita não mira mais
  await T('touchStart', [[W[0] - 330, W[1] - 160, 1]]); await T('touchMove', [[W[0] - 330, W[1] - 220, 1]]); await pg.waitForTimeout(200);
  await log('zona dir', () => JSON.stringify({ st: Object.values(TC.st).map(s => s.k), down: M.down }));
  await T('touchEnd', []);
  // sem alvo: olha para onde anda
  await T('touchStart', [[110, W[1] - 100]]); for (let i = 1; i <= 5; i++) { await T('touchMove', [[110, W[1] - 100 - i * 12]]); await pg.waitForTimeout(30); } await pg.waitForTimeout(500);
  await log('andando p/ cima', () => JSON.stringify({ face: +TC.face.toFixed(2), alvo: -1.57 }));
  await T('touchEnd', []); await pg.waitForTimeout(100);
  // um cinzento à direita: trava
  await pg.evaluate(() => { const R = RAID, P = R.P; for (let k = 0; k < 8 && !R.foes.length; k++) R.spawnFoe('gray', 0); const e = R.foes[0]; e.x = P.x + 180; e.y = P.y + 60; e.st = 'idle'; e.cd = 99; e.va = 1; e.hp = e.max = 9999; window.__e = e; });
  await pg.waitForTimeout(500);
  await log('travou', () => { const P = RAID.P, e = __e, a = Math.atan2(e.y - 12 - (P.y - 11), e.x - P.x); return JSON.stringify({ tgt: TC.tgt === e, va: +e.va.toFixed(2), aim: +RAID.P.aim.toFixed(2), alvo: +a.toFixed(2), cross: [Math.round(M.x / SC + RAID.cam.x - e.x), Math.round(M.y / SC + RAID.cam.y - e.y)] }); });
  await shot('03_travado');
  // segurar ATIRAR
  await log('antes', () => JSON.stringify({ rounds: GUN.rounds(S.eq.prim), hp: Math.round(__e.hp) }));
  const fb = await ctr('#tc-fire');
  await T('touchStart', [[fb[0], fb[1], 2]]); await pg.waitForTimeout(700);
  await log('atirando', () => JSON.stringify({ held: TC.fireHeld, down: M.down, rounds: GUN.rounds(S.eq.prim), hp: Math.round(__e.hp), on: document.querySelector('#tc-fire').classList.contains('on') }));
  await shot('04_atirando');
  await T('touchEnd', []); await pg.waitForTimeout(250);
  await log('soltou', () => JSON.stringify({ held: TC.fireHeld, down: M.down, r: GUN.rounds(S.eq.prim) }));
  // andar + atirar ao mesmo tempo (dois dedos), correndo na borda não bloqueia o tiro
  await T('touchStart', [[110, W[1] - 100, 0], [fb[0], fb[1], 2]]); await T('touchMove', [[175, W[1] - 100, 0], [fb[0], fb[1], 2]]); await pg.waitForTimeout(500);
  await log('anda+atira', () => JSON.stringify({ mv: +TC.mv.m.toFixed(2), shift: TC.shift, held: TC.fireHeld, r: GUN.rounds(S.eq.prim), tgt: TC.tgt === __e }));
  await T('touchEnd', []); await pg.waitForTimeout(200);
  // prioridade: cervo mais perto que o cinzento -> cinzento continua alvo; lobo atacando mais perto -> lobo
  await pg.evaluate(() => { const R = RAID, P = R.P; const c = ZN.mkAnimal('cervo', P.x - 70, P.y, 0); c.va = 1; R.fauna.push(c); window.__c = c; });
  await pg.waitForTimeout(300);
  await log('cervo perto', () => JSON.stringify({ alvoCinzento: TC.tgt === __e, alvoCervo: TC.tgt === __c }));
  await pg.evaluate(() => { RAID.foes = []; });
  await pg.waitForTimeout(300);
  await log('só cervo', () => JSON.stringify({ alvoCervo: TC.tgt === __c }));
  await pg.evaluate(() => { const R = RAID, P = R.P; const w = ZN.mkAnimal('lobo', P.x + 90, P.y + 20, 0); w.va = 1; w.st = 'chase'; R.fauna.push(w); window.__w = w; });
  await pg.waitForTimeout(300);
  await log('lobo atacando', () => JSON.stringify({ alvoLobo: TC.tgt === __w }));
  await pg.evaluate(() => { RAID.fauna = []; }); await pg.waitForTimeout(200);
  await log('sem nada', () => JSON.stringify({ tgt: TC.tgt }));
  // fora do alcance: não trava
  await pg.evaluate(() => { const R = RAID, P = R.P; for (let k = 0; k < 8 && !R.foes.length; k++) R.spawnFoe('gray', 0); const e = R.foes[0]; e.x = P.x + 900; e.y = P.y; e.va = 1; e.cd = 99; window.__f = e; });
  await pg.waitForTimeout(200);
  await log('longe', () => JSON.stringify({ tgt: TC.tgt === __f, range: RAID.ws && RAID.ws.range }));
  await pg.evaluate(() => { RAID.foes = []; });
  // ---------- pausa: alternar mira ----------
  await tapSel('#tc [data-tb=pause]'); await pg.waitForTimeout(300);
  await log('pausa raid', () => JSON.stringify([...document.querySelectorAll('#pause-btns button')].map(b => b.textContent)));
  await shot('05_pausa');
  await tapSel('[data-act=aimmode]'); await pg.waitForTimeout(200);
  await log('manual', () => JSON.stringify({ aim: TC.aim, ls: localStorage.getItem('zonacinza.aim'), btns: [...document.querySelectorAll('#pause-btns button')].map(b => b.textContent).filter(t => /Mira|Assist/.test(t)) }));
  await tapSel('[data-act=resume]'); await pg.waitForTimeout(400);
  await log('manual hud', () => JSON.stringify({ fire: !document.querySelector('#tc-fire').classList.contains('hidden'), stkAm: !document.querySelector('#stk-am').classList.contains('hidden'), body: document.body.classList.contains('aim-auto') }));
  await shot('06_manual');
  const rx = W[0] - 330, ry = W[1] - 110;
  await T('touchStart', [[rx, ry, 1]]); await T('touchMove', [[rx, ry - 60, 1]]); await pg.waitForTimeout(400);
  await log('manual atira', () => JSON.stringify({ aim: +RAID.P.aim.toFixed(2), down: M.down, r: GUN.rounds(S.eq.prim) }));
  await T('touchEnd', []); await pg.waitForTimeout(200);
  await tapSel('#tc [data-tb=pause]'); await pg.waitForTimeout(200); await tapSel('[data-act=aimmode]'); await pg.waitForTimeout(150); await tapSel('[data-act=resume]'); await pg.waitForTimeout(300);
  await log('volta auto', () => JSON.stringify({ aim: TC.aim, fire: !document.querySelector('#tc-fire').classList.contains('hidden') }));
  // sem arma de fogo: GOLPEAR
  await pg.evaluate(() => { S.eq.prim = null; RAID.ws = null; }); await pg.waitForTimeout(400);
  await log('sem arma', () => document.querySelector('#tc-fire').textContent);
  console.log('ERROS:', errs.length ? errs.slice(0, 6) : 'nenhum'); await b.close();
})();
