// App instalável: página inicial, manifesto, ícones, service worker, abrir sem internet, botão Instalar e nada disso dentro de um quadro (como no Claude)
const { ROOT, OUT } = require('./_env');
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const REPO = path.resolve(ROOT, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.json': 'application/json', '.md': 'text/plain' };
(async () => {
  // conferência estática: tudo que o index.html carrega está na lista do service worker, e tudo da lista existe
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const files = JSON.parse(sw.match(/const FILES = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  const faltaNaLista = scripts.filter(s => !files.includes(s)), naoExiste = files.filter(f => f !== './' && !fs.existsSync(path.join(ROOT, f))), iconFalta = man.icons.filter(i => !fs.existsSync(path.join(ROOT, i.src))).map(i => i.src);
  console.log('lista do sw', JSON.stringify({ scripts: scripts.length, faltaNaLista, naoExiste, iconFalta }));
  // servidor local com a raiz do repositório
  let online = true; const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(REPO, p); if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('404'); return; }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); fs.createReadStream(f).pipe(r);
  }).listen(0); const base = `http://localhost:${srv.address().port}`;
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('console', m => { if (m.type() === 'error' && online) errs.push(m.text()); });
  const log = async (t, fn) => { try { console.log(t, await pg.evaluate(fn)); } catch (e) { console.log(t, 'EXC', e.message.split('\n')[0]); } };
  // página inicial
  await pg.goto(base + '/'); await pg.waitForTimeout(300);
  await log('inicio', () => JSON.stringify({ titulo: document.title, jogos: [...document.querySelectorAll('.game h2')].map(h => h.textContent), img: document.querySelector('.game img').naturalWidth, geada: !!document.querySelector('a[href*=geada]') }));
  await pg.screenshot({ path: OUT + 'app_01_inicio.png' });
  await pg.click('.game'); await pg.waitForTimeout(1800);
  await log('jogo', () => JSON.stringify({ url: location.pathname, menu: !document.querySelector('#menu').classList.contains('hidden'), manifest: !!document.querySelector('link[rel=manifest]'), apple: !!document.querySelector('link[rel=apple-touch-icon]') }));
  // service worker instalado e com a cópia completa
  await log('sw', async () => { const reg = await navigator.serviceWorker.ready; const c = await caches.open((await caches.keys()).find(k => k.startsWith('zonacinza-'))); return JSON.stringify({ ativo: !!reg.active, escopo: new URL(reg.scope).pathname, guardados: (await c.keys()).length }); });
  await log('manifesto', async () => { const m = await (await fetch('manifest.webmanifest')).json(); const ic = await Promise.all(m.icons.map(async i => (await fetch(i.src)).status)); return JSON.stringify({ nome: m.name, display: m.display, orientacao: m.orientation, icones: ic }); });
  // botão Instalar (o Chrome dispara beforeinstallprompt quando o app pode ser instalado)
  await pg.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.__prompted = true; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); });
  await log('botao instalar', () => JSON.stringify({ btn: !!document.querySelector('#menu [data-act=install]') }));
  await pg.click('#menu [data-act=install]'); await pg.waitForTimeout(200);
  await log('instalou', () => JSON.stringify({ prompt: !!window.__prompted, btn: !!document.querySelector('#menu [data-act=install]') }));
  // sem internet: recarrega e joga
  await pg.reload(); await pg.waitForTimeout(800); online = false; await ctx.setOffline(true);
  await pg.reload(); await pg.waitForTimeout(2000);
  await log('sem internet', () => JSON.stringify({ menu: !document.querySelector('#menu').classList.contains('hidden'), controlado: !!navigator.serviceWorker.controller, scripts: typeof QOL + '/' + typeof TC + '/' + typeof PWA }));
  await pg.evaluate(async () => { localStorage.clear(); startNewGame({ ...DIFF.stalker, preset: 'stalker' }); await new Promise(r => setTimeout(r, 400)); closeModal(); });
  await log('joga sem internet', () => JSON.stringify({ modo: GAME.mode, nivel: S.level }));
  await pg.screenshot({ path: OUT + 'app_02_offline.png' });
  await ctx.setOffline(false); online = true;
  // dentro de um quadro (como no Claude): sem manifesto e sem service worker novo
  const ctx2 = await b.newContext(); const p2 = await ctx2.newPage(); const e2 = []; p2.on('pageerror', e => e2.push(e.message));
  await p2.goto(base + '/'); await p2.setContent(`<iframe src="${base}/zona-cinza/" style="width:1000px;height:560px"></iframe>`); await p2.waitForTimeout(2000);
  const fr = p2.frames().find(f => f.url().includes('zona-cinza'));
  console.log('no quadro', await fr.evaluate(async () => JSON.stringify({ manifest: !!document.querySelector('link[rel=manifest]'), sw: (await navigator.serviceWorker.getRegistrations()).length, jogo: typeof RAID })));
  if (e2.length) errs.push(...e2);
  console.log('ERROS:', errs.length ? errs.slice(0, 6) : 'nenhum'); await b.close(); srv.close();
})();
