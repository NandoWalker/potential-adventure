// contagem de inimigos no início da incursão: mapa x dificuldade x dia/noite
const { chromium } = require('playwright');
const ROOT = process.argv[2] || require('./_env').ROOT;
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('file://' + ROOT + '/index.html'); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(async () => {
    localStorage.clear(); startNewGame({ ...DIFF.stalker, preset: 'stalker' }); await new Promise(r => setTimeout(r, 300));
    const out = {};
    for (const map of ['lesnoye', 'vostok']) for (const fv of [.3, .55, 1, 1.6]) for (const night of [false, true]) {
      S.diff.foes = fv; let tot = 0, mx = 0, mn = 99, wave = 0; const N = 12;
      for (let i = 0; i < N; i++) {
        GAME.mode = 'base'; S.hp = 100; S.clock = S.yr0 + 2 * 1440 + (night ? 23 : 11) * 60;
        RAID.start(map, night, { season: 'verao', wx: 'limpo', cond: null });
        const n = RAID.foes.length; tot += n; mx = Math.max(mx, n); mn = Math.min(mn, n); wave += RAID.waveT || 0;
      }
      out[`${map} ${fv} ${night ? 'noite' : 'dia'}`] = `média ${(tot / N).toFixed(1)} (min ${mn}, máx ${mx}) onda ${Math.round(wave / N)}s teto ${RAID.foeCap ?? 26}`;
    }
    return out;
  });
  for (const k in r) console.log(k.padEnd(22), r[k]);
  console.log('ERROS:', errs.length ? errs.slice(0, 5) : 'nenhum'); await b.close();
})();
