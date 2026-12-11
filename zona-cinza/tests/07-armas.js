const { GAME_URL, OUT: OUT0 } = require('./_env');
const { chromium } = require('playwright');
const OUT = OUT0 + 'w_';
const log = (...a) => console.log(...a);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack)); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
  await pg.goto(GAME_URL);
  await pg.waitForTimeout(2200);
  await pg.evaluate(() => localStorage.clear());
  await pg.click('[data-act=newgame]'); await pg.waitForTimeout(400);
  await pg.click('#m-btns button.pri'); await pg.waitForTimeout(500);
  await pg.click('#m-btns button'); await pg.waitForTimeout(400);
  // ---- kit inicial ----
  log('inicial', await pg.evaluate(() => JSON.stringify({ sec: S.eq.sec.k, rd: S.eq.sec.mag.rd, bolso: S.pockets.items.map(e => e.it.k + (e.it.rd != null ? ':' + e.it.rd.length : '')), dur: S.eq.sec.dur })));
  // ---- armeiro no abrigo ----
  const gs = await pg.evaluate(() => {
    S.mods.bancada = 1;
    for (const k of ['akm', 'kobra', 'pbs1', 'tlight', 'laser', 'grip', 'mag_ak30', 'mag_rpk75', 'gunkit', 'pso1']) gridAdd(S.stash, mkItem(k));
    addMany(S.stash, 'a76239', 120); addMany(S.stash, 'gunparts', 2); addMany(S.stash, 'tape', 2);
    const akm = S.stash.items.find(e => e.it.k === 'akm').it; const s0 = GUN.stats(akm);
    GUN.smith(akm); const P = k => S.stash.items.find(e => e.it.k === k).it.u;
    ACT.gson(P('kobra')); ACT.gson(P('pbs1')); ACT.gson(P('laser'));
    const s1 = GUN.stats(akm);
    ACT.gson(P('tlight')); // troca o laser pela lanterna (o laser volta ao depósito)
    const back = !!S.stash.items.find(e => e.it.k === 'laser');
    ACT.gson(P('pso1')); // troca a mira (kobra volta)
    const s2 = GUN.stats(akm);
    ACT.gsoff('stock'); const s3 = GUN.stats(akm);
    ACT.gson(P('stock_wood'));
    return { s0: [s0.noise, s0.ads, s0.recoil.toFixed(2)], s1: [Math.round(s1.noise), s1.ads.toFixed(2), s1.laser, s1.flash.toFixed(2)], s2: [s2.look, s2.cone, s2.light], semCoronha: s3.recoil.toFixed(2), laserVoltou: back, att: Object.entries(akm.att).map(([a, b]) => a + ':' + (b && b.k)).join(','), stash: ['kobra', 'laser', 'stock_wood'].map(k => !!S.stash.items.find(e => e.it.k === k)) };
  });
  log('armeiro', JSON.stringify(gs));
  await pg.waitForTimeout(200); await pg.screenshot({ path: OUT + '01_armeiro.png' });
  // ---- encher pente no abrigo e esvaziar ----
  const fill = await pg.evaluate(() => {
    const mag = S.stash.items.find(e => e.it.k === 'mag_ak30').it, am = S.stash.items.find(e => e.it.k === 'a76239');
    const r1 = GUN.combine({ it: am.it, g: S.stash }, mag); const n1 = mag.rd.length;
    const drum = S.stash.items.find(e => e.it.k === 'mag_rpk75').it; ACT.gs(S.stash.items.find(e => e.it.k === 'akm').it.u);
    const old = S.stash.items.find(e => e.it.k === 'akm').it.mag; ACT.gson(drum.u);
    const akm = S.stash.items.find(e => e.it.k === 'akm').it;
    GUN.fill(akm); const n2 = GUN.rounds(akm);
    const left = gridCount(S.stash, 'a76239');
    const e = GUN.empty(akm); const back = gridCount(S.stash, 'a76239');
    return { r1, n1, tambor: akm.mag.k, n2, sobra: left, esvaziou: e, voltou: back, pentePadraoNoDeposito: !!S.stash.items.find(x => x.it === old) };
  });
  log('pentes', JSON.stringify(fill));
  // ---- munição de qualidade incerta ----
  const q = await pg.evaluate(() => {
    const g = newGrid(6, 4); gridAdd(g, mkItem('a918', 30)); const u = mkItem('a918', 20); u.q = 'u'; u.qk = false; gridAdd(g, u); const v = mkItem('a918', 20); v.q = 'v'; v.qk = true; gridAdd(g, v);
    const stacks = g.items.length; const s = GUN.take([g], '9x18', 45); // preferência: nova conhecida, depois desconhecida
    return { stacks, ordem: s.slice(0, 2) + '…' + s.slice(-2), tam: s.length, valor: [itemValue(mkItem('a918', 10)), itemValue(Object.assign(mkItem('a918', 10), { q: 'u', qk: true }))] };
  });
  log('qualidade', JSON.stringify(q));
  // ---- conserto ----
  const fix = await pg.evaluate(() => {
    const akm = S.stash.items.find(e => e.it.k === 'akm').it; akm.dur = 40; akm.dmax = 90;
    const j1 = GUN.jam100(akm).toFixed(3), v1 = Math.round(itemValue(akm));
    GUN.smith(akm); ACT.gsbench(); const a = [akm.dur, akm.dmax, gridCount(S.stash, 'gunparts'), gridCount(S.stash, 'tape')];
    akm.dur = 60; const kitB = S.stash.items.find(e => e.it.k === 'gunkit').it.ch ?? 60; ACT.gskit(); const b = [Math.round(akm.dur), akm.dmax.toFixed(1), S.stash.items.find(e => e.it.k === 'gunkit').it.ch, kitB];
    akm.dur = 50; const rub0 = money(), c = GUN.volkovCost(akm); ACT.gsvolkov(); const cc = [Math.round(akm.dur), rub0 - money(), c];
    return { jam100_gasta: j1, jam100_nova: GUN.jam100(akm).toFixed(3), valorGasta: v1, valorNova: Math.round(itemValue(akm)), bancada: a, kit: b, volkov: cc };
  });
  log('conserto', JSON.stringify(fix));
  await pg.screenshot({ path: OUT + '02_conserto.png' });
  await pg.evaluate(() => closePanel());
  // ---- inventário (abrigo) ----
  await pg.evaluate(() => { const u = mkItem('a918', 20); u.q = 'u'; u.qk = false; gridAdd(S.stash, u); const v = mkItem('a545', 30); v.q = 'v'; v.qk = true; gridAdd(S.stash, v); });
  await pg.keyboard.press('Tab'); await pg.waitForTimeout(400); await pg.screenshot({ path: OUT + '03_inv.png' }); await pg.keyboard.press('Escape');
  // ---- migração de save v2 ----
  const mig = await pg.evaluate(() => {
    const old = JSON.parse(JSON.stringify(S)); old.v = 2; delete old.migrated;
    const mk = old.eq.sec; delete mk.mag; delete mk.dur; delete mk.dmax; delete mk.att; mk.ammo = 5;
    const mo = mkItem('mosin'); delete mo.rd; delete mo.dur; delete mo.att; mo.ammo = 3; old.stash.items.push({ it: mo, x: 0, y: 25 });
    const s = fixSave(old); const m2 = s.stash.items.find(e => e.it.k === 'mosin').it;
    return { v: s.v, migr: s.migrated, pm: [s.eq.sec.mag && s.eq.sec.mag.k, s.eq.sec.mag && s.eq.sec.mag.rd, s.eq.sec.dur, 'ammo' in s.eq.sec], mosin: [m2.rd, m2.dur], pentesPM: gridCount(s.stash, 'mag_pm') };
  });
  log('migração', JSON.stringify(mig));
  // ---- incursão ----
  await pg.evaluate(() => {
    const akm = S.stash.items.find(e => e.it.k === 'akm').it; gridRemove(S.stash, akm); S.eq.prim = akm;
    GUN.setPart(akm, 'mag', mkItem('mag_ak30')); akm.mag.rd = 'N'.repeat(30);
    S.eq.rig = mkItem('rig'); const m1 = mkItem('mag_ak30'); m1.rd = 'N'.repeat(30); const m2 = mkItem('mag_ak30'); m2.rd = 'N'.repeat(12); gridAdd(S.eq.rig.g, m1); gridAdd(S.eq.rig.g, m2);
    const m3 = mkItem('mag_ak30'); gridAdd(S.eq.rig.g, m3); addMany(S.eq.rig.g, 'a76239', 40);
    S.eq.pack = mkItem('mochila'); const mo = mkItem('mosin'); gridAdd(S.eq.pack.g, mo); addMany(S.eq.pack.g, 'a76254', 20);
    UAZ.sel.when = 'now'; ACT.rgo();
  });
  await pg.waitForTimeout(1200);
  log('modo', await pg.evaluate(() => GAME.mode + ' ui=' + uiOpen() + ' inv=' + INV.open + ' panel=' + isOpen('#panel') + ' modal=' + isOpen('#modal') + ' pause=' + isOpen('#pause')), errs.join('\n'));
  await pg.mouse.move(1000, 380); await pg.keyboard.press('Digit1'); await pg.waitForTimeout(400);
  const r0 = await pg.evaluate(() => ({ rd: GUN.rounds(S.eq.prim), dur: S.eq.prim.dur, hud: $('#h-ammo').textContent }));
  await pg.mouse.down(); await pg.waitForTimeout(900); await pg.mouse.up(); await pg.waitForTimeout(200);
  const r1 = await pg.evaluate(() => ({ rd: GUN.rounds(S.eq.prim), dur: S.eq.prim.dur.toFixed(2), hud: $('#h-ammo').textContent, jam: S.eq.prim.jam || '' }));
  log('tiro', JSON.stringify(r0), '→', JSON.stringify(r1));
  await pg.screenshot({ path: OUT + '04_hud.png' });
  await pg.evaluate(() => { delete S.eq.prim.jam; });
  await pg.keyboard.press('KeyT'); await pg.waitForTimeout(1300);
  log('T confere:', await pg.evaluate(() => $('#h-ammo').textContent));
  await pg.keyboard.press('KeyR'); await pg.waitForTimeout(150);
  log('recarga: em andamento', await pg.evaluate(() => JSON.stringify({ rl: RAID.P.rl && RAID.P.rl.kind, prog: $('#h-prog span').textContent })));
  await pg.waitForTimeout(3200);
  const rr = await pg.evaluate(() => ({ rd: GUN.rounds(S.eq.prim), velhoNaMochila: S.eq.pack.g.items.filter(e => e.it.k === 'mag_ak30').map(e => e.it.rd.length), rig: S.eq.rig.g.items.filter(e => e.it.k === 'mag_ak30').map(e => e.it.rd.length) }));
  log('recarga normal', JSON.stringify(rr));
  // recarga rápida: R duas vezes → o pente velho vai ao chão
  await pg.evaluate(() => { S.eq.prim.mag.rd = 'N'.repeat(2); }); const g0 = await pg.evaluate(() => RAID.ground.length);
  await pg.keyboard.press('KeyR'); await pg.waitForTimeout(100); await pg.keyboard.press('KeyR'); await pg.waitForTimeout(2600);
  log("recarga rápida", await pg.evaluate(g0 => JSON.stringify({ rd: GUN.rounds(S.eq.prim), chao: RAID.ground.length - g0, chaoPente: RAID.ground.slice(-1)[0].it.k }), g0));
  // travamento forçado
  await pg.evaluate(() => { S.eq.prim.jam = 'trava'; }); const jr = await pg.evaluate(() => GUN.rounds(S.eq.prim));
  await pg.mouse.down(); await pg.waitForTimeout(300); await pg.mouse.up();
  log('travada atira?', await pg.evaluate(() => GUN.rounds(S.eq.prim)), 'antes', jr, 'hud', await pg.evaluate(() => $('#h-ammo').textContent));
  await pg.screenshot({ path: OUT + '05_jam.png' });
  await pg.keyboard.press('KeyB'); await pg.waitForTimeout(200); log('B prog', await pg.evaluate(() => $('#h-prog span').textContent)); await pg.waitForTimeout(1800);
  log('desengasgo', await pg.evaluate(() => JSON.stringify({ jam: S.eq.prim.jam || null, rd: GUN.rounds(S.eq.prim) })));
  // probabilidades
  log('jamP', await pg.evaluate(() => { const w = S.eq.prim, d0 = w.dur; const r = {}; for (const d of [100, 70, 50, 25]) { w.dur = d; r[d] = ['N', 'V', 'U'].map(c => (GUN.jam100(w, c) * 100).toFixed(1) + '%').join('/'); } w.dur = d0; return JSON.stringify(r); }));
  // falha por munição úmida (estatística)
  const mis = await pg.evaluate(() => { const w = S.eq.prim; let f = 0, t = 0; for (let i = 0; i < 400; i++) { w.mag.rd = 'u'; delete w.jam; RAID.P.cd = 0; RAID.fire(w); if (w.jam === 'falha') f++; if (w.jam === 'trava') t++; } delete w.jam; w.mag.rd = 'N'.repeat(30); return { falhas: f, travas: t, dur: w.dur.toFixed(1) }; });
  log('400 tiros úmidos', JSON.stringify(mis));
  // encher pente em segundo plano
  await pg.evaluate(() => { const m = S.eq.rig.g.items.find(e => e.it.k === 'mag_ak30' && !e.it.rd).it; RAID.T7 = m; RAID.fillStart(m, null, null); });
  await pg.waitForTimeout(2000);
  log('enchendo', await pg.evaluate(() => JSON.stringify({ n: RAID.T7.rd.length, prog: $('#h-prog span').textContent })));
  await pg.mouse.down(); await pg.waitForTimeout(150); await pg.mouse.up(); await pg.waitForTimeout(200);
  log('atirar interrompe', await pg.evaluate(() => !RAID.P.fill));
  // arma de carga interna: Mosin bala a bala
  await pg.evaluate(() => { const mo = S.eq.pack.g.items.find(e => e.it.k === 'mosin'); gridRemove(S.eq.pack.g, mo.it); S.eq.prim = mo.it; });
  await pg.waitForTimeout(200); await pg.keyboard.press('KeyR'); await pg.waitForTimeout(1500);
  log('mosin após 1.5 s', await pg.evaluate(() => JSON.stringify({ rd: S.eq.prim.rd, prog: $('#h-prog span').textContent })));
  await pg.waitForTimeout(3500); log('mosin cheia', await pg.evaluate(() => S.eq.prim.rd));
  // armeiro na zona: 3 s parado
  await pg.evaluate(() => { S.eq.prim = S.eq.pack.g.items.find(e => e.it.k === 'akm') ? S.eq.prim : S.eq.prim; });
  const gz = await pg.evaluate(() => { const k = mkItem('kobra'); gridAdd(S.pockets, k) || 0; const w = S.eq.prim; GUN.smith(w); ACT.gson(k.u); return { use: RAID.P.use && RAID.P.use.name, still: RAID.P.use && RAID.P.use.still }; });
  log('armeiro na zona', JSON.stringify(gz)); await pg.waitForTimeout(400); await pg.screenshot({ path: OUT + '06_armeiro_zona.png' });
  await pg.waitForTimeout(3000); log('mira montada (mosin não aceita kobra, esperado null):', await pg.evaluate(() => S.eq.prim.att.sight && S.eq.prim.att.sight.k));
  await pg.evaluate(() => closePanel());
  // noite com lanterna e laser na arma
  await pg.evaluate(() => { RAID.finish('extract', 'teste'); }); await pg.waitForTimeout(500);
  await pg.evaluate(() => { $('#summary').classList.add('hidden'); HO.enter('cont');
    const w = mkItem('aks74u'); w.mag.rd = 'N'.repeat(30); GUN.setPart(w, 'tac', mkItem('tlight')); S.eq.prim = w; S.eq.rig = mkItem('rig');
    const s2 = mkItem('ak74'); s2.mag.rd = 'N'.repeat(30); GUN.setPart(s2, 'tac', mkItem('laser')); GUN.setPart(s2, 'sight', mkItem('pso1')); S.eq.sec = null; gridAdd(S.stash, s2);
    for (const g of carryGrids()) g.items = g.items.filter(e => e.it.k !== 'flashlight');
    UAZ.sel.when = 'night'; ACT.rgo(); });
  await pg.waitForTimeout(1200); await pg.mouse.move(1100, 300);
  await pg.keyboard.press('KeyL'); await pg.waitForTimeout(500);
  log('noite: luz da arma', await pg.evaluate(() => JSON.stringify({ night: RAID.night, light: RAID.P.light, cone: RAID.visCone() })));
  await pg.screenshot({ path: OUT + '07_noite_lanterna.png' });
  await pg.evaluate(() => { S.eq.prim = S.stash.items.find(e => e.it.k === 'ak74') ? S.stash.items.find(e => e.it.k === 'ak74').it : S.eq.prim; });
  await pg.mouse.move(1150, 330); await pg.mouse.down({ button: 'right' }); await pg.waitForTimeout(700);
  log('laser+PSO mirando', await pg.evaluate(() => JSON.stringify({ light: RAID.P.light, cone: RAID.visCone(), look: RAID.ws && RAID.ws.look })));
  await pg.screenshot({ path: OUT + '08_laser_pso.png' }); await pg.mouse.up({ button: 'right' });
  log('ERROS:', errs.length ? errs.join('\n') : 'nenhum');
  await b.close();
})();
