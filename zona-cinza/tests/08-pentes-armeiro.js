const { GAME_URL, OUT: OUT0 } = require('./_env');
const { chromium } = require('playwright');
const OUT = OUT0 + 'w_';
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 860 } });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack)); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
  await pg.goto(GAME_URL); await pg.waitForTimeout(2000);
  await pg.evaluate(() => localStorage.clear());
  await pg.click('[data-act=newgame]'); await pg.waitForTimeout(300); await pg.click('#m-btns button.pri'); await pg.waitForTimeout(400); await pg.click('#m-btns button'); await pg.waitForTimeout(300);
  // saque: 3000 itens sorteados sem erro
  console.log('saque', await pg.evaluate(() => { let n = 0, w = 0, m = 0, q = {}; for (const t in LOOT) for (let i = 0; i < 150; i++) { const it = rollItem(wpick(LOOT[t])); n++; if (I[it.k].wp) { w++; if (GUN.rounds(it)) m++; } if (I[it.k].am) q[it.q] = (q[it.q] || 0) + 1; itemValue(it); itemWeight(it); } return JSON.stringify({ n, armas: w, comMunicao: m, qual: q }); }));
  // arrastar munição sobre o pente (depósito)
  await pg.keyboard.press('Tab'); await pg.waitForTimeout(400);
  const box = async sel => { const el = await pg.$(sel); return el.boundingBox(); };
  const uMag = await pg.evaluate(() => S.stash.items.find(e => e.it.k === 'mag_pm').it.u), uAm = await pg.evaluate(() => S.stash.items.find(e => e.it.k === 'a918').it.u);
  const a = await box(`.it[data-u="${uAm}"]`), m = await box(`.it[data-u="${uMag}"]`);
  await pg.mouse.move(a.x + 10, a.y + 10); await pg.mouse.down(); await pg.mouse.move(a.x + 30, a.y + 30, { steps: 4 }); await pg.mouse.move(m.x + m.width / 2, m.y + m.height / 2, { steps: 8 }); await pg.mouse.up(); await pg.waitForTimeout(200);
  console.log('arrastou munição no pente', await pg.evaluate(u => { const f = INV.findIt(u); return f.it.rd.length + ' cartuchos; sobra a918 no depósito ' + gridCount(S.stash, 'a918'); }, uMag));
  // arrastar o pente cheio sobre a Makarov equipada
  const m2 = await box(`.it[data-u="${uMag}"]`), sl = await box('.slot-sec');
  await pg.mouse.move(m2.x + 8, m2.y + 8); await pg.mouse.down(); await pg.mouse.move(m2.x + 30, m2.y + 30, { steps: 4 }); await pg.mouse.move(sl.x + sl.width / 2, sl.y + sl.height / 2, { steps: 8 }); await pg.mouse.up(); await pg.waitForTimeout(200);
  console.log('pente na arma', await pg.evaluate(u => JSON.stringify({ naArma: S.eq.sec.mag.u === u, rd: S.eq.sec.mag.rd.length, velhoNoDeposito: S.stash.items.filter(e => e.it.k === 'mag_pm').map(e => e.it.rd.length) }), uMag));
  // menu de contexto da arma
  const ws = await box('.slot-sec .it'); await pg.mouse.click(ws.x + 20, ws.y + 20, { button: 'right' }); await pg.waitForTimeout(200);
  console.log('menu arma:', await pg.evaluate(() => [...document.querySelectorAll('#inv-menu button')].map(b => b.textContent).join(' | ')));
  await pg.screenshot({ path: OUT + '09_menu.png' });
  await pg.click('#inv-menu [data-m=gsmith]'); await pg.waitForTimeout(300);
  console.log('armeiro aberto pelo menu:', await pg.evaluate(() => PANEL.id + ' ' + (GUN.sel && GUN.sel.k)));
  await pg.evaluate(() => closePanel());
  // menu do pente
  await pg.keyboard.press('Tab'); await pg.waitForTimeout(300);
  const uMag2 = await pg.evaluate(() => { const m = S.stash.items.find(e => e.it.k === 'mag_pm').it; m.rd = 'NN'; INV.render(); return m.u; }); const mb = await box(`.it[data-u="${uMag2}"]`);
  await pg.mouse.click(mb.x + 10, mb.y + 10, { button: 'right' }); await pg.waitForTimeout(200);
  console.log('menu pente:', await pg.evaluate(() => [...document.querySelectorAll('#inv-menu button')].map(b => b.textContent).join(' | ')));
  await pg.click('#inv-menu [data-m=load]'); await pg.waitForTimeout(200);
  console.log('encher pelo menu:', await pg.evaluate(u => INV.findIt(u).it.rd.length, uMag2));
  await pg.keyboard.press('Escape');
  // comprar arma do Volkov
  console.log('compra', await pg.evaluate(() => { S.level = 12; S.rep.volkov = .6; earn(100000); const o = HO.tradeOther('volkov'); const e = o.grid.items.find(e => e.it.k === 'ak74'); const rub = money(); HO.buy('volkov', { it: e.it }, null); const got = S.stash.items.find(x => x.it.k === 'ak74'); return JSON.stringify({ pagou: rub - money(), mag: got && got.it.mag.k, uidNovo: got && got.it.mag.u !== e.it.mag.u, venda: HO.sellPrice('volkov', got.it) }); }));
  // bancada → armeiro
  await pg.evaluate(() => { S.mods.bancada = 1; HO.openStation('bancada'); }); await pg.waitForTimeout(200);
  await pg.click('[data-act=gsopen]'); await pg.waitForTimeout(200); console.log('bancada→armeiro', await pg.evaluate(() => PANEL.id));
  await pg.evaluate(() => closePanel());
  // na zona: arrastar munição sobre pente → enche em segundo plano
  await pg.evaluate(() => { const m = mkItem('mag_pm'); S.eq.rig = mkItem('rig'); gridAdd(S.eq.rig.g, m); addMany(S.eq.rig.g, 'a918', 20); RAID.start('lesnoye', false); });
  await pg.waitForTimeout(800); await pg.keyboard.press('Tab'); await pg.waitForTimeout(300);
  const u3 = await pg.evaluate(() => S.eq.rig.g.items.find(e => e.it.k === 'mag_pm').it.u), u4 = await pg.evaluate(() => S.eq.rig.g.items.find(e => e.it.k === 'a918').it.u);
  const a3 = await box(`.it[data-u="${u4}"]`), m3 = await box(`.it[data-u="${u3}"]`);
  await pg.mouse.move(a3.x + 8, a3.y + 8); await pg.mouse.down(); await pg.mouse.move(a3.x + 30, a3.y + 30, { steps: 4 }); await pg.mouse.move(m3.x + m3.width / 2, m3.y + m3.height / 2, { steps: 8 }); await pg.mouse.up();
  await pg.waitForTimeout(1500);
  console.log('zona: enchendo', await pg.evaluate(u => INV.findIt(u).it.rd.length + ' após 1.5 s; job ' + !!RAID.P.fill, u3));
  await pg.screenshot({ path: OUT + '10_inv_zona.png' });
  console.log('ERROS:', errs.length ? errs.join('\n') : 'nenhum'); await b.close();
})();
