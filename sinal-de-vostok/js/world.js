// SINAL DE VOSTOK — mundo: terreno, construções, vegetação, objetos saqueáveis e efeitos locais.
import * as THREE from '../vendor/three.module.min.js';

// ---------- utilidades ----------
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
const sm = t => t * t * (3 - 2 * t);
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); const u = sm(xf), v = sm(yf); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x, y) => vnoise(x, y) * .55 + vnoise(x * 2.1, y * 2.1) * .3 + vnoise(x * 4.3, y * 4.3) * .15;
export const FLAT = 34, LIMIT = 46;
export function hgt(x, z) { const r = Math.hypot(x, z); if (r < FLAT) return 0; const e = Math.min(1, (r - FLAT) / 30); return sm(e) * (4 + 11 * fbm(x * .05 + 9, z * .05 + 4)); }

const mats = new Map();
function M(color, o = {}) { const { own, ...p } = o; const k = color + JSON.stringify(p); if (own || !mats.has(k)) { const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .92, metalness: 0, flatShading: true }, p)); if (own) return m; mats.set(k, m); } return mats.get(k); }
const C = { grass: 0x6a6b47, moss: 0x4a5738, dirt: 0x5a4e39, road: 0x4b4335, rock: 0x6a6860, concrete: 0x8c887a, concreteD: 0x6b685c, wood: 0x6b5036, woodD: 0x45352a, rust: 0x6a4838, metal: 0x56605c, birch: 0xcfcbbd, leafA: 0x9a8838, leafB: 0x7c7a37, fir: 0x2c4232, olive: 0x535c3c, glass: 0x151a20 };

function mesh(geo, mat, x = 0, y = 0, z = 0, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (shadow) { m.castShadow = true; m.receiveShadow = true; } return m; }
const bx = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
function strut(a, b, r, mat) { const d = new THREE.Vector3().subVectors(b, a), len = d.length(); const m = mesh(new THREE.CylinderGeometry(r, r, len, 5), mat); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; }

// ---------- caminho ----------
const roadCurve = new THREE.CatmullRomCurve3([[-44, 34], [-22, 23], [-6, 13], [5, 3], [11, -8], [24, -14], [46, -32]].map(p => new THREE.Vector3(p[0], 0, p[1])));
const roadPts = roadCurve.getPoints(120);
export function roadDist(x, z) { let d = 1e9; for (let i = 0; i < roadPts.length - 1; i++) { const a = roadPts[i], b = roadPts[i + 1]; const ex = b.x - a.x, ez = b.z - a.z; const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez))); d = Math.min(d, Math.hypot(x - a.x - ex * t, z - a.z - ez * t)); } return d; }

// ---------- textura de toras ----------
function logTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); const R = rng(7);
  for (let i = 0; i < 4; i++) { g.fillStyle = ['#6e5438', '#625035', '#745a3c', '#5b4630'][i]; g.fillRect(0, i * 16, 64, 15); g.fillStyle = '#2e2218'; g.fillRect(0, i * 16 + 15, 64, 1); for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(30,20,10,${.1 + R() * .15})`; g.fillRect(R() * 64, i * 16 + R() * 14, 6 + R() * 14, 1); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
}
function radialTexture(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- construção do mundo ----------
export function buildWorld(scene, saved) {
  const W = { colliders: [], loot: [], facades: [], glow: [], lamps: [], updaters: [], night: 0 };
  const R = rng(1994);
  const addCircle = (x, z, r) => W.colliders.push({ t: 'c', x, z, r });
  const addBox = (x, z, hw, hd, rot) => W.colliders.push({ t: 'b', x, z, hw, hd, rot });
  const avoid = [[10, 40, 7], [41, 2, 7], [-38, -14, 7]]; // zonas livres de árvores: [x, z, r] (as três primeiras são saídas de extração)

  // terreno
  {
    const SZ = 280, SEG = 140; const g = new THREE.PlaneGeometry(SZ, SZ, SEG, SEG); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3); const cA = new THREE.Color(C.moss), cB = new THREE.Color(C.grass), cD = new THREE.Color(C.dirt), cR = new THREE.Color(C.road), cK = new THREE.Color(C.rock), cBurn = new THREE.Color(0x24231f), t = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = hgt(x, z); p.setY(i, h);
      const n = fbm(x * .07, z * .07); t.copy(cA).lerp(cB, n * 1.4 - .15);
      const rd = roadDist(x, z); if (rd < 5) t.lerp(cD, Math.max(0, 1 - rd / 5) * .7); if (rd < 2.1) t.lerp(cR, Math.min(1, (2.1 - rd) / 1.2));
      if (Math.hypot(x - 6, z - 10) < 7) t.lerp(cD, .6);
      const sx = x - 30, sz = z + 20, sd = Math.hypot(sx, sz); if (sd < 9) t.lerp(cBurn, (1 - sd / 9) * .8);
      if (h > 6) t.lerp(cK, Math.min(1, (h - 6) / 8) * .6);
      const j = .92 + hash(x * 3.1, z * 2.7) * .16; col[i * 3] = t.r * j; col[i * 3 + 1] = t.g * j; col[i * 3 + 2] = t.b * j;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); m.receiveShadow = true; scene.add(m);
  }

  // helper de fachada com transparência (para ver o personagem atrás de prédios)
  function facade(group, box, list) { W.facades.push({ box, list, f: 1 }); }
  function bmat(list, color, o = {}) { const m = M(color, Object.assign({ own: true }, o)); list.push(m); return m; }

  // ---------- bloco de concreto (khrushchyovka) ----------
  function block(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); const L = [];
    const wall = bmat(L, C.concrete), band = bmat(L, C.concreteD), roof = bmat(L, 0x4a4944);
    g.add(bx(24, 13, 10, wall, 0, 6.5, 0));
    for (let f = 1; f <= 3; f++) g.add(bx(24.12, .28, 10.12, band, 0, f * 3.25, 0));
    g.add(bx(24.12, .5, 10.12, band, 0, .25, 0));
    g.add(bx(24.8, .45, 10.8, roof, 0, 13.2, 0));
    g.add(bx(2, 1.4, 2, band, -7, 14.2, 1), bx(1.4, 1, 1.4, band, 5, 13.9, -2));
    // janelas
    const win = new THREE.PlaneGeometry(1.25, 1.55);
    const dark = bmat(L, C.glass, { roughness: .35, metalness: .2, flatShading: false }), lit = new THREE.MeshBasicMaterial({ color: 0x15191e, transparent: true }); L.push(lit); W.glow.push({ mat: lit, off: new THREE.Color(0x15191e), on: new THREE.Color(0xffc069) });
    const nd = [], nl = []; const dm = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
    for (const side of [1, -1]) for (let i = 0; i < 8; i++) for (let f = 0; f < 4; f++) {
      const wx = -10.5 + i * 3, wy = 2.0 + f * 3.25; if (side === 1 && f === 0 && i === 3 || side === 1 && f === 0 && i === 4) continue;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), side === 1 ? 0 : Math.PI); dm.compose(new THREE.Vector3(wx, wy, side * 5.03), q, s);
      (R() < .28 ? nl : nd).push(dm.clone());
    }
    const iD = new THREE.InstancedMesh(win, dark, nd.length), iL = new THREE.InstancedMesh(win, lit, nl.length); nd.forEach((m, i) => { iD.setMatrixAt(i, m); iD.setColorAt(i, new THREE.Color().setScalar(.45 + R() * .9)); }); nl.forEach((m, i) => iL.setMatrixAt(i, m)); g.add(iD, iL);
    // sacadas
    for (let i = 0; i < 8; i += 2) for (let f = 1; f < 4; f++) if (R() < .6) { g.add(bx(2.3, .18, 1.2, band, -10.5 + i * 3, 1.0 + f * 3.25, 5.6), bx(2.3, .6, .08, band, -10.5 + i * 3, 1.4 + f * 3.25, 6.15)); }
    // entrada
    g.add(bx(2.4, 2.5, .3, bmat(L, 0x1d1f1c), 0, 1.3, 5.1), bx(4, .22, 2, band, 0, 3.0, 5.9), bx(.2, 3, .2, band, -1.8, 1.5, 6.8), bx(.2, 3, .2, band, 1.8, 1.5, 6.8));
    g.add(bx(2.4, .15, 1.4, band, 0, .1, 5.9));
    scene.add(g);
    const wb = new THREE.Box3(new THREE.Vector3(x - 12.4, 0, z - 5.4), new THREE.Vector3(x + 12.4, 14, z + 7.2)); facade(g, wb, L);
    addBox(x, z, 12.3, 5.2, 0); addCircle(x - 1.9, z + 6.7, .3); addCircle(x + 1.9, z + 6.7, .3);
    avoid.push([x - 8, z, 9], [x, z, 9], [x + 8, z, 9]);
  }

  // ---------- casa de toras (izba) ----------
  const logT = logTexture();
  function izba(x, z, rot) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; const L = [];
    const wallT = logT.clone(); wallT.needsUpdate = true; wallT.repeat.set(1, 1.2);
    const wall = bmat(L, 0xffffff, { map: wallT }), roof = bmat(L, 0x5b4a3d), trim = bmat(L, 0x3f5a64), brick = bmat(L, 0x6d4a3d);
    g.add(bx(7, 3, 6, wall, 0, 1.5, 0));
    g.add(bx(7.6, .35, 6.6, bmat(L, C.woodD), 0, .15, 0));
    const a = .62, Lr = 3.4 / Math.cos(a);
    const r1 = bx(8, .28, Lr, roof, 0, 4.3, 1.7); r1.rotation.x = a; const r2 = bx(8, .28, Lr, roof, 0, 4.3, -1.7); r2.rotation.x = -a; g.add(r1, r2);
    for (const sx of [-3.5, 3.5]) { const sh = new THREE.Shape(); sh.moveTo(-3, 0); sh.lineTo(3, 0); sh.lineTo(0, 2.3); sh.closePath(); const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: .2, bevelEnabled: false }), wall, sx + (sx < 0 ? -.1 : -.1), 3, 0); m.rotation.y = Math.PI / 2; m.position.z = 0; m.position.x = sx + (sx < 0 ? -.2 : 0); g.add(m); }
    g.add(bx(1, 3.2, 1, brick, 2.2, 4.8, -1.2));
    const glass = bmat(L, C.glass, { roughness: .3, flatShading: false }), lit = new THREE.MeshBasicMaterial({ color: 0x15191e, transparent: true }); L.push(lit); W.glow.push({ mat: lit, off: new THREE.Color(0x15191e), on: new THREE.Color(0xffb24e) });
    for (const wx of [-2.0, 2.0]) { g.add(bx(1.5, 1.4, .1, trim, wx, 1.7, 3.03)); const gm = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.0), wx < 0 ? lit : glass); gm.position.set(wx, 1.7, 3.1); g.add(gm); g.add(bx(.45, 1.4, .08, trim, wx - 1.0, 1.7, 3.1), bx(.45, 1.4, .08, trim, wx + 1.0, 1.7, 3.1)); }
    g.add(bx(1.2, 2.1, .12, bmat(L, 0x3c3128), 0, 1.05, 3.05), bx(2.6, .25, 1.4, bmat(L, C.woodD), 0, .2, 3.7));
    // cerca
    const fp = bmat(L, C.woodD); for (let i = -5; i <= 5; i++) { if (Math.abs(i) < 1) continue; g.add(bx(.14, 1.2, .14, fp, i * 1.0, .6, 7.5)); } g.add(bx(11, .1, .08, fp, 0, .95, 7.5), bx(11, .1, .08, fp, 0, .5, 7.5));
    scene.add(g);
    const c = Math.cos(rot), s = Math.sin(rot); facade(g, new THREE.Box3(new THREE.Vector3(x - 4.6, 0, z - 4.6), new THREE.Vector3(x + 4.6, 6.5, z + 4.6)), L);
    addBox(x, z, 3.6, 3.1, rot); avoid.push([x, z, 7]);
  }

  // ---------- galpão ----------
  function shed(x, z, rot) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; const L = [];
    const w = bmat(L, 0x6f6b5c), r = bmat(L, C.rust);
    g.add(bx(6, 3.2, 5, w, 0, 1.6, 0)); const roof = bx(7, .2, 6, r, 0, 3.6, 0); roof.rotation.x = .12; g.add(roof);
    g.add(bx(.2, 3.2, 3.4, bmat(L, 0x12130f), 3.01, 1.5, 0)); // porta aberta (lado +x)
    g.add(bx(1.6, 2.7, .1, bmat(L, 0x5a5f4e), 3.2, 1.5, 2.5));
    scene.add(g); facade(g, new THREE.Box3(new THREE.Vector3(x - 4, 0, z - 4), new THREE.Vector3(x + 4, 4.4, z + 4)), L);
    addBox(x, z, 3.1, 2.6, rot); avoid.push([x, z, 6]);
  }

  // ---------- torre d'água ----------
  function tower(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); const m = M(C.metal), tank = M(0x5a6a58), ru = M(C.rust);
    const legs = [[-2, -2], [2, -2], [2, 2], [-2, 2]]; legs.forEach(([lx, lz]) => g.add(strut(new THREE.Vector3(lx * 1.2, 0, lz * 1.2), new THREE.Vector3(lx, 8.6, lz), .16, m)));
    for (const y of [3, 6]) { const k = 1.2 - y / 8.6 * .2; for (let i = 0; i < 4; i++) { const a = legs[i], b = legs[(i + 1) % 4]; g.add(strut(new THREE.Vector3(a[0] * (1.2 - y / 8.6 * .2), y, a[1] * (1.2 - y / 8.6 * .2)), new THREE.Vector3(b[0] * (1.2 - y / 8.6 * .2), y, b[1] * (1.2 - y / 8.6 * .2)), .07, m)); } }
    g.add(mesh(new THREE.CylinderGeometry(3, 3, 3.6, 10), tank, 0, 10.4, 0), mesh(new THREE.ConeGeometry(3.2, 1.6, 10), ru, 0, 13, 0), mesh(new THREE.CylinderGeometry(3.05, 3.05, .3, 10), ru, 0, 9.0, 0));
    scene.add(g); addCircle(x, z, 3.2); avoid.push([x, z, 6]);
  }

  // ---------- mastro de rádio + sinal ----------
  function mast(x, z) {
    const g = new THREE.Group(); g.position.set(x, hgt(x, z), z); const m = M(0x6a6f6c, { metalness: .3 });
    const tri = (r, y) => [0, 1, 2].map(i => new THREE.Vector3(Math.cos(i * 2.094 + .5) * r, y, Math.sin(i * 2.094 + .5) * r));
    const H = 24, lv = [0, 4, 8, 12, 16, 20, 24];
    for (let k = 0; k < lv.length - 1; k++) { const a = tri(2.2 - lv[k] / H * 1.9, lv[k]), b = tri(2.2 - lv[k + 1] / H * 1.9, lv[k + 1]); for (let i = 0; i < 3; i++) { g.add(strut(a[i], b[i], .09, m)); g.add(strut(a[i], b[(i + 1) % 3], .05, m)); g.add(strut(a[i], a[(i + 1) % 3], .05, m)); } }
    g.add(mesh(new THREE.BoxGeometry(2, 1.2, 1.6), M(0x4b5148), 3.4, .6, 1)); // casinhota do equipamento
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xff2a1a }); const lamp = mesh(new THREE.SphereGeometry(.28, 8, 6), lampMat, 0, H + .4, 0, false); g.add(lamp);
    const pl = new THREE.PointLight(0xff3a22, 0, 30, 2); pl.position.set(0, H + .4, 0); g.add(pl);
    // feixe
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, 3.2, 70, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0x8fe6d0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.position.y = H + 35; g.add(beam);
    const ringM = new THREE.MeshBasicMaterial({ color: 0x9be8d4, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); const rings = [0, 1, 2].map(i => { const r = new THREE.Mesh(new THREE.RingGeometry(.975, 1, 64), ringM.clone()); r.rotation.x = -Math.PI / 2; r.position.y = .08; g.add(r); return r; });
    scene.add(g); addCircle(x, z, 1.7); addBox(x + 3.4, z + 1, 1, .8, 0); avoid.push([x, z, 6]);
    W.updaters.push((dt, t, night) => {
      const on = (Math.floor(t * 0.9) % 2 === 0) ? 1 : .08; lampMat.color.setRGB(1 * on, .17 * on, .1 * on); pl.intensity = on > .5 ? 20 : 0;
      const pulse = (Math.sin(t * .6) * .5 + .5); beam.material.opacity = (.04 + .1 * night) * (.5 + pulse);
      rings.forEach((r, i) => { const k = ((t * .22 + i / 3) % 1); r.scale.setScalar(2 + k * 26); r.material.opacity = (1 - k) * (.3 + .5 * night) * .55; });
    });
  }

  // ---------- nave cinzenta caída ----------
  function saucer(x, z) {
    const g = new THREE.Group(); g.position.set(x, hgt(x, z) - 1.2, z); g.rotation.set(.16, .7, -.12);
    const prof = [[0, 1.5], [2, 1.35], [5, 1.0], [7.5, .4], [8.6, 0], [7.4, -.45], [4, -.8], [0, -.9]].map(p => new THREE.Vector2(p[0], p[1]));
    const hull = mesh(new THREE.LatheGeometry(prof, 24), M(0x5d6870, { metalness: .5, roughness: .45, side: THREE.DoubleSide }), 0, 0, 0); g.add(hull);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x7fe3c8 }); const rim = mesh(new THREE.TorusGeometry(7.6, .22, 5, 36), glowMat, 0, .1, 0, false); rim.rotation.x = Math.PI / 2; g.add(rim);
    const dome = mesh(new THREE.SphereGeometry(2.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0x2a3a3a, { metalness: .5, roughness: .25 }), 0, 1.4, 0); g.add(dome);
    const pl = new THREE.PointLight(0x78e0c4, 18, 26, 2); pl.position.set(0, 3, 0); g.add(pl);
    scene.add(g); addCircle(x, z, 7.2); avoid.push([x, z, 12]);
    W.updaters.push((dt, t, night) => { const p = .6 + Math.sin(t * 1.4) * .4; pl.intensity = (6 + 20 * night) * p; glowMat.color.setRGB(.35 + .25 * p, .85 * (.6 + .4 * p), .72 * (.6 + .4 * p)); });
  }

  // ---------- UAZ abandonado ----------
  let carLid;
  function wreck(x, z, rot) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.set(0, rot, 0); const body = M(0x52593a), dk = M(0x1c1d1a), rustM = M(0x5e4030);
    const car = new THREE.Group(); car.rotation.z = .05; g.add(car);
    car.add(bx(4.3, 1.1, 1.9, body, 0, 1.0, 0), bx(2.6, 1.0, 1.8, body, -.2, 2.0, 0), bx(2.4, .72, 1.7, M(C.glass, { roughness: .3 }), -.2, 2.0, 0), bx(1.2, .08, 1.7, rustM, 1.4, 1.58, 0));
    for (const [wx, wz] of [[1.4, .95], [1.4, -.95], [-1.4, .95]]) { const w = mesh(new THREE.CylinderGeometry(.48, .48, .35, 10), dk, wx, .48, wz); w.rotation.x = Math.PI / 2; car.add(w); }
    const lost = mesh(new THREE.CylinderGeometry(.48, .48, .35, 10), dk, -1.8, .2, -1.7); lost.rotation.set(0, 0, 1.4); car.add(lost);
    carLid = new THREE.Group(); carLid.position.set(-2.15, 1.55, 0); carLid.add(bx(.08, 1.1, 1.8, body, 0, -.55, 0)); car.add(carLid);
    scene.add(g); addBox(x, z, 2.3, 1.1, rot); avoid.push([x, z, 5]);
    return g;
  }

  // ---------- fogueira + barraca ----------
  const fire = { x: 6, z: 10, light: null, flames: [], embers: null };
  function camp() {
    const g = new THREE.Group(); g.position.set(fire.x, 0, fire.z);
    const stone = M(0x70706a); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; g.add(mesh(new THREE.DodecahedronGeometry(.28 + R() * .1), stone, Math.cos(a) * .85, .15, Math.sin(a) * .85)); }
    for (let i = 0; i < 3; i++) { const l = mesh(new THREE.CylinderGeometry(.1, .12, 1.3, 6), M(0x3a2a1f), 0, .22, 0); l.rotation.set(Math.PI / 2 - .3, i * 2.1, 0); g.add(l); }
    const fm = [[0xff5a1a, .5, 1.1], [0xff8a2a, .38, 1.4], [0xffc24a, .24, 1.7]];
    fm.forEach(([c, r, h], i) => { const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .92 })); f.position.y = h / 2 + .1; g.add(f); fire.flames.push(f); });
    // bancos de tronco
    for (const a of [.6, 2.5, 4.4]) { const lg = mesh(new THREE.CylinderGeometry(.22, .22, 1.8, 7), M(C.woodD), Math.cos(a) * 2.5, .24, Math.sin(a) * 2.5); lg.rotation.set(Math.PI / 2, 0, a + 1.57); g.add(lg); }
    fire.light = new THREE.PointLight(0xff8c3c, 40, 24, 2); fire.light.position.set(0, 1.2, 0); fire.light.castShadow = false; g.add(fire.light);
    // barraca
    const tent = mesh(new THREE.ConeGeometry(2.6, 2, 4), M(0x4e5638), 5.4, 1, 2.2); tent.rotation.y = .6; g.add(tent);
    const tent2 = mesh(new THREE.BoxGeometry(.7, 1.1, .1), M(0x0e0f0c), 4.15, .55, 3.0); tent2.rotation.y = .6 + 1.2; g.add(tent2);
    scene.add(g); addCircle(fire.x, fire.z, 1.0); W.colliders[W.colliders.length - 1].low = true; addCircle(fire.x + 5.4, fire.z + 2.2, 1.7); avoid.push([fire.x + 2, fire.z + 1, 8]);
    // brasas
    const N = 40, pos = new Float32Array(N * 3), seed = new Float32Array(N); for (let i = 0; i < N; i++) seed[i] = R();
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(bg, new THREE.PointsMaterial({ color: 0xffaa55, size: .12, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; scene.add(pts);
    W.updaters.push((dt, t) => {
      for (let i = 0; i < N; i++) { const k = (t * .35 + seed[i]) % 1; pos[i * 3] = fire.x + Math.sin(seed[i] * 40 + t * .8) * .35 * (.4 + k); pos[i * 3 + 1] = .4 + k * 3.4; pos[i * 3 + 2] = fire.z + Math.cos(seed[i] * 31 + t * .7) * .35 * (.4 + k); }
      bg.attributes.position.needsUpdate = true;
      const fl = .75 + Math.sin(t * 13) * .12 + Math.sin(t * 7.3 + 1) * .13 + (Math.random() - .5) * .1; fire.light.intensity = 40 * fl;
      fire.flames.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 9 + i) * .08, fl * 1.25 + Math.sin(t * 11 + i * 2) * .1, 1 + Math.cos(t * 8 + i) * .08); });
    });
  }

  // ---------- postes de luz e fios ----------
  function poles() {
    const wood = M(C.woodD), tops = [];
    for (let i = 8; i < roadPts.length - 4; i += 11) {
      const p = roadPts[i], q = roadPts[i + 1]; const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); const nx = -dz / l, nz = dx / l; const px = p.x + nx * 3.8, pz = p.z + nz * 3.8;
      if (Math.hypot(px, pz) > 52) continue; const y = hgt(px, pz);
      const g = new THREE.Group(); g.position.set(px, y, pz); g.add(strut(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 8, 0), .15, wood)); const arm = bx(2.4, .13, .13, wood, 0, 7.5, 0); arm.rotation.y = Math.atan2(-dz, dx) + Math.PI / 2; g.add(arm); scene.add(g); addCircle(px, pz, .3);
      tops.push({ x: px, y: y + 7.5, z: pz, a: arm.rotation.y });
    }
    const v = []; for (let i = 0; i < tops.length - 1; i++) { const a = tops[i], b = tops[i + 1]; for (const o of [-.9, 0, .9]) { const ax = a.x + Math.cos(a.a) * o, az = a.z - Math.sin(a.a) * o, bx2 = b.x + Math.cos(b.a) * o, bz = b.z - Math.sin(b.a) * o; let px2 = ax, py2 = a.y, pz2 = az; for (let k = 1; k <= 10; k++) { const t = k / 10, X = ax + (bx2 - ax) * t, Z = az + (bz - az) * t, Y = a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * .9; v.push(px2, py2, pz2, X, Y, Z); px2 = X; py2 = Y; pz2 = Z; } } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x1a1a18 })));
    // postes de iluminação
    for (const [lx, lz] of [[-3.5, -6.5], [3.5, -6.5]]) {
      const g = new THREE.Group(); g.position.set(lx, 0, lz); g.add(strut(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 5.2, 0), .1, M(0x3b3e3a)), bx(.9, .12, .3, M(0x3b3e3a), .35, 5.2, 0));
      const bulb = new THREE.MeshBasicMaterial({ color: 0x2a2a28 }); g.add(mesh(new THREE.SphereGeometry(.17, 6, 4), bulb, .7, 5.1, 0, false)); const pl = new THREE.PointLight(0xffc27a, 0, 18, 2); pl.position.set(.7, 5, 0); g.add(pl); scene.add(g); addCircle(lx, lz, .25);
      W.lamps.push({ pl, bulb });
    }
  }

  // ---------- vegetação (instanciada) ----------
  function instanced(geo, mat, items, o = {}) {
    if (!items.length) return; const im = new THREE.InstancedMesh(geo, mat, items.length); im.castShadow = o.shadow !== false; im.receiveShadow = true; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    items.forEach((it, i) => { e.set(it.rx || 0, it.ry || 0, it.rz || 0); q.setFromEuler(e); m.compose(new THREE.Vector3(it.x, it.y, it.z), q, new THREE.Vector3(it.sx, it.sy ?? it.sx, it.sz ?? it.sx)); im.setMatrixAt(i, m); c.set(it.c ?? 0xffffff); im.setColorAt(i, c); }); scene.add(im); return im;
  }
  function vegetation() {
    const birchT = [], birchL = [], firT = [], firC = [], rocks = [], grass = [], dead = [];
    const free = (x, z) => { if (roadDist(x, z) < 3.4) return false; for (const a of avoid) if (Math.hypot(x - a[0], z - a[1]) < a[2]) return false; return true; };
    const jit = (c, v) => { const k = 1 + (R() - .5) * v; const col = new THREE.Color(c); col.multiplyScalar(k); return col.getHex(); };
    let tries = 0; while (birchT.length + firT.length < 260 && tries++ < 6000) {
      const a = R() * Math.PI * 2, r = 10 + Math.pow(R(), .6) * 62, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z)) continue;
      if (R() > .25 + Math.min(.75, (r - 10) / 40)) continue; const y = hgt(x, z); const s = .8 + R() * .7;
      if (R() < .42) { birchT.push({ x, y: y + 2.2 * s, z, sx: s, sy: s, sz: s, ry: R() * 6, rz: (R() - .5) * .08 }); birchL.push({ x, y: y + 5.2 * s, z, sx: 1.9 * s, sy: 1.5 * s, sz: 1.9 * s, ry: R() * 6, c: jit(R() < .5 ? C.leafA : C.leafB, .3) }, { x: x + (R() - .5) * .8, y: y + 4.0 * s, z: z + (R() - .5) * .8, sx: 1.5 * s, sy: 1.2 * s, sz: 1.5 * s, ry: R() * 6, c: jit(C.leafB, .3) }); if (r < 46) addCircle(x, z, .4 * s); }
      else { firT.push({ x, y: y + 1 * s, z, sx: s, sy: s, sz: s }); for (let k = 0; k < 3; k++) firC.push({ x, y: y + (2.2 + k * 1.5) * s, z, sx: (2.3 - k * .6) * s, sy: 1.9 * s, sz: (2.3 - k * .6) * s, ry: R() * 6, c: jit(C.fir, .4) }); if (r < 46) addCircle(x, z, .45 * s); }
    }
    for (let i = 0; i < 18; i++) { const a = R() * 6.28, r = 14 + R() * 38, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z)) continue; const s = .8 + R() * .5; dead.push({ x, y: hgt(x, z) + 2 * s, z, sx: s, sy: s, sz: s, rz: (R() - .5) * .25 }); addCircle(x, z, .3); }
    instanced(new THREE.CylinderGeometry(.13, .22, 4.4, 5), M(C.birch), birchT);
    instanced(new THREE.IcosahedronGeometry(1, 0), M(0xffffff, { roughness: 1 }), birchL);
    instanced(new THREE.CylinderGeometry(.14, .22, 2, 5), M(0x3a2c20), firT);
    instanced(new THREE.ConeGeometry(1, 1.9, 7), M(0xffffff, { roughness: 1 }), firC);
    instanced(new THREE.CylinderGeometry(.04, .2, 4, 4), M(0x2c241d), dead);
    for (let i = 0; i < 70; i++) { const a = R() * 6.28, r = 6 + R() * 56, x = Math.cos(a) * r, z = Math.sin(a) * r; if (roadDist(x, z) < 2.2) continue; let ok = true; for (const v of avoid) if (Math.hypot(x - v[0], z - v[1]) < v[2] - 2) ok = false; if (!ok) continue; const s = .35 + R() * R() * 1.4; rocks.push({ x, y: hgt(x, z) + s * .3, z, sx: s * 1.2, sy: s * .8, sz: s, ry: R() * 6, rx: R() * .4, c: jit(C.rock, .35) }); if (s > .8 && r < 46) addCircle(x, z, s * .9); }
    instanced(new THREE.DodecahedronGeometry(1, 0), M(0xffffff, { roughness: 1 }), rocks);
    for (let i = 0; i < 4200; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 62, x = Math.cos(a) * r, z = Math.sin(a) * r; if (roadDist(x, z) < 2.3 || !free(x, z) && R() < .8) continue; const s = .5 + R() * .9; grass.push({ x, y: hgt(x, z) + .28 * s, z, sx: .09 * s, sy: .4 * s, sz: .09 * s, ry: R() * 6, rz: (R() - .5) * .5, rx: (R() - .5) * .5, c: jit(R() < .5 ? 0x7c7d4e : 0x667444, .4) }); }
    instanced(new THREE.ConeGeometry(1, 1, 3), M(0xffffff, { roughness: 1, side: THREE.DoubleSide }), grass, { shadow: false });
  }

  // ---------- baixa neblina ----------
  function fogBanks() {
    const tex = radialTexture('rgba(190,196,200,.5)', 'rgba(190,196,200,0)'); const banks = [];
    for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: .5, color: 0xffffff })); m.rotation.x = -Math.PI / 2; const s = 18 + R() * 20; m.scale.set(s, s, 1); const a = R() * 6.28, r = 8 + R() * 50; m.position.set(Math.cos(a) * r, .5 + R() * .6, Math.sin(a) * r); m.userData = { sx: (R() - .5) * .5, sz: (R() - .5) * .5 }; m.renderOrder = 2; scene.add(m); banks.push(m); }
    W.fogBanks = banks;
    W.updaters.push((dt, t, night, env) => { for (const b of banks) { b.position.x += b.userData.sx * dt; b.position.z += b.userData.sz * dt; if (Math.hypot(b.position.x, b.position.z) > 62) { b.position.x *= -.9; b.position.z *= -.9; } b.material.color.copy(env.fog); b.material.opacity = .08 + .16 * Math.min(1, env.density / .008); } });
  }

  // ---------- objetos saqueáveis ----------
  function lootObj(id, type, x, z, rot, name) {
    const n0 = W.colliders.length; const g = new THREE.Group(); g.position.set(x, hgt(x, z), z); g.rotation.y = rot; let lid = null, axis = 'x', angle = -1.2, top = 1.2;
    if (type === 'crate') { g.add(bx(1.3, .8, .95, M(0x7a6445), 0, .4, 0)); for (const sx of [-.62, .62]) for (const sz of [-.44, .44]) g.add(bx(.1, .85, .1, M(0x4e3d2a), sx, .42, sz)); lid = new THREE.Group(); lid.position.set(0, .8, -.48); lid.add(bx(1.34, .1, 1.0, M(0x8a7352), 0, .05, .48)); g.add(lid); axis = 'x'; angle = -1.25; addCircle(x, z, .8); }
    if (type === 'locker') { g.add(bx(1, 2.1, .7, M(0x4a5a50, { metalness: .4 }), 0, 1.05, 0)); lid = new THREE.Group(); lid.position.set(-.5, 1.05, .36); lid.add(bx(.96, 2, .05, M(0x56675c, { metalness: .4 }), .48, 0, 0)); g.add(lid); axis = 'y'; angle = -1.9; top = 2.4; addCircle(x, z, .8); }
    if (type === 'barrel') { g.add(mesh(new THREE.CylinderGeometry(.45, .45, 1.05, 10), M(0x59624a, { metalness: .3 }), 0, .52, 0)); for (const y of [.25, .8]) g.add(mesh(new THREE.CylinderGeometry(.47, .47, .06, 10), M(0x30332c), 0, y, 0)); lid = new THREE.Group(); lid.position.set(-.45, 1.05, 0); lid.add(mesh(new THREE.CylinderGeometry(.44, .44, .06, 10), M(0x4a5240, { metalness: .3 }), .45, 0, 0)); g.add(lid); axis = 'z'; angle = 1.1; top = 1.5; addCircle(x, z, .6); }
    if (type === 'duffel') { g.add(bx(1.2, .5, .6, M(0x4f553c), 0, .25, 0)); lid = new THREE.Group(); lid.position.set(0, .5, -.3); lid.add(bx(1.2, .12, .6, M(0x5f6648), 0, .06, .3)); g.add(lid); axis = 'x'; angle = -1.0; top = .8; addCircle(x, z, .7); }
    if (type === 'car') { lid = carLid; axis = 'z'; angle = 1.2; top = 2.4; g.visible = false; }
    scene.add(g);
    const marker = new THREE.Mesh(new THREE.OctahedronGeometry(.17), new THREE.MeshBasicMaterial({ color: 0xe8c36a, fog: false })); marker.scale.y = 1.5; marker.position.set(x, hgt(x, z) + top + .55, z); scene.add(marker);
    W.colliders.slice(n0).forEach(k => { k.low = type !== 'locker'; });
    const o = { id, type, name, x, z, lid, axis, angle, cur: 0, opened: !!(saved.opened && saved.opened[id]), marker, top, mesh: g };
    if (o.opened) { o.cur = angle; if (lid) lid.rotation[axis] = angle; marker.visible = false; }
    g.traverse(m => { m.userData.loot = o; }); W.loot.push(o); return o;
  }

  block(-20, -14); izba(22, -1, .4); izba(-4, 27, -.3); shed(30, 14, 1.3); tower(10, -24); mast(-31, 18); saucer(30, -20);
  wreck(-13, 17.5, -.55); camp(); poles(); vegetation(); fogBanks();
  lootObj(1, 'crate', 8.3, 13.6, .5, 'Caixote'); lootObj(2, 'crate', -7.5, 24.3, 1.2, 'Caixote'); lootObj(3, 'locker', 28.6, 15.6, -.1, 'Armário metálico');
  lootObj(4, 'barrel', -13, -7.2, 0, 'Barril'); lootObj(5, 'duffel', -26, -7.6, .4, 'Bolsa de lona'); lootObj(6, 'crate', 24.7, 4, 1.7, 'Caixote'); lootObj(7, 'locker', -28.2, 20.8, 2.4, 'Armário metálico');
  lootObj(8, 'car', -13 - 2.15 * Math.cos(-.55), 17.5 + 2.15 * Math.sin(-.55), 0, 'Porta-malas do UAZ'); lootObj(9, 'crate', 12.5, -21, .3, 'Caixote'); lootObj(10, 'duffel', 24, -14.5, 2.0, 'Bolsa de lona');
  // o porta-malas fica no ponto de trás do carro (ajuste fino da posição)
  W.loot.find(l => l.id === 8).x = -13 - 2.2 * Math.cos(-.55); W.loot.find(l => l.id === 8).z = 17.5 + 2.2 * Math.sin(-.55);

  W.roadPts = roadPts;
  W.update = (dt, t, night, env) => {
    for (const u of W.updaters) u(dt, t, night, env);
    for (const o of W.loot) {
      if (o.lid && o.opened && Math.abs(o.cur - o.angle) > .001) { o.cur += (o.angle - o.cur) * Math.min(1, dt * 6); o.lid.rotation[o.axis] = o.cur; }
      if (!o.opened) { o.marker.position.y = (o.mesh.position.y + o.top + .55) + Math.sin(t * 2.2 + o.id) * .1; o.marker.rotation.y = t * 1.5; }
    }
    for (const w of W.glow) w.mat.color.copy(w.off).lerp(w.on, night * 1); for (const l of W.lamps) { l.pl.visible = night > .04; l.pl.intensity = 26 * night; l.bulb.color.setRGB(.17 + night * .83, .17 + night * .7, .16 + night * .45); }
  };
  W.fire = fire;
  return W;
}
