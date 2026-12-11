// SINAL DE VOSTOK — etapa 1: mapa, câmera isométrica, personagem, dia e noite, saque.
import * as THREE from 'three';
import { store, clamp, lerp } from './lib.js';
import { buildWorld } from './world.js';
import { Atmos } from './atmos.js';
import { Player } from './player.js';
import { Loot, ITENS, KINDS, NOTAS } from './loot.js';
import { Sound } from './audio.js';

window.SV_OK = true;
const $ = s => document.querySelector(s);
const QUAL = {
  alta: { pr: 2, shadow: 2048, grass: 1, trees: 1, rain: 1600, aa: true },
  media: { pr: 1.25, shadow: 1536, grass: 0.6, trees: 0.85, rain: 1100, aa: true },
  baixa: { pr: 1, shadow: 1024, grass: 0.3, trees: 0.65, rain: 600, aa: false },
};
const QN = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };
let qk = store.get('qualidade', 'alta'); if (!QUAL[qk]) qk = 'alta';
const q = QUAL[qk];

function fail(msg) { window.SV_OK = false; window.SV_ERR = msg; $('#failmsg').textContent = msg; $('#fail').style.display = 'grid'; }

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: q.aa, powerPreference: 'high-performance' });
} catch (e) { fail('Este navegador não abriu o WebGL. O jogo precisa de WebGL 2 (Chrome, Edge ou Firefox atualizados, com aceleração de hardware).'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q.pr));
renderer.shadowMap.enabled = q.shadow > 0; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;

const scene = new THREE.Scene();
const W = buildWorld(scene, q);
const atmos = new Atmos(scene, renderer, W, q, store.get('hora', 16.6));
atmos.setWeather(store.get('tempo', 'nublado')); atmos.mix = [1, 0, 0.2];
atmos.day = store.get('dia', 1);

const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 500);
cam.userData = { az: Math.PI / 4, azT: Math.PI / 4, dist: 120, el: 0.62 };
let zoom = clamp(store.get('zoom', 9), 6, 20), zoomT = zoom;
const player = new Player(scene, W, q);
const loot = new Loot(W);
const sound = new Sound(); sound.on = store.get('som', true);
const camT = player.pos.clone();

// ---------- entrada ----------
const keys = new Set(); let mouse = null, paused = true, started = false;
const ndc = new THREE.Vector2(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), aim = new THREE.Vector3();
addEventListener('keydown', e => {
  if (e.code === 'Tab') e.preventDefault();
  if (e.repeat) { keys.add(e.code); return; }
  keys.add(e.code);
  if (e.code === 'Escape') { if (!$('#note').hidden) $('#note').hidden = true; else if (!$('#inv').hidden) toggleInv(false); else if (loot.open) { loot.close(); renderLoot(); } else setPaused(!paused); return; }
  if (paused) return;
  if (!$('#note').hidden) { if (e.code === 'KeyE' || e.code === 'Enter') $('#note').hidden = true; return; }
  switch (e.code) {
    case 'KeyE': if (loot.open) loot.close(); else { const L = loot.near(player.pos, player.interior); if (L) { loot.start(L); sound.rustle(); } } renderLoot(); break;
    case 'KeyF': if (loot.open) takeAll(); break;
    case 'Tab': toggleInv(); break;
    case 'KeyL': player.toggleLamp(); sound.click(player.lampOn); seen.lamp = true; break;
    case 'KeyZ': cam.userData.azT += Math.PI / 2; break;
    case 'KeyX': cam.userData.azT -= Math.PI / 2; break;
    case 'KeyP': atmos.cycleWeather(); toast('Tempo: ' + atmos.label); break;
  }
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
const cv = $('#c');
cv.addEventListener('pointermove', e => { mouse = [e.clientX, e.clientY]; });
cv.addEventListener('pointerleave', () => { mouse = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); zoomT = clamp(zoomT * (e.deltaY > 0 ? 1.1 : 1 / 1.1), 6, 20); }, { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());

// ---------- interface ----------
function toast(msg, cls = '') { const d = document.createElement('div'); d.textContent = msg; if (cls) d.className = cls; $('#toast').appendChild(d); setTimeout(() => d.remove(), 2600); while ($('#toast').children.length > 4) $('#toast').firstChild.remove(); }
const kg = v => v.toFixed(1).replace('.', ',');
let tmax = 1;
function renderLoot() {
  const L = loot.open, el = $('#loot');
  if (!L) { el.hidden = true; return; }
  el.hidden = false; $('#lt').textContent = KINDS[L.kind].n;
  $('#ls').textContent = loot.timer > 0 ? 'vasculhando…' : L.items.length ? `${L.items.length} ${L.items.length > 1 ? 'itens' : 'item'}` : 'vazio';
  const ul = $('#ll'); ul.innerHTML = '';
  L.items.forEach((it, i) => {
    if (i >= L.shown) return;
    const d = ITENS[it.id], li = document.createElement('li'); li.dataset.i = i;
    li.innerHTML = `<span></span><small>${kg(d.p)} kg</small>`; li.firstChild.textContent = d.n; if (d.raro) li.className = 'raro'; if (d.nota) li.className = 'nota';
    ul.appendChild(li);
  });
  if (loot.timer > 0) { const li = document.createElement('li'); li.className = 'unk'; li.textContent = 'procurando…'; ul.appendChild(li); }
  else if (!L.items.length) { const li = document.createElement('li'); li.className = 'unk'; li.textContent = 'Nada de útil.'; ul.appendChild(li); }
  $('#lall').disabled = !L.shown;
}
$('#ll').addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (!li) return; result(loot.take(+li.dataset.i)); renderLoot(); renderInv(); });
$('#lall').addEventListener('click', takeAll);
function takeAll() { result(loot.takeAll()); renderLoot(); renderInv(); }
function result(r) { if (r === 'cheia') toast('A mochila não aguenta mais peso.', 'mau'); else { sound.click(r === 'raro'); if (r === 'raro') toast('Isto não é deste mundo.', 'raro'); } }
function toggleInv(v) { const el = $('#inv'); el.hidden = v === undefined ? !el.hidden : !v; renderInv(); }
function renderInv() {
  $('#iw').textContent = `${kg(loot.weight())} / ${loot.cap} kg · ${loot.value()} ₽`;
  $('#peso').textContent = `Mochila ${kg(loot.weight())} / ${loot.cap} kg`;
  if ($('#inv').hidden) return;
  const ul = $('#il'); ul.innerHTML = '';
  if (!loot.inv.length) { ul.innerHTML = '<li class="unk">Vazia.</li>'; return; }
  loot.inv.forEach((it, i) => {
    const d = ITENS[it.id], li = document.createElement('li'); li.dataset.i = i;
    li.innerHTML = `<span></span><small>${kg(d.p * it.n)} kg</small>`; li.firstChild.textContent = d.n + (it.n > 1 ? ` ×${it.n}` : ''); if (d.raro) li.className = 'raro'; if (d.nota) li.className = 'nota';
    ul.appendChild(li);
  });
}
$('#il').addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (!li) return; const it = loot.inv[+li.dataset.i]; if (it && it.nota !== undefined) { $('#nt').textContent = NOTAS[it.nota]; $('#note').hidden = false; } });
$('#il').addEventListener('contextmenu', e => { e.preventDefault(); const li = e.target.closest('li[data-i]'); if (!li) return; loot.drop(+li.dataset.i); renderInv(); });
$('#nclose').addEventListener('click', () => { $('#note').hidden = true; });

function setPaused(v) {
  paused = v; $('#menu').hidden = !v; $('#hud').hidden = v || !started;
  if (v) { $('#bplay').textContent = started ? 'Continuar' : 'Entrar na zona'; keys.clear(); }
  else cv.focus();
}
function labels() { $('#bq').textContent = `Qualidade: ${QN[store.get('qualidade', qk)] || QN[qk]}${store.get('qualidade', qk) !== qk ? ' (ao recarregar)' : ''}`; $('#bs').textContent = `Som: ${sound.on ? 'ligado' : 'desligado'}`; }
$('#bplay').addEventListener('click', () => { started = true; sound.init(); setPaused(false); });
$('#bq').addEventListener('click', () => { const o = ['alta', 'media', 'baixa'], c = store.get('qualidade', qk); store.set('qualidade', o[(o.indexOf(c) + 1) % 3]); labels(); });
$('#bs').addEventListener('click', () => { sound.setOn(!sound.on); store.set('som', sound.on); labels(); });
labels();

// grão de filme
{ const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'), d = x.createImageData(160, 160);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); $('#grain').style.backgroundImage = `url(${c.toDataURL()})`; }

// ---------- câmera, cortes e esmaecimento ----------
// tamanho do canvas só quando a janela muda (redimensionar todo quadro recria o buffer e trava)
function resize() { renderer.setSize(innerWidth, innerHeight, false); frustum(); }
function frustum() {
  const a = innerWidth / innerHeight; cam.left = -zoom * a; cam.right = zoom * a; cam.top = zoom; cam.bottom = -zoom; cam.updateProjectionMatrix();
}
addEventListener('resize', resize);
function updateCamera(dt) {
  const u = cam.userData; u.az = lerp(u.az, u.azT, Math.min(1, dt * 7));
  zoom = lerp(zoom, zoomT, Math.min(1, dt * 8));
  camT.lerp(player.pos, Math.min(1, dt * 6));
  const D = u.dist; cam.position.set(camT.x + Math.cos(u.el) * Math.sin(u.az) * D, camT.y + 1 + Math.sin(u.el) * D, camT.z + Math.cos(u.el) * Math.cos(u.az) * D);
  cam.lookAt(camT.x, camT.y + 1, camT.z); frustum();
}
const fwd = new THREE.Vector3(), o3 = new THREE.Vector3(), hit = new THREE.Vector3();
function occlusion(dt) {
  cam.getWorldDirection(fwd); let any = false;
  for (const O of W.occluders) {
    let t = 1;
    if (!(O.enterable && O.index === player.interior)) for (const hy of [0.4, 1.6]) {
      o3.copy(player.pos).setY(player.pos.y + hy).addScaledVector(fwd, -200); ray.ray.set(o3, fwd);
      if (ray.ray.intersectBox(O.box, hit) && hit.distanceTo(o3) < 199.6) { t = 0.16; any = true; break; }
    }
    const nop = lerp(O.op, t, Math.min(1, dt * 8));
    if (Math.abs(nop - O.op) > 0.002 || (t === 1 && O.op !== 1 && nop > 0.995)) {
      O.op = nop > 0.995 ? 1 : nop;
      for (const m of O.mats) { m.depthWrite = O.op >= 1; m.opacity = O.op; }
    }
    if (O.enterable) {
      const ct = player.interior === O.index ? (O.cutTo || 0.3) : 1; O.cut = lerp(O.cut, ct, Math.min(1, dt * 9)); if (Math.abs(O.cut - ct) < 0.003) O.cut = ct;
      O.walls.scale.y = O.cut; O.roof.visible = O.cut > 0.97;
    }
  }
  player.setXray(any || player.interior >= 0 && false);
}

// ---------- dicas ----------
const seen = { move: false, loot: false, lamp: false };
let hintT = 0;
function hints() {
  const out = [];
  if (!seen.move) out.push('<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> para andar · mouse para virar</span>');
  if (atmos.night > 0.6 && !player.lampOn && !seen.lamp) out.push('<span><kbd>L</kbd> liga a lanterna</span>');
  if (!seen.loot && loot.inv.length === 0 && started) out.push('<span>Procure armários, caixotes e porta-malas. <kbd>E</kbd> vasculha.</span>');
  const h = out.join(''); if ($('#hint').innerHTML !== h) $('#hint').innerHTML = h;
}

// ---------- laço ----------
const clock = new THREE.Clock(); let t = 0, hudT = 0, saveT = 0, lastLoot = null;
function surface() { if (player.interior >= 0) return 'madeira'; return W.zonaAt(player.pos.x, player.pos.z) === 'Estrada de Vostok' ? 'asfalto' : 'terra'; }
player.onStep = run => sound.step(run, surface());
function frame() {
  const dt = Math.min(0.05, clock.getDelta()); t += dt;
  if (!paused) {
    const k = c => keys.has(c);
    const inp = { f: (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0), r: (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0), run: k('ShiftLeft') || k('ShiftRight'), aim: null };
    if (inp.f || inp.r) seen.move = true;
    if (mouse) { ndc.set(mouse[0] / innerWidth * 2 - 1, -(mouse[1] / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam); plane.constant = -(player.pos.y + 1); if (ray.ray.intersectPlane(plane, aim)) inp.aim = aim; }
    player.busy = loot.searching ? 1 : 0;
    player.update(dt, inp, cam, t);
    if (loot.update(dt, player.pos)) { renderLoot(); if (loot.open) sound.rustle(); }
    if (loot.open && loot.timer > 0) { if (loot.timer > tmax || lastLoot !== loot.open) tmax = loot.timer; $('#lb').style.width = `${(1 - loot.timer / tmax) * 100}%`; } else $('#lb').style.width = loot.open ? '100%' : '0';
    lastLoot = loot.open; if (loot.open) seen.loot = true;
    const near = loot.open ? null : loot.near(player.pos, player.interior);
    const pr = $('#prompt'); if (near) { pr.hidden = false; const tx = `${near.searched ? 'Abrir' : 'Vasculhar'}: ${KINDS[near.kind].n.toLowerCase()}`; if (pr.lastChild.textContent !== tx) pr.lastChild.textContent = tx; } else pr.hidden = true;
    player.ring.material.opacity = near ? 0.5 : 0;
  } else $('#prompt').hidden = true;
  atmos.update(dt, player.pos, cam, zoom, paused ? 0 : (keys.has('KeyT') ? 40 : 1));
  updateCamera(dt); occlusion(dt);
  hudT -= dt;
  if (hudT < 0) {
    hudT = 0.2;
    $('#hora').textContent = atmos.clock(); $('#dia').textContent = `Dia ${atmos.day}`; $('#tempo').textContent = atmos.label;
    $('#zona').textContent = player.interior >= 0 ? interiorName() : W.zonaAt(player.pos.x, player.pos.z);
    hints();
    sound.update({ wind: W.windS.value, rain: atmos.mix[1], indoor: player.interior >= 0 ? 1 : 0, crashDist: Math.hypot(player.pos.x - W.crash.x, player.pos.z - W.crash.z), signal: atmos.signalNow || 0 });
  }
  saveT -= dt; if (saveT < 0) { saveT = 5; store.set('hora', +atmos.hour.toFixed(3)); store.set('tempo', atmos.weather); store.set('dia', atmos.day); store.set('zoom', +zoomT.toFixed(2)); }
  renderer.render(scene, cam);
  requestAnimationFrame(frame);
}
function interiorName() { const z = W.zonaAt(player.pos.x, player.pos.z); return z === 'Loja «Produtos»' ? 'Loja «Produtos»' : z === 'Colcoz «Zarya»' ? 'Galpão do colcoz' : 'Isbá abandonada'; }

resize(); updateCamera(1); atmos.update(0.016, player.pos, cam, zoom, 0);
renderer.compile(scene, cam);
renderInv();
$('#load').textContent = `Pronto. Qualidade ${QN[qk].toLowerCase()}.`; $('#bplay').disabled = false;
requestAnimationFrame(frame);

// para testes e depuração
window.SV = { W, atmos, player, loot, cam, scene, renderer, setHour: h => { atmos.hour = h; }, tp: (x, z) => { player.pos.set(x, W.height(x, z), z); camT.copy(player.pos); }, weather: w => { atmos.setWeather(w); atmos.mix = { limpo: [0, 0, 0], nublado: [1, 0, 0.2], chuva: [1, 1, 0.45], neblina: [0.6, 0, 1] }[w].slice(); atmos.wet = w === 'chuva' ? 1 : 0; }, start: () => $('#bplay').click(), get zoom() { return zoomT; }, set zoom(v) { zoomT = zoom = v; } };
