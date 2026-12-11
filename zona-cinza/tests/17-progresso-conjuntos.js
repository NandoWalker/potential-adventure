// Pacote A: cópia do progresso, conjuntos, direção do dano, vibração
const { chromium, devices } = require('playwright');
const { GAME_URL, OUT } = require('./_env');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, acceptDownloads: true }); await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'file://' }).catch(() => { });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const log = async (t, fn, a) => { try { console.log(t, await pg.evaluate(fn, a)); } catch (e) { console.log(t, 'EXC', e.message.split('\n')[0]); } };
  const shot = async n => { await pg.waitForTimeout(200); await pg.screenshot({ path: OUT + 'qa_' + n + '.png' }); };
  const openBk = async () => { if (await pg.evaluate(() => document.querySelector('#pause').classList.contains('hidden'))) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(150); } await pg.click('#pause-btns [data-act=backup]'); };
  const toasts = () => pg.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).slice(-2));
  await pg.goto(GAME_URL); await pg.waitForTimeout(1500);
  await log('menu btn', () => !!document.querySelector('#menu [data-act=backup]'));
  // menu sem save
  await pg.evaluate(() => localStorage.clear()); await pg.click('#menu [data-act=backup]'); await pg.waitForTimeout(300);
  await log('sem save', () => document.querySelector('#m-body').innerText.slice(0, 160).replace(/\n/g, ' | '));
  await pg.click('#m-btns button');
  // novo jogo, configura um estado reconhecível
  await pg.evaluate(async () => { startNewGame({ ...DIFF.stalker, preset: 'stalker' }); await new Promise(r => setTimeout(r, 300)); closeModal(); S.level = 7; S.stats.raids = 11; S.stats.surv = 8; save(); });
  // exportar pela pausa do abrigo
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
  await log('pausa', () => [...document.querySelectorAll('#pause-btns button')].map(b => b.textContent).join(' / '));
  await pg.click('#pause-btns [data-act=backup]'); await pg.waitForTimeout(800);
  await log('exportar', () => { const v = document.querySelector('#bk-out').value; return JSON.stringify({ pre: v.slice(0, 16), len: v.length, raw: localStorage.getItem(SAVE_KEY).length, info: document.querySelector('#m-body p:nth-of-type(2)').innerText, size: document.querySelector('#bk-size').textContent }); });
  await shot('01_backup');
  const code1 = await pg.evaluate(() => document.querySelector('#bk-out').value);
  // copiar
  await pg.click('[data-act=bkcopy]'); await pg.waitForTimeout(300);
  console.log('copiar', JSON.stringify(await toasts()), (await pg.evaluate(() => navigator.clipboard.readText().catch(() => '?'))).slice(0, 12));
  // baixar
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 3000 }).catch(() => null), pg.click('[data-act=bkfile]')]);
  let fileTxt = ''; if (dl) { const p = OUT + 'qa_save.txt'; await dl.saveAs(p); fileTxt = require('fs').readFileSync(p, 'utf8'); }
  console.log('baixar', dl ? dl.suggestedFilename() : 'sem download', fileTxt === code1);
  await pg.click('#m-btns button'); await pg.waitForTimeout(100);
  // muda o progresso; importar o código antigo deve voltar ao nível 7
  await pg.evaluate(() => { S.level = 2; S.stats.raids = 1; save(); });
  await openBk(); await pg.waitForTimeout(400);
  // código corrompido
  await pg.fill('#bk-in', code1.slice(0, 40) + 'AAAA' + code1.slice(44)); await pg.click('[data-act=bkimp]'); await pg.waitForTimeout(300);
  console.log('corrompido', JSON.stringify(await toasts()));
  await pg.fill('#bk-in', 'qualquer coisa'); await pg.click('[data-act=bkimp]'); await pg.waitForTimeout(300);
  console.log('lixo', JSON.stringify(await toasts()));
  await pg.fill('#bk-in', code1.match(/.{1,60}/g).join('\n')); await pg.click('[data-act=bkimp]'); await pg.waitForTimeout(400);
  await log('confirma', () => document.querySelector('#m-body').innerText.replace(/\n/g, ' | ').slice(0, 260));
  await shot('02_confirma');
  await pg.click('#m-btns button.pri'); await pg.waitForTimeout(800);
  await log('importado', () => JSON.stringify({ mode: GAME.mode, lv: S.level, raids: S.stats.raids, bak: JSON.parse(localStorage.getItem('zonacinza.save.bak')).level, pause: !document.querySelector('#pause').classList.contains('hidden') }));
  // recuperar o anterior
  await openBk(); await pg.waitForTimeout(400);
  await log('tem recuperar', () => !!document.querySelector('[data-act=bkundo]'));
  await pg.click('[data-act=bkundo]'); await pg.waitForTimeout(200); await pg.click('#m-btns button.pri'); await pg.waitForTimeout(800);
  await log('recuperado', () => JSON.stringify({ lv: S.level, raids: S.stats.raids, bakLv: JSON.parse(localStorage.getItem('zonacinza.save.bak')).level }));
  // importar por arquivo
  await openBk(); await pg.waitForTimeout(400);
  await pg.setInputFiles('#bk-file', OUT + 'qa_save.txt'); await pg.waitForTimeout(500);
  await log('arquivo', () => document.querySelector('#m-body h2').textContent + ' · ' + document.querySelector('#m-body p').innerText.slice(0, 60));
  await pg.click('#m-btns button.pri'); await pg.waitForTimeout(800);
  await log('via arquivo', () => JSON.stringify({ lv: S.level, mode: GAME.mode }));
  // ---------- conjuntos ----------
  await pg.evaluate(() => {
    S.eq.prim = mkItem('ak74'); S.eq.prim.mag = mkItem('mag_ak545'); S.eq.prim.mag.rd = 'N'.repeat(30);
    S.eq.pack = mkItem('rd54'); fitPack(S.eq.pack); S.eq.armor = mkItem('v6b2'); S.eq.rig = mkItem('rig');
    S.pockets.items = []; S.eq.rig.g.items = []; S.eq.pack.g.items = [];
    for (let i = 0; i < 3; i++) { const m = mkItem('mag_ak545'); m.rd = 'N'.repeat(30); gridAdd(S.eq.rig.g, m); }
    addMany(S.eq.pack.g, 'bandage', 3); addMany(S.eq.pack.g, 'water', 2); S.eq.q0 = mkItem('bandage', 2);
    addMany(S.stash, 'a545', 200); save();
  }).catch(e => console.log('setup EXC', e.message));
  await log('setup', () => JSON.stringify({ pack: S.eq.pack && S.eq.pack.k, rig: S.eq.rig && S.eq.rig.k, armor: S.eq.armor && S.eq.armor.k, carry: carryCount('mag_ak545'), band: carryCount('bandage') }));
  await pg.keyboard.press('Tab'); await pg.waitForTimeout(300);
  await log('botão inv', () => { const b = document.querySelector('#inv-sets'); return b && !b.classList.contains('hidden'); });
  await pg.click('#inv-sets'); await pg.waitForTimeout(200); await pg.click('[data-act=setnew]'); await pg.waitForTimeout(200);
  await log('salvo', () => JSON.stringify({ n: S.sets.length, d: document.querySelector('#m-body .qset .mut').innerText, carry: S.sets[0].carry }));
  await pg.fill('#m-body .qset-n', 'Fuzil e colete'); await pg.press('#m-body .qset-n', 'Tab'); await pg.waitForTimeout(100);
  await log('renomeado', () => S.sets[0].n);
  await shot('03_conjuntos');
  await pg.click('#m-btns button'); await pg.waitForTimeout(100);
  // "morreu": tudo vai para o depósito, pentes vazios e munição gasta
  await pg.evaluate(() => {
    for (const s of ['prim', 'armor', 'rig', 'pack', 'q0']) { const it = S.eq[s]; if (!it) continue; QOL.unload(it); S.eq[s] = null; gridAdd(S.stash, it); }
    for (const e of S.stash.items) { if (e.it.k === 'mag_ak545') e.it.rd = ''; if (e.it.k === 'ak74' && e.it.mag) e.it.mag.rd = ''; }
    S.eq.pack = mkItem('sacola'); fitPack(S.eq.pack); addMany(S.eq.pack.g, 'tushonka', 1); INV.render();
  });
  await log('despido', () => JSON.stringify({ prim: !!S.eq.prim, pack: S.eq.pack.k, mags: gridCount(S.stash, 'mag_ak545'), band: gridCount(S.stash, 'bandage'), ammo: gridCount(S.stash, 'a545') }));
  await pg.click('#inv-sets'); await pg.waitForTimeout(200); await pg.click('[data-act="seteq:0"]'); await pg.waitForTimeout(300);
  await log('montado', () => JSON.stringify({ prim: S.eq.prim && S.eq.prim.k, primRd: S.eq.prim && S.eq.prim.mag && S.eq.prim.mag.rd.length, armor: !!S.eq.armor, rig: S.eq.rig && S.eq.rig.k, pack: S.eq.pack && S.eq.pack.k, rigMags: S.eq.rig && S.eq.rig.g.items.map(e => e.it.rd.length), band: carryCount('bandage'), q0: S.eq.q0 && S.eq.q0.k + 'x' + S.eq.q0.n, water: carryCount('water'), sacolaNoDeposito: gridCount(S.stash, 'sacola'), tushonkaNoDeposito: gridCount(S.stash, 'tushonka'), ammoLeft: gridCount(S.stash, 'a545') }));
  console.log('toast', JSON.stringify(await toasts()));
  await shot('04_montado');
  // faltando: tira a água do depósito e monta de novo
  await pg.evaluate(() => { carryTake('water', 99); gridTake(S.stash, 'water', 99); });
  await pg.evaluate(() => QOL.setEquip(0)); await pg.waitForTimeout(200);
  await log('faltou', () => document.querySelector('#modal').classList.contains('hidden') ? 'sem aviso' : document.querySelector('#m-body').innerText.replace(/\n/g, ' | '));
  await pg.evaluate(() => closeModal());
  await pg.keyboard.press('Tab'); await pg.waitForTimeout(150);
  // tela do UAZ
  await pg.evaluate(() => UAZ.open()); await pg.waitForTimeout(300);
  await log('uaz', () => { const r = document.querySelector('#p-body .qset-uaz'); return r ? r.innerText.replace(/\n/g, ' ') : 'sem linha'; });
  await pg.evaluate(() => document.querySelector('#p-body .qset-uaz').scrollIntoView()); await shot('05_uaz');
  await pg.click('#p-body .qset-uaz [data-act="seteq:0"]'); await pg.waitForTimeout(300);
  await log('uaz depois', () => JSON.stringify({ painel: !document.querySelector('#panel').classList.contains('hidden'), id: PANEL.id }));
  await pg.evaluate(() => { closeModal(); closePanel(); });
  // ---------- direção do dano ----------
  await pg.evaluate(() => { S.hp = 100; S.clock = S.yr0 + 2 * 1440 + 11 * 60; RAID.start('lesnoye', false, { season: 'outono', wx: 'limpo', cond: null }); });
  await pg.waitForTimeout(800); await pg.evaluate(() => { RAID.foes = []; RAID.fauna = []; document.querySelectorAll('.toast').forEach(t => t.remove()); });
  await pg.evaluate(() => { const P = RAID.P; RAID.hurtPlayer(8, 'melee', 'teste', { x: P.x + 150, y: P.y - 10 }); RAID.hurtPlayer(6, 'melee', 'teste', { x: P.x - 20, y: P.y + 140 }); });
  await pg.waitForTimeout(150);
  await log('marcas', () => JSON.stringify(QOL.hits.map(h => [+h.a.toFixed(2), +h.t.toFixed(2)])));
  await shot('06_dano');
  await pg.waitForTimeout(1500);
  await log('somem', () => QOL.hits.length);
  console.log('ERROS:', errs.length ? errs.slice(0, 6) : 'nenhum'); await b.close();
})();
