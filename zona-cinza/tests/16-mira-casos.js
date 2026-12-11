const { GAME_URL, OUT } = require('./_env');
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7 landscape'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(GAME_URL); await pg.waitForTimeout(1200);
  await pg.evaluate(async () => { localStorage.clear(); startNewGame({ ...DIFF.stalker, preset: 'stalker' }); await new Promise(r => setTimeout(r, 300)); S.eq.prim = mkItem('ak74'); S.eq.prim.mag = mkItem('mag_ak545'); S.eq.prim.mag.rd = 'N'.repeat(30); S.hp = 100; S.clock = S.yr0 + 2 * 1440 + 11 * 60; RAID.start('lesnoye', false, { season: 'outono', wx: 'limpo', cond: null }); document.querySelectorAll('#modal:not(.hidden) #m-btns button').forEach(b => b.click()); });
  await pg.waitForTimeout(800); await pg.evaluate(() => { RAID.foes = []; RAID.fauna = []; TC.face = 0; });
  // animal manso à frente, sem ameaça
  await pg.evaluate(() => { const R = RAID, P = R.P; const c = ZN.mkAnimal('javali', P.x + 160, P.y, 0); R.fauna.push(c); window.__c = c; });
  await pg.waitForTimeout(250);
  console.log('manso sozinho', await pg.evaluate(() => JSON.stringify({ tgt: TC.tgt === __c, va: +__c.va.toFixed(2), st: __c.st })));
  // cinzento perseguindo pelas costas (fora do cone, longe do raio próximo)
  await pg.evaluate(() => { const R = RAID, P = R.P; R.fauna = []; R.foes = []; TC.face = 0; for (let k = 0; k < 8 && !R.foes.length; k++) R.spawnFoe('gray', 0); const e = R.foes[0]; e.x = P.x - 200; e.y = P.y; e.va = 0; e.st = 'chase'; e.seen = 0; e.cd = 99; e.hp = e.max = 9999; window.__e = e; });
  const tr = [];
  for (let i = 0; i < 6; i++) { await pg.waitForTimeout(120); tr.push(await pg.evaluate(() => [TC.tgt === __e, +RAID.P.aim.toFixed(2), +__e.va.toFixed(2), __e.st, Math.round(dist(__e.x, __e.y, RAID.P.x, RAID.P.y)), __e.losP, +(__e.seen||0).toFixed(2), RAID.Wd.los(__e.x, __e.y - 8, RAID.P.x, RAID.P.y - 8), GAME.paused, uiOpen()])); }
  console.log('pelas costas', JSON.stringify(tr));
  // sem arma nenhuma: Golpear
  await pg.evaluate(() => { RAID.foes = []; S.eq.prim = null; S.eq.sec = null; }); await pg.waitForTimeout(400);
  console.log('sem arma', await pg.evaluate(() => JSON.stringify({ txt: document.querySelector('#tc-fire').textContent, ws: RAID.ws, melee: S.eq.melee && S.eq.melee.k })));
  console.log('ERROS:', errs.length ? errs : 'nenhum'); await b.close();
})();
