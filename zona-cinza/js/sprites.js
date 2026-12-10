'use strict';
// ============ ZONA CINZA — pixel art procedural (terreno, paredes, telhados, árvores) ============
const G = { GRASS: 0, DIRT: 1, ROAD: 2, GRAVEL: 3, FWOOD: 4, FCONC: 5, FLINO: 6, WATER: 7, MUD: 8, FIELD: 9, FTILE: 10, RAIL: 11, SAND: 12, ICE: 13 };
const WM = { NONE: 0, LOG: 1, PLANK: 2, BRICK: 3, WBRICK: 4, PANEL: 5, CONC: 6, METAL: 7, BUNK: 8 };
const PAL = {
  dirt: ['#3d3021', '#4a3a28', '#56442f', '#625036'], mud: ['#2f281e', '#3a3124', '#463b2b'],
  asph: ['#3b3c3a', '#434441', '#4b4c48', '#353633'], gravel: ['#57544c', '#67635a', '#4a4740', '#77736a'],
  sand: ['#6b5e44', '#78694c', '#5f533c'], field: ['#5e5530', '#6b6036', '#524a29', '#77693b'],
  wood: ['#4a3626', '#563f2c', '#614833', '#3e2d20'], lino: ['#5a5647', '#625e4e', '#504c3f'], conc: ['#4c4e49', '#555752', '#45473f', '#5d5f59'],
  tile: ['#6c716c', '#5f645f', '#777c76'], water: ['#1e2a2a', '#24332f', '#2b3c36', '#33463e'],
};
const ART = {}; // cache

// ---------- utilitários de pintura por pixel ----------
function pixCanvas(w, h, fn) {
  const { c, x } = mk(w, h), id = x.createImageData(w, h), d = id.data;
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const col = fn(px, py); if (!col) continue; const i = (py * w + px) * 4;
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = col[3] === undefined ? 255 : col[3];
  }
  x.putImageData(id, 0, 0); return c;
}
const RGB = {}; const rgb = h => RGB[h] || (RGB[h] = hexRgb(h));
function outline(c, col = '#141612', diagonal = false) {
  const x = c.getContext('2d'), w = c.width, h = c.height, id = x.getImageData(0, 0, w, h), d = id.data, o = new Uint8ClampedArray(d), [r, g, b] = rgb(col);
  const A = (px, py) => px >= 0 && py >= 0 && px < w && py < h && o[(py * w + px) * 4 + 3] > 40;
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    if (A(px, py)) continue;
    if (A(px - 1, py) || A(px + 1, py) || A(px, py - 1) || A(px, py + 1) || (diagonal && (A(px - 1, py - 1) || A(px + 1, py + 1)))) { const i = (py * w + px) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; }
  }
  x.putImageData(id, 0, 0); return c;
}
function grassSrc(tx, ty) { const c = mk(32, 32); c.x.drawImage(IMG.t_grass1, tx * 32, ty * 32, 32, 32, 0, 0, 32, 32); return c.c; }

// ---------- tiles de chão ----------
function groundTile(t, v) {
  const k = 'g' + t + '_' + v; if (ART[k]) return ART[k];
  const s = v * 101 + t * 7, n = (px, py, sc = .25, o = 2) => fbm((px + v * 32) * sc, py * sc, s, o);
  let c;
  switch (t) {
    case G.GRASS: {
      const deco = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [2, 2], [4, 2], [5, 2], [1, 2], [3, 2], [6, 1], [7, 1], [5, 1], [6, 2], [7, 2], [0, 3], [1, 3], [2, 3], [3, 3], [0, 2]];
      const [tx, ty] = v < 8 ? [0, 0] : deco[v % deco.length];
      c = grassSrc(tx, ty);
      if (v < 8 && v > 0) { const x = c.getContext('2d'); x.save(); if (v & 1) { x.translate(32, 0); x.scale(-1, 1); } if (v & 2) { x.translate(0, 32); x.scale(1, -1); } x.drawImage(grassSrc(0, 0), 0, 0); x.restore(); }
      break;
    }
    case G.DIRT: c = pixCanvas(32, 32, (x, y) => { const q = n(x, y, .3, 3), r = hash2(x, y, s); const P = PAL.dirt; let col = P[q < .4 ? 0 : q < .55 ? 1 : q < .7 ? 2 : 3]; if (r > .97) col = '#2c2318'; if (r < .015) col = '#6f5c40'; return rgb(col); }); break;
    case G.MUD: c = pixCanvas(32, 32, (x, y) => { const q = n(x, y, .2, 2), r = hash2(x, y, s); let col = PAL.mud[q < .45 ? 0 : q < .62 ? 1 : 2]; if (q < .32) col = '#26302c'; if (r > .985) col = '#55483a'; return rgb(col); }); break;
    case G.SAND: c = pixCanvas(32, 32, (x, y) => { const r = hash2(x, y, s); return rgb(PAL.sand[r < .6 ? 0 : r < .85 ? 1 : 2]); }); break;
    case G.FIELD: c = pixCanvas(32, 32, (x, y) => { const r = hash2(x, y, s), row = (y + (x >> 3)) % 4; const P = PAL.field; let col = P[row === 0 ? 2 : r < .5 ? 0 : r < .85 ? 1 : 3]; if (r > .975) col = '#8a7c48'; return rgb(col); }); break;
    case G.ROAD: {
      c = pixCanvas(32, 32, (x, y) => { const q = n(x, y, .35, 2), r = hash2(x, y, s); const P = PAL.asph; let col = P[q < .4 ? 3 : q < .55 ? 0 : q < .7 ? 1 : 2]; if (r > .985) col = '#5a5b56'; return rgb(col); });
      if (v % 3 === 0 && IMG.t_cracks) { const x = c.getContext('2d'); x.globalAlpha = .55; x.drawImage(IMG.t_cracks, (v % 6) * 32, (v % 3) * 32, 32, 32, 0, 0, 32, 32); x.globalAlpha = 1; }
      break;
    }
    case G.GRAVEL: c = pixCanvas(32, 32, (x, y) => { const r = hash2(x, y, s), r2 = hash2(x >> 1, y >> 1, s + 3); const P = PAL.gravel; return rgb(P[r2 < .3 ? 2 : r < .5 ? 0 : r < .8 ? 1 : 3]); }); break;
    case G.FWOOD: c = pixCanvas(32, 32, (x, y) => { const pl = Math.floor(y / 6), off = (pl * 13 + v * 7) % 32, seam = y % 6 === 5 || (x + off) % 32 === 0; const g = hash2(x >> 2, pl, s); const P = PAL.wood; if (seam) return rgb(P[3]); return rgb(P[g < .35 ? 0 : g < .8 ? 1 : 2]); }); break;
    case G.FLINO: c = pixCanvas(32, 32, (x, y) => { const chk = ((x >> 3) + (y >> 3)) & 1, r = hash2(x, y, s); let col = PAL.lino[chk ? 0 : 1]; if (r > .97) col = PAL.lino[2]; if ((x & 7) === 0 || (y & 7) === 0) col = '#4d4a3d'; return rgb(col); }); break;
    case G.FTILE: c = pixCanvas(32, 32, (x, y) => { const r = hash2(x >> 3, y >> 3, s), r2 = hash2(x, y, s); let col = PAL.tile[r < .7 ? 0 : r < .9 ? 1 : 2]; if ((x & 7) === 7 || (y & 7) === 7) col = '#4a4e4a'; if (r2 > .985) col = '#3e423e'; return rgb(col); }); break;
    case G.FCONC: c = pixCanvas(32, 32, (x, y) => { const q = n(x, y, .15, 3), r = hash2(x, y, s); const P = PAL.conc; let col = P[q < .42 ? 2 : q < .55 ? 0 : q < .68 ? 1 : 3]; if (r > .99) col = '#3a3c37'; return rgb(col); }); break;
    case G.WATER: c = pixCanvas(32, 32, (x, y) => { const q = n(x, y + v * 4, .18, 2), r = hash2(x, y, s); const P = PAL.water; let col = P[q < .45 ? 0 : q < .58 ? 1 : q < .7 ? 2 : 3]; if (r > .992) col = '#4d6158'; return rgb(col); }); break;
    case G.ICE: c = pixCanvas(32, 32, (x, y) => { const q = n(x, y, .12, 2), r = hash2(x, y, s); let col = q < .4 ? '#7d96a3' : q < .55 ? '#8ea7b3' : q < .7 ? '#a2b8c2' : '#b6c9d1'; if (r > .985) col = '#e4edf1'; if ((x * 2 + y + v * 5) % 29 === 0 && r > .45) col = '#5f7884'; return rgb(col); }); break;
    case G.RAIL: {
      const g = mk(32, 32); g.x.drawImage(groundTile(G.GRAVEL, v % 4), 0, 0);
      g.x.fillStyle = '#3a2a1e'; for (let i = 0; i < 4; i++) { g.x.fillRect(i * 8 + 1, 3, 5, 26); g.x.fillStyle = i % 2 ? '#3a2a1e' : '#45331f'; }
      g.x.fillStyle = '#2a2622'; g.x.fillRect(0, 8, 32, 3); g.x.fillRect(0, 21, 32, 3); g.x.fillStyle = '#6d6a63'; g.x.fillRect(0, 8, 32, 1); g.x.fillRect(0, 21, 32, 1);
      c = g.c; break;
    }
  }
  return ART[k] = c;
}
// franja de grama sobre a borda de outro terreno (side: 0 N,1 S,2 W,3 E)
function drawFringe(g, px, py, side, s) {
  const cols = ['#3d3a1c', '#4a4622', '#565025', '#5f5a2b'];
  for (let i = 0; i < 32; i++) {
    const len = 1 + Math.floor(hash2(px + i, py + side, s) * 4) + (hash2(px + i >> 2, py, s + 9) > .7 ? 2 : 0);
    for (let j = 0; j < len; j++) {
      g.fillStyle = cols[Math.min(3, len - j)];
      if (side === 0) g.fillRect(px + i, py + j, 1, 1); else if (side === 1) g.fillRect(px + i, py + 31 - j, 1, 1);
      else if (side === 2) g.fillRect(px + j, py + i, 1, 1); else g.fillRect(px + 31 - j, py + i, 1, 1);
    }
  }
}

// ---------- paredes (vista 3/4: topo + face frontal) ----------
const WALL_DEF = {
  [WM.LOG]: { cap: ['#2b2119', '#3a2c20', '#45352a'], face: 'log' }, [WM.PLANK]: { cap: ['#2c2a26', '#3b3833', '#47443e'], face: 'plank' },
  [WM.BRICK]: { cap: ['#3d2a25', '#4f362e', '#5c4037'], face: 'brick' }, [WM.WBRICK]: { cap: ['#5f5c55', '#706c64', '#7d7970'], face: 'wbrick' },
  [WM.PANEL]: { cap: ['#4f504c', '#5e5f5a', '#6b6c66'], face: 'panel' }, [WM.CONC]: { cap: ['#30322f', '#3a3c38', '#454742'], face: 'conc' },
  [WM.METAL]: { cap: ['#2f3431', '#3b413d', '#47504a'], face: 'metal' }, [WM.BUNK]: { cap: ['#4c4e48', '#575952', '#62645c'], face: 'bunk' },
};
function wallCap(m, full, v) {
  const k = `wc${m}_${full}_${v}`; if (ART[k]) return ART[k];
  const D = WALL_DEF[m] || WALL_DEF[WM.CONC], h = full ? 32 : 12;
  const c = pixCanvas(32, h, (x, y) => { const r = hash2(x, y, m * 31 + v); let col = D.cap[r < .6 ? 1 : r < .85 ? 0 : 2]; if (m === WM.LOG && x % 8 === 0) col = D.cap[0]; return rgb(col); });
  return ART[k] = c;
}
function wallFace(m, kind, v) { // kind: 0 parede, 1 janela, 2 porta, 3 janela tapada
  const k = `wf${m}_${kind}_${v}`; if (ART[k]) return ART[k];
  const D = WALL_DEF[m] || WALL_DEF[WM.CONC], s = m * 17 + v;
  const c = pixCanvas(32, 20, (x, y) => {
    const r = hash2(x, y, s);
    switch (D.face) {
      case 'log': { const b = y % 5; const P = ['#2a1f17', '#5a4331', '#6d523b', '#4d3a2b', '#3a2c21']; let col = P[b]; if (r > .93) col = '#2f241a'; if (x === 0 || x === 31) col = '#3a2c21'; return rgb(col); }
      case 'plank': { const b = x % 6; let col = b === 0 ? '#2a2723' : r < .5 ? '#4b4740' : '#56524a'; if (hash2(x >> 3, y, s) > .95) col = '#3b3832'; return rgb(col); }
      case 'brick': case 'wbrick': { const row = y >> 2, off = row & 1 ? 4 : 0, mort = (y & 3) === 3 || ((x + off) & 7) === 7; const P = D.face === 'brick' ? ['#6e3528', '#7d4030', '#5e2d22', '#4a3a33'] : ['#a19c8e', '#b0ab9c', '#8f8a7d', '#6f6b62']; if (mort) return rgb(P[3]); const b = hash2((x + off) >> 3, row, s); return rgb(P[b < .5 ? 0 : b < .85 ? 1 : 2]); }
      case 'panel': { const q = fbm(x * .2, y * .2, s, 2); let col = q < .45 ? '#6f716b' : q < .6 ? '#7b7d77' : '#868881'; if (x === 0 && v % 2 === 0) col = '#55574f'; if (y === 19) col = '#4a4c46'; if (r > .985) col = '#5a4a3a'; return rgb(col); }
      case 'bunk': { let col; if (y < 9) col = fbm(x * .15, y * .3, s, 2) > .6 ? '#97938a' : r < .5 ? '#aaa699' : '#a3a093'; else if (y === 9) col = '#2c3d33'; else if (y === 19) col = '#26342c'; else col = fbm(x * .12, y * .2, s + 3, 2) > .66 ? '#5c5a50' : r < .5 ? '#3f5c4b' : '#456352'; if (r > .985) col = '#2a2a26'; return rgb(col); }
      case 'metal': { const b = x % 4; let col = b === 0 ? '#2e3430' : b === 1 ? '#4d5650' : '#434b46'; if (fbm(x * .15, y * .15, s, 2) > .62) col = b ? '#6a4a34' : '#4a3426'; return rgb(col); }
      default: { const blk = ((y >> 3) * 5 + (x >> 4)) % 3, mort = (y & 7) === 7 || (x & 15) === 15; let col = mort ? '#2a2c28' : ['#40423e', '#464844', '#3b3d39'][blk]; if (r > .98) col = '#33352f'; return rgb(col); }
    }
  });
  const x = c.getContext('2d');
  if (kind === 1 || kind === 3) { // janela
    const wood = m === WM.LOG || m === WM.PLANK;
    x.fillStyle = wood ? '#d8d2c0' : '#2a2b28'; x.fillRect(7, 2, 18, 14);
    if (wood) { x.fillStyle = '#5c7f9a'; x.fillRect(6, 1, 20, 1); x.fillRect(8, 0, 16, 1); x.fillRect(6, 16, 20, 1); }
    if (kind === 3) { x.fillStyle = '#4f3d2c'; x.fillRect(8, 3, 16, 12); x.fillStyle = '#6b5440'; x.fillRect(7, 5, 18, 3); x.fillRect(7, 10, 18, 3); x.fillStyle = '#2a1f17'; x.fillRect(9, 6, 1, 1); x.fillRect(22, 11, 1, 1); }
    else {
      x.fillStyle = '#101618'; x.fillRect(9, 4, 14, 10); x.fillStyle = '#1d2a2f'; x.fillRect(9, 4, 6, 10); x.fillStyle = '#3b5560'; x.fillRect(10, 5, 2, 1); x.fillRect(10, 6, 1, 2);
      x.fillStyle = wood ? '#d8d2c0' : '#2a2b28'; x.fillRect(15, 4, 2, 10); x.fillRect(9, 8, 14, 1);
      if (v % 3 === 1) { x.fillStyle = '#25343a'; x.fillRect(17, 9, 5, 4); x.fillStyle = '#101618'; x.fillRect(18, 5, 1, 3); }
    }
  } else if (kind === 4) { // porta trancada: tábuas, barra e cadeado
    const wood = m === WM.LOG || m === WM.PLANK || m === WM.BRICK;
    x.fillStyle = '#0c0d0c'; x.fillRect(6, 0, 20, 20); x.fillStyle = wood ? '#5b432f' : '#3a3d39'; x.fillRect(4, 0, 2, 20); x.fillRect(26, 0, 2, 20); x.fillRect(4, 0, 24, 2);
    x.fillStyle = wood ? '#6b4c33' : '#4f5d63'; x.fillRect(6, 2, 20, 18); x.fillStyle = wood ? '#4e3725' : '#3e4a4f'; for (let i = 9; i < 26; i += 5) x.fillRect(i, 2, 1, 18);
    x.fillStyle = '#2a2b2d'; x.fillRect(6, 9, 20, 2); x.fillStyle = '#8f969b'; x.fillRect(6, 9, 20, 1);
    x.fillStyle = '#8a6a24'; x.fillRect(15, 7, 3, 3); x.fillStyle = '#c9a34a'; x.fillRect(14, 10, 5, 5); x.fillStyle = '#2a1f17'; x.fillRect(16, 12, 1, 2);
  } else if (kind === 2) { // porta aberta
    x.fillStyle = '#0c0d0c'; x.fillRect(6, 0, 20, 20); x.fillStyle = m === WM.LOG || m === WM.PLANK ? '#5b432f' : '#3a3d39'; x.fillRect(4, 0, 2, 20); x.fillRect(26, 0, 2, 20); x.fillRect(4, 0, 24, 2);
    x.fillStyle = '#1b1612'; x.fillRect(6, 2, 4, 18); x.fillStyle = '#2a211a'; x.fillRect(7, 3, 2, 16);
  }
  return ART[k] = c;
}

// ---------- telhados ----------
function makeRoof(w, h, style, seed) {
  const ridge = Math.round(h * .42), R = mulberry(seed);
  const styles = {
    tin: [['#6a4433', '#7e5240', '#8f5e48', '#552f24'], ['#3e5244', '#4c6352', '#5a735f', '#2f3f34'], ['#4f5356', '#5e6366', '#6d7376', '#3c4043']],
    slate: [['#5d605c', '#6b6e69', '#787b75', '#4b4e4a']], wood: [['#4a3a2c', '#57453a', '#655140', '#3a2c21']], flat: [['#4c4d49', '#575853', '#61625d', '#3d3e3a']],
  };
  const arr = styles[style] || styles.tin, P = arr[Math.floor(R() * arr.length)], rustP = ['#6a3d24', '#7b4a2c', '#52301d'];
  const holes = []; if (R() < .35 && style !== 'flat') for (let i = 0, k = 1 + Math.floor(R() * 2); i < k; i++) holes.push([R() * w * .7 + w * .15, R() * h * .7 + h * .15, 4 + R() * 7]);
  const c = pixCanvas(w, h, (x, y) => {
    const edge = x < 2 || y < 2 || x >= w - 2 || y >= h - 2;
    for (const [hx, hy, hr] of holes) { const d = Math.hypot(x - hx, (y - hy) * 1.3) + hash2(x, y, seed) * 2.5; if (d < hr) return d > hr - 1.5 ? rgb(P[3]) : rgb('#0d0e0c'); }
    const r = hash2(x, y, seed);
    if (style === 'flat') {
      // betume em placas, com parapeito e manchas discretas de água
      const n = fbm(x * .045, y * .045, seed, 3);
      let col = r < .55 ? P[1] : P[2];
      if (n > .64) col = r < .6 ? '#525450' : P[1];
      if ((x - 6) % 64 === 0 || (y - 6) % 40 === 0) col = '#41423d';
      if (x < 6 || y < 6 || x >= w - 6 || y >= h - 6) col = r < .5 ? '#676862' : '#5e5f59';
      if (x === 6 || y === 6) col = '#2f302c'; if (x === w - 7 || y === h - 7) col = '#71726c';
      if (edge) col = x < 2 || y < 2 ? '#7a7b75' : '#2c2d29';
      return rgb(col);
    }
    const north = y < ridge, t = north ? y / ridge : (y - ridge) / (h - ridge);
    let li = north ? (t < .5 ? 2 : 1) : (t < .25 ? 1 : t < .8 ? 0 : 3);
    if (style === 'tin') { const cor = x % 4; if (cor === 0) li = Math.max(0, li - 1); if (cor === 2 && li < 2) li++; }
    if (style === 'slate') { const cor = (x + (Math.floor(y / 9) % 2) * 3) % 6; if (cor === 0) li = Math.max(0, li - 1); if (y % 9 === 0) li = 3; }
    if (style === 'wood') { if (y % 4 === 0) li = 3; else if ((x + Math.floor(y / 4) * 5) % 7 === 0) li = 3; }
    let col = P[li];
    if (style === 'tin' && fbm(x * .06, y * .06, seed, 3) > .58) col = rustP[li === 3 ? 2 : li === 2 ? 1 : 0];
    if (style === 'slate' && fbm(x * .08, y * .08, seed + 2, 3) > .64) col = li > 1 ? '#5b6644' : '#4a5538';
    if (y === ridge || y === ridge - 1) col = y === ridge ? '#2b2b28' : P[2];
    if (edge) col = '#1d1c19';
    if (r > .985) col = P[3];
    return rgb(col);
  });
  const x = c.getContext('2d');
  if (style !== 'flat' && R() < .7 && w > 60) { // chaminé
    const cx = Math.floor(w * (.25 + R() * .5)), cy = Math.max(2, ridge - 10);
    x.fillStyle = '#1a1310'; x.fillRect(cx - 1, cy - 1, 10, 13); x.fillStyle = '#6e3528'; x.fillRect(cx, cy, 8, 11); x.fillStyle = '#8a4636'; x.fillRect(cx, cy, 8, 2); x.fillStyle = '#5e2d22'; x.fillRect(cx + 5, cy + 2, 3, 9); x.fillStyle = '#111'; x.fillRect(cx + 2, cy, 4, 2);
    c.chim = [cx + 4, cy];
  }
  if (style === 'flat') { for (let i = 0; i < 2 + R() * 3; i++) { const vx = Math.floor(8 + R() * (w - 26)), vy = Math.floor(8 + R() * (h - 22)); x.fillStyle = '#2a2b28'; x.fillRect(vx - 1, vy - 1, 12, 10); x.fillStyle = '#6f716b'; x.fillRect(vx, vy, 10, 8); x.fillStyle = '#4f514c'; x.fillRect(vx, vy + 5, 10, 3); x.fillStyle = '#222'; x.fillRect(vx + 2, vy + 2, 6, 2); } }
  return c;
}

// ---------- árvores ----------
function makeTree(kind, seed, season = 'verao', opt = {}) {
  const R = mulberry(seed);
  if (kind === 'pine') {
    const h = 54 + Math.floor(R() * 26), w = Math.round(h * .62), tiers = 4 + Math.floor(R() * 2), top = 2, base = h - 9, cx = w / 2;
    const P = ['#16221a', '#1f2f21', '#2a3d29', '#354b30', '#435c37'];
    const c = pixCanvas(w, h, (x, y) => {
      if (y > base - 4 && Math.abs(x - cx + .5) < 2.2) return rgb(x - cx > 0 ? '#2b1e15' : '#46321f');
      if (y < top || y > base) return null;
      const t = (y - top) / (base - top), tt = (t * tiers) % 1, hw = (w / 2 - 2) * (.12 + .88 * t) * (.72 + .28 * tt);
      const dx = x - cx + .5, jit = (hash2(x, y, seed) - .5) * 3;
      if (Math.abs(dx) > hw + jit) return null;
      let l = 2 - dx / hw * 1.1 + (tt - .5) * 1.6 + (hash2(x >> 1, y >> 1, seed + 1) - .5) * 1.2;
      if (tt > .82) l -= 1.4;
      return rgb(P[clamp(Math.round(l), 0, 4)]);
    });
    outline(c, '#0f1610');
    return { c, ax: Math.round(cx), ay: h - 4, r: 6, kind };
  }
  if (kind === 'birch' || kind === 'oak') {
    const h = 50 + Math.floor(R() * 20), w = 40 + Math.floor(R() * 10), cx = w / 2, birch = kind === 'birch';
    const blobs = []; for (let i = 0; i < 7; i++) blobs.push([cx + (R() - .5) * w * .55, 12 + R() * (h * .42), 7 + R() * 7]);
    const PS = { outono: birch ? ['#4a3a12', '#6e5516', '#94711e', '#b8902a', '#d2ad3c'] : ['#3a2410', '#5c3514', '#80481c', '#9c5e26', '#b07434'], primavera: birch ? ['#2c4a1a', '#3c6422', '#52822c', '#6c9e38', '#8ab84a'] : ['#22361a', '#2e4a20', '#3e6228', '#507a32', '#66923e'] };
    const P = PS[season] || (birch ? ['#2c3519', '#3c4720', '#525d29', '#6b7433', '#858b3e'] : ['#232c18', '#2f3b1e', '#3e4c25', '#4f5e2d', '#62703a']);
    const trunkTop = h * .45;
    const c = pixCanvas(w, h, (x, y) => {
      let inside = false, best = 9; for (const [bx2, by, br] of blobs) { const d = Math.hypot(x - bx2, (y - by) * 1.15) / (br + (hash2(x, y, seed) - .5) * 2); if (d < 1) { inside = true; best = Math.min(best, d); } }
      if (inside) { const lx = (x - cx) / w, ly = y / (h * .6); let l = 3.2 - best * 1.2 - lx * 2 - ly * 1.4 + (hash2(x >> 1, y >> 1, seed) - .5) * 1.5; return rgb(P[clamp(Math.round(l), 0, 4)]); }
      if (y > trunkTop && y < h - 3 && Math.abs(x - cx) < 2) { if (!birch) return rgb(x < cx ? '#4a3524' : '#33251a'); const m = hash2(0, y >> 1, seed) > .7; return rgb(m ? '#2a2826' : x < cx ? '#d8d6cc' : '#aeaba0'); }
      return null;
    });
    outline(c, '#11150c');
    return { c, ax: Math.round(cx), ay: h - 4, r: 5, kind };
  }
  if (kind === 'dead') {
    const h = 44 + Math.floor(R() * 18), w = 36, cx = w / 2, { c, x } = mk(w, h);
    const br = (x0, y0, a, len, wd) => { if (len < 3 || wd < 1) return; let px = x0, py = y0; for (let i = 0; i < len; i++) { px += Math.cos(a); py += Math.sin(a); x.fillStyle = opt.bark ? (wd > 1.5 ? (i % 5 === 0 ? '#3a3632' : '#d2cfc4') : '#8f8b80') : wd > 1.5 ? '#3a332c' : '#4a4239'; x.fillRect(Math.round(px), Math.round(py), Math.ceil(wd), Math.ceil(wd)); } if (R() < .8) br(px, py, a - .5 - R() * .4, len * .62, wd * .7); if (R() < .8) br(px, py, a + .5 + R() * .4, len * .6, wd * .7); };
    br(cx, h - 4, -Math.PI / 2 + (R() - .5) * .2, h * .45, 3);
    outline(c, '#151310');
    return { c, ax: Math.round(cx), ay: h - 4, r: 4, kind };
  }
  // arbusto
  const w = 26 + Math.floor(R() * 10), h = 20 + Math.floor(R() * 6), blobs = []; for (let i = 0; i < 5; i++) blobs.push([w / 2 + (R() - .5) * w * .5, h * .55 + (R() - .5) * h * .3, 5 + R() * 4]);
  const P = { outono: ['#3a2a12', '#523a18', '#6c5020', '#86662a'], primavera: ['#1f3214', '#2c461c', '#3c5c24', '#4e722e'] }[season] || ['#1f2814', '#2c381b', '#3a4823', '#4b5a2c'];
  const c = pixCanvas(w, h, (x, y) => { let best = 9; for (const [bx2, by, br] of blobs) best = Math.min(best, Math.hypot(x - bx2, (y - by) * 1.2) / br); if (best > 1 + (hash2(x, y, seed) - .5) * .3) return null; return rgb(P[clamp(Math.round(3 - best * 1.5 - (y / h) * 1.5 + (hash2(x, y, seed + 2) - .5)), 0, 3)]); });
  outline(c, '#10140b');
  return { c, ax: Math.round(w / 2), ay: h - 3, r: 0, kind: 'bush' };
}

// ---------- estações (Etapa 4) ----------
// árvore da estação: no inverno bétulas e carvalhos perdem as folhas e tudo ganha neve
function makeTreeS(kind, seed, season) {
  if (season === 'inverno') {
    if (kind === 'birch' || kind === 'oak') return snowify(makeTree('dead', seed, season, { bark: kind === 'birch' }), .5, seed);
    return snowify(makeTree(kind, seed, season), kind === 'pine' ? .9 : kind === 'bush' ? 1 : .45, seed);
  }
  return makeTree(kind, seed, season);
}
// neve sobre as bordas de cima de um sprite com contorno
function snowify(t, amt, seed) {
  const { c, x } = mk(t.c.width, t.c.height); x.drawImage(t.c, 0, 0);
  const W = c.width, H = c.height, id = x.getImageData(0, 0, W, H), d = id.data, op = i => i >= 0 && d[i * 4 + 3] > 0;
  const set = (i, r, g, b) => { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; };
  for (let y = H - 1; y >= 2; y--) for (let xx = 0; xx < W; xx++) {
    const i = y * W + xx; if (!op(i)) continue; const r = hash2(xx, y, seed + 1);
    if (!op(i - 2 * W) && op(i - W) && r < amt + .2) set(i, 236, 241, 244);
    else if (!op(i - 3 * W) && op(i - 2 * W) && op(i - W) && r < amt * .6) set(i, 214, 222, 228);
  }
  for (let y = 1; y < H; y++) for (let xx = 0; xx < W; xx++) { const i = y * W + xx; if (op(i) && !op(i - W) && hash2(xx, y, seed + 3) < amt) set(i, 120, 132, 140); }
  x.putImageData(id, 0, 0); return { ...t, c };
}
// telhado coberto de neve (bordas e cumeeira continuam visíveis)
function snowRoof(src, seed) {
  const W = src.width, H = src.height, { c, x } = mk(W, H); x.drawImage(src, 0, 0);
  const id = x.getImageData(0, 0, W, H), d = id.data;
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
    const i = (y * W + xx) * 4; if (!d[i + 3]) continue; const lum = (d[i] + d[i + 1] + d[i + 2]) / 3, q = fbm(xx * .07, y * .07, seed, 3), r = hash2(xx, y, seed);
    if (xx < 2 || y < 2 || xx >= W - 2 || y >= H - 2 || q < .3) continue;
    const v = lum < 40 ? 196 : q < .36 ? 210 : r < .5 ? 232 : 240, b = lum < 40 ? 206 : v + 6;
    d[i] = v - 6; d[i + 1] = v; d[i + 2] = Math.min(255, b);
  }
  x.putImageData(id, 0, 0); return c;
}
// camada de neve sobre o chão (transparente onde a neve falha)
