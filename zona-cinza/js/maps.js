'use strict';
// ============ ZONA CINZA — mapas fixos (o saque e os inimigos variam a cada saída) ============
const TINTS = ['#7a8a8f', '#8a7a5a', '#5b6b4a', '#7d3a30', '#3d4a5b', '#a59f86', '#5a5f63'];
function furnish(Wd, B, style) {
  const R = Wd.R, x0 = B.x + 1, y0 = B.y + 1, x1 = B.x + B.w - 2, y1 = B.y + B.h - 2, used = new Set();
  const key = (x, y) => x + ',' + y;
  for (const [dx, dy] of B.doors) for (const [ax, ay] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { used.add(key(dx + ax, dy + ay)); used.add(key(dx + ax * 2, dy + ay * 2)); }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (Wd.wall[Wd.idx(x, y)]) used.add(key(x, y));
  for (const L of Wd.locks) for (const [ax, ay] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { used.add(key(L.tx + ax, L.ty + ay)); used.add(key(L.tx + ax * 2, L.ty + ay * 2)); }
  for (const o of Wd.objs) if (!o.tree && o.x > B.x * T && o.x < (B.x + B.w) * T && o.y > B.y * T && o.y < (B.y + B.h) * T + 8) used.add(key(Math.floor(o.x / T), Math.floor((o.y - 20) / T))); // o que já foi posto à mão
  const spots = []; // posições junto às paredes
  for (let x = x0; x <= x1; x++) { spots.push([x, y0, 'N']); if (y1 > y0) spots.push([x, y1, 'S']); }
  for (let y = y0 + 1; y < y1; y++) { spots.push([x0, y, 'W']); if (x1 > x0) spots.push([x1, y, 'E']); }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = Wd.idx(x, y); if (Wd.wall[k] || Wd.bld[k] !== B.i) used.add(key(x, y)); }
  const free = () => spots.filter(([x, y]) => !used.has(key(x, y)) && Wd.wall[Wd.idx(x, y - 1)] && !Wd.wall[Wd.idx(x, y)]);
  const freeAny = () => spots.filter(([x, y]) => !used.has(key(x, y)));
  const put = (kind, cont, north = true) => {
    const L = north ? free() : freeAny(); if (!L.length) return null; const [x, y] = L[Math.floor(R() * L.length)]; used.add(key(x, y));
    const px = x * T + 16, py = y * T + 29;
    return cont ? Wd.cont(px, py, cont, { spr: kind }) : Wd.prop(px, py, kind);
  };
  const L = {
    izba: [['stove'], ['wardrobe', 'armario'], ['bed'], ['shelf'], ['fridge', 'geladeira'], ['table', 'mesa', 0], ['chair', 0, 0], ['crate', 'caixa', 0]],
    shed: [['crate', 'caixa'], ['toolbox', 'ferramentas', 0], ['barrel'], ['logs', 0, 0], ['crate', 'caixa', 0], ['barrel', 0, 0], ['hay', 0, 0]],
    office: [['desk', 'mesa'], ['cabinet', 'arquivo'], ['shelf'], ['desk', 'mesa'], ['chair', 0, 0], ['cabinet', 'arquivo', 0], ['table', 0, 0]],
    shop: [['shelf', 'caixa'], ['shelf', 'eletronica'], ['fridge', 'geladeira'], ['fridge', 'geladeira'], ['table', 'mesa', 0], ['crate', 'caixa', 0]],
    military: [['crate_mil', 'militar'], ['locker', 'armario_m'], ['bed'], ['desk', 'mesa'], ['crate_mil', 'militar', 0], ['barrel', 0, 0]],
    flat: [['wardrobe', 'armario'], ['bed'], ['fridge', 'geladeira'], ['sofa'], ['tv', 0, 0], ['table', 'mesa', 0], ['shelf']],
    lab: [['medcab', 'medico'], ['desk', 'mesa'], ['cabinet', 'arquivo'], ['shelf', 'eletronica'], ['medcab', 'medico', 0], ['desk', 'mesa', 0]],
    station: [['bench'], ['locker', 'armario_m'], ['crate', 'caixa'], ['bench', 0, 0], ['desk', 'mesa', 0]],
    garage: [['toolbox', 'ferramentas'], ['barrel'], ['crate', 'caixa', 0], ['shelf', 'eletronica']],
  }[style] || [];
  const area = (x1 - x0 + 1) * (y1 - y0 + 1), n = Math.min(L.length, Math.max(2, Math.round(area / 3.2)));
  for (let i = 0; i < n; i++) { const [k, c, north] = L[i % L.length]; put(k, c || null, north !== 0); }
  if (style === 'izba' || style === 'flat') { const rx = (x0 + x1) / 2 * T + 16, ry = (y0 + y1) / 2 * T + 16, rv = Math.floor(R() * 3); Wd.decals.push({ x: rx, y: ry, draw: (g, lx, ly) => { const p = prop('rug', rv); g.globalAlpha = .9; g.drawImage(p.c, lx - p.c.width / 2, ly - p.c.height / 2); g.globalAlpha = 1; } }); }
}
function forest(Wd, density, avoid) {
  const R = Wd.R;
  for (let y = 1; y < Wd.H - 1; y++) for (let x = 1; x < Wd.W - 1; x++) {
    const k = Wd.idx(x, y); if (Wd.g[k] !== G.GRASS || Wd.bld[k] >= 0 || Wd.wall[k]) continue;
    if (avoid && avoid(x, y)) continue;
    const edge = Math.min(x, y, Wd.W - 1 - x, Wd.H - 1 - y), f = fbm(x * .09, y * .09, Wd.seed + 5, 3) + (edge < 7 ? .35 : 0) - .1;
    let p = f > .62 ? .55 * density : f > .5 ? .12 * density : .015 * density;
    if (R() < p) { const r = R(), kind = f > .62 ? (r < .7 ? 'pine' : r < .9 ? 'birch' : 'bush') : (r < .35 ? 'birch' : r < .55 ? 'pine' : r < .75 ? 'bush' : r < .88 ? 'oak' : 'dead'); Wd.tree(x * T + 8 + R() * 16, y * T + 10 + R() * 16, kind); }
  }
}
const nearG = (Wd, x, y, r, types) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (!Wd.inb(x + i, y + j)) continue; const k = Wd.idx(x + i, y + j); if (types.includes(Wd.g[k]) || Wd.bld[k] >= 0) return true; } return false; };

// ======================= LESNOYE =======================
function buildLesnoye(o = {}) {
  const Wd = new World(110, 90, 1994), R = Wd.R;
  // pântano NO
  Wd.blob(14, 14, 9, G.MUD, .5); Wd.blob(12, 12, 5, G.WATER, .6); Wd.blob(20, 18, 3, G.WATER, .5);
  // campos do kolkhoz
  Wd.rect(72, 8, 30, 14, G.FIELD);
  // estrada principal (asfalto) e ruas de terra
  Wd.road(40, 46, 40, 12, 2, G.DIRT); Wd.road(18, 26, 72, 26, 2, G.DIRT); Wd.road(72, 26, 72, 46, 2, G.DIRT);
  Wd.road(72, 30, 100, 30, 2, G.DIRT); Wd.road(56, 46, 56, 74, 2, G.DIRT); Wd.road(24, 26, 24, 12, 2, G.DIRT);
  Wd.road(0, 46, 109, 46, 3); // o asfalto por último: cruzamentos ficam de asfalto
  Wd.rect(0, 78, 110, 2, G.GRAVEL); for (let x = 0; x < 110; x++) Wd.g[Wd.idx(x, 78)] = G.RAIL;
  // isbás ao longo das ruas
  const izbas = [[27, 19], [33, 19], [44, 19], [51, 19], [58, 19], [64, 19], [27, 29], [33, 29], [44, 29], [51, 29], [58, 30], [30, 38], [46, 36], [20, 30], [16, 19]];
  izbas.forEach(([x, y], i) => {
    const w = 5 + Math.floor(R() * 2), h = 5, side = y < 26 ? 'S' : 'N';
    if (Wd.bld[Wd.idx(x, y)] >= 0) return;
    const B = Wd.building({ x, y, w, h, mat: R() < .8 ? WM.LOG : WM.PLANK, roof: R() < .55 ? 'slate' : R() < .6 ? 'tin' : 'wood', doors: [[side, 1 + Math.floor(R() * (w - 2))]], floor: G.FWOOD, kind: 'izba' });
    furnish(Wd, B, 'izba');
    // quintal com cerca
    const fy = side === 'S' ? y - 2 : y + h + 1; Wd.fence(x - 1, fy, x + w, fy, 'wood', [2 + (i % 3)]);
    Wd.fence(x - 1, Math.min(y - 2, fy), x - 1, Math.max(y + h + 1, fy) - (side === 'S' ? 0 : 1), 'wood', [R() < .5 ? 3 : 1]);
    if (R() < .5) Wd.prop(x * T + (w + .5) * T, (side === 'S' ? y - 1 : y + h) * T + 28, pick.call(null, ['well', 'logs', 'outhouse', 'hay']), { v: i });
  });
  // soviete da aldeia (tijolo) — cofre trancado
  const sov = Wd.building({ x: 44, y: 8, w: 11, h: 7, mat: WM.BRICK, roof: 'tin', doors: [['S', 5]], floor: G.FLINO, kind: 'office', name: 'Soviete', walls: [[49, 9, 49, 13, 49, 11]] });
  furnish(Wd, sov, 'office'); Wd.cont(52 * T + 16, 9 * T + 29, 'cofre', { lock: 'sovet', fixed: [['docs', 1]], name: 'Cofre do presidente' });
  Wd.zone('soviete', 'Soviete da aldeia', 44, 8, 11, 7);
  // loja
  const loja = Wd.building({ x: 18, y: 38, w: 8, h: 6, mat: WM.WBRICK, roof: 'flat', doors: [['S', 3]], floor: G.FTILE, kind: 'shop', name: 'Magazin' }); furnish(Wd, loja, 'shop');
  // kolkhoz
  const b1 = Wd.building({ x: 78, y: 34, w: 14, h: 8, mat: WM.PLANK, roof: 'tin', doors: [['W', 3], ['S', 6]], floor: G.DIRT, win: .2, kind: 'shed', name: 'Celeiro' }); furnish(Wd, b1, 'shed');
  const b2 = Wd.building({ x: 95, y: 34, w: 10, h: 7, mat: WM.PLANK, roof: 'tin', doors: [['S', 4]], floor: G.FCONC, win: .2, kind: 'shed', name: 'Oficina do kolkhoz' }); furnish(Wd, b2, 'shed'); Wd.cont(96 * T + 16, 35 * T + 29, 'ferramentas');
  Wd.rect(76, 26, 32, 7, G.GRAVEL); Wd.fence(76, 25, 106, 25, 'conc', [2, 3, 20]); Wd.fence(107, 25, 107, 44, 'conc', [9, 10]);
  Wd.vehicle(84 * T, 28 * T, 'tractor', '#8a3a2a', 0); Wd.vehicle(96 * T, 28 * T, 'truck', '#5b6b4a', 0); Wd.prop(90 * T, 29 * T + 30, 'hay'); Wd.prop(102 * T, 29 * T, 'barrel'); Wd.prop(103 * T, 29 * T + 6, 'barrel');
  Wd.zone('kolkhoz', 'Kolkhoz Estrela Vermelha', 76, 26, 32, 18);
  // armazém do kolkhoz (trancado: chave do armazém)
  const arm = Wd.building({ x: 63, y: 39, w: 7, h: 5, mat: WM.BRICK, roof: 'tin', doors: [['S', 3]], floor: G.FCONC, win: .15, kind: 'shed', name: 'Armazém do kolkhoz' });
  ZN.lockDoor(Wd, arm.doors[0], 'kolk', 'Armazém do kolkhoz');
  Wd.cont(64 * T + 16, 40 * T + 29, 'militar', { table: 'deposito', name: 'Caixa do armazém' }); Wd.cont(67 * T + 16, 40 * T + 29, 'caixa', { table: 'deposito' }); Wd.cont(68 * T + 16, 40 * T + 29, 'ferramentas');
  furnish(Wd, arm, 'shed'); Wd.zone('armazem', 'Armazém do kolkhoz', 63, 39, 7, 5);
  // posto militar (oeste, na estrada) — armário do comandante trancado
  const post = Wd.building({ x: 8, y: 40, w: 6, h: 5, mat: WM.CONC, roof: 'flat', doors: [['S', 2]], floor: G.FCONC, kind: 'military', name: 'Posto' });
  Wd.cont(12 * T + 16, 41 * T + 29, 'armario_m', { lock: 'cmd', table: 'comandante', name: 'Armário do comandante' }); furnish(Wd, post, 'military');
  Wd.fence(5, 49, 16, 49, 'conc', [4, 5, 6]); Wd.vehicle(12 * T, 47 * T + 8, 'btr', '#4b5a3c', 0); Wd.prop(17 * T, 44 * T, 'sign');
  Wd.cont(7 * T, 48 * T + 20, 'corpo', { name: 'Soldado do cordão', fixed: [['dogtag', 1]] });
  Wd.zone('posto', 'Posto militar abandonado', 5, 39, 13, 12);
  // estação de trem e vagões
  const st = Wd.building({ x: 48, y: 70, w: 13, h: 6, mat: WM.WBRICK, roof: 'slate', doors: [['S', 6], ['N', 3]], floor: G.FTILE, kind: 'station', name: 'Estação' }); furnish(Wd, st, 'station');
  for (const wx of [14, 28, 72, 86]) { const B = Wd.building({ x: wx, y: 80, w: 10, h: 4, mat: WM.METAL, roof: 'tin', doors: [['N', 4]], floor: G.FWOOD, win: 0, kind: 'shed' }); furnish(Wd, B, 'shed'); }
  Wd.zone('estacao', 'Estação ferroviária', 46, 68, 17, 16);
  // carros abandonados na estrada
  [[22, 46, 0], [35, 45, 0], [63, 47, 0], [88, 46, 0], [40, 33, 1], [56, 60, 1]].forEach(([x, y, o], i) => Wd.vehicle(x * T, y * T, i % 3 === 2 ? 'van' : 'car', TINTS[i % TINTS.length], o));
  for (let x = 6; x < 108; x += 9) { Wd.prop(x * T, 44 * T + 6, 'pole', { cw: 6, ch: 6 }); }
  // colmeias cinzentas
  for (const [nx, ny] of [[92, 14], [30, 62], [70, 60]]) { const c = Wd.cont(nx * T, ny * T, 'colmeia'); c.obj.glow = g => { g.globalAlpha = .15 + .1 * Math.sin(performance.now() / 400); g.fillStyle = '#c79bff'; g.beginPath(); g.arc(c.x, c.y - 6, 30, 0, TAU); g.fill(); g.globalAlpha = 1; }; Wd.nests.push({ x: nx * T, y: ny * T }); for (let i = 0; i < 3; i++) Wd.prop(nx * T + (R() - .5) * 90, ny * T + (R() - .5) * 70, 'pod', { col: false }); }
  // corpos e mochilas pela mata
  for (const [x, y, k] of [[36, 56, 'corpo'], [62, 12, 'bolsa'], [12, 30, 'corpo'], [86, 60, 'bolsa'], [100, 52, 'corpo'], [6, 66, 'bolsa'], [44, 62, 'corpo']]) Wd.cont(x * T, y * T, k);
  // floresta
  forest(Wd, 1, (x, y) => nearG(Wd, x, y, 1, [G.ROAD, G.DIRT, G.GRAVEL, G.RAIL, G.FIELD, G.MUD]));
  // extrações e entradas
  Wd.exits = [
    { id: 'oeste', n: 'Estrada oeste', x: 1 * T, y: 44 * T, w: 2 * T, h: 6 * T, side: 'W' },
    { id: 'pantano', n: 'Trilha do pântano', x: 3 * T, y: 1 * T, w: 6 * T, h: 2 * T, side: 'N' },
    { id: 'ponte', n: 'Ponte da ferrovia', x: 107 * T, y: 76 * T, w: 3 * T, h: 6 * T, side: 'E' },
    { id: 'norte', n: 'Portão norte', x: 38 * T, y: 1 * T, w: 5 * T, h: 2 * T, side: 'N', key: 'post' },
    { id: 'motorista', n: 'Motorista do kolkhoz', x: 104 * T, y: 9 * T, w: 4 * T, h: 4 * T, side: 'E', pay: 5000 },
    { id: 'sul', n: 'Trilha da floresta sul', x: 30 * T, y: 87 * T, w: 6 * T, h: 2 * T, side: 'S' },
  ];
  Wd.spawns = [{ x: 3 * T, y: 47 * T, exits: ['ponte', 'motorista', 'sul', 'norte'] }, { x: 106 * T, y: 47 * T, exits: ['oeste', 'pantano', 'sul', 'norte'] }, { x: 60 * T, y: 87 * T, exits: ['oeste', 'pantano', 'motorista', 'norte'] }];
  Wd.foeSpawns = [[30, 22], [55, 24], [62, 33], [45, 52], [85, 38], [98, 18], [20, 60], [70, 72], [90, 66], [14, 14], [50, 13], [80, 52], [36, 70]].map(([x, y]) => ({ x: x * T, y: y * T }));
  ZN.decorate(Wd, 'lesnoye', o); Wd.finalize(); return Wd;
}

// ======================= VOSTOK-12 =======================
function buildVostok(o = {}) {
  const Wd = new World(120, 100, 1212), R = Wd.R;
  Wd.rect(0, 0, 120, 100, G.GRASS);
  // malha urbana
  for (const y of [10, 34, 58, 82]) Wd.road(0, y, 119, y, 3);
  for (const x of [14, 46, 78, 106]) Wd.road(x, 0, x, 99, 3);
  // calçadas de cascalho perto dos prédios e praça central
  Wd.rect(50, 38, 24, 16, G.GRAVEL); Wd.zone('praca', 'Praça central', 50, 38, 24, 16);
  Wd.prop(62 * T, 46 * T, 'sign'); for (const [x, y] of [[53, 41], [70, 41], [53, 51], [70, 51]]) Wd.prop(x * T, y * T, 'bench');
  // prédios de painéis (khrushchyovka)
  const blocks = [[18, 13], [18, 23], [50, 13], [50, 23], [82, 13], [18, 61], [18, 71], [82, 61], [82, 71], [50, 85]];
  blocks.forEach(([x, y]) => {
    const w = 22, h = 7, B = Wd.building({ x, y, w, h, mat: WM.PANEL, roof: 'flat', floor: G.FLINO, kind: 'flat', doors: [['S', 3], ['S', 11], ['S', 18]], win: .7,
      walls: [[x + 7, y + 1, x + 7, y + 5, x + 7, y + 3], [x + 15, y + 1, x + 15, y + 5, x + 15, y + 3]] });
    if (x === 50 && y === 13) Wd.cont(69 * T + 16, 14 * T + 29, 'cofre', { lock: 'dir', name: 'Cofre do diretor', fixed: [['key_fab', 1]] }); // apartamento do diretor da fábrica
    furnish(Wd, B, 'flat');
    for (let i = 0; i < 3; i++) if (R() < .6) Wd.vehicle((x + 3 + i * 8) * T, (y + h + 1.5) * T, 'car', TINTS[Math.floor(R() * TINTS.length)], 0);
  });
  // garagens
  for (let i = 0; i < 6; i++) { const B = Wd.building({ x: 110, y: 14 + i * 6, w: 7, h: 5, mat: WM.METAL, roof: 'tin', doors: [['W', 2]], floor: G.FCONC, win: 0, kind: 'garage' }); furnish(Wd, B, 'garage'); }
  Wd.zone('garagens', 'Garagens', 109, 13, 9, 37);
  // fábrica
  const fab = Wd.building({ x: 82, y: 37, w: 22, h: 18, mat: WM.CONC, roof: 'flat', floor: G.FCONC, win: .3, kind: 'shed', name: 'Fábrica', doors: [['W', 8], ['S', 10], ['N', 4]],
    walls: [[83, 46, 92, 46, 88, 46], [93, 38, 93, 53, 93, 42]] });
  ZN.lockDoor(Wd, [93, 42], 'fab', 'Depósito da fábrica'); // a ala leste só abre com a chave do depósito
  for (const [x, k] of [[95, 'militar'], [98, 'eletronica'], [101, 'militar']]) Wd.cont(x * T + 16, 38 * T + 29, k, { table: 'deposito', name: k === 'militar' ? 'Caixa do depósito' : 'Estante do depósito' });
  furnish(Wd, fab, 'shed'); furnish(Wd, fab, 'garage'); Wd.zone('deposito', 'Depósito da fábrica', 94, 38, 9, 16);
  for (const [x, y] of [[86, 40], [88, 50], [98, 44], [100, 50]]) Wd.cont(x * T + 16, y * T + 29, R() < .5 ? 'ferramentas' : 'caixa');
  Wd.zone('fabrica', 'Fábrica de instrumentos nº 3', 82, 37, 22, 18);
  // instituto
  const inst = Wd.building({ x: 18, y: 37, w: 24, h: 16, mat: WM.WBRICK, roof: 'slate', floor: G.FTILE, win: .5, kind: 'lab', name: 'Instituto', doors: [['S', 12], ['E', 4]],
    walls: [[19, 44, 41, 44, 30, 44], [30, 38, 30, 43, 30, 41], [30, 45, 30, 51, 30, 48]] });
  furnish(Wd, inst, 'lab'); furnish(Wd, inst, 'office');
  Wd.cont(20 * T + 16, 38 * T + 29, 'cofre', { lock: 'lab', fixed: [['labdocs', 1]], name: 'Cofre do laboratório' });
  Wd.cont(39 * T + 16, 45 * T + 29, 'medico'); Wd.zone('instituto', 'Instituto de Pesquisa', 18, 37, 24, 16);
  // parque / mata ao norte e sul
  Wd.blob(64, 70, 10, G.DIRT, .7); Wd.blob(64, 70, 4, G.WATER, .5);
  for (const [nx, ny] of [[28, 46], [64, 76], [100, 92], [8, 30]]) { const c = Wd.cont(nx * T, ny * T, 'colmeia'); c.obj.glow = g => { g.globalAlpha = .15 + .1 * Math.sin(performance.now() / 400); g.fillStyle = '#c79bff'; g.beginPath(); g.arc(c.x, c.y - 6, 30, 0, TAU); g.fill(); g.globalAlpha = 1; }; Wd.nests.push({ x: nx * T, y: ny * T }); for (let i = 0; i < 3; i++) Wd.prop(nx * T + (R() - .5) * 90, ny * T + (R() - .5) * 70, 'pod', { col: false }); }
  // posto sul e ônibus/carros
  const post = Wd.building({ x: 40, y: 92, w: 6, h: 5, mat: WM.CONC, roof: 'flat', doors: [['N', 2]], floor: G.FCONC, kind: 'military' }); furnish(Wd, post, 'military');
  Wd.vehicle(52 * T, 95 * T, 'btr', '#4b5a3c', 0); Wd.fence(36, 90, 58, 90, 'conc', [9, 10, 11]);
  [[30, 34, 0], [60, 10, 0], [78, 26, 1], [106, 66, 1], [92, 58, 0], [14, 50, 1]].forEach(([x, y, o], i) => Wd.vehicle(x * T, y * T, i % 2 ? 'van' : 'car', TINTS[(i + 2) % TINTS.length], o));
  for (const [x, y, k] of [[66, 30, 'corpo'], [10, 66, 'corpo'], [96, 86, 'bolsa'], [44, 72, 'corpo'], [72, 92, 'bolsa'], [8, 90, 'corpo']]) Wd.cont(x * T, y * T, k);
  for (let x = 4; x < 118; x += 10) for (const y of [8, 56]) Wd.prop(x * T, y * T + 12, 'lamp', { cw: 6, ch: 6 });
  forest(Wd, .7, (x, y) => nearG(Wd, x, y, 1, [G.ROAD, G.GRAVEL, G.WATER, G.DIRT]) || (x > 16 && x < 106 && y > 12 && y < 88 && fbm(x * .1, y * .1, 77) < .62));
  Wd.exits = [
    { id: 'posto', n: 'Posto sul', x: 44 * T, y: 97 * T, w: 6 * T, h: 2 * T, side: 'S' },
    { id: 'tunel', n: 'Túnel de serviço', x: 1 * T, y: 32 * T, w: 2 * T, h: 6 * T, side: 'W' },
    { id: 'rio', n: 'Barqueiro no rio', x: 116 * T, y: 88 * T, w: 3 * T, h: 6 * T, side: 'E', pay: 8000 },
    { id: 'fabrica', n: 'Portão da fábrica', x: 116 * T, y: 56 * T, w: 3 * T, h: 6 * T, side: 'E' },
    { id: 'norte', n: 'Estrada norte', x: 76 * T, y: 1 * T, w: 6 * T, h: 2 * T, side: 'N' },
  ];
  Wd.spawns = [{ x: 4 * T, y: 60 * T, exits: ['rio', 'fabrica', 'norte'] }, { x: 112 * T, y: 4 * T, exits: ['posto', 'tunel', 'rio'] }, { x: 70 * T, y: 97 * T, exits: ['tunel', 'norte', 'fabrica'] }];
  Wd.foeSpawns = [[30, 30], [62, 46], [90, 30], [28, 46], [36, 50], [92, 46], [100, 50], [64, 66], [30, 66], [90, 76], [64, 88], [8, 30], [100, 90], [60, 20], [112, 40]].map(([x, y]) => ({ x: x * T, y: y * T }));
  ZN.decorate(Wd, 'vostok', o); Wd.finalize(); return Wd;
}
const MAP_BUILD = { lesnoye: buildLesnoye, vostok: buildVostok };
