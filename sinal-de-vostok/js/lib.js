// SINAL DE VOSTOK — utilitários: armazenamento com prefixo, aleatório com semente, ruído, distâncias e montador de geometria low-poly.
import * as THREE from 'three';

export const PFX = 'sinal-de-vostok.';
// localStorage só com o prefixo do jogo; nunca limpa nada fora dele.
export const store = {
  get(k, d) { try { const v = localStorage.getItem(PFX + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(PFX + k, JSON.stringify(v)); } catch (e) { } },
};

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// ruído de valor 2D suave, saída 0..1
export function makeNoise(seed) {
  const r = mulberry(seed), P = new Uint8Array(512), V = new Float32Array(256);
  for (let i = 0; i < 256; i++) { P[i] = i; V[i] = r(); }
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = P[i]; P[i] = P[j]; P[j] = t; }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const h = (i, j) => V[P[P[i & 255] + (j & 255)]];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
  };
}

export function distSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
  const t = l ? clamp(((px - ax) * dx + (pz - az) * dz) / l, 0, 1) : 0;
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
export function distPoly(px, pz, pts) {
  let d = Infinity;
  for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, distSeg(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]));
  return d;
}

// ---------- Montador: junta muitas peças numa só geometria com cor por vértice (poucas chamadas de desenho) ----------
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P3 = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Color();
const geoCache = new Map();
function cached(key, make) { let g = geoCache.get(key); if (!g) { g = make(); if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; } geoCache.set(key, g); } return g; }
export const G = {
  box: (w, h, d) => cached(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  cyl: (rt, rb, h, s) => cached(`c${rt},${rb},${h},${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s, 1)),
  cone: (r, h, s) => cached(`k${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s, 1)),
  blade: (r, h) => cached(`l${r},${h}`, () => new THREE.ConeGeometry(r, h, 3, 1, true)),
  ico: (r, d = 0) => cached(`i${r},${d}`, () => new THREE.IcosahedronGeometry(r, d)),
  oct: (r) => cached(`o${r}`, () => new THREE.OctahedronGeometry(r, 0)),
  // prisma de telhado de duas águas: cumeeira ao longo de z, largura w em x, altura h, comprimento d
  gable: (w, h, d) => cached(`g${w},${h},${d}`, () => {
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g;
  }),
};

export class Builder {
  constructor(rand) { this.p = []; this.c = []; this.base = new THREE.Matrix4(); this.rand = rand || Math.random; }
  at(x, y, z, ry = 0) { this.base.compose(P3.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), S.set(1, 1, 1)); return this; }
  reset() { this.base.identity(); return this; }
  // y é o centro da geometria; o = { rx, ry, rz, sx, sy, sz, j (variação de cor) }
  add(geo, x, y, z, color, o = {}) {
    M4.compose(P3.set(x, y, z), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0)), S.set(o.sx || 1, o.sy || 1, o.sz || 1)).premultiply(this.base);
    const pos = geo.attributes.position; C.set(color);
    const j = o.j === undefined ? 0.07 : o.j, f = 1 + (this.rand() - 0.5) * 2 * j;
    for (let i = 0; i < pos.count; i++) { V.fromBufferAttribute(pos, i).applyMatrix4(M4); this.p.push(V.x, V.y, V.z); this.c.push(C.r * f, C.g * f, C.b * f); }
    return this;
  }
  // caixa com a base em y
  box(w, h, d, x, y, z, color, o) { return this.add(G.box(w, h, d), x, y + h / 2, z, color, o); }
  cyl(rt, rb, h, s, x, y, z, color, o) { return this.add(G.cyl(rt, rb, h, s), x, y + h / 2, z, color, o); }
  get empty() { return this.p.length === 0; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }
  mesh(mat, cast = true, recv = true) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
}

// textura macia e redonda (fumaça, névoa, halos)
export function softTexture(size = 64, inner = 0) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, size * inner / 2, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
