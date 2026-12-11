// Etapa 4A: estações, tempo, condições no UAZ, tempestade, fauna e caça, bilhetes/esconderijos, chaves/portas, comboio, corpos, migração v6
const { chromium } = require('playwright');
const { GAME_URL, OUT } = require('./_env');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
  const shot = async n => { await pg.waitForTimeout(250); await pg.screenshot({ path: OUT + 'z_' + n + '.png' }); };
  const log = async (tag, fn, a) => console.log(tag, await pg.evaluate(fn, a));
  const clear = () => pg.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  await pg.goto(GAME_URL);
  await pg.waitForTimeout(2000);
  await pg.evaluate(() => localStorage.clear()); await pg.click('[data-act=newgame]'); await pg.waitForTimeout(300); await pg.click('#m-btns button.pri'); await pg.waitForTimeout(600);
  await pg.click('#m-btns button'); await pg.waitForTimeout(1200);
  await log('save', () => JSON.stringify({ v: S.v, yr0: S.yr0, wseed: S.wseed > 0, season: ZN.seasonLabel(), hud: document.querySelector('#bh-vit').innerText.slice(0, 80) }));
  // temperaturas médias por estação (14h e 3h)
  await log('ar', () => JSON.stringify(SEASONS.map((s, i) => { const d = S.yr0 + (i * 7 + 4) * 1440; return [s.k, Math.round(ZN.air(d + 14 * 60)), Math.round(ZN.air(d + 3 * 60))]; })));
  // distribuição de tempo e condições ao longo de um ano (6 janelas por dia)
  await log('distrib', () => { const R = {}; for (let w = 0; w < 28 * 6; w++) { const c = S.yr0 + w * 240 + 120, se = ZN.seasonAt(c).k; R[se] = R[se] || {}; const k = ZN.wxAt(c) + '/' + (ZN.condAt('lesnoye', c) || '-'); R[se][k] = (R[se][k] || 0) + 1; } return JSON.stringify(R); });
  // pátio no outono e no inverno
  await pg.evaluate(() => { HO.goLevel('sup', GSPAWN); }); await clear(); await shot('01_patio_outono');
  await pg.evaluate(() => { S.clock = S.yr0 + 8 * 1440 + 12 * 60; HO.hud(); }); await pg.waitForTimeout(300);
  await log('inverno base', () => JSON.stringify({ sK: HO.sK, ws: WSEASON, hud: document.querySelector('#bh-vit').innerText.slice(0, 60), toasts: [...document.querySelectorAll('.toast')].map(t => t.innerText) }));
  await clear(); await shot('02_patio_inverno');
  // UAZ: previsão e escolha de janela
  await pg.evaluate(() => { UAZ.sel.when = 'now'; UAZ.sel.kit = -1; UAZ.open(); }); await pg.waitForTimeout(300); await shot('03_uaz_previsao');
  await log('uaz', () => { const rows = [...document.querySelectorAll('table.fc tr')].slice(1).map(r => r.innerText.replace(/\s+/g, ' ')); return JSON.stringify({ rows, kitTxt: (document.querySelector('#panel').innerText.match(/kit[^\n]*/i) || [''])[0] }); });
  await pg.evaluate(() => { const bt = document.querySelectorAll('table.fc button')[2]; bt.click(); }); await pg.waitForTimeout(300);
  await log('janela', () => JSON.stringify({ when: UAZ.sel.when, on: (document.querySelector('table.fc tr.on') || {}).innerText }));
  // achar uma janela com condição e ver o kit bloqueado
  await log('cond kit', () => { const F = ZN.forecast('lesnoye', S.clock + 60, 60).find(f => f.cond && f.w > ZN.win(S.clock + 60)); if (!F) return 'sem condição em 60 janelas'; UAZ.sel.map = 'lesnoye'; UAZ.sel.when = 'w:' + F.w; UAZ.open(); const t = document.querySelector('#panel').innerText; return JSON.stringify({ cond: F.cond, kit: (t.match(/[^\n]*(bloquead|noite)[^\n]*/i) || [''])[0].slice(0, 140), disabled: [...document.querySelectorAll('#panel [data-act^=rkit]')].every(b => b.disabled || b.classList.contains('off')) }); });
  await pg.evaluate(() => closePanel());
  // incursão de inverno, comboio, neve, com faca, bilhete e chave do armazém
  await pg.evaluate(() => {
    S.eq.melee = mkItem('knife'); S.eq.coat = mkItem('tulup'); S.eq.hat = mkItem('ushanka_l'); S.eq.boots = mkItem('unty'); S.eq.gloves = mkItem('luvas_pele');
    const nt = mkItem('bilhete'); nt.nt = { m: 'lesnoye', s: 0 }; gridAdd(S.eq.pack.g, nt); gridAdd(S.eq.pack.g, mkItem('key_kolk')); S.hp = 100;
    S.clock = S.yr0 + 9 * 1440 + 11 * 60; RAID.start('lesnoye', false, { season: 'inverno', wx: 'neve', cond: 'comboio' });
  });
  await pg.waitForTimeout(1200);
  await log('raid inverno', () => { const R = RAID, W = R.Wd; let ice = 0, water = 0; for (const g of W.g) { if (g === G.ICE) ice++; if (g === G.WATER) water++; } const K = {}; for (const c of R.conts) K[c.kind] = (K[c.kind] || 0) + 1; return JSON.stringify({ season: W.season, wx: R.wxk, cond: R.cond, mul: R.condMul, ice, water, convoy: !!W.convoy, hot: W.hot.map(h => h.id || h.n || [Math.round(h.x / T), Math.round(h.y / T)]), fauna: R.fauna.map(a => a.kind), stash: Object.keys(R.stashes), locks: W.locks.map(l => l.lock + (l.open ? ':aberta' : '')), K, air: Math.round(ZN.airNow(false)), clock: document.querySelector('#h-clock').innerText }); });
  await clear(); await shot('04_neve_spawn');
  // corpos: equipamento
  await log('corpos', () => JSON.stringify(RAID.conts.filter(c => c.kind === 'soldado' || c.kind === 'stalker').slice(0, 5).map(c => c.kind + ': ' + c.grid.items.map(e => e.it.k).join(','))));
  // comboio
  await pg.evaluate(() => { const R = RAID, c = R.Wd.convoy; R.foes = []; R.P.x = c.x; R.P.y = c.y + 70; }); await pg.waitForTimeout(700);
  await pg.evaluate(() => { GAME.paused = true; }); await clear(); await shot('05_comboio'); await pg.evaluate(() => { GAME.paused = false; });
  // porta do armazém
  await log('porta', async () => { const R = RAID, L = R.Wd.locks.find(l => l.lock === 'kolk'); R.foes = []; R.P.x = L.tx * T + 16; R.P.y = L.ty * T + 44; await new Promise(r => setTimeout(r, 400)); const n = R.near; const h = document.querySelector('#prompt').innerText; const k0 = findCarry(it => it.k === 'key_kolk'); const ch0 = k0 && (k0.it.ch ?? 3); if (n && n.k === 'door') R.interact(n); const k1 = findCarry(it => it.k === 'key_kolk'); return JSON.stringify({ near: n && n.k, hint: h.slice(0, 90), open: L.open, wk: R.Wd.wk[R.Wd.idx(L.tx, L.ty)], ch: [ch0, k1 && k1.it.ch] }); });
  await pg.waitForTimeout(300); await pg.evaluate(() => { GAME.paused = true; }); await clear(); await shot('06_armazem_aberto'); await pg.evaluate(() => { GAME.paused = false; });
  // caça: abate e esfola
  await log('caça', async () => { const R = RAID; R.foes = []; let a = R.fauna.find(f => f.kind === 'cervo') || R.fauna[0]; if (!a) { ZN.spawnPack(R, 'cervo', 100); a = R.fauna[R.fauna.length - 1]; } const kind = a.kind; R.P.x = a.x + 30; R.P.y = a.y; ZN.hitAnimal(R, a, 999, 0); const c = R.conts[R.conts.length - 1]; await new Promise(r => setTimeout(r, 400)); const n = R.near; if (n && n.k === 'c' && n.c === c) R.interact(n); else ZN.skinStart(R, c); return JSON.stringify({ kind, carc: c.kind, use: R.P.use && R.P.use.name, hunted: R.hunted }); });
  await pg.waitForTimeout(400); await pg.evaluate(() => { GAME.paused = true; }); await clear(); await shot('07_esfolando'); await pg.evaluate(() => { GAME.paused = false; });
  await pg.waitForTimeout(5500);
  await log('pele', () => { const c = RAID.conts.find(c => c.carc); return JSON.stringify({ skinned: c.skinned, name: c.name, items: c.grid.items.map(e => e.it.k + 'x' + e.it.n), inv: INV.open }); });
  await shot('08_carcaca_inv'); await pg.evaluate(() => INV.hide());
  // lobo ataca
  await log('lobo', async () => { const R = RAID; R.foes = []; R.fauna = []; ZN.spawnPack(R, 'lobo', 140); const L = R.fauna.filter(a => a.kind === 'lobo'); for (const a of L) { a.x = R.P.x + 120 + Math.random() * 20; a.y = R.P.y + Math.random() * 20; } const hp0 = S.hp; await new Promise(r => setTimeout(r, 4000)); return JSON.stringify({ n: L.length, st: L.map(a => a.st), hp: [Math.round(hp0), Math.round(S.hp)] }); });
  await pg.evaluate(() => { GAME.paused = true; }); await clear(); await shot('09_lobos'); await pg.evaluate(() => { GAME.paused = false; RAID.fauna = []; S.hp = 100; S.w = newWounds(); });
  // esconderijo do bilhete
  await log('esconderijo', async () => { const R = RAID, c = R.stashes[0]; R.foes = []; R.P.x = c.x; R.P.y = c.y + 22; await new Promise(r => setTimeout(r, 400)); const n = R.near; const h = document.querySelector('#prompt').innerText; if (n && n.c === c) R.interact(n); return JSON.stringify({ near: n && n.k, same: n && n.c === c, hint: h.slice(0, 60), items: c.grid.items.map(e => e.it.k), bilhete: !!findCarry(it => it.k === 'bilhete') }); });
  await shot('10_esconderijo'); await pg.evaluate(() => INV.hide());
  // pegadas na neve
  await log('pegadas', () => JSON.stringify({ n: RAID.tracks.length, kinds: [...new Set(RAID.tracks.map(t => t.k))] }));
  // mapa com marcas
  await pg.evaluate(() => { const nt = mkItem('bilhete'); nt.nt = { m: 'lesnoye', s: 3 }; gridAdd(S.eq.pack.g, nt); gridAdd(S.eq.pack.g, mkItem('map_les')); });
  await pg.waitForTimeout(1300); await pg.keyboard.press('KeyM'); await pg.waitForTimeout(500); await shot('11_mapa'); await pg.keyboard.press('KeyM'); await pg.waitForTimeout(200);
  // tempestade psíquica
  await pg.evaluate(() => { RAID.done = true; GAME.mode = 'base'; S.hp = 100; S.clock += 600; RAID.start('vostok', false, { season: 'outono', wx: 'limpo', cond: 'tempestade' }); });
  await pg.waitForTimeout(1000);
  await log('vostok', () => JSON.stringify({ cond: RAID.cond, hot: RAID.Wd.hot.length, locks: RAID.Wd.locks.map(l => l.lock), storm: RAID.storm }));
  await pg.evaluate(() => { const R = RAID; R.foes = []; R.fauna = []; R.storm.next = 46; }); await pg.waitForTimeout(1600);
  await log('aviso', () => JSON.stringify({ st: RAID.storm.st, alert: document.querySelector('#h-alert').innerText, vis: !document.querySelector('#h-alert').classList.contains('hidden') }));
  await clear(); await shot('12_aviso');
  await log('onda fora', async () => { const R = RAID, W = R.Wd; let p = null; for (let i = 0; i < 4000 && !p; i++) { const tx = rint(3, W.W - 4), ty = rint(3, W.H - 4), k = W.idx(tx, ty); if (!W.solid[k] && W.bld[k] < 0 && !R.block[k]) p = [tx * T + 16, ty * T + 16]; } R.P.x = p[0]; R.P.y = p[1]; R.storm.next = .05; S.hp = 100; R.foes = []; await new Promise(r => setTimeout(r, 2500)); return JSON.stringify({ st: R.storm.st, inside: W.inside(R.P.x, R.P.y), hp: Math.round(S.hp), alert: document.querySelector('#h-alert').innerText, cls: document.querySelector('#h-alert').className }); });
  await clear(); await shot('13_onda_fora');
  await log('onda dentro', async () => { const R = RAID, W = R.Wd; let p = null; for (let i = 0; i < 6000 && !p; i++) { const tx = rint(3, W.W - 4), ty = rint(3, W.H - 4), k = W.idx(tx, ty); if (!W.solid[k] && W.bld[k] >= 0 && !R.block[k]) p = [tx * T + 16, ty * T + 16]; } R.P.x = p[0]; R.P.y = p[1]; S.hp = 100; R.foes = []; await new Promise(r => setTimeout(r, 2500)); return JSON.stringify({ st: R.storm.st, inside: W.inside(R.P.x, R.P.y), hp: Math.round(S.hp), alert: document.querySelector('#h-alert').innerText }); });
  await clear(); await shot('14_onda_dentro');
  await log('fim onda', async () => { const R = RAID; R.storm.t = .05; const g0 = R.ground.filter(g => g.it.k === 'psicrystal').length; await new Promise(r => setTimeout(r, 600)); return JSON.stringify({ st: R.storm.st, next: Math.round(R.storm.next), cristais: R.ground.filter(g => g.it.k === 'psicrystal').length - g0, alertHidden: document.querySelector('#h-alert').classList.contains('hidden') }); });
  // tempos diferentes: neblina, chuva, nevasca noturna, primavera
  for (const [map, night, season, wx, nm] of [['lesnoye', false, 'outono', 'neblina', '15_neblina'], ['lesnoye', false, 'outono', 'chuva', '16_chuva'], ['vostok', false, 'inverno', 'nevasca', '17_nevasca'], ['lesnoye', false, 'primavera', 'limpo', '18_primavera'], ['lesnoye', false, 'verao', 'vento', '19_verao']]) {
    await pg.evaluate(([map, night, season, wx]) => { RAID.done = true; GAME.mode = 'base'; S.hp = 100; RAID.start(map, night, { season, wx, cond: null }); RAID.foes = []; }, [map, night, season, wx]);
    await pg.waitForTimeout(1200); await pg.evaluate(() => { GAME.paused = true; }); await clear(); await shot(nm); await pg.evaluate(() => { GAME.paused = false; });
    await log(nm, () => JSON.stringify({ wx: RAID.wxk, air: Math.round(ZN.airNow(false)), cone: RAID.visCone().map(v => Math.round(v * 100) / 100), clock: document.querySelector('#h-clock').innerText }));
  }
  // frio: inverno sem roupa de pele vs com
  await log('frio', async () => { RAID.done = true; GAME.mode = 'base'; S.eq.coat = mkItem('telogreika'); S.eq.hat = mkItem('gorro'); S.eq.boots = mkItem('coturno'); S.eq.gloves = mkItem('luvas_la'); RAID.start('lesnoye', false, { season: 'inverno', wx: 'limpo', cond: null }); RAID.foes = []; RAID.fauna = []; const h0 = S.heat; await new Promise(r => setTimeout(r, 4000)); const a = h0 - S.heat; RAID.done = true; GAME.mode = 'base'; S.eq.coat = mkItem('tulup'); S.eq.hat = mkItem('ushanka_l'); S.eq.boots = mkItem('unty'); S.eq.gloves = mkItem('luvas_pele'); RAID.start('lesnoye', false, { season: 'inverno', wx: 'limpo', cond: null }); RAID.foes = []; RAID.fauna = []; const h1 = S.heat; await new Promise(r => setTimeout(r, 4000)); return JSON.stringify({ outono_roupa: (a / 4).toFixed(3) + '/s', pele: ((h1 - S.heat) / 4).toFixed(3) + '/s', air: Math.round(ZN.airNow(false)), ins: SV.insul ? SV.insul() : null }); });
  // inspeção de bilhete e chave
  await pg.evaluate(() => { RAID.done = true; GAME.mode = 'base'; HO.enter('menu'); }); await pg.waitForTimeout(800);
  await log('inspect', () => { const nt = mkItem('bilhete'); nt.nt = { m: 'vostok', s: 2 }; INV.inspect(nt); const t1 = document.querySelector('#modal').innerText; closeModal && closeModal(); const k = mkItem('key_fab'); k.ch = 1; INV.inspect(k); const t2 = document.querySelector('#modal').innerText; return JSON.stringify({ t1: t1.slice(0, 220), t2: (t2.match(/Usos[^\n]*/) || [''])[0] }); });
  await shot('20_bilhete');
  // migração v5 -> v6
  await pg.evaluate(() => { const s = JSON.parse(JSON.stringify(S)); s.v = 5; delete s.yr0; delete s.wseed; delete s.seasonK; s.clock = 5 * 1440 + 600; localStorage.setItem(SAVE_KEY, JSON.stringify(s)); GAME.mode = 'menu'; S = null; });
  await pg.reload(); await pg.waitForTimeout(2000);
  await pg.click('[data-act=continue]').catch(() => {}); await pg.waitForTimeout(1200);
  await log('migração v6', () => JSON.stringify({ v: S.v, yr0: S.yr0, wseed: S.wseed > 0, season: ZN.seasonLabel(), modal: document.querySelector('#modal') && document.querySelector('#modal').innerText.slice(0, 300) }));
  await shot('21_migr_v6');
  console.log(errs.slice(0, 20).join('\n') || 'ERROS: nenhum');
  await b.close();
})();
