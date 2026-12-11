const { chromium } = require('playwright');
const { GAME_URL, OUT } = require('./_env');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1])); pg.on('console', m => { if (m.type() === 'error') errs.push(m.type() + ' ' + m.text()); });
  await pg.goto(GAME_URL);
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => localStorage.clear());
  await pg.evaluate(() => localStorage.clear()); await pg.click('[data-act=newgame]'); await pg.waitForTimeout(300); await pg.click('#m-btns button.pri'); await pg.waitForTimeout(300); await pg.click('#m-btns button'); await pg.waitForTimeout(400);
  await pg.mouse.move(720, 600);
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: OUT + 'b1_base.png' });
  // dar materiais e construir tudo nível 1 + gerador
  await pg.evaluate(() => { for (const k of ['fuel','wires','bolts','firewood','nails','tape','cloth','bandage','matches','filter','tube','circuit','scrap','battery','gunparts']) addMany(S.stash, k, 6); earn(400000);
    for (const id of ['gerador','bancada','medico','cozinha','beliche','radio','ventilacao','agua','tiro']) ACT.build(id); ACT.build('gerador'); ACT.build('bancada'); ACT.build('beliche'); ACT.build('estoque'); closePanel(); });
  await pg.evaluate(() => { HO.P.x = 6 * T; HO.P.y = 17 * T; }); await pg.waitForTimeout(900);
  await pg.screenshot({ path: OUT + 'b2_work.png' });
  await pg.evaluate(() => { HO.P.x = 6 * T; HO.P.y = 5 * T; }); await pg.waitForTimeout(900);
  await pg.screenshot({ path: OUT + 'b3_dorm.png' });
  await pg.evaluate(() => { HO.P.x = 29 * T; HO.P.y = 8 * T; }); await pg.waitForTimeout(900);
  await pg.screenshot({ path: OUT + 'b4_traders.png' });
  await pg.evaluate(() => { HO.P.x = 29 * T; HO.P.y = 21 * T; }); await pg.waitForTimeout(900);
  await pg.screenshot({ path: OUT + 'b5_range.png' });
  await pg.evaluate(() => { HO.P.x = 18 * T; HO.P.y = 5 * T; }); await pg.waitForTimeout(900);
  await pg.screenshot({ path: OUT + 'b6_hall.png' });
  await pg.evaluate(() => { HO.openStation('bancada'); }); await pg.waitForTimeout(200);
  await pg.screenshot({ path: OUT + 'b7_bancada.png' });
  await pg.evaluate(() => { ACT.craft(0); }); await pg.waitForTimeout(200);
  await pg.screenshot({ path: OUT + 'b8_craft.png' });
  await pg.evaluate(() => closePanel());
  // incursão noturna com AKM e lanterna
  await pg.evaluate(() => { S.eq.prim = mkItem('akm'); S.eq.prim.mag.rd = 'N'.repeat(30); S.eq.rig = mkItem('rig'); addMany(S.eq.rig.g, 'a76239', 60); addMany(S.eq.rig.g, 'flashlight', 1); addMany(S.eq.rig.g, 'f1', 1); addMany(S.pockets, 'map_les', 1); UAZ.sel.night = true; ACT.rgo(); });
  await pg.waitForTimeout(500);
  await pg.keyboard.press('KeyL'); await pg.waitForTimeout(800);
  await pg.screenshot({ path: OUT + 'r1_night.png' });
  // aproximar cinzentos
  await pg.evaluate(() => { const P = RAID.P; RAID.foes.slice(0, 3).forEach((e, i) => { e.x = P.x + 90 + i * 25; e.y = P.y - 20 + i * 12; e.st = 'idle'; }); });
  await pg.mouse.move(900, 400); await pg.waitForTimeout(500);
  await pg.screenshot({ path: OUT + 'r2_grays.png' });
  await pg.mouse.down(); await pg.waitForTimeout(1200); await pg.mouse.up(); await pg.waitForTimeout(400);
  await pg.screenshot({ path: OUT + 'r3_fight.png' });
  console.log(await pg.evaluate(() => JSON.stringify({ kills: RAID.kills, foes: RAID.foes.length, hp: S.hp, ammo: GUN.rounds(S.eq.prim), xp: RAID.xp })));
  // abrir corpo/contêiner próximo
  await pg.evaluate(() => { const c = RAID.conts.find(c => c.corpse) || RAID.conts[0]; RAID.P.x = c.x; RAID.P.y = c.y + 14; });
  await pg.waitForTimeout(300); await pg.keyboard.press('KeyE'); await pg.waitForTimeout(2500);
  await pg.screenshot({ path: OUT + 'r4_loot.png' });
  await pg.keyboard.press('Escape');
  await pg.keyboard.press('KeyM'); await pg.waitForTimeout(300);
  await pg.screenshot({ path: OUT + 'r5_map.png' });
  await pg.keyboard.press('KeyM');
  // dia em Vostok
  await pg.evaluate(() => { RAID.finish('extract', 'teste'); }); await pg.waitForTimeout(300);
  await pg.screenshot({ path: OUT + 'r6_summary.png' });
  await pg.evaluate(() => { ACT.sumclose(); S.level = 6; Object.assign(UAZ.sel, { map: 'vostok', when: 'day', kit: -1 }); ACT.rgo(); });
  await pg.waitForTimeout(1200);
  await pg.screenshot({ path: OUT + 'r7_vostok.png' });
  await pg.evaluate(() => { const B = RAID.Wd.blds.find(b => b.kind === 'flat'); RAID.P.x = (B.x + 3) * T; RAID.P.y = (B.y + 3) * T; }); await pg.waitForTimeout(900);
  await pg.screenshot({ path: OUT + 'r8_inside.png' });
  await pg.evaluate(() => { S.hp = 5; RAID.hurtPlayer(50, 'melee', 'teste de morte'); }); await pg.waitForTimeout(2200);
  await pg.screenshot({ path: OUT + 'r9_dead.png' });
  console.log(await pg.evaluate(() => JSON.stringify({ mode: GAME.mode, eq: Object.keys(S.eq).filter(k => S.eq[k]), stats: S.stats })));
  console.log(errs.slice(0, 20).join('\n') || 'ERROS: nenhum');
  await b.close();
})();
