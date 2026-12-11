// ZONA CINZA — roda todos os testes de navegador (Playwright + Chromium) e resume o resultado.
//   node tests/run-all.js            todos
//   node tests/run-all.js 13 17      só os que começam com esses números
// Precisa do pacote "playwright" com o Chromium (npm i -D playwright && npx playwright install chromium).
// As capturas de tela vão para $ZC_OUT (padrão: pasta temporária do sistema/zona-cinza-testes).
// Um teste reprova se terminar com erro, se o console do jogo registrar erro (linha "ERROS:" diferente de "nenhum"),
// ou se imprimir EXC (falha dentro de uma verificação) ou PAGEERR.
const { spawnSync } = require('child_process'), path = require('path'), fs = require('fs');
const only = process.argv.slice(2);
const files = fs.readdirSync(__dirname).filter(f => /^\d\d-.*\.js$/.test(f) && (!only.length || only.some(n => f.startsWith(n.padStart(2, '0'))))).sort();
let fail = 0; const t0 = Date.now();
for (const f of files) {
  const t = Date.now(), r = spawnSync(process.execPath, [path.join(__dirname, f)], { encoding: 'utf8', timeout: 6 * 60 * 1000, maxBuffer: 32 << 20 });
  const out = (r.stdout || '') + (r.stderr || ''), lines = out.split('\n');
  const bad = lines.filter(l => /\bEXC\b|PAGEERR/.test(l) || (/^ERROS:/.test(l) && !/ERROS: nenhum/.test(l)));
  const ok = r.status === 0 && !bad.length && /ERROS: nenhum/.test(out);
  if (!ok) fail++;
  console.log(`${ok ? 'ok   ' : 'FALHA'} ${f.padEnd(30)} ${((Date.now() - t) / 1000).toFixed(1).padStart(6)} s`);
  if (!ok) { for (const l of (bad.length ? bad : lines.slice(-12))) if (l.trim()) console.log('      ' + l.slice(0, 300)); if (r.error) console.log('      ' + r.error.message); }
  if (process.env.ZC_VERBOSE) console.log(out);
}
console.log(`\n${files.length - fail}/${files.length} ok em ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(fail ? 1 : 0);
