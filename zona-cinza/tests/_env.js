// Caminhos comuns dos testes: o jogo (../index.html) e a pasta das capturas de tela.
const path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.resolve(__dirname, '..');
const GAME_URL = 'file://' + path.join(ROOT, 'index.html');
const OUT = (process.env.ZC_OUT || path.join(os.tmpdir(), 'zona-cinza-testes')) + path.sep;
fs.mkdirSync(OUT, { recursive: true });
module.exports = { ROOT, GAME_URL, OUT };
