// SINAL DE VOSTOK — etapa 1: mapa pequeno, personagem, câmera isométrica, dia e noite, saque.
import * as THREE from '../vendor/three.module.min.js';
import { buildWorld, hgt, rng, LIMIT } from './world.js';
import { buildAtmos, periodo } from './atmos.js';
import { createCombat } from './combat.js';
import { createBase } from './base.js';

const PFX = 'sinal-de-vostok.';
const KEY = PFX + 'save', KEY_MUTE = PFX + 'mute';
const $ = s => document.querySelector(s);
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const save = {}; Object.assign(save, load()); save.opened = save.opened || {}; save.inv = save.inv || {}; if (typeof save.hour !== 'number') save.hour = 16.6;
save.t = save.t || 0;
if (!save.start2) { save.start2 = 1; save.inv['Cartuchos 7,62'] = (save.inv['Cartuchos 7,62'] || 0) + 16; save.inv['Ataduras'] = (save.inv['Ataduras'] || 0) + 2; }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };

// ---------- renderizador ----------
const canvas = $('#c'); const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 1, 600);
const atm = buildAtmos(scene, renderer);
const world = buildWorld(scene, save);

// ---------- personagem ----------
const player = new THREE.Group(); scene.add(player);
const body = new THREE.Group(); player.add(body);
const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .9, flatShading: true }, o));
const jacket = mat(0x5a5f3c), pants = mat(0x2f3338), skin = mat(0xb58f78), hat = mat(0x3a2f27), boot = mat(0x1d1a17), pack = mat(0x4b4432);
const part = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const torso = part(new THREE.BoxGeometry(.62, .72, .38), jacket, 0, 1.18, 0); body.add(torso);
const head = part(new THREE.IcosahedronGeometry(.24, 0), skin, 0, 1.78, 0); body.add(head);
const ushanka = part(new THREE.CylinderGeometry(.27, .29, .2, 7), hat, 0, 1.93, 0); body.add(ushanka); body.add(part(new THREE.BoxGeometry(.5, .08, .1), hat, 0, 1.8, .26));
body.add(part(new THREE.BoxGeometry(.5, .6, .26), pack, 0, 1.2, -.3));
function limb(x, y, w, h, m) { const g = new THREE.Group(); g.position.set(x, y, 0); g.add(part(new THREE.BoxGeometry(w, h, w), m, 0, -h / 2, 0)); body.add(g); return g; }
const legL = limb(-.16, .82, .22, .82, pants), legR = limb(.16, .82, .22, .82, pants), armL = limb(-.39, 1.5, .17, .66, jacket), armR = limb(.39, 1.5, .17, .66, jacket);
legL.add(part(new THREE.BoxGeometry(.24, .14, .36), boot, 0, -.84, .05)); legR.add(part(new THREE.BoxGeometry(.24, .14, .36), boot, 0, -.84, .05));
const flash = new THREE.SpotLight(0xfff0cf, 0, 34, .5, .65, 1.6); flash.position.set(0, 1.5, .3); const ft = new THREE.Object3D(); ft.position.set(0, 1.0, 8); body.add(flash, ft); flash.target = ft;
let ang = 0.6, walkT = 0;
player.position.set(3.2, 0, 7.4);

// ---------- entrada ----------
const keys = {}; const mouse = { x: 0, y: 0 };
let camYaw = Math.PI / 4, camDist = 50, camDistT = 50, dragging = false, dragMoved = 0, lastX = 0;
let started = false, paused = false, moveTarget = null, autoOpen = null, flashMan = null;
addEventListener('keydown', e => {
  if (!started) return; const k = e.code; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
  if (keys[k]) return; keys[k] = true;
  if (k === 'KeyF') interact(); if (k === 'KeyR') combat.startReload(); if (k === 'Digit1') combat.swap('pistol'); if (k === 'Digit2') combat.swap('shotgun'); if (k === 'KeyB') combat.bandage(); if (k === 'Space') combat.toggleTactical(); if (k === 'KeyT') { flashMan = !(flashMan ?? atm.env.night > .45); toast(flashMan ? 'Lanterna ligada' : 'Lanterna desligada'); }
  if (k === 'KeyY') { save.hour = (save.hour + 1) % 24; toast('Hora: ' + fmtHour(save.hour)); } if (k === 'KeyM') setMute(!muted);
  if (k === 'KeyH') $('#help').classList.toggle('hide'); if (k === 'KeyI') $('#inv').classList.toggle('open'); if (k === 'Escape') { if (base.open) base.close(); else togglePause(); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; combat.release(); });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => { if (!started || paused) return; dragging = e.button === 2 || e.button === 1; dragMoved = 0; lastX = e.clientX; if (e.button === 0) combat.click(); canvas.setPointerCapture(e.pointerId); });
window.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; if (dragging) { camYaw -= (e.clientX - lastX) * .006; lastX = e.clientX; } });
canvas.addEventListener('pointerup', e => { dragging = false; if (e.button === 0) combat.release(); });
canvas.addEventListener('wheel', e => { e.preventDefault(); camDistT = Math.max(24, Math.min(80, camDistT + Math.sign(e.deltaY) * 3)); }, { passive: false });
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1.1 ? 40 : 30; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------- colisão ----------
function collide(p, pr) {
  for (const c of world.colliders) {
    if (c.t === 'c') { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + pr; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } }
    else { const cs = Math.cos(c.rot), sn = Math.sin(c.rot), dx = p.x - c.x, dz = p.z - c.z; const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs; const px = c.hw + pr - Math.abs(lx), pz = c.hd + pr - Math.abs(lz); if (px > 0 && pz > 0) { let nx = lx, nz = lz; if (px < pz) nx = Math.sign(lx || 1) * (c.hw + pr); else nz = Math.sign(lz || 1) * (c.hd + pr); p.x = c.x + nx * cs + nz * sn; p.z = c.z - nx * sn + nz * cs; } }
  }
  const r = Math.hypot(p.x, p.z); if (r > LIMIT) { p.x *= LIMIT / r; p.z *= LIMIT / r; }
}

let speedNow = 0;
const combat = createCombat({ scene, camera, canvas, world, player, save, collide, hgt, log: h => log(h), toast: t => toast(t), burst: (...a) => burst(...a), persist, renderInv: () => renderInv(), mouse, getSpeed: () => speedNow });
const base = createBase({ scene, world, save, hgt, log: h => log(h), persist, renderInv: () => renderInv(), burst: (...a) => burst(...a) });
// ---------- itens e saque ----------
const TABLE = {
  crate: [['Lata de tushonka', 1, 2, 5], ['Chá em lata', 1, 2, 3], ['Pacote de macarrão', 1, 3, 3], ['Maço de fósforos', 1, 3, 4], ['Ataduras', 1, 2, 3], ['Rublos', 40, 220, 4], ['Cigarros', 3, 10, 2], ['Cartuchos 12', 2, 5, 2], ['Tábuas', 2, 5, 6], ['Pano velho', 1, 3, 3]],
  locker: [['Pilhas', 2, 4, 4], ['Cartuchos 7,62', 5, 20, 5], ['Peças de rádio', 1, 3, 4], ['Corda', 1, 2, 3], ['Chapa enferrujada', 1, 2, 2], ['Lanterna a dínamo', 1, 1, 1], ['Rublos', 60, 300, 3]],
  barrel: [['Vodka', 1, 2, 5], ['Óleo de motor', 1, 1, 3], ['Chapa enferrujada', 1, 4, 5], ['Tábuas', 1, 3, 3], ['Rublos', 20, 90, 2]],
  duffel: [['Pano velho', 1, 3, 4], ['Fita cassete', 1, 1, 3], ['Mapa rasgado', 1, 1, 2], ['Ataduras', 1, 2, 3], ['Cigarros', 3, 10, 2], ['Rublos', 100, 400, 3], ['Lata de tushonka', 1, 2, 3], ['Cartuchos 12', 2, 5, 2]],
  car: [['Chapa enferrujada', 1, 3, 3], ['Peças de rádio', 1, 3, 3], ['Cartuchos 7,62', 8, 20, 3], ['Vodka', 1, 1, 2], ['Mapa rasgado', 1, 1, 2], ['Rublos', 150, 500, 3]],
};
function roll(l) {
  const R = rng(l.id * 7919 + 13 + Math.floor(save.t / 24) * 101), tb = TABLE[l.type] || TABLE.crate; const out = []; const n = 2 + Math.floor(R() * 2);
  for (let i = 0; i < n; i++) { const tot = tb.reduce((s, t) => s + t[3], 0); let r = R() * tot, it = tb[0]; for (const t of tb) { r -= t[3]; if (r <= 0) { it = t; break; } } const q = it[1] + Math.floor(R() * (it[2] - it[1] + 1)); const ex = out.find(o => o[0] === it[0]); if (ex) ex[1] += q; else out.push([it[0], q]); }
  if (l.id === 10) out.push(['Fragmento cinzento', 1]); if (l.id === 7 && !save.weapons.shotgun) out.push(['Espingarda', 1], ['Cartuchos 12', 8]); return out;
}
let nearest = null, opening = null;
function interact() { if (base.open) return base.close(); if (!started || paused || opening || combat.dead || combat.tactical) return; if (nearest && !nearest.opened) startOpen(nearest); else if (base.near(player.position.x, player.position.z)) { base.openPanel(); combat.release(); } }
function startOpen(l) { opening = { l, t: 0 }; moveTarget = null; sfx('open'); }
function finishOpen(l) {
  l.opened = true; save.opened[l.id] = save.t; l.marker.visible = false; const items = roll(l); if (items.some(i => i[0] === 'Espingarda')) { save.weapons.shotgun = 1; save.mag.shotgun = 0; log('<b>Nova arma:</b> espingarda (tecla 2)'); }
  for (const [n, q] of items) { save.inv[n] = (save.inv[n] || 0) + q; } persist(); sfx('loot');
  log(`<b>${l.name}</b>: ` + items.map(([n, q]) => (q > 1 ? q + '× ' : '') + n).join(', ')); renderInv();
}
const USE = { 'Lata de tushonka': 10, 'Chá em lata': 5, 'Pacote de macarrão': 4, 'Refeição quente': 30, 'Chá quente': 12 };
function useItem(n) { if (combat.dead) return; if (n === 'Ataduras') return combat.bandage(); const h = USE[n]; if (!h || !(save.inv[n] > 0)) return; if (save.hp >= 100) return toast('Vida cheia'); save.inv[n]--; combat.heal(h); persist(); renderInv(); toast('+' + h + ' de vida'); }
function renderInv() {
  const ks = Object.keys(save.inv).filter(k => save.inv[k] > 0); const rub = save.inv['Rublos'] || 0; $('#invcount').textContent = ks.length ? ks.length + ' tipos · ' + rub + ' ₽' : 'vazia';
  $('#invlist').innerHTML = ks.length ? ks.map(k => `<li class="${USE[k] || k === 'Ataduras' ? 'use' : ''}" data-n="${k}"><span>${k}</span><b>${save.inv[k]}</b></li>`).join('') : '<li class="mut">Nada ainda. Revista os caixotes marcados com um losango.</li>';
}
const logEl = $('#log'); function log(h) { const d = document.createElement('div'); d.className = 'ln'; d.innerHTML = h; logEl.appendChild(d); while (logEl.children.length > 5) logEl.firstChild.remove(); setTimeout(() => d.classList.add('old'), 9000); setTimeout(() => d.remove(), 16000); }
let toastT = 0; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1600); }
const fmtHour = h => { const hh = Math.floor(h), mm = Math.floor((h - hh) * 60); return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };

// ---------- áudio (vento, passos, fogueira) ----------
let AC = null, master = null, windG = null, muted = localStorage.getItem(KEY_MUTE) === '1';
function initAudio() {
  if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = AC.createGain(); master.gain.value = muted ? 0 : .8; master.connect(AC.destination);
  const buf = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate), d = buf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .985 + (Math.random() * 2 - 1) * .1; d[i] = b; }
  const src = AC.createBufferSource(); src.buffer = buf; src.loop = true; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; windG = AC.createGain(); windG.gain.value = .35; src.connect(f); f.connect(windG); windG.connect(master); src.start();
  const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = .07; lg.gain.value = .15; lfo.connect(lg); lg.connect(windG.gain); lfo.start();
  noiseBuf = AC.createBuffer(1, AC.sampleRate * .5, AC.sampleRate); const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
}
let noiseBuf = null;
function burst(freq, dur, vol, type = 'lowpass') { if (!AC || muted) return; const s = AC.createBufferSource(); s.buffer = noiseBuf; const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; const g = AC.createGain(); g.gain.setValueAtTime(vol, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + dur); s.connect(f); f.connect(g); g.connect(master); s.start(); s.stop(AC.currentTime + dur); }
function sfx(k) { if (k === 'step') burst(300 + Math.random() * 120, .1, .22); if (k === 'open') burst(160, .45, .5); if (k === 'loot') { burst(1400, .18, .15, 'bandpass'); setTimeout(() => burst(900, .2, .12, 'bandpass'), 90); } }
function setMute(m) { muted = m; try { localStorage.setItem(KEY_MUTE, m ? '1' : '0'); } catch (e) { } if (master) master.gain.value = m ? 0 : .8; $('#mute').textContent = m ? 'Som: desligado (M)' : 'Som: ligado (M)'; }
setMute(muted); $('#mute').onclick = () => setMute(!muted);

// ---------- pausa / início ----------
function togglePause() { paused = !paused; $('#pause').classList.toggle('on', paused); if (AC) paused ? AC.suspend() : AC.resume(); }
$('#resume').onclick = togglePause;
$('#newgame').onclick = () => { if (!confirm('Apagar o progresso de Sinal de Vostok?')) return; try { Object.keys(localStorage).filter(k => k.startsWith(PFX) && k !== KEY_MUTE).forEach(k => localStorage.removeItem(k)); } catch (e) { } location.reload(); };
$('#start').onclick = () => { started = true; $('#title').classList.add('gone'); initAudio(); if (AC && AC.state === 'suspended') AC.resume(); renderInv(); log('Você chegou a Vostok-12. O rádio do mastro ainda emite o sinal. Há Grays por perto.'); setTimeout(() => $('#help').classList.add('hide'), 14000); };
$('#invlist').addEventListener('click', e => { const li = e.target.closest('li[data-n]'); if (li) useItem(li.dataset.n); });
$('#invbtn').onclick = () => $('#inv').classList.toggle('open');
document.addEventListener('visibilitychange', () => { if (document.hidden && started && !paused) togglePause(); });

// ---------- laço principal ----------
const clock = new THREE.Clock(); let T = 0, tSave = 0, stepAcc = 0; const fwd = new THREE.Vector3(), tmp = new THREE.Vector3(), camTarget = new THREE.Vector3(), camPos = new THREE.Vector3(); camTarget.copy(player.position);
const rayC = new THREE.Ray(), hitB = new THREE.Vector3(), HOUR_PER_SEC = 1 / 22;
function frame() {
  requestAnimationFrame(frame); const rdt = Math.min(clock.getDelta(), .05); let dt = (combat.tactical || base.open) ? 0 : rdt; if (paused) { renderer.render(scene, camera); return; }
  T += dt; if (started) { const dh = dt * HOUR_PER_SEC; save.hour = (save.hour + dh) % 24; save.t += dh; } else camYaw += rdt * .05;
  // movimento
  let ix = 0, iz = 0; if (started && !opening && !combat.dead) { if (keys.KeyW || keys.ArrowUp) iz += 1; if (keys.KeyS || keys.ArrowDown) iz -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; }
  if (keys.KeyQ) camYaw += rdt * 1.4; if (keys.KeyE) camYaw -= rdt * 1.4;
  let mx = 0, mz = 0; const sy = Math.sin(camYaw), cy = Math.cos(camYaw);
  if (ix || iz) { moveTarget = null; autoOpen = null; const l = Math.hypot(ix, iz); ix /= l; iz /= l; mx = -sy * iz + cy * ix; mz = -cy * iz - sy * ix; }
  else if (moveTarget && started && !opening) { const dx = moveTarget.x - player.position.x, dz = moveTarget.z - player.position.z, d = Math.hypot(dx, dz); const stop = autoOpen ? 1.7 : .25; if (d < stop) { moveTarget = null; if (autoOpen) { const l = autoOpen; autoOpen = null; if (!l.opened) startOpen(l); } } else { mx = dx / d; mz = dz / d; } }
  const run = keys.ShiftLeft || keys.ShiftRight, sp = (run ? 7.2 : 4.4) * (mx || mz ? 1 : 0); speedNow += (sp - speedNow) * Math.min(1, dt * 10);
  if (mx || mz) { player.position.x += mx * speedNow * dt; player.position.z += mz * speedNow * dt; }
  if (started && !combat.dead) { let da = combat.aimAng - ang; da = Math.atan2(Math.sin(da), Math.cos(da)); ang += da * Math.min(1, rdt * 16); }
  collide(player.position, .38); player.position.y = hgt(player.position.x, player.position.z); body.rotation.y = ang;
  // animação de caminhada
  const sw = Math.min(1, speedNow / 4.4); walkT += dt * speedNow * 2.1; const s = Math.sin(walkT) * .75 * sw; legL.rotation.x = s; legR.rotation.x = -s; armL.rotation.x = -s * .8; armR.rotation.x = s * .8;
  body.position.y = Math.abs(Math.cos(walkT)) * .05 * sw; torso.rotation.z = Math.sin(walkT) * .04 * sw;
  if (sw > .3) { stepAcc += dt * speedNow; if (stepAcc > 1.6) { stepAcc = 0; sfx('step'); } } else stepAcc = 0;
  // saque
  nearest = null; if (started && !opening) { let bd = 2.6; for (const l of world.loot) { if (l.opened) continue; const d = Math.hypot(l.x - player.position.x, l.z - player.position.z); if (d < bd) { bd = d; nearest = l; } } }
  if (opening) { opening.t += dt; const l = opening.l; l.lid && (l.lid.rotation[l.axis] = l.angle * Math.min(1, opening.t / .9)); if (opening.t >= .9) { const o = opening.l; opening = null; o.cur = o.angle; finishOpen(o); } }
  const pr = $('#prompt'); if (opening) { pr.className = 'on'; pr.innerHTML = '<i style="width:' + Math.min(100, opening.t / .9 * 100) + '%"></i><span>Revistando…</span>'; } else if (nearest) { pr.className = 'on'; pr.innerHTML = '<span><kbd>F</kbd> Revistar · ' + nearest.name + '</span>'; } else if (started && !combat.dead && base.near(player.position.x, player.position.z)) { pr.className = 'on'; pr.innerHTML = '<span><kbd>F</kbd> Acampamento</span>'; } else pr.className = '';
  for (const l of world.loot) if (!l.opened && !l.marker.userData.s) { l.marker.material.color.set(l === nearest ? 0xfff0b0 : 0xd9b25a); l.marker.scale.setScalar(l === nearest ? 1.5 : 1); }
  // câmera
  camDist += (camDistT - camDist) * Math.min(1, rdt * 6); camTarget.lerp(tmp.set(player.position.x, player.position.y + 1, player.position.z), Math.min(1, rdt * 5));
  const pitch = .86; camPos.set(camTarget.x + Math.sin(camYaw) * Math.cos(pitch) * camDist, camTarget.y + Math.sin(pitch) * camDist, camTarget.z + Math.cos(camYaw) * Math.cos(pitch) * camDist);
  camera.position.copy(camPos); camera.lookAt(camTarget); camera.updateMatrixWorld();
  // atmosfera
  atm.update(save.hour, dt, camTarget); const night = atm.env.night; world.night = night; world.update(dt, T, night, atm.env);
  const flashOn = flashMan ?? night > .45; if (flashMan !== null && (flashMan === (night > .45))) flashMan = null;
  flash.intensity += ((flashOn ? 130 : 0) - flash.intensity) * Math.min(1, rdt * 8);
  if (windG) windG.gain.value = .3 + Math.sin(T * .3) * .08 + night * .08;
  // transparência de construções entre a câmera e o personagem
  const head = tmp.set(player.position.x, player.position.y + 1.4, player.position.z); const dist = camera.position.distanceTo(head); rayC.origin.copy(camera.position); rayC.direction.subVectors(head, camera.position).normalize();
  for (const f of world.facades) {
    const b = f.box.clone(); b.max.y += 1; const inside = b.containsPoint(player.position); const h = rayC.intersectBox(b, hitB); const tgt = (h && hitB.distanceTo(camera.position) < dist - .5 && !inside) ? .18 : 1;
    const nf = f.f + (tgt - f.f) * Math.min(1, rdt * 9); if (Math.abs(nf - f.f) > .002) { f.f = nf; for (const m of f.list) { const tr = nf < .99; if (m.transparent !== tr && !m.isMeshBasicMaterial) { m.transparent = tr; m.needsUpdate = true; } m.opacity = nf; m.depthWrite = nf > .5; } }
  }
  combat.update(dt, rdt, T); base.update(T); base.radar(rdt, player.position.x, player.position.z, camYaw, combat.enemies, world.loot);
  for (const l of world.loot) if (l.opened && save.t - (save.opened[l.id] || 0) >= 24) { l.opened = false; delete save.opened[l.id]; l.cur = 0; if (l.lid) l.lid.rotation[l.axis] = 0; l.marker.visible = true; log('<span style="color:#9be8d4">Algo novo apareceu em ' + l.name + '.</span>'); }
  // HUD
  const clk = $('#clock'); clk.textContent = fmtHour(save.hour) + ' · ' + periodo(save.hour);
  tSave += dt; if (tSave > 8 && started) { tSave = 0; persist(); }
  renderer.render(scene, camera);
}
renderInv(); frame(); persist();
addEventListener('pagehide', persist);
window.__vostok = { base, combat, player, world, save, atm, camera, scene, renderer, setHour: h => { save.hour = h; }, start: () => $('#start').click(), THREE };
