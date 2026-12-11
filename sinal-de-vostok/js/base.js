// SINAL DE VOSTOK — etapa 3: acampamento (construção, depósito, produção, radar).
import * as THREE from '../vendor/three.module.min.js';

export const MODS = {
  stash: { name: 'Depósito', desc: 'Guarda itens no acampamento. O que está no depósito não se perde ao morrer.', cost: { 'Tábuas': 4, 'Chapa enferrujada': 2 }, at: [6, 15.5], rot: .3 },
  bench: { name: 'Bancada', desc: 'Fabrica munição e ataduras.', cost: { 'Tábuas': 6, 'Chapa enferrujada': 3, 'Peças de rádio': 2 }, at: [11.5, 6.8], rot: -.6 },
  kitchen: { name: 'Cozinha de campo', desc: 'Prepara refeições quentes, que curam mais.', cost: { 'Chapa enferrujada': 3, 'Tábuas': 2 }, at: [.8, 12.6], rot: .8 },
  radio: { name: 'Posto de rádio', desc: 'Liga o radar: mostra Grays e objetos por revistar num mapa no canto da tela.', cost: { 'Peças de rádio': 4, 'Pilhas': 2, 'Corda': 2 }, at: [-1.4, 7.2], rot: 0 },
};
export const RECIPES = [
  { at: 'bench', out: ['Ataduras', 2], in: { 'Pano velho': 2 } },
  { at: 'bench', out: ['Cartuchos 7,62', 5], in: { 'Chapa enferrujada': 2, 'Maço de fósforos': 1 } },
  { at: 'bench', out: ['Cartuchos 12', 4], in: { 'Chapa enferrujada': 2, 'Maço de fósforos': 1 } },
  { at: 'kitchen', out: ['Refeição quente', 1], in: { 'Pacote de macarrão': 1, 'Lata de tushonka': 1 } },
  { at: 'kitchen', out: ['Chá quente', 1], in: { 'Chá em lata': 1, 'Maço de fósforos': 1 } },
];
const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .9, flatShading: true }, o));
const bx = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const wood = mat(0x7a6445), woodD = mat(0x4a3a2a), metal = mat(0x56605c, { metalness: .3 }), tarp = mat(0x4a5a46), rust = mat(0x6a4838);

function model(k) {
  const g = new THREE.Group();
  if (k === 'stash') { g.add(bx(2.2, .9, 1.3, wood, 0, .45, 0), bx(1.4, .8, 1.0, wood, -.3, 1.3, 0), bx(2.6, .08, 1.7, tarp, 0, 1.78, 0), bx(.08, 1.3, .08, woodD, -1.2, 1.15, .7), bx(.08, 1.3, .08, woodD, 1.2, 1.15, .7)); g.children[2].rotation.z = .12; }
  if (k === 'bench') { g.add(bx(2.6, .12, 1.1, wood, 0, 1.0, 0), bx(.12, 1.0, .12, woodD, -1.15, .5, -.4), bx(.12, 1.0, .12, woodD, 1.15, .5, -.4), bx(.12, 1.0, .12, woodD, -1.15, .5, .4), bx(.12, 1.0, .12, woodD, 1.15, .5, .4), bx(.5, .18, .3, metal, -.6, 1.15, 0), bx(.12, .5, .12, rust, .5, 1.3, .1)); const a = bx(.9, .06, .06, metal, .8, 1.15, -.2); a.rotation.y = .4; g.add(a); }
  if (k === 'kitchen') { const st = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; const s = new THREE.Mesh(new THREE.DodecahedronGeometry(.18), mat(0x70706a)); s.position.set(Math.cos(a) * .55, .15, Math.sin(a) * .55); g.add(s); } const pot = new THREE.Mesh(new THREE.CylinderGeometry(.34, .3, .4, 10), metal); pot.position.y = .65; pot.castShadow = true; g.add(pot); g.add(bx(.08, 1.2, .08, woodD, -.8, .6, 0), bx(.08, 1.2, .08, woodD, .8, .6, 0), bx(1.7, .06, .06, woodD, 0, 1.2, 0)); const f = new THREE.Mesh(new THREE.ConeGeometry(.22, .5, 6), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); f.position.y = .3; g.add(f); g.userData.flame = f; const l = new THREE.PointLight(0xff8c3c, 8, 9, 2); l.position.y = .8; g.add(l); g.userData.light = l; }
  if (k === 'radio') { g.add(bx(1.4, .8, .8, mat(0x4b5148), 0, .4, 0)); g.add(bx(.9, .35, .06, mat(0x151a18), 0, .55, .42)); const ant = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 3.4, 5), metal); ant.position.set(.5, 2.4, 0); ant.castShadow = true; g.add(ant); const led = new THREE.Mesh(new THREE.SphereGeometry(.07, 6, 4), new THREE.MeshBasicMaterial({ color: 0x8fe8a0 })); led.position.set(-.5, .62, .42); g.add(led); g.userData.led = led; }
  return g;
}

export function createBase(c) {
  const { scene, world, save } = c; const B = { open: false, tab: 'build', meshes: {} };
  save.base ??= { mods: {}, store: {} }; const bs = save.base;
  const el = document.getElementById('basep'), body = document.getElementById('basebody');
  const inv = save.inv, st = bs.store;
  const cnt = (n) => inv[n] || 0;
  function place(k) {
    const d = MODS[k], at = (c.at && c.at[k]) || d.at, g = model(k); g.position.set(at[0], c.hgt(at[0], at[1]), at[1]); g.rotation.y = d.rot; scene.add(g); B.meshes[k] = g;
    world.colliders.push({ t: 'b', x: at[0], z: at[1], hw: k === 'radio' ? .7 : 1.2, hd: k === 'radio' ? .4 : .7, rot: d.rot, low: true });
  }
  for (const k of Object.keys(bs.mods)) if (bs.mods[k]) place(k);
  B.has = k => !!bs.mods[k]; B.dist = (x, z) => Math.hypot(x - 6, z - 10); B.near = (x, z) => Math.hypot(x - 6, z - 10) < 9;
  const list = (o, own, fn) => Object.keys(o).filter(k => o[k] > 0).map(k => `<li><span>${k}</span><b>${o[k]}</b><button data-a="${fn}" data-k="${k}">${fn === 'put' ? '→' : '←'}</button></li>`).join('') || '<li class="mut">vazio</li>';
  function cost(d) { return Object.entries(d).map(([n, q]) => `<span class="${cnt(n) >= q ? 'ok' : 'no'}">${q}× ${n} (${cnt(n)})</span>`).join(', '); }
  function render() {
    const tabs = [['build', 'Construir'], ['craft', 'Produzir'], ['stash', 'Depósito']].map(([k, n]) => `<button class="tab ${B.tab === k ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('');
    let h = `<div class="tabs">${tabs}<button class="x" data-a="close">Fechar (Esc)</button></div>`;
    if (B.tab === 'build') h += '<div class="cards">' + Object.entries(MODS).map(([k, d]) => { const built = B.has(k), can = Object.entries(d.cost).every(([n, q]) => cnt(n) >= q); return `<div class="card"><h4>${d.name}${built ? ' <i>construído</i>' : ''}</h4><p>${d.desc}</p>${built ? '' : `<p class="cost">${cost(d.cost)}</p><button data-a="build" data-k="${k}" ${can ? '' : 'disabled'}>Construir</button>`}</div>`; }).join('') + '</div>';
    if (B.tab === 'craft') h += '<div class="cards">' + RECIPES.map((r, i) => { const has = B.has(r.at), can = has && Object.entries(r.in).every(([n, q]) => cnt(n) >= q); return `<div class="card"><h4>${r.out[1] > 1 ? r.out[1] + '× ' : ''}${r.out[0]}</h4><p class="mut">em: ${MODS[r.at].name}${has ? '' : ' (não construída)'}</p><p class="cost">${cost(r.in)}</p><button data-a="craft" data-k="${i}" ${can ? '' : 'disabled'}>Produzir</button></div>`; }).join('') + '</div>';
    if (B.tab === 'stash') h += B.has('stash') ? `<div class="two"><div><h4>Mochila</h4><ul>${list(inv, 1, 'put')}</ul></div><div><h4>Depósito</h4><ul>${list(st, 0, 'take')}</ul></div></div><p class="mut">Clique na seta para mover um item. Shift move todos.</p>` : '<p class="mut">Construa o Depósito primeiro.</p>';
    body.innerHTML = h;
  }
  B.render = render;
  B.openPanel = () => { B.open = true; el.classList.add('on'); render(); };
  B.close = () => { B.open = false; el.classList.remove('on'); };
  el.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return; if (t.dataset.tab) { B.tab = t.dataset.tab; return render(); }
    const a = t.dataset.a, k = t.dataset.k; if (a === 'close') return B.close();
    if (a === 'build') { const d = MODS[k]; if (!Object.entries(d.cost).every(([n, q]) => cnt(n) >= q)) return; for (const [n, q] of Object.entries(d.cost)) inv[n] -= q; bs.mods[k] = 1; place(k); c.log(`<b>${d.name}</b> construído.`); }
    if (a === 'craft') { const r = RECIPES[+k]; if (!B.has(r.at) || !Object.entries(r.in).every(([n, q]) => cnt(n) >= q)) return; for (const [n, q] of Object.entries(r.in)) inv[n] -= q; inv[r.out[0]] = cnt(r.out[0]) + r.out[1]; c.log(`Produzido: ${r.out[1] > 1 ? r.out[1] + '× ' : ''}${r.out[0]}`); }
    if (a === 'put' || a === 'take') { const from = a === 'put' ? inv : st, to = a === 'put' ? st : inv; const n = Math.min(e.shiftKey ? from[k] : 1, from[k] || 0); from[k] -= n; to[k] = (to[k] || 0) + n; }
    c.persist(); c.renderInv(); render(); c.burst(500, .08, .25, 'bandpass');
  });
  // radar
  const rc = document.getElementById('radar'), rx = rc.getContext('2d'); let rt = 0;
  B.radar = (dt, px, pz, yaw, enemies, loot) => {
    rc.style.display = B.has('radio') ? 'block' : 'none'; if (!B.has('radio')) return; rt -= dt; if (rt > 0) return; rt = .1;
    const S = rc.width, C = S / 2, sc = C / 38, sy = Math.sin(yaw), cy = Math.cos(yaw); rx.clearRect(0, 0, S, S);
    rx.fillStyle = 'rgba(8,14,12,.72)'; rx.beginPath(); rx.arc(C, C, C - 1, 0, 6.3); rx.fill(); rx.strokeStyle = 'rgba(143,224,204,.35)'; rx.stroke(); rx.beginPath(); rx.arc(C, C, C / 2, 0, 6.3); rx.stroke();
    const pt = (x, z) => { const dx = x - px, dz = z - pz; return [C + (dx * cy - dz * sy) * sc, C - (-dx * sy - dz * cy) * sc]; };
    rx.fillStyle = '#d9b25a'; for (const l of loot) if (!l.opened) { const [a, b] = pt(l.x, l.z); if (Math.hypot(a - C, b - C) < C - 3) rx.fillRect(a - 2, b - 2, 4, 4); }
    for (const e of enemies) if (!e.dead) { const [a, b] = pt(e.x, e.z); if (Math.hypot(a - C, b - C) < C - 3) { rx.fillStyle = e.state === 'alert' ? '#ff6a50' : '#d94a3a'; rx.beginPath(); rx.arc(a, b, 3.5, 0, 6.3); rx.fill(); } }
    rx.fillStyle = '#9be8d4'; rx.beginPath(); rx.moveTo(C, C - 6); rx.lineTo(C - 4, C + 4); rx.lineTo(C + 4, C + 4); rx.fill();
  };
  B.update = (t) => { const k = B.meshes.kitchen; if (k) { const f = k.userData.flame; f.scale.y = 1 + Math.sin(t * 12) * .25; k.userData.light.intensity = 7 + Math.sin(t * 9) * 2; } const r = B.meshes.radio; if (r) r.userData.led.material.color.setRGB(.3, .6 + Math.sin(t * 4) * .4, .4); };
  return B;
}
