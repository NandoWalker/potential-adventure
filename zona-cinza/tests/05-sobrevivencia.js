const { GAME_URL, OUT: OUT0 } = require('./_env');
const { chromium } = require('playwright');
const OUT = OUT0 + 's_';
const log = (...a) => console.log(...a);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack)); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
  await pg.goto(GAME_URL);
  await pg.waitForTimeout(2200);
  await pg.evaluate(() => localStorage.clear());
  // ---- novo jogo com dificuldade ----
  await pg.click('[data-act=newgame]'); await pg.waitForTimeout(400);
  await pg.click('[data-act="dpreset:veterano"]'); await pg.waitForTimeout(200);
  await pg.$eval('[data-dk=cold]', e => { e.value = 1.8; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await pg.selectOption('#d-death', 'clothes');
  await pg.screenshot({ path: OUT + '01_diff.png' });
  await pg.click('#m-btns button.pri'); await pg.waitForTimeout(500);
  await pg.click('#m-btns button'); await pg.waitForTimeout(500);
  log('diff', await pg.evaluate(() => JSON.stringify(S.diff)));
  log('eq roupas', await pg.evaluate(() => CLOTH_SLOTS.map(k => S.eq[k] && S.eq[k].k).join(',')));
  const c0 = await pg.evaluate(() => S.clock); await pg.waitForTimeout(3000); const c1 = await pg.evaluate(() => S.clock);
  log('relógio base +', (c1 - c0).toFixed(2), 'min em 3 s; fat', await pg.evaluate(() => S.fat.toFixed(2)));
  await pg.mouse.move(900, 600);
  await pg.screenshot({ path: OUT + '02_base.png' });
  await pg.keyboard.press('Tab'); await pg.waitForTimeout(400);
  await pg.screenshot({ path: OUT + '03_inv.png' });
  await pg.keyboard.press('Escape');
  // ---- dormir ----
  await pg.evaluate(() => { S.fat = 70; S.mods.beliche = 1; HO.openStation('beliche'); }); await pg.waitForTimeout(200);
  await pg.screenshot({ path: OUT + '04_beliche.png' });
  const before = await pg.evaluate(() => ({ c: S.clock, f: S.fat, en: S.en, hy: S.hy }));
  await pg.click('[data-act="sleep:8"]'); await pg.waitForTimeout(300);
  const after = await pg.evaluate(() => ({ c: S.clock, f: S.fat, en: S.en, hy: S.hy, st: SV.stamp() }));
  log('sono', JSON.stringify(before), '→', JSON.stringify(after));
  // ---- produção no relógio do jogo ----
  const cr = await pg.evaluate(() => {
    S.mods.medico = 1; addMany(S.stash, 'cloth', 2); const i = RECIPES.findIndex(r => r.out[0] === 'impband'); ACT.craft(i);
    const c = S.crafts.medico; const left = c.end - S.clock; SV.advance(left + 1, { base: true }); ACT.collect('medico'); return { left: Math.round(left), got: gridCount(S.stash, 'impband') };
  });
  log('produção', JSON.stringify(cr));
  // ---- saída: chegar à noite ----
  await pg.evaluate(() => { closePanel(); UAZ.open(); }); await pg.click('[data-act="rwhen:night"]'); await pg.waitForTimeout(200);
  await pg.screenshot({ path: OUT + '05_rsel.png' });
  await pg.evaluate(() => { for (const k of ['tourniquet', 'splint', 'bandage', 'primus', 'matches', 'kasha', 'water', 'water', 'potato']) carryAdd(mkItem(k)); });
  await pg.evaluate(() => ACT.rgo()); await pg.waitForTimeout(1500);
  log('raid', await pg.evaluate(() => JSON.stringify({ night: RAID.night, at: SV.stamp(), foes: RAID.foes.length, ar: SV.air().toFixed(1) })));
  // ---- ferimentos e HUD ----
  await pg.evaluate(() => { S.w.hb = 1; S.w.fl = 1; S.w.inf = 40; S.heat = 30; S.wet = 80; S.fat = 90; S.en = 20; });
  await pg.waitForTimeout(600); await pg.mouse.move(1000, 300);
  await pg.screenshot({ path: OUT + '06_wounds.png' });
  log('chips', await pg.evaluate(() => SV.states(true).map(s => s[1]).join(' | ')));
  const hp0 = await pg.evaluate(() => S.hp);
  await pg.keyboard.press('KeyH'); await pg.waitForTimeout(3600);
  log('H1 (torniquete): hb', await pg.evaluate(() => S.w.hb), 'hp', hp0.toFixed(1), '→', await pg.evaluate(() => S.hp.toFixed(1)));
  await pg.keyboard.press('KeyH'); await pg.waitForTimeout(5200);
  log('H2 (tala): fl', await pg.evaluate(() => S.w.fl));
  await pg.evaluate(() => { S.hp = 100; S.heat = 100; S.wet = 0; S.fat = 20; S.en = 80; S.w.inf = 0; S.w.pain = 0; });
  // ---- fogo e cozinha ----
  await pg.evaluate(() => { const f = findCarry(x => x.k === 'primus'); useItem(f.it, f); }); await pg.waitForTimeout(3200);
  log('fogo', await pg.evaluate(() => JSON.stringify({ n: RAID.fires.length, heat: RAID.fireHeat.toFixed(1), primusCh: findCarry(x => x.k === 'primus').it.ch, fosf: findCarry(x => x.k === 'matches').it.ch })));
  await pg.screenshot({ path: OUT + '07_fire.png' });
  await pg.evaluate(() => SV.firePanel(RAID.fires[0])); await pg.waitForTimeout(200);
  await pg.screenshot({ path: OUT + '08_firepanel.png' });
  await pg.click('[data-act="cook:kasha"]'); await pg.waitForTimeout(10500);
  log('cozinha', await pg.evaluate(() => JSON.stringify({ kasha_c: carryCount('kasha_c'), kasha: carryCount('kasha'), water: carryCount('water') })));
  const en0 = await pg.evaluate(() => S.en);
  await pg.evaluate(() => { const f = findCarry(x => x.k === 'kasha_c'); useItem(f.it, f); }); await pg.waitForTimeout(3000);
  log('comeu kasha: en', en0.toFixed(1), '→', await pg.evaluate(() => S.en.toFixed(1)), 'warm', await pg.evaluate(() => Math.round(S.warm)));
  // ---- frio sem roupa à noite ----
  const cold = await pg.evaluate(() => { const keep = CLOTH_SLOTS.map(k => S.eq[k]); CLOTH_SLOTS.forEach(k => S.eq[k] = null); RAID.fires = []; S.warm = 0; S.heat = 100; const h = []; for (let i = 0; i < 60; i++) { SV.raidTick(1, RAID.P, { inside: false, gt: G.GRASS, band: 0, fireHeat: 0 }); } const r = { heat60s: S.heat.toFixed(1), feel: SV.lastFeel.toFixed(1) }; CLOTH_SLOTS.forEach((k, i) => S.eq[k] = keep[i]); S.heat = 100; for (let i = 0; i < 60; i++) SV.raidTick(1, RAID.P, { inside: false, gt: G.GRASS, band: 0, fireHeat: 0 }); r.vestido = S.heat.toFixed(1); r.feelVestido = SV.lastFeel.toFixed(1); return r; });
  log('frio (60 s parado, noite)', JSON.stringify(cold));
  // ---- água rasa ----
  const water = await pg.evaluate(() => { const Wd = RAID.Wd; for (let k = 0; k < Wd.W * Wd.H; k++) if (Wd.g[k] === G.WATER) { const x = k % Wd.W, y = (k / Wd.W) | 0; if (Wd.g[k + 1] === G.WATER && Wd.g[k - 1] === G.WATER) return [x * T + 16, y * T + 16]; } return null; });
  log('água em', JSON.stringify(water));
  if (water) {
    await pg.evaluate(([x, y]) => { RAID.P.x = x; RAID.P.y = y; S.wet = 0; RAID.cam.x = x - VW / 2; RAID.cam.y = y - VH / 2; }, water);
    await pg.keyboard.down('KeyD'); await pg.waitForTimeout(700); await pg.keyboard.up('KeyD');
    await pg.screenshot({ path: OUT + '09_water.png' });
    log('molhado após 0,7 s na água', await pg.evaluate(() => S.wet.toFixed(1)), 'P', await pg.evaluate(() => [RAID.P.x | 0, RAID.P.y | 0].join(',')));
  }
  // ---- faixas de peso ----
  const bands = await pg.evaluate(() => { const cap = carryCap(); const res = []; for (const r of [.5, .9, 1.2, 1.5]) res.push(SV.BAND[SV.band(r)][0]); return { cap, res }; });
  log('peso', JSON.stringify(bands));
  // ---- inventário na zona ----
  await pg.keyboard.press('Tab'); await pg.waitForTimeout(400);
  await pg.screenshot({ path: OUT + '10_inv_raid.png' });
  await pg.keyboard.press('Escape');
  // ---- morte com a regra "roupas" ----
  await pg.evaluate(() => { S.hp = -1; }); await pg.waitForTimeout(2500);
  log('morte', await pg.evaluate(() => JSON.stringify({ mode: GAME.mode, eq: Object.keys(S.eq).filter(k => S.eq[k]), w: S.w.hb + S.w.fl, at: SV.stamp() })));
  await pg.screenshot({ path: OUT + '11_summary.png' });
  // ---- salvamento antigo (v1) ----
  await pg.evaluate(() => {
    const s = JSON.parse(JSON.stringify(S)); for (const k of ['clock', 'fat', 'heat', 'wet', 'warm', 'w', 'diff']) delete s[k]; for (const k of CLOTH_SLOTS) delete s.eq[k];
    s.v = 1; s.crafts = { medico: { r: 0, end: Date.now() + 90000 } }; s.water = { t: Date.now() - 1000, n: 1 }; localStorage.setItem(SAVE_KEY, JSON.stringify(s)); GAME.mode = 'menu'; S = null;
  });
  await pg.reload(); await pg.waitForTimeout(2200);
  await pg.click('[data-act=continue]'); await pg.waitForTimeout(600);
  await pg.screenshot({ path: OUT + '12_migr.png' });
  log('migração', await pg.evaluate(() => JSON.stringify({ v: S.v, clock: S.clock, craftLeft: Math.round(S.crafts.medico.end - S.clock), water: S.water, roupasNoDeposito: ['gorro', 'telogreika', 'luvas_la', 'coturno'].map(k => gridCount(S.stash, k)).join(','), diff: S.diff.preset })));
  console.log(errs.slice(0, 20).join('\n') || 'ERROS: nenhum');
  await b.close();
})();
