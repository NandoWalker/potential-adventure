'use strict';
// ============ ZONA CINZA — a zona viva (Etapa 4A) ============
// Estações (ano de 28 dias), tempo de cada incursão, condições anunciadas no UAZ (ninho ativo, comboio, tempestade psíquica,
// nevasca), animais e caça, bilhetes com esconderijos, salas trancadas, pontos quentes, corpos de quem entrou antes e pegadas.
// Tudo isso só existe na zona: o abrigo continua sendo preparo e conforto.

const SEASON_DAYS = 7;
const SEASONS = [
  { k: 'outono', n: 'Outono', t: 4, a: 4 },
  { k: 'inverno', n: 'Inverno', t: -12, a: 5 },
  { k: 'primavera', n: 'Primavera', t: 7, a: 5 },
  { k: 'verao', n: 'Verão', t: 17, a: 6 },
];
// dt: soma ao ar; wind: tira da sensação ao ar livre; cone: alcance da sua vista; sight: vista deles; step: ruído dos seus passos;
// hear: audição deles; wet: chuva molhando a roupa (por s, ao ar livre); fog: névoa na tela; drops: partículas
const WX = {
  limpo: { n: 'Céu limpo', d: 'Boa visibilidade para os dois lados.', dt: 0, wind: 0, cone: 1, sight: 1, step: 1, hear: 1 },
  chuva: { n: 'Chuva', d: 'Molha a roupa ao ar livre (a capa protege) e abafa os passos.', dt: -1, wind: 0, cone: .9, sight: .9, step: .7, hear: .85, wet: .18, rain: .22, drops: 170 },
  neve: { n: 'Neve', d: 'Pegadas ficam marcadas: as suas e as deles.', dt: -3, wind: 0, cone: .9, sight: .9, step: .9, hear: .9, drops: 120 },
  neblina: { n: 'Neblina', d: 'Você e eles enxergam bem menos.', dt: 0, wind: 0, cone: .55, sight: .6, step: 1, hear: 1, fog: .62 },
  vento: { n: 'Vento forte', d: 'Esfria bastante ao ar livre e cobre os seus passos.', dt: 0, wind: 7, cone: 1, sight: 1, step: .85, hear: .8, drops: 40 },
  nevasca: { n: 'Nevasca', d: 'Frio e vento extremos, quase sem visibilidade. Passos abafados.', dt: -6, wind: 9, cone: .5, sight: .55, step: .6, hear: .6, fog: .45, drops: 280 },
};
const WX_W = {
  outono: [['limpo', .35], ['chuva', .3], ['neblina', .2], ['vento', .15]],
  inverno: [['limpo', .35], ['neve', .35], ['neblina', .1], ['vento', .2]],
  primavera: [['limpo', .4], ['chuva', .3], ['neblina', .2], ['vento', .1]],
  verao: [['limpo', .6], ['chuva', .2], ['neblina', .1], ['vento', .1]],
};
const CONDS = {
  ninho: { n: 'Ninho ativo', col: '#c79bff', d: 'As colmeias acordaram: o dobro de cinzentos em volta delas e o dobro de saque alienígena dentro.' },
  comboio: { n: 'Comboio abandonado', col: '#e0b050', d: 'Caminhões do cordão parados na estrada principal: caixas militares, soldados mortos e cinzentos rondando.' },
  tempestade: { n: 'Tempestade psíquica', col: '#b48cff', d: 'Ondas a cada 4–5 min, com aviso de 45 s pelo rádio. Fora de um teto, a mente arrebenta. Depois de cada onda caem cristais psíquicos.' },
  nevasca: { n: 'Nevasca', col: '#cfe6ff', d: 'Frio e vento extremos, quase sem visibilidade. Ninguém enxerga ninguém.' },
};
const COND_ORDER = [['ninho', .14], ['comboio', .1], ['tempestade', .1]];
// esconderijos: x, y em tiles; t: cova, tijolo, poço; h: o que o bilhete diz
const STASH = {
  lesnoye: [
    { x: 36, y: 15, t: 'poco', n: 'Poço velho', h: 'Desci a lata no poço atrás das isbás do norte. A corda aguenta, eu não.' },
    { x: 19, y: 51, t: 'cova', n: 'Cova rasa', h: 'Enterrei o resto da munição a leste do posto militar, do outro lado da estrada, entre as árvores.' },
    { x: 46, y: 7, t: 'tijolo', n: 'Tijolo solto', h: 'Atrás do soviete, um tijolo solto na parede norte. O dinheiro do presidente nunca chegou ao banco.' },
    { x: 75, y: 40, t: 'cova', n: 'Cova rasa', h: 'Cova rasa a oeste do celeiro do kolkhoz, marcada com uma estaca.' },
    { x: 50, y: 69, t: 'tijolo', n: 'Tijolo solto', h: 'Na parede norte da estação, perto da porta de trás, um tijolo sai com a mão.' },
    { x: 25, y: 10, t: 'cova', n: 'Cova rasa', h: 'Na beira do pântano, onde a trilha de terra do norte acaba. Debaixo de um tronco podre.' },
  ],
  vostok: [
    { x: 16, y: 45, t: 'tijolo', n: 'Tijolo solto', h: 'Tijolo solto na parede oeste do Instituto, à altura da cintura. Deixei lá o que tirei do laboratório.' },
    { x: 60, y: 63, t: 'cova', n: 'Cova rasa', h: 'No parque, ao norte do lago. Enterrei debaixo das folhas e fui embora sem olhar.' },
    { x: 118, y: 27, t: 'tijolo', n: 'Tijolo solto', h: 'Atrás da terceira garagem, no muro dos fundos. O Gena não vai voltar para buscar.' },
    { x: 84, y: 36, t: 'tijolo', n: 'Tijolo solto', h: 'Na parede norte da fábrica, perto do portão pequeno. Dois tijolos para a direita.' },
    { x: 37, y: 95, t: 'cova', n: 'Cova rasa', h: 'Atrás do posto sul, do lado oeste, junto à cerca de concreto.' },
    { x: 30, y: 32, t: 'poco', n: 'Poço seco', h: 'No poço seco entre os prédios do oeste e a avenida. Amarrei a bolsa no terceiro degrau.' },
  ],
};
const NOTES = [
  'Dia 12. O sargento jura que eles não entram em casa de madeira. Ontem vi um sumir no meio da rua e aparecer atrás do Kolya.',
  'Se o rádio chiar sem motivo, corra para dentro de qualquer coisa com teto. Lá fora a cabeça arrebenta. — P.',
  'Os lobos voltaram para perto do kolkhoz. À noite não atire perto do celeiro: o tiro chama a matilha inteira.',
  'Troquei meia garrafa de samogon por três pentes com o Tolik. Os pentes estavam vazios. O samogon também.',
  'Na neve dá para ver as pegadas deles: três dedos, passo curto. Se as suas estão na neve, eles também veem.',
  'Mãe, se esta carta chegar, diga ao Misha que o rádio dele ainda funciona. Eu escuto vozes nele à noite. — Andrei, posto 4',
  'Ninho perto da estação. Brilha roxo de noite. Contei seis em volta. Nenhum cristal vale isso.',
  'O caminhão do cordão atolou na mata ao sul do kolkhoz. Levaram os feridos e deixaram as caixas.',
  'A chave do armazém do kolkhoz ficou com o agrônomo. O agrônomo ficou no poço.',
  'O javali não morre com pistola. Suba em alguma coisa e espere ele cansar.',
  'Fogo espanta os cães. Não espanta os cinzentos: eles gostam de olhar o fogo.',
  'Quem desceu ao porão do Instituto não subiu para contar. Eu não vou descer.',
];
// pontos quentes: saque raro, mais cinzentos; às vezes alguém chegou antes
const HOT = {
  lesnoye: [
    { id: 'caminhao', n: 'Caminhão do cordão', x: 88, y: 64, clear: [84, 61, 93, 68], build(Wd, tab) { Wd.vehicle(88 * T, 64 * T, 'truck', '#4b5a3c', 0); Wd.cont(85 * T, 66 * T + 22, 'militar', { table: tab }); Wd.cont(91 * T, 66 * T + 22, 'militar', { table: tab }); Wd.cont(86 * T, 61 * T + 20, 'soldado'); } },
    { id: 'escuta', n: 'Posto de escuta', x: 6, y: 26, clear: [3, 23, 10, 29], build(Wd, tab) {
      Wd.building({ x: 4, y: 24, w: 5, h: 4, mat: WM.CONC, roof: 'flat', doors: [['E', 2]], floor: G.FCONC, win: .3, kind: 'military', name: 'Posto de escuta' });
      Wd.cont(5 * T + 16, 25 * T + 29, 'eletronica', { table: tab }); Wd.cont(7 * T + 16, 25 * T + 29, 'militar', { table: tab }); Wd.prop(9 * T + 10, 23 * T + 30, 'pole', { cw: 6, ch: 6 });
    } },
  ],
  vostok: [
    { id: 'farmacia', n: 'Farmácia do térreo', x: 21, y: 64, build(Wd, tab) { for (let i = 0; i < 2; i++) { const s = ZN.freeSpot(Wd, 19, 24, 62, 63); if (s) Wd.cont(s[0], s[1], 'medico', { table: tab === 'vazio' ? 'vazio' : 'medico', kk: tab === 'vazio' ? null : [3, 5], name: 'Armário da farmácia' }); } } },
    { id: 'arsenal', n: 'Arsenal da milícia', x: 113, y: 46, build(Wd, tab) { for (let i = 0; i < 2; i++) { const s = ZN.freeSpot(Wd, 111, 115, 45, 46); if (s) Wd.cont(s[0], s[1], 'militar', { table: tab }); } } },
  ],
};
// animais: aparência (vista de lado, virada para a direita)
const ANIM_LOOK = {
  lobo: { w: 30, h: 18, x0: 7, len: 15, bh: 6, leg: 6, col: ['#5d5a53', '#77736a', '#9a958a', '#3f3d38'], hw: 6, hh: 5, sn: 3, tail: 'bushy' },
  cao: { w: 26, h: 16, x0: 6, len: 13, bh: 5, leg: 5, col: ['#5a4632', '#755c42', '#8f7354', '#3a2e22'], hw: 5, hh: 4, sn: 2, tail: 'up' },
  javali: { w: 32, h: 18, x0: 5, len: 18, bh: 8, leg: 4, col: ['#3a312b', '#4c4038', '#5e5046', '#241e1a'], hw: 6, hh: 6, sn: 3, tail: 'thin', tusk: 1, mane: 1 },
  cervo: { w: 30, h: 29, x0: 6, len: 15, bh: 7, leg: 9, col: ['#7a5636', '#94693f', '#b08452', '#4e3824'], hw: 5, hh: 4, sn: 2, tail: 'white', neck: 7, antler: 1 },
};
function animalSpr(kind, fr) {
  const key = 'an' + kind + fr; if (ART[key]) return ART[key];
  const D = ANIM_LOOK[kind], { c, x } = mk(D.w, D.h), b = (col, a, bb, w, h) => { x.fillStyle = col; x.fillRect(a, bb, w, h); };
  const [C0, C1, C2, Cd] = D.col, foot = D.h - 1, top = foot - D.leg - D.bh + 1, x1 = D.x0 + D.len;
  const sw = fr ? [2, 1, -2, -1][(fr - 1) % 4] : 0;
  // pernas: as de trás (mais escuras) e as da frente
  const leg = (lx, s, col) => { const half = Math.ceil(D.leg / 2); b(col, lx, foot - D.leg + 1, 2, half); b(col, lx + s, foot - D.leg + 1 + half, 2, D.leg - half); b('#1d1a16', lx + s, foot, 2, 1); };
  leg(D.x0 + 2, sw, Cd); leg(x1 - 4, -sw, Cd); leg(D.x0, -sw, C0); leg(x1 - 2, sw, C0);
  // cauda
  if (D.tail === 'bushy') { b(C0, D.x0 - 4, top + 1, 4, 3); b(C1, D.x0 - 6, top + 3, 3, 3); b(C2, D.x0 - 7, top + 5, 2, 2); }
  else if (D.tail === 'up') { b(C0, D.x0 - 2, top - 3, 2, 4); b(C1, D.x0 - 3, top - 4, 2, 2); }
  else if (D.tail === 'thin') { b(Cd, D.x0 - 2, top + 1, 2, 1); b(Cd, D.x0 - 3, top + 2, 1, 2); }
  else if (D.tail === 'white') { b('#e8e2d0', D.x0 - 1, top, 2, 3); }
  // corpo
  b(C1, D.x0, top, D.len, D.bh); b(C0, D.x0, top + D.bh - 2, D.len, 2); b(C2, D.x0 + 1, top, D.len - 3, 1);
  if (D.mane) b(Cd, D.x0 + 3, top - 1, D.len - 5, 2);
  if (kind === 'lobo') b(C2, D.x0 + 2, top + D.bh - 2, D.len - 5, 1);
  if (kind === 'cervo') b('#e8e2d0', D.x0, top + 1, 2, 3);
  // pescoço e cabeça
  let hx = x1 - 2, hy = top - 2;
  if (D.neck) { b(C1, x1 - 3, top - D.neck + 1, 3, D.neck); hx = x1 - 2; hy = top - D.neck - 2; }
  b(C1, hx, hy, D.hw, D.hh); b(C2, hx + 1, hy, D.hw - 2, 1); b(C0, hx, hy + D.hh - 1, D.hw, 1);
  b(kind === 'javali' ? '#5e5046' : C0, hx + D.hw, hy + D.hh - 2 - (kind === 'javali' ? 1 : 0), D.sn, kind === 'javali' ? 3 : 2);
  b('#141210', hx + D.hw + D.sn - 1, hy + D.hh - 2 - (kind === 'javali' ? 1 : 0), 1, 1);
  b('#141210', hx + D.hw - 2, hy + 1, 1, 1);
  if (kind !== 'javali') { b(Cd, hx + 1, hy - 2, 2, 2); if (kind === 'cervo') b(Cd, hx - 1, hy - 1, 2, 2); } else b(Cd, hx, hy - 1, 2, 2);
  if (D.tusk) b('#e8e2d0', hx + D.hw + 1, hy + D.hh, 1, 1);
  if (D.antler) { const ac = '#c9b48a'; b(ac, hx + 1, hy - 6, 1, 5); b(ac, hx - 2, hy - 7, 3, 1); b(ac, hx + 1, hy - 8, 1, 2); b(ac, hx + 3, hy - 6, 1, 5); b(ac, hx + 4, hy - 8, 2, 1); b(ac, hx + 2, hy - 4, 3, 1); }
  outline(c, '#11130f');
  return ART[key] = c;
}
// corpo humano deitado (soldados e batedores mortos)
function lyingHuman(L, flip, seed) {
  const key = 'lh' + humanSig(L) + (flip ? 1 : 0) + (seed % 3); if (ART[key]) return ART[key];
  const F = humanFrame(L, 3, 2, false), { c, x } = mk(36, 30);
  x.fillStyle = 'rgba(70,16,12,.75)'; x.beginPath(); x.ellipse(18 + (seed % 3) * 2 - 2, 18, 13, 5, 0, 0, TAU); x.fill();
  x.save(); x.translate(flip ? 32 : 4, 15); x.rotate(flip ? -Math.PI / 2 : Math.PI / 2); if (flip) x.scale(1, -1); x.drawImage(F.c, -F.ox, -F.oy); x.restore();
  return ART[key] = { c, ax: 18, ay: 22 };
}

const ZN = {
  wxP: null, trackT: 0,
  // ---------- calendário ----------
  yday(c = S.clock) { return Math.floor((c - (S.yr0 || 0)) / 1440); },
  seasonAt(c = S.clock) { const d = Math.max(0, this.yday(c)), i = Math.floor(d / SEASON_DAYS) % 4; return { ...SEASONS[i], i, day: d % SEASON_DAYS + 1, year: Math.floor(d / (SEASON_DAYS * 4)) + 1 }; },
  seasonLabel(c = S.clock) { const s = this.seasonAt(c); return `${s.n}, dia ${s.day}/${SEASON_DAYS}`; },
  // ar livre, sem o tempo do dia: média da estação + ciclo do dia; a troca de estação é gradual (1,5 dia)
  air(c = S.clock) {
    const d = Math.max(0, (c - (S.yr0 || 0)) / 1440), i = Math.floor(d / SEASON_DAYS) % 4, cur = SEASONS[i], prev = SEASONS[(i + 3) % 4], f = d >= SEASON_DAYS ? clamp((d % SEASON_DAYS) / 1.5, 0, 1) : 1;
    return lerp(prev.t, cur.t, f) + lerp(prev.a, cur.a, f) * Math.cos((SV.hour(c) - 14) / 24 * TAU);
  },
  airNow(inside) { const R = RAID; return SV.air(S.clock, inside) + (R.wx ? R.wx.dt : 0); },
  // ---------- tempo e condições (janelas de 4 h, iguais para quem consultar) ----------
  seed() { return S.wseed || 1; },
  win(c) { return Math.floor(c / 240); },
  mapIx(m) { return m === 'vostok' ? 2 : 1; },
  blizzard(c) { const w = this.win(c); return this.seasonAt(w * 240 + 120).k === 'inverno' && hash2(w, 3, this.seed() + 7) < .2; },
  condAt(map, c = S.clock) {
    if (this.blizzard(c)) return 'nevasca';
    const w = this.win(c), r = hash2(w, this.mapIx(map) * 7 + 1, this.seed() + 11); let acc = 0;
    for (const [k, p] of COND_ORDER) { acc += p; if (r < acc) return k; }
    return null;
  },
  wxAt(c = S.clock) {
    if (this.blizzard(c)) return 'nevasca';
    const w = this.win(c), r = hash2(w, 5, this.seed() + 29), L = WX_W[this.seasonAt(w * 240 + 120).k]; let acc = 0;
    for (const [k, p] of L) { acc += p; if (r < acc) return k; }
    return L[0][0];
  },
  forecast(map, from, n = 7) { const w0 = this.win(from); return Array.from({ length: n }, (_, i) => { const w = w0 + i, c = w * 240; return { w, c, cond: this.condAt(map, c), wx: this.wxAt(c) }; }); },
  // espera até chegar dentro da janela w (0 se já cai nela)
  waitWin(w, trip) { const st = w * 240, arr = S.clock + trip; if (arr >= st && arr < st + 240) return 0; return Math.max(0, st + 10 - arr); },
  uazHTML(map, arr, trip, when) {
    const se = this.seasonAt(arr), cond = this.condAt(map, arr), wx = WX[this.wxAt(arr)], air = SV.air(arr) + wx.dt, C = cond && CONDS[cond];
    let h = `<h3>Zona · ${se.n}, dia ${se.day} de ${SEASON_DAYS}</h3><p style="font-size:12.5px">Na chegada: <b>${wx.n}</b>, ${Math.round(air)} °C${wx.wind ? ` (sensação de ${Math.round(air - wx.wind)} °C ao vento)` : ''}${C ? ` · <b style="color:${C.col}">${C.n}</b>` : ''}. <span class="mut">${wx.d}</span></p>`;
    if (C) h += `<p style="font-size:12px;color:${C.col}">${C.d} Condição especial: +1 item por contêiner, +${cond === 'tempestade' ? 40 : 25}% de XP, kit de saqueador bloqueado.</p>`;
    if (se.k === 'inverno') h += '<p class="mut" style="font-size:12px">Inverno: neve marca pegadas (as suas e as deles), rios congelados viram caminho e o frio morde em 10–15 min sem roupa de inverno.</p>';
    const L = this.forecast(map, S.clock + trip, 7), aw = this.win(arr);
    h += `<table class="fc"><tr><th>Chegada</th><th>Tempo</th><th>Condição</th><th></th></tr>${L.map(f => {
      const a = f.c, b = f.c + 240, k = CONDS[f.cond], on = f.w === aw, night = SV.isNight(a + 60) && SV.isNight(b - 60);
      return `<tr class="${on ? 'on' : ''}"><td>Dia ${SV.day(a)} · ${SV.hhmm(a)}–${SV.hhmm(b)}${night ? ' <span class="mut">· noite</span>' : ''}</td><td>${WX[f.wx].n}</td><td>${k ? `<b style="color:${k.col}">${k.n}</b>` : '<span class="mut">—</span>'}</td><td>${on ? '<span class="mut">escolhida</span>' : `<button data-act="rwhen:w:${f.w}">Chegar nesta</button>`}</td></tr>`;
    }).join('')}</table><p class="mut" style="font-size:11.5px">A previsão é por janelas de 4 h. Condições especiais valem para o mapa escolhido; o tempo vale para a região toda.</p>`;
    return h;
  },
  // ---------- início da incursão ----------
  begin(R, map, o = {}) {
    const c = S.clock;
    R.cond = o.cond !== undefined ? o.cond : this.condAt(map, c); R.wxk = o.wx || this.wxAt(c); R.wx = WX[R.wxk];
    R.season = WSEASON = o.season || this.seasonAt(c).k; R.condMul = R.cond ? (R.cond === 'tempestade' ? 1.4 : 1.25) : 1;
    R.tracks = []; R.fauna = []; R.stashes = {}; R.stashT = 0; R.hunted = 0; R.dtLast = .016;
    R.storm = R.cond === 'tempestade' ? { next: 90, st: 'calm', t: 0 } : null;
    this.wxP = null; this.trackT = 2; this.rastroT = 1;
    return { cond: R.cond, season: R.season };
  },
  // chamado pelos mapas antes do finalize(): inverno, corpos, pontos quentes e a condição do mapa
  decorate(Wd, map, o = {}) {
    Wd.hot = []; Wd.convoy = null;
    if ((o.season || Wd.season) === 'inverno') for (let i = 0; i < Wd.g.length; i++) if (Wd.g[i] === G.WATER) Wd.g[i] = G.ICE;
    for (const h of HOT[map] || []) {
      const tab = chance(.25) ? 'vazio' : 'quente';
      if (h.clear) this.clearTrees(Wd, ...h.clear);
      h.build(Wd, tab); Wd.hot.push({ id: h.id, n: h.n, x: h.x * T + 16, y: h.y * T + 16, empty: tab === 'vazio' });
      if (!Wd.zones.some(z => z.id === h.id)) Wd.zone(h.id, h.n, h.x - 3, h.y - 3, 7, 7);
    }
    if (o.cond === 'comboio') Wd.convoy = this.convoy(Wd, map);
    if (o.cond === 'ninho') for (const c of Wd.conts) if (c.kind === 'colmeia') {
      c.kk = [3, 6]; c.obj.glow = g => { g.globalAlpha = .26 + .14 * Math.sin(performance.now() / 260); g.fillStyle = '#c79bff'; g.beginPath(); g.arc(c.x, c.y - 6, 48, 0, TAU); g.fill(); g.globalAlpha = 1; };
    }
    // corpos de quem entrou antes: soldados do cordão e batedores, com o que sobrou do equipamento
    let i = 0;
    for (const c of Wd.conts) {
      if (c.kind === 'corpo') { const k = c.fixed && c.fixed.some(f => f[0] === 'dogtag') ? 'soldado' : chance(.6) ? 'stalker' : 'soldado'; c.kind = k; c.table = k; c.name = CONT_KIND[k].n; }
      if (c.kind !== 'soldado' && c.kind !== 'stalker') continue;
      const sol = c.kind === 'soldado', L = sol ? { jacket: '#4b5a3c', pants: '#3f4a33', helm: chance(.5) ? 'helm_army' : null, armor: chance(.4), pack: null } : { jacket: pick(['#5a4a3a', '#4a4a40', '#3d4a5b', '#6a6455']), pants: '#3b3f31', hat: pick(['gorro', 'ushanka', null]), pack: chance(.6) ? 'small' : null };
      c.obj.spr = lyingHuman(L, (i++ + Wd.seed) % 2 === 1, i * 7 + Wd.seed);
    }
  },
  // corpos de soldados e batedores: arma gasta com meio pente, colete rasgado, plaqueta
  bodyGear(R, c) {
    if (c.kind !== 'soldado' && c.kind !== 'stalker') return; const sol = c.kind === 'soldado', drop = it => { if (!gridAdd(c.grid, it)) R.ground.push({ x: c.x + rnd(-16, 16), y: c.y + rnd(10, 18), it }); };
    if (chance(.55)) { const it = mkItem(pick(sol ? ['ak74', 'akm', 'makarov', 'aps'] : ['izh81', 'mosin', 'makarov', 'tokarev', 'sks']), 1, true); it.dmax = rint(55, 80); it.dur = rint(15, 45); const h = GUN.holder(it); if (h) h.o.rd = GUN.lootQ().repeat(Math.max(1, Math.floor(h.cap / 2))); drop(it); }
    if (sol && chance(.35)) { const a = mkItem(chance(.7) ? 'v6b2' : 'ssh68', 1, true); a.dur = Math.max(1, Math.round(I[a.k].ar.dur * rnd(.1, .35))); drop(a); }
    if (sol && chance(.7)) addMany(c.grid, 'dogtag', 1, true);
  },
  convoy(Wd, map) {
    const C = map === 'lesnoye' ? { y: 45.6, xs: [68, 75], btr: 81, cy: 48.6, crates: [70, 73, 77], bodies: [[66, 50.2], [79, 50.2], [74, 50.6]] } : { y: 57.6, xs: [54, 61], btr: 68, cy: 55.4, crates: [56, 59, 63], bodies: [[52, 60.4], [66, 60.4], [58, 55.6]] };
    this.clearTrees(Wd, C.xs[0] - 3, Math.floor(C.y) - 3, C.btr + 3, Math.floor(C.y) + 5);
    for (const x of C.xs) Wd.vehicle(x * T, C.y * T, 'truck', '#4b5a3c', 0);
    Wd.vehicle(C.btr * T, C.y * T, 'btr', '#4b5a3c', 0);
    for (const x of C.crates) Wd.cont(x * T, C.cy * T + 12, 'militar', { table: chance(.5) ? 'militar' : 'quente', name: 'Caixa do comboio' });
    for (const [x, y] of C.bodies) Wd.cont(x * T, y * T, 'soldado');
    Wd.zone('comboio', 'Comboio abandonado', C.xs[0] - 3, Math.floor(C.y) - 2, C.btr - C.xs[0] + 6, 6);
    return { x: (C.xs[0] + C.btr) / 2 * T, y: C.y * T };
  },
  clearTrees(Wd, x0, y0, x1, y1) {
    const inR = o => o.x >= x0 * T - 6 && o.x <= (x1 + 1) * T + 6 && o.y >= y0 * T - 6 && o.y <= (y1 + 1) * T + 14, gone = new Set();
    Wd.objs = Wd.objs.filter(o => { if (o.tree && inR(o)) { if (o.col) gone.add(o.col); return false; } return true; });
    if (gone.size) Wd.cols = Wd.cols.filter(c => !gone.has(c));
  },
  // lugar livre encostado na parede norte de um cômodo (tiles x0..x1, y0..y1)
  freeSpot(Wd, x0, x1, y0, y1) {
    const L = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const k = Wd.idx(x, y); if (Wd.wall[k] || !Wd.wall[Wd.idx(x, y - 1)]) continue;
      const px = x * T + 16, py = y * T + 29;
      if (Wd.objs.some(o => !o.tree && Math.abs(o.x - px) < 22 && Math.abs(o.y - py) < 22)) continue;
      if ([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => Wd.wk[Wd.idx(x + a, y + b)] === 2 && Wd.wall[Wd.idx(x + a, y + b)])) continue;
      L.push([px, py]);
    }
    return L.length ? pick(L) : null;
  },
  // portas trancadas (wk 4): abrem com a chave, que gasta um uso
  lockDoor(Wd, [x, y], lock, name) {
    const k = Wd.idx(x, y); if (!Wd.wall[k]) Wd.wall[k] = Wd.wall[Wd.idx(x, y - 1)] || Wd.wall[Wd.idx(x - 1, y)] || WM.CONC;
    Wd.wk[k] = 4; Wd.locks.push({ tx: x, ty: y, lock, name, open: false });
  },
  nearDoor(R, P) {
    let best = null, bd = 46;
    for (const L of R.Wd.locks) { if (L.open) continue; const d = dist(P.x, P.y, L.tx * T + 16, L.ty * T + 20); if (d < bd) { bd = d; best = L; } }
    return best && { L: best, d: bd };
  },
  doorHint(L) {
    const f = findCarry(it => I[it.k].key === L.lock);
    return f ? `<b>E</b> Destrancar: ${L.name} · ${I[f.it.k].n} (${f.it.ch ?? I[f.it.k].ch} uso(s))` : ZB.hint(L.name, L.lock, 'porta');
  },
  useKey(lock) { // gasta um uso da chave e diz quantos restam
    const f = findCarry(it => I[it.k].key === lock); if (!f) return '';
    const d = I[f.it.k]; if (!d.ch) return ''; useCharge(f.it); const left = locateItem(f.it) ? f.it.ch ?? d.ch : 0;
    return left > 0 ? ` A chave ainda serve ${left} vez(es).` : ' A chave entortou na fechadura: não serve mais.';
  },
  unlock(R, L) {
    if (!hasKey(L.lock)) { ZB.pickStart(R, { L }); return; }
    const Wd = R.Wd, k = Wd.idx(L.tx, L.ty), msg = this.useKey(L.lock);
    L.open = true; Wd.wk[k] = 2; Wd.solid[k] = 0; Wd.buildSegs(); Wd.chunks.delete(Math.floor(L.tx / CH) + ',' + Math.floor(L.ty / CH));
    AU.play('door'); toast(`Destrancado: ${L.name}.${msg}`); gainXP(30, 'busca');
  },
  // ---------- depois do mapa construído ----------
  start(R) {
    const Wd = R.Wd;
    this.spawnFauna(R);
    for (const h of Wd.hot) for (let i = 0, k = h.empty && R.easy ? 0 : R.scN(R.easy ? 1 : 2); i < k; i++) R.spawnFoe(null, 380, h);
    if (Wd.convoy) for (let i = 0, k = Math.max(1, R.scN(R.easy ? 2 : 3)); i < k; i++) R.spawnFoe(null, 420, Wd.convoy);
    this.checkStash(R);
    AU.setWeather(R.wx.rain || 0, 1 + (R.wx.wind || 0) / 9);
    const al = $('#h-alert'); if (al) al.classList.add('hidden');
  },
  end() { AU.setWeather(0, 1); const al = $('#h-alert'); if (al) al.classList.add('hidden'); },
  waveSpot(R) { const Wd = R.Wd; if (Wd.hot.length && chance(.3)) return pick(Wd.hot); return Wd.nests.length && chance(.6) ? pick(Wd.nests) : null; },
  update(R, dt) {
    R.dtLast = dt;
    this.updStorm(R, dt);
    for (const a of R.fauna) this.updAnimal(R, a, dt);
    for (let i = 0; i < R.fauna.length; i++) for (let j = i + 1; j < R.fauna.length; j++) { const a = R.fauna[i], b = R.fauna[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy; if (d2 < 120 && d2 > .01) { const d = Math.sqrt(d2), p = (11 - d) / 2; R.Wd.move(a, -dx / d * p, -dy / d * p, 5); R.Wd.move(b, dx / d * p, dy / d * p, 5); } }
    this.updTracks(R, dt);
    if ((R.stashT -= dt) <= 0) { R.stashT = 1; this.checkStash(R); }
  },
  // ---------- tempestade psíquica ----------
  updStorm(R, dt) {
    const s = R.storm; if (!s) return; s.next -= dt;
    if (s.st === 'calm' && s.next <= ZB.stormWarn()) { s.st = 'warn'; QOL.vib([80, 80, 80, 80, 160]); if (ZB.radio()) { AU.play('radio', 1); toast('<b>Rádio:</b> “…tempestade psíquica chegando! Procurem um teto, já!”', 'bad'); } else toast('A sirene do cordão tocou ao longe: tempestade psíquica em cima da hora! Procure um teto.', 'bad'); AU.play('siren', .7); }
    if (s.st === 'warn' && s.next <= 0) { s.st = 'wave'; s.t = 16; s.hurtT = 0; AU.play('storm', 1); R.shake = Math.min(10, R.shake + 8); }
    if (s.st !== 'wave') return;
    s.t -= dt; const P = R.P, inside = R.Wd.inside(P.x, P.y) >= 0;
    if (!inside && !(P.buffs.psiImm > 0) && !R.done && !R.dying) {
      let m = 1 - (S.eq.mask ? I[S.eq.mask.k].psi || 0 : 0); if (hasPerk('mente')) m *= .75; m *= ZB.fx().psi;
      S.hp -= 4 * m * dt; P.psi = Math.max(P.psi, 1.6); R.red = Math.min(1, R.red + dt * .6 * m); R.lastHit = 'A tempestade psíquica pegou você ao ar livre.';
      if ((s.hurtT -= dt) <= 0) { s.hurtT = 1.3; AU.play('psihit', .55); }
    } else P.psi = Math.max(P.psi, .35);
    if (s.t <= 0) { s.st = 'calm'; s.next = rnd(240, 300); this.afterStorm(R); }
  },
  afterStorm(R) {
    const Wd = R.Wd, P = R.P; let n = 0;
    for (let tries = 0; tries < 400 && n < 5; tries++) {
      const near = n < 2, a = rnd(TAU), r = near ? rnd(220, 480) : rnd(300, 1400), x = near ? P.x + Math.cos(a) * r : rint(2, Wd.W - 3) * T + 16, y = near ? P.y + Math.sin(a) * r : rint(2, Wd.H - 3) * T + 16;
      const tx = Math.floor(x / T), ty = Math.floor(y / T); if (!Wd.inb(tx, ty)) continue; const k = Wd.idx(tx, ty);
      if (Wd.solid[k] || Wd.bld[k] >= 0 || R.block[k]) continue;
      R.ground.push({ x, y, it: rollItem('psicrystal') }); n++;
      for (let j = 0; j < 10; j++) R.parts.push({ x: x + rnd(-6, 6), y: y - rnd(0, 18), z: 0, vx: rnd(-15, 15), vy: rnd(-30, -5), vz: 0, t: rnd(.4, .9), col: '#c9b4ff', s: 1, glow: 1 });
    }
    for (let i = 0, k = R.easy ? rint(1, 2) : rint(2, 3); i < k && R.foes.length < R.foeCap + 2; i++) R.spawnFoe(null, 520, this.waveSpot(R));
    const mv = ZB.afterStorm(R);
    toast(`A onda passou. Cristais psíquicos caíram pela zona${mv ? ', as distorções mudaram de lugar' : ''} e alguma coisa acordou.`, 'xp');
  },
  hud(R) {
    const al = $('#h-alert'); if (!al) return; const s = R.storm;
    let h = '';
    if (s && s.st === 'warn') h = `Tempestade psíquica em ${Math.ceil(Math.max(0, s.next))} s — procure um teto`;
    else if (s && s.st === 'wave') h = R.Wd.inside(R.P.x, R.P.y) >= 0 ? `Tempestade — fique sob o teto (${Math.ceil(s.t)} s)` : `Tempestade! Entre num prédio! (${Math.ceil(s.t)} s)`;
    if (!h) { al.classList.add('hidden'); return; }
    al.classList.remove('hidden'); al.classList.toggle('wave', s.st === 'wave'); if (al.textContent !== h) al.textContent = h;
  },
  // ---------- animais ----------
  spawnFauna(R) {
    const win = R.season === 'inverno', night = R.night;
    const plan = R.map === 'lesnoye'
      ? [['cervo', 2], ['javali', 2], ['lobo', (night ? 1 : 0) + (win ? 1 : 0) + (chance(.5) ? 1 : 0)], ['cao', 1]]
      : [['cao', 2 + (night ? 1 : 0)], ['lobo', win ? 1 : 0], ['cervo', chance(.5) ? 1 : 0]];
    for (const [k, n] of plan) for (let i = 0, m = ['lobo', 'cao'].includes(k) ? R.scN(n) : n; i < m; i++) this.spawnPack(R, k); // bichos agressivos também seguem a dificuldade
  },
  spawnPack(R, k, minD = 650) {
    const F = FAUNA[k], Wd = R.Wd, P = R.P, ok = [G.GRASS, G.FIELD, G.DIRT, G.MUD, G.SAND];
    for (let tries = 0; tries < 80; tries++) {
      const tx = rint(3, Wd.W - 4), ty = rint(3, Wd.H - 4), i = Wd.idx(tx, ty), x = tx * T + 16, y = ty * T + 16;
      if (Wd.bld[i] >= 0 || (Wd.solid[i] & SOL.MOVE) || R.block[i] || !ok.includes(Wd.g[i]) || dist(x, y, P.x, P.y) < minD) continue;
      const pack = Math.random(), n = rint(F.pack[0], F.pack[1]);
      for (let j = 0; j < n; j++) { let ax = x + rnd(-36, 36), ay = y + rnd(-36, 36); if (Wd.solidAt(ax, ay, SOL.MOVE)) { ax = x; ay = y; } R.fauna.push(this.mkAnimal(k, ax, ay, pack)); }
      return true;
    }
    return false;
  },
  mkAnimal(k, x, y, pack) { const F = FAUNA[k]; return { fa: 1, kind: k, x, y, hp: F.hp, max: F.hp, st: 'idle', face: rnd(TAU), t: rnd(10), phase: 0, moving: false, cd: 0, home: { x, y }, tgt: null, va: 0, pack, stuck: 0, seen: 99, flee: 0, wind: 0, chg: 0, bite: 0, hurt: 0, sndT: rnd(6, 20), bleedT: 0, wanderT: rnd(0, 4), side: chance(.5) ? 1 : -1 }; },
  alert(R, a) {
    const F = FAUNA[a.kind];
    for (const o of R.fauna) if ((o === a || o.pack === a.pack) && o.st === 'idle') { o.st = 'chase'; o.seen = 0; }
    const v = R.vol(a.x, a.y, 800);
    if (a.kind === 'lobo') AU.play('howl', v * .7 + .05, R.pan(a.x)); else if (a.kind === 'cao') AU.play('bark', v + .05, R.pan(a.x)); else if (F.charge) AU.play('grunt', v + .05, R.pan(a.x));
  },
  scare(R, a, t = rnd(4, 7)) { if (a.st !== 'flee' && a.kind === 'cervo') AU.play('snort', R.vol(a.x, a.y, 500), R.pan(a.x)); a.st = 'flee'; a.flee = t; a.bite = 0; a.wind = 0; a.chg = 0; },
  sees(R, x, y, d, losP) { const P = R.P, cone = R.visCone(); return losP && (d < (R.night ? 82 : 96) || (d < cone[0] && Math.abs(angDiff(P.aim, Math.atan2(y - P.y, x - P.x))) < cone[1] + .08)); },
  updAnimal(R, a, dt) {
    const P = R.P, Wd = R.Wd, F = FAUNA[a.kind], d = dist(a.x, a.y, P.x, P.y), ang = Math.atan2(P.y - a.y, P.x - a.x);
    a.t += dt; a.cd -= dt; a.hurt = Math.max(0, a.hurt - dt);
    const losP = d < 640 && Wd.los(a.x, a.y - 6, P.x, P.y - 8);
    a.va += ((this.sees(R, a.x, a.y, d, losP) || (R.muzzle > .02 && d < 230 && losP) ? 1 : 0) - a.va) * Math.min(1, dt * 10);
    const sight = F.sight * R.wx.sight * (R.night ? .65 : 1) * (P.crouch ? .7 : 1), sees = losP && d < sight && !R.dying;
    if (a.hp < a.max * .7 && (a.bleedT -= dt) <= 0) { a.bleedT = .55; R.decal(a.x + rnd(-3, 3), a.y + rnd(-2, 2), rnd(1.2, 2.2), '#5a1a14', .75); }
    if ((a.sndT -= dt) <= 0) { a.sndT = rnd(18, 45); if (a.kind === 'lobo' && (R.night || R.season === 'inverno') && d < 1500) AU.play('howl', clamp(1 - d / 1500, .04, .5), R.pan(a.x)); else if (a.kind === 'javali' && d < 420) AU.play('grunt', R.vol(a.x, a.y, 420) * .5, R.pan(a.x)); }
    // ruídos (tiros, passos)
    if (a.st === 'idle') for (const nz of R.noises) {
      const hd = dist(a.x, a.y, nz.x, nz.y); if (hd > nz.r * F.hear * R.wx.hear) continue;
      if (F.agg === 0 || (F.charge && nz.r > 400)) { this.scare(R, a); break; }
      if (F.agg === 1) { a.tgt = { x: nz.x + rnd(-40, 40), y: nz.y + rnd(-40, 40) }; a.wanderT = 6; a.home = { x: a.x, y: a.y }; }
    }
    // medo: ferido, perto do fogo ou presa
    const fire = R.fires.some(f => dist(f.x, f.y, a.x, a.y) < 160);
    if (a.st !== 'flee' && (a.hp < a.max * .35 || fire || (F.agg === 0 && sees && d < sight * .85))) this.scare(R, a);
    let mx = 0, my = 0, spd = F.spd;
    switch (a.st) {
      case 'flee':
        a.flee -= dt; mx = a.x - P.x; my = a.y - P.y;
        if (a.stuck > .6) { mx = -my * a.side; my = (a.x - P.x) * a.side; }
        if (a.flee <= 0 && d > 380) { a.st = 'idle'; a.home = { x: a.x, y: a.y }; a.tgt = null; }
        break;
      case 'wind': // javali se preparando para investir
        a.wind -= dt; a.face = ang; if (a.wind <= 0) { a.st = 'charge'; a.chg = .9; a.cdx = Math.cos(ang); a.cdy = Math.sin(ang); a.hitP = 0; AU.play('grunt', R.vol(a.x, a.y, 500) + .1, R.pan(a.x)); }
        break;
      case 'charge':
        a.chg -= dt; mx = a.cdx; my = a.cdy; spd = F.charge;
        if (d < 16 && !a.hitP && !R.dying) { a.hitP = 1; R.hurtPlayer(F.dmg, 'melee', 'Um javali te atropelou.', a); if (!S.w.fl && chance(.25 * SV.dv('inj'))) { S.w.fl = 1; toast('A investida quebrou a sua perna! Use uma tala.', 'bad'); } }
        if (a.chg <= 0 || a.stuck > .15) { a.st = 'chase'; a.cd = F.rate; }
        break;
      case 'chase': {
        if (sees) { a.seen = 0; a.last = { x: P.x, y: P.y }; } else a.seen += dt;
        if (a.seen > 7 || R.dying) { a.st = 'idle'; a.home = { x: a.x, y: a.y }; break; }
        if (F.charge) { if (sees && d < 220 && a.cd <= 0) { a.st = 'wind'; a.wind = .7; break; } mx = Math.cos(ang); my = Math.sin(ang); spd *= .45; break; }
        if (a.bite > 0) { a.bite -= dt; a.face = ang; if (a.bite <= 0) { if (d < F.reach + 12 && losP) R.hurtPlayer(F.dmg * (R.night ? 1.1 : 1), 'melee', `Um ${F.n.toLowerCase()} te mordeu.`, a); a.cd = F.rate; } break; }
        if (d < F.reach + 6 && a.cd <= 0 && losP) { a.bite = .3; AU.play('growl', R.vol(a.x, a.y, 400), R.pan(a.x)); break; }
        if (sees) { mx = Math.cos(ang); my = Math.sin(ang); } else { const f = R.flowDir(a); if (f) [mx, my] = f; else if (a.last) { mx = a.last.x - a.x; my = a.last.y - a.y; } }
        if (d < 44 && a.cd > 0) { mx = -Math.sin(ang) * a.side; my = Math.cos(ang) * a.side; spd *= .6; if (Math.random() < dt * .5) a.side *= -1; }
        break;
      }
      default: {
        if (sees && (F.agg === 1 || (F.agg === .5 && d < 120))) { this.alert(R, a); break; }
        if ((a.wanderT -= dt) <= 0) { a.wanderT = rnd(3, 8); const tx = a.home.x + rnd(-150, 150), ty = a.home.y + rnd(-150, 150); a.tgt = Wd.solidAt(tx, ty, SOL.MOVE) ? null : { x: tx, y: ty }; }
        if (a.tgt && dist(a.x, a.y, a.tgt.x, a.tgt.y) > 10) { mx = a.tgt.x - a.x; my = a.tgt.y - a.y; spd *= .28; }
        if (a.stuck > 1) { a.tgt = null; a.stuck = 0; }
      }
    }
    if (mx || my) {
      const l = Math.hypot(mx, my), x0 = a.x, y0 = a.y; Wd.move(a, mx / l * spd * dt, my / l * spd * dt, 5);
      const moved = dist(x0, y0, a.x, a.y); a.stuck = moved < spd * dt * .25 ? a.stuck + dt : Math.max(0, a.stuck - dt);
      if (a.st !== 'wind') a.face = Math.atan2(my, mx); a.moving = true; a.phase += dt * spd / 9;
    } else a.moving = false;
  },
  hitAnimal(R, a, dmg, ang) {
    const F = FAUNA[a.kind]; a.hp -= dmg; a.hurt = .15; R.blood(a.x, a.y - 6, 6, ['#6a1d16', '#4a140f'], ang);
    if (a.hp <= 0) { this.killAnimal(R, a); return; }
    AU.play('yelp', R.vol(a.x, a.y, 600), R.pan(a.x));
    if (F.agg === 0 || a.hp < a.max * .35) this.scare(R, a); else if (a.st === 'idle') this.alert(R, a);
  },
  killAnimal(R, a) {
    const F = FAUNA[a.kind]; R.fauna.splice(R.fauna.indexOf(a), 1);
    AU.play('yelp', R.vol(a.x, a.y, 700), R.pan(a.x)); gainXP(F.xp, 'caça'); gainSk('rastro', 2); R.hunted++; S.stats.hunt = (S.stats.hunt || 0) + 1;
    R.decal(a.x, a.y, rnd(7, 10), '#4a140f', .8); R.blood(a.x, a.y - 6, 10, ['#6a1d16', '#4a140f']);
    R.conts.push({ x: a.x, y: a.y, kind: 'carcaca', name: 'Carcaça de ' + F.n.toLowerCase(), grid: newGrid(4, 3), searched: true, carc: { kind: a.kind, flip: Math.cos(a.face) < 0 } });
  },
  blade() { const ok = it => it && ['knife', 'machete', 'hatchet'].includes(it.k); if (ok(S.eq.melee)) return S.eq.melee; const f = findCarry(ok); return f ? f.it : null; },
  skinStart(R, c) {
    const b = this.blade(); if (!b) { AU.play('deny'); toast('Para esfolar, precisa de uma lâmina: faca, facão ou machadinha.', 'bad'); return; }
    R.startUse(null, { t: 5 * (1 - skl('rastro') * .03), name: `Esfolando com ${I[b.k].n.toLowerCase()}…`, still: true, stillMsg: 'Interrompido: fique parado para esfolar.', fn: () => this.skin(R, c) });
  },
  skin(R, c) {
    if (c.skinned) return; const F = FAUNA[c.carc.kind], sk = skl('rastro');
    for (const [k, a, b] of F.skin) addMany(c.grid, k, rint(a, b) + (k === 'carne' && chance(sk * .05) ? 1 : 0), true);
    c.skinned = true; c.name = c.name.replace('Carcaça', 'Restos'); gainSk('rastro', 3); gainXP(15, 'caça');
    for (let i = 0; i < 6; i++) R.decal(c.x + rnd(-9, 9), c.y + rnd(-4, 4), rnd(1.5, 3), '#4a140f', .8);
    R.searching = c; INV.show({ title: c.name, sub: '', grid: c.grid, onClose: () => { R.searching = null; } }); AU.play('search');
  },
  // ---------- pegadas ----------
  snowy(Wd, x, y) { const tx = Math.floor(x / T), ty = Math.floor(y / T); if (!Wd.inb(tx, ty)) return false; const k = Wd.idx(tx, ty); return Wd.season === 'inverno' && Wd.bld[k] < 0 && !Wd.wall[k] && Wd.g[k] !== G.ICE; },
  updTracks(R, dt) {
    const Wd = R.Wd, add = (e, k, gap) => {
      if (e.tkx == null) { e.tkx = e.x; e.tky = e.y; return; }
      if (dist(e.x, e.y, e.tkx, e.tky) < gap) return;
      const a = Math.atan2(e.y - e.tky, e.x - e.tkx); e.tkx = e.x; e.tky = e.y; e.tks = -(e.tks || 1);
      const snow = this.snowy(Wd, e.x, e.y); if (!snow && (k === 'p' || k === 'g')) return;
      R.tracks.push({ x: e.x, y: e.y, a, k, s: e.tks, t: R.t, snow });
    };
    add(R.P, 'p', 11); for (const f of R.foes) add(f, 'g', 10);
    for (const a of R.fauna) add(a, { lobo: 'w', cao: 'w', javali: 'b', cervo: 'd' }[a.kind], a.kind === 'javali' ? 12 : 10);
    if (R.tracks.length > 900) R.tracks.splice(0, R.tracks.length - 900);
    // no inverno, os cinzentos seguem as suas pegadas frescas
    if (R.season === 'inverno' && (this.trackT -= dt) <= 0) {
      this.trackT = 1.5; const PT = R.tracks.filter(t => t.k === 'p' && t.snow && R.t - t.t < 90);
      if (PT.length) for (const e of R.foes) {
        if (e.st === 'chase') continue; let bi = -1, bd = 70;
        for (let i = 0; i < PT.length; i++) { const d = dist(e.x, e.y, PT[i].x, PT[i].y); if (d < bd) { bd = d; bi = i; } }
        if (bi >= 0 && chance(.6)) { const nx = PT[Math.min(PT.length - 1, bi + 8)]; e.st = 'search'; e.tgt = { x: nx.x, y: nx.y }; e.searchT = 6; }
      }
    }
    // Rastreamento: seguir rastros de bicho
    if ((this.rastroT -= dt) <= 0) { this.rastroT = 1; const P = R.P; if (P.moving && R.tracks.some(t => 'wbd'.includes(t.k) && R.t - t.t < 120 && dist(t.x, t.y, P.x, P.y) < 30)) gainSk('rastro', .35); }
  },
  drawTracks(R, g) {
    const aOff = clamp(.08 + .05 * skl('rastro'), 0, .6), x0 = R.cam.x - 20, y0 = R.cam.y - 20, x1 = x0 + VW + 40, y1 = y0 + VH + 40;
    for (const t of R.tracks) {
      if (t.x < x0 || t.x > x1 || t.y < y0 || t.y > y1) continue;
      const a = (t.snow ? .55 : aOff) * clamp(1 - (R.t - t.t) / (t.snow ? 900 : 300), 0, 1); if (a < .02) continue;
      g.globalAlpha = a; g.fillStyle = t.snow ? '#7f8c96' : '#2a2016';
      const cs = Math.cos(t.a), sn = Math.sin(t.a), off = 2.2 * t.s, x = Math.round(t.x - sn * off), y = Math.round(t.y + cs * off);
      if (t.k === 'p') { g.fillRect(x - 1, y - 1, 3, 2); g.fillRect(x + Math.round(cs * 2) - 1, y + Math.round(sn * 2) - 1, 2, 2); }
      else if (t.k === 'g') { for (const da of [-.6, 0, .6]) g.fillRect(x + Math.round(Math.cos(t.a + da) * 2.5), y + Math.round(Math.sin(t.a + da) * 2.5), 1, 1); g.fillRect(x, y, 1, 1); }
      else if (t.k === 'w') { g.fillRect(x, y, 2, 2); for (const da of [-.7, 0, .7]) g.fillRect(x + Math.round(Math.cos(t.a + da) * 2.2), y + Math.round(Math.sin(t.a + da) * 2.2), 1, 1); }
      else if (t.k === 'b') { g.fillRect(x - 1, y, 1, 2); g.fillRect(x + 1, y, 1, 2); }
      else { g.fillRect(x - 1, y - 1, 1, 3); g.fillRect(x + 1, y - 1, 1, 3); }
    }
    g.globalAlpha = 1;
  },
  // ---------- bilhetes e esconderijos ----------
  note(it, map) {
    const cur = map || (GAME.mode === 'raid' ? RAID.map : null);
    if (chance(.65)) { const m = cur && chance(.6) ? cur : pick(Object.keys(STASH)); it.nt = { m, s: rint(0, STASH[m].length - 1) }; }
    else it.nt = { st: rint(0, NOTES.length - 1) };
  },
  noteText(it) {
    const nt = it.nt; if (!nt) return 'O papel está molhado e ilegível.';
    if (nt.st != null) return `<i>“${esc(NOTES[nt.st] || NOTES[0])}”</i>`;
    const sp = STASH[nt.m] && STASH[nt.m][nt.s]; if (!sp) return 'O papel está molhado e ilegível.';
    return `<i>“${esc(sp.h)}”</i><br>Aponta um esconderijo em <b>${MAPS[nt.m].n}</b>. Com o bilhete na bagagem, o esconderijo aparece no lugar e no mapa (M). Abrir o esconderijo gasta o bilhete.`;
  },
  carriedNotes() { const L = []; for (const g of carryGrids()) for (const e of g.items) if (e.it.k === 'bilhete' && e.it.nt && e.it.nt.m) L.push(e.it); return L; },
  checkStash(R) { for (const it of this.carriedNotes()) { const nt = it.nt; if (nt.m === R.map && !R.stashes[nt.s]) this.spawnStash(R, nt.s); } },
  spawnStash(R, s) {
    const sp = STASH[R.map][s], Wd = R.Wd; let best = null;
    for (let r = 0; r <= 4 && !best; r++) for (let j = -r; j <= r && !best; j++) for (let i = -r; i <= r && !best; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const tx = sp.x + i, ty = sp.y + j; if (!Wd.inb(tx, ty)) continue; const k = Wd.idx(tx, ty);
      if (Wd.solid[k] || Wd.bld[k] >= 0 || R.block[k] || Wd.g[k] === G.WATER || Wd.g[k] === G.ICE) continue;
      const px = tx * T + 16, py = ty * T + 24; let free = true;
      for (const c of Wd.colsNear(px, py, 16)) if (px > c.x - 10 && px < c.x + c.w + 10 && py > c.y - 10 && py < c.y + c.h + 10) { free = false; break; }
      if (free) best = [px, py];
    }
    if (!best) best = [sp.x * T + 16, sp.y * T + 24];
    const c = { x: best[0], y: best[1] - 6, kind: 'esconderijo', name: sp.n, table: 'esconderijo', grid: newGrid(4, 3), searched: false, stash: { s, t: sp.t } };
    R.fill(c); R.conts.push(c); R.stashes[s] = c; return c;
  },
  openStash(R, c) {
    if (c.stash.used) return; c.stash.used = true;
    const f = findCarry(it => it.k === 'bilhete' && it.nt && it.nt.m === R.map && it.nt.s === c.stash.s);
    if (f) { const L = locateItem(f.it); if (L) { if (L.slot) S.eq[L.slot] = null; else gridRemove(L.g, f.it); } onInvChange(); }
    toast('O bilhete estava certo. Você joga o papel fora.', 'good'); gainXP(40, 'busca');
  },
  // ---------- desenho ----------
  ents(R, ents) {
    for (const a of R.fauna) if (a.va > .03) ents.push({ y: a.y, draw: g => { g.globalAlpha = a.va; this.drawAnimal(g, a); g.globalAlpha = 1; } });
    for (const c of R.conts) {
      if (c.carc) ents.push({ y: c.y - 4, draw: g => { const D = ANIM_LOOK[c.carc.kind], spr = animalSpr(c.carc.kind, 2); g.save(); g.translate(Math.round(c.x), Math.round(c.y + 2 - .7 * (D.h - 3))); g.scale(c.carc.flip ? -1 : 1, -.7); g.filter = c.skinned ? 'brightness(.5) sepia(.6)' : 'brightness(.75)'; g.drawImage(spr, -Math.round(D.w / 2), -D.h + 3); g.filter = 'none'; g.restore(); } });
      else if (c.stash) ents.push({ y: c.y + 6, draw: g => { const p = prop(c.stash.t === 'poco' ? 'well' : c.stash.t === 'tijolo' ? 'bricks' : 'mound', 0); g.drawImage(p.c, Math.round(c.x - p.ax), Math.round(c.y + 6 - p.ay)); if (!c.searched && R.near && R.near.c === c) { g.fillStyle = `rgba(255,230,150,${.5 + Math.sin(R.t * 8) * .3})`; g.fillRect(Math.round(c.x) - 1, Math.round(c.y - p.ay + 2), 2, 2); } } });
    }
  },
  drawAnimal(g, a) {
    const D = ANIM_LOOK[a.kind], fr = a.moving ? 1 + (Math.floor(a.phase) % 4) : 0, spr = animalSpr(a.kind, fr), flip = Math.cos(a.face) < 0;
    const x = Math.round(a.x + (a.st === 'wind' ? (Math.random() - .5) * 2 : 0)), y = Math.round(a.y);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y, D.len * .6, 3, 0, 0, TAU); g.fill();
    g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); if (a.hurt > 0) g.filter = 'brightness(1.8)'; g.drawImage(spr, -Math.round(D.w / 2), -D.h + 1); g.filter = 'none'; g.restore();
  },
  drawWeather(R, cam) {
    const k = R.wxk, wx = R.wx, g = bx; if (!wx) return;
    const P = R.P, inside = R.Wd.inside(P.x, P.y) >= 0, dt = Math.min(.05, R.dtLast || .016);
    if (wx.fog) {
      const px = P.x - cam.x, py = P.y - 10 - cam.y, r0 = 70, r1 = Math.max(r0 + 30, 330 * wx.cone), col = R.night ? '16,19,22' : k === 'nevasca' ? '214,222,230' : '176,182,184';
      const gr = g.createRadialGradient(px, py, r0, px, py, r1); gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(1, `rgba(${col},${wx.fog})`); g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
    }
    if (wx.drops) {
      if (!this.wxP || this.wxP.k !== k) this.wxP = { k, L: Array.from({ length: wx.drops }, () => ({ x: rnd(VW), y: rnd(VH), z: rnd(.55, 1.25), ph: rnd(TAU) })), cx: cam.x, cy: cam.y };
      const W = this.wxP, dcx = cam.x - W.cx, dcy = cam.y - W.cy, snow = k === 'neve' || k === 'nevasca', leaf = k === 'vento';
      W.cx = cam.x; W.cy = cam.y;
      const vx0 = leaf ? 160 : snow ? (wx.wind ? 120 : 14) : 40, vy0 = leaf ? 18 : snow ? (wx.wind ? 70 : 30) : 430;
      g.globalAlpha = inside ? .25 : 1; g.lineWidth = 1;
      for (const p of W.L) {
        p.x += (vx0 * p.z + (snow || leaf ? Math.sin(R.t * 1.4 + p.ph) * 16 : 0)) * dt - dcx; p.y += (vy0 * p.z + (leaf ? Math.cos(R.t * 2 + p.ph) * 20 : 0)) * dt - dcy;
        p.x = ((p.x % VW) + VW) % VW; p.y = ((p.y % VH) + VH) % VH;
        if (snow) { g.fillStyle = p.z > 1 ? 'rgba(242,246,250,.92)' : 'rgba(222,230,238,.7)'; const s = p.z > 1.05 ? 2 : 1; g.fillRect(p.x | 0, p.y | 0, s, s); }
        else if (leaf) { g.fillStyle = R.season === 'inverno' ? 'rgba(230,236,240,.6)' : R.season === 'outono' ? (p.ph > 3 ? '#a8762e' : '#8a5a22') : 'rgba(120,110,80,.55)'; g.fillRect(p.x | 0, p.y | 0, 2, 1); }
        else { g.strokeStyle = 'rgba(175,195,210,.32)'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - 1.5 * p.z, p.y - 9 * p.z); g.stroke(); }
      }
      if (k === 'chuva' && !inside) { g.fillStyle = 'rgba(190,210,225,.35)'; for (let i = 0; i < 6; i++) g.fillRect(rnd(VW) | 0, rnd(VH) | 0, 2, 1); }
      g.globalAlpha = 1;
    }
    if (k === 'nevasca') { g.fillStyle = 'rgba(215,225,235,.14)'; g.fillRect(0, 0, VW, VH); }
    else if (k === 'chuva' || k === 'neblina') { g.fillStyle = 'rgba(60,70,80,.08)'; g.fillRect(0, 0, VW, VH); }
    // tempestade psíquica
    const s = R.storm;
    if (s && s.st === 'wave') {
      g.fillStyle = `rgba(120,60,200,${.16 + .08 * Math.sin(R.t * 9)})`; g.fillRect(0, 0, VW, VH);
      if (Math.random() < .08) { g.strokeStyle = 'rgba(230,210,255,.85)'; g.lineWidth = 1; g.beginPath(); let x = rnd(VW), y = 0; g.moveTo(x, y); while (y < VH * .7) { x += rnd(-14, 14); y += rnd(8, 22); g.lineTo(x, y); } g.stroke(); }
    } else if (R.cond === 'tempestade') { g.fillStyle = s && s.st === 'warn' ? `rgba(110,60,180,${.06 + .05 * Math.sin(R.t * 6)})` : 'rgba(90,50,140,.05)'; g.fillRect(0, 0, VW, VH); }
  },
  drawMap(R, x, k, sc) {
    for (const h of R.Wd.hot) { const X = h.x / T * k * sc, Y = h.y / T * k * sc; x.fillStyle = '#e0b050'; x.beginPath(); x.moveTo(X, Y - 7); x.lineTo(X + 7, Y); x.lineTo(X, Y + 7); x.lineTo(X - 7, Y); x.closePath(); x.fill(); x.strokeStyle = '#000'; x.lineWidth = 1.5; x.stroke(); }
    if (R.Wd.convoy) { const c = R.Wd.convoy; x.strokeStyle = '#e0b050'; x.lineWidth = 2; x.strokeRect(c.x / T * k * sc - 26, c.y / T * k * sc - 10, 52, 20); }
    for (const it of this.carriedNotes()) {
      if (it.nt.m !== R.map) continue; const c = R.stashes[it.nt.s], sp = STASH[R.map][it.nt.s], X = (c ? c.x / T : sp.x + .5) * k * sc, Y = (c ? c.y / T : sp.y + .5) * k * sc;
      x.strokeStyle = '#000'; x.lineWidth = 5; x.beginPath(); x.moveTo(X - 7, Y - 7); x.lineTo(X + 7, Y + 7); x.moveTo(X + 7, Y - 7); x.lineTo(X - 7, Y + 7); x.stroke();
      x.strokeStyle = '#ffd24a'; x.lineWidth = 3; x.stroke();
    }
  },
  // notícia de troca de estação, ao voltar ao abrigo
  seasonNews() {
    const k = this.seasonAt().k, M = { outono: 'Chegou o outono. Chuva e neblina na zona.', inverno: 'Chegou o inverno. Neve na zona, rios congelados e frio de verdade: hora de roupa de pele.', primavera: 'Chegou a primavera. O gelo dos rios derreteu.', verao: 'Chegou o verão, curto. Noites amenas na zona.' };
    if (S.seasonK && S.seasonK !== k) BASE.news.push([M[k], k === 'inverno' ? 'bad' : '']);
    S.seasonK = k;
  },
};
