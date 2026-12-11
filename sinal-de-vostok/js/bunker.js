// SINAL DE VOSTOK — abrigo: bunker soviético subterrâneo, com garagem do UAZ no túnel de veículos.
import * as THREE from '../vendor/three.module.min.js';

const T = .6, H = 3.8;
const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .92, flatShading: true }, o));
const mesh = (g, m, x, y, z, sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (sh) { o.castShadow = true; o.receiveShadow = true; } return o; };
const bx = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
const tex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
function signTex(text, bg, fg, w = 256, h = 64) { return tex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = fg; g.font = `bold ${Math.floor(h * .46)}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2); }); }

export function buildBunker() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030405); scene.fog = new THREE.FogExp2(0x040506, .006);
  const B = { scene, colliders: [], facades: [], spots: [], flick: [], spin: [], pulse: [], spawn: [-4, 0, 4.5], garage: [16, 0, 2.2] };
  const addBox = (x, z, hw, hd, rot = 0, low = false) => B.colliders.push({ t: 'b', x, z, hw, hd, rot, low });

  // iluminação
  scene.add(new THREE.HemisphereLight(0x9fb0a6, 0x1a1d1b, .75));
  const sun = new THREE.DirectionalLight(0xffeccc, .9); sun.position.set(-30, 46, 26); sun.target.position.set(4, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 32, bottom: -32, near: 1, far: 140 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .04; scene.add(sun, sun.target);
  const lamp = (x, y, z, o = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); const horiz = o.axis === 'z';
    g.add(bx(horiz ? .26 : 1.3, .12, horiz ? 1.3 : .26, M(0x2b2f2c), 0, 0, 0)); const glow = mesh(new THREE.BoxGeometry(horiz ? .16 : 1.2, .05, horiz ? 1.2 : .16), new THREE.MeshBasicMaterial({ color: o.col || 0xe8f0d6 }), 0, -.08, 0, false); g.add(glow);
    const l = new THREE.PointLight(o.col || 0xdfe8cf, o.i ?? 26, o.d ?? 15, 2); l.position.set(0, -.5, 0); g.add(l); scene.add(g); if (o.flick) B.flick.push({ l, glow, base: o.i ?? 26, ph: Math.random() * 9 }); return l;
  };

  // paredes (com vãos de porta)
  function wall(ax, az, bz_x, bz_z, gaps = []) {
    const alongX = az === bz_z; const a0 = alongX ? ax : az, a1 = alongX ? bz_x : bz_z, fix = alongX ? az : ax; const segs = []; let cur = a0;
    for (const [g0, g1] of gaps.sort((p, q) => p[0] - q[0])) { if (g0 > cur) segs.push([cur, g0]); cur = g1; if (g1 > g0) { // verga
      const len = g1 - g0, c = (g0 + g1) / 2; const lint = alongX ? bx(len + .2, 1.0, T + .1, M(0x3a3f3b), c, H - .5, fix) : bx(T + .1, 1.0, len + .2, M(0x3a3f3b), fix, H - .5, c); scene.add(lint);
      for (const s of [g0, g1]) { const post = alongX ? bx(.3, H - 1, T + .2, M(0x2f3430), s, (H - 1) / 2, fix) : bx(T + .2, H - 1, .3, M(0x2f3430), fix, (H - 1) / 2, s); scene.add(post); } } }
    if (a1 > cur) segs.push([cur, a1]);
    for (const [s0, s1] of segs) {
      const len = s1 - s0, c = (s0 + s1) / 2, L = []; const mk = (c1) => { const m = new THREE.MeshStandardMaterial({ color: c1, roughness: .92, flatShading: true }); L.push(m); return m; };
      const g = new THREE.Group(); const lowM = mk(0x34463c), upM = mk(0x9c9a86), capM = mk(0x24272a);
      const w = alongX ? len : T, d = alongX ? T : len; g.add(bx(w, 1.4, d, lowM, 0, .7, 0), bx(w, H - 1.4, d, upM, 0, 1.4 + (H - 1.4) / 2, 0), bx(w + .02, .1, d + .02, capM, 0, 1.45, 0)); g.position.set(alongX ? c : fix, 0, alongX ? fix : c); scene.add(g);
      const bb = new THREE.Box3(new THREE.Vector3((alongX ? s0 : fix - T / 2) - .2, 0, (alongX ? fix - T / 2 : s0) - .2), new THREE.Vector3((alongX ? s1 : fix + T / 2) + .2, H + 1, (alongX ? fix + T / 2 : s1) + .2)); B.facades.push({ box: bb, list: L, f: 1 });
      addBox(alongX ? c : fix, alongX ? fix : c, alongX ? len / 2 : T / 2, alongX ? T / 2 : len / 2);
    }
  }
  // piso
  const floorT = tex(128, 128, (g, w, h) => { g.fillStyle = '#585a54'; g.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '20,20,18' : '120,120,110'},${Math.random() * .12})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = 'rgba(20,22,20,.55)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }, [31, 17]);
  const floor = mesh(new THREE.PlaneGeometry(62, 34), new THREE.MeshStandardMaterial({ map: floorT, roughness: 1 }), 3, 0, -4, false); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // concreto escuro ao redor (terra)
  const out = mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshBasicMaterial({ color: 0x030405 }), 0, -.05, 0, false); out.rotation.x = -Math.PI / 2; scene.add(out);

  // salão principal: x -14..10, z -8..8
  wall(-14, -8, 10, -8, [[-4, -1]]); wall(-14, 8, 10, 8); wall(-14, -8, -14, 8, [[-1.6, 1.6]]); wall(10, -8, 10, 8, [[-4.5, 4.5]]);
  // sala técnica (norte): x -12..6, z -18..-8
  wall(-12, -18, 6, -18); wall(-12, -18, -12, -8); wall(6, -18, 6, -8);
  // alojamento (oeste): x -28..-14, z -8..8
  wall(-28, -8, -14, -8); wall(-28, 8, -14, 8); wall(-28, -8, -28, 8);
  // túnel de veículos (leste): x 10..34, z -6..6
  wall(10, -6, 34, -6); wall(10, 6, 34, 6); wall(34, -6, 34, 6);

  // ---- salão: mesa de comando ----
  const mapT = tex(512, 256, (g, w, h) => { g.fillStyle = '#16231f'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,220,190,.25)'; g.lineWidth = 1; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = 'rgba(190,200,150,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(40, 200); g.bezierCurveTo(140, 120, 220, 220, 300, 130); g.bezierCurveTo(360, 70, 420, 110, 480, 60); g.stroke(); g.fillStyle = '#e8c36a'; for (const [x, y] of [[300, 130], [140, 150], [420, 100]]) { g.beginPath(); g.arc(x, y, 5, 0, 6.3); g.fill(); } g.fillStyle = '#e86a5a'; g.beginPath(); g.arc(390, 70, 7, 0, 6.3); g.fill(); g.fillStyle = 'rgba(190,230,210,.8)'; g.font = '16px monospace'; g.fillText('LESNOYE', 60, 40); });
  const tbl = new THREE.Group(); tbl.position.set(-2, 0, 0.5); tbl.add(bx(4.8, .16, 2.4, M(0x4a4338), 0, .95, 0), mesh(new THREE.PlaneGeometry(4.5, 2.1), new THREE.MeshBasicMaterial({ map: mapT, color: 0xbbbbbb }), 0, 1.04, 0, false)); tbl.children[1].rotation.x = -Math.PI / 2;
  for (const [x, z] of [[-2.2, -1], [2.2, -1], [-2.2, 1], [2.2, 1]]) tbl.add(bx(.18, .95, .18, M(0x2f2a22), x, .47, z));
  for (const [x, z, r] of [[-1.6, -1.9, 0], [1.4, -1.9, 0], [-1.2, 1.9, 3.14], [1.8, 1.9, 3.14]]) { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = r; c.add(bx(.55, .1, .55, M(0x3d4636), 0, .5, 0), bx(.55, .6, .08, M(0x3d4636), 0, .85, -.26), bx(.06, .5, .06, M(0x222222), -.22, .25, .22), bx(.06, .5, .06, M(0x222222), .22, .25, .22)); tbl.add(c); }
  scene.add(tbl); addBox(-2, .5, 2.5, 1.3); lamp(-2, 3.3, .5, { i: 34, d: 14, col: 0xffe6b8 });
  B.spots.push({ id: 'table', x: -2, z: .5, r: 4.2, label: 'Mesa de comando · construir, produzir, depósito' });
  // luminárias
  for (const [x, z] of [[-9, -6.8], [5, -6.8], [-9, 6.8], [5, 6.8]]) lamp(x, 3.2, z, { i: 18, d: 12, flick: x === 5 && z === -6.8 });
  // placas
  const plaque = (text, bg, fg, x, y, z, ry, w = 2.6, h = .65) => { const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(text, bg, fg, 256, Math.round(256 * h / w)), color: 0xcccccc }), x, y, z, false); m.rotation.y = ry; scene.add(m); };
  plaque('ЖИЛОЙ ОТСЕК', '#2a3a2e', '#d8d6b8', -13.62, 3.1, 0, Math.PI / 2); plaque('ГАРАЖ', '#d8b43a', '#1a1a12', 9.62, 3.1, 0, -Math.PI / 2); plaque('ТЕХ. ОТСЕК', '#2a3a2e', '#d8d6b8', -2.5, 3.1, -7.68, 0);
  plaque('ВНИМАНИЕ', '#b8332a', '#f0ead0', 2.6, 2.2, -7.68, 0, 1.8, .5);
  // tubulações e painéis na parede norte e sul do salão
  const pipeM = M(0x5a6a62, { metalness: .4 }); for (const [y, c] of [[2.9, pipeM], [2.55, M(0x6a4a36, { metalness: .3 })]]) { const p = mesh(new THREE.CylinderGeometry(.09, .09, 22.4, 8), c, -2, y, -7.55); p.rotation.z = Math.PI / 2; scene.add(p); const q = mesh(new THREE.CylinderGeometry(.09, .09, 22.4, 8), c, -2, y, 7.55); q.rotation.z = Math.PI / 2; scene.add(q); }
  for (const x of [-11, 7]) scene.add(bx(.9, 1.5, .25, M(0x3a4640), x, 1.9, 7.6), bx(.12, .12, .05, new THREE.MeshBasicMaterial({ color: 0x7be08a }), x - .2, 2.3, 7.45));
  // ventilador na parede
  const fan = new THREE.Group(); fan.position.set(-13.6, 2.6, -5); fan.rotation.y = Math.PI / 2; fan.add(mesh(new THREE.TorusGeometry(.5, .07, 5, 14), M(0x30332f), 0, 0, 0)); const bl = new THREE.Group(); for (let i = 0; i < 4; i++) { const b = bx(.9, .12, .03, M(0x20231f), 0, 0, 0); b.rotation.z = i * Math.PI / 2; bl.add(b); } fan.add(bl); scene.add(fan); B.spin.push({ o: bl, s: 5 });

  // ---- sala técnica: gerador ----
  const gen = new THREE.Group(); gen.position.set(-4, 0, -14); gen.add(bx(3.4, 1.5, 1.6, M(0x4a5a46), 0, .85, 0), bx(1.4, 1.1, 1.1, M(0x2e3630), 1.9, .6, 0), mesh(new THREE.CylinderGeometry(.14, .14, 2.4, 8), M(0x2b2b28), -1.2, 2.2, -.4)); const fw = mesh(new THREE.CylinderGeometry(.55, .55, .18, 14), M(0x30362f, { metalness: .5 }), 1.9, 1.0, .62); fw.rotation.x = Math.PI / 2; gen.add(fw); B.spin.push({ o: fw, s: 6, axis: 'z' }); gen.add(bx(.3, .2, .05, new THREE.MeshBasicMaterial({ color: 0xffb04a }), -.6, 1.4, .82)); scene.add(gen); addBox(-4, -14, 2.1, 1);
  for (const [x, z] of [[2.4, -16.6], [3.4, -16.4], [2.9, -15.6]]) { const d = mesh(new THREE.CylinderGeometry(.42, .42, 1.0, 10), M(0x59624a, { metalness: .3 }), x, .5, z); scene.add(d); } addBox(3, -16, 1.4, 1.1);
  const cab = new THREE.Group(); cab.position.set(-11.3, 0, -13); cab.add(bx(.6, 2.2, 2.2, M(0x3a4a42), 0, 1.1, 0)); for (let i = 0; i < 4; i++) { const l = mesh(new THREE.SphereGeometry(.06, 5, 4), new THREE.MeshBasicMaterial({ color: 0x7be08a }), .34, 1.7 - i * .3, -.6 + i * .4, false); cab.add(l); B.pulse.push({ m: l, ph: i * 1.3 }); } scene.add(cab); addBox(-11.3, -13, .4, 1.1);
  lamp(-3, 3.3, -12, { i: 20, d: 13, axis: 'x' }); lamp(0, 3.3, -16, { i: 14, d: 10 });
  for (const [x, z] of [[-9.5, -9.4], [-8.4, -9.6], [-9, -10.6]]) { scene.add(bx(1, .7, .8, M(0x6a5a40), x, .35, z)); } addBox(-9, -10, 1.3, 1.2, 0, true);
  const p2 = mesh(new THREE.CylinderGeometry(.1, .1, 17, 8), pipeM, -2, 3.0, -17.6); p2.rotation.z = Math.PI / 2; scene.add(p2);

  // ---- alojamento: beliches ----
  const bunk = (x, z, rot) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; for (const [dx, dz] of [[-1, -.5], [1, -.5], [-1, .5], [1, .5]]) g.add(bx(.08, 2.1, .08, M(0x2a2d2b), dx, 1.05, dz)); for (const y of [.5, 1.5]) { g.add(bx(2.1, .1, 1.1, M(0x4a4a44), 0, y, 0), bx(2.0, .18, .95, M(y > 1 ? 0x56603f : 0x4f5a45), 0, y + .13, 0), bx(.5, .12, .7, M(0xb0a98c), -.7, y + .27, 0)); } scene.add(g); addBox(x, z, rot ? .6 : 1.1, rot ? 1.1 : .6, 0); };
  bunk(-24.5, -6.7, 0); bunk(-20, -6.7, 0); bunk(-24.5, 6.7, 0); bunk(-20, 6.7, 0); bunk(-26.9, 0, Math.PI / 2);
  for (const [x, z] of [[-16.2, -4], [-16.2, 4]]) { scene.add(bx(.8, 2.1, .8, M(0x4a5a50, { metalness: .3 }), x, 1.05, z)); addBox(x, z, .4, .4); }
  const rug = mesh(new THREE.PlaneGeometry(5, 3), M(0x5a3a30), -21, .02, 0, false); rug.rotation.x = -Math.PI / 2; scene.add(rug);
  scene.add(bx(1.6, .9, .9, M(0x6a5a40), -21, .45, .2)); addBox(-21, .2, .8, .5, 0, true); scene.add(mesh(new THREE.SphereGeometry(.16, 7, 5), new THREE.MeshBasicMaterial({ color: 0xffc27a }), -21, 1.15, .2, false));
  const lt = new THREE.PointLight(0xffb870, 14, 11, 2); lt.position.set(-21, 1.6, .2); scene.add(lt); B.flick.push({ l: lt, glow: null, base: 14, ph: 2 });
  lamp(-20, 3.3, -3, { i: 10, d: 11 }); plaque('ОТБОЙ В 23:00', '#cfc7a0', '#2a2a22', -27.6, 3.0, 0, Math.PI / 2, 2.2, .55);

  // ---- garagem / túnel de veículos ----
  const stripeT = tex(128, 32, (g, w, h) => { g.fillStyle = '#d8b43a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a14'; for (let x = -h; x < w + h; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, h); g.lineTo(x + 16 + h, 0); g.lineTo(x + h, 0); g.fill(); } });
  for (const z of [-5.6, 5.6]) { const s = mesh(new THREE.PlaneGeometry(24, .35), new THREE.MeshBasicMaterial({ map: stripeT, color: 0xaaaaaa }), 22, .02, z, false); s.rotation.x = -Math.PI / 2; scene.add(s); }
  const oil = mesh(new THREE.CircleGeometry(1.2, 10), new THREE.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: .5 }), 22.3, .015, 1.2, false); oil.rotation.x = -Math.PI / 2; scene.add(oil);
  for (const x of [14, 20, 26, 32]) { const rb = bx(.3, .3, 12.4, M(0x3a3f3b, { metalness: .4 }), x, H + .1, 0); scene.add(rb); scene.add(bx(.3, H, .3, M(0x2b2f2c), x, H / 2, -5.7), bx(.3, H, .3, M(0x2b2f2c), x, H / 2, 5.7)); }
  // portão
  const gate = new THREE.Group(); gate.position.set(33.6, 0, 0); gate.add(bx(.4, H - .2, 5, M(0x4a5a46, { metalness: .4 }), 0, (H - .2) / 2, -2.5), bx(.4, H - .2, 5, M(0x4a5a46, { metalness: .4 }), 0, (H - .2) / 2, 2.5), bx(.5, .5, 12, new THREE.MeshStandardMaterial({ map: stripeT, roughness: .8 }), 0, 1.4, 0)); scene.add(gate); addBox(33.6, 0, .3, 6); const gateT = mesh(new THREE.PlaneGeometry(3, .75), new THREE.MeshBasicMaterial({ map: signTex('ВЫХОД · ВЫЕЗД', '#b8332a', '#f0ead0', 256, 64) }), 33.3, 3.0, 0, false); gateT.rotation.y = -Math.PI / 2; scene.add(gateT);
  const beacon = new THREE.PointLight(0xff3a22, 0, 14, 2); beacon.position.set(31.5, 3.1, 0); scene.add(beacon); B.beacon = beacon; const bm = mesh(new THREE.SphereGeometry(.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3322 }), 31.5, 3.3, 0, false); scene.add(bm); B.beaconMesh = bm;
  lamp(16, 3.4, 0, { i: 30, d: 16, axis: 'x', flick: true }); lamp(25, 3.4, 0, { i: 26, d: 16, axis: 'x' });
  // UAZ
  const uaz = new THREE.Group(); uaz.position.set(22.5, 0, .4); uaz.rotation.y = .06; const bodyM = M(0x4f5a38), dk = M(0x1c1d1a), glass = M(0x1a2a30, { roughness: .3 });
  uaz.add(bx(4.4, 1.0, 1.9, bodyM, 0, 1.05, 0), bx(2.5, .95, 1.8, bodyM, -.3, 1.98, 0), bx(2.3, .68, 1.7, glass, -.3, 2.0, 0), bx(1.4, .06, 1.8, M(0x3d4630), 1.4, 1.58, 0), bx(.12, .35, 1.6, M(0x2a2c28), 2.25, .8, 0), bx(.05, .18, .3, new THREE.MeshBasicMaterial({ color: 0xfff0c0 }), 2.22, 1.15, .6), bx(.05, .18, .3, new THREE.MeshBasicMaterial({ color: 0xfff0c0 }), 2.22, 1.15, -.6));
  for (const [x, z] of [[1.5, .98], [1.5, -.98], [-1.5, .98], [-1.5, -.98]]) { const w = mesh(new THREE.CylinderGeometry(.5, .5, .4, 10), dk, x, .5, z); w.rotation.x = Math.PI / 2; uaz.add(w); }
  uaz.add(bx(.7, .12, 2.1, M(0x2a2c28), -1.4, 2.5, 0)); scene.add(uaz); addBox(22.5, .4, 2.4, 1.1, .06);
  B.spots.push({ id: 'uaz', x: 22.5, z: .4, r: 4.6, label: 'UAZ · sair em expedição' });
  // bancada de ferramentas e pneus
  scene.add(bx(2.6, .15, .9, M(0x5a4a38), 14, .95, -5.2), bx(.1, .95, .8, M(0x2f2a22), 12.9, .47, -5.2), bx(.1, .95, .8, M(0x2f2a22), 15.1, .47, -5.2), bx(.5, .25, .4, M(0x4a5560, { metalness: .4 }), 14, 1.15, -5.3)); addBox(14, -5.2, 1.4, .5, 0, true);
  for (let i = 0; i < 3; i++) { const t = mesh(new THREE.TorusGeometry(.42, .17, 6, 12), dk, 30.5, .2 + i * .34, 4.6); t.rotation.x = Math.PI / 2; scene.add(t); } addBox(30.5, 4.6, .7, .7, 0, true);
  for (const [x, z] of [[11.5, 5], [12.6, 4.6], [30.5, -4.8], [31.5, -4.8]]) scene.add(mesh(new THREE.CylinderGeometry(.42, .42, 1.0, 10), M(0x6a4838, { metalness: .3 }), x, .5, z));
  addBox(12, 4.8, 1.2, .8, 0, true); addBox(31, -4.8, 1.2, .6, 0, true);

  B.update = (dt, t) => {
    for (const f of B.flick) { const k = Math.sin(t * 17 + f.ph) * Math.sin(t * 5.3 + f.ph * 2); const dip = k > .93 ? .35 : 1; f.l.intensity = f.base * (.92 + .08 * Math.sin(t * 9 + f.ph)) * dip; }
    for (const s of B.spin) s.o.rotation[s.axis || 'x'] += s.s * dt;
    for (const p of B.pulse) p.m.material.color.setRGB(.2, .5 + .5 * Math.sin(t * 3 + p.ph), .3);
    B.beacon.intensity = (Math.sin(t * 5) > 0) ? 22 : 2; B.beaconMesh.material.color.setRGB(Math.sin(t * 5) > 0 ? 1 : .25, .1, .08);
  };
  return B;
}
