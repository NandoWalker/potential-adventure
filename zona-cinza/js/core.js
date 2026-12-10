'use strict';
// ============ ZONA CINZA — núcleo: utilitários, tela, entrada, som ============
const T = 32, TAU = Math.PI * 2;
const ACT = {}; // ações dos botões (preenchidas pelos módulos)
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const chance = p => Math.random() < p;
const dist = (a, b, c, d) => Math.hypot(c - a, d - b);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const fmt = n => Math.round(n).toLocaleString('pt-BR');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let uidN = Math.floor(Math.random() * 1e6); const uid = () => (++uidN).toString(36);
function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, y, s = 0) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash2(xi, yi, s), hash2(xi + 1, yi, s), u), lerp(hash2(xi, yi + 1, s), hash2(xi + 1, yi + 1, s), u), v);
}
function fbm(x, y, s = 0, o = 3) { let t = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { t += a * vnoise(x * f, y * f, s + i * 17); n += a; a *= .5; f *= 2; } return t / n; }
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return { c, x }; }
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function shade(h, k) { const [r, g, b] = hexRgb(h), f = v => clamp(Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)), 0, 255); return `rgb(${f(r)},${f(g)},${f(b)})`; }

// ---------- tela ----------
const cvs = $('#game'), ctx = cvs.getContext('2d');
const buf = document.createElement('canvas'), bx = buf.getContext('2d');
let VW = 960, VH = 540, SC = 2, DPR = 1, ZOOM = 1, TOUCHV = false; // TOUCHV: modo celular (controles na tela)
function resize() {
  DPR = Math.min(TOUCHV ? 1.5 : 2, window.devicePixelRatio || 1);
  cvs.width = Math.round(innerWidth * DPR); cvs.height = Math.round(innerHeight * DPR);
  SC = Math.max(1, Math.sqrt(cvs.width * cvs.height / (TOUCHV ? 700 * 340 : 820 * 460))) * ZOOM; // no celular a câmera chega mais perto
  VW = Math.ceil(cvs.width / SC); VH = Math.ceil(cvs.height / SC);
  buf.width = VW; buf.height = VH; bx.imageSmoothingEnabled = false; ctx.imageSmoothingEnabled = false;
}
addEventListener('resize', resize); resize();
function setZoom(z) { if (ZOOM !== z) { ZOOM = z; resize(); } }

// ---------- entrada ----------
const KEYS = new Set(), PRESSED = new Set();
const M = { x: 0, y: 0, wx: 0, wy: 0, down: false, rdown: false, click: false, rclick: false, wheel: 0 };
const typing = e => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
addEventListener('keydown', e => {
  if (typing(e)) return;
  if (!KEYS.has(e.code)) PRESSED.add(e.code); KEYS.add(e.code);
  if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'F1'].includes(e.code)) e.preventDefault();
  AU.init();
});
addEventListener('keyup', e => KEYS.delete(e.code));
addEventListener('blur', () => { KEYS.clear(); M.down = M.rdown = false; });
addEventListener('mousemove', e => { M.x = e.clientX * DPR; M.y = e.clientY * DPR; });
cvs.addEventListener('mousedown', e => { AU.init(); if (e.button === 0) { M.down = true; M.click = true; } if (e.button === 2) { M.rdown = true; M.rclick = true; } });
addEventListener('mouseup', e => { if (e.button === 0) M.down = false; if (e.button === 2) M.rdown = false; });
cvs.addEventListener('contextmenu', e => e.preventDefault());
cvs.addEventListener('wheel', e => { M.wheel += Math.sign(e.deltaY); }, { passive: true });
const kd = c => KEYS.has(c), kp = c => PRESSED.has(c);
function endFrameInput() { PRESSED.clear(); M.click = M.rclick = false; M.wheel = 0; }

// ---------- imagens (arte CC0 embutida) ----------
const IMG = {};
function loadImages(done) {
  const all = { ...ICON_SRC }; for (const k in TERRAIN_SRC) all['t_' + k] = TERRAIN_SRC[k];
  let n = Object.keys(all).length;
  for (const k in all) { const im = new Image(); im.onload = im.onerror = () => { if (--n === 0) done(); }; im.src = all[k]; IMG[k] = im; }
}

// ---------- som sintetizado ----------
const AU = {
  a: null, muted: false, vol: .7, musicVol: .5,
  init() {
    if (this.a) { if (this.a.state === 'suspended') this.a.resume(); return; }
    try { this.a = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const a = this.a;
    this.master = a.createGain(); this.master.gain.value = this.muted ? 0 : this.vol; this.master.connect(a.destination);
    this.comp = a.createDynamicsCompressor(); this.comp.connect(this.master);
    this.sfx = a.createGain(); this.sfx.connect(this.comp);
    this.amb = a.createGain(); this.amb.gain.value = 0; this.amb.connect(this.comp);
    const len = a.sampleRate * 2, b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.nb = b;
    const bb = a.createBuffer(1, len, a.sampleRate), bd = bb.getChannelData(0);
    for (let i = 0; i < len; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = last * 3.5; }
    this.brown = bb;
    // eco curto para tiros
    this.echo = a.createDelay(1); this.echo.delayTime.value = .19; const fb = a.createGain(); fb.gain.value = .28; const ef = a.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 1400;
    this.echo.connect(ef); ef.connect(fb); fb.connect(this.echo); ef.connect(this.comp); this.echoIn = a.createGain(); this.echoIn.gain.value = .35; this.echoIn.connect(this.echo);
    // ambiente: vento + zumbido
    const w = a.createBufferSource(); w.buffer = bb; w.loop = true; const wf = a.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 420;
    const lfo = a.createOscillator(); lfo.frequency.value = .07; const lg = a.createGain(); lg.gain.value = 260; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
    this.windG = a.createGain(); this.windG.gain.value = .5; w.connect(wf); wf.connect(this.windG); this.windG.connect(this.amb); w.start();
    this.droneG = a.createGain(); this.droneG.gain.value = 0; this.droneG.connect(this.amb);
    for (const f of [55, 82.4, 110.7]) { const o = a.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = a.createGain(); g.gain.value = .18; const l = a.createOscillator(); l.frequency.value = .05 + Math.random() * .1; const lg2 = a.createGain(); lg2.gain.value = .12; l.connect(lg2); lg2.connect(g.gain); l.start(); o.connect(g); g.connect(this.droneG); o.start(); }
    // chuva (Etapa 4): ruído filtrado, ligado pelo tempo da incursão
    const rn = a.createBufferSource(); rn.buffer = this.nb; rn.loop = true; const rf = a.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 2600; rf.Q.value = .4;
    this.rainG = a.createGain(); this.rainG.gain.value = this.wxRain || 0; rn.connect(rf); rf.connect(this.rainG); this.rainG.connect(this.amb); rn.start();
    this.humG = a.createGain(); this.humG.gain.value = 0; this.humG.connect(this.amb);
    const hum = a.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 50; const hf = a.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 180; hum.connect(hf); hf.connect(this.humG); hum.start();
    this.setAmb(this.ambMode || 'menu');
  },
  setMute(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : this.vol, this.a.currentTime, .05); },
  setAmb(mode) {
    this.ambMode = mode; if (!this.a) return; const t = this.a.currentTime;
    const v = { menu: [.35, .25, 0], base: [.08, 0, .05], yard: [.4, .06, 0], raid: [.55, .22, 0], night: [.45, .4, 0], off: [0, 0, 0] }[mode] || [0, 0, 0];
    this.amb.gain.setTargetAtTime(this.musicVol, t, .5);
    this.windG.gain.setTargetAtTime(v[0] * (this.wxWind || 1), t, 1.2); this.droneG.gain.setTargetAtTime(v[1], t, 2); this.humG.gain.setTargetAtTime(v[2], t, 1);
  },
  // tempo da incursão: chuva (0 = sem) e multiplicador do vento
  setWeather(rain, wind = 1) { this.wxRain = rain; this.wxWind = wind; if (!this.a) return; this.rainG.gain.setTargetAtTime(rain, this.a.currentTime, 1.5); this.setAmb(this.ambMode); },
  // zumbido do gerador no bunker (0 = desligado)
  setHum(v) { if (this.humG) this.humG.gain.setTargetAtTime(v, this.a.currentTime, .5); },
  out(pan) { if (!pan) return this.sfx; const p = this.a.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); p.connect(this.sfx); return p; },
  noise(dur, f, q, vol, type = 'bandpass', t0 = 0, pan = 0, slideTo = 0, echo = 0) {
    const a = this.a, t = a.currentTime + t0, s = a.createBufferSource(); s.buffer = this.nb;
    const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (slideTo) fl.frequency.exponentialRampToValueAtTime(slideTo, t + dur); fl.Q.value = q;
    const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.out(pan)); if (echo) { const eg = a.createGain(); eg.gain.value = echo; g.connect(eg); eg.connect(this.echoIn); }
    s.start(t, Math.random() * 1.5); s.stop(t + dur + .05);
  },
  tone(f, dur, type = 'sine', vol = .2, slide = 0, t0 = 0, pan = 0, attack = .005) {
    const a = this.a, t = a.currentTime + t0, o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    const g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(this.out(pan)); o.start(t); o.stop(t + dur + .05);
  },
  play(n, v = 1, pan = 0) {
    if (!this.a || this.muted || v < .02) return;
    const N = (...a) => this.noise(...a), O = (...a) => this.tone(...a);
    switch (n) {
      case 'pistol': N(.16, 1800, .7, .7 * v, 'bandpass', 0, pan, 500, .5); O(140, .12, 'triangle', .5 * v, 50, 0, pan); break;
      case 'rifle': N(.22, 1300, .6, .9 * v, 'bandpass', 0, pan, 300, .7); O(110, .16, 'triangle', .6 * v, 40, 0, pan); N(.05, 4000, 1, .3 * v, 'highpass', 0, pan); break;
      case 'smg': N(.12, 2000, .7, .6 * v, 'bandpass', 0, pan, 600, .4); O(160, .08, 'triangle', .35 * v, 70, 0, pan); break;
      case 'shotgun': N(.35, 900, .5, 1 * v, 'lowpass', 0, pan, 200, .8); O(80, .25, 'triangle', .7 * v, 35, 0, pan); break;
      case 'sniper': N(.45, 1000, .5, 1 * v, 'bandpass', 0, pan, 150, 1); O(70, .4, 'triangle', .8 * v, 30, 0, pan); break;
      case 'drip': O(1400 + Math.random() * 700, .08, 'sine', .14 * v, 700, 0, pan, .002); break;
      case 'pour': for (let i = 0; i < 6; i++) N(.18, 500 + i * 40, 3, .18 * v, 'bandpass', i * .15, pan); O(180, .9, 'sine', .05 * v, 260, 0, pan, .1); break;
      case 'shovel': N(.14, 700, 1.2, .5 * v, 'bandpass', 0, pan, 300); N(.2, 1800, 2, .15 * v, 'highpass', .08, pan); break;
      case 'match': N(.08, 3200, 1.5, .4 * v, 'highpass', 0, pan); N(.5, 900, .6, .12 * v, 'lowpass', .07, pan); break;
      case 'meow': O(620, .14, 'triangle', .1 * v, 900, 0, pan, .03); O(900, .3, 'triangle', .1 * v, 480, .12, pan, .02); break;
      case 'engine': for (let i = 0; i < 10; i++) O(48 + i * 5, .16, 'sawtooth', .16 * v * (1 - i / 14), 40 + i * 6, i * .12, pan, .01); N(1.4, 220, .8, .25 * v, 'lowpass', 0, pan); break;
      case 'click': O(1800, .03, 'square', .12 * v, 0, 0, pan); break;
      case 'reload': O(900, .04, 'square', .12 * v, 400, 0, pan); O(700, .05, 'square', .12 * v, 300, .25, pan); N(.06, 3000, 2, .15 * v, 'bandpass', .3, pan); break;
      case 'chamber': N(.05, 2500, 3, .2 * v, 'bandpass', 0, pan); O(500, .05, 'square', .1 * v, 250, .07, pan); break;
      case 'step': N(.06, 700 + Math.random() * 300, 1.2, .12 * v, 'bandpass', 0, pan); break;
      case 'stepwood': N(.07, 350 + Math.random() * 100, 2, .18 * v, 'bandpass', 0, pan); O(120, .06, 'sine', .08 * v, 90, 0, pan); break;
      case 'stephard': N(.05, 1500 + Math.random() * 400, 1.5, .1 * v, 'bandpass', 0, pan); break;
      case 'hit': N(.12, 300, 1, .5 * v, 'lowpass', 0, pan); O(90, .1, 'sine', .3 * v, 50, 0, pan); break;
      case 'ric': O(2200, .18, 'sine', .08 * v, 900, 0, pan); N(.05, 3000, 2, .15 * v, 'bandpass', 0, pan); break;
      case 'hurt': N(.25, 500, 2, .4 * v, 'bandpass', 0, pan, 250); O(160, .2, 'sawtooth', .12 * v, 90, 0, pan); break;
      case 'gray': O(1300, .14, 'sine', .14 * v, 2600, 0, pan, .02); O(1500, .12, 'sine', .1 * v, 2900, .16, pan, .02); O(700, .3, 'triangle', .05 * v, 1400, .05, pan); break;
      case 'grayalert': for (let i = 0; i < 4; i++) O(1800 + i * 300, .07, 'sine', .14 * v, 900, i * .07, pan, .01); break;
      case 'graydie': O(1800, .6, 'sine', .18 * v, 200, 0, pan, .01); O(2400, .5, 'triangle', .07 * v, 300, .05, pan); N(.3, 2000, 4, .1 * v, 'bandpass', 0, pan, 500); break;
      case 'psi': O(300, .7, 'sine', .18 * v, 1200, 0, pan, .1); O(303, .7, 'sine', .18 * v, 1190, 0, pan, .1); break;
      case 'psihit': O(80, .5, 'sawtooth', .25 * v, 40, 0, pan); O(1200, .4, 'sine', .15 * v, 300, 0, pan); break;
      case 'blink': O(3000, .25, 'sine', .12 * v, 200, 0, pan); N(.2, 6000, 2, .12 * v, 'highpass', 0, pan); break;
      case 'swing': N(.15, 1200, 1, .25 * v, 'bandpass', 0, pan, 400); break;
      case 'search': N(.18, 2500, .8, .08 * v, 'bandpass', 0, pan); N(.14, 1200, 1, .06 * v, 'bandpass', .12, pan); break;
      case 'pickup': O(520, .06, 'triangle', .15 * v); O(780, .08, 'triangle', .13 * v, 0, .05); break;
      case 'drop': N(.1, 400, 1, .2 * v, 'lowpass'); break;
      case 'ui': O(660, .04, 'triangle', .1 * v); break;
      case 'deny': O(220, .12, 'square', .1 * v); O(180, .15, 'square', .08 * v, 0, .08); break;
      case 'coins': for (let i = 0; i < 3; i++) O(1800 + i * 400, .08, 'triangle', .1 * v, 0, i * .05); break;
      case 'craft': for (let i = 0; i < 3; i++) { N(.06, 2600, 4, .25 * v, 'bandpass', i * .14); O(900, .05, 'square', .06 * v, 600, i * .14); } break;
      case 'heal': N(.35, 3000, 1, .1 * v, 'bandpass', 0, 0, 1500); O(440, .25, 'sine', .08 * v, 660, .1); break;
      case 'eat': for (let i = 0; i < 3; i++) N(.07, 700, 2, .2 * v, 'bandpass', i * .13); break;
      case 'drink': for (let i = 0; i < 4; i++) O(300 + Math.random() * 80, .08, 'sine', .12 * v, 200, i * .11); break;
      case 'door': O(180, .35, 'sawtooth', .05 * v, 120, 0, pan); N(.3, 600, 3, .1 * v, 'bandpass', 0, pan); break;
      case 'level': [523, 659, 784, 1047].forEach((f, i) => O(f, .3, 'triangle', .14 * v, 0, i * .09)); break;
      case 'quest': [392, 523, 659].forEach((f, i) => O(f, .35, 'triangle', .14 * v, 0, i * .12)); break;
      case 'beep': O(1000, .1, 'square', .07 * v); break;
      case 'extract': [440, 554, 659, 880].forEach((f, i) => O(f, .4, 'sine', .15 * v, 0, i * .12)); break;
      case 'death': O(200, 1.6, 'sawtooth', .2 * v, 40); N(1.5, 300, 1, .3 * v, 'lowpass', 0, 0, 80); break;
      case 'heart': O(55, .12, 'sine', .5 * v, 40); O(50, .12, 'sine', .4 * v, 38, .18); break;
      case 'radio': N(.35, 2200, 1.5, .06 * v, 'bandpass'); O(1400, .04, 'square', .03 * v, 0, .1); break;
      case 'gen': O(60, .5, 'sawtooth', .1 * v, 120); N(.6, 200, 1, .2 * v, 'lowpass'); break;
      case 'throw': N(.2, 900, 1, .2 * v, 'bandpass', 0, pan, 300); break;
      case 'boom': N(1.2, 200, .7, 1.2 * v, 'lowpass', 0, pan, 50, 1); O(50, .8, 'sine', .9 * v, 25, 0, pan); break;
      case 'stepsnow': N(.09, 1100 + Math.random() * 300, 1.5, .16 * v, 'bandpass', 0, pan); N(.05, 3200, 2, .06 * v, 'bandpass', .03, pan); break;
      case 'howl': O(330, .6, 'sine', .11 * v, 540, 0, pan, .2); O(540, 1.5, 'sine', .11 * v, 360, .55, pan, .05); O(545, 1.4, 'sine', .05 * v, 362, .6, pan, .05); break;
      case 'growl': N(.5, 180, 3, .35 * v, 'bandpass', 0, pan); O(70, .5, 'sawtooth', .08 * v, 58, 0, pan, .05); break;
      case 'bark': for (let i = 0; i < 2; i++) { N(.08, 750, 2, .4 * v, 'bandpass', i * .22, pan); O(320, .1, 'square', .07 * v, 180, i * .22, pan); } break;
      case 'grunt': O(95, .28, 'sawtooth', .16 * v, 62, 0, pan, .02); N(.25, 320, 2, .25 * v, 'bandpass', 0, pan); break;
      case 'snort': N(.18, 900, 1, .2 * v, 'bandpass', 0, pan, 400); break;
      case 'yelp': O(900, .22, 'triangle', .12 * v, 380, 0, pan, .01); break;
      case 'siren': for (let i = 0; i < 3; i++) { O(380, .9, 'sawtooth', .05 * v, 820, i * 1.8, 0, .3); O(820, .9, 'sawtooth', .05 * v, 380, i * 1.8 + .9, 0, .05); } break;
      case 'storm': N(3, 120, .7, .9 * v, 'lowpass', 0, 0, 50); O(55, 3, 'sawtooth', .18 * v, 32, 0, 0, .3); O(300, 2.6, 'sine', .12 * v, 1400, .2, 0, .4); O(306, 2.6, 'sine', .12 * v, 1380, .2, 0, .4); break;
    }
  },
};
