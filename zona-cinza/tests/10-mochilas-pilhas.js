// Revisão Etapa 3: pilhas, mochilas, atalhos, bolsos seguros, troca do saco, conforto, Irina, migração v5
const { chromium } = require('playwright');
const { GAME_URL, OUT } = require('./_env');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
  const shot = async n => { await pg.waitForTimeout(250); await pg.screenshot({ path: OUT + 'rv_' + n + '.png' }); };
  const log = async (tag, fn) => console.log(tag, await pg.evaluate(fn));
  await pg.goto(GAME_URL);
  await pg.waitForTimeout(2000);
  await pg.evaluate(() => localStorage.clear()); await pg.click('[data-act=newgame]'); await pg.waitForTimeout(300); await pg.click('#m-btns button.pri'); await pg.waitForTimeout(600);
  await pg.click('#m-btns button'); await pg.waitForTimeout(1200);
  await log('inicio', () => JSON.stringify({ v: S.v, pack: S.eq.pack.k, sg: S.eq.pack.sg && [S.eq.pack.sg.w, S.eq.pack.sg.h], q: [0, 1, 2, 3, 4, 5].map(i => S.eq['q' + i] && S.eq['q' + i].k + 'x' + S.eq['q' + i].n), quickN: quickN(), cap: carryCap(), stats: [S.en, S.hy, S.fat] }));
  // pilhas
  await log('pilhas', () => { const g = newGrid(10, 10); addMany(g, 'bandage', 7); addMany(g, 'water', 4); addMany(g, 'nails', 23); addMany(g, 'akm', 2); return JSON.stringify(g.items.map(e => e.it.k + ':' + e.it.n)); });
  await log('juntar', () => { const g = S.stash, n0 = g.items.length; addMany(g, 'bandage', 1); g.items.push({ x: 0, y: 0, it: mkItem('bandage', 1) }); const ok = compactGrid(g); return JSON.stringify({ ok, n0, n1: g.items.length, band: g.items.filter(e => e.it.k === 'bandage').map(e => e.it.n) }); });
  // inventário no abrigo
  await pg.evaluate(() => { S.eq.q1 = mkItem('tushonka', 2); document.querySelectorAll('.toast').forEach(t => t.remove()); INV.show(); }); await pg.waitForTimeout(400); await shot('01_inv_base');
  await log('inv html', () => JSON.stringify({ quick: document.querySelectorAll('.slots.quick .slot').length, seguro: /Bolsos seguros/i.test(document.querySelector('#inv').innerText), juntar: !!document.querySelector('[data-act=compact]') }));
  await pg.evaluate(() => INV.hide ? INV.hide() : (INV.open = false, document.querySelector('#inv').classList.add('hidden'))); await pg.waitForTimeout(200);
  // comida fria no abrigo é recusada; quente dá o bônus
  await log('comida base', () => { const it = mkItem('tushonka', 1); gridAdd(S.stash, it); const n0 = gridCount(S.stash, 'tushonka'); useItem(it); const n1 = gridCount(S.stash, 'tushonka'); const h = mkItem('tush_c', 1); gridAdd(S.stash, h); useItem(h); return JSON.stringify({ fria: n0 === n1, meal: S.comfort && S.comfort.meal === S.clock, stats: [S.en, S.hy] }); });
  // descanso: beliche + bunker quente
  await log('descanso', () => { S.mods.beliche = 1; S.bs.bt = 18; S.bs.stove = 600; SV.sleep(8); return JSON.stringify({ rest: S.comfort.rest != null, clock: SV.stamp(), comfort: UAZ.comfort() }); });
  // troca do saco no Volkov
  await pg.evaluate(() => { const s = mkItem('saco'); addMany(s.g, 'bolts', 3); S.eq.pack = s; S.eq.q0 = mkItem('bandage', 2); S.eq.q1 = mkItem('tushonka', 1); });
  await log('saco', () => JSON.stringify({ quickN: quickN(), sg: !!safeGrid(), find: !!findSaco() }));
  await pg.evaluate(() => HO.openTrader('volkov')); await pg.waitForTimeout(400); await shot('02_volkov_saco');
  await log('volkov', () => { const t = document.querySelector('#panel').innerText; const i = t.indexOf('Troca'); return t.slice(i, i + 200); });
  await log('troca', () => { ACT.saco('patrulha'); return JSON.stringify({ pack: S.eq.pack.k, bolts: gridCount(S.eq.pack.g, 'bolts'), quickN: quickN(), sg: safeGrid() && safeGrid().w, saco: !!findSaco() }); });
  await pg.evaluate(() => closePanel());
  // muda para mochila menor em atalhos: excedente volta
  await log('fixQuick', () => { for (let i = 0; i < 4; i++) S.eq['q' + i] = mkItem('bandage', 1); S.eq.pack = mkItem('sacola'); fixQuick(); return JSON.stringify({ q: [0, 1, 2, 3].map(i => !!S.eq['q' + i]), bag: gridCount(S.eq.pack.g, 'bandage') }); });
  // incursão: atalhos, bolsos seguros, conforto
  await pg.evaluate(() => { S.eq.pack = mkItem('batedor'); S.eq.q0 = mkItem('bandage', 2); S.eq.q1 = mkItem('f1', 1); S.eq.q2 = mkItem('tushonka', 1); addMany(S.eq.pack.sg, 'watch', 1); addMany(S.eq.pack.sg, 'dogtag', 3); addMany(S.eq.pack.g, 'bolts', 2);
    (S.comfort = S.comfort || {}).meal = S.clock; S.comfort.rest = S.clock; S.en = 40; S.hy = 30; S.fat = 70; S.w.lb = 1;
    S.clock = Math.floor(S.clock / 1440) * 1440 + 9 * 60; UAZ.sel.when = 'now'; UAZ.sel.kit = -1; S.comfort.meal = S.clock; S.comfort.rest = S.clock; UAZ.open(); });
  await pg.waitForTimeout(300); await shot('03_uaz');
  await log('uaz', () => { const t = document.querySelector('#panel').innerText; return JSON.stringify({ comfort: (t.match(/refeição[^\n]*/i) || [''])[0], descanso: (t.match(/descansado[^\n]*/i) || [''])[0], diesel: /diesel/i.test(t), partir: /Partir/.test(t) }); });
  await pg.evaluate(() => ACT.rgo()); await pg.waitForTimeout(1500);
  await log('raid', () => JSON.stringify({ mode: GAME.mode, meal: RAID.meal, rested: RAID.rested, stats: [S.en, S.hy, S.fat], hud: document.querySelector('#h-quick').innerText.replace(/\n/g, ' '), stam: maxStam() }));
  await shot('04_raid_hud');
  // bônus de refeição: taxa de fome na primeira meia hora vs depois
  const rate = await pg.evaluate(async () => { const e0 = S.en; await new Promise(r => setTimeout(r, 3000)); const a = e0 - S.en; RAID.clock0 -= 40; const e1 = S.en; await new Promise(r => setTimeout(r, 3000)); return JSON.stringify({ com: a.toFixed(3), sem: (e1 - S.en).toFixed(3) }); });
  console.log('fome 3s', rate);
  // tecla 4: bandagem do atalho
  await pg.evaluate(() => { S.w.lb = 1; }); await pg.keyboard.press('Digit4'); await pg.waitForTimeout(200);
  await log('tecla4', () => JSON.stringify({ use: RAID.P.use && RAID.P.use.name, t: RAID.P.use && RAID.P.use.t.toFixed(2) }));
  await pg.waitForTimeout(4500);
  await log('apos4', () => JSON.stringify({ q0: S.eq.q0 && S.eq.q0.n, lb: S.w.lb }));
  await pg.keyboard.press('Digit5'); await pg.waitForTimeout(300);
  await log('tecla5 granada', () => JSON.stringify({ q1: !!S.eq.q1, proj: RAID.proj.filter(p => p.k === 'gren').length }));
  await pg.keyboard.press('Digit9'); await pg.waitForTimeout(200);
  await log('tecla9 vazia', () => (document.querySelector('#toast') || document.body).innerText.slice(0, 120).replace(/\n/g, ' '));
  // inventário na zona
  await pg.keyboard.press('Tab'); await pg.waitForTimeout(400); await shot('05_inv_raid');
  await log('mochila travada', () => JSON.stringify({ acc: INV.slotAccepts('pack', mkItem('sacola')) }));
  await pg.keyboard.press('Tab'); await pg.waitForTimeout(200);
  // morte sem seguro: bolsos seguros ficam, ferimentos tratados na volta
  await pg.evaluate(() => { S.w.hb = 1; S.w.fl = 1; RAID.P.hp = 0; S.hp = 0; RAID.finish('dead'); }); await pg.waitForTimeout(800);
  await shot('06_morte');
  await log('morte', () => JSON.stringify({ sum: document.querySelector('#summary').innerText.match(/bolsos seguros[^\n]*/i), w: S.w, hp: S.hp | 0 }));
  await pg.evaluate(() => ACT.sumclose()); await pg.waitForTimeout(1200);
  await log('volta', () => JSON.stringify({ mode: GAME.mode, watch: gridCount(S.stash, 'watch'), dogtag: gridCount(S.stash, 'dogtag'), bolts: gridCount(S.stash, 'bolts'), stats: [S.en, S.hy, S.fat], comfort: S.comfort, news: BASE.news.slice(0, 2) }));
  // extração com ferimento: Irina trata
  await pg.evaluate(() => { UAZ.sel.when = 'now'; UAZ.sel.kit = -1; S.eq.prim = mkItem('akm'); UAZ.open(); ACT.rgo(); }); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { S.w.hb = 1; S.w.fa = 1; S.w.inf = 1; S.en = 10; RAID.finish('extract'); }); await pg.waitForTimeout(800);
  await pg.evaluate(() => ACT.sumclose()); await pg.waitForTimeout(1200);
  await pg.waitForTimeout(2500);
  await log('irina', () => JSON.stringify({ w: Object.entries(S.w).filter(([k, v]) => v).length, en: S.en, toasts: [...document.querySelectorAll('.toast')].map(t => t.innerText).filter(t => /Irina/.test(t)) }));
  await shot('07_irina');
  // kit de saqueador: saco de lona
  await log('kits', () => JSON.stringify(KITS.map(k => k.n + ':' + (k.pack || []).join('x'))));
  // migração v4 -> v5
  await pg.evaluate(() => {
    const s = JSON.parse(JSON.stringify(S)); s.v = 4; const p = mkItem('pouch'); addMany(p.g, 'watch', 1); s.eq.pouch = p; for (let i = 0; i < 6; i++) delete s.eq['q' + i];
    const m = mkItem('maleta'); addMany(m.g, 'bolts', 2); s.stash.items = s.stash.items.filter(e => e.it.k !== 'bandage'); for (let i = 0; i < 4; i++) s.stash.items.push({ x: 0, y: 0, it: mkItem('bandage', 1) });
    s.eq.pack = mkItem('mochila'); s.eq.pack.g = { w: 5, h: 5, items: [] }; delete s.eq.pack.sg; s.stash.items.push({ x: 0, y: 0, it: m });
    delete s.comfort; localStorage.setItem(SAVE_KEY, JSON.stringify(s)); GAME.mode = 'menu'; S = null;
  });
  await pg.reload(); await pg.waitForTimeout(2000);
  await pg.click('[data-act=continue]'); await pg.waitForTimeout(900);
  await shot('08_migr_v5');
  await log('migração v5', () => JSON.stringify({ v: S.v, pouch: !!S.eq.pouch, q: [0, 1, 2, 3, 4, 5].map(i => 'q' + i in S.eq), pack: [S.eq.pack.k, S.eq.pack.g.w, S.eq.pack.g.h, S.eq.pack.sg && S.eq.pack.sg.w], maleta: gridCount(S.stash, 'maleta'), exped: gridCount(S.stash, 'expedicao'), watch: gridCount(S.stash, 'watch'), band: S.stash.items.filter(e => e.it.k === 'bandage').map(e => e.it.n), modal: document.querySelector('#modal') && document.querySelector('#modal').innerText.slice(0, 400) }));
  console.log(errs.slice(0, 20).join('\n') || 'ERROS: nenhum');
  await b.close();
})();
