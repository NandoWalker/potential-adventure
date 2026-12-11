const { chromium } = require('playwright');
const { GAME_URL, OUT } = require('./_env');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1])); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto(GAME_URL);
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => localStorage.clear());
  await pg.evaluate(() => localStorage.clear()); await pg.click('[data-act=newgame]'); await pg.waitForTimeout(300); await pg.click('#m-btns button.pri'); await pg.waitForTimeout(300); await pg.click('#m-btns button'); await pg.waitForTimeout(400);
  await pg.evaluate(() => { S.eq.prim = mkItem('akm'); S.eq.prim.mag.rd = 'N'.repeat(30); UAZ.sel.when = 'day'; ACT.rgo(); });
  await pg.waitForTimeout(800);
  // direct hitscan test
  const r = await pg.evaluate(() => {
    const P = RAID.P; const out = [];
    RAID.foes.forEach(e => { e.x = -9999; });
    const e = RAID.foes[0]; e.x = P.x + 80; e.y = P.y; e.st = 'idle';
    for (let i = 0; i < 5; i++) {
      P.aim = Math.atan2(e.y - 9 - (P.y - 11), e.x - P.x); const hp0 = e.hp; P.bloom = 0;
      const [mx, my] = muzzlePos(P.x, P.y, P.aim, 'rifle', false);
      RAID.fire(S.eq.prim);
      out.push({ hp0, hp1: e.hp, mx: mx - P.x, my: my - P.y, aim: P.aim.toFixed(2) });
    }
    return out;
  });
  console.log(JSON.stringify(r));
  // through real input: point mouse at a gray
  const r2 = await pg.evaluate(() => { const P = RAID.P; const e = RAID.foes[1]; e.x = P.x + 120; e.y = P.y + 40; e.st = 'idle'; return { sx: (e.x - RAID.cam.x) * SC, sy: (e.y - 9 - RAID.cam.y) * SC, hp: e.hp, SC, DPR }; });
  console.log(JSON.stringify(r2));
  await pg.mouse.move(r2.sx, r2.sy); await pg.waitForTimeout(300);
  const r3 = await pg.evaluate(() => { const e = RAID.foes[1]; return { sx: (e.x - RAID.cam.x) * SC, sy: (e.y - 9 - RAID.cam.y) * SC, aim: RAID.P.aim, wx: M.wx - RAID.P.x, wy: M.wy - RAID.P.y }; });
  console.log(JSON.stringify(r3));
  await pg.mouse.move(r3.sx, r3.sy); await pg.waitForTimeout(200);
  await pg.mouse.down(); await pg.waitForTimeout(600); await pg.mouse.up(); await pg.waitForTimeout(200);
  console.log(JSON.stringify(await pg.evaluate(() => ({ kills: RAID.kills, hp1: RAID.foes[1] && RAID.foes[1].hp, ammo: GUN.rounds(S.eq.prim) }))));
  await pg.screenshot({ path: OUT + 'c1_fight.png' });
  console.log('ERROS:', errs.length ? errs.join('\n') : 'nenhum');
  await b.close();
})();
