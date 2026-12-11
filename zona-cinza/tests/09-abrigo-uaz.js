// Etapa 3: abrigo em dois níveis, salas, diesel, fogão, NPCs, UAZ, kit, seguro
const { chromium } = require('playwright');
const { GAME_URL, OUT } = require('./_env');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
  const shot = async n => { await pg.waitForTimeout(250); await pg.screenshot({ path: OUT + 'e3_' + n + '.png' }); };
  const log = async (tag, fn) => console.log(tag, await pg.evaluate(fn));
  await pg.goto(GAME_URL);
  await pg.waitForTimeout(2000);
  await pg.evaluate(() => localStorage.clear()); await pg.click('[data-act=newgame]'); await pg.waitForTimeout(300); await pg.click('#m-btns button.pri'); await pg.waitForTimeout(600);
  await pg.click('#m-btns button'); await pg.waitForTimeout(1200);
  await pg.mouse.move(900, 600);
  await shot('01_hall');
  await log('estado', () => JSON.stringify({ lv: HO.lv, P: [HO.P.x | 0, HO.P.y | 0], rooms: S.rooms, bs: S.bs, temp: BASE.temp(), npcs: NPC.list.map(e => e.kind + ':' + (e.tr || e.id || '') + '@' + e.lv), spots: HO.spotsNow().map(s => s.k + (s.id ? ':' + s.id : '')).join(',') }));
  // percorre o bunker em vários pontos para ver o desenho
  const tp = async (x, y, n) => { await pg.evaluate(([x, y]) => { HO.P.x = x * T; HO.P.y = y * T; }, [x, y]); await pg.waitForTimeout(500); await shot(n); };
  await log('rooms', () => JSON.stringify(Object.fromEntries(Object.entries(ROOMS).map(([k, r]) => [k, [r.x, r.y, r.w, r.h, r.kind || '', r.door || '']]))));
  // sala entulhada: abre a oficina
  const door = await pg.evaluate(() => doorSpot('ofi'));
  await pg.evaluate(([x, y]) => { HO.P.x = x; HO.P.y = y; }, door); await pg.waitForTimeout(500);
  await shot('02_entulho');
  await pg.keyboard.press('KeyE'); await pg.waitForTimeout(300); await shot('03_roompanel');
  await log('panel', () => document.querySelector('#panel') && document.querySelector('#panel').innerText.slice(0, 300));
  await pg.evaluate(() => { const b = [...document.querySelectorAll('#panel button')].find(b => /Limpar|Trabalhar|Abrir|Desentulhar/i.test(b.textContent)); if (b) b.click(); });
  await pg.waitForTimeout(900); await shot('04_cavando');
  await pg.waitForTimeout(3000);
  await log('apos', () => JSON.stringify({ rooms: S.rooms, clock: SV.stamp(), fat: S.fat | 0, act: HO.act && HO.act.name }));
  await shot('05_oficina_aberta');
  // gerador e diesel
  await pg.evaluate(() => { S.rooms.maq = 1; S.mods.gerador = 1; S.mods.bancada = 1; S.bs.fuel = .05; S.bs.on = 1; HO.rebuild('sub'); addMany(S.stash, 'fuel', 2); });
  await pg.evaluate(() => { const [x, y] = ST_AT.gerador; HO.P.x = x; HO.P.y = y + 10; }); await pg.waitForTimeout(400);
  await pg.keyboard.press('KeyE'); await pg.waitForTimeout(300); await shot('06_gerador');
  await pg.evaluate(() => ACT.gfuel()); await pg.waitForTimeout(2600); await shot('07_abastecendo');
  await log('diesel', () => JSON.stringify({ fuel: S.bs.fuel, have: haveCount('fuel'), pw: BASE.powered(), rate10h: BASE.rate() * 600 }));
  // sem diesel: esfria
  await pg.evaluate(() => { S.bs.fuel = 0; SV.advance(8 * 60, { base: true }); });
  await log('frio', () => JSON.stringify({ temp: BASE.temp().toFixed(1), bt: S.bs.bt, chips: SV.states(false).map(s => s[1]) }));
  await pg.evaluate(() => { HO.P.x = 20 * T; HO.P.y = 12 * T; }); await pg.waitForTimeout(800); await shot('08_escuro');
  // fogão a lenha
  await pg.evaluate(() => { HO.P.x = STOVE[0]; HO.P.y = STOVE[1] + 6; }); await pg.waitForTimeout(400);
  await pg.keyboard.press('KeyE'); await pg.waitForTimeout(300); await shot('09_fogao');
  await pg.evaluate(() => ACT.swood()); await pg.waitForTimeout(2500); await pg.evaluate(() => closePanel());
  await pg.evaluate(() => SV.advance(3 * 60, { base: true }));
  await log('fogao', () => JSON.stringify({ stove: S.bs.stove, temp: BASE.temp().toFixed(1) }));
  await shot('10_fogao_aceso');
  // lampião
  await pg.evaluate(() => { const [x, y] = B_KER[0]; HO.P.x = x; HO.P.y = y + 6; }); await pg.waitForTimeout(300);
  await pg.keyboard.press('KeyE'); await pg.waitForTimeout(2200);
  await log('lamps', () => JSON.stringify(S.bs.lamps));
  // refugiados
  await pg.evaluate(() => { BASE.addRefs(5, S.clock); SV.advance(60, { base: true }); });
  await pg.waitForTimeout(500);
  await log('refs', () => JSON.stringify({ n: BASE.nRefs(), refs: S.refs.map(r => [r.n, r.st, r.away || 0]), npcs: NPC.list.length }));
  await pg.evaluate(() => { HO.P.x = 22 * T; HO.P.y = 8 * T; }); await pg.waitForTimeout(2500); await shot('11_vida');
  await pg.evaluate(() => { SV.advance(30 * 60, { base: true }); });
  await log('expedicoes', () => JSON.stringify({ refs: S.refs.map(r => [r.n, r.away ? 'fora: ' + r.place : 'em casa', r.news.slice(0, 60)]), bau: S.bau.items.length, news: BASE.news.slice(-3) }));
  await pg.evaluate(() => { HO.P.x = BAU[0]; HO.P.y = BAU[1] + 6; }); await pg.waitForTimeout(300);
  await pg.keyboard.press('KeyE'); await pg.waitForTimeout(400); await shot('12_bau');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
  // sobe para o pátio
  await pg.evaluate(() => { HO.P.x = LADDER_AT[0]; HO.P.y = LADDER_AT[1]; }); await pg.waitForTimeout(300);
  await pg.keyboard.press('KeyE'); await pg.waitForTimeout(1800);
  await log('nivel', () => HO.lv);
  await shot('13_patio');
  await pg.evaluate(() => { S.eq.melee = mkItem('hatchet'); HO.P.x = STUMP[0] + 14; HO.P.y = STUMP[1] + 4; }); await pg.waitForTimeout(300);
  await pg.keyboard.press('KeyE'); await pg.waitForTimeout(1500); await shot('13b_lenha'); await pg.waitForTimeout(2000);
  await log('lenha', () => JSON.stringify({ chop: S.bs.chop, wood: haveCount('firewood') }));
  await pg.evaluate(() => { HO.P.x = UAZ_SPOT[0]; HO.P.y = UAZ_SPOT[1]; }); await pg.waitForTimeout(600); await shot('14_garagem');
  await pg.keyboard.press('KeyE'); await pg.waitForTimeout(400); await shot('15_uaz');
  await pg.evaluate(() => { const p = document.querySelector('#panel .pbody') || document.querySelector('#panel'); p.scrollTop = 600; }); await shot('16_uaz_seguro');
  // seguro: segura tudo e parte
  await log('ins', () => { ACT.uinsall(1); return JSON.stringify({ list: UAZ.insList().length, sel: Object.keys(UAZ.sel.ins).length, rub: money() }); });
  await pg.evaluate(() => ACT.rgo()); await pg.waitForTimeout(1500);
  await log('raid', () => JSON.stringify({ mode: GAME.mode, uaz: S.uaz, clock: SV.stamp(), ins: Object.values(S.eq).filter(x => x && x.ins).length }));
  await shot('17_raid');
  // morte com seguro
  await pg.evaluate(() => { RAID.P.hp = 0; S.hp = 0; RAID.finish('dead'); }); await pg.waitForTimeout(800);
  await shot('18_morte');
  await log('morte', () => JSON.stringify({ insQ: S.insQ, back: UAZ.insBack, summary: document.querySelector('#summary').innerText.slice(0, 400) }));
  await pg.evaluate(() => ACT.sumclose()); await pg.waitForTimeout(1200);
  await log('volta', () => JSON.stringify({ lv: HO.lv, mode: GAME.mode }));
  await shot('19_volta_patio');
  await pg.evaluate(() => { SV.advance(25 * 60, { base: true }); });
  await log('entrega seguro', () => JSON.stringify({ insQ: S.insQ, stashN: S.stash.items.length, news: BASE.news.slice(-3) }));
  // kit de saqueador
  await pg.evaluate(() => { S.clock = Math.floor(S.clock / 1440) * 1440 + 9 * 60; UAZ.sel.when = 'now'; UAZ.open(); });
  await pg.waitForTimeout(300);
  const ks = await pg.evaluate(() => UAZ.kits());
  await pg.evaluate(k => { ACT.ukit(k); }, ks[0]); await pg.waitForTimeout(300); await shot('20_kit');
  await pg.evaluate(() => ACT.rgo()); await pg.waitForTimeout(1500);
  await log('kitraid', () => JSON.stringify({ mode: GAME.mode, kit: S.kitBak && S.kitBak.n, prim: S.eq.prim && S.eq.prim.k, pouch: !!S.eq.pouch }));
  await pg.evaluate(() => { addMany(S.eq.pack ? S.eq.pack.g : S.pockets, 'bolts', 1); RAID.finish('extract'); }); await pg.waitForTimeout(800);
  await shot('21_kit_extract');
  await pg.evaluate(() => ACT.sumclose()); await pg.waitForTimeout(1000);
  await log('kitvolta', () => JSON.stringify({ kitBak: !!S.kitBak, prim: S.eq.sec && S.eq.sec.k, trunk: S.trunk.items.map(e => e.it.k) }));
  // FPS no bunker
  await pg.evaluate(() => { HO.climb('sub'); }); await pg.waitForTimeout(1600);
  const fps = await pg.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(); const f = () => { n++; if (performance.now() - t < 2000) requestAnimationFrame(f); else r(n / 2); }; requestAnimationFrame(f); }));
  console.log('fps', fps, await pg.evaluate(() => HO.lv));
  // salvamento v3 (Etapa 2) -> v4
  await pg.evaluate(() => {
    const s = JSON.parse(JSON.stringify(S)); for (const k of ['bs', 'rooms', 'uaz', 'trunk', 'bau', 'prod', 'refs', 'arrive', 'insQ', 'radio', 'kits', 'kitBak']) delete s[k];
    delete s.water.a; s.v = 3; s.mods.gerador = 1; s.mods.bancada = 2; s.mods.cozinha = 1; s.mods.medico = 0; s.mods.tiro = 0; localStorage.setItem(SAVE_KEY, JSON.stringify(s)); GAME.mode = 'menu'; S = null;
  });
  await pg.reload(); await pg.waitForTimeout(2000);
  await pg.click('[data-act=continue]'); await pg.waitForTimeout(900);
  await shot('22_migr_v4');
  await log('migração v4', () => JSON.stringify({ v: S.v, rooms: S.rooms, fuel: S.bs.fuel, stove: S.bs.stove, pa: gridCount(S.stash, 'pa'), tabuas: gridCount(S.stash, 'tabuas'), lv: HO.lv, modal: document.querySelector('#modal') && document.querySelector('#modal').innerText.slice(0, 120) }));
  console.log(errs.slice(0, 20).join('\n') || 'ERROS: nenhum');
  await b.close();
})();
