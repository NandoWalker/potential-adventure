// Etapa 4B: pilhas, contaminação, distorções/fragmentos/detector/cinto, estresse, arrombamento, desmontagem, laboratório, câmara, migração v7
const { chromium } = require('playwright');
const { GAME_URL, OUT } = require('./_env');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') { errs.push(m.type() + ' ' + m.text()); console.log('!!', m.text(), JSON.stringify(m.location())); } });
  const shot = async n => { await pg.waitForTimeout(250); await pg.screenshot({ path: OUT + 'y_' + n + '.png' }); };
  const log = async (tag, fn, a) => { try { console.log(tag, await pg.evaluate(fn, a)); } catch (e) { console.log(tag, 'EXC', e.message.split('\n')[0]); } };
  const clear = () => pg.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  const pause = v => pg.evaluate(v => { GAME.paused = v; }, v);
  await pg.goto(GAME_URL);
  await pg.waitForTimeout(2000);
  await pg.evaluate(() => localStorage.clear()); await pg.click('[data-act=newgame]'); await pg.waitForTimeout(300); await pg.click('#m-btns button.pri'); await pg.waitForTimeout(600);
  await pg.click('#m-btns button'); await pg.waitForTimeout(1200);
  await log('save', () => JSON.stringify({ v: S.v, belt: 'belt' in S.eq, lab: S.lab, skills: Object.keys(S.sk).length, pilhas: gridCount(S.stash, 'pilha'), cist: gridCount(S.stash, 'cistamina') }));
  // inventário com cinto e aparelhos
  await pg.evaluate(() => { S.eq.belt = mkItem('cinto2'); const f = ZB.mkFrag(); gridAdd(S.eq.belt.g, f); gridAdd(S.stash, mkItem('detector')); gridAdd(S.stash, mkItem('flashlight')); gridAdd(S.stash, mkItem('caixa_pb')); const p = mkItem('pilha'); p.e = 40; gridAdd(S.stash, p); const pr = mkItem('pilha_r'); pr.e = 10; gridAdd(S.stash, pr); const g = mkItem('psicrystal'); g.ct = 1; gridAdd(S.stash, g); gridAdd(S.stash, mkItem('psicrystal')); INV.show(); });
  await clear(); await shot('01_inv_cinto');
  await log('inv', () => JSON.stringify({ beltGrid: !!document.querySelector('[data-gid=belt]'), slot: !!document.querySelector('.slot-belt'), ctTag: document.querySelectorAll('.it .ctg').length, devBadge: [...document.querySelectorAll('.it .n')].map(e => e.innerText).filter(t => t.includes('%')).slice(0, 6), psiStacks: S.stash.items.filter(e => e.it.k === 'psicrystal').length, cap: carryCap(), hp: maxHp() }));
  // inspecionar fragmento desconhecido e aparelho
  await log('inspect', () => { const f = S.eq.belt.g.items[0].it; INV.inspect(f); const t1 = document.querySelector('#modal').innerText.slice(0, 260); closeModal && closeModal(); const d = S.stash.items.find(e => e.it.k === 'detector').it; INV.inspect(d); const t2 = document.querySelector('#modal').innerText.slice(0, 300); return JSON.stringify({ t1, t2 }); });
  await shot('02_inspect_det'); await pg.evaluate(() => { document.querySelectorAll('#modal .mrow button, #m-btns button').forEach(b => b.click()); });
  // trocar pilha: arrastar via ZB.combine
  await log('pilha', () => { const d = S.stash.items.find(e => e.it.k === 'detector'), p = S.stash.items.find(e => e.it.k === 'pilha' && e.it.e === 40); d.it.bat.e = 5; const r = ZB.combine({ it: p.it, g: S.stash, e: p }, d.it); const old = S.stash.items.filter(e => e.it.k === 'pilha').map(e => Math.round(e.it.e ?? 100)); return JSON.stringify({ r, bat: d.it.bat.e, loose: old }); });
  // estado do lado da venda: contaminado
  await log('venda', () => { const c = S.stash.items.find(e => e.it.k === 'psicrystal' && e.it.ct).it, k = S.stash.items.find(e => e.it.k === 'psicrystal' && !e.it.ct).it; return JSON.stringify({ tolik: [HO.sellPrice('tolik', k), HO.sellPrice('tolik', c)], irina: [HO.sellPrice('irina', k), HO.sellPrice('irina', c)] }); });
  await pg.evaluate(() => INV.hide());
  // ---------- incursão ----------
  await pg.evaluate(() => {
    S.eq.melee = mkItem('crowbar'); gridAdd(S.eq.pack.g, mkItem('detector')); gridAdd(S.eq.pack.g, mkItem('dosimetro')); gridAdd(S.eq.pack.g, mkItem('radio_p')); gridAdd(S.eq.pack.g, mkItem('gazua')); gridAdd(S.eq.pack.g, mkItem('flashlight')); gridAdd(S.eq.pack.g, mkItem('cig', 2)); gridAdd(S.eq.pack.g, mkItem('caixa_pb'));
    S.hp = 100; S.clock = S.yr0 + 2 * 1440 + 11 * 60; RAID.start('lesnoye', false, { season: 'outono', wx: 'limpo', cond: 'tempestade' });
  });
  await pg.waitForTimeout(1000);
  await log('raid', () => { const R = RAID; return JSON.stringify({ dz: R.dz.map(z => [Math.round(z.x / T), Math.round(z.y / T), Math.round(z.r)]), frags: R.frags.length, ct: S.ct, str: S.str, pad: R.conts.filter(c => c.lock === 'cad').length, warn: ZB.stormWarn(), radio: !!ZB.radio(), det: !!ZB.detector(), dos: !!ZB.dosi() }); });
  // ir até uma distorção
  await log('dist', async () => { const R = RAID, z = R.dz[0]; R.foes = []; R.P.x = z.x; R.P.y = z.y; const hp0 = S.hp, ct0 = S.ct; await new Promise(r => setTimeout(r, 3000)); return JSON.stringify({ hp: [Math.round(hp0), Math.round(S.hp)], ct: [ct0, +S.ct.toFixed(2)], str: +S.str.toFixed(1), psi: R.P.psi, det: R.det && Math.round(R.det.d), chips: document.querySelector('#h-status').innerText.replace(/\n/g, ' | ') }); });
  await pause(true); await clear(); await shot('03_distorcao'); await pause(false);
  // detector revela fragmento
  await log('frag', async () => { const R = RAID, f = R.frags[0]; R.P.x = f.x + 80; R.P.y = f.y; await new Promise(r => setTimeout(r, 600)); const d0 = R.det && Math.round(R.det.d); R.P.x = f.x + 30; R.P.y = f.y; await new Promise(r => setTimeout(r, 500)); const g = R.ground.find(gi => gi.frag); return JSON.stringify({ d0, revealed: !!g, left: R.frags.length, it: g && g.it.k, ft: g && g.it.ft }); });
  await pause(true); await clear(); await shot('04_fragmento'); await pause(false);
  // pegar o fragmento, pôr na caixa blindada e medir emissão
  await log('caixa', () => { const R = RAID, gi = R.ground.find(g => g.frag); R.pickUp(gi); const e1 = ZB.emitCalc(); const f = findCarry(it => it.k === 'frag_x'); const box = findCarry(it => it.k === 'caixa_pb').it; gridRemove(f.g, f.it); gridAdd(box.g, f.it); const e2 = ZB.emitCalc(); const can = INV.canHold('pack', box); return JSON.stringify({ e1: +e1.toFixed(3), e2: +e2.toFixed(3), fullBoxInPack: can }); });
  // estresse com cinzentos à vista e cigarro
  await log('estresse', async () => { const R = RAID; R.P.x = R.Wd.spawns[0].x; R.P.y = R.Wd.spawns[0].y; S.str = 0; for (let i = 0; i < 3; i++) R.spawnFoe('gray', 0, { x: R.P.x + 160, y: R.P.y }); for (const e of R.foes) { e.va = 1; e.st = 'idle'; e.cd = 99; } const t0 = performance.now(); await new Promise(r => setTimeout(r, 3000)); const s1 = S.str; R.foes = []; S.str = 80; const c = findCarry(it => it.k === 'cig'); useItem(c.it); await new Promise(r => setTimeout(r, 4600)); return JSON.stringify({ seen3s: +s1.toFixed(1), afterCig: +S.str.toFixed(1), sway: +SV.sway().toFixed(3), spread: +SV.spreadMul().toFixed(3) }); });
  await pg.evaluate(() => { S.str = 92; S.ct = 70; ZB.ghostT = 0; }); await pg.waitForTimeout(250);
  await pause(true); await clear(); await shot('05_panico_contaminado'); await pause(false);
  await log('alucin', () => JSON.stringify({ ghosts: RAID.ghosts.length, chips: document.querySelector('#h-status').innerText.replace(/\n/g, ' | ') }));
  await pg.evaluate(() => { S.str = 0; S.ct = 0; S.w = newWounds(); S.hp = 100; });
  // contaminação perto de colmeia + cistamina
  await log('colmeia', async () => { const R = RAID, n = R.Wd.nests[0]; R.foes = []; R.P.x = n.x + 60; R.P.y = n.y; S.ct = 0; await new Promise(r => setTimeout(r, 3000)); const c1 = S.ct; gridAdd(S.eq.pack.g, mkItem('cistamina')); const ci = findCarry(it => it.k === 'cistamina'); useItem(ci.it); await new Promise(r => setTimeout(r, 2400)); return JSON.stringify({ c3s: +c1.toFixed(2), afterCist: +S.ct.toFixed(2), block: Math.round(R.P.buffs.ctBlock || 0) }); });
  // arrombar cadeado com gazua
  await log('cadeado', async () => { const R = RAID; let c = R.conts.find(c => c.lock === 'cad'); if (!c) { c = R.conts.find(c => c.kind === 'armario' || c.kind === 'caixa'); c.lock = 'cad'; c.name += ' (cadeado)'; } R.foes = []; R.P.x = c.x; R.P.y = c.y + 20; await new Promise(r => setTimeout(r, 300)); const h = document.querySelector('#prompt').innerText; R.interact({ k: 'c', c }); const use = R.P.use && R.P.use.name; return JSON.stringify({ hint: h.slice(0, 100), use }); });
  await pause(true); await clear(); await shot('06_arrombando'); await pause(false);
  await pg.waitForTimeout(8000);
  await log('cadeado2', () => { const c = RAID.conts.find(c => c.lock === 'cad'); return JSON.stringify({ unlocked: c.unlocked, inv: INV.open, gazua: (findCarry(it => it.k === 'gazua') || {}).it?.ch, arromb: S.sk.arromb }); });
  await pg.evaluate(() => INV.hide());
  // porta trancada com pé de cabra (sem gazua)
  await log('porta', async () => { const R = RAID; R.foes = []; S.hp = 100; const L = R.Wd.locks.find(l => !l.open && l.lock !== 'lab'); if (!L) return 'sem porta'; const gz = findCarry(it => it.k === 'gazua'); if (gz) gridRemove(gz.g, gz.it); R.P.x = L.tx * T + 16; R.P.y = L.ty * T + 44; await new Promise(r => setTimeout(r, 300)); const h = document.querySelector('#prompt').innerText; R.interact({ k: 'door', L }); await new Promise(r => setTimeout(r, 4200)); return JSON.stringify({ lock: L.lock, hint: h.slice(0, 100), open: L.open, mode: GAME.mode, hp: Math.round(S.hp), foes: R.foes.length }); });
  // desmontar arma na zona
  await log('desmontar', async () => { RAID.foes = []; const w = mkItem('makarov'); w.dur = 20; gridAdd(S.eq.pack.g, w); const f = INV.findIt ? null : null; INV.show(); const el = [...document.querySelectorAll('.it')].find(e => e.dataset.u === w.u); const fi = INV.findIt(w.u); ZB.dismantle(fi); await new Promise(r => setTimeout(r, 4500)); return JSON.stringify({ gone: !locateItem(w), parts: ['gunparts', 'mola', 'scrap', 'mag_pm'].map(k => k + ':' + carryCount(k)), suc: S.sk.sucata }); });
  // lanterna gasta pilha e pisca molhada à noite
  await log('lanterna', async () => { const R = RAID; R.night = true; const L = ZB.light(); L.bat.e = 50; R.P.light = true; S.wet = 80; let fl = 0; for (let i = 0; i < 30; i++) { await new Promise(r => setTimeout(r, 100)); if (R.flick > 0) fl++; } return JSON.stringify({ e: +L.bat.e.toFixed(2), flickFrames: fl, light: R.P.light }); });
  await pause(true); await clear(); await shot('07_noite_lanterna'); await pause(false);
  await pg.evaluate(() => { RAID.night = false; S.wet = 0; });
  // tempestade: aviso pelo rádio
  await log('tempestade', async () => { const R = RAID; R.storm.next = 76; R.storm.st = 'calm'; await new Promise(r => setTimeout(r, 1500)); const st1 = R.storm.st; return JSON.stringify({ st1, next: Math.round(R.storm.next), alert: document.querySelector('#h-alert').innerText }); });
  await pg.evaluate(() => { RAID.storm.next = 300; RAID.storm.st = 'calm'; });
  await log('cond', () => { INV.show(); const t = document.querySelector('.cond').innerText.replace(/\n/g, ' | '); INV.hide(); return t.slice(0, 500); });
  // extrair: fragmento solto contamina, na caixa volta limpo
  await log('extract', () => { gridAdd(S.eq.pack.g, ZB.mkFrag()); gridAdd(S.eq.pack.g, mkItem('gtissue')); RAID.extract({ n: 'teste' }); const fr = []; const v = (it, w) => { if (I[it.k].frag || I[it.k].cat === 'alienígena') fr.push(it.k + (it.ct ? ':ct' : ':limpo') + (w ? '@caixa' : '')); if (it.g) for (const x of it.g.items) v(x.it, w || I[it.k].lead); }; for (const g of carryGrids()) for (const e of g.items) v(e.it, false); return JSON.stringify({ fr, ct: S.ct, str: S.str }); });
  await pg.waitForTimeout(400); await shot('08_resumo');
  await pg.evaluate(() => document.querySelector('[data-act=sumclose]').click()); await pg.waitForTimeout(1500);
  // ---------- abrigo: laboratório ----------
  await log('lab porta', () => { S.mods.gerador = 1; S.bs.fuel = 8; S.bs.on = 1; for (const [k, n] of [['scrap', 14], ['tape', 2], ['wires', 6], ['bolts', 12], ['circuit', 4], ['tube', 4], ['filter', 4], ['rub', 300000], ['gtissue', 4], ['implant', 1], ['pills', 3], ['psicrystal', 2]]) addMany(S.stash, k, n); HO.P.x = doorSpot('lab')[0]; HO.P.y = doorSpot('lab')[1] + 20; HO.roomPanel('lab'); const t = document.querySelector('#panel').innerText.slice(0, 300); return t.replace(/\n/g, ' | '); });
  await shot('09_lab_porta');
  await pg.evaluate(() => { HO.openRoom('lab'); }); await pg.waitForTimeout(4200);
  await log('lab aberto', () => JSON.stringify({ open: roomOpen('lab'), clock: SV.stamp() }));
  await pg.evaluate(() => { closePanel(); ACT.build('lab'); ACT.build('descont'); HO.P.x = ST_AT.lab[0]; HO.P.y = ST_AT.lab[1] + 30; }); await pg.waitForTimeout(500);
  await clear(); await shot('10_lab_sala');
  await pg.evaluate(() => { const f = ZB.mkFrag(); gridAdd(S.stash, f); HO.openStation('lab'); }); await pg.waitForTimeout(300);
  await shot('11_lab_painel');
  await log('estudo', () => { ACT.lstudy(); const j = S.lab.job; SV.advance(400); return JSON.stringify({ j: j && j.t, job: S.lab.job, pts: S.lab.pts, known: S.lab.known, studied: S.stash.items.filter(e => I[e.it.k].frag && e.it.k !== 'frag_x').map(e => e.it.k) }); });
  await log('analise', () => { ACT.lana('gtissue'); SV.advance(130); return JSON.stringify({ pts: S.lab.pts }); });
  await log('pesquisa', () => { ACT.lpesq('caixa'); const j = S.lab.job; SV.advance(250); return JSON.stringify({ j: j && j.id, done: S.lab.done, pts: S.lab.pts }); });
  await log('sem energia', () => { ACT.lpesq('cista'); const e0 = S.lab.job && S.lab.job.end; S.bs.on = 0; SV.advance(120); const e1 = S.lab.job && S.lab.job.end; S.bs.on = 1; SV.advance(200); return JSON.stringify({ shift: Math.round(e1 - e0), done: S.lab.done }); });
  await log('receita', () => { HO.openStation('lab'); const i = RECIPES.findIndex(r => r.pq === 'caixa'); const n0 = gridCount(S.stash, 'caixa_pb'); ACT.craft(i); SV.advance(400); ACT.collect('lab'); return JSON.stringify({ caixa: [n0, gridCount(S.stash, 'caixa_pb')], locked: RECIPES.filter(r => r.st === 'lab' && r.pq && !ZB.done(r.pq)).length }); });
  await pg.evaluate(() => HO.openStation('lab')); await pg.waitForTimeout(300); await shot('12_lab_pesquisas');
  // câmara de descontaminação e recarga
  await log('camara', () => { const cx = mkItem('gtissue'); cx.ct = 1; gridAdd(S.stash, cx); let n0 = ZB.pending(); const pr = mkItem('pilha_r'); pr.e = 0; gridAdd(S.stash, pr); SV.advance(240); return JSON.stringify({ pend: [n0, ZB.pending()], recarga: Math.round(pr.e) }); });
  await pg.evaluate(() => { closePanel(); HO.P.x = ST_AT.descont[0]; HO.P.y = ST_AT.descont[1] + 30; HO.openStation('descont'); }); await pg.waitForTimeout(300); await shot('13_camara');
  await pg.evaluate(() => closePanel());
  // painel de habilidades
  await log('skills', () => Object.keys(SKILLS).map(k => SKILLS[k].n).join(', '));
  // ---------- migração v6 -> v7 ----------
  await log('migr', async () => { const s = JSON.parse(JSON.stringify(S)); s.v = 6; delete s.lab; delete s.desc; delete s.eq.belt; delete s.ct; delete s.str; const fl = mkItem('flashlight'); delete fl.bat; s.stash.items.push({ it: fl, x: 0, y: 29 }); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); GAME.mode = 'menu'; S = null; return 'ok'; });
  await pg.reload(); await pg.waitForTimeout(2000); await pg.click('[data-act=continue]'); await pg.waitForTimeout(1200);
  await log('migr2', () => JSON.stringify({ v: S.v, belt: 'belt' in S.eq, lab: !!S.lab, fl: S.stash.items.filter(e => e.it.k === 'flashlight').map(e => !!e.it.bat), modal: (document.querySelector('#modal') || {}).innerText?.slice(0, 200) }));
  await shot('14_migr');
  console.log('ERROS:', errs.length ? errs.slice(0, 20).join('\n') : 'nenhum');
  await b.close();
})();
