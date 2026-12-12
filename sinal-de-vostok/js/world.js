// SINAL DE VOSTOK — o mapa: uma aldeia russa de 1994 à beira da estrada, com prédio de painéis, loja, colcoz, lagoa, posto militar e a cratera.
import * as THREE from 'three';
import { Builder, G, mulberry, makeNoise, distPoly, smooth, clamp, lerp, softTexture } from './lib.js';

export const MAP = 98;                          // meia largura andável
export const CRASH = { x: 64, z: -60 };
export const POND = { x: 40, z: 40, r: 11 };
export const FIELD = { x0: -2, x1: 26, z0: 28, z1: 68 };
export const ROADS = [
  { id: 'estrada', pts: [[-130, 8], [-60, 6], [-20, 2], [20, -2], [60, -4], [130, -2]], w: 7, asfalto: true },
  { id: 'aldeia', pts: [[2, -1], [5, -25], [-1, -50], [5, -78], [2, -112]], w: 4.2 },
  { id: 'colcoz', pts: [[-18, 3], [-23, 24], [-28, 50]], w: 4 },
  { id: 'trilha', pts: [[44, -4], [52, -24], [58, -46]], w: 2.6 },
];
const MAIN = ROADS[0];

const nA = makeNoise(11), nB = makeNoise(23), nC = makeNoise(37);
export function height(x, z) {
  let h = (nA(x * 0.035, z * 0.035) - 0.5) * 1.3 + (nB(x * 0.12 + 50, z * 0.12) - 0.5) * 0.28;
  const r = Math.max(Math.abs(x), Math.abs(z)); h += smooth(96, 128, r) * 7;
  const dc = Math.hypot(x - CRASH.x, z - CRASH.z);
  if (dc < 16) h += -(1 - smooth(0, 10, dc)) * 2.4 + Math.exp(-((dc - 10.5) ** 2) / 3) * 0.9;
  const dp = Math.hypot(x - POND.x, z - POND.z); h -= (1 - smooth(POND.r - 4, POND.r + 1.5, dp)) * 1.8;
  return h;
}
function mainZ(x) { const p = MAIN.pts; for (let i = 0; i < p.length - 1; i++) if (x <= p[i + 1][0]) { const t = (x - p[i][0]) / (p[i + 1][0] - p[i][0]); return lerp(p[i][1], p[i + 1][1], t); } return p[p.length - 1][1]; }

const ZONAS = [
  ['Posto militar', 66, -20, 100, 16], ['Loja «Produtos»', 16, 6, 33, 20], ['Prédio n.º 3', -90, -45, -28, -6],
  ['Colcoz «Zarya»', -72, 26, -26, 64], ['Lagoa', 26, 26, 55, 55], ['Campo do colcoz', FIELD.x0, FIELD.z0, FIELD.x1, FIELD.z1],
  ['Aldeia de Vostok', -24, -82, 26, -6],
];
export function zonaAt(x, z) {
  if (Math.hypot(x - CRASH.x, z - CRASH.z) < 24) return 'Cratera';
  for (const [n, x0, z0, x1, z1] of ZONAS) if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return n;
  if (Math.abs(z - mainZ(x)) < 9) return 'Estrada de Vostok';
  return 'Floresta';
}

function groundColor(x, z, out) {
  const n1 = nA(x * 0.06 + 3, z * 0.06), n2 = nC(x * 0.18, z * 0.18);
  out.set('#6a6f47').lerp(C1.set('#878055'), smooth(0.45, 0.75, n1)).lerp(C1.set('#4d583b'), smooth(0.55, 0.8, n2) * 0.6);
  if (x >= FIELD.x0 && x <= FIELD.x1 && z >= FIELD.z0 && z <= FIELD.z1) out.set('#5a4a39');
  for (const r of ROADS) {
    const d = distPoly(x, z, r.pts);
    if (r.asfalto) { if (d < r.w / 2 + 1.6) out.lerp(C1.set('#7a7466'), 0.85); }
    else if (d < r.w / 2 + 1.2) out.lerp(C1.set(n2 > 0.5 ? '#6d5e4a' : '#5a4e3e'), 1 - smooth(r.w / 2 - 0.4, r.w / 2 + 1.2, d));
  }
  const dc = Math.hypot(x - CRASH.x, z - CRASH.z);
  if (dc < 24) out.lerp(C1.set(dc < 11 ? '#2b2724' : '#3d3832'), 1 - smooth(8, 24, dc + n2 * 6));
  const dp = Math.hypot(x - POND.x, z - POND.z); if (dp < POND.r + 2.5) out.lerp(C1.set('#463f30'), 1 - smooth(POND.r, POND.r + 2.5, dp));
  for (const y of YARDS) if (x > y[0] && x < y[2] && z > y[1] && z < y[3]) out.lerp(C1.set('#5d553c'), 0.35);
  return out;
}
const C1 = new THREE.Color();
const YARDS = [];

export function buildWorld(scene, q) {
  const rand = mulberry(1994);
  const R = (a, b) => a + rand() * (b - a);
  const W = {
    boxes: [], circles: [], loot: [], interiors: [], occluders: [], lamps: [], chimneys: [], birches: [], wetMats: [], litMats: [],
    crash: null, excl: [], height, zonaAt,
  };
  const std = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  // na sombra, só as faces de trás projetam: a face iluminada não sombreia a si mesma (listras que piscam no telhado e no chão)
  std.shadowSide = THREE.BackSide;
  W.wetMats.push(std);
  const invis = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); invis.shadowSide = THREE.BackSide;
  const litMat = new THREE.MeshStandardMaterial({ color: '#2a2418', emissive: '#ffb25e', emissiveIntensity: 0, roughness: 0.6 });
  W.litMats.push(litMat);
  const water = new THREE.MeshStandardMaterial({ color: '#263131', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.9 }); W.water = water;
  const B = new Builder(rand);
  const col = (x0, z0, x1, z1) => W.boxes.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) });
  const colc = (x, z, r) => W.circles.push({ x, z, r });
  const excl = (x0, z0, x1, z1) => W.excl.push([x0, z0, x1, z1]);
  const gAt = (x0, z0, x1, z1, f) => { let v = f === 'max' ? -1e9 : 1e9; for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) { const h = height(lerp(x0, x1, i / 2), lerp(z0, z1, j / 2)); v = f === 'max' ? Math.max(v, h) : Math.min(v, h); } return v; };
  const loot = (kind, x, z, y, inside = -1) => W.loot.push({ id: W.loot.length, kind, x, z, y, inside, searched: false, items: null });

  // ---------- terreno (montado no fim, depois dos quintais) ----------
  function terrain() {
    const SZ = 260, SEG = 170, g = new THREE.PlaneGeometry(SZ, SZ, SEG, SEG); g.rotateX(-Math.PI / 2);
    const ng = g.toNonIndexed(); g.dispose();
    const p = ng.attributes.position, cols = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
    for (let i = 0; i < p.count; i += 3) {
      const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      groundColor(cx, cz, c); const f = 1 + (rand() - 0.5) * 0.08;
      for (let k = 0; k < 3; k++) { cols[(i + k) * 3] = c.r * f; cols[(i + k) * 3 + 1] = c.g * f; cols[(i + k) * 3 + 2] = c.b * f; }
    }
    ng.setAttribute('color', new THREE.BufferAttribute(cols, 3)); ng.computeVertexNormals();
    const tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 }); W.wetMats.push(tm);
    const m = new THREE.Mesh(ng, tm); m.receiveShadow = true; m.name = 'terreno'; scene.add(m);
  }

  // ---------- asfalto rachado da estrada principal ----------
  {
    const pts = MAIN.pts, hw = MAIN.w / 2, c = new THREE.Color();
    const quad = (a, b, cc, d, color) => { c.set(color); for (const v of [a, cc, b, a, d, cc]) { B.p.push(v[0], v[1], v[2]); B.c.push(c.r, c.g, c.b); } };
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 1.5);
      const nx = -(bz - az) / L, nz = (bx - ax) / L;
      for (let k = 0; k < n; k++) {
        const t0 = k / n, t1 = (k + 1) / n;
        const x0 = lerp(ax, bx, t0), z0 = lerp(az, bz, t0), x1 = lerp(ax, bx, t1), z1 = lerp(az, bz, t1);
        const e0 = hw - (rand() < 0.3 ? R(0, 0.5) : 0), e1 = hw - (rand() < 0.3 ? R(0, 0.5) : 0);
        const P = (x, z, o) => [x + nx * o, height(x + nx * o, z + nz * o) + 0.08, z + nz * o];
        const tone = rand() < 0.12 ? '#2e2f2d' : rand() < 0.2 ? '#474843' : '#3c3d3a';
        quad(P(x0, z0, -e0), P(x1, z1, -e1), P(x1, z1, 0), P(x0, z0, 0), tone);
        quad(P(x0, z0, 0), P(x1, z1, 0), P(x1, z1, e1), P(x0, z0, e0), rand() < 0.15 ? '#2e2f2d' : '#3d3e3b');
      }
    }
  }

  // ---------- poças nas estradas de terra ----------
  {
    const geo = new THREE.CircleGeometry(1, 9); geo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 26; i++) {
      const r = ROADS[1 + (i % 3)], seg = Math.floor(rand() * (r.pts.length - 1)), t = rand();
      const x = lerp(r.pts[seg][0], r.pts[seg + 1][0], t) + R(-1, 1), z = lerp(r.pts[seg][1], r.pts[seg + 1][1], t) + R(-1, 1);
      if (Math.abs(x) > MAP || Math.abs(z) > MAP) continue;
      const m = new THREE.Mesh(geo, water); m.position.set(x, height(x, z) + 0.05, z); m.scale.set(R(0.6, 1.6), 1, R(0.5, 1.1)); m.rotation.y = R(0, 3); m.receiveShadow = true; scene.add(m);
    }
  }

  // ---------- paredes com aberturas ----------
  function subtract(segs, a, b) { const out = []; for (const [s, e] of segs) { if (b <= s || a >= e) { out.push([s, e]); continue; } if (a > s) out.push([s, a]); if (b < e) out.push([b, e]); } return out; }
  // parede alinhada a um eixo, de (ax,az) a (bx,bz) com a<b; ops: aberturas {a,b,y0,y1,door,lit,broken,boards}; out: lado de fora (+1/-1)
  function wallRun(b, bl, ax, az, bx, bz, y0, h, t, color, ops, o = {}) {
    const alongX = Math.abs(az - bz) < 1e-6, L = alongX ? bx - ax : bz - az, ext = o.ext || 0;
    const cut = new Set([0, h]); for (const op of ops) { cut.add(op.y0); cut.add(op.y1); }
    if (o.logs) for (let y = o.logs; y < h; y += o.logs) cut.add(+y.toFixed(3));
    const ys = [...cut].filter(y => y >= 0 && y <= h).sort((p, q) => p - q);
    for (let i = 0; i < ys.length - 1; i++) {
      const ya = ys[i], yb = ys[i + 1]; if (yb - ya < 0.01) continue; const ym = (ya + yb) / 2;
      let segs = [[-ext, L + ext]]; for (const op of ops) if (op.y0 < ym && op.y1 > ym) segs = subtract(segs, op.a, op.b);
      for (const [s, e] of segs) {
        if (e - s < 0.04) continue; const c = (s + e) / 2;
        if (alongX) b.box(e - s, yb - ya, t, ax + c, y0 + ya, az, color, { j: o.j }); else b.box(t, yb - ya, e - s, ax, y0 + ya, az + c, color, { j: o.j });
      }
    }
    const out = o.out || 1;
    for (const op of ops) {
      if (op.door) continue;
      const c = (op.a + op.b) / 2, ww = op.b - op.a, hh = op.y1 - op.y0;
      const put = (bb, w2, h2, d2, u, y, off, colr, extra) => { if (alongX) bb.box(w2, h2, d2, ax + u, y0 + y, az + off, colr, extra); else bb.box(d2, h2, w2, ax + off, y0 + y, az + u, colr, extra); };
      if (!op.broken) put(op.lit ? bl : b, ww, hh, 0.05, c, op.y0, 0, op.lit ? '#d8a868' : '#1b2024', { j: 0.15 });
      if (op.boards) for (let k = 0; k < 3; k++) put(b, ww + 0.3, 0.16, 0.05, c, op.y0 + 0.15 + k * hh / 3, out * (t / 2 + 0.03), '#6a5d4a', { j: 0.2 });
      if (o.frame) {
        const fo = out * (t / 2 + 0.035), fc = o.frame;
        put(b, ww + 0.36, 0.16, 0.07, c, op.y1, fo, fc); put(b, ww + 0.3, 0.1, 0.12, c, op.y0 - 0.1, fo, fc);
        put(b, 0.1, hh, 0.07, op.a - 0.05, op.y0, fo, fc); put(b, 0.1, hh, 0.07, op.b + 0.05, op.y0, fo, fc);
        if (o.shutter) { put(b, ww * 0.5, hh, 0.04, op.a - ww * 0.28, op.y0, fo + out * 0.02, o.shutter, { j: 0.15 }); put(b, ww * 0.5, hh, 0.04, op.b + ww * 0.28, op.y0, fo + out * 0.02, o.shutter, { j: 0.15 }); }
      }
    }
    let segs = [[-ext, L + ext]]; for (const op of ops) if (op.door) segs = subtract(segs, op.a, op.b);
    for (const [s, e] of segs) if (alongX) col(ax + s, az - t / 2, ax + e, az + t / 2); else col(ax - t / 2, az + s, ax + t / 2, az + e);
  }
  // fecha um prédio: paredes cortáveis, telhado escondível, sombra cheia e esmaecimento quando tapa o jogador
  function finish(bw, br, bl, y0, rect, enterable, extraMats = []) {
    const wm = std.clone(), rm = std.clone(); W.wetMats.push(wm, rm);
    const wg = bw.geometry(); wg.translate(0, -y0, 0);
    const walls = new THREE.Mesh(wg, wm); walls.position.y = y0; walls.receiveShadow = true; walls.castShadow = !enterable; scene.add(walls);
    const roof = br.mesh(rm, !enterable, true); scene.add(roof);
    let lit = null;
    if (!bl.empty) { const lg = bl.geometry(); lg.translate(0, -y0, 0); lit = new THREE.Mesh(lg, litMat); walls.add(lit); }
    if (enterable) {
      const pw = new THREE.Mesh(wg, invis); pw.position.y = y0; pw.castShadow = true; scene.add(pw);
      const pr = new THREE.Mesh(roof.geometry, invis); pr.castShadow = true; scene.add(pr);
    }
    const box = new THREE.Box3().setFromObject(walls).union(new THREE.Box3().setFromObject(roof));
    const rec = { walls, roof, box, mats: [wm, rm, ...extraMats], op: 1, rect, floorY: y0, cut: 1, enterable };
    for (const m of rec.mats) m.transparent = true;   // fixo: trocar em jogo recompila o shader
    W.occluders.push(rec);
    if (enterable) { rec.index = W.interiors.length; W.interiors.push(rec); }
    return rec;
  }

  // ---------- isbá (casa de toras) ----------
  function izba(cx, cz, door, opt = {}) {
    const w = 6.6, d = 5.4, h = 2.6, t = 0.32, s = door === 'e' ? 1 : -1;
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    const gy = gAt(x0, z0, x1, z1, 'max'), gmin = gAt(x0, z0, x1, z1, 'min'), y0 = gy + 0.45;
    const bw = new Builder(rand), br = new Builder(rand), bl = new Builder(rand);
    const idx = W.interiors.length;
    B.box(w + 0.3, y0 - gmin + 0.39, d + 0.3, cx, gmin - 0.4, cz, '#6a675f', { j: 0.05 });
    B.box(w - 0.2, 0.06, d - 0.2, cx, y0 - 0.06, cz, '#55432f');
    const logC = opt.logC || '#4f3f30', frame = '#c4c0b2', shut = opt.shut || '#5f7686';
    const win = (a, lit) => ({ a: a - 0.45, b: a + 0.45, y0: 0.95, y1: 1.85, lit, broken: !lit && rand() < 0.25, boards: !lit && rand() < 0.25 });
    const dOp = { a: d / 2 - 0.55, b: d / 2 + 0.55, y0: 0, y1: 2.05, door: true };
    const lo = { logs: 0.3, j: 0.14, frame, shutter: shut };
    wallRun(bw, bl, x0, z0, x1, z0, y0, h, t, logC, [win(w * 0.3), win(w * 0.72)], { ...lo, ext: 0.3, out: -1 });
    wallRun(bw, bl, x0, z1, x1, z1, y0, h, t, logC, [win(w * 0.28, opt.lit), win(w * 0.7)], { ...lo, ext: 0.3, out: 1 });
    wallRun(bw, bl, x0, z0 + t / 2, x0, z1 - t / 2, y0, h, t, logC, door === 'w' ? [{ ...dOp, a: dOp.a - t / 2, b: dOp.b - t / 2 }] : [win(d / 2 - t / 2)], { ...lo, out: -1 });
    wallRun(bw, bl, x1, z0 + t / 2, x1, z1 - t / 2, y0, h, t, logC, door === 'e' ? [{ ...dOp, a: dOp.a - t / 2, b: dOp.b - t / 2 }] : [win(d / 2 - t / 2)], { ...lo, out: 1 });
    br.box(w + 0.7, 0.18, d + 0.5, cx, y0 + h - 0.02, cz, '#3f3428');
    const rc = opt.roof || '#5b4b42';
    br.add(G.gable(d + 1.1, 2.0, w + 1.0), cx, y0 + h + 0.15, cz, rc, { ry: Math.PI / 2, j: 0.05 });
    br.box(0.55, 1.5, 0.55, cx - s * w * 0.18, y0 + h + 1.1, cz - 0.4, '#6b4a3b');
    if (opt.smoke) W.chimneys.push(new THREE.Vector3(cx - s * w * 0.18, y0 + h + 2.7, cz - 0.4));
    // porta, degraus
    const dx = cx + s * (w / 2 + 0.02);
    B.box(0.08, 2.0, 1.0, dx + s * 0.45, y0, cz + 0.55, '#3e3125', { ry: s * 1.1 });
    for (let k = 0; k < 3; k++) B.box(0.45, (y0 - gmin) * (1 - k / 3) + 0.05, 1.4, dx + s * (0.35 + k * 0.45), gmin - 0.05, cz, '#5f5446');
    // interior
    const px = cx - s * (w / 2 - t - 0.85), pz = z0 + t + 0.85;
    B.box(1.5, 1.6, 1.5, px, y0, pz, '#bdb7a8', { j: 0.03 }); B.box(0.6, 0.5, 0.6, px, y0 + 1.6, pz, '#b4ae9f');
    B.box(0.5, 0.4, 0.06, px + s * 0.4, y0 + 0.4, pz + 0.76, '#2a2622');
    col(px - 0.75, pz - 0.75, px + 0.75, pz + 0.75);
    const tx = cx - s * 0.4, tz = cz - 0.6;
    B.box(1.2, 0.06, 0.8, tx, y0 + 0.72, tz, '#5a4531'); for (const [a, b] of [[-0.5, -0.32], [0.5, -0.32], [-0.5, 0.32], [0.5, 0.32]]) B.box(0.07, 0.72, 0.07, tx + a, y0, tz + b, '#4a3a2a');
    B.box(0.4, 0.45, 0.4, tx + s * 0.9, y0, tz + 0.1, '#4a3a2a'); B.box(0.25, 0.3, 0.06, tx - 0.2, y0 + 0.78, tz, '#6f6a5c');
    col(tx - 0.65, tz - 0.45, tx + 0.65, tz + 0.45);
    const bz = z1 - t - 0.5;
    B.box(2.0, 0.42, 0.95, cx, y0, bz, '#3b3b38'); B.box(1.9, 0.14, 0.9, cx, y0 + 0.42, bz, '#6c6452'); B.box(0.5, 0.1, 0.7, cx - 0.65, y0 + 0.56, bz, '#8a8474');
    col(cx - 1, bz - 0.48, cx + 1, bz + 0.48);
    B.box(1.9, 0.02, 1.3, cx + 0.2, y0, cz + 0.2, '#563131', { j: 0.03 });
    const ax = cx - s * (w / 2 - t - 0.28), az = cz + 0.9;
    B.box(0.55, 1.85, 1.0, ax, y0, az, '#4b3726'); B.box(0.58, 0.06, 1.04, ax, y0 + 1.85, az, '#3c2c1e');
    col(ax - 0.3, az - 0.5, ax + 0.3, az + 0.5); loot('armario', ax + s * 0.3, az, y0, idx);
    const kx = cx + s * 1.7, kz = z1 - t - 0.35;
    B.box(0.9, 0.5, 0.5, kx, y0, kz, '#5b4227'); B.box(0.92, 0.06, 0.52, kx, y0 + 0.5, kz, '#3f2e1d');
    col(kx - 0.45, kz - 0.25, kx + 0.45, kz + 0.25); loot('bau', kx, kz - 0.25, y0, idx);
    B.box(0.9, 0.04, 0.28, cx - s * 0.2, y0 + 1.6, z0 + t + 0.14, '#4b3a29'); B.box(0.25, 0.3, 0.15, cx - s * 0.4, y0 + 1.64, z0 + t + 0.14, '#7a6f5c');
    // quintal: cerca com portão do lado da estrada, galpão e caixote
    const yx0 = cx - w / 2 - 2.6, yx1 = cx + w / 2 + 2.6, yz0 = cz - d / 2 - 3, yz1 = cz + d / 2 + 3;
    YARDS.push([yx0, yz0, yx1, yz1]); excl(yx0 - 0.5, yz0 - 0.5, yx1 + 0.5, yz1 + 0.5);
    fence(yx0, yz0, yx1, yz0); fence(yx0, yz1, yx1, yz1);
    if (s > 0) { fence(yx0, yz0, yx0, yz1); fence(yx1, yz0, yx1, cz - 1.3); fence(yx1, cz + 1.3, yx1, yz1); }
    else { fence(yx1, yz0, yx1, yz1); fence(yx0, yz0, yx0, cz - 1.3); fence(yx0, cz + 1.3, yx0, yz1); }
    const sx = cx - s * 4.3, sz = cz - 4.2, sy = height(sx, sz) - 0.2;
    B.box(2.2, 2.1, 2.0, sx, sy, sz, '#564c40', { j: 0.1 }); B.box(2.6, 0.12, 2.5, sx, sy + 2.15, sz, '#4d4540', { rx: 0.18 });
    B.box(0.06, 1.7, 0.8, sx + s * 1.13, sy, sz + 0.2, '#3a3128');
    col(sx - 1.1, sz - 1, sx + 1.1, sz + 1);
    const cxx = sx + s * 1.6, czz = sz + 1.4, cy = height(cxx, czz);
    B.box(0.8, 0.6, 0.6, cxx, cy, czz, '#6a5838', { ry: 0.3 }); col(cxx - 0.45, czz - 0.4, cxx + 0.45, czz + 0.4); loot('caixote', cxx, czz, cy);
    if (opt.well) {
      const wx = cx + s * 4.5, wz = cz + 4.2, wy = height(wx, wz);
      B.box(1.3, 0.9, 1.3, wx, wy, wz, '#4d3f30', { j: 0.15 }); B.box(0.1, 1.6, 0.1, wx - 0.6, wy + 0.9, wz, '#3e3226'); B.box(0.1, 1.6, 0.1, wx + 0.6, wy + 0.9, wz, '#3e3226');
      B.add(G.gable(1.7, 0.6, 1.6), wx, wy + 2.5, wz, '#4a4038', { ry: Math.PI / 2 }); B.cyl(0.18, 0.15, 0.3, 6, wx + 0.3, wy + 0.9, wz + 0.4, '#5e6260');
      colc(wx, wz, 0.8);
    }
    if (opt.wood) { for (let k = 0; k < 9; k++) B.add(G.cyl(0.14, 0.14, 1.1, 6), x0 - 0.6, height(x0, cz) + 0.15 + Math.floor(k / 3) * 0.26, cz - 1 + (k % 3) * 0.3, '#6b5538', { rz: Math.PI / 2, j: 0.15 }); col(x0 - 1.2, cz - 1.3, x0 - 0.1, cz + 0.2); }
    finish(bw, br, bl, y0, [x0 + t, z0 + t, x1 - t, z1 - t], true);
  }
  function fence(ax, az, bx, bz) {
    const L = Math.hypot(bx - ax, bz - az), alongX = Math.abs(az - bz) < 1e-6, n = Math.max(1, Math.round(L / 1.6));
    const fc = '#6b6356', lean = rand() < 0.3 ? R(-0.12, 0.12) : 0, broken = rand() < 0.35 ? rand() : -1;
    for (let k = 0; k <= n; k++) { const x = lerp(ax, bx, k / n), z = lerp(az, bz, k / n); B.box(0.12, 1.35, 0.12, x, height(x, z) - 0.15, z, '#5a5246', { rx: alongX ? 0 : lean, rz: alongX ? lean : 0 }); }
    const pk = Math.round(L / 0.24);
    for (let k = 0; k < pk; k++) {
      const t = (k + 0.5) / pk; if (Math.abs(t - broken) < 0.12 || rand() < 0.08) continue;
      const x = lerp(ax, bx, t), z = lerp(az, bz, t), hh = R(0.95, 1.15);
      B.box(alongX ? 0.1 : 0.03, hh, alongX ? 0.03 : 0.1, x, height(x, z) - 0.1, z, fc, { j: 0.18, rx: alongX ? 0 : lean, rz: alongX ? lean : 0 });
    }
    for (const yy of [0.35, 0.85]) { const mx = (ax + bx) / 2, mz = (az + bz) / 2; B.box(alongX ? L : 0.05, 0.08, alongX ? 0.05 : L, mx, height(mx, mz) + yy, mz, '#544c41'); }
    col(ax - 0.06, az - 0.06, bx + 0.06, bz + 0.06);
  }
  izba(-9, -16, 'e', { wood: true });
  izba(14, -30, 'w', { logC: '#584635', roof: '#5f625f' });
  izba(-11, -43, 'e', { well: true, roof: '#4e4339' });
  izba(15, -57, 'w', { lit: true, smoke: true, logC: '#4a3b2d', shut: '#6c7d6a' });
  izba(-8, -70, 'e', { roof: '#615a52', wood: true });

  // ---------- loja «Produtos» (tijolo) ----------
  {
    const cx = 25, cz = 13.25, w = 11, d = 7.5, h = 3.4, t = 0.36;
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    const gy = gAt(x0, z0, x1, z1, 'max'), gmin = gAt(x0, z0, x1, z1, 'min'), y0 = gy + 0.3, idx = W.interiors.length;
    const bw = new Builder(rand), br = new Builder(rand), bl = new Builder(rand), brick = '#76503f';
    B.box(w + 0.3, y0 - gmin + 0.39, d + 0.3, cx, gmin - 0.4, cz, '#6f6c66'); B.box(w - 0.3, 0.05, d - 0.3, cx, y0 - 0.05, cz, '#6d6a5f');
    const ops = { j: 0.06, frame: '#b9b5a6' };
    wallRun(bw, bl, x0, z0, x1, z0, y0, h, t, brick, [{ a: 1.2, b: 3.6, y0: 0.9, y1: 2.5, broken: true }, { a: w / 2 - 0.8, b: w / 2 + 0.8, y0: 0, y1: 2.3, door: true }, { a: 7.4, b: 9.8, y0: 0.9, y1: 2.5, boards: true }], { ...ops, ext: t / 2, out: -1 });
    wallRun(bw, bl, x0, z1, x1, z1, y0, h, t, brick, [{ a: 3, b: 4.2, y0: 1.4, y1: 2.4 }], { ...ops, ext: t / 2, out: 1 });
    wallRun(bw, bl, x0, z0 + t / 2, x0, z1 - t / 2, y0, h, t, brick, [{ a: 2.5, b: 4, y0: 1.2, y1: 2.4, boards: true }], { ...ops, out: -1 });
    wallRun(bw, bl, x1, z0 + t / 2, x1, z1 - t / 2, y0, h, t, brick, [{ a: 2.5, b: 4, y0: 1.2, y1: 2.4 }], { ...ops, out: 1 });
    br.box(w + 0.4, 0.25, d + 0.4, cx, y0 + h, cz, '#4c4b47'); for (const [a, b, c2, e] of [[w + 0.4, 0.4, cx, z0 - 0.1], [w + 0.4, 0.4, cx, z1 + 0.1]]) br.box(a, 0.45, b, c2, y0 + h + 0.25, e, '#6b6a64');
    br.box(1.2, 0.8, 1.0, cx + 3, y0 + h + 0.25, cz + 1.5, '#5e5d58');
    // letreiro
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const x = cv.getContext('2d');
    x.fillStyle = '#4d6670'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#c9c2a9'; x.font = 'bold 66px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ПРОДУКТЫ', 256, 52);
    x.fillStyle = 'rgba(30,25,20,.35)'; for (let i = 0; i < 40; i++) x.fillRect(rand() * 512, rand() * 96, R(4, 30), R(2, 8));
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const signM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.8), signM); sign.rotation.y = Math.PI; sign.position.set(cx, 2.75, z0 - t / 2 - 0.03);
    // interior: balcão, prateleiras, geladeira
    B.box(6.6, 1.0, 0.7, 24.6, y0, 12.0, '#6d5a45'); B.box(6.7, 0.06, 0.8, 24.6, y0 + 1.0, 12.0, '#4a3f33'); col(21.3, 11.65, 27.9, 12.35);
    B.box(0.45, 0.3, 0.35, 26.6, y0 + 1.06, 12.0, '#3d3f3c');
    for (const sx of [22.4, 27.4]) {
      B.box(2.6, 2.1, 0.5, sx, y0, z1 - t - 0.27, '#5b4936');
      for (let k = 0; k < 4; k++) { B.box(2.5, 0.05, 0.48, sx, y0 + 0.3 + k * 0.55, z1 - t - 0.27, '#4a3b2c'); for (let m = 0; m < 5; m++) if (rand() < 0.4) B.box(0.22, 0.28, 0.2, sx - 1 + m * 0.5, y0 + 0.35 + k * 0.55, z1 - t - 0.3, rand() < 0.5 ? '#8a7a5a' : '#6b7a6e'); }
      col(sx - 1.3, z1 - t - 0.52, sx + 1.3, z1 - t); loot('prateleira', sx, z1 - t - 0.75, y0, idx);
    }
    B.box(0.7, 1.8, 0.7, x1 - t - 0.4, y0, 13.6, '#a9a79e', { j: 0.03 }); B.box(0.03, 0.5, 0.06, x1 - t - 0.77, y0 + 1.0, 13.4, '#5a5a55');
    col(x1 - t - 0.75, 13.25, x1 - t, 13.95); loot('geladeira', x1 - t - 1.0, 13.6, y0, idx);
    for (let k = 0; k < 5; k++) B.box(R(0.4, 0.7), R(0.3, 0.5), R(0.4, 0.6), R(20.5, 23), y0, R(10.2, 11), '#77654a', { ry: R(0, 1) });
    for (let k = 0; k < 3; k++) B.box(0.9, 0.18 * (3 - k), 1.8, cx, gmin + 0.0, z0 - 0.55 - k * 0.45, '#6b6a64');
    const rec = finish(bw, br, bl, y0, [x0 + t, z0 + t, x1 - t, z1 - t], true, [signM]);
    sign.position.y = 2.75; rec.walls.add(sign);
    sign.position.y += 0; excl(x0 - 2, z0 - 3, x1 + 2, z1 + 2);
    // barril de kvass amarelo, desbotado, ao lado da loja
    const qx = 33.5, qz = 11, qy = height(qx, qz);
    B.add(G.cyl(0.75, 0.75, 2.4, 10), qx, qy + 1.15, qz, '#a08a4a', { rx: Math.PI / 2, j: 0.05 }); B.box(0.3, 0.1, 3.3, qx, qy + 0.3, qz + 0.2, '#3b3a36');
    for (const zz of [-0.6, 0.6]) B.add(G.cyl(0.38, 0.38, 0.15, 8), qx - 0.8 * (zz > 0 ? -1 : 1) * 0, qy + 0.38, qz + zz * 1.2, '#1c1c1b', { rz: Math.PI / 2 });
    colc(qx, qz, 1.2);
  }

  // ---------- prédio de painéis de 5 andares (khrushchyovka) ----------
  {
    const cx = -50, cz = -24, w = 34, d = 11, fl = 5, fh = 2.9, h = fl * fh;
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, gy = gAt(x0, z0, x1, z1, 'min') - 0.3;
    const bw = new Builder(rand), br = new Builder(rand), bl = new Builder(rand), panel = '#8a877e';
    bw.box(w, h + 0.4, d, cx, gy, cz, panel, { j: 0.02 });
    for (let f = 1; f < fl; f++) { bw.box(w + 0.06, 0.06, d + 0.06, cx, gy + 0.4 + f * fh - 0.03, cz, '#6e6c65'); }
    for (let k = 1; k < 12; k++) { const xx = x0 + k * w / 12; bw.box(0.06, h, d + 0.06, xx, gy + 0.4, cz, '#77756d'); }
    const lit = [[2, 3], [4, 9], [1, 15]];
    for (let f = 0; f < fl; f++) for (let k = 0; k < 16; k++) {
      const xx = x0 + 1.1 + k * (w - 2.2) / 15, yy = gy + 0.4 + f * fh + 0.85;
      const entrance = f === 0 && (k === 3 || k === 8 || k === 13);
      if (!entrance) {
        const isLit = lit.some(([a, b]) => a === f && b === k);
        (isLit ? bl : bw).box(1.15, 1.35, 0.06, xx, yy, z1 + 0.01, isLit ? '#d9a865' : (rand() < 0.15 ? '#2c2a26' : '#1b2024'), { j: 0.2 });
        bw.box(1.15, 1.35, 0.06, xx, yy, z0 - 0.01, rand() < 0.1 ? '#2c2a26' : '#1b2024', { j: 0.2 });
        if (f > 0 && k % 2 === 1) {
          const glazed = rand() < 0.35;
          bw.box(1.9, 0.14, 1.1, xx, yy - 0.95, z1 + 0.55, '#7a776f');
          if (glazed) bw.box(1.9, 1.3, 1.0, xx, yy - 0.81, z1 + 0.55, rand() < 0.5 ? '#9b9686' : '#6f7a7c', { j: 0.08 });
          else { bw.box(1.9, 0.95, 0.06, xx, yy - 0.81, z1 + 1.07, '#5a5c58', { j: 0.15 }); if (rand() < 0.3) bw.box(1.4, 0.05, 0.05, xx, yy + 0.2, z1 + 0.9, '#3a3a38'); }
        }
      } else {
        bw.box(1.4, 2.2, 0.1, xx, gy + 0.4, z1 + 0.02, '#3c3a35'); bw.box(2.4, 0.16, 1.5, xx, gy + 2.9, z1 + 0.75, '#6e6c66');
        for (let s2 = 0; s2 < 2; s2++) B.box(2.0 - s2 * 0.3, 0.2, 1.2 - s2 * 0.4, xx, gy + 0.2 + s2 * 0.2, z1 + 0.6 - s2 * 0.2, '#706e68');
      }
    }
    br.box(w + 0.3, 0.6, d + 0.3, cx, gy + h + 0.4, cz, '#5d5b55'); br.box(w - 0.4, 0.04, d - 0.4, cx, gy + h + 1.0, cz, '#3c3b38'); // manta acima da laje (no mesmo plano, as duas brigavam e piscavam)
    for (const xx of [cx - 9, cx + 1, cx + 11]) br.box(2.2, 1.6, 2.2, xx, gy + h + 0.95, cz, '#7c7970');
    for (let k = 0; k < 6; k++) { const xx = x0 + 3 + k * 5.3, zz = cz + R(-3, 3); br.cyl(0.04, 0.04, 2.2, 4, xx, gy + h + 0.95, zz, '#2f2f2d'); br.box(1.4, 0.05, 0.05, xx, gy + h + 2.6, zz, '#2f2f2d', { ry: R(0, 3) }); br.box(0.9, 0.05, 0.05, xx, gy + h + 2.95, zz, '#2f2f2d', { ry: R(0, 3) }); }
    finish(bw, br, bl, gy, null, false);
    col(x0, z0, x1, z1); excl(x0 - 2, z0 - 2, x1 + 2, z1 + 9);
    // pátio: bancos, parquinho, lixeira, carro
    for (const bx of [-56, -44]) { const by = height(bx, -15.5); B.box(1.8, 0.08, 0.45, bx, by + 0.45, -15.5, '#5d4c38'); B.box(1.8, 0.4, 0.06, bx, by + 0.5, -15.3, '#5d4c38'); B.box(0.1, 0.45, 0.4, bx - 0.8, by, -15.5, '#3b3b39'); B.box(0.1, 0.45, 0.4, bx + 0.8, by, -15.5, '#3b3b39'); col(bx - 0.9, -15.8, bx + 0.9, -15.2); }
    { const px = -23, pz = -17, py = height(px, pz);
      for (const s2 of [-1, 1]) { B.box(0.1, 2.4, 0.1, px + s2 * 1.2, py, pz - 0.6, '#5c3c30', { rx: 0.25 }); B.box(0.1, 2.4, 0.1, px + s2 * 1.2, py, pz + 0.6, '#5c3c30', { rx: -0.25 }); }
      B.box(2.6, 0.1, 0.1, px, py + 2.3, pz, '#5c3c30'); B.box(0.6, 0.06, 0.3, px + 0.4, py + 0.5, pz, '#4a4a46'); B.box(0.02, 1.8, 0.02, px + 0.2, py + 0.55, pz, '#2a2a28'); B.box(0.02, 1.8, 0.02, px + 0.6, py + 0.55, pz, '#2a2a28');
      B.box(0.7, 0.1, 2.6, px + 3.5, py + 0.7, pz + 0.5, '#6b6f6a', { rx: 0.45 }); B.box(0.7, 1.4, 0.7, px + 3.5, py, pz - 0.6, '#5c3c30');
      colc(px - 1.2, pz, 0.3); colc(px + 1.2, pz, 0.3); colc(px + 3.5, pz, 0.8); }
    { const lx = -61, lz = -14.5, ly = height(lx, lz); B.box(1.8, 1.2, 1.1, lx, ly, lz, '#3e4b40', { j: 0.08 }); B.box(1.9, 0.08, 1.2, lx, ly + 1.2, lz, '#2f3830', { rx: -0.15 }); col(lx - 0.9, lz - 0.55, lx + 0.9, lz + 0.55); loot('lixo', lx, lz + 0.9, ly); }
    // baú de teste perto do início (um de cada item)
    [12.4, 13.7, 15.0, 16.3].forEach((tx, i) => { const tz = 6.2, ty = height(tx, tz); B.box(1.1, 0.55, 0.6, tx, ty, tz, '#4e5a3e', { j: 0.04 }); B.box(1.14, 0.08, 0.64, tx, ty + 0.55, tz, '#3c4630'); col(tx - 0.55, tz - 0.3, tx + 0.55, tz + 0.3); loot('teste' + (i + 1), tx, tz + 0.7, ty); });
    car(-42, -13.2, 0.12, '#6b7c7a', true);
  }

  // ---------- garagens de metal ----------
  for (let k = 0; k < 5; k++) {
    const gx = -86 + k * 3.1, gz = -39, gy = height(gx, gz) - 0.2, open = k === 3;
    const c = ['#4d5a4f', '#5a5446', '#4a5662', '#5e4b3f', '#53574d'][k];
    B.box(3.0, 2.5, 0.08, gx, gy, gz - 3, c, { j: 0.1 }); B.box(0.08, 2.5, 6, gx - 1.5, gy, gz, c, { j: 0.1 }); B.box(0.08, 2.5, 6, gx + 1.5, gy, gz, c, { j: 0.1 });
    B.box(3.2, 0.1, 6.4, gx, gy + 2.5, gz, '#4a4642', { rx: -0.04 });
    if (!open) { B.box(2.8, 2.3, 0.06, gx, gy, gz + 3, c, { j: 0.12 }); B.box(0.05, 2.3, 0.07, gx, gy, gz + 3.02, '#2d2d2b'); col(gx - 1.55, gz - 3, gx + 1.55, gz + 3.05); }
    else { B.box(1.4, 2.3, 0.06, gx - 2.1, gy, gz + 3.6, c, { ry: 0.9 }); col(gx - 1.55, gz - 3.05, gx + 1.55, gz - 2.95); col(gx - 1.55, gz - 3, gx - 1.45, gz + 3); col(gx + 1.45, gz - 3, gx + 1.55, gz + 3);
      B.box(0.9, 0.7, 0.6, gx + 0.6, gy + 0.2, gz - 2.2, '#6a5838'); B.cyl(0.3, 0.3, 0.9, 8, gx - 0.7, gy + 0.2, gz - 2.3, '#5a3e2e'); loot('caixote', gx + 0.6, gz - 1.4, gy + 0.2); }
  }
  excl(-88, -43, -71, -34);

  // ---------- carros abandonados ----------
  function car(x, z, ry, color, withLoot) {
    const y = height(x, z);
    B.at(x, y, z, ry);
    B.box(4.3, 0.62, 1.7, 0, 0.32, 0, color, { j: 0.05 }); B.box(2.25, 0.08, 1.5, -0.25, 1.48, 0, color, { j: 0.05 });
    B.box(2.2, 0.55, 1.55, -0.25, 0.94, 0, '#1a1f22'); B.box(0.12, 0.08, 1.4, 2.12, 0.62, 0, '#9a9890');
    for (let k = 0; k < 5; k++) B.box(R(0.2, 0.6), R(0.1, 0.3), 0.05, R(-1.8, 1.8), R(0.35, 0.8), rand() < 0.5 ? 0.86 : -0.86, '#6b4a33');
    for (const [a, b] of [[-1.35, -0.8], [1.35, -0.8], [-1.35, 0.8], [1.35, 0.8]]) B.add(G.cyl(0.33, 0.33, 0.22, 8), a, 0.3, b, '#1b1b1a', { rx: Math.PI / 2 });
    B.reset();
    const cs = Math.cos(ry), sn = Math.sin(ry);
    for (const u of [-1.4, 0, 1.4]) colc(x + u * cs, z - u * sn, 0.95);
    if (withLoot) loot('portamalas', x - 2.6 * cs, z + 2.6 * sn, y);
  }
  car(-76, 10.6, 0.35, '#7a5f4a', true);
  car(70, 9, -1.3, '#4d5a63', false);

  // ---------- ponto de ônibus ----------
  {
    const bx = 8, bz = 7.6, by = height(bx, bz) - 0.1;
    B.box(5.2, 2.5, 0.2, bx, by, bz + 1, '#8a867b', { j: 0.03 });
    ['#6b4f3e', '#4f6460', '#8b7444', '#6b4f3e', '#4f6460'].forEach((c, i) => B.box(0.95, 1.2, 0.04, bx - 2 + i, by + 0.9, bz + 0.88, c, { j: 0.1 }));
    B.box(0.2, 2.5, 2, bx - 2.5, by, bz + 0.1, '#8a867b'); B.box(0.2, 2.5, 2, bx + 2.5, by, bz + 0.1, '#8a867b');
    B.box(5.6, 0.2, 2.4, bx, by + 2.5, bz + 0.1, '#77746b');
    B.box(4, 0.08, 0.4, bx, by + 0.45, bz + 0.6, '#5d4c38'); B.box(0.08, 0.45, 0.35, bx - 1.8, by, bz + 0.6, '#3b3b39'); B.box(0.08, 0.45, 0.35, bx + 1.8, by, bz + 0.6, '#3b3b39');
    col(bx - 2.6, bz + 0.9, bx + 2.6, bz + 1.1); col(bx - 2.6, bz - 0.9, bx - 2.4, bz + 1.1); col(bx + 2.4, bz - 0.9, bx + 2.6, bz + 1.1);
    B.box(0.5, 0.45, 0.3, bx + 0.6, by + 0.1, bz + 0.6, '#4a4f38', { ry: 0.4 }); loot('mochila', bx + 0.6, bz - 0.3, by);
    excl(bx - 3.5, bz - 1.5, bx + 3.5, bz + 2.5);
  }
  // placa da aldeia
  {
    const sx = -14, sz = 5.2, sy = height(sx, sz);
    B.box(0.08, 2.2, 0.08, sx - 0.7, sy, sz, '#4a4c4a'); B.box(0.08, 2.2, 0.08, sx + 0.7, sy, sz, '#4a4c4a');
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const x = cv.getContext('2d');
    x.fillStyle = '#c8c4b8'; x.fillRect(0, 0, 256, 96); x.strokeStyle = '#222'; x.lineWidth = 6; x.strokeRect(6, 6, 244, 84);
    x.fillStyle = '#1c1c1c'; x.font = 'bold 54px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ВОСТОК', 128, 50);
    x.fillStyle = 'rgba(90,60,40,.4)'; for (let i = 0; i < 30; i++) x.fillRect(rand() * 256, rand() * 96, R(3, 14), R(3, 14));
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.68), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, side: THREE.DoubleSide }));
    m.position.set(sx, sy + 1.75, sz + 0.06); m.castShadow = true; scene.add(m); colc(sx, sz, 0.8);
  }

  // ---------- colcoz: galpão, trator, caixa d'água ----------
  {
    const cx = -44, cz = 50, w = 24, d = 14, h = 6, t = 0.4;
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    const gy = gAt(x0, z0, x1, z1, 'max'), gmin = gAt(x0, z0, x1, z1, 'min'), y0 = gy + 0.15, idx = W.interiors.length;
    const bw = new Builder(rand), br = new Builder(rand), bl = new Builder(rand), wc = '#8b877a';
    B.box(w + 0.3, y0 - gmin + 0.29, d + 0.3, cx, gmin - 0.3, cz, '#6f6c65'); B.box(w - 0.4, 0.04, d - 0.4, cx, y0 - 0.04, cz, '#5f5b52');
    const hi = k => ({ a: 2 + k * 4, b: 3.4 + k * 4, y0: 3.9, y1: 4.9, broken: rand() < 0.4 });
    wallRun(bw, bl, x0, z0, x1, z0, y0, h, t, wc, [hi(0), hi(1), hi(2), hi(3), hi(4)], { j: 0.04, ext: t / 2, out: -1 });
    wallRun(bw, bl, x0, z1, x1, z1, y0, h, t, wc, [hi(0), hi(1), hi(2), hi(3), hi(4)], { j: 0.04, ext: t / 2, out: 1 });
    wallRun(bw, bl, x0, z0 + t / 2, x0, z1 - t / 2, y0, h, t, wc, [], { j: 0.04, out: -1 });
    wallRun(bw, bl, x1, z0 + t / 2, x1, z1 - t / 2, y0, h, t, wc, [{ a: d / 2 - 3.2, b: d / 2 + 2.8, y0: 0, y1: 4.8, door: true }], { j: 0.04, out: 1 });
    br.add(G.gable(d + 1.4, 3.4, w + 1.2), cx, y0 + h, cz, '#6a4d3e', { ry: Math.PI / 2, j: 0.04 });
    for (let k = 0; k < 7; k++) br.box(0.3, 0.06, d + 1.3, x0 + 1 + k * 3.6, y0 + h + 1.6, cz, '#5a4034', { j: 0.1 });
    B.box(0.12, 4.6, 3.0, x1 + 0.9, gy, cz + 4.2, '#5b4b3c', { ry: 0.6, j: 0.1 });
    // letreiro
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 80; const x = cv.getContext('2d');
    x.fillStyle = '#7b3a30'; x.fillRect(0, 0, 512, 80); x.fillStyle = '#d8cfb8'; x.font = 'bold 46px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('КОЛХОЗ «ЗАРЯ»', 256, 42);
    x.fillStyle = 'rgba(40,30,25,.45)'; for (let i = 0; i < 50; i++) x.fillRect(rand() * 512, rand() * 80, R(4, 26), R(2, 8));
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const sm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.8), sm); sign.rotation.y = Math.PI / 2; sign.position.set(x1 + t / 2 + 0.03, 5.3, cz - 0.2);
    // trator
    { const tx = -40, tz = 50.3; B.at(tx, y0, tz, 0);
      B.box(2.6, 0.9, 1.1, 0.3, 0.7, 0, '#4f5d54', { j: 0.05 }); B.box(1.3, 1.5, 1.5, -1.0, 0.9, 0, '#4f5d54'); B.box(1.2, 0.08, 1.6, -1.0, 2.4, 0, '#3d4740');
      B.box(1.25, 1.1, 1.45, -1.0, 1.3, 0, '#1b2024'); B.cyl(0.06, 0.06, 0.8, 5, 1.0, 1.6, 0.3, '#2c2c2a');
      for (const s2 of [-1, 1]) { B.add(G.cyl(0.85, 0.85, 0.5, 10), -1.0, 0.85, s2 * 1.0, '#1d1d1c', { rx: Math.PI / 2 }); B.add(G.cyl(0.48, 0.48, 0.3, 8), 1.2, 0.48, s2 * 0.75, '#1d1d1c', { rx: Math.PI / 2 }); }
      B.reset(); col(tx - 2, tz - 1.3, tx + 2.2, tz + 1.3); }
    for (let k = 0; k < 7; k++) { const hx = -53.5 + (k % 3) * 1.25, hz = 45 + Math.floor(k / 3) * 0.9; B.box(1.2, 0.55, 0.85, hx, y0 + (k > 5 ? 0.55 : 0), hz, '#8b7a52', { j: 0.12, ry: R(-0.1, 0.1) }); }
    col(-54.2, 44.5, -50.6, 47.6);
    B.box(2.4, 0.9, 0.8, -50, y0, z1 - t - 0.42, '#5b4936'); B.box(2.5, 0.06, 0.9, -50, y0 + 0.9, z1 - t - 0.42, '#3e3226');
    B.box(0.5, 0.25, 0.3, -50.5, y0 + 0.96, z1 - t - 0.4, '#7a3328'); col(-51.2, z1 - t - 0.85, -48.8, z1 - t); loot('ferramentas', -50, z1 - t - 1.1, y0, idx);
    for (let k = 0; k < 4; k++) { const bx = -34.4 - (k % 2) * 0.75, bz = 44.2 + Math.floor(k / 2) * 0.75; B.cyl(0.33, 0.33, 0.95, 8, bx, y0, bz, k % 2 ? '#5a3e2e' : '#3f4a44', { j: 0.08 }); } col(-35.6, 43.8, -34, 45.4);
    B.box(0.9, 0.7, 0.7, -54.4, y0, 55.4, '#6a5838'); col(-54.9, 55, -53.9, 55.8); loot('caixote', -53.4, 55.2, y0, idx);
    const rec = finish(bw, br, bl, y0, [x0 + t, z0 + t, x1 - t, z1 - t], true, [sm]); rec.walls.add(sign); rec.cutTo = 0.18;
    excl(x0 - 2, z0 - 2, x1 + 6, z1 + 2);
    // caixa d'água
    const wx = -64, wz = 34, wy = height(wx, wz) - 0.3;
    B.cyl(1.9, 2.2, 10, 8, wx, wy, wz, '#7a5546', { j: 0.04 });
    for (let k = 0; k < 4; k++) B.box(0.5, 0.06, 0.06, wx + 2.05, wy + 1 + k * 2.2, wz, '#5a4038');
    B.cyl(3.1, 3.1, 3.4, 10, wx, wy + 10, wz, '#4d5250', { j: 0.03 }); B.add(G.cone(3.4, 1.4, 10), wx, wy + 14.1, wz, '#3f4341');
    for (let k = 0; k < 10; k++) B.box(0.08, 3.4, 0.06, wx + Math.cos(k * 0.63) * 3.12, wy + 10, wz + Math.sin(k * 0.63) * 3.12, '#5c4234', { ry: -k * 0.63, j: 0.2 });
    colc(wx, wz, 2.3); excl(wx - 4, wz - 4, wx + 4, wz + 4);
  }

  // ---------- campo arado e fardos ----------
  {
    for (let z = FIELD.z0 + 0.8; z < FIELD.z1 - 0.5; z += 1.45) {
      for (let x = FIELD.x0 + 0.5; x < FIELD.x1 - 0.5; x += 4) { const L = Math.min(4, FIELD.x1 - 0.5 - x), mx = x + L / 2; B.box(L + 0.05, 0.24, 0.6, mx, height(mx, z) - 0.06, z, '#55463a', { j: 0.08 }); }
    }
    for (let k = 0; k < 7; k++) { const hx = R(FIELD.x0 + 3, FIELD.x1 - 3), hz = R(FIELD.z0 + 3, FIELD.z1 - 3); B.add(G.cyl(0.85, 0.85, 1.3, 10), hx, height(hx, hz) + 0.78, hz, '#8a7650', { rz: Math.PI / 2, ry: R(0, 3), j: 0.08 }); colc(hx, hz, 0.95); }
    excl(FIELD.x0 - 1, FIELD.z0 - 1, FIELD.x1 + 1, FIELD.z1 + 1);
  }

  // ---------- lagoa, juncos, píer ----------
  {
    const lvl = height(POND.x + POND.r + 2, POND.z) - 0.55;
    const m = new THREE.Mesh(new THREE.CircleGeometry(POND.r - 0.3, 28), water); m.rotation.x = -Math.PI / 2; m.position.set(POND.x, lvl, POND.z); m.receiveShadow = true; scene.add(m);
    W.pond = { mesh: m, level: lvl };
    const px = POND.x - POND.r - 1, pz = POND.z + 2, py = height(px, pz);
    for (let k = 0; k < 9; k++) B.box(0.5, 0.07, 1.6, px + 0.25 + k * 0.5, Math.max(py, lvl) + 0.15, pz, '#5e5242', { j: 0.18, rz: R(-0.03, 0.03) });
    for (let k = 0; k < 4; k++) B.box(0.12, 1.2, 0.12, px + 0.8 + k * 1.1, lvl - 0.8, pz + (k % 2 ? 0.75 : -0.75), '#3b3228');
    B.box(0.8, 0.55, 0.5, px + 3.5, Math.max(py, lvl) + 0.22, pz + 0.3, '#5d6448'); loot('caixote', px + 3.5, pz - 0.4, Math.max(py, lvl) + 0.22);
    excl(POND.x - POND.r - 3, POND.z - POND.r - 3, POND.x + POND.r + 3, POND.z + POND.r + 3);
    W.pondCol = { x: POND.x, z: POND.z, r: POND.r + 0.1, pier: [px, pz - 0.8, px + 4.6, pz + 0.8] };
  }

  // ---------- posto militar na estrada ----------
  {
    const cx = 78, rz = mainZ(78);
    for (const [bx, bz] of [[73, rz - 2.2], [76, rz + 1.8], [80, rz - 1.6], [83, rz + 2.4]]) { const by = height(bx, bz); B.box(2.4, 0.9, 0.6, bx, by, bz, '#8a877f', { j: 0.05, ry: R(-0.08, 0.08) }); col(bx - 1.2, bz - 0.35, bx + 1.2, bz + 0.35); }
    { const bx = 86, bz = rz - 4.2, by = height(bx, bz); B.box(0.4, 1.1, 0.4, bx, by, bz, '#5a5a56');
      for (let k = 0; k < 8; k++) B.box(0.75, 0.12, 0.12, bx, by + 1.0, bz + 0.5 + k * 0.75, k % 2 ? '#c4c0b4' : '#8b3a31'); colc(bx, bz, 0.4); }
    { const gx = 88, gz = rz - 7, gy = height(gx, gz); B.box(1.8, 2.4, 1.8, gx, gy, gz, '#4e5545', { j: 0.05 }); B.box(1.84, 0.5, 0.06, gx, gy + 1.3, gz + 0.9, '#1b2024'); B.box(2.2, 0.12, 2.2, gx, gy + 2.4, gz, '#3f453a'); col(gx - 0.9, gz - 0.9, gx + 0.9, gz + 0.9);
      for (let k = 0; k < 14; k++) { const a = -0.6 + k * 0.22; B.box(0.7, 0.28, 0.4, gx + Math.cos(a) * 2.2 - 0.6, gy + (k % 2) * 0.28, gz + Math.sin(a) * 2.2 + 0.4, '#857a5d', { ry: -a, j: 0.12 }); } }
    { const tx = 91, tz = rz + 9, ty = height(tx, tz); B.add(G.gable(3.8, 2.3, 5.2), tx, ty, tz, '#4b5240', { j: 0.05 }); col(tx - 1.9, tz - 2.6, tx + 1.9, tz + 2.6);
      B.box(0.9, 0.6, 0.6, tx - 2.6, ty, tz - 2, '#4a5038'); loot('militar', tx - 2.6, tz - 1.2, ty); colc(tx - 2.6, tz - 2, 0.6); }
    // caminhão militar
    { const kx = 84, kz = rz - 11, ry = 0.25, ky = height(kx, kz); B.at(kx, ky, kz, ry);
      B.box(2.0, 1.2, 2.3, 2.6, 0.9, 0, '#4b5240', { j: 0.04 }); B.box(1.2, 0.8, 2.1, 3.9, 0.9, 0, '#4b5240'); B.box(1.9, 0.6, 2.32, 2.6, 1.5, 0, '#1b2024');
      B.box(4.6, 0.4, 2.4, -0.8, 0.9, 0, '#3d4236'); B.box(4.4, 1.9, 2.4, -0.8, 1.3, 0, '#57583f', { j: 0.05 });
      for (const a of [3.4, -0.2, -1.8]) for (const s2 of [-1, 1]) B.add(G.cyl(0.52, 0.52, 0.35, 10), a, 0.52, s2 * 1.05, '#1b1b1a', { rx: Math.PI / 2 });
      B.reset(); const cs = Math.cos(ry), sn = Math.sin(ry);
      for (const u of [-2.4, -0.6, 1.2, 3.2]) colc(kx + u * cs, kz - u * sn, 1.3);
      const lx = kx - 3.9 * cs, lz = kz + 3.9 * sn; B.box(0.9, 0.6, 0.6, lx, height(lx, lz), lz, '#4a5038', { ry }); colc(lx, lz, 0.55); loot('militar', lx - 0.9 * cs, lz + 0.9 * sn, height(lx, lz)); }
    excl(70, rz - 16, 96, rz + 14);
  }

  // ---------- cratera: o objeto caído ----------
  {
    const { x: cx, z: cz } = CRASH, gy = height(cx, cz);
    const dark = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.75 });
    const glow = new THREE.MeshStandardMaterial({ color: '#2a1d3d', emissive: '#9b6bff', emissiveIntensity: 2.2, roughness: 0.4 });
    const bd = new Builder(rand), bg = new Builder(rand);
    bd.add(G.ico(2.6, 1), cx, gy + 0.3, cz, '#1c1b22', { sx: 2.3, sy: 0.75, sz: 1.25, rz: 0.32, ry: 0.5, j: 0.15 });
    for (let k = 0; k < 9; k++) { const a = k * 0.7 + R(0, 0.4), r = R(1.5, 4.5); bd.add(G.oct(0.6), cx + Math.cos(a) * r, gy + R(0.2, 1.2), cz + Math.sin(a) * r, '#17161c', { sy: R(2.5, 4.5), rx: R(-0.9, 0.9), rz: R(-0.9, 0.9), j: 0.2 }); }
    for (let k = 0; k < 6; k++) bg.box(R(1.5, 3.5), 0.07, 0.09, cx + R(-2.5, 2.5), gy + R(0.9, 1.6), cz + R(-1, 1), '#fff', { ry: 0.5 + R(-0.4, 0.4), rz: 0.32 + R(-0.15, 0.15), j: 0 });
    for (let k = 0; k < 12; k++) { const a = R(0, 6.28), r = R(2, 7); bg.add(G.oct(R(0.08, 0.2)), cx + Math.cos(a) * r, height(cx + Math.cos(a) * r, cz + Math.sin(a) * r) + 0.1, cz + Math.sin(a) * r, '#fff', { sy: 2, j: 0 }); }
    const hull = bd.mesh(dark); scene.add(hull); const gm = bg.mesh(glow, false, false); scene.add(gm);
    const light = new THREE.PointLight('#8f63ff', 40, 30, 1.6); light.position.set(cx, gy + 3.2, cz); scene.add(light);
    W.crash = { x: cx, z: cz, y: gy, light, glow, hull };
    colc(cx, cz, 4.2); colc(cx - 3.2, cz - 1.6, 1.8); colc(cx + 3.2, cz + 1.6, 1.8);
    // árvores derrubadas para fora pelo impacto, troncos queimados
    for (let k = 0; k < 46; k++) {
      const a = R(0, 6.28), r = R(13, 30), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, y = height(x, z);
      if (Math.abs(x) > MAP + 8 || Math.abs(z) > MAP + 8) continue;
      const fall = (1 - smooth(13, 30, r)) * 1.45, hh = R(3, 6);
      if (fall > 1.1) { B.add(G.cyl(0.14, 0.22, hh, 5), x + Math.cos(a) * hh / 2, y + 0.25, z + Math.sin(a) * hh / 2, '#1f1c1a', { rz: -Math.cos(a) * Math.PI / 2 * 0.98, rx: Math.sin(a) * Math.PI / 2 * 0.98, j: 0.2 }); colc(x, z, 0.3); }
      else { const tilt = fall; B.add(G.cyl(0.08, 0.2, hh, 5), x + Math.cos(a) * Math.sin(tilt) * hh / 2, y + Math.cos(tilt) * hh / 2, z + Math.sin(a) * Math.sin(tilt) * hh / 2, '#24201c', { rz: -Math.cos(a) * tilt, rx: Math.sin(a) * tilt, j: 0.2 }); colc(x, z, 0.3); }
    }
    for (let k = 0; k < 14; k++) { const a = R(0, 6.28), r = R(5, 12), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; bd.box(R(0.6, 1.8), 0.05, R(0.4, 1.2), x, height(x, z) + 0.05, z, '#2a2830', { ry: R(0, 6), rx: R(-0.5, 0.5), rz: R(-0.4, 0.4) }); }
    // fita de isolamento do exército, metade caída
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * 6.28, x = cx + Math.cos(a) * 16, z = cz + Math.sin(a) * 16, y = height(x, z), down = rand() < 0.3;
      B.box(0.08, 1.1, 0.08, x, y, z, '#5a5246', { rx: down ? 1.2 : 0 });
      if (!down && k % 3 !== 2) { const a2 = (k + 1) / 16 * 6.28, x2 = cx + Math.cos(a2) * 16, z2 = cz + Math.sin(a2) * 16, L = Math.hypot(x2 - x, z2 - z);
        B.box(L, 0.08, 0.02, (x + x2) / 2, y + 0.95, (z + z2) / 2, k % 2 ? '#a8463c' : '#c9c4b8', { ry: -Math.atan2(z2 - z, x2 - x), j: 0.05 }); }
    }
    const lx = cx - 7, lz = cz + 6; B.box(0.9, 0.6, 0.6, lx, height(lx, lz) - 0.05, lz, '#4a5038', { ry: 0.7, rz: 0.15 }); colc(lx, lz, 0.6); loot('militar', lx + 0.4, lz + 0.8, height(lx, lz));
    loot('destrocos', cx - 4.4, cz + 2.2, height(cx - 4.4, cz + 2.2));
    const mx = cx + 6, mz = cz - 5; B.box(0.5, 0.45, 0.35, mx, height(mx, mz), mz, '#3f4636', { ry: 1.2 }); loot('mochila', mx, mz + 0.7, height(mx, mz));
    excl(cx - 12, cz - 12, cx + 12, cz + 12);
  }

  // ---------- postes e fios de luz ----------
  {
    const wires = [], poles = [];
    for (let x = -96; x <= 96; x += 21) { const z = mainZ(x) - 5.6; poles.push([x, z]); }
    const vil = [[7.2, -8], [7.2, -22], [3.6, -46], [7.8, -66]];
    const runs = [poles, [[poles[5][0], poles[5][1]], ...vil]];
    for (const run of runs) {
      for (let i = 0; i < run.length; i++) {
        const [x, z] = run[i], y = height(x, z);
        if (run === poles || i > 0) { // o 1.º poste do ramal é o mesmo da linha principal: desenhado duas vezes, piscava
          B.cyl(0.12, 0.16, 8, 5, x, y - 0.3, z, '#4b4036', { j: 0.12 }); B.box(1.7, 0.12, 0.12, x, y + 7.3, z, '#3e352d');
          for (const u of [-0.75, 0, 0.75]) B.box(0.08, 0.2, 0.08, x + u, y + 7.42, z, '#b8b4a8'); }
        colc(x, z, 0.3);
        if (i > 0) { const [px, pz] = run[i - 1], py = height(px, pz);
          for (const u of [-0.75, 0, 0.75]) { let prev = null; for (let s2 = 0; s2 <= 10; s2++) { const t = s2 / 10, sag = Math.sin(t * Math.PI) * 0.9; const v = new THREE.Vector3(lerp(px + u, x + u, t), lerp(py, y, t) + 7.6 - sag, lerp(pz, z, t)); if (prev) wires.push(prev, v); prev = v; } } }
      }
    }
    const lg = new THREE.BufferGeometry().setFromPoints(wires);
    scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#191917' })));
  }

  // ---------- postes de iluminação ----------
  {
    const halo = new THREE.SpriteMaterial({ map: softTexture(64), color: '#ffaa5c', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    for (const [x, z, dir, flick] of [[14, 4.8, -1, false], [31.5, 7.2, -1, true], [-40, -10.6, -1, false]]) {
      const y = height(x, z);
      B.box(0.22, 6.4, 0.22, x, y - 0.2, z, '#7f7c74'); B.box(0.12, 0.12, 1.6, x, y + 6.0, z + dir * 0.75, '#6b6962'); B.box(0.45, 0.16, 0.7, x, y + 5.9, z + dir * 1.5, '#3d3d3a');
      const light = new THREE.PointLight('#ffb46a', 0, 17, 1.7); light.position.set(x, y + 5.6, z + dir * 1.5); scene.add(light);
      const sp = new THREE.Sprite(halo.clone()); sp.position.copy(light.position); sp.scale.set(2.2, 2.2, 1); scene.add(sp);
      colc(x, z, 0.3); W.lamps.push({ light, sp, flick, base: 0, t: rand() * 10 });
    }
  }

  // ---------- entulho e detalhes ----------
  {
    const props = [[-28, -2.5], [12, 18], [33, 17], [-63, -10], [-5, -28], [20, -46], [-30, 40], [-60, 60], [60, 6], [92, 12]];
    for (const [x, z] of props) { const y = height(x, z), k = Math.floor(rand() * 3);
      if (k === 0) { B.cyl(0.32, 0.32, 0.92, 8, x, y - 0.02, z, rand() < 0.5 ? '#5a3e2e' : '#3f4a44', { j: 0.1 }); colc(x, z, 0.4); }
      else if (k === 1) { for (let s2 = 0; s2 < 3; s2++) B.add(G.cyl(0.42, 0.42, 0.25, 9), x, y + 0.12 + s2 * 0.25, z, '#1d1d1c'); colc(x, z, 0.45); }
      else { B.box(2.6, 0.22, 1.3, x, y - 0.05, z, '#827f77', { ry: R(0, 3), rz: 0.08 }); B.box(1.8, 0.22, 1.1, x + 0.3, y + 0.15, z + 0.2, '#7a776f', { ry: R(0, 3) }); colc(x, z, 1.1); }
    }
    for (let k = 0; k < 40; k++) { const x = R(-95, 95), z = R(-95, 95); if (blocked(x, z, 1)) continue; B.add(G.ico(R(0.2, 0.6), 0), x, height(x, z) + 0.05, z, '#6d6c66', { sy: 0.6, j: 0.15 }); }
  }

  terrain();
  const sm = B.mesh(std); sm.name = 'cenario'; scene.add(sm);

  // ---------- vegetação instanciada ----------
  function blocked(x, z, m = 0) {
    for (const r of ROADS) if (distPoly(x, z, r.pts) < r.w / 2 + 1.2 + m) return true;
    for (const e of W.excl) if (x > e[0] - m && x < e[2] + m && z > e[1] - m && z < e[3] + m) return true;
    return false;
  }
  const veg = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }); W.wetMats.push(veg);
  const pine = new Builder(rand); pine.cyl(0.13, 0.2, 1.6, 5, 0, 0, 0, '#4a3a2c');
  [[1.55, 2.3, 1.0, '#2e3a2b'], [1.22, 2.0, 2.2, '#33402f'], [0.88, 1.7, 3.35, '#394632'], [0.5, 1.2, 4.3, '#3d4a35']].forEach(([r, h, y, c]) => pine.add(G.cone(r, h, 7), 0, y + h / 2, 0, c, { j: 0.06, ry: y }));
  const birch = new Builder(rand); birch.cyl(0.09, 0.14, 4.0, 6, 0, 0, 0, '#c9c5b9', { j: 0.03 });
  for (const y of [0.6, 1.3, 1.9, 2.7, 3.3]) birch.box(0.2, 0.06, 0.2, 0, y, 0, '#2b2a27', { ry: y * 2, j: 0.1 });
  [[0, 4.1, 0, 1.15, '#9a8038'], [0.55, 4.7, 0.3, 0.85, '#8f7a3b'], [-0.5, 4.3, -0.4, 0.8, '#a28944'], [0.1, 3.4, 0.6, 0.7, '#7d7136']].forEach(([x, y, z, r, c]) => birch.add(G.ico(r, 0), x, y, z, c, { sy: 1.25, j: 0.08 }));
  const bush = new Builder(rand); bush.add(G.ico(0.75, 0), 0, 0.45, 0, '#3f4a30', { sy: 0.7 }); bush.add(G.ico(0.55, 0), 0.5, 0.4, 0.2, '#5b4b2c', { sy: 0.75 });
  const trees = { pine: [], birch: [], bush: [] };
  for (let gx = -122; gx < 122; gx += 3.1) for (let gz = -122; gz < 122; gz += 3.1) {
    const x = gx + R(-1.3, 1.3), z = gz + R(-1.3, 1.3), r = Math.max(Math.abs(x), Math.abs(z));
    let dens = smooth(66, 90, r) * 0.95 + smooth(0.56, 0.72, nC(x * 0.025 + 9, z * 0.025 - 3)) * 0.85;
    if (Math.hypot(x - CRASH.x, z - CRASH.z) < 30) dens *= 0.1;
    if (rand() > dens * q.trees) { if (rand() < 0.025 && !blocked(x, z, 1)) trees.bush.push([x, z]); continue; }
    if (blocked(x, z, r > 100 ? -10 : 1.2)) continue;
    const isB = nB(x * 0.04, z * 0.04 + 7) + (r < 70 ? 0.15 : -0.1) > 0.55;
    (isB ? trees.birch : trees.pine).push([x, z]);
  }
  function instanced(builder, list, smin, smax, col2, collR) {
    const m = new THREE.InstancedMesh(builder.geometry(), veg, list.length); m.castShadow = true; m.receiveShadow = true;
    const o = new THREE.Object3D(), c = new THREE.Color();
    list.forEach(([x, z], i) => {
      const s = R(smin, smax); o.position.set(x, height(x, z) - 0.1, z); o.rotation.set(R(-0.05, 0.05), R(0, 6.28), R(-0.05, 0.05)); o.scale.set(s, s * R(0.9, 1.15), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      c.setRGB(1, 1, 1).lerp(c2.set(col2), rand() * 0.6); m.setColorAt(i, c);
      if (collR && Math.abs(x) < MAP + 2 && Math.abs(z) < MAP + 2) colc(x, z, collR * s);
    });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; scene.add(m); return m;
  }
  const c2 = new THREE.Color();
  instanced(pine, trees.pine, 0.85, 1.6, '#6f8a6a', 0.3);
  instanced(birch, trees.birch, 0.85, 1.35, '#7f9a5e', 0.22);
  instanced(bush, trees.bush, 0.7, 1.4, '#a08050', 0);
  W.birches = trees.birch.filter(([x, z]) => Math.abs(x) < 110 && Math.abs(z) < 110);
  // capim balançando ao vento
  {
    const g = new Builder(rand);
    for (let k = 0; k < 5; k++) g.add(G.blade(0.045, +R(0.45, 0.75).toFixed(2)), R(-0.12, 0.12), 0.3, R(-0.12, 0.12), k % 2 ? '#7a7349' : '#626a42', { rx: R(-0.35, 0.35), rz: R(-0.35, 0.35), j: 0.15 });
    const pts = []; const N = Math.floor(11000 * q.grass);
    for (let i = 0; i < N * 3 && pts.length < N; i++) {
      const x = R(-104, 104), z = R(-104, 104);
      if (nC(x * 0.08, z * 0.08) < 0.32 && rand() < 0.7) continue;
      if (Math.hypot(x - CRASH.x, z - CRASH.z) < 13 || Math.hypot(x - POND.x, z - POND.z) < POND.r + 0.3) continue;
      if (distPoly(x, z, MAIN.pts) < MAIN.w / 2 + 0.3) continue;
      let bad = false; for (const e of W.excl) if (x > e[0] + 1.5 && x < e[2] - 1.5 && z > e[1] + 1.5 && z < e[3] - 1.5) { bad = true; break; }
      if (bad || (x > FIELD.x0 && x < FIELD.x1 && z > FIELD.z0 && z < FIELD.z1 && rand() < 0.85)) continue;
      pts.push([x, z]);
    }
    const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    gm.onBeforeCompile = sh => {
      sh.uniforms.uTime = W.windU; sh.uniforms.uWind = W.windS;
      sh.vertexShader = 'uniform float uTime; uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
        float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.29;
        float sway = (sin(uTime * 1.9 + ph) * 0.6 + sin(uTime * 3.7 + ph * 1.7) * 0.25) * uWind;
        transformed.x += sway * position.y * 0.5; transformed.z += sway * position.y * 0.25;
        #endif`);
    };
    W.windU = { value: 0 }; W.windS = { value: 0.25 };
    W.wetMats.push(gm);
    const gg = g.geometry(), nr = gg.attributes.normal; for (let i = 0; i < nr.count; i++) nr.setXYZ(i, 0, 1, 0);
    const m = new THREE.InstancedMesh(gg, gm, pts.length), o = new THREE.Object3D(), c = new THREE.Color();
    pts.forEach(([x, z], i) => { const s = R(0.7, 1.5); o.position.set(x, height(x, z) - 0.05, z); o.rotation.set(0, R(0, 6.28), 0); o.scale.set(s, s * R(0.7, 1.3), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); c.setRGB(1, 1, 1).lerp(c2.set('#a89a6a'), rand() * 0.7); m.setColorAt(i, c); });
    m.receiveShadow = true; scene.add(m); W.grass = m;
  }
  // juncos da lagoa
  {
    const g = new Builder(rand); for (let k = 0; k < 4; k++) g.add(G.blade(0.035, +R(1.1, 1.6).toFixed(2)), R(-0.1, 0.1), 0.6, R(-0.1, 0.1), k % 2 ? '#6b6a42' : '#857a4b', { rx: R(-0.2, 0.2), rz: R(-0.2, 0.2) });
    g.add(G.cyl(0.05, 0.05, 0.25, 4), 0.05, 1.3, 0, '#4a3524');
    const list = []; for (let k = 0; k < 160; k++) { const a = R(0, 6.28), r = POND.r + R(-1.8, 1.0); list.push([POND.x + Math.cos(a) * r, POND.z + Math.sin(a) * r]); }
    instanced(g, list, 0.8, 1.3, '#9a8a5a', 0);
  }
  // borda do mapa: colinas e floresta fecham, e um limite invisível
  W.bounds = MAP;
  return W;
}
