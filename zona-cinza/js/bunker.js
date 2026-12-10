'use strict';
// ============ ZONA CINZA — Posto 7 em dois níveis: subsolo e superfície ============
// Subsolo: salas que se abrem com materiais e horas de trabalho. Superfície: pátio cercado, torre, varal, horta e a garagem do UAZ.
// O gerador queima diesel (≈1 galão a cada 10 h com tudo ligado). Sem energia: luz cai, a produção elétrica para e o bunker esfria.
// O fogão a lenha aquece sem eletricidade. Moradores (refugiados) andam, conversam, saem em expedições e trazem saque para o baú.

const SUBW = 48, SUBH = 30, SUPW = 40, SUPH = 28;
const ROOMS = {
  hall: { n: 'Salão', r: [11, 1, 26, 11] },
  dorm: { n: 'Dormitório', r: [1, 1, 9, 11] },
  com: { n: 'Alojamento dos comerciantes', r: [28, 1, 37, 11] },
  cor: { n: 'Corredor', r: [1, 13, 46, 16] },
  enf: { n: 'Enfermaria', r: [39, 1, 46, 11], door: [42, 12], kind: 'porta', req: [['bolts', 2], ['cloth', 2]], tool: 'crowbar', h: 2 },
  lab: { n: 'Laboratório', r: [1, 18, 6, 28], door: [3, 17], kind: 'lacre', req: [['scrap', 2], ['wires', 2], ['bolts', 2]], tool: 'crowbar', h: 4, pw: 1 },
  maq: { n: 'Casa de máquinas', r: [8, 18, 16, 28], door: [12, 17], kind: 'porta', req: [['bolts', 2], ['tape', 1]], tool: 'crowbar', h: 2 },
  ofi: { n: 'Oficina', r: [18, 18, 25, 28], door: [21, 17], kind: 'ent', req: [['tabuas', 2], ['nails', 2]], tool: 'pa', h: 3 },
  ref: { n: 'Refeitório', r: [27, 18, 33, 28], door: [30, 17], kind: 'ent', req: [['tabuas', 2], ['nails', 2]], tool: 'pa', h: 3 },
  est: { n: 'Estufa', r: [35, 18, 39, 28], door: [37, 17], kind: 'ent', req: [['tabuas', 3], ['nails', 3], ['wires', 1]], tool: 'pa', h: 4 },
  tiro: { n: 'Galeria de tiro', r: [41, 18, 46, 28], door: [43, 17], kind: 'ent', req: [['tabuas', 4], ['nails', 3]], tool: 'pa', h: 5 },
};
const MOD_ROOM = { lab: 'lab', descont: 'lab', gerador: 'maq', ventilacao: 'maq', agua: 'maq', bancada: 'ofi', medico: 'enf', cozinha: 'ref', destilaria: 'ref', horta: 'est', tiro: 'tiro', beliche: 'dorm', radio: 'hall', estoque: 'hall' };
const ST_AT = {
  radio: [13 * T + 8, 2 * T + 30], estoque: [23 * T + 16, 2 * T + 30], beliche: [3 * T, 2 * T + 30], medico: [42 * T + 16, 2 * T + 30],
  gerador: [11 * T, 19 * T + 30], ventilacao: [15 * T, 19 * T + 30], agua: [9 * T + 16, 25 * T + 28], bancada: [21 * T + 16, 19 * T + 30],
  lab: [3 * T + 20, 19 * T + 28], descont: [3 * T + 16, 25 * T + 26], cozinha: [29 * T + 8, 19 * T + 30], destilaria: [32 * T + 8, 19 * T + 30], horta: [37 * T + 16, 20 * T + 30], tiro: [43 * T + 16, 19 * T + 24],
};
const LADDER = [19 * T, 2 * T + 28], LADDER_AT = [19 * T, 3 * T + 20], STOVE = [16 * T, 7 * T + 26], BAU = [25 * T + 8, 7 * T + 22], COLCH = [7 * T, 3 * T + 6], BSPAWN = [19 * T, 4 * T + 12];
const RANGE = { x0: 41 * T, x1: 47 * T, y0: 18 * T, y1: 23 * T }, TARGETS = [[42 * T + 8, 27 * T + 20], [44 * T, 27 * T + 20], [45 * T + 24, 27 * T + 20]];
const TR_STALL = { volkov: [30 * T, 4 * T + 16], irina: [33 * T, 4 * T + 16], tolik: [36 * T, 4 * T + 16] };
const TR_BED = { volkov: [29 * T + 8, 10 * T + 24], irina: [32 * T + 8, 10 * T + 24], tolik: [35 * T + 8, 10 * T + 24] };
const COTS = [[2 * T + 8, 7 * T + 20], [4 * T + 16, 7 * T + 20], [7 * T, 7 * T + 20], [2 * T + 8, 10 * T + 26], [4 * T + 16, 10 * T + 26], [7 * T, 10 * T + 26], [12 * T + 12, 10 * T + 26], [25 * T + 16, 10 * T + 26]];
const B_LAMPS = [[15 * T, 5 * T], [23 * T, 5 * T], [19 * T, 9 * T], [5 * T, 5 * T], [33 * T, 7 * T], [43 * T, 6 * T], [8 * T, 14 * T + 16], [20 * T, 14 * T + 16], [32 * T, 14 * T + 16], [43 * T, 14 * T + 16],
  [12 * T, 23 * T], [22 * T, 23 * T], [30 * T, 23 * T], [37 * T, 23 * T], [44 * T, 22 * T]];
const B_KER = [[12 * T + 12, 6 * T + 24], [26 * T, 4 * T + 24], [8 * T + 16, 5 * T + 24], [28 * T + 16, 7 * T + 24], [2 * T, 14 * T + 28], [26 * T, 16 * T + 20], [45 * T, 15 * T + 26],
  [9 * T, 22 * T + 24], [24 * T + 16, 23 * T + 24], [28 * T, 27 * T + 24], [46 * T, 9 * T + 24], [36 * T, 27 * T + 24], [41 * T + 8, 21 * T + 24]];
const DRIPS = [[14 * T, 14 * T + 8], [24 * T + 10, 15 * T], [34 * T, 13 * T + 20], [6 * T, 15 * T + 6], [20 * T, 4 * T], [40 * T, 14 * T + 12], [11 * T, 26 * T], [31 * T, 22 * T]];
const VALVES = [[9 * T, 12 * T + 18], [29 * T, 12 * T + 18], [44 * T, 12 * T + 18]];
// superfície
const HATCH = [20 * T, 9 * T + 26], HATCH_AT = [20 * T, 10 * T + 14], UAZ_AT = [28 * T, 8 * T], UAZ_SPOT = [26 * T + 22, 8 * T + 14], GSPAWN = [26 * T, 9 * T + 4];
const STUMP = [6 * T + 20, 22 * T + 2], CHOP_DAY = 4;
const GATE_AT = [20 * T, 24 * T + 30], GATE_OUT = [20 * T, 27 * T + 16], TOWER = [8 * T + 16, 9 * T + 8], LINE = [[11 * T, 19 * T + 8], [16 * T + 16, 19 * T + 8]], FIREPIT = [14 * T, 14 * T + 8], POST = [22 * T + 16, 11 * T + 20];
const roomOpen = id => !!id && (!ROOMS[id].door || !!(S.rooms && S.rooms[id]));
function roomAt(px, py) { const tx = Math.floor(px / T), ty = Math.floor(py / T); for (const id in ROOMS) { const [a, b, c, d] = ROOMS[id].r; if (tx >= a && tx <= c && ty >= b && ty <= d) return id; } return null; }
const doorSpot = id => { const [dx, dy] = ROOMS[id].door; return [dx * T + 16, dy === 12 ? 13 * T + 8 : 17 * T - 8]; };

// ---------- assentos e atividades dos moradores ----------
const ST = (x, y, p = 'sit', fx, fy, lv = 'sub', o = {}) => ({ x, y, p, fx, fy, lv, ...o });
const HALL_SEATS = [ST(20 * T - 4, 7 * T + 24, 'sit', 21 * T, 8 * T + 18), ST(22 * T + 4, 7 * T + 24, 'sit', 21 * T, 8 * T + 18), ST(20 * T - 2, 9 * T + 14, 'sit', 21 * T, 8 * T + 18), ST(22 * T + 2, 9 * T + 14, 'sit', 21 * T, 8 * T + 18), ST(19 * T, 8 * T + 22, 'sit', 21 * T, 8 * T + 18), ST(23 * T + 4, 8 * T + 22, 'sit', 21 * T, 8 * T + 18)];
const STOVE_SEATS = [ST(15 * T - 4, 9 * T + 6, 'stand', STOVE[0], STOVE[1]), ST(17 * T + 4, 9 * T + 6, 'stand', STOVE[0], STOVE[1]), ST(14 * T, 8 * T + 2, 'sit', STOVE[0], STOVE[1]), ST(18 * T, 8 * T + 4, 'stand', STOVE[0], STOVE[1]), ST(13 * T + 8, 4 * T + 6, 'stand', ST_AT.radio[0], ST_AT.radio[1])];
const REF_SEATS = [28, 29.6, 31.4, 33].flatMap(x => [ST(x * T - 4, 24 * T + 26, 'sit', x * T, 25 * T + 20), ST(x * T - 4, 26 * T + 22, 'sit', x * T, 25 * T + 20)]);
const FIRE_SEATS = [ST(13 * T - 4, 14 * T + 8, 'sit', FIREPIT[0], FIREPIT[1], 'sup'), ST(15 * T + 4, 14 * T + 10, 'sit', FIREPIT[0], FIREPIT[1], 'sup'), ST(14 * T, 15 * T + 12, 'sit', FIREPIT[0], FIREPIT[1], 'sup'), ST(14 * T - 2, 13 * T + 14, 'stand', FIREPIT[0], FIREPIT[1], 'sup')];
const ACTS = [
  ST(20 * T - 4, 7 * T + 24, 'sit', 21 * T, 8 * T + 18, 'sub', { room: 'hall', key: 'cartas1' }), ST(22 * T + 4, 9 * T + 14, 'sit', 21 * T, 8 * T + 18, 'sub', { room: 'hall', key: 'cartas2' }),
  ST(19 * T + 20, 21 * T + 4, 'work', 21 * T + 16, 19 * T + 30, 'sub', { room: 'ofi', key: 'ofi1' }), ST(23 * T, 23 * T + 8, 'work', 24 * T, 24 * T, 'sub', { room: 'ofi', key: 'ofi2' }),
  ST(36 * T + 8, 22 * T + 8, 'work', 37 * T + 16, 20 * T + 30, 'sub', { room: 'est', key: 'est1' }), ST(38 * T + 8, 22 * T + 16, 'work', 37 * T + 16, 20 * T + 30, 'sub', { room: 'est', key: 'est2' }),
  ST(12 * T + 8, 21 * T + 24, 'work', 11 * T, 19 * T + 30, 'sub', { room: 'maq', key: 'maq' }), ST(29 * T + 8, 21 * T + 16, 'work', 29 * T + 8, 19 * T + 30, 'sub', { room: 'ref', key: 'ref' }),
  ST(25 * T, 15 * T + 18, 'stand', 25 * T, 12 * T, 'sub', { room: 'cor', key: 'fumo1' }), ST(9 * T, 14 * T + 20, 'stand', 9 * T, 12 * T, 'sub', { room: 'cor', key: 'fumo2' }),
  ST(3 * T, 8 * T + 30, 'sit', 3 * T, 7 * T, 'sub', { room: 'dorm', key: 'catre' }),
  ST(7 * T + 8, 22 * T + 10, 'work', 7 * T + 8, 21 * T + 20, 'sup', { key: 'lenha', tool: 'axe' }), ST(13 * T + 16, 19 * T + 22, 'work', 13 * T + 16, 19 * T, 'sup', { key: 'varal' }),
  ST(25 * T, 18 * T + 16, 'work', 25 * T, 19 * T, 'sup', { key: 'horta1' }), ST(28 * T + 8, 17 * T + 20, 'work', 28 * T, 19 * T, 'sup', { key: 'horta2' }),
  ST(TOWER[0], TOWER[1] + 14, 'guard', TOWER[0], 20 * T, 'sup', { key: 'torre' }), ST(23 * T + 12, 10 * T + 22, 'stand', 20 * T, 14 * T, 'sup', { key: 'garagem' }),
];
const REF_NAMES = ['Grisha', 'Nadya', 'Lyosha', 'Sveta', 'Kolya', 'Zhenya', 'Valya', 'Pasha', 'Dima', 'Olya', 'Vera', 'Misha', 'Lena', 'Fyodor', 'Galya', 'Styopa', 'Raya', 'Senya'];
const REF_WHO = ['ex-mineiro', 'professora de química', 'tratorista do kolkhoz', 'estudante de Vostok', 'enfermeira', 'recruta desertor', 'cozinheira da cantina', 'padeiro', 'ferroviário', 'eletricista', 'caçador', 'contadora do soviete', 'motorista de ônibus', 'vigia da fábrica'];
const PLACES = ['a ferrovia velha', 'o kolkhoz', 'as dachas do rio', 'a estrada de Lesnoye', 'o depósito de trem', 'a escola abandonada', 'o posto de gasolina', 'a vila dos lenhadores', 'o hospital rural', 'os arredores de Vostok-12'];
// contrações: de + o = do, em + a = na…
const ctr = (prep, p) => { const m = /^(o|a|os|as) /.exec(p); return m ? { de: 'd', em: 'n' }[prep] + p : prep + ' ' + p; };
const TRIP_EV = ['Tinha pegadas de três dedos na lama. Não fiquei para ver de quem eram.', 'Ouvi aquele zumbido dentro da cabeça e me escondi num porão até passar.', 'Uma patrulha do cordão atirou para o alto. Corri.', 'Nem sinal deles. Só corvos.', 'Achei um carro com as portas abertas e a chave no contato. Ninguém.', 'Um velho que não quis sair da isbá me deu um gole e me mandou embora.', 'A neblina cinzenta desceu de repente. Voltei pelo trilho, contando os dormentes.', 'Vi luzes paradas sobre a floresta. Não eram de avião.', 'Choveu o caminho inteiro. Estou encharcado até os ossos.', 'Um cachorro me seguiu até a cerca e depois voltou para o mato.'];
const LEAVE_LINES = ['Vou dar uma olhada em {p}. Volto antes de escurecer.', 'Se eu não voltar, a minha parte do pão é do gato.', 'Hoje é a minha vez. Vou até {p}.', 'Alguém precisa trazer pregos. Vou eu.'];
const TALK = {
  any: ['Dizem que eles não dormem. Nunca.', 'Mais um inverno destes e eu viro bicho.', 'O meu primo estava em Vostok. Ninguém sabe de nada.', 'Se ouvir zumbido no ouvido, pense numa música. Qualquer uma.', 'Volkov vende até a mãe, mas a munição dele é boa.', 'A doutora Irina não dorme. Fica olhando aquelas amostras.', 'Tolik diz que já viu um deles de perto. Tolik mente.', 'Hoje sonhei com a luz cinzenta de novo.', 'Pelo menos aqui embaixo não chove.', 'Alguém viu a minha colher?', 'Obrigado por nos deixar ficar, batedor.'],
  ref: ['Antes disto eu era {w}. Parece outra vida.', 'Amanhã é a minha vez de sair. Se Deus quiser, volto com alguma coisa.', 'Deixei o que achei no baú, batedor. Pode usar.'],
  cold: ['Está um gelo aqui embaixo. Alguém põe lenha no fogão?', 'Dá para ver o bafo. Isto não é vida.', 'No frio ninguém sara, batedor.'],
  dark: ['Sem diesel, sem luz. Igual 1941, dizia a minha avó.', 'O gerador parou. Escute só o silêncio.', 'Acenda um lampião, pelo amor de Deus.'],
  night: ['Fale baixo, tem gente dormindo.', 'Não consigo dormir. Fico ouvindo a terra.'],
  cat: ['A Murka pegou outro rato. Boa menina.', 'Esse gato come melhor que eu.'],
  volkov: ['Munição não nasce em árvore, batedor.', 'No exército a gente engraxava a bota até de madrugada.', 'Se precisar de algo, já sabe onde estou.', 'Diesel é ouro aqui. Não deixe o gerador ligado à toa.'],
  irina: ['Lave as mãos antes de comer. Sério.', 'Cada amostra que você traz me deixa mais perto da resposta.', 'Durma, batedor. Ferida não fecha com sono atrasado.'],
  tolik: ['Tudo tem preço. Até o silêncio.', 'Psst. Se achar algo brilhante, é comigo.', 'Negócio bom é o que os dois saem achando que ganharam.'],
};
const REF_LOOT = [['caixa', 3], ['geladeira', 2.5], ['ferramentas', 1.5], ['bolsa', 1.5], ['medico', 1], ['armario', 1], ['eletronica', .5], ['corpo', .4]];
const JACKETS = ['#4a4f45', '#5a4a3a', '#3d4a5b', '#5b3a3a', '#4b5a3a', '#6a6455', '#3a3434', '#5a5446'], PANTS = ['#3b3f31', '#2e2e33', '#4a4a44', '#3a3026'];

// ---------- simulação do abrigo (diesel, calor, produção, moradores) ----------
const BASE = {
  news: [],
  fix(s) {
    if (!s.rooms) s.rooms = { hall: 1, dorm: 1, com: 1 };
    if (!s.bs) { s.bs = { t: s.clock, fuel: s.mods.gerador ? 1 : 0, on: 1, bt: 18, stove: 360, lamps: {}, chop: { d: -1, n: 0 } }; for (let i = 0; i < 4; i++) s.bs.lamps[i] = s.clock + 960; }
    if (!s.uaz) s.uaz = { f: 1 };
    if (!s.trunk) s.trunk = newGrid(10, 8); if (!s.bau) s.bau = newGrid(8, 6);
    s.prod = Object.assign({ horta: { a: 0, n: 0, tea: 0 }, destil: { a: 0, in: 0, n: 0 } }, s.prod || {});
    if (s.water.a == null) s.water.a = 0;
    s.refs = s.refs || []; s.arrive = s.arrive || []; s.insQ = s.insQ || [];
    s.radio = Object.assign({ next: s.clock + 480, call: null, on: 1 }, s.radio || {});
    s.kits = s.kits || { p: -1, list: [] }; if (!s.bs.chop) s.bs.chop = { d: -1, n: 0 };
    if (s.kitBak) { s.eq = s.kitBak.eq; s.pockets = s.kitBak.pockets; delete s.kitBak; } // fechou o jogo no meio de uma saída com kit
  },
  say(msg, cls = '') { if (GAME.mode === 'base') toast(msg, cls); else this.news.push([msg, cls]); },
  tankMax() { return [0, 2, 3, 4][S.mods.gerador || 0]; },
  powered() { return !!(S.mods.gerador && S.bs.on && S.bs.fuel > 0); },
  users() { const m = S.mods; let n = 2; if (m.radio) n++; if (m.lab) n++; if (m.descont) n++; if (m.ventilacao) n++; if ((m.agua || 0) >= 2) n++; if (m.horta) n++; if ((m.bancada || 0) >= 2) n++; if ((m.medico || 0) >= 2) n++; return n; },
  rate() { return (.4 + .6 * Math.min(1, this.users() / 8)) / 600 * ((S.mods.gerador || 0) >= 3 ? .85 : 1); }, // galões por minuto
  temp() { return GAME.mode === 'base' && HO.lv === 'sup' ? SV.air() : S.bs ? S.bs.bt : 18; },
  nRefs() { return S.refs.length + S.arrive.length + (S.radio.call ? 1 : 0); },
  firepit() { const h = SV.hour(); return (h >= 18 || h < 1) && S.refs.some(r => !r.away); },
  sim() {
    if (!S || !S.bs) return;
    const bs = S.bs, dt = S.clock - bs.t; bs.t = S.clock; if (dt <= 0) return;
    if (dt > 20) NPC.needSnap = true;
    const rate = this.rate(), on = this.powered(), p = on ? Math.min(dt, bs.fuel / rate) : 0;
    if (on) { bs.fuel = Math.max(0, bs.fuel - p * rate); if (bs.fuel <= 1e-6) { bs.fuel = 0; this.say('O gerador tossiu e parou: acabou o diesel. A luz cai e o bunker vai esfriar.', 'bad'); } }
    const st = Math.min(dt, bs.stove); bs.stove -= st;
    const cuts = [...new Set([0, p, st, dt])].sort((a, b) => a - b);
    for (let i = 0; i < cuts.length - 1; i++) { const a = cuts[i], b = cuts[i + 1], pw = a < p, fire = a < st, tg = fire && pw ? 22 : fire ? 20 : pw ? 17 : 5; bs.bt += (tg - bs.bt) * (1 - Math.exp(-(b - a) / 200)); }
    const off = dt - p;
    for (const id in S.crafts) { const c = S.crafts[id]; if (c && (id === 'bancada' || id === 'medico') && RECIPES[c.r].lv >= 2 && S.clock - dt < c.end) c.end += off; }
    const W = S.water, la = S.mods.agua || 0;
    if (la) { const cap = la >= 2 ? 6 : 3; W.a += la >= 2 ? p / 180 + off / 360 : dt / 360; while (W.a >= 1 && W.n < cap) { W.a--; W.n++; } if (W.n >= cap) W.a = 0; }
    const H = S.prod.horta, lh = S.mods.horta || 0;
    if (lh && p > 0) { H.a += p / (lh >= 2 ? 360 : 480); while (H.a >= 1) { H.a--; H.n = Math.min(8, H.n + 2); if (lh >= 2) H.tea = Math.min(4, H.tea + 1); } }
    const D = S.prod.destil, ld = S.mods.destilaria || 0, capD = ld >= 2 ? 6 : 4;
    if (ld && D.in >= 3 && D.n < capD) { D.a += dt / (ld >= 2 ? 300 : 480); while (D.a >= 1 && D.in >= 3 && D.n < capD) { D.a--; D.in -= 3; D.n++; } }
    if (!ld || D.in < 3 || D.n >= capD) D.a = 0;
    for (const k in bs.lamps) if (bs.lamps[k] <= S.clock) delete bs.lamps[k];
    // moradores
    for (const a of S.arrive) if (S.clock >= a.at) this.arrive(a.r, a.at);
    S.arrive = S.arrive.filter(a => S.clock < a.at);
    for (const r of S.refs) for (let k = 0; k < 24; k++) { if (r.away) { if (S.clock >= r.away) this.back(r, r.away); else break; } else if (S.clock >= r.next) this.leave(r, r.next); else break; }
    if (S.radio.call && S.clock - S.radio.call.t > 720) { S.radio.call = null; this.say('O chamado no rádio sumiu na estática.'); }
    if (S.mods.radio && on && !S.radio.call && S.clock >= S.radio.next) { if (this.nRefs() < 8) this.newCall(); else S.radio.next = S.clock + 1440; }
    for (const q of S.insQ) if (S.clock >= q.at) this.deliver(q.it, `Volkov: "o seguro cobriu". Voltou ${I[q.it.k].n}.`);
    S.insQ = S.insQ.filter(q => S.clock < q.at);
  },
  deliver(it, msg) {
    for (const g of [S.stash, S.trunk, S.bau]) if (findSpot(g, it) || I[it.k].st > 1) { if (!gridAdd(g, it)) { this.say(msg + (g === S.stash ? ' (no depósito)' : g === S.trunk ? ' (no porta-malas do UAZ)' : ' (no baú)'), 'good'); return true; } }
    this.say(msg + ' Mas não havia espaço: perdido.', 'bad'); return false;
  },
  newRef() {
    const used = new Set([...S.refs.map(r => r.n), ...S.arrive.map(a => a.r.n)]), free = REF_NAMES.filter(n => !used.has(n));
    return { id: uid(), n: pick(free.length ? free : REF_NAMES), who: pick(REF_WHO), look: { jacket: pick(JACKETS), pants: pick(PANTS), hat: pick(['gorro', 'ushanka', 'scarf', null, 'cap']) }, away: 0, next: 0, place: '', news: '' };
  },
  addRefs(n, at) { let k = 0; for (let i = 0; i < n; i++) { if (this.nRefs() >= 8) break; S.arrive.push({ r: this.newRef(), at }); k++; } return k; },
  arrive(r, at = S.clock) { r.next = at + rnd(8, 18) * 60; S.refs.push(r); this.say(`${r.n} (${r.who}) chegou ao Posto 7. Moradores: ${S.refs.length}.`, 'good'); if (GAME.mode === 'base') NPC.addRef(r, true); },
  leave(r, at = S.clock) {
    r.place = pick(PLACES); r.away = at + rnd(6, 12) * 60;
    const e = NPC.list.find(e => e.ref === r);
    if (e && GAME.mode === 'base' && S.clock - at < 30) { e.leaving = true; e.gT = 0; NPC.speak(e, pick(LEAVE_LINES).replace('{p}', r.place)); }
  },
  back(r, at = S.clock) {
    r.away = 0; r.next = at + rnd(14, 28) * 60;
    const got = []; let lost = 0;
    if (!chance(.12)) { const n = 1 + (chance(.45) ? 1 : 0) + (chance(.15) ? 1 : 0); for (let i = 0; i < n; i++) { const it = this.refItem(), name = I[it.k].n + (it.n > 1 ? ' x' + it.n : ''); if (gridAdd(S.bau, it)) lost++; else got.push(name); } }
    const ev = pick(TRIP_EV), txt = `Fui até ${r.place}. ${ev} ` + (got.length ? `Trouxe ${got.join(', ')}: está no baú.` : lost ? 'O baú estava cheio e larguei o que trouxe.' : 'Voltei de mãos vazias.');
    r.news = txt;
    this.say(`${r.n} voltou ${ctr('de', r.place)}${got.length ? ` com ${got.length} item(ns) no baú` : ''}.`, got.length ? 'good' : '');
    if (GAME.mode === 'base' && !NPC.list.some(e => e.ref === r)) NPC.addRef(r, true);
  },
  refItem() {
    for (let i = 0; i < 8; i++) { const k = wpick(LOOT[wpick(REF_LOOT)].filter(e => e[1] > 0)), d = I[k]; if (!d || d.p > 16000 || ['chave', 'mapa', 'alienígena'].includes(d.cat) || k === 'docs' || k === 'labdocs') continue; const it = rollItem(k); it.fir = false; return it; }
    return mkItem('cig');
  },
  newCall() { S.radio.call = { r: this.newRef(), place: pick(PLACES), t: S.clock }; S.radio.next = S.clock + rnd(18, 36) * 60; this.say('O rádio chiou: alguém pede abrigo. Atenda no rádio do salão.', 'good'); AU.play('radio'); },
  useMatch() { for (const g of [S.stash, ...carryGrids()]) for (const e of g.items) if (e.it.k === 'matches') { useCharge(e.it); return true; } return false; },
};

// ---------- sprites do abrigo ----------
function bSpr(id, v = 0) {
  const k = 'bs' + id + v; if (ART[k]) return ART[k];
  let s;
  switch (id) {
    case 'fogao': s = sprC(28, 64, b => {
      b('#2a2b2d', 11, 0, 6, 40); b('#3a3b3d', 11, 0, 2, 40); b('#1d1e20', 9, 0, 10, 3); b('#1d1e20', 9, 18, 10, 2);
      b('#26282a', 2, 36, 24, 22); b('#3a3c3f', 2, 36, 24, 3); b('#1b1c1e', 2, 54, 24, 4); b('#151617', 4, 58, 3, 6); b('#151617', 21, 58, 3, 6);
      b(v ? '#ff9a3a' : '#1a1410', 8, 44, 12, 7); b(v ? '#ffd27a' : '#2a201a', 10, 46, 8, 3); b('#4a4c4f', 7, 43, 14, 1); b('#8a8f8f', 21, 47, 3, 1);
    }); break;
    case 'bau': s = sprC(30, 22, b => { b('#5b3a22', 0, 4, 30, 18); b('#6b4a2e', 0, 4, 30, 3); b('#4a2e1a', 0, 0, 30, 6); b('#7a5636', 1, 0, 28, 2); b('#3a3b38', 4, 0, 3, 22); b('#3a3b38', 23, 0, 3, 22); b('#c9a34a', 13, 8, 4, 4); b('#2a1a10', 0, 20, 30, 2); }); break;
    case 'colch': s = sprC(30, 14, b => { b('#8a8572', 0, 2, 30, 12); for (let i = 0; i < 6; i++) b('#6f6a5a', 2 + i * 5, 2, 1, 12); b('#c9c3b1', 2, 3, 7, 5); b('#5b3a3a', 12, 4, 16, 9); }); break;
    case 'ker': s = sprC(14, 24, b => { b('#6b4c33', 0, 14, 14, 10); b('#7d5a3d', 0, 14, 14, 2); b('#4e3725', 0, 22, 14, 2); b('#2a2b2d', 4, 5, 6, 10); b(v ? '#ffc46a' : '#3a3426', 5, 7, 4, 6); b(v ? '#fff0b0' : '#4a4232', 6, 8, 2, 2); b('#2a2b2d', 5, 2, 4, 1); b('#2a2b2d', 4, 3, 1, 3); b('#2a2b2d', 9, 3, 1, 3); }); break;
    case 'rubble': s = sprC(44, 30, b => {
      const R = mulberry(77 + v), cols = ['#6f6f66', '#85857a', '#5a5a52', '#9a9a8e', '#77776c'];
      for (let i = 0; i < 34; i++) { const w = 3 + (R() * 9 | 0), h = 3 + (R() * 6 | 0), px = R() * (44 - w) | 0, cx = px + w / 2, top = 30 - 26 * Math.max(.18, 1 - Math.abs(cx - 22) / 24), py = Math.round(top + R() * Math.max(0, 29 - top - h)); b(cols[i % 5], px, py, w, h); }
      b('#6b4c33', 3, 13, 32, 3); b('#4e3725', 3, 15, 32, 1); b('#7d5a3d', 12, 7, 3, 20); b('#8a3a2a', 30, 4, 2, 16); b('#6d7377', 9, 3, 1, 15);
    }); break;
    case 'sdoor': s = sprC(32, 32, b => {
      b('#3e403c', 0, 0, 32, 12); b('#4a4c48', 0, 0, 32, 2); b('#5a5c55', 2, 12, 28, 20); b('#6a6c64', 2, 12, 28, 2); b('#6b3a22', 5, 18, 7, 5); b('#7a4a2a', 18, 24, 9, 4); b('#5a2f1a', 22, 14, 4, 3);
      for (let i = 0; i < 4; i++) { b('#8a8f8f', 4 + i * 7, 13, 1, 1); b('#8a8f8f', 4 + i * 7, 30, 1, 1); } b('#2a2b2d', 23, 20, 5, 2); for (let i = 0; i < 6; i++) b(i % 2 ? '#6c7377' : '#8d969b', 6 + i * 4, 21, 3, 2);
    }); break;
    case 'blast': s = sprC(32, 32, b => {
      b('#2f3436', 0, 0, 32, 12); b('#3a3f42', 0, 0, 32, 2); for (let i = 0; i < 8; i++) b(i % 2 ? '#c9a34a' : '#1d1e1c', i * 4, 12, 4, 3);
      b('#454c4f', 0, 15, 32, 17); b('#5a6266', 2, 16, 28, 2); b('#2a2e30', 15, 16, 2, 16); b('#8a8f8f', 10, 22, 12, 1); b('#8a8f8f', 15, 18, 2, 9); b('#b3261e', 26, 18, 3, 3);
    }); break;
    case 'b_ent': s = sprC(76, 56, b => {
      b('#7d7f76', 0, 8, 76, 24); b('#8a8c83', 0, 8, 76, 3); b('#6a6c64', 0, 28, 76, 3); b('#5a5c55', 4, 31, 68, 25); b('#4c4e48', 4, 52, 68, 4);
      for (let i = 0; i < 9; i++) b(i % 2 ? '#c9a34a' : '#1d1e1c', 25 + i * 3, 31, 3, 3);
      b('#2f3436', 28, 34, 20, 22); b('#454c4f', 30, 36, 16, 20); b('#8a8f8f', 42, 45, 3, 2); b('#b3261e', 36, 27, 4, 2);
      b('#4c5256', 10, 0, 6, 14); b('#6c7377', 8, 0, 10, 3); b('#3a3f42', 60, 2, 4, 10);
      for (let i = 0; i < 3; i++) { b('#8a7a52', i * 7, 44 + (i % 2) * 2, 7, 6); b('#8a7a52', 55 + i * 7, 44 + (i % 2) * 2, 7, 6); b('#6f6242', i * 7, 49, 7, 1); b('#6f6242', 55 + i * 7, 49, 7, 1); }
    }); break;
    case 'tower': s = sprC(44, 104, b => {
      b('#3a2a1e', 12, 44, 3, 58); b('#3a2a1e', 29, 44, 3, 58); b('#4a3626', 4, 40, 3, 64); b('#4a3626', 37, 40, 3, 64);
      for (let i = 0; i < 10; i++) { b('#5b412c', 7 + i * 3, 46 + i * 5, 3, 2); b('#5b412c', 34 - i * 3, 46 + i * 5, 3, 2); }
      b('#6b4c33', 18, 42, 1, 62); b('#6b4c33', 24, 42, 1, 62); for (let i = 0; i < 10; i++) b('#6b4c33', 18, 46 + i * 6, 7, 1);
      b('#5b412c', 0, 34, 44, 8); b('#6b4c33', 0, 34, 44, 2); b('#4a3626', 0, 20, 2, 14); b('#4a3626', 42, 20, 2, 14); b('#5b412c', 0, 22, 44, 2);
      b('#4f5356', 0, 0, 44, 8); b('#5e6366', 0, 0, 44, 2); b('#4a3626', 2, 8, 2, 14); b('#4a3626', 40, 8, 2, 14); b('#2a2b2d', 31, 24, 8, 6); b('#e8e2cc', 37, 25, 2, 4);
    }); break;
    case 'gate': s = sprC(64, 26, b => {
      const leaf = (x0, w) => { for (let i = 0; i < w; i += 5) { b('#4e4840', x0 + i, 4, 4, 22); b('#5f574c', x0 + i, 4, 1, 22); } b('#3a342c', x0, 9, w, 2); b('#3a342c', x0, 19, w, 2); };
      b('#3a342c', 0, 0, 3, 26); b('#3a342c', 61, 0, 3, 26);
      if (v) { leaf(3, 8); leaf(53, 8); } else { leaf(3, 28); leaf(33, 28); }
    }); break;
    case 'pipe_valve': s = sprC(8, 8, b => { b('#8a3a2a', 0, 3, 8, 2); b('#8a3a2a', 3, 0, 2, 8); b('#5f676b', 2, 2, 4, 4); }); break;
    case 'stump': s = sprC(16, 12, b => { b('#4a3626', 0, 4, 16, 8); b('#8a6a44', 1, 0, 14, 6); b('#6b4c33', 4, 2, 8, 2); b('#8d969b', 9, -0, 2, 4); }); break;
  }
  return ART[k] = s;
}
function drawCat(g, e) {
  const x = Math.round(e.x), y = Math.round(e.y), L = Math.cos(e.face) < 0 ? -1 : 1, t = GAME.t, c1 = '#6a6058', c2 = '#4a423c', c3 = '#8a7e72';
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y, 6, 2, 0, 0, TAU); g.fill();
  if (e.pose === 'sleep') { g.fillStyle = c2; g.fillRect(x - 5, y - 5, 10, 5); g.fillStyle = c1; g.fillRect(x - 4, y - 6, 8, 4); g.fillStyle = c3; g.fillRect(x + L * 2 - 2, y - 7, 4, 3); g.fillStyle = c2; g.fillRect(x - 6, y - 2, 9, 1); return; }
  const fr = e.moving ? Math.floor(e.phase * 1.4) % 2 : 0;
  g.fillStyle = c2; g.fillRect(x - 4, y - 3, 1, 3 - fr); g.fillRect(x + 3, y - 3, 1, 2 + fr); g.fillRect(x - 2, y - 3, 1, 2 + fr); g.fillRect(x + 1, y - 3, 1, 3 - fr);
  g.fillStyle = c1; g.fillRect(x - 5, y - 7, 10, 4); g.fillStyle = c3; g.fillRect(x - 4, y - 7, 8, 1);
  const hx = x + L * 5; g.fillStyle = c1; g.fillRect(hx - 2, y - 10, 5, 4); g.fillRect(hx - 2, y - 11, 1, 1); g.fillRect(hx + 2, y - 11, 1, 1); g.fillStyle = '#c9d14a'; g.fillRect(hx + (L > 0 ? 1 : -1), y - 9, 1, 1);
  g.fillStyle = c2; const tx = x - L * 6; g.fillRect(tx, y - 9 + Math.round(Math.sin(t * 3 + e.off * 5)), 1, 5);
}

// ---------- construção dos níveis ----------
function navGrid(Wd) {
  const N = Wd.W * Wd.H, nav = new Uint8Array(N);
  for (let k = 0; k < N; k++) nav[k] = Wd.solid[k] & SOL.MOVE ? 0 : 1;
  for (const c of Wd.cols) { if (!c.m || c.npc) continue; for (let ty = Math.floor(c.y / T); ty <= Math.floor((c.y + c.h) / T); ty++) for (let tx = Math.floor(c.x / T); tx <= Math.floor((c.x + c.w) / T); tx++) { if (!Wd.inb(tx, ty)) continue; const cx = tx * T + 16, cy = ty * T + 16; if (cx > c.x - 3 && cx < c.x + c.w + 3 && cy > c.y - 3 && cy < c.y + c.h + 3) nav[Wd.idx(tx, ty)] = 0; } }
  return nav;
}
const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function navPath(L, x0, y0, x1, y1) {
  const Wd = L.Wd, W = Wd.W, H = Wd.H, s = clamp(Math.floor(y0 / T), 0, H - 1) * W + clamp(Math.floor(x0 / T), 0, W - 1), t = clamp(Math.floor(y1 / T), 0, H - 1) * W + clamp(Math.floor(x1 / T), 0, W - 1);
  if (s === t) return [[x1, y1]];
  const prev = new Int32Array(W * H).fill(-1), ok = k => L.nav[k] || k === t; prev[s] = s; const q = [s]; let qi = 0, found = false;
  while (qi < q.length) {
    const k = q[qi++]; if (k === t) { found = true; break; } const x = k % W, y = (k / W) | 0;
    for (const [dx, dy] of DIRS8) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const n = ny * W + nx; if (prev[n] >= 0 || !ok(n)) continue; if (dx && dy && (!ok(y * W + nx) || !ok(ny * W + x))) continue; prev[n] = k; q.push(n); }
  }
  if (!found) return [[x1, y1]];
  const out = [[x1, y1]]; let k = prev[t]; while (k !== s) { out.push([(k % W) * T + 16, ((k / W) | 0) * T + 16]); k = prev[k]; }
  return out.reverse();
}
function buildSub() {
  const Wd = new World(SUBW, SUBH, 404, { indoor: true });
  Wd.rect(0, 0, SUBW, SUBH, G.FCONC);
  Wd.building({ x: 0, y: 0, w: SUBW, h: SUBH, mat: WM.BUNK, floor: G.FCONC, doors: [], win: 0, noRoof: true, kind: 'bunker', walls: [
    [10, 1, 10, 11, -1, -1], [27, 1, 27, 11, -1, -1], [38, 1, 38, 11, -1, -1], [1, 12, 15, 12, 5, 12], [22, 12, 31, 12, -1, -1], [34, 12, 46, 12, 42, 12],
    [1, 17, 7, 17, 3, 17], [8, 17, 17, 17, 12, 17], [18, 17, 26, 17, 21, 17], [27, 17, 34, 17, 30, 17], [35, 17, 40, 17, 37, 17], [41, 17, 46, 17, 43, 17],
    [7, 18, 7, 28, -1, -1], [17, 18, 17, 28, -1, -1], [26, 18, 26, 28, -1, -1], [34, 18, 34, 28, -1, -1], [40, 18, 40, 28, -1, -1]] });
  const fl = { hall: G.FTILE, dorm: G.FWOOD, com: G.FLINO, enf: G.FTILE, ref: G.FTILE, lab: G.FTILE, ofi: G.FWOOD };
  for (const id in fl) { const [x0, y0, x1, y1] = ROOMS[id].r; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!Wd.wall[Wd.idx(x, y)]) Wd.g[Wd.idx(x, y)] = fl[id]; }
  // decalques: tapete, faixas do corredor, manchas, poças das goteiras
  Wd.decals.push({ x: 5 * T, y: 5 * T, draw: (g, lx, ly) => { const p = prop('rug', 1); g.drawImage(p.c, lx - p.c.width / 2, ly - p.c.height / 2); } });
  Wd.decals.push({ x: 21 * T, y: 8 * T + 16, draw: (g, lx, ly) => { const p = prop('rug', 2); g.drawImage(p.c, lx - p.c.width / 2, ly - p.c.height / 2); } });
  Wd.decals.push({ x: 24 * T, y: 14 * T + 16, draw: (g, lx, ly) => { g.fillStyle = 'rgba(200,170,60,.28)'; for (let i = 0; i < 46; i++) if (i % 3 < 2) g.fillRect(lx - 23 * T + i * T, ly + 26, 22, 3); } });
  for (const [x, y] of DRIPS) Wd.decals.push({ x, y, draw: (g, lx, ly) => { g.fillStyle = 'rgba(40,60,70,.35)'; g.beginPath(); g.ellipse(lx, ly, 12, 5, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(120,150,160,.12)'; g.beginPath(); g.ellipse(lx - 2, ly - 1, 6, 2, 0, 0, TAU); g.fill(); } });
  for (let i = 0; i < 40; i++) { const sx = (2 + (i * 7) % 44) * T + (i * 13) % 28, sy = (2 + (i * 11) % 26) * T; Wd.decals.push({ x: sx, y: sy, draw: (g, lx, ly) => { g.fillStyle = 'rgba(0,0,0,.13)'; g.beginPath(); g.ellipse(lx, ly, 8 + i % 7, 4 + i % 4, 0, 0, TAU); g.fill(); } }); }
  Wd.decals.push({ x: 12 * T, y: 22 * T, draw: (g, lx, ly) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#c9a34a' : '#1d1e1c'; g.globalAlpha = .45; g.fillRect(lx - 64 + i * 16, ly + 44, 16, 4); } g.globalAlpha = 1; } });
  // mobília
  const P = (k, x, y, v) => Wd.prop(x, y, k, { v: v ?? (x >> 3) % 4 });
  P('table', 21 * T, 8 * T + 26); P('chair', 19 * T + 22, 8 * T + 22); P('chair', 22 * T + 10, 8 * T + 22); P('bench', 15 * T + 8, 9 * T + 24); P('shelf', 25 * T, 1 * T + 30); P('crate', 26 * T, 10 * T + 30); P('barrel', 11 * T + 16, 9 * T + 6);
  for (const [i, [x, y]] of COTS.entries()) P('bed', x, y, i % 4);
  P('wardrobe', 9 * T, 1 * T + 30, 1); P('crate', 1 * T + 16, 11 * T + 26);
  for (const id in TR_STALL) { const [x] = TR_STALL[id]; P('desk', x, 5 * T + 26); P(id === 'irina' ? 'medcab' : id === 'volkov' ? 'locker' : 'shelf', x, 2 * T + 10); P('bed', TR_BED[id][0], TR_BED[id][1], 2); }
  P('crate_mil', 28 * T + 20, 7 * T + 20); P('crate', 37 * T, 7 * T + 26); P('barrel', 37 * T + 8, 9 * T + 4);
  P('bed', 45 * T, 8 * T + 26, 3); P('medcab', 40 * T + 8, 1 * T + 28); P('table', 44 * T, 4 * T + 28);
  P('barrel', 14 * T, 26 * T + 24); P('barrel', 15 * T, 26 * T + 28); P('barrel', 13 * T + 8, 27 * T + 26); P('toolbox', 9 * T, 27 * T + 26); P('crate', 16 * T, 23 * T + 26);
  P('shelf', 19 * T, 18 * T + 30); P('crate', 25 * T, 26 * T + 30); P('logs', 23 * T, 27 * T + 26); P('toolbox', 18 * T + 20, 24 * T + 28);
  P('table', 29 * T, 25 * T + 24); P('table', 32 * T, 25 * T + 24); P('fridge', 33 * T + 8, 23 * T); P('barrel', 27 * T + 12, 27 * T + 28);
  P('barrel', 39 * T + 8, 26 * T + 28); P('crate', 36 * T, 25 * T + 26);
  P('crate_mil', 41 * T + 20, 18 * T + 30); P('crate_mil', 46 * T, 25 * T + 10);
  P('locker', 1 * T + 12, 16 * T + 28); P('crate', 46 * T, 16 * T + 28); P('crate_mil', 14 * T, 16 * T + 28); P('barrel', 35 * T, 16 * T + 24);
  P('crate', 3 * T, 22 * T); P('shelf', 2 * T, 18 * T + 30);
  // colisores fixos
  const CW = { beliche: 30, medico: 56, cozinha: 56, agua: 26, gerador: 50, bancada: 60, ventilacao: 34, estoque: 60, radio: 44, tiro: 40, horta: 56, destilaria: 36 };
  for (const [id, [x, y]] of Object.entries(ST_AT)) Wd.cols.push({ x: x - CW[id] / 2, y: y - 26, w: CW[id], h: 26, m: 1, b: 0 });
  Wd.cols.push({ x: LADDER[0] - 32, y: LADDER[1] - 58, w: 64, h: 56, m: 1, b: 1 });
  Wd.cols.push({ x: STOVE[0] - 12, y: STOVE[1] - 18, w: 24, h: 18, m: 1, b: 1 }); Wd.cols.push({ x: BAU[0] - 15, y: BAU[1] - 12, w: 30, h: 12, m: 1, b: 0 });
  for (const [x, y] of B_KER) Wd.cols.push({ x: x - 7, y: y - 8, w: 14, h: 8, m: 1, b: 0 });
  for (const id in ROOMS) { const R = ROOMS[id]; if (R.door && !roomOpen(id)) { const [dx, dy] = R.door; Wd.cols.push({ x: dx * T, y: dy * T, w: T, h: T, m: 1, b: 1 }); } }
  Wd.finalize();
  return { id: 'sub', Wd, nav: navGrid(Wd) };
}
function buildSup() {
  const Wd = new World(SUPW, SUPH, 707, {});
  Wd.rect(6, 5, 28, 19, G.DIRT);
  for (const [x, y, r] of [[9, 17, 3], [30, 7, 2], [12, 7, 2], [31, 22, 2], [16, 22, 2]]) Wd.blob(x, y, r, G.GRASS, .5);
  Wd.road(20, 27, 20, 11, 2, G.GRAVEL); Wd.road(21, 12, 28, 12, 2, G.GRAVEL); Wd.road(20, 27, 20, 25, 2, G.DIRT);
  Wd.rect(23, 16, 8, 5, G.FIELD);
  Wd.building({ x: 24, y: 5, w: 8, h: 6, mat: WM.BRICK, floor: G.FCONC, doors: [['S', 3], ['S', 4]], win: .35, roof: 'tin', name: 'Garagem', kind: 'garage' });
  Wd.fence(5, 4, 34, 4, 'wood'); Wd.fence(5, 24, 34, 24, 'wood', [14, 15]); Wd.fence(5, 5, 5, 23, 'wood'); Wd.fence(34, 5, 34, 23, 'wood');
  for (let y = 0; y < SUPH; y++) for (let x = 0; x < SUPW; x++) {
    const out = x < 5 || x > 34 || y < 4 || y > 24; if (!out || (x >= 18 && x <= 21 && y >= 24)) continue;
    if (hash2(x, y, 7) < .42) { const r = hash2(x, y, 9), kind = r < .55 ? 'pine' : r < .85 ? 'birch' : 'dead'; Wd.tree(x * T + 8 + hash2(x, y, 3) * 16, y * T + 20 + hash2(x, y, 4) * 10, kind); }
  }
  Wd.tree(31 * T, 22 * T + 20, 'birch'); Wd.tree(7 * T + 8, 14 * T, 'birch');
  Wd.vehicle(UAZ_AT[0], UAZ_AT[1], 'uaz', '#56603e', 1);
  const P = (k, x, y, v) => Wd.prop(x, y, k, { v: v ?? (x >> 3) % 4 });
  P('desk', 25 * T + 18, 6 * T + 26); P('barrel', 30 * T + 12, 6 * T + 26, 1); P('barrel', 30 * T + 12, 7 * T + 22, 1); P('toolbox', 25 * T + 12, 9 * T + 26); P('crate', 30 * T + 8, 9 * T + 26);
  P('logs', 7 * T + 8, 21 * T + 20); P('well', 11 * T, 12 * T + 26); P('outhouse', 32 * T + 8, 21 * T + 24); P('lamp', POST[0], POST[1]); P('pole', 23 * T, 6 * T + 26);
  P('bench', FIREPIT[0], 13 * T + 18); P('bench', FIREPIT[0], 15 * T + 20); P('barrel', 33 * T, 8 * T + 26); P('barrel', 33 * T, 9 * T + 26, 2); P('crate', 22 * T + 10, 7 * T + 26); P('crate_mil', 6 * T + 20, 6 * T + 26);
  for (let i = 0; i < 18; i++) { const cx = (23 + (i % 6) * 1.3 + .3) * T, cy = (16 + Math.floor(i / 6) * 1.6 + .5) * T; Wd.decals.push({ x: cx, y: cy, draw: (g, lx, ly) => { g.fillStyle = '#3e5a32'; g.beginPath(); g.ellipse(lx, ly, 7, 5, 0, 0, TAU); g.fill(); g.fillStyle = '#5a7a44'; g.beginPath(); g.ellipse(lx - 1, ly - 1, 4, 3, 0, 0, TAU); g.fill(); } }); }
  Wd.cols.push({ x: HATCH[0] - 36, y: HATCH[1] - 34, w: 72, h: 30, m: 1, b: 1 });
  Wd.cols.push({ x: TOWER[0] - 20, y: TOWER[1] - 10, w: 40, h: 10, m: 1, b: 0 });
  Wd.cols.push({ x: GATE_AT[0] - 32, y: 24 * T + 8, w: 64, h: 16, m: 1, b: 0, npc: 1 });
  for (const [x, y] of LINE) Wd.cols.push({ x: x - 3, y: y - 4, w: 6, h: 4, m: 1, b: 0 });
  Wd.cols.push({ x: FIREPIT[0] - 10, y: FIREPIT[1] - 5, w: 20, h: 8, m: 1, b: 0 });
  Wd.finalize();
  return { id: 'sup', Wd, nav: navGrid(Wd) };
}

// ---------- moradores, comerciantes e o gato ----------
const NPC = {
  list: [], needSnap: false, syncT: 0,
  mk(o) { return Object.assign({ lv: 'sub', x: 0, y: 0, path: [], plv: null, goal: null, gk: '', pose: 'stand', face: Math.PI / 2, phase: 0, moving: false, say: null, sayCD: rnd(3, 12), off: rnd(-.35, .35), gT: 0, breathT: rnd(0, 3), idx: 0 }, o); },
  init() {
    this.list = [];
    for (const id in TRADERS) this.list.push(this.mk({ kind: 'tr', id, tr: id, name: TRADERS[id].n.split(' ').pop(), look: TRADERS[id].look, spd: 34 }));
    for (const r of S.refs) if (!r.away) this.addRef(r, false);
    this.list.push(this.mk({ kind: 'cat', id: 'cat', name: 'Murka', spd: 30, look: null }));
    this.snapAll();
  },
  addRef(r, walkIn) {
    const e = this.mk({ kind: 'ref', id: r.id, ref: r, name: r.n, look: r.look, spd: 34 + rnd(-4, 6), idx: Math.max(0, S.refs.indexOf(r)) });
    if (walkIn) { e.lv = 'sup'; [e.x, e.y] = GATE_OUT; e.gT = 0; } else this.snap(e);
    this.list.push(e); return e;
  },
  snap(e) { const g = this.goalFor(e); e.goal = g; e.gk = g.key; e.lv = g.lv; e.x = g.x; e.y = g.y; e.path = []; e.plv = null; e.pose = g.p; if (g.fx != null) e.face = Math.atan2(g.fy - g.y, g.fx - g.x); },
  snapAll() { for (const e of this.list) if (!e.leaving) this.snap(e); },
  sync() {
    for (const e of this.list) if (e.kind === 'ref' && e.ref.away && !e.leaving) { e.leaving = true; e.gT = 0; }
    for (const r of S.refs) if (!r.away && !this.list.some(e => e.ref === r)) this.addRef(r, true);
    this.list = this.list.filter(e => !e.gone && (e.kind !== 'ref' || S.refs.includes(e.ref)));
  },
  seat(e, kind) {
    const i = e.kind === 'tr' ? ['volkov', 'irina', 'tolik'].indexOf(e.tr) : 3 + e.idx;
    const L = kind === 'meal' ? (roomOpen('ref') ? REF_SEATS : HALL_SEATS) : kind === 'fire' ? FIRE_SEATS : [...HALL_SEATS, ...STOVE_SEATS];
    const s = L[(i * 3 + (kind === 'eve' ? SV.day() : 0)) % L.length]; return { ...s, key: kind + L.indexOf(s) };
  },
  actOK(a) { return (!a.room || roomOpen(a.room)) && (a.key !== 'torre' || !this.list.some(e => e.act === a && e.goal && e.goal.key === 'torre' && e !== this.cur)); },
  pickAct(e) { this.cur = e; const L = ACTS.filter(a => this.actOK(a) && !this.list.some(o => o !== e && o.act === a)); return L.length ? pick(L) : HALL_SEATS[e.idx % HALL_SEATS.length]; },
  goalFor(e) {
    const h = (SV.hour() + e.off + 24) % 24;
    if (e.kind === 'cat') return this.catGoal(e);
    if (e.kind === 'tr') {
      const id = e.tr;
      if (h >= 22 || h < 6.5) return { lv: 'sub', x: TR_BED[id][0], y: TR_BED[id][1] - 8, p: 'sleep', key: 'cama', bed: 1 };
      if (h < 7.5 || (h >= 13 && h < 13.8)) return this.seat(e, 'meal');
      if (h >= 19.5) return this.seat(e, 'eve');
      return { lv: 'sub', x: TR_STALL[id][0], y: TR_STALL[id][1], p: 'stand', fx: TR_STALL[id][0], fy: TR_STALL[id][1] + 40, key: 'balcao' };
    }
    if (e.leaving) return { lv: 'sup', x: GATE_OUT[0], y: GATE_OUT[1], p: 'stand', key: 'fora' };
    if (h >= 23 || h < 6) { const c = COTS[e.idx % COTS.length]; return { lv: 'sub', x: c[0], y: c[1] - 8, p: 'sleep', key: 'catre', bed: 1 }; }
    if (h < 8 || (h >= 13 && h < 14)) return this.seat(e, 'meal');
    if (h >= 19) return this.seat(e, (e.idx + SV.day()) % 3 === 0 ? 'fire' : 'eve');
    if (!e.act || S.clock >= e.actT || !this.actOK(e.act)) { e.act = this.pickAct(e); e.actT = S.clock + rnd(60, 180); }
    return e.act;
  },
  catGoal(e) {
    if (!e.cg || S.clock >= e.cgT) {
      const L = [[18 * T, 6 * T], [24 * T, 9 * T], [5 * T, 9 * T + 16], [13 * T, 10 * T], [30 * T, 9 * T], [20 * T, 15 * T], [8 * T, 4 * T]];
      if (roomOpen('ref')) L.push([30 * T, 22 * T]);
      const warm = S.bs.stove > 0 && (SV.isNight() || S.bs.bt < 14);
      e.cg = warm || chance(.25) ? { lv: 'sub', x: STOVE[0] + 22, y: STOVE[1] + 8, p: 'sleep', key: 'fogao' } : (() => { const [x, y] = pick(L); return { lv: 'sub', x, y, p: chance(.5) ? 'sleep' : 'stand', key: 'gato' + x + y }; })();
      e.cgT = S.clock + rnd(20, 70);
    }
    return e.cg;
  },
  route(e) {
    const g = e.goal, same = g.lv === e.lv, [tx, ty] = same ? [g.x, g.y] : e.lv === 'sub' ? LADDER_AT : HATCH_AT;
    e.path = navPath(HO.levels[e.lv], e.x, e.y, tx, ty); e.plv = same ? null : g.lv;
  },
  walk(e, dt) {
    if (!e.path.length) {
      if (e.plv) { e.lv = e.plv; [e.x, e.y] = e.lv === 'sup' ? HATCH_AT : LADDER_AT; e.plv = null; this.route(e); return; }
      e.moving = false; const g = e.goal;
      if (g) { e.pose = g.p; if (g.fx != null) e.face = Math.atan2(g.fy - e.y, g.fx - e.x); }
      if (e.leaving && g && g.key === 'fora') e.gone = true;
      return;
    }
    const [px, py] = e.path[0], dx = px - e.x, dy = py - e.y, d = Math.hypot(dx, dy), st = e.spd * dt;
    e.moving = true; e.pose = 'walk'; e.phase += dt * e.spd / 14; if (d > .5) e.face = Math.atan2(dy, dx);
    if (d <= st) { e.x = px; e.y = py; e.path.shift(); } else { e.x += dx / d * st; e.y += dy / d * st; }
  },
  update(dt) {
    if (this.needSnap) { this.needSnap = false; this.snapAll(); }
    if ((this.syncT -= dt) <= 0) { this.syncT = 1; this.sync(); }
    const P = HO.P;
    for (const e of this.list) {
      if ((e.gT -= dt) <= 0) { e.gT = .7 + Math.random() * .3; const g = this.goalFor(e); if (g.key !== e.gk || !e.goal || g.lv !== e.goal.lv) { e.goal = g; e.gk = g.key; this.route(e); } }
      this.walk(e, dt);
      if (e.say && GAME.t > e.say.until) e.say = null;
      if (e.lv !== HO.lv || uiOpen() || e.pose === 'sleep') continue;
      const d = dist(e.x, e.y, P.x, P.y);
      if (e.kind === 'cat') { if (d < 90 && (e.sayCD -= dt) <= 0) { e.sayCD = rnd(14, 40); AU.play('meow', .35); this.speak(e, pick(['Miau.', 'Mrrr.', 'Prrr.'])); } continue; }
      if (d < 170 && (e.sayCD -= dt) <= 0 && !e.say && this.list.filter(o => o.say).length < 2) { e.sayCD = rnd(18, 40); this.chat(e); }
    }
    this.list = this.list.filter(e => !e.gone);
  },
  speak(e, text) { e.say = { text, until: GAME.t + 3 + text.length * .045 }; },
  chat(e) {
    if (e.ref && e.ref.news) { this.speak(e, e.ref.news); e.ref.news = ''; return; }
    const L = [...(e.kind === 'tr' ? TALK[e.tr] : TALK.ref.map(s => s.replace('{w}', e.ref.who))), ...TALK.any];
    if (HO.lv === 'sub' && S.bs.bt < 12) L.push(...TALK.cold, ...TALK.cold); if (HO.lv === 'sub' && S.mods.gerador && !BASE.powered()) L.push(...TALK.dark, ...TALK.dark);
    if (SV.isNight()) L.push(...TALK.night); if (chance(.15)) L.push(...TALK.cat);
    this.speak(e, pick(L));
  },
  ents(ents, lv) {
    for (const e of this.list) {
      if (e.lv !== lv || e.pose === 'guard') continue;
      if (e.kind === 'cat') { ents.push({ y: e.y + (e.pose === 'sleep' ? 2 : 0), draw: g => drawCat(g, e) }); continue; }
      if (e.pose === 'sleep') { ents.push({ y: e.y + 9, draw: g => { drawHuman(g, e.x, e.y, { ...e.look, aim: Math.PI / 2, moving: false, phase: 0 }); g.fillStyle = '#4a4f45'; g.fillRect(Math.round(e.x) - 8, Math.round(e.y) - 13, 16, 14); g.fillStyle = '#5a6050'; g.fillRect(Math.round(e.x) - 8, Math.round(e.y) - 13, 16, 2); } }); continue; }
      const work = e.pose === 'work', tool = work && e.goal && e.goal.tool;
      ents.push({ y: e.y, draw: g => drawHuman(g, e.x, e.y, { ...e.look, aim: e.face, moving: e.moving, phase: e.phase, crouch: e.pose === 'sit' || (work && !tool && Math.sin(GAME.t * 2.2 + e.off * 9) > 0), gun: tool || null, swing: tool ? Math.max(0, Math.sin(GAME.t * 4 + e.off * 7)) * -1.2 : 0 }) });
    }
  },
  guard() { return this.list.find(e => e.lv === 'sup' && e.pose === 'guard' && !e.moving); },
};

// ---------- o abrigo andável: níveis, ações no objeto, luz e efeitos ----------
Object.assign(HO, {
  lv: 'sub', levels: {}, act: null, parts: [], dripT: DRIPS.map(() => rnd(0, 4)), radioT: 0, radioI: 0, steamT: 0, sleepAt: null,
  L() { return this.levels[this.lv]; },
  // o pátio acompanha a estação (neve, folhas); o bunker não muda
  build() { this.sK = WSEASON = ZN.seasonAt().k; this.levels = { sub: buildSub(), sup: buildSup() }; this.Wd = this.levels[this.lv].Wd; },
  rebuild(id) { if (id === 'sup') this.sK = WSEASON = ZN.seasonAt().k; this.levels[id] = id === 'sub' ? buildSub() : buildSup(); if (this.lv === id) this.Wd = this.levels[id].Wd; },
  enter(from) {
    BASE.sim(); this.build();
    GAME.mode = 'base'; GAME.paused = false; INV.hide(); closePanel(); setZoom(1.3); this.act = null; this.parts = [];
    $('#hud').classList.add('hidden'); $('#bhud').classList.remove('hidden'); $('#mapov').classList.add('hidden');
    S.pockets.w = hasPerk('bolsos') ? 5 : 4; S.stash.h = [30, 30, 44, 60][S.mods.estoque] || 30;
    let irina = null; if (from !== 'new') { const tr = SV.treat(); SV.restore(); if (tr.length && from === 'raid') irina = [`Irina tratou você: ${tr.join(', ')}.`, 'good']; }
    if (from === 'raid') { this.goLevel('sup', GSPAWN); this.P.aim = Math.PI; AU.play('engine', .6); } else this.goLevel('sub', BSPAWN);
    NPC.init(); this.hud(); ZN.seasonNews(); save();
    const N = BASE.news.splice(0), more = N.length > 4; if (irina) N.push(irina); if (N.length) { const show = N.slice(-(irina ? 5 : 4)); show.forEach(([m, c], i) => setTimeout(() => toast(m, c), 400 + i * 700)); if (more) setTimeout(() => toast(`… e mais ${N.length - show.length} novidade(s) enquanto você esteve fora.`), 400 + show.length * 700); }
  },
  goLevel(id, at) {
    this.lv = id; this.Wd = this.levels[id].Wd; [this.P.x, this.P.y] = at; this.P.aim = id === 'sub' ? Math.PI / 2 : this.P.aim;
    this.cam.x = this.P.x - VW / 2; this.cam.y = this.P.y - VH / 2; this.parts = [];
    AU.setAmb(id === 'sup' ? 'yard' : 'base'); this.hum();
  },
  hum() { AU.setHum(GAME.mode === 'base' && BASE.powered() ? (this.lv === 'sub' ? .05 : .012) : 0); },
  hud() {
    if (GAME.mode !== 'base') return;
    if (this.sK && ZN.seasonAt().k !== this.sK) { this.rebuild('sup'); NPC.needSnap = true; ZN.seasonNews(); const N = BASE.news.splice(0); N.forEach(([m, c]) => toast(m, c)); }
    $('#bh-lv').textContent = S.level; $('#bh-xp').style.width = (100 * S.xp / xpForLevel(S.level)).toFixed(1) + '%'; $('#bh-rub').textContent = fmt(money());
    const bt = S.bs.bt, pw = BASE.powered(), gl = S.mods.gerador ? `Diesel <b class="${S.bs.fuel < .3 ? 'bad' : ''}">${S.bs.fuel.toFixed(1).replace('.', ',')}/${BASE.tankMax()}</b>${pw ? '' : S.bs.on ? ' (parado)' : ' (desligado)'}` : 'Sem gerador';
    $('#bh-vit').innerHTML = `<b>${SV.stamp()}</b> · ${ZN.seasonLabel()} · Vida <b>${Math.round(S.hp)}/${maxHp()}</b> · Abrigo <b class="${bt < 8 ? 'bad' : bt < 14 ? 'am' : ''}">${Math.round(bt)} °C</b> · ${gl}${(c => c.meal || c.rest ? ` · Bônus: <b class="good">${[c.meal && 'refeição quente', c.rest && 'descansado'].filter(Boolean).join(', ')}</b>` : '')(UAZ.comfort())}`;
    const ch = SV.chipsHTML(false); if (this.chipsH !== ch) { this.chipsH = ch; $('#bh-st').innerHTML = ch; }
    const p = perkPts(); $('#bh-pts').textContent = p > 0 ? `${p} ponto(s) de talento — tecla C` : '';
  },
  // ---------- ações com animação ----------
  doAct(name, t, pose, fn, o = {}) { closePanel(); INV.hide(); hint(null); this.act = { name, t: 0, max: t, pose, fn, ...o }; },
  climb(to) {
    this.doAct(to === 'sup' ? 'Subindo a escada' : 'Descendo a escada', 1.1, 'climb', () => { SV.fade = 1; this.goLevel(to, to === 'sup' ? [HATCH_AT[0], HATCH_AT[1] + 10] : [LADDER_AT[0], LADDER_AT[1] + 12]); AU.play('door', .5); });
    for (let i = 0; i < 4; i++) setTimeout(() => AU.play('stepwood', .5), i * 250);
  },
  // ---------- pontos de interação ----------
  spotsNow() {
    const L = [], lv = this.lv;
    if (lv === 'sub') {
      for (const [id, [x, y]] of Object.entries(ST_AT)) if (roomOpen(MOD_ROOM[id])) L.push({ k: 'st', id, x, y: y + 10, ly: y - 48 });
      for (const id in ROOMS) { const R = ROOMS[id]; if (R.door && !roomOpen(id)) { const [x, y] = doorSpot(id); L.push({ k: R.kind === 'lacre' ? 'lab' : 'room', id, x, y, ly: y - 30 }); } }
      L.push({ k: 'ladder', x: LADDER_AT[0], y: LADDER_AT[1], ly: LADDER[1] - 62 }, { k: 'stove', x: STOVE[0], y: STOVE[1] + 6, ly: STOVE[1] - 66 }, { k: 'bau', x: BAU[0], y: BAU[1] + 6, ly: BAU[1] - 26 });
      B_KER.forEach(([x, y], i) => { if (roomOpen(roomAt(x, y))) L.push({ k: 'lamp', i, x, y: y + 6, ly: y - 28, r: 34 }); });
      if (!S.mods.beliche) L.push({ k: 'colch', x: COLCH[0], y: COLCH[1] + 8, ly: COLCH[1] - 18 });
    } else L.push({ k: 'hatch', x: HATCH_AT[0], y: HATCH_AT[1], ly: HATCH[1] - 60 }, { k: 'uaz', x: UAZ_SPOT[0], y: UAZ_SPOT[1], ly: UAZ_AT[1] - 40 }, { k: 'stump', x: STUMP[0] + 14, y: STUMP[1] + 4, ly: STUMP[1] - 30, r: 30 });
    for (const e of NPC.list) if (e.lv === lv && e.pose !== 'guard') L.push({ k: e.kind === 'tr' ? 'tr' : e.kind, id: e.tr || e.id, e, x: e.x, y: e.y, ly: e.y - (e.kind === 'cat' ? 18 : 34), r: e.kind === 'tr' && e.pose !== 'sleep' && dist(e.x, e.y, TR_STALL[e.tr][0], TR_STALL[e.tr][1]) < 4 ? 64 : 40 });
    return L;
  },
  spotName(s) {
    switch (s.k) {
      case 'st': return MODS[s.id].n + (S.mods[s.id] ? ' ' + S.mods[s.id] : '');
      case 'room': return `${ROOMS[s.id].n} · ${ROOMS[s.id].kind === 'porta' ? 'porta emperrada' : 'entulho'}`;
      case 'lab': return 'Porta blindada';
      case 'ladder': return 'Escada · superfície'; case 'hatch': return 'Entrada do bunker'; case 'uaz': return 'UAZ-469';
      case 'stove': return 'Fogão a lenha'; case 'bau': return 'Baú dos moradores'; case 'colch': return 'Colchonete';
      case 'lamp': return 'Lampião'; case 'stump': return 'Toco de rachar lenha'; case 'tr': return TRADERS[s.id].n; case 'ref': return s.e.name; case 'cat': return 'Murka';
    }
    return '';
  },
  spotHint(s) {
    switch (s.k) {
      case 'st': return `<b>E</b> ${MODS[s.id].n}${S.mods[s.id] ? ' · nível ' + S.mods[s.id] : ' · construir'}`;
      case 'room': return `<b>E</b> ${ROOMS[s.id].n}: ${ROOMS[s.id].kind === 'porta' ? 'forçar a porta emperrada' : 'desentulhar'}`;
      case 'lab': return `<b>E</b> Laboratório: cortar a solda da porta blindada${BASE.powered() ? '' : ' (precisa do gerador ligado)'}`;
      case 'ladder': return '<b>E</b> Subir para a superfície'; case 'hatch': return '<b>E</b> Descer ao bunker';
      case 'uaz': return '<b>E</b> UAZ-469 · sair para a zona';
      case 'stove': return `<b>E</b> Fogão a lenha · ${S.bs.stove > 0 ? 'aceso, ' + SV.dur(S.bs.stove) : 'apagado'}`;
      case 'bau': return `<b>E</b> Baú dos moradores · ${S.bau.items.length} item(ns)`;
      case 'colch': return '<b>E</b> Deitar no colchonete';
      case 'stump': { const c = S.bs.chop, n = c.d === SV.day() ? c.n : 0; return n >= CHOP_DAY ? 'A madeira seca do pátio acabou por hoje' : `<b>E</b> Rachar lenha (machado, 1 h) · hoje ${n}/${CHOP_DAY}`; }
      case 'lamp': return `<b>E</b> ${S.bs.lamps[s.i] ? 'Apagar' : 'Acender'} o lampião`;
      case 'tr': return `<b>E</b> Falar com ${TRADERS[s.id].n}${s.e.pose === 'sleep' ? ' (dormindo)' : ''}`;
      case 'ref': return `<b>E</b> Conversar com ${s.e.name} · ${s.e.ref.who}`;
      case 'cat': return '<b>E</b> Fazer carinho na Murka';
    }
    return '';
  },
  interact(s) {
    AU.play('ui');
    switch (s.k) {
      case 'st': this.openStation(s.id); break;
      case 'tr': if (s.e.pose === 'sleep') toast(`${TRADERS[s.id].n} acorda resmungando.`); this.openTrader(s.id); break;
      case 'room': this.roomPanel(s.id); break;
      case 'lab': this.roomPanel(s.id); break;
      case 'ladder': this.climb('sup'); break;
      case 'hatch': this.climb('sub'); break;
      case 'stove': this.stovePanel(); break;
      case 'bau': INV.show({ title: 'Baú dos moradores', sub: 'o que os refugiados trazem das expedições', grid: S.bau }); break;
      case 'colch': panel('Colchonete', '<p class="mut">Um colchão de palha no chão do dormitório. Construa os beliches para dormir melhor.</p>' + SV.sleepHTML(), null, 'colch'); break;
      case 'lamp': this.lamp(s.i); break;
      case 'uaz': UAZ.open(); break;
      case 'stump': this.chop(); break;
      case 'ref': NPC.chat(s.e); s.e.sayCD = rnd(18, 40); s.e.face = Math.atan2(this.P.y - s.e.y, this.P.x - s.e.x); break;
      case 'cat': NPC.speak(s.e, 'Prrr.'); AU.play('meow', .5); this.doAct('Fazendo carinho', 1.2, 'crouch', () => { }); break;
    }
  },
  lamp(i) {
    if (S.bs.lamps[i]) { this.doAct('Apagando o lampião', .6, 'light', () => { delete S.bs.lamps[i]; save(); }); return; }
    if (!haveCount('matches')) { toast('Sem fósforos para acender o lampião.', 'bad'); AU.play('deny'); return; }
    this.doAct('Acendendo o lampião', 1.4, 'light', () => { if (!BASE.useMatch()) return; S.bs.lamps[i] = S.clock + 960; AU.play('match'); save(); });
  },
  chop() {
    const c = S.bs.chop; if (c.d !== SV.day()) { c.d = SV.day(); c.n = 0; }
    if (c.n >= CHOP_DAY) { toast('A madeira seca do pátio acabou por hoje. Amanhã tem mais.'); AU.play('deny'); return; }
    if (!this.hasTool('hatchet') && !this.hasTool('fireaxe')) { toast('Precisa de um machado (machadinha ou machado de incêndio).', 'bad'); AU.play('deny'); return; }
    this.doAct('Rachando lenha', 3, 'chop', () => {
      SV.advance(60, { work: true }); c.n += 2; gainSk('forca', 6);
      const it = mkItem('firewood', 2), left = carryAdd(it); if (left) addMany(S.stash, 'firewood', left);
      toast(`+2 lenha${left ? ' (no depósito)' : ''}. Hoje: ${c.n}/${CHOP_DAY}.`, 'good'); AU.play('pickup'); save();
    });
  },
  // ---------- salas bloqueadas ----------
  hasTool(k) { return haveCount(k) > 0 || (S.eq.melee && S.eq.melee.k === k); },
  roomPanel(id) {
    const R = ROOMS[id], tool = R.tool, okT = this.hasTool(tool), okP = !R.pw || BASE.powered(), ok = okT && okP && R.req.every(([k, n]) => haveCount(k) >= n);
    const mods = Object.keys(MOD_ROOM).filter(m => MOD_ROOM[m] === id).map(m => MODS[m].n).join(', ');
    const h = `<p>${R.kind === 'lacre' ? 'Porta blindada do exército, soldada por fora. Com o gerador ligado, um disco de corte improvisado vence a solda; o pé de cabra termina o serviço.' : R.kind === 'porta' ? 'A porta de aço está emperrada: a ferrugem comeu as dobradiças e o batente cedeu.' : 'O teto cedeu aqui. Concreto, ferragem e terra até a porta.'}</p>${R.pw ? `<div class="req"><span class="${okP ? 'ok' : 'no'}">Gerador ligado</span></div>` : ''}
      <p class="mut">Lá dentro: ${mods}.</p><h3>Para abrir</h3>${reqChips(R.req)}
      <div class="req"><span class="${okT ? 'ok' : 'no'}">${icon(tool)}${I[tool].n} (ferramenta, não gasta)</span></div>
      <p>Trabalho: <b>${R.h} h</b> do relógio.</p>
      <div class="row"><button class="pri" data-act="room:${id}" ${ok ? '' : 'disabled'}>${R.kind === 'lacre' ? 'Cortar a solda' : R.kind === 'porta' ? 'Forçar a porta' : 'Desentulhar'}</button></div>`;
    panel(R.n, h, null, 'room:' + id);
  },
  openRoom(id) {
    const R = ROOMS[id]; if (roomOpen(id) || !this.hasTool(R.tool) || (R.pw && !BASE.powered()) || !R.req.every(([k, n]) => haveCount(k) >= n)) return;
    this.doAct(R.kind === 'lacre' ? 'Cortando a solda' : R.kind === 'porta' ? 'Forçando a porta' : 'Desentulhando', 3.2, R.kind === 'ent' ? 'dig' : 'pry', () => {
      for (const [k, n] of R.req) takeItems(k, n);
      S.rooms[id] = 1; SV.advance(R.h * 60, { work: true }); SV.fade = 1.4;
      this.rebuild('sub'); NPC.needSnap = true; gainSk('vigor', R.h * 3); if (R.kind !== 'ent') gainSk('arromb', R.h * 3); gainXP(120 * R.h, 'abrigo'); AU.play('door');
      toast(`${R.n} aberta. Você trabalhou ${R.h} h. ${SV.stamp()}.`, 'good'); save(); this.hud();
    }, { aim: Math.atan2(doorSpot(id)[1] - this.P.y + (ROOMS[id].door[1] === 12 ? -20 : 20), doorSpot(id)[0] - this.P.x) });
  },
  // ---------- fogão a lenha ----------
  stovePanel() {
    const bs = S.bs, burning = bs.stove > 0, wood = haveCount('firewood');
    let h = `<p>Fogão de ferro (burzhuika). Aquece o bunker inteiro sem eletricidade e cozinha. ${burning ? `Queima por mais <b>${SV.dur(bs.stove)}</b>.` : '<b>Apagado.</b>'} Abrigo: <b>${Math.round(bs.bt)} °C</b>.</p>
      <p class="mut" style="font-size:12px">Cada lenha queima 5 h. Com o bunker a 14 °C ou mais, dormir 4 h no beliche deixa você descansado para a próxima incursão. Comida quente antes de sair faz a fome e a sede caírem mais devagar no começo.</p>
      <div class="row"><button class="pri" data-act="swood" ${wood && bs.stove <= 600 ? '' : 'disabled'}>${burning ? 'Pôr mais lenha' : 'Acender com lenha'} (você tem ${wood})</button></div>`;
    h += '<h3>Cozinhar</h3>' + (burning ? '' : '<p class="mut">Acenda o fogão para cozinhar.</p>') + '<div class="cards">' + Object.keys(COOK).map(k => {
      const c = COOK[k], have = haveCount(k), w = !c.water || haveCount('water') >= c.water, out = I[k].cook;
      return `<div class="card"><h4>${icon(k)} ${I[k].n} → ${icon(out)} ${I[out].n}${c.n > 1 ? ' x' + c.n : ''}</h4><div class="mut" style="font-size:12px">${c.water ? '1 garrafa de água · ' : ''}você tem ${have}</div><div class="row"><button ${burning && have && w ? '' : 'disabled'} data-act="scook:${k}">Cozinhar</button></div></div>`;
    }).join('') + '</div>';
    panel('Fogão a lenha', h, () => this.stovePanel(), 'stove');
  },
  // ---------- atualização ----------
  update(dt) {
    const P = this.P, L = this.L(), Wd = L.Wd, ui = uiOpen();
    if ((this.chkT -= dt) <= 0) { this.chkT = 2; for (const id in S.crafts) { const c = S.crafts[id]; if (c && !c.told && S.clock >= c.end) { c.told = 1; toast(`${MODS[id].n}: produção pronta.`, 'good'); AU.play('beep'); } } this.hum(); }
    let ax = 0, ay = 0;
    if (this.act) { const a = this.act; a.t += dt; P.moving = false; if (a.aim != null) P.aim = a.aim; if (a.t >= a.max) { this.act = null; a.fn(); } }
    else if (!ui) { ax = (kd('KeyD') || kd('ArrowRight') ? 1 : 0) - (kd('KeyA') || kd('ArrowLeft') ? 1 : 0); ay = (kd('KeyS') || kd('ArrowDown') ? 1 : 0) - (kd('KeyW') || kd('ArrowUp') ? 1 : 0); if (TOUCHV && TC.mv.m) { ax = TC.mv.x; ay = TC.mv.y; } }
    const spd = kd('ShiftLeft') ? 150 : 100; P.moving = !!(ax || ay);
    if (P.moving) { const l = Math.hypot(ax, ay); Wd.move(P, ax / l * spd * dt, ay / l * spd * dt, 6); P.phase += dt * spd / 14; if ((P.stepT -= dt * spd / 100) <= 0) { P.stepT = .38; AU.play(this.lv === 'sup' ? 'step' : 'stephard', .35); } }
    M.wx = this.cam.x + M.x / SC; M.wy = this.cam.y + M.y / SC;
    if (!ui && !this.act) P.aim = TOUCHV ? TC.aimAngle(this, P, dt) : Math.atan2(M.wy - (P.y - 11), M.wx - P.x);
    // ponto de interação mais próximo
    let best = null, bd = 1e9; const spots = this.spotsNow(); this.spots = spots;
    for (const s of spots) { const d = dist(P.x, P.y, s.x, s.y); if (d < (s.r || 50) && d < bd) { bd = d; best = s; } }
    this.near = best;
    if (!ui && !this.act && best) hint(this.spotHint(best)); else hint(null);
    if (!ui && !this.act && kp('KeyE') && best) this.interact(best);
    if (!ui && kp('KeyC')) this.charPanel();
    if (!ui && kp('KeyJ')) this.journal();
    // estande de tiro
    this.inRange = this.lv === 'sub' && S.mods.tiro && roomOpen('tiro') && P.x > RANGE.x0 && P.x < RANGE.x1 && P.y > RANGE.y0 && P.y < RANGE.y1;
    P.cd -= dt;
    if (P.reload > 0 && (P.reload -= dt) <= 0) { const it = this.gun(); if (it && GUN.holder(it)) { GUN.fill(it); AU.play('chamber'); gainSk('armas', 1); } }
    if (this.inRange && !ui && !this.act) {
      const it = this.gun();
      if (it && kp('KeyR')) { const wp = I[it.k].wp; if (!GUN.holder(it)) toast('Sem pente na arma (inventário → Armeiro).'); else if (GUN.rounds(it) < GUN.cap(it) && haveCount(AMMO_FOR(wp.cal))) { P.reload = wp.reload * (1 - skl('armas') * .02) * (hasPerk('maos') ? .8 : 1); AU.play('reload'); } else toast('Sem munição para recarregar.'); }
      if (it && M.down && P.cd <= 0 && P.reload <= 0) {
        const wp = I[it.k].wp;
        if (wp.auto || M.click) {
          if (!GUN.pop(it)) { if (M.click) AU.play('click'); P.cd = .25; }
          else {
            P.cd = wp.rate; const [mx, my] = muzzlePos(P.x, P.y, P.aim, wp.cls, false), ws = GUN.stats(it);
            const a = P.aim + (Math.random() - .5) * ws.spread * (M.rdown ? ws.ads * 2 : ws.hip) * (1 - skl('mira') * .02) * Math.PI / 180, r = Wd.ray(mx, my, a, ws.range); let bestD = r.d, hit = -1;
            TARGETS.forEach(([tx, ty], i) => { const t = rayRect(mx, my, Math.cos(a), Math.sin(a), tx - 8, ty - 36, 16, 26); if (t !== null && t < bestD) { bestD = t; hit = i; } });
            this.fx.push({ x0: mx, y0: my, x1: mx + Math.cos(a) * bestD, y1: my + Math.sin(a) * bestD, t: .07 });
            AU.play(wp.cls === 'pistol' ? 'pistol' : wp.cls, ws.noise < 400 ? .25 : .7);
            if (hit >= 0) { this.tw[hit] = .4; AU.play('hit', .5); gainSk('mira', .6); }
          }
        }
      }
    }
    for (let i = 0; i < 3; i++) this.tw[i] = Math.max(0, this.tw[i] - dt);
    this.fx = this.fx.filter(f => (f.t -= dt) > 0);
    NPC.update(dt);
    this.ambient(dt);
    if ((this.hudT -= dt) <= 0) { this.hudT = .5; this.hud(); }
  },
  // goteiras, vapor, bafo no frio, rádio tocando
  ambient(dt) {
    const P = this.P, sub = this.lv === 'sub', pw = BASE.powered(), t = GAME.t;
    if (sub) {
      this.dripT.forEach((v, i) => { if ((this.dripT[i] -= dt * (pw ? 1 : 1.8)) > 0) return; this.dripT[i] = rnd(1.5, 5); const [x, y] = DRIPS[i]; this.parts.push({ k: 'drop', x, y: y - 34, vy: 0, y1: y, t: 2 }); });
      if (S.mods.gerador && !pw && (this.steamT -= dt) <= 0) { this.steamT = rnd(.15, .4); const [x, y] = pick(VALVES); this.parts.push({ k: 'steam', x: x + rnd(-2, 2), y, vx: rnd(-6, 6), vy: rnd(-22, -12), t: rnd(1, 1.8), max: 1.8 }); }
    }
    const cold = (sub ? S.bs.bt : SV.air()) < 9;
    if (cold && (this.breathT = (this.breathT || 0) - dt) <= 0) {
      this.breathT = 2.4; const br = (x, y, a) => this.parts.push({ k: 'breath', x: x + Math.cos(a) * 5, y: y - 21, vx: Math.cos(a) * 8, vy: -6, t: 1.1, max: 1.1 });
      br(P.x, P.y, P.aim); for (const e of NPC.list) if (e.lv === this.lv && e.kind !== 'cat' && chance(.6)) br(e.x, e.y, e.face);
    }
    if (S.bs.stove > 0 && sub && chance(dt * 3)) this.parts.push({ k: 'spark', x: STOVE[0] + rnd(-3, 3), y: STOVE[1] - 60, vx: rnd(-5, 5), vy: rnd(-20, -8), t: rnd(.4, .8), max: .8 });
    if (!sub && BASE.firepit() && chance(dt * 8)) this.parts.push({ k: 'spark', x: FIREPIT[0] + rnd(-3, 3), y: FIREPIT[1] - 6, vx: rnd(-6, 6), vy: rnd(-26, -10), t: rnd(.4, .9), max: .9 });
    for (const p of this.parts) {
      p.t -= dt;
      if (p.k === 'drop') { p.vy += 500 * dt; p.y += p.vy * dt; if (p.y >= p.y1) { p.k = 'ring'; p.y = p.y1; p.t = .45; p.max = .45; const d = dist(P.x, P.y, p.x, p.y); if (d < 240) AU.play('drip', (1 - d / 240) * .5, clamp((p.x - P.x) / 240, -1, 1)); } }
      else if (p.k !== 'ring') { p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; }
    }
    this.parts = this.parts.filter(p => p.t > 0);
    // rádio: música baixinha quando há energia
    if (sub && S.mods.radio && pw && S.radio.on) {
      if ((this.radioT -= dt) <= 0) {
        const n = RADIO_TUNE[this.radioI++ % RADIO_TUNE.length], d = dist(P.x, P.y, ST_AT.radio[0], ST_AT.radio[1]), v = clamp(1 - d / 520, 0, 1) * .045;
        this.radioT = n[1] * .36; if (n[0] && v > .002 && AU.a && !AU.muted) { const pan = clamp((ST_AT.radio[0] - P.x) / 400, -1, 1); AU.tone(n[0], n[1] * .34, 'triangle', v, 0, 0, pan, .01); AU.tone(n[0] * 2, n[1] * .2, 'square', v * .12, 0, 0, pan); if (chance(.08)) AU.noise(.3, 2400, 1.2, v * .5, 'bandpass', 0, pan); }
      }
    }
  },
  // ---------- desenho ----------
  draw() {
    const L = this.L(), Wd = L.Wd, P = this.P, cam = this.cam, ww = Wd.W * T, wh = Wd.H * T, t = GAME.t, sub = this.lv === 'sub';
    const tx = ww < VW ? (ww - VW) / 2 : clamp(P.x - VW / 2, 0, ww - VW), ty = wh < VH ? (wh - VH) / 2 : clamp(P.y - VH / 2, -20, wh - VH);
    cam.x += (tx - cam.x) * .15; cam.y += (ty - cam.y) * .15;
    const ents = [];
    if (sub) this.entsSub(ents); else this.entsSup(ents);
    NPC.ents(ents, this.lv);
    const a = this.act, sleeping = SV.fade > .05 && this.sleepAt;
    if (sleeping) { const [bx2, by2] = this.sleepAt; ents.push({ y: by2 + 9, draw: g => { drawHuman(g, bx2, by2, { ...playerLook(), aim: Math.PI / 2, moving: false, phase: 0 }); g.fillStyle = '#5b3a3a'; g.fillRect(bx2 - 8, by2 - 13, 16, 14); } }); }
    else ents.push({ y: P.y, draw: g => this.drawPlayer(g) });
    drawWorld(Wd, cam, ents, { player: P });
    if (!sub) drawRoofs(Wd, cam, Wd.inside(P.x, P.y));
    const ox = -Math.floor(cam.x), oy = -Math.floor(cam.y);
    bx.setTransform(1, 0, 0, 1, ox, oy);
    if (sub) for (const id in ROOMS) { const R = ROOMS[id]; if (!R.door || roomOpen(id)) continue; const [x0, y0, x1, y1] = R.r; bx.fillStyle = '#070807'; bx.fillRect(x0 * T, y0 * T, (x1 - x0 + 1) * T, (y1 - y0 + 1) * T - (y1 === 11 ? 0 : 0)); }
    // partículas
    for (const p of this.parts) {
      const k = p.max ? clamp(p.t / p.max, 0, 1) : 1;
      if (p.k === 'drop') { bx.fillStyle = 'rgba(170,200,210,.8)'; bx.fillRect(Math.round(p.x), Math.round(p.y), 1, 3); }
      else if (p.k === 'ring') { bx.strokeStyle = `rgba(170,200,210,${k * .6})`; bx.beginPath(); bx.ellipse(p.x, p.y, 2 + (1 - k) * 7, 1 + (1 - k) * 3, 0, 0, TAU); bx.stroke(); }
      else if (p.k === 'steam' || p.k === 'breath') { bx.fillStyle = `rgba(220,225,230,${k * (p.k === 'steam' ? .25 : .32)})`; const r = (p.k === 'steam' ? 3 : 2) + (1 - k) * (p.k === 'steam' ? 9 : 5); bx.beginPath(); bx.arc(p.x, p.y, r, 0, TAU); bx.fill(); }
    }
    bx.globalCompositeOperation = 'lighter';
    for (const f of this.fx) { bx.strokeStyle = `rgba(255,220,150,${f.t * 8})`; bx.lineWidth = 1; bx.beginPath(); bx.moveTo(f.x0, f.y0); bx.lineTo(f.x1, f.y1); bx.stroke(); }
    for (const p of this.parts) if (p.k === 'spark') { bx.fillStyle = `rgba(255,170,70,${clamp(p.t / p.max, 0, 1)})`; bx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
    bx.globalCompositeOperation = 'source-over'; bx.setTransform(1, 0, 0, 1, 0, 0);
    if (sub) this.lightSub(ox, oy, t); else this.lightSup(ox, oy, t);
    if (SV.fade > 0) { bx.setTransform(1, 0, 0, 1, 0, 0); bx.fillStyle = `rgba(0,0,0,${Math.min(1, SV.fade)})`; bx.fillRect(0, 0, VW, VH); SV.fade -= .012; if (SV.fade <= 0) this.sleepAt = null; }
    blit();
    // nomes, falas e progresso
    if (!uiOpen()) {
      for (const s of this.spots || []) {
        if (s.k === 'ref' || s.k === 'cat' || s.k === 'lamp') { if (s !== this.near) continue; }
        const d = dist(P.x, P.y, s.x, s.y); if (d > 170) continue;
        let col = s === this.near ? '#f3dca0' : '#bdb9a8'; if (s.k === 'st' && S.crafts[s.id] && S.clock >= S.crafts[s.id].end) col = '#bde39a';
        if (s.k === 'room' || s.k === 'lab') col = s === this.near ? '#f3b9a0' : '#a89a90';
        ctx.globalAlpha = clamp(1.6 - d / 110, .25, 1); label(this.spotName(s), (s.x - cam.x) * SC, (s.ly - cam.y) * SC, col, 12); ctx.globalAlpha = 1;
      }
      for (const e of NPC.list) if (e.say && e.lv === this.lv) { const gy = e.pose === 'guard' ? e.y - 70 : e.y; bubble(e.say.text, (e.x - cam.x) * SC, (gy - 40 - cam.y) * SC); }
      if (this.inRange) { const it = this.gun(); label(it ? `${I[it.k].n} ${GUN.holder(it) ? GUN.rounds(it) + '/' + GUN.cap(it) : 'sem pente'} · clique atira · R recarrega o pente` : 'Equipe uma arma de fogo para treinar', cvs.width / 2, cvs.height - 50 * DPR, '#f3dca0', 13); }
    }
    if (a) { const sx = (P.x - cam.x) * SC, sy = (P.y - 44 - cam.y) * SC, w = 90 * DPR; label(a.name + '…', sx, sy - 8 * DPR, '#f3dca0', 12); ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(sx - w / 2, sy, w, 5 * DPR); ctx.fillStyle = '#d9b45a'; ctx.fillRect(sx - w / 2, sy, w * clamp(a.t / a.max, 0, 1), 5 * DPR); }
  },
  drawPlayer(g) {
    const P = this.P, a = this.act, look = playerLook();
    if (!a) { drawHuman(g, P.x, P.y, { ...look, aim: P.aim, moving: P.moving, phase: P.phase, gun: this.inRange ? gunKind(this.gun()) : null }); return; }
    const t = GAME.t, sw = Math.sin(a.t * 7);
    if (a.pose === 'dig' || a.pose === 'pry' || a.pose === 'chop') { drawHuman(g, P.x, P.y, { ...look, aim: P.aim, moving: false, phase: 0, gun: a.pose === 'dig' ? 'shovel' : a.pose === 'chop' ? 'axe' : 'crowbar', swing: Math.max(0, sw) * -1.1, crouch: sw > .3 }); if (sw > .95 && !a.snd) { a.snd = 1; AU.play(a.pose === 'dig' ? 'shovel' : 'hit', .4); } if (sw < 0) a.snd = 0; return; }
    if (a.pose === 'climb') { drawHuman(g, P.x, P.y, { ...look, aim: -Math.PI / 2, moving: true, phase: a.t * 5 }); return; }
    drawHuman(g, P.x, P.y, { ...look, aim: P.aim, moving: false, phase: 0, crouch: a.pose === 'crouch' || a.pose === 'cook' });
    const hx = Math.round(P.x + Math.cos(P.aim) * 7), hy = Math.round(P.y - 9 + Math.sin(P.aim) * 3);
    if (a.pose === 'pour') { g.save(); g.translate(hx, hy); g.rotate(Math.cos(P.aim) < 0 ? -.6 : .6); g.fillStyle = '#0f100e'; g.fillRect(-4, -5, 9, 10); g.fillStyle = '#3f4a33'; g.fillRect(-3, -4, 7, 8); g.fillStyle = '#5a6a48'; g.fillRect(-3, -4, 7, 1); g.restore(); if (chance(.5)) this.parts.push({ k: 'drop', x: hx + Math.cos(P.aim) * 4, y: hy + 2, vy: 40, y1: hy + 10, t: .5 }); }
    if (a.pose === 'light') { g.fillStyle = t * 20 % 2 < 1 ? '#ffd27a' : '#ff9a3a'; g.fillRect(hx, hy - 2, 2, 2); }
    if (a.pose === 'cook' && chance(.2)) this.parts.push({ k: 'steam', x: STOVE[0] + rnd(-6, 6), y: STOVE[1] - 36, vx: rnd(-4, 4), vy: -16, t: 1.2, max: 1.2 });
  },
  entsSub(ents) {
    const t = GAME.t, pw = BASE.powered();
    for (const [id, [x, y]] of Object.entries(ST_AT)) {
      if (!roomOpen(MOD_ROOM[id])) continue; const lv = S.mods[id] || 0;
      if (lv) { const sp = stSpr(id, lv); ents.push({ y, draw: g => { g.drawImage(sp.c, Math.round(x - sp.ax), Math.round(y - sp.ay)); if (id === 'horta' && pw) { g.globalAlpha = .25 + Math.sin(t * 2) * .03; g.fillStyle = '#e070d0'; g.fillRect(Math.round(x - 26), Math.round(y - 38), 52, 3); g.globalAlpha = 1; } if (id === 'gerador') { g.fillStyle = pw ? (S.bs.fuel < .3 && t % 1 < .5 ? '#d1452b' : '#5bd15b') : '#3a1a14'; g.fillRect(Math.round(x - 10), Math.round(y - 19), 2, 2); } } }); }
      else ents.push({ y: y - 40, draw: g => { g.strokeStyle = 'rgba(214,204,170,.4)'; g.setLineDash([3, 3]); g.strokeRect(x - 20.5, y - 22.5, 41, 22); g.setLineDash([]); g.fillStyle = 'rgba(214,204,170,.4)'; g.fillRect(x - 1, y - 16, 2, 10); g.fillRect(x - 5, y - 12, 10, 2); } });
    }
    if (S.mods.tiro && roomOpen('tiro')) TARGETS.forEach(([x, y], i) => { const sp = stSpr('alvo', 1), w = Math.sin(this.tw[i] * 40) * this.tw[i] * 4; ents.push({ y, draw: g => g.drawImage(sp.c, Math.round(x - sp.ax + w), Math.round(y - sp.ay)) }); });
    const es = stSpr('escada', 1); ents.push({ y: LADDER[1], draw: g => g.drawImage(es.c, LADDER[0] - es.ax, LADDER[1] - es.ay) });
    const fo = bSpr('fogao', S.bs.stove > 0 ? 1 : 0); ents.push({ y: STOVE[1], draw: g => { g.drawImage(fo.c, STOVE[0] - fo.ax, STOVE[1] - fo.ay); if (S.bs.stove > 0) { g.fillStyle = Math.sin(t * 13) > 0 ? '#ffe9a0' : '#ffb03a'; g.fillRect(STOVE[0] - 3 + Math.round(Math.sin(t * 7)), STOVE[1] - 17, 4, 2); } } });
    const ba = bSpr('bau'); ents.push({ y: BAU[1], draw: g => { g.drawImage(ba.c, BAU[0] - ba.ax, BAU[1] - ba.ay); if (S.bau.items.length) { g.fillStyle = '#d9b45a'; g.fillRect(BAU[0] + 10, BAU[1] - 24, 3, 3); } } });
    if (!S.mods.beliche) { const c = bSpr('colch'); ents.push({ y: COLCH[1] - 6, draw: g => g.drawImage(c.c, COLCH[0] - c.ax, COLCH[1] - c.ay) }); }
    B_KER.forEach(([x, y], i) => { if (!roomOpen(roomAt(x, y))) return; const s = bSpr('ker', S.bs.lamps[i] ? 1 : 0); ents.push({ y, draw: g => g.drawImage(s.c, x - s.ax, y - s.ay) }); });
    for (const id in ROOMS) {
      const R = ROOMS[id]; if (!R.door || roomOpen(id)) continue; const [dx, dy] = R.door;
      const s = bSpr(R.kind === 'ent' ? 'rubble' : R.kind === 'lacre' ? 'blast' : 'sdoor', dx);
      if (R.kind === 'ent') ents.push({ y: (dy + 1) * T + (dy === 12 ? 4 : -2), draw: g => g.drawImage(s.c, dx * T + 16 - s.ax, (dy + 1) * T + (dy === 12 ? 6 : 0) - s.ay) });
      else ents.push({ y: (dy + 1) * T - .2, draw: g => g.drawImage(s.c, dx * T - 1, dy * T - 1) });
    }
    // canos no paredão do corredor
    ents.push({ y: 13 * T - .3, draw: g => {
      const Wd = this.Wd; for (let x = 1; x <= 46; x++) { if (!Wd.wall[Wd.idx(x, 12)]) continue; g.fillStyle = '#4f565a'; g.fillRect(x * T, 12 * T + 15, T, 4); g.fillStyle = '#6c7377'; g.fillRect(x * T, 12 * T + 15, T, 1); g.fillStyle = '#6b3a22'; g.fillRect(x * T, 12 * T + 22, T, 2); if (x % 4 === 0) { g.fillStyle = '#3a3f42'; g.fillRect(x * T + 14, 12 * T + 13, 3, 13); } }
      for (const [x, y] of VALVES) { const v = bSpr('pipe_valve'); g.drawImage(v.c, x - 5, y - 6); }
    } });
  },
  entsSup(ents) {
    const t = GAME.t, h = SV.hour(), pw = BASE.powered();
    const be = bSpr('b_ent'); ents.push({ y: HATCH[1], draw: g => { g.drawImage(be.c, HATCH[0] - be.ax, HATCH[1] - be.ay); if (pw) { g.fillStyle = t % 2 < 1.6 ? '#ff4a3a' : '#5a1a14'; g.fillRect(HATCH[0] - 2, HATCH[1] - 30, 4, 2); } } });
    const tw = bSpr('tower'); ents.push({ y: TOWER[1], draw: g => {
      g.drawImage(tw.c, TOWER[0] - tw.ax, TOWER[1] - tw.ay); const gd = NPC.guard();
      if (gd) { const gx = TOWER[0] - 4, gy = TOWER[1] - 104 + 36; drawHuman(g, gx, gy, { ...gd.look, aim: Math.sin(t * .3 + 1) * .8 + Math.PI / 2, moving: false, phase: 0, gun: 'rifle' }); g.fillStyle = '#5b412c'; g.fillRect(TOWER[0] - 22, gy - 9, 44, 2); g.fillStyle = '#4a3626'; g.fillRect(TOWER[0] - 22, gy - 9, 2, 10); g.fillRect(TOWER[0] + 20, gy - 9, 2, 10); }
    } });
    const near = NPC.list.some(e => e.lv === 'sup' && dist(e.x, e.y, GATE_AT[0], GATE_AT[1]) < 56), gs = bSpr('gate', near ? 1 : 0);
    ents.push({ y: GATE_AT[1] - 6, draw: g => g.drawImage(gs.c, GATE_AT[0] - gs.ax, GATE_AT[1] - gs.ay) });
    ents.push({ y: LINE[0][1] + 1, draw: g => {
      const [[x0, y0], [x1]] = LINE, top = y0 - 30; for (const x of [x0, x1]) { g.fillStyle = '#0f100e'; g.fillRect(x - 2, top - 1, 4, 32); g.fillStyle = '#4a3626'; g.fillRect(x - 1, top, 2, 30); }
      g.strokeStyle = '#8a8f8f'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, top + 2); g.quadraticCurveTo((x0 + x1) / 2, top + 7, x1, top + 2); g.stroke();
      const cl = [['#d9d6cc', 10, 12], ['#b3261e', 8, 9], ['#3d4a5b', 9, 14], ['#d9d6cc', 7, 8], ['#4b5a3a', 10, 11]];
      cl.forEach(([c, w, hh], i) => { const x = x0 + 18 + i * 32, sag = 4 * Math.sin(Math.PI * (x - x0) / (x1 - x0)), sw = Math.sin(t * 1.6 + i) * 1.5; g.fillStyle = '#0f100e'; g.fillRect(Math.round(x - w / 2 - 1 + sw), Math.round(top + 2 + sag), w + 2, hh + 1); g.fillStyle = c; g.fillRect(Math.round(x - w / 2 + sw), Math.round(top + 3 + sag), w, hh - 1); if (i === 2) { g.fillStyle = '#d9d6cc'; for (let j = 0; j < hh - 1; j += 3) g.fillRect(Math.round(x - w / 2 + sw), Math.round(top + 3 + sag + j), w, 1); } });
    } });
    const lit = BASE.firepit(); ents.push({ y: FIREPIT[1], draw: g => SV.drawFire(g, { x: FIREPIT[0], y: FIREPIT[1], t: lit ? 30 : 0, kind: 'fogueira' }, lit ? t : 0) });
    if (!lit) ents.push({ y: FIREPIT[1] + .1, draw: g => { g.fillStyle = '#2a2622'; g.fillRect(FIREPIT[0] - 5, FIREPIT[1] - 6, 10, 4); } });
    const st = bSpr('stump'); ents.push({ y: STUMP[1], draw: g => g.drawImage(st.c, STUMP[0] - st.ax, STUMP[1] - st.ay) });
  },
  lightSub(ox, oy, t) {
    const pw = BASE.powered(), gl = S.mods.gerador || 0, low = pw && S.bs.fuel < .15, fk = low ? (Math.sin(t * 31) > .7 || Math.random() < .05 ? .3 : 1) : 1;
    lightReset(pw ? ['rgba(6,7,6,.86)', 'rgba(6,7,6,.5)', 'rgba(6,7,6,.42)', 'rgba(6,7,6,.36)'][gl] : 'rgba(5,5,4,.84)');
    const fl = .92 + Math.sin(t * 9) * .03 + Math.sin(t * 23) * .02;
    B_KER.forEach(([x, y], i) => { if (S.bs.lamps[i] && roomOpen(roomAt(x, y))) lightHole(x + ox, y - 14 + oy, 165 * fl, .95); });
    if (pw) for (const [x, y] of B_LAMPS) if (roomOpen(roomAt(x, y))) lightHole(x + ox, y + oy, 280 * fk, .9 * fk);
    if (S.bs.stove > 0) lightHole(STOVE[0] + ox, STOVE[1] - 10 + oy, 130 + Math.sin(t * 11) * 8, .85);
    if (pw && S.mods.horta && roomOpen('est')) lightHole(ST_AT.horta[0] + ox, ST_AT.horta[1] - 20 + oy, 120, .7);
    lightHole(this.P.x + ox, this.P.y - 10 + oy, pw ? 80 : 104, pw ? .42 : .5);
    bx.drawImage(lightC, 0, 0);
    bx.globalCompositeOperation = 'lighter';
    B_KER.forEach(([x, y], i) => { if (!S.bs.lamps[i] || !roomOpen(roomAt(x, y))) return; glow(x + ox, y - 14 + oy, 90 * fl, 'rgba(255,150,60,A)', pw ? .06 : .12); });
    if (pw) for (const [x, y] of B_LAMPS) if (roomOpen(roomAt(x, y))) { glow(x + ox, y + oy, 40, 'rgba(255,240,200,A)', .12 * fk); bx.fillStyle = `rgba(255,245,215,${.9 * fk})`; bx.fillRect(x + ox - 2, y + oy - 1, 4, 2); }
    if (S.bs.stove > 0) glow(STOVE[0] + ox, STOVE[1] - 12 + oy, 70, 'rgba(255,120,40,A)', .14 + Math.sin(t * 13) * .02);
    if (pw && S.mods.horta && roomOpen('est')) glow(ST_AT.horta[0] + ox, ST_AT.horta[1] - 24 + oy, 70, 'rgba(230,90,220,A)', .12);
    if (S.mods.radio && pw) glow(ST_AT.radio[0] + ox, ST_AT.radio[1] - 20 + oy, 20, 'rgba(90,220,90,A)', .25 + Math.sin(t * 3) * .08);
    bx.globalCompositeOperation = 'source-over';
  },
  lightSup(ox, oy, t) {
    const h = SV.hour(), dark = h >= 20 || h < 6 ? .8 : h < 8 ? lerp(.8, .14, (h - 6) / 2) : h >= 18 ? lerp(.14, .8, (h - 18) / 2) : .14, pw = BASE.powered(), fire = BASE.firepit();
    lightReset(`rgba(10,12,22,${dark})`);
    if (dark > .3) {
      if (pw) { lightHole(POST[0] + 6 + ox, POST[1] + oy, 210, .85); lightHole(28 * T + ox, 7 * T + oy, 170, .8); lightHole(HATCH[0] + ox, HATCH[1] + 8 + oy, 70, .6); const a = Math.sin(t * .3) * .8 + Math.PI / 2; lightHole(TOWER[0] + Math.cos(a) * 170 + ox, TOWER[1] - 40 + Math.sin(a) * 170 + oy, 90, .7); }
      if (fire) lightHole(FIREPIT[0] + ox, FIREPIT[1] - 6 + oy, 150 + Math.sin(t * 11) * 8, .9);
      lightHole(this.P.x + ox, this.P.y - 10 + oy, 70, .4);
    }
    bx.drawImage(lightC, 0, 0);
    if (dark > .3) { bx.globalCompositeOperation = 'lighter'; if (fire) glow(FIREPIT[0] + ox, FIREPIT[1] - 8 + oy, 60, 'rgba(255,130,50,A)', .16); if (pw) glow(POST[0] + 6 + ox, POST[1] - 50 + oy, 18, 'rgba(255,240,200,A)', .3); bx.globalCompositeOperation = 'source-over'; }
  },
});
// balão de fala (coordenadas de tela)
function bubble(text, sx, sy) {
  const fs = Math.round(11 * DPR), maxW = 220 * DPR, pad = 6 * DPR; ctx.font = `500 ${fs}px "Segoe UI", sans-serif`;
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const tt = cur ? cur + ' ' + w : w; if (ctx.measureText(tt).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tt; } if (cur) lines.push(cur);
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + pad * 2, h = lines.length * (fs + 3 * DPR) + pad * 2;
  const x = clamp(sx - w / 2, 4, cvs.width - w - 4), y = Math.max(4, sy - h);
  ctx.fillStyle = 'rgba(18,19,16,.86)'; ctx.strokeStyle = 'rgba(214,204,170,.5)'; ctx.lineWidth = DPR; ctx.fillRect(x, y, w, h); ctx.strokeRect(x + .5, y + .5, w - 1, h - 1);
  ctx.beginPath(); ctx.moveTo(clamp(sx, x + 8, x + w - 8) - 5 * DPR, y + h); ctx.lineTo(clamp(sx, x + 8, x + w - 8), y + h + 6 * DPR); ctx.lineTo(clamp(sx, x + 8, x + w - 8) + 5 * DPR, y + h); ctx.fill();
  ctx.fillStyle = '#e8e2cc'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; lines.forEach((l, i) => ctx.fillText(l, x + pad, y + pad + i * (fs + 3 * DPR)));
}
// melodia original do rádio (tom menor, devagar): [frequência, tempos]
const RADIO_TUNE = [[330, 1], [440, 1], [523, 1], [494, .5], [440, .5], [392, 1], [440, 2], [0, 1], [330, 1], [392, 1], [440, 1], [523, 1], [587, 1], [523, .5], [494, .5], [440, 2], [0, 1],
  [523, 1], [587, 1], [659, 1.5], [587, .5], [523, 1], [494, 1], [440, 1], [392, 1], [349, 1], [392, 1], [330, 2], [0, 1], [440, 1], [494, .5], [523, .5], [494, 1], [440, 1], [415, 1], [440, 3], [0, 2]];

// ---------- painéis dos módulos (extensões) ----------
HO.stationExtra = function (id, lv) {
  let h = '';
  if (id === 'gerador' && lv) {
    const bs = S.bs, mx = BASE.tankMax(), pw = BASE.powered(), r = BASE.rate(), fuel = haveCount('fuel');
    h += `<h3>Tanque</h3><div class="stat"><span>Diesel</span><b>${bs.fuel.toFixed(2).replace('.', ',')} / ${mx} galões</b></div><div class="prog"><i style="width:${100 * bs.fuel / mx}%"></i></div>
      <p class="mut" style="font-size:12px">${BASE.users()} aparelhos ligados: 1 galão dura cerca de ${Math.round(1 / (r * 60))} h${bs.fuel > 0 ? ` (sobra para ~${SV.dur(bs.fuel / r)})` : ''}. ${pw ? 'Ligado.' : bs.on ? '<span class="bad">Parado: sem diesel.</span>' : 'Desligado: economiza diesel, mas a luz cai, a horta e o filtro elétrico param e o bunker esfria.'}</p>
      <div class="row"><button class="pri" data-act="gfuel" ${fuel && bs.fuel <= mx - 1 + .001 ? '' : 'disabled'}>Abastecer 1 galão (você tem ${fuel})</button><button data-act="gonoff">${bs.on ? 'Desligar o gerador' : 'Ligar o gerador'}</button></div>`;
  }
  if (id === 'agua' && lv) h += `<h3>Filtro</h3><p>${S.water.n} garrafa(s) prontas (máx. ${lv >= 2 ? 6 : 3}).${lv >= 2 && !BASE.powered() ? ' <span class="am">Sem energia: só pinga devagar.</span>' : ''}</p><button data-act="water" ${S.water.n ? '' : 'disabled'}>Coletar</button>`;
  if (id === 'horta' && lv) { const H = S.prod.horta; h += `<h3>Bandejas</h3><p>${H.n} batata(s)${lv >= 2 ? `, ${H.tea} chá(s) de ervas` : ''} prontas.${BASE.powered() ? '' : ' <span class="bad">Sem energia: nada cresce.</span>'}</p><button data-act="horta" ${H.n || H.tea ? '' : 'disabled'}>Colher</button>`; }
  if (id === 'destilaria' && lv) { const D = S.prod.destil, cap = lv >= 2 ? 6 : 4, p = haveCount('potato'); h += `<h3>Tonel</h3><p>${D.in} batata(s) no tonel · <b>${D.n}</b> garrafa(s) prontas (máx. ${cap}).${D.in < 3 ? ' Ponha batatas para fermentar.' : ''}</p><div class="row"><button data-act="dput:3" ${p >= 3 ? '' : 'disabled'}>Pôr 3 batatas</button><button data-act="dput:all" ${p ? '' : 'disabled'}>Pôr todas (${p})</button><button class="pri" data-act="dtake" ${D.n ? '' : 'disabled'}>Pegar samogon</button></div>`; }
  if (id === 'radio' && lv) {
    const c = S.radio.call, pw = BASE.powered(), out = S.refs.filter(r => r.away).length;
    h += '<h3>Frequência</h3>' + (!pw ? '<p class="bad">Sem energia, o rádio está mudo.</p>' : c ? `<div class="card"><p class="lore">"Aqui é ${c.r.n}, ${c.r.who}. Estamos ${ctr('em', c.place)}… dois dias sem comida. Alguém na escuta?"</p><div class="row"><button class="pri" data-act="rcall:1">Passar o caminho até o Posto 7</button><button data-act="rcall:0">Ignorar</button></div></div>` : '<p class="mut">Estática. De vez em quando alguém pede abrigo.</p>');
    h += `<p class="mut" style="font-size:12px">Moradores: <b>${S.refs.length}</b>${S.arrive.length ? ` (+${S.arrive.length} a caminho)` : ''}${out ? ` · ${out} fora em expedição` : ''} · cabem 8. Eles saem sozinhos e deixam o que acham no baú do salão.</p><div class="row"><button data-act="rmusic">${S.radio.on ? 'Desligar a música' : 'Ligar a música'}</button></div>`;
  }
  return h;
};

Object.assign(ACT, {
  room(id) { HO.openRoom(id); },
  swood() {
    const bs = S.bs; if (!haveCount('firewood') || bs.stove > 600) return;
    if (bs.stove <= 0 && !haveCount('matches')) { toast('Precisa de fósforos para acender o fogão.', 'bad'); AU.play('deny'); return; }
    HO.doAct(bs.stove > 0 ? 'Pondo lenha' : 'Acendendo o fogão', 1.8, 'crouch', () => { if (!haveCount('firewood')) return; if (bs.stove <= 0 && !BASE.useMatch()) return; takeItems('firewood', 1); bs.stove += 300; AU.play('match'); save(); HO.stovePanel(); }, { aim: Math.atan2(STOVE[1] - HO.P.y, STOVE[0] - HO.P.x) });
  },
  scook(k) {
    const c = COOK[k]; if (S.bs.stove <= 0 || !haveCount(k) || (c.water && haveCount('water') < c.water)) return;
    HO.doAct('Cozinhando ' + I[k].n.toLowerCase(), c.t * .8 * (1 - skl('sobrev') * .02), 'cook', () => {
      if (!haveCount(k) || (c.water && haveCount('water') < c.water)) return; takeItems(k, 1); if (c.water) takeItems('water', c.water);
      for (let i = 0; i < c.n; i++) { const out = mkItem(I[k].cook, 1); if (carryAdd(out) && gridAdd(S.stash, out)) toast('Sem espaço: a comida se perdeu.', 'bad'); }
      gainSk('sobrev', 2); AU.play('eat', .4); toast(`Pronto: ${I[I[k].cook].n}${c.n > 1 ? ' x' + c.n : ''}.`, 'good'); save(); HO.stovePanel();
    }, { aim: Math.atan2(STOVE[1] - HO.P.y, STOVE[0] - HO.P.x) });
  },
  gfuel() {
    const bs = S.bs, mx = BASE.tankMax(); if (!haveCount('fuel') || bs.fuel > mx - 1 + .001) return;
    HO.doAct('Abastecendo o gerador', 3, 'pour', () => { if (!haveCount('fuel')) return; takeItems('fuel', 1); bs.fuel = Math.min(mx, bs.fuel + 1); AU.play('gen'); HO.hum(); save(); HO.openStation('gerador'); }, { aim: Math.atan2(ST_AT.gerador[1] - 12 - HO.P.y, ST_AT.gerador[0] - HO.P.x) });
    AU.play('pour');
  },
  gonoff() { S.bs.on = S.bs.on ? 0 : 1; AU.play(S.bs.on ? 'gen' : 'click'); HO.hum(); save(); HO.openStation('gerador'); },
  water() { const W = S.water; if (!W.n) return; const n = W.n; if (addMany(S.stash, 'water', n)) toast('Depósito cheio.', 'bad'); else { W.n = 0; toast(`+${n} garrafa(s) de água no depósito.`, 'good'); } save(); HO.openStation('agua'); },
  horta() { const H = S.prod.horta, test = JSON.parse(JSON.stringify(S.stash)); if (addMany(test, 'potato', H.n) || addMany(test, 'tea', H.tea)) { toast('Depósito cheio.', 'bad'); return; } addMany(S.stash, 'potato', H.n); addMany(S.stash, 'tea', H.tea); toast(`Colhido: ${H.n} batata(s)${H.tea ? `, ${H.tea} chá(s)` : ''} (no depósito).`, 'good'); H.n = 0; H.tea = 0; gainSk('sobrev', 1); save(); HO.openStation('horta'); },
  dput(n) { const D = S.prod.destil, have = haveCount('potato'), k = n === 'all' ? have : Math.min(+n, have); if (!k) return; takeItems('potato', k); D.in += k; AU.play('drop'); save(); HO.openStation('destilaria'); },
  dtake() { const D = S.prod.destil; if (!D.n) return; const n = D.n; if (addMany(S.stash, 'samogon', n)) { toast('Depósito cheio.', 'bad'); return; } D.n = 0; toast(`+${n} samogon (no depósito).`, 'good'); AU.play('pickup'); save(); HO.openStation('destilaria'); },
  rcall(ok) { const c = S.radio.call; if (!c) return; if (+ok) { S.arrive.push({ r: c.r, at: S.clock + rnd(3, 7) * 60 }); toast(`${c.r.n} está a caminho do Posto 7.`, 'good'); } else toast('Você desligou o microfone.'); S.radio.call = null; save(); HO.openStation('radio'); },
  rmusic() { S.radio.on = S.radio.on ? 0 : 1; save(); HO.openStation('radio'); },
});
