'use strict';
// ============ ZONA CINZA — mundo: tiles, construções, colisão, visão, renderização ============
const SOL = { MOVE: 1, SIGHT: 2, BULLET: 4 };
let WSEASON = 'outono'; // estação usada ao construir mapas e o pátio (zona.js)
class World {
  constructor(W, H, seed, opts = {}) {
    Object.assign(this, { W, H, seed, R: mulberry(seed), indoor: !!opts.indoor, season: opts.season || WSEASON });
    const N = W * H;
    this.g = new Uint8Array(N); this.gv = new Uint8Array(N); this.wall = new Uint8Array(N); this.wk = new Uint8Array(N);
    this.bld = new Int16Array(N).fill(-1); this.solid = new Uint8Array(N); this.fen = [];
    this.objs = []; this.cols = []; this.conts = []; this.blds = []; this.zones = []; this.exits = []; this.spawns = []; this.foeSpawns = []; this.lamps = []; this.nests = []; this.decals = []; this.locks = []; this.hot = [];
    this.chunks = new Map();
    for (let i = 0; i < N; i++) this.gv[i] = this.R() < .9 ? Math.floor(this.R() * 8) : 8 + Math.floor(this.R() * 12);
  }
  idx(x, y) { return y * this.W + x; }
  inb(x, y) { return x >= 0 && y >= 0 && x < this.W && y < this.H; }
  G(x, y) { return this.inb(x, y) ? this.g[this.idx(x, y)] : G.GRASS; }
  setG(x, y, t) { if (this.inb(x, y) && this.wall[this.idx(x, y)] === 0 && this.bld[this.idx(x, y)] < 0) this.g[this.idx(x, y)] = t; }
  rect(x, y, w, h, t) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.setG(i, j, t); }
  road(x0, y0, x1, y1, wd, t = G.ROAD) { // estrada em L ou reta
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); const h = Math.floor(wd / 2);
    for (let s = 0; s <= n; s++) { const x = Math.round(lerp(x0, x1, s / n || 0)), y = Math.round(lerp(y0, y1, s / n || 0)); for (let j = -h; j < wd - h; j++) for (let i = -h; i < wd - h; i++) this.setG(x + i, y + j, t); }
  }
  blob(cx, cy, r, t, jag = .35) { for (let y = cy - r - 2; y <= cy + r + 2; y++) for (let x = cx - r - 2; x <= cx + r + 2; x++) { const d = Math.hypot(x - cx, y - cy) / r + (fbm(x * .3, y * .3, this.seed + t, 2) - .5) * jag; if (d < 1) this.setG(x, y, t); } }
  zone(id, name, x, y, w, h) { this.zones.push({ id, name, x: x * T, y: y * T, w: w * T, h: h * T }); }
  // ---------- construções ----------
  building(o) {
    const { x, y, w, h } = o, mat = o.mat || WM.LOG, bi = this.blds.length, R = this.R;
    const B = { i: bi, x, y, w, h, mat, name: o.name || '', roofStyle: o.roof || 'tin', alpha: 1, lock: o.lock || null, kind: o.kind || 'izba', noRoof: !!o.noRoof };
    this.blds.push(B);
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      if (!this.inb(i, j)) continue; const k = this.idx(i, j); this.bld[k] = bi;
      const edge = i === x || j === y || i === x + w - 1 || j === y + h - 1;
      if (edge) { this.wall[k] = mat; this.wk[k] = 0; } else { this.wall[k] = 0; this.g[k] = o.floor ?? G.FWOOD; }
    }
    // paredes internas (cômodos)
    for (const [ax, ay, bx2, by2, dx, dy] of (o.walls || [])) for (let j = ay; j <= by2; j++) for (let i = ax; i <= bx2; i++) { const k = this.idx(i, j); if (i === dx && j === dy) { this.wall[k] = 0; this.g[k] = o.floor ?? G.FWOOD; continue; } this.wall[k] = mat; this.wk[k] = 0; }
    // portas: [lado, posição] lado: 'S','N','W','E'
    const doors = o.doors || [['S', Math.floor(w / 2)]];
    const at = (s, p) => s === 'S' ? [x + p, y + h - 1] : s === 'N' ? [x + p, y] : s === 'W' ? [x, y + p] : [x + w - 1, y + p];
    for (const [s, p] of doors) { const [dx, dy] = at(s, p), k = this.idx(dx, dy); this.wk[k] = 2; this.wall[k] = mat; }
    B.doors = doors.map(([s, p]) => at(s, p));
    // janelas automáticas
    const win = o.win ?? .4;
    for (let i = x + 1; i < x + w - 1; i++) for (const j of [y, y + h - 1]) { const k = this.idx(i, j); if (this.wk[k] === 0 && (i - x) % 2 === 0 && R() < win) this.wk[k] = R() < .25 ? 3 : 1; }
    for (let j = y + 1; j < y + h - 1; j++) for (const i of [x, x + w - 1]) { const k = this.idx(i, j); if (this.wk[k] === 0 && (j - y) % 2 === 1 && R() < win * .7) this.wk[k] = R() < .25 ? 3 : 1; }
    if (!B.noRoof) { B.roof = makeRoof(w * T, (h - 1) * T + 24, B.roofStyle, this.seed + bi * 13); if (this.season === 'inverno') B.roof = snowRoof(B.roof, this.seed + bi * 13); }
    return B;
  }
  fence(x0, y0, x1, y1, kind = 'wood', gaps = []) {
    const horiz = y0 === y1, n = horiz ? Math.abs(x1 - x0) : Math.abs(y1 - y0), sx = Math.sign(x1 - x0), sy = Math.sign(y1 - y0);
    for (let s = 0; s <= n; s++) { if (gaps.includes(s)) continue; const tx = x0 + sx * s, ty = y0 + sy * s; if (!this.inb(tx, ty) || this.wall[this.idx(tx, ty)]) continue; this.fen.push({ tx, ty, kind, horiz, v: s }); }
  }
  tree(px, py, kind) { const v = Math.floor(hash2(px | 0, py | 0, this.seed) * 10), key = 'tr' + kind + v + this.season, t = ART[key] || (ART[key] = makeTreeS(kind, v * 7919 + kind.length * 31 + 5, this.season)), o = { x: px, y: py, spr: t, tree: 1, kind: 'tree' }; this.objs.push(o); if (t.r) this.cols.push(o.col = { x: px - t.r, y: py - t.r, w: t.r * 2, h: t.r * 2, m: 1, b: 0 }); }
  prop(px, py, kind, opt = {}) {
    const p = prop(kind, opt.v ?? Math.floor(this.R() * 4)); const o = { x: px, y: py, spr: { c: p.c, ax: p.ax, ay: p.ay }, kind, flat: opt.flat };
    this.objs.push(o);
    if (opt.col !== false && !opt.flat) { const cw = opt.cw ?? p.w * .8, ch = opt.ch ?? Math.min(14, p.h * .45); this.cols.push({ x: px - cw / 2, y: py - ch, w: cw, h: ch, m: 1, b: opt.b ? 1 : 0 }); }
    return o;
  }
  cont(px, py, kind, opt = {}) {
    const K = CONT_KIND[kind], o = this.prop(px, py, opt.spr || K.spr, { b: 1, ...opt });
    const c = { x: px, y: py - 6, kind, name: opt.name || K.n, table: opt.table || K.t || kind, kk: opt.kk || null, grid: newGrid(K.g[0], K.g[1]), k: K.k, lock: opt.lock || null, fixed: opt.fixed || null, searched: false, obj: o, b: opt.b ?? -1 };
    this.conts.push(c); return c;
  }
  vehicle(px, py, kind, color, orient) { const v = vehicle(kind, color, orient, Math.floor(this.R() * 9)); this.objs.push({ x: px, y: py + v.h / 2, spr: { c: v.c, ax: v.w / 2, ay: v.h }, kind: 'veh' }); this.cols.push({ x: px - v.w / 2 + 2, y: py - v.h / 2 + 4, w: v.w - 4, h: v.h - 6, m: 1, b: 1 }); }
  // ---------- finalização ----------
  finalize() {
    const W = this.W, H = this.H;
    for (let k = 0; k < W * H; k++) { this.solid[k] = 0; if (this.wall[k]) { const kind = this.wk[k]; this.solid[k] = kind === 2 ? 0 : kind === 1 ? SOL.MOVE : SOL.MOVE | SOL.SIGHT | SOL.BULLET; } }
    for (const L of this.locks) if (L.open) { const k = this.idx(L.tx, L.ty); this.wk[k] = 2; this.solid[k] = 0; }
    for (const f of this.fen) { const k = this.idx(f.tx, f.ty); this.solid[k] |= f.kind === 'conc' ? SOL.MOVE | SOL.SIGHT | SOL.BULLET : SOL.MOVE; }
    this.buildSegs();
    // grade espacial de colisores
    this.cg = new Map(); const C = 4 * T;
    this.cols.forEach((c, i) => { for (let gy = Math.floor(c.y / C); gy <= Math.floor((c.y + c.h) / C); gy++) for (let gx = Math.floor(c.x / C); gx <= Math.floor((c.x + c.w) / C); gx++) { const key = gx + gy * 1000; if (!this.cg.has(key)) this.cg.set(key, []); this.cg.get(key).push(c); } });
    this.objs.sort((a, b) => a.y - b.y);
  }
  // segmentos de visão (bordas de tiles que bloqueiam a vista); refeito quando uma porta trancada abre
  buildSegs() {
    const W = this.W, H = this.H; this.segs = []; const sb = (x, y) => !this.inb(x, y) || (this.solid[this.idx(x, y)] & SOL.SIGHT);
    for (let y = 0; y <= H; y++) { let run = -1, dir = 0; for (let x = 0; x <= W; x++) { const a = y > 0 && x < W ? sb(x, y - 1) : false, b = y < H && x < W ? sb(x, y) : false, e = x < W && a !== b ? (a ? 1 : 2) : 0; if (e !== dir) { if (dir) this.segs.push([run * T, y * T, x * T, y * T]); run = x; dir = e; } } }
    for (let x = 0; x <= W; x++) { let run = -1, dir = 0; for (let y = 0; y <= H; y++) { const a = x > 0 && y < H ? sb(x - 1, y) : false, b = x < W && y < H ? sb(x, y) : false, e = y < H && a !== b ? (a ? 1 : 2) : 0; if (e !== dir) { if (dir) this.segs.push([x * T, run * T, x * T, y * T]); run = y; dir = e; } } }
  }
  colsNear(x, y, r) { const C = 4 * T, out = new Set(); for (let gy = Math.floor((y - r) / C); gy <= Math.floor((y + r) / C); gy++) for (let gx = Math.floor((x - r) / C); gx <= Math.floor((x + r) / C); gx++) { const l = this.cg.get(gx + gy * 1000); if (l) for (const c of l) out.add(c); } return out; }
  solidAt(px, py, mask) { const tx = Math.floor(px / T), ty = Math.floor(py / T); if (!this.inb(tx, ty)) return true; return (this.solid[this.idx(tx, ty)] & mask) !== 0; }
  // move um círculo com deslizamento
  move(e, dx, dy, r = 6) {
    const step = (ax, ay) => {
      e.x += ax; e.y += ay;
      for (let it = 0; it < 2; it++) {
        const x0 = Math.floor((e.x - r) / T), x1 = Math.floor((e.x + r) / T), y0 = Math.floor((e.y - r) / T), y1 = Math.floor((e.y + r) / T);
        for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { if (this.inb(tx, ty) && !(this.solid[this.idx(tx, ty)] & SOL.MOVE)) continue; this.pushOut(e, tx * T, ty * T, T, T, r); }
        for (const c of this.colsNear(e.x, e.y, r + 8)) if (c.m) this.pushOut(e, c.x, c.y, c.w, c.h, r);
      }
    };
    const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6) || 1; for (let i = 0; i < n; i++) { step(dx / n, 0); step(0, dy / n); }
  }
  pushOut(e, rx, ry, rw, rh, r) {
    const cx = clamp(e.x, rx, rx + rw), cy = clamp(e.y, ry, ry + rh), dx = e.x - cx, dy = e.y - cy, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return;
    if (d2 > 1e-6) { const d = Math.sqrt(d2), p = r - d; e.x += dx / d * p; e.y += dy / d * p; }
    else { const l = e.x - rx, rr = rx + rw - e.x, t = e.y - ry, b = ry + rh - e.y, m = Math.min(l, rr, t, b); if (m === l) e.x = rx - r; else if (m === rr) e.x = rx + rw + r; else if (m === t) e.y = ry - r; else e.y = ry + rh + r; }
  }
  // linha de visão por tiles (DDA)
  los(x0, y0, x1, y1, mask = SOL.SIGHT) {
    const dx = x1 - x0, dy = y1 - y0, n = Math.ceil(Math.hypot(dx, dy) / 8);
    for (let i = 1; i < n; i++) { const px = x0 + dx * i / n, py = y0 + dy * i / n; if (this.solidAt(px, py, mask)) return false; }
    return true;
  }
  // raio de bala: retorna distância até bater em parede/colisor
  ray(x0, y0, a, maxD) {
    const cs = Math.cos(a), sn = Math.sin(a); let best = maxD, hitWall = false;
    for (let d = 4; d < maxD; d += 4) { if (this.solidAt(x0 + cs * d, y0 + sn * d, SOL.BULLET)) { best = d; hitWall = true; break; } }
    for (const c of this.colsNear(x0 + cs * best / 2, y0 + sn * best / 2, best / 2 + 40)) { if (!c.b) continue; const t = rayRect(x0, y0, cs, sn, c.x, c.y, c.w, c.h); if (t !== null && t < best && t > 2) { best = t; hitWall = true; } }
    return { d: best, wall: hitWall };
  }
  inside(px, py) { const tx = Math.floor(px / T), ty = Math.floor(py / T); if (!this.inb(tx, ty)) return -1; const k = this.idx(tx, ty); return this.wall[k] && this.wk[k] !== 2 ? -1 : this.bld[k]; }
}
function rayRect(ox, oy, dx, dy, rx, ry, rw, rh) {
  let t0 = -Infinity, t1 = Infinity;
  for (const [o, d, mn, mx] of [[ox, dx, rx, rx + rw], [oy, dy, ry, ry + rh]]) { if (Math.abs(d) < 1e-9) { if (o < mn || o > mx) return null; continue; } let a = (mn - o) / d, b = (mx - o) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
  return t0 <= t1 && t1 > 0 ? Math.max(0, t0) : null;
}
// polígono de visibilidade (varredura angular)
function visPoly(Wd, px, py, R) {
  const segs = [], pts = [];
  for (const s of Wd.segs) { const [x1, y1, x2, y2] = s; if (Math.min(x1, x2) > px + R || Math.max(x1, x2) < px - R || Math.min(y1, y2) > py + R || Math.max(y1, y2) < py - R) continue; segs.push(s); }
  const angs = []; for (let i = 0; i < 72; i++) angs.push(i / 72 * TAU - Math.PI);
  for (const [x1, y1, x2, y2] of segs) for (const [x, y] of [[x1, y1], [x2, y2]]) { if (Math.abs(x - px) > R || Math.abs(y - py) > R) continue; const a = Math.atan2(y - py, x - px); angs.push(a - .0008, a + .0008); }
  angs.sort((a, b) => a - b);
  for (const a of angs) {
    const dx = Math.cos(a), dy = Math.sin(a); let best = R;
    for (const [x1, y1, x2, y2] of segs) {
      const sx = x2 - x1, sy = y2 - y1, den = dx * sy - dy * sx; if (Math.abs(den) < 1e-9) continue;
      const t = ((x1 - px) * sy - (y1 - py) * sx) / den, u = ((x1 - px) * dy - (y1 - py) * dx) / den;
      if (t > 0 && t < best && u >= 0 && u <= 1) best = t;
    }
    pts.push(px + dx * best, py + dy * best);
  }
  return pts;
}

// ---------- renderização ----------
const CH = 16; // tiles por chunk
// neve contínua em coordenadas do mundo: ruído amostrado a cada 4 px e interpolado, sem emendas entre ladrilhos
const SNOW_COV = { [G.ROAD]: .42, [G.RAIL]: .5, [G.GRAVEL]: .72, [G.MUD]: .85 };
function snowLayer(Wd, cx, cy) {
  const S = CH * T, n = S / 4 + 1, N = new Float32Array(n * n), ox = cx * S, oy = cy * S;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const wx = ox + i * 4, wy = oy + j * 4; N[j * n + i] = .72 * fbm(wx * .055, wy * .055, 77, 2) + .28 * vnoise(wx * .016, wy * .016, 91); }
  const { c, x } = mk(S, S), im = x.createImageData(S, S), d = im.data;
  for (let ty = 0; ty < CH; ty++) for (let tx = 0; tx < CH; tx++) {
    const X = cx * CH + tx, Y = cy * CH + ty; if (!Wd.inb(X, Y)) continue; const k = Wd.idx(X, Y), t = Wd.g[k];
    if (Wd.bld[k] >= 0 || Wd.wall[k] || t === G.ICE || t === G.WATER) continue;
    const cov = SNOW_COV[t] ?? .95;
    for (let py = 0; py < T; py++) for (let px = 0; px < T; px++) {
      const lx = tx * T + px, ly = ty * T + py, gx = lx / 4, gy = ly / 4, i0 = gx | 0, j0 = gy | 0, fx = gx - i0, fy = gy - j0, b = j0 * n + i0, h = hash2(ox + lx, oy + ly, 13);
      const q = (N[b] * (1 - fx) + N[b + 1] * fx) * (1 - fy) + (N[b + n] * (1 - fx) + N[b + n + 1] * fx) * fy + (h - .5) * .035;
      if (q > cov) continue; const o = (ly * S + lx) * 4;
      let r = 214, g = 222, bb = 228, a = 255;
      if (q > cov - .035) { r = 176; g = 186; bb = 193; a = 200; } else if (q < .36) { r = 241; g = 244; bb = 246; } else if (q < .5) { r = 229; g = 234; bb = 238; }
      if (h > .993) r = g = bb = 255;
      d[o] = r; d[o + 1] = g; d[o + 2] = bb; d[o + 3] = a;
    }
  }
  x.putImageData(im, 0, 0); return c;
}
function groundChunk(Wd, cx, cy) {
  const key = cx + ',' + cy; if (Wd.chunks.has(key)) return Wd.chunks.get(key);
  const { c, x } = mk(CH * T, CH * T);
  for (let ty = 0; ty < CH; ty++) for (let tx = 0; tx < CH; tx++) {
    const X = cx * CH + tx, Y = cy * CH + ty; if (!Wd.inb(X, Y)) continue; const k = Wd.idx(X, Y);
    let t = Wd.g[k]; if (Wd.wall[k] && Wd.wk[k] === 2) t = Wd.indoor ? G.FCONC : G.FWOOD;
    const nv = t === G.GRASS ? Wd.gv[k] : Wd.gv[k] % 8; x.drawImage(groundTile(t, t === G.ROAD || t === G.WATER ? (X * 3 + Y * 5) % 6 : nv), tx * T, ty * T);
  }
  // estação: neve no inverno, tons no outono e na primavera (só ao ar livre)
  const winter = Wd.season === 'inverno' && !Wd.indoor, tint = !Wd.indoor && { outono: 'rgba(150,105,35,.13)', primavera: 'rgba(70,150,50,.08)' }[Wd.season];
  if (winter || tint) for (let ty = 0; ty < CH; ty++) for (let tx = 0; tx < CH; tx++) {
    const X = cx * CH + tx, Y = cy * CH + ty; if (!Wd.inb(X, Y)) continue; const k = Wd.idx(X, Y), t = Wd.g[k]; if (Wd.bld[k] >= 0 || Wd.wall[k]) continue;
    if (!winter && (t === G.GRASS || t === G.FIELD)) { x.fillStyle = tint; x.fillRect(tx * T, ty * T, T, T); }
  }
  if (winter) x.drawImage(snowLayer(Wd, cx, cy), 0, 0);
  // franjas de grama sobre terrenos vizinhos
  if (!winter) for (let ty = 0; ty < CH; ty++) for (let tx = 0; tx < CH; tx++) {
    const X = cx * CH + tx, Y = cy * CH + ty; if (!Wd.inb(X, Y)) continue; const k = Wd.idx(X, Y), t = Wd.g[k];
    if (t === G.GRASS || Wd.wall[k] || Wd.bld[k] >= 0 || t === G.FIELD) continue;
    if (Wd.G(X, Y - 1) === G.GRASS && Wd.bld[Wd.idx(X, Math.max(0, Y - 1))] < 0) drawFringe(x, tx * T, ty * T, 0, Wd.seed);
    if (Wd.G(X, Y + 1) === G.GRASS && Y + 1 < Wd.H && Wd.bld[Wd.idx(X, Y + 1)] < 0) drawFringe(x, tx * T, ty * T, 1, Wd.seed + 1);
    if (Wd.G(X - 1, Y) === G.GRASS && X > 0 && Wd.bld[Wd.idx(X - 1, Y)] < 0) drawFringe(x, tx * T, ty * T, 2, Wd.seed + 2);
    if (Wd.G(X + 1, Y) === G.GRASS && X + 1 < Wd.W && Wd.bld[Wd.idx(X + 1, Y)] < 0) drawFringe(x, tx * T, ty * T, 3, Wd.seed + 3);
  }
  // decalques planos (manchas, tapetes)
  for (const d of Wd.decals) { const lx = d.x - cx * CH * T, ly = d.y - cy * CH * T; if (lx < -80 || ly < -80 || lx > CH * T + 80 || ly > CH * T + 80) continue; d.draw(x, lx, ly); }
  Wd.chunks.set(key, c); return c;
}
function wallTileDraw(g, Wd, X, Y) {
  const k = Wd.idx(X, Y), m = Wd.wall[k], kind = Wd.wk[k], below = Y + 1 < Wd.H && Wd.wall[Wd.idx(X, Y + 1)] && Wd.wk[Wd.idx(X, Y + 1)] !== 2;
  const px = X * T, py = Y * T, v = (X * 7 + Y * 3) % 3;
  if (kind === 2) { // porta: só batente
    g.drawImage(wallCap(m, 0, v), px, py, 32, 4); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(px, py + 4, 32, 4); return;
  }
  if (below) { g.drawImage(wallCap(m, 1, v), px, py); return; }
  g.drawImage(wallCap(m, 0, v), px, py); g.drawImage(wallFace(m, kind, v), px, py + 12);
}
// desenha o mundo: chão, paredes/objetos/entidades ordenados por y, telhados
function drawWorld(Wd, cam, ents, opt = {}) {
  const g = bx, x0 = Math.floor(cam.x), y0 = Math.floor(cam.y);
  g.setTransform(1, 0, 0, 1, -x0, -y0);
  const cx0 = Math.floor(x0 / (CH * T)), cy0 = Math.floor(y0 / (CH * T)), cx1 = Math.floor((x0 + VW) / (CH * T)), cy1 = Math.floor((y0 + VH) / (CH * T));
  g.fillStyle = Wd.indoor ? '#0b0c0b' : Wd.season === 'inverno' ? '#b9c3c9' : '#1e2216'; g.fillRect(x0, y0, VW, VH);
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) if (cx >= 0 && cy >= 0 && cx * CH < Wd.W && cy * CH < Wd.H) g.drawImage(groundChunk(Wd, cx, cy), cx * CH * T, cy * CH * T);
  if (opt.underlay) opt.underlay(g);
  // objetos planos
  for (const o of Wd.objs) if (o.flat && o.x > x0 - 60 && o.x < x0 + VW + 60 && o.y > y0 - 60 && o.y < y0 + VH + 80) g.drawImage(o.spr.c, Math.round(o.x - o.spr.ax), Math.round(o.y - o.spr.ay));
  // lista ordenada
  const L = [], tx0 = Math.max(0, Math.floor(x0 / T)), tx1 = Math.min(Wd.W - 1, Math.floor((x0 + VW) / T)), ty0 = Math.max(0, Math.floor(y0 / T) - 1), ty1 = Math.min(Wd.H - 1, Math.floor((y0 + VH) / T) + 1);
  for (let ty = ty0; ty <= ty1; ty++) L.push({ y: (ty + 1) * T - .5, row: ty });
  for (const o of Wd.objs) { if (o.flat) continue; const s = o.spr; if (o.x + s.c.width < x0 || o.x - s.c.width > x0 + VW || o.y - s.ay > y0 + VH + 10 || o.y + 10 < y0) continue; L.push({ y: o.y, o }); }
  for (const f of Wd.fen) { const px = f.tx * T, py = f.ty * T; if (px < x0 - 40 || px > x0 + VW + 40 || py < y0 - 60 || py > y0 + VH + 40) continue; L.push({ y: py + (f.horiz ? 24 : 31), f }); }
  for (const e of ents) L.push({ y: e.y, e });
  L.sort((a, b) => a.y - b.y);
  const pl = opt.player;
  for (const it of L) {
    if (it.row !== undefined) { const ty = it.row; for (let tx = tx0; tx <= tx1; tx++) if (Wd.wall[Wd.idx(tx, ty)]) wallTileDraw(g, Wd, tx, ty); }
    else if (it.o) {
      const o = it.o, s = o.spr, dx = Math.round(o.x - s.ax), dy = Math.round(o.y - s.ay);
      if (o.tree && pl && pl.x > dx && pl.x < dx + s.c.width && pl.y < o.y - 4 && pl.y > dy) { g.globalAlpha = .45; g.drawImage(s.c, dx, dy); g.globalAlpha = 1; }
      else g.drawImage(s.c, dx, dy);
      if (o.glow) o.glow(g);
    }
    else if (it.f) { const f = it.f, c = fenceTile(f.kind, f.horiz, f.v % 4); if (f.horiz) g.drawImage(c, f.tx * T, f.ty * T + 32 - c.height + 2); else g.drawImage(c, f.tx * T + 16 - c.width / 2, f.ty * T + 32 - c.height + 4); }
    else it.e.draw(g);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
}
function drawRoofs(Wd, cam, inB) {
  const g = bx; g.setTransform(1, 0, 0, 1, -Math.floor(cam.x), -Math.floor(cam.y));
  for (const B of Wd.blds) {
    if (!B.roof) continue; const want = B.i === inB ? 0 : 1; B.alpha += (want - B.alpha) * .2; if (B.alpha < .02) continue;
    const px = B.x * T, py = B.y * T - 12; if (px > cam.x + VW || px + B.w * T < cam.x || py > cam.y + VH || py + B.h * T < cam.y) continue;
    g.globalAlpha = B.alpha; g.drawImage(B.roof, px, py);
    g.globalAlpha = B.alpha * .35; g.fillStyle = '#000'; g.fillRect(px + 3, py + B.roof.height, B.w * T - 3, 4);
  }
  g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0);
}
