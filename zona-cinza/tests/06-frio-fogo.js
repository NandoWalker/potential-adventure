const { GAME_URL, OUT } = require('./_env');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack)); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
  await pg.goto(GAME_URL); await pg.waitForTimeout(2000);
  await pg.evaluate(() => localStorage.clear()); await pg.click('[data-act=newgame]'); await pg.waitForTimeout(300); await pg.click('#m-btns button.pri'); await pg.waitForTimeout(300); await pg.click('#m-btns button'); await pg.waitForTimeout(300);
  const toasts = () => pg.evaluate(() => [...document.querySelectorAll('#toasts .toast')].map(t => t.textContent).slice(-2).join(' / '));
  const r = await pg.evaluate(() => {
    const o = {};
    // abrigo: ração segura em 30, infecção cresce, fratura cura com posto médico
    S.en = 40; S.hy = 40; SV.advance(1440, { base: true }); o.racao = [Math.round(S.en), Math.round(S.hy)];
    S.w.inf = 5; SV.advance(600, { base: true }); o.inf = Math.round(S.w.inf);
    S.w.fl = 1; S.mods.medico = 2; SV.advance(400, { base: true }); o.fratura = S.w.fl;
    // costura no abrigo
    S.eq.coat.dur = 20; addMany(S.stash, 'sewkit', 1); const sk = { it: S.stash.items.find(e => e.it.k === 'sewkit').it }; useItem(sk.it); o.costura = [Math.round(S.eq.coat.dur), sk.it.ch];
    // remédio sem necessidade
    S.w = newWounds(); S.hp = maxHp(); const ab = mkItem('antib'); gridAdd(S.pockets, ab); useItem(ab); o.antibInutil = !!locateItem(ab);
    return o;
  });
  console.log('abrigo', JSON.stringify(r), '|', await toasts());
  await pg.evaluate(() => { closePanel(); UAZ.sel.map = 'lesnoye'; ACT.rgo(); }); await pg.waitForTimeout(1200);
  // fogueira dentro de casa e sem fósforos
  const f = await pg.evaluate(() => {
    const Wd = RAID.Wd; let pos = null; for (let k = 0; k < Wd.W * Wd.H && !pos; k++) if (Wd.bld[k] >= 0 && !Wd.wall[k]) pos = [(k % Wd.W) * T + 16, ((k / Wd.W) | 0) * T + 16];
    RAID.P.x = pos[0]; RAID.P.y = pos[1]; const w = mkItem('firewood'); carryAdd(w); const fw = findCarry(x => x.k === 'firewood'); useItem(fw.it, fw);
    return { inside: Wd.inside(RAID.P.x, RAID.P.y) };
  });
  console.log('dentro', JSON.stringify(f), '|', await toasts());
  await pg.evaluate(() => { const sp = RAID.Wd.spawns[0]; RAID.P.x = sp.x; RAID.P.y = sp.y; const fw = findCarry(x => x.k === 'firewood'); useItem(fw.it, fw); });
  console.log('sem fósforos |', await toasts());
  await pg.evaluate(() => { carryAdd(mkItem('matches')); const fw = findCarry(x => x.k === 'firewood'); useItem(fw.it, fw); }); await pg.waitForTimeout(3000);
  console.log('fogueira', await pg.evaluate(() => JSON.stringify({ fires: RAID.fires.map(f => f.kind), lenha: carryCount('firewood') })));
  // H sem nada
  await pg.evaluate(() => { S.w = newWounds(); S.hp = maxHp(); }); await pg.keyboard.press('KeyH'); await pg.waitForTimeout(200);
  console.log('H sem ferimento |', await toasts());
  // ferimento por golpe repetido (veterano não; padrão)
  const inj = await pg.evaluate(() => { let n = { lb: 0, hb: 0, fa: 0, fl: 0 }; for (let i = 0; i < 400; i++) { S.w = newWounds(); SV.injure('melee', 12, false); for (const k in n) if (S.w[k]) n[k]++; } S.w = newWounds(); return n; });
  console.log('400 golpes sem proteção', JSON.stringify(inj));
  await pg.waitForTimeout(500);
  console.log(errs.slice(0, 10).join('\n') || 'ERROS: nenhum');
  await b.close();
})();
