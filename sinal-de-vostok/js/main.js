// SINAL DE VOSTOK — etapa 2: mapa, personagem, dia e noite, saque, combate com os cinzentos e pausa tática.
import * as THREE from 'three';
import { store, clamp, lerp } from './lib.js';
import { buildWorld } from './world.js';
import { Atmos } from './atmos.js';
import { Player } from './player.js';
import { Loot, ITENS, KINDS, NOTAS } from './loot.js';
import { Sound } from './audio.js';
import { icon } from './icons.js';
import { GLTFLoader } from './vendor/jsm/loaders/GLTFLoader.js';
import { Combate, ARMAS, CAL, blockT } from './combat.js';
import { Aliens } from './aliens.js';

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
$('#load').textContent = 'Carregando personagem…';
let gltf, galien;
try { [gltf, galien] = await Promise.all([new GLTFLoader().loadAsync('models/personagem.glb'), new GLTFLoader().loadAsync('models/cinzento.glb')]); }
catch (e) { fail('Não foi possível carregar os modelos (pasta models/).'); throw e; }
const player = new Player(scene, W, q, gltf);
const loot = new Loot(W);
const combate = new Combate(scene, W, player, loot);
const aliens = new Aliens(scene, W, galien, gltf.animations); combate.aliens = aliens;
const START = [10.5, 4.6];
const sound = new Sound(); sound.on = store.get('som', true);
const camT = player.pos.clone();

// ---------- entrada ----------
const keys = new Set(); let mouse = null, paused = true, started = false, tatico = false, mouseL = false, mouseR = false;
const ndc = new THREE.Vector2(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), aim = new THREE.Vector3();
addEventListener('keydown', e => {
  if (e.code === 'Tab') e.preventDefault();
  if (e.repeat) { keys.add(e.code); return; }
  keys.add(e.code);
  if (e.code === 'Escape') { if (!$('#note').hidden) $('#note').hidden = true; else if (!$('#inv').hidden) toggleInv(false); else if (loot.open) { loot.close(); renderLoot(); } else setPaused(!paused); return; }
  if (paused || player.dead) return;
  if (!$('#note').hidden) { if (e.code === 'KeyE' || e.code === 'Enter') $('#note').hidden = true; return; }
  if (e.code === 'Space') { e.preventDefault(); setTatico(!tatico); return; }
  // na pausa tática, as ações viram ordens que correm quando o tempo volta
  const ordem = o => { combate.ordem.push(o); renderOrdens(); };
  switch (e.code) {
    case 'Digit1': if (tatico) ordem({ tipo: 'sacar', id: 'pm' }); else combate.sacar('pm'); return;
    case 'Digit2': if (tatico) ordem({ tipo: 'sacar', id: 'akm' }); else combate.sacar('akm'); return;
    case 'KeyR': if (tatico) ordem({ tipo: 'recarga' }); else combate.recarregar(); return;
    case 'KeyV': if (!tatico) combate.conferir(); return;
    case 'KeyH': if (tatico) ordem({ tipo: 'usar', item: 'bandagem' }); else combate.usar('bandagem'); return;
  }
  if (tatico) return;
  switch (e.code) {
    case 'KeyE': if (loot.open) loot.close(); else { const L = loot.near(player.pos, player.interior); if (L) { loot.start(L); sound.rustle(); } } renderLoot(); break;
    case 'KeyF': if (loot.open) takeAll(); break;
    case 'Tab': toggleInv(); break;
    case 'KeyC': player.toggleCrouch(); break;
    case 'KeyL': player.toggleLamp(); sound.click(player.lampOn); seen.lamp = true; break;
    case 'KeyZ': cam.userData.azT += Math.PI / 2; break;
    case 'KeyX': cam.userData.azT -= Math.PI / 2; break;
    case 'KeyP': atmos.cycleWeather(); toast('Tempo: ' + atmos.label); break;
  }
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); mouseL = mouseR = false; });
const cv = $('#c');
cv.addEventListener('pointermove', e => { mouse = [e.clientX, e.clientY]; });
// mousedown/mouseup por botão: com um botão já apertado, o segundo não gera pointerdown
cv.addEventListener('mousedown', e => {
  if (paused || player.dead) return;
  if (tatico && e.button === 0) { escolherAlvo(e.clientX, e.clientY); return; }
  if (e.button === 0) mouseL = true; if (e.button === 2) mouseR = true;
});
addEventListener('mouseup', e => { if (e.button === 0) mouseL = false; if (e.button === 2) mouseR = false; });
cv.addEventListener('pointerleave', () => { mouse = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); zoomT = clamp(zoomT * (e.deltaY > 0 ? 1.1 : 1 / 1.1), 6, 20); }, { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());

// ---------- interface ----------
function toast(msg, cls = '') { const d = document.createElement('div'); d.textContent = msg; if (cls) d.className = cls; $('#toast').appendChild(d); setTimeout(() => d.remove(), 2600); while ($('#toast').children.length > 4) $('#toast').firstChild.remove(); }
const kg = v => v.toFixed(1).replace('.', ',');
let tmax = 1;
const seenRows = new WeakSet();
const sub = d => d.raro ? 'não é deste mundo' : d.nota ? 'papel dobrado' : '';
function row(it, i, cls = '') {
  const d = ITENS[it.id], li = document.createElement('li'); li.dataset.i = i;
  li.innerHTML = `<i class="ic">${icon(it.id)}</i><span class="nm"></span><small>${kg(d.p * (it.n || 1))} kg</small>`;
  li.querySelector('.nm').textContent = d.n + (it.n > 1 ? ` ×${it.n}` : '');
  li.className = [cls, d.raro ? 'raro' : '', d.nota ? 'nota' : ''].join(' ').trim(); if (sub(d)) li.title = sub(d);
  return li;
}
function renderLoot() {
  const L = loot.open, el = $('#loot');
  if (!L) { el.hidden = true; panelAt = null; return; }
  if (el.hidden) { el.hidden = false; panelAt = null; }
  $('#lt').textContent = KINDS[L.kind].n; $('#ln').textContent = `ОСМОТР · ${String(L.id + 1).padStart(3, '0')}`;
  $('#ls').textContent = loot.timer > 0 ? 'vasculhando…' : L.items.length ? `${L.items.length} ${L.items.length > 1 ? 'itens' : 'item'}` : 'vazio';
  const ul = $('#ll'); ul.innerHTML = '';
  L.items.forEach((it, i) => {
    if (i >= L.shown) return;
    const fresh = !seenRows.has(it); seenRows.add(it);
    ul.appendChild(row(it, i, fresh ? 'new' : ''));
  });
  if (loot.timer > 0) { const li = document.createElement('li'); li.className = 'unk busca'; li.innerHTML = '<i class="ic"></i><span class="nm"></span>'; ul.appendChild(li); }
  else if (!L.items.length) { const li = document.createElement('li'); li.className = 'unk'; li.innerHTML = '<i class="ic"></i><span class="nm">Nada de útil.</span>'; ul.appendChild(li); }
  $('#lall').disabled = !L.shown;
}
// pegar: a linha desliza para fora antes de sumir
$('#ll').addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (!li || li.classList.contains('out')) return; li.classList.add('out'); setTimeout(() => { result(loot.take(+li.dataset.i)); renderLoot(); renderInv(); }, 140); });
$('#lall').addEventListener('click', takeAll);
function takeAll() { const rows = $('#ll').querySelectorAll('li[data-i]'); rows.forEach((li, k) => { li.style.transitionDelay = `${k * 30}ms`; li.classList.add('out'); }); setTimeout(() => { result(loot.takeAll()); renderLoot(); renderInv(); }, rows.length ? 140 + rows.length * 30 : 0); }
function result(r) { if (r === 'cheia') toast('A mochila não aguenta mais peso.', 'mau'); else { sound.click(r === 'raro'); if (r === 'raro') toast('Isto não é deste mundo.', 'raro'); } }
function toggleInv(v) { const el = $('#inv'); el.hidden = v === undefined ? !el.hidden : !v; renderInv(); }
function renderInv() {
  const w = loot.weight();
  $('#iw').textContent = `${kg(w)} / ${loot.cap} kg · ${loot.value()} ₽`;
  $('#peso').textContent = `Mochila ${kg(w)} / ${loot.cap} kg`;
  if ($('#inv').hidden) return;
  $('#icap').style.width = `${Math.min(100, w / loot.cap * 100)}%`; $('#inv .cap').classList.toggle('cheia', w > loot.cap * 0.9);
  const g = $('#il'); g.innerHTML = '';
  loot.inv.forEach((it, i) => {
    const d = ITENS[it.id], t = document.createElement('div'); t.dataset.i = i;
    t.className = 'tile' + (d.raro ? ' raro' : '') + (d.nota ? ' nota' : ''); t.innerHTML = icon(it.id) + (it.n > 1 ? `<b>${it.n}</b>` : '');
    g.appendChild(t);
  });
  for (let k = loot.inv.length; k < Math.max(15, Math.ceil(loot.inv.length / 5) * 5); k++) { const t = document.createElement('div'); t.className = 'tile vazio'; g.appendChild(t); }
  $('#idet').innerHTML = loot.inv.length ? 'Passe o mouse num item.' : 'Vazia.';
}
$('#il').addEventListener('pointerover', e => { const t = e.target.closest('[data-i]'); if (!t) return; const it = loot.inv[+t.dataset.i]; if (!it) return; const d = ITENS[it.id];
  const USA = { bandagem: 'estanca sangramento', iodo: 'cura devagar', tushonka: 'comer', kasha: 'comer', racao: 'comer', pao: 'comer' };
  $('#idet').innerHTML = `<b></b>${kg(d.p * it.n)} kg${d.v ? ` · ≈ ${d.v * it.n} ₽` : ''}${d.nota ? ' · clique para ler' : ''}${USA[it.id] ? ' · clique: ' + USA[it.id] : ''}${CAL[it.id] ? ` · ${it.n * (it.id === 'm918' ? 16 : 20)} balas` : ''}${sub(d) && !d.nota ? ' · ' + sub(d) : ''}`; $('#idet b').textContent = d.n + (it.n > 1 ? ` ×${it.n}` : ''); });
$('#il').addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (!li) return; const it = loot.inv[+li.dataset.i]; if (!it) return;
  if (it.nota !== undefined) { $('#nt').textContent = NOTAS[it.nota]; $('#note').hidden = false; }
  else if (tatico) { combate.ordem.push({ tipo: 'usar', item: it.id }); renderOrdens(); }
  else combate.usar(it.id); });
$('#il').addEventListener('contextmenu', e => { e.preventDefault(); const li = e.target.closest('[data-i]'); if (!li) return; loot.drop(+li.dataset.i); renderInv(); });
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
  // antecipa um pouco para onde o personagem anda
  look.set(player.vel.x * 0.32, 0, player.vel.z * 0.32); lookS.lerp(look, 1 - Math.exp(-2.5 * dt));
  camT.lerp(tmpT.copy(player.pos).add(lookS), 1 - Math.exp(-5 * dt));
  const D = u.dist; cam.position.set(camT.x + Math.cos(u.el) * Math.sin(u.az) * D, camT.y + 1 + Math.sin(u.el) * D, camT.z + Math.cos(u.el) * Math.cos(u.az) * D);
  cam.lookAt(camT.x, camT.y + 1, camT.z); frustum();
  // prende a câmera à grade de pixels da tela: sem deslocamento sub-pixel, bordas e sombras não "fervem" ao andar
  cam.updateMatrixWorld(); const px = 2 * zoom / renderer.domElement.height;
  cr.setFromMatrixColumn(cam.matrixWorld, 0); cu.setFromMatrixColumn(cam.matrixWorld, 1);
  const a = cam.position.dot(cr), b = cam.position.dot(cu);
  cam.position.addScaledVector(cr, Math.round(a / px) * px - a).addScaledVector(cu, Math.round(b / px) * px - b);
}
const cr = new THREE.Vector3(), cu = new THREE.Vector3();
const look = new THREE.Vector3(), lookS = new THREE.Vector3(), tmpT = new THREE.Vector3();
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

// ---------- interface presa ao mundo ----------
const sp3 = new THREE.Vector3();
function toScreen(L, up) { sp3.set(L.x, L.y + up, L.z).project(cam); return [(sp3.x + 1) / 2 * innerWidth, (1 - sp3.y) / 2 * innerHeight]; }
let promptHtml = '';
function prompt(L, html, prog = 0) {
  const pr = $('#prompt');
  if (!L) { pr.classList.add('off'); return; }
  pr.classList.remove('off');
  if (html !== promptHtml) { promptHtml = html; pr.lastChild.innerHTML = html; }
  const [x, y] = toScreen(L, 1.25);
  pr.style.transform = `translate(${Math.round(x - 16)}px, ${Math.round(y - 15)}px)`;
  $('#pring').style.strokeDashoffset = (94.25 * (1 - prog)).toFixed(1);
}
let panelAt = null;
function anchorPanel(L, dt) {
  const el = $('#loot'), w = el.offsetWidth, h = el.offsetHeight, [x, y] = toScreen(L, 0.8);
  let tx = x + 70; if (tx + w > innerWidth - 12) tx = x - 70 - w;
  tx = clamp(tx, 12, innerWidth - w - 12); const ty = clamp(y - h * 0.45, 12, innerHeight - h - 12);
  if (!panelAt) panelAt = [tx, ty]; else { const k = 1 - Math.exp(-10 * dt); panelAt[0] += (tx - panelAt[0]) * k; panelAt[1] += (ty - panelAt[1]) * k; }
  el.style.transform = `translate(${Math.round(panelAt[0])}px, ${Math.round(panelAt[1])}px)`;
}

// ---------- combate: eventos, pausa tática, morte ----------
const dist = (x, z) => Math.hypot(x - player.pos.x, z - player.pos.z);
loot.onTake = (it, check) => {
  if (it.id !== 'akm' || player.armas.akm) return false;
  if (!check) { player.armas.akm = { mag: 12 + Math.floor(Math.random() * 18), travada: false, desgaste: 0.35, sabe: '?' }; toast('AKM no ombro. [2] empunha.', 'raro'); renderHud(); }
  return true;
};
combate.onEvent = (tp, d) => {
  if (tp === 'tiro') { sound.tiro(d.id); aliens.ouvir(d.x, d.z, d.r); }
  else if (tp === 'seco') sound.seco();
  else if (tp === 'trava') sound.trava();
  else if (tp === 'recarga') sound.recarga(ARMAS[d].recarga);
  else if (tp === 'destravar') sound.recarga(1.1);
  else if (tp === 'acerto') { sound.acerto(d.cab); if (d.cab) toast('Na cabeça.'); }
  else if (tp === 'aviso') toast(d);
  else if (tp === 'pente') toast('Pente: ' + d + '.');
  else if (tp === 'inv') renderInv();
  else if (tp === 'saque') sound.click(false);
  renderHud();
};
aliens.onEvent = (tp, al) => {
  const dd = dist(al.pos.x, al.pos.z);
  if (tp === 'psi') { player.dano(9, false); player.psi = 1; sound.alien('psi', dd); sound.dor(); }
  else if (tp === 'golpe') { const sg = Math.random() < 0.45; player.dano(16, sg); sound.alien('golpe', dd); sound.dor(); if (sg) toast('Você está sangrando. [H] enfaixa.', 'mau'); }
  else if (tp === 'morte') { sound.alien('morte', dd); W.loot.push({ id: W.loot.length, kind: 'corpo', x: al.pos.x, z: al.pos.z, y: al.pos.y, inside: al.interior, searched: false, items: null }); }
  else sound.alien(tp, dd);
  renderHud();
};
function setTatico(v) {
  tatico = v; document.body.classList.toggle('tatico', v); $('#tatico').hidden = !v; mouseL = mouseR = false;
  if (!v) $('#marcas').innerHTML = ''; renderOrdens();
}
function visiveis() { return aliens.list.filter(al => !al.dead && dist(al.pos.x, al.pos.z) < 32 && blockT(W, player.pos.x, player.pos.z, al.pos.x, al.pos.z) > 0.999); }
function chance(al) {
  const def = player.slot ? ARMAS[player.slot] : ARMAS.pm, d = dist(al.pos.x, al.pos.z), sp = def.disp * (player.crouch ? 0.7 : 1) * (1 + player.psi * 2);
  return Math.round(clamp(0.68 / Math.max(0.01, d * sp * 1.6), 0.04, 0.95) * 100);
}
function escolherAlvo(x, y) {
  let best = null, bd = 46;
  for (const al of visiveis()) { const [sx, sy] = toScreen(al.pos, 1.0); const d = Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; best = al; } }
  if (!best) return;
  // arma que estará na mão quando a ordem chegar (contando as ordens de sacar já na fila)
  let arma = player.slot; for (const o of combate.ordem) if (o.tipo === 'sacar') arma = o.id;
  if (!arma) { arma = player.armas.akm ? 'akm' : 'pm'; combate.ordem.push({ tipo: 'sacar', id: arma }); }
  const n = arma === 'akm' ? 3 : 1, last = combate.ordem[combate.ordem.length - 1];
  if (last && last.tipo === 'tiro' && last.alvo === best) last.n += n;
  else combate.ordem.push({ tipo: 'tiro', alvo: best, n });
  renderOrdens();
}
function renderOrdens() {
  const ol = $('#ordens'); ol.innerHTML = '';
  for (const o of combate.ordem) { const li = document.createElement('li');
    li.textContent = o.tipo === 'tiro' ? `Atirar ×${o.n} no cinzento (${Math.round(dist(o.alvo.pos.x, o.alvo.pos.z))} m)` : o.tipo === 'recarga' ? 'Recarregar / destravar' : o.tipo === 'usar' ? `Usar: ${ITENS[o.item].n.toLowerCase()}` : `Empunhar ${o.id === 'akm' ? 'o AKM' : 'a pistola'}`;
    ol.appendChild(li); }
}
function marcas() {
  const box = $('#marcas'), vs = visiveis(); while (box.children.length < vs.length) { const d = document.createElement('div'); d.className = 'marca'; box.appendChild(d); }
  [...box.children].forEach((d, i) => { const al = vs[i]; if (!al) { d.hidden = true; return; } d.hidden = false;
    const [x, y] = toScreen(al.pos, 1.75); d.style.left = x + 'px'; d.style.top = y + 'px';
    const alvo = combate.ordem.some(o => o.alvo === al); d.classList.toggle('alvo', alvo);
    d.textContent = `${Math.round(dist(al.pos.x, al.pos.z))} m · ${chance(al)}%${al.estado === 'cacar' ? ' · caçando' : al.estado === 'investigar' ? ' · desconfiado' : ''}`; });
}
const ACAO = { recarga: 'recarregando…', destravar: 'destravando…', conferir: 'conferindo o pente…' };
const USO = { bandagem: 'enfaixando…', iodo: 'desinfetando…' };
function renderHud() {
  const hp = Math.max(0, player.hp), hb = $('#hbar'); hb.style.width = hp + '%'; hb.classList.toggle('baixa', hp < 30);
  const st = []; if (player.sangra) st.push(`<span class="sg">sangrando${player.sangra > 1 ? ' ×' + player.sangra : ''}</span>`); if (player.psi > 0.2) st.push('<span class="ps">atordoado</span>'); if (player.cura > 0.5) st.push('<span class="cu">recuperando</span>');
  const sh = st.join(''); if ($('#stat').innerHTML !== sh) $('#stat').innerHTML = sh;
  const a = player.slot && player.armas[player.slot];
  $('#anome').textContent = player.slot ? ARMAS[player.slot].n : 'Desarmado';
  const pe = $('#apente'); pe.classList.toggle('trav', !!(a && a.travada));
  pe.textContent = !a ? (player.armas.akm ? '[1] pistola · [2] AKM' : '[1] saca a pistola') : a.travada ? 'travada — [R]' : `pente: ${a.sabe || '?'}`;
  $('#ares').textContent = a ? `${combate.reserva(ARMAS[player.slot].cal)} balas ${CAL[ARMAS[player.slot].cal]} na mochila` : '';
  document.body.classList.toggle('armado', !!player.slot && !paused);
}
let beat = 0, mortoT = 0;
function morte(dt) {
  if (!player.dead) { mortoT = 0; return; }
  mortoT += dt;
  if (mortoT > 2.4 && $('#morte').hidden) {
    $('#morte').hidden = false; setTatico(false); combate.ordem.length = 0;
    // o que carregava fica no chão, num monte que dá para revistar depois
    const items = loot.inv.flatMap(it => it.nota !== undefined ? [{ id: it.id, nota: it.nota }] : Array.from({ length: it.n }, () => ({ id: it.id })));
    if (player.armas.akm) items.push({ id: 'akm' });
    if (items.length) W.loot.push({ id: W.loot.length, kind: 'restos', x: player.pos.x, z: player.pos.z, y: player.pos.y, inside: player.interior, searched: false, items, shown: 0 });
    loot.inv = []; loot.close(); renderLoot(); renderInv();
  }
}
$('#bvolta').addEventListener('click', () => {
  $('#morte').hidden = true; player.novaVida(); player.pos.set(START[0], W.height(...START), START[1]); camT.copy(player.pos); aliens.reset(); renderHud(); cv.focus();
});

// ---------- dicas ----------
const seen = { move: false, loot: false, lamp: false, arma: false };
let hintT = 0;
function hints() {
  const out = [];
  if (!seen.move) out.push('<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> para andar · mouse para virar</span>');
  if (seen.move && !player.slot && !seen.arma) out.push('<span><kbd>1</kbd> saca a pistola · botão direito mira · <kbd>Espaço</kbd> pausa tática</span>');
  if (player.slot) seen.arma = true;
  if (atmos.night > 0.6 && !player.lampOn && !seen.lamp) out.push('<span><kbd>L</kbd> liga a lanterna</span>');
  if (!seen.loot && loot.inv.length === 0 && started) out.push('<span>Procure armários, caixotes e porta-malas. <kbd>E</kbd> vasculha.</span>');
  const h = out.join(''); if ($('#hint').innerHTML !== h) $('#hint').innerHTML = h;
}

// ---------- laço ----------
const clock = new THREE.Clock(); let t = 0, hudT = 0, saveT = 0, lastLoot = null;
function surface() { if (player.interior >= 0) return 'madeira'; return W.zonaAt(player.pos.x, player.pos.z) === 'Estrada de Vostok' ? 'asfalto' : 'terra'; }
player.onStep = (run, quiet) => { sound.step(run, surface(), quiet); aliens.ouvir(player.pos.x, player.pos.z, run ? 9 : quiet ? 1.5 : 4); };
function frame() {
  const dt = Math.min(0.05, clock.getDelta()); t += dt;
  const sdt = paused || tatico ? 0 : dt;   // pausa tática: o mundo para, a câmera não
  if (!paused) {
    const k = c => keys.has(c);
    const inp = { f: (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0), r: (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0), run: k('ShiftLeft') || k('ShiftRight'), aim: null };
    if (inp.f || inp.r) seen.move = true;
    if (mouse) { ndc.set(mouse[0] / innerWidth * 2 - 1, -(mouse[1] / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam); plane.constant = -(player.pos.y + 1); if (ray.ray.intersectPlane(plane, aim)) inp.aim = aim; }
    if (tatico || player.dead) { inp.f = inp.r = 0; inp.run = false; }
    inp.mira = mouseR && !tatico; inp.fogo = mouseL && !tatico && !loot.open; inp.aimPt = inp.aim;
    if (inp.fogo && player.slot && !inp.mira) inp.mira = true;   // atirar sem mirar: levanta a arma e atira (pior)
    player.busy = loot.searching ? 1 : 0; player.target = loot.open;
    if (sdt > 0) { const n0 = combate.ordem.length; combate.update(sdt, inp); if (n0 !== combate.ordem.length) renderOrdens(); }
    player.update(sdt, inp, cam, t);
    aliens.update(sdt, player, atmos.night);
    morte(dt);
    if (sdt > 0 && player.hp < 30 && !player.dead) { beat -= sdt; if (beat < 0) { beat = 0.85; sound.coracao(); } }
    if (loot.update(sdt, player.pos)) { renderLoot(); if (loot.open) sound.rustle(); }
    let prog = 0;
    if (loot.open && loot.timer > 0) { if (loot.timer > tmax || lastLoot !== loot.open) tmax = loot.timer; prog = 1 - loot.timer / tmax; } else if (loot.open) prog = 1;
    $('#lb').style.width = `${prog * 100}%`;
    lastLoot = loot.open; if (loot.open) seen.loot = true;
    const near = loot.open ? null : loot.near(player.pos, player.interior);
    const tgt = near || (loot.open && loot.timer > 0 ? loot.open : null);
    if (player.acao) { const a = player.acao; prompt(player.pos, `<b>${ACAO[a.tipo] || USO[a.item] || 'comendo…'}</b>`, 1 - a.t / a.total); }
    else prompt(player.dead ? null : tgt, near ? `<b>${near.searched ? 'abrir' : 'vasculhar'}</b> ${KINDS[near.kind].n}` : '<b>vasculhando…</b>', near ? 0 : prog);
    if (loot.open) anchorPanel(loot.open, dt);
    player.ring.material.opacity = near ? 0.35 : 0;
    // mira: o círculo mostra a dispersão real
    const mi = $('#mira'), arm = !!player.slot && !tatico && !player.dead && !!mouse;
    mi.hidden = !arm;
    if (arm) { const def = ARMAS[player.slot], firme = clamp(player.mirando / 0.6, 0, 1), mov = clamp(player.speed / 2, 0, 1.6);
      const sp = def.disp * (1 + mov * 1.4) * (player.crouch ? 0.7 : 1) * lerp(2.2, 1, firme) * (1 + player.recuo * 6) * (1 + player.psi * 2);
      const dd = inp.aim ? Math.hypot(inp.aim.x - player.pos.x, inp.aim.z - player.pos.z) : 5, r = clamp(Math.tan(sp) * dd / (2 * zoom / innerHeight), 5, 160);
      mi.style.width = mi.style.height = (r * 2) + 'px'; mi.style.margin = `${-r}px 0 0 ${-r}px`; mi.style.transform = `translate(${mouse[0]}px, ${mouse[1]}px)`; mi.classList.toggle('mirando', firme > 0.95); }
    if (tatico) marcas();
    $('#dano').style.opacity = Math.min(1, player.flashDano * 0.9 + (player.hp < 30 && !player.dead ? 0.25 + 0.12 * Math.sin(t * 5) : 0));
    document.body.classList.toggle('psi', player.psi > 0.2);
  } else { prompt(null); $('#mira').hidden = true; }
  atmos.update(dt, player.pos, cam, zoom, paused || tatico ? 0 : (keys.has('KeyT') ? 40 : 1));
  updateCamera(dt); occlusion(dt);
  hudT -= dt;
  if (hudT < 0) {
    hudT = 0.2;
    $('#hora').textContent = atmos.clock(); $('#dia').textContent = `Dia ${atmos.day}`; $('#tempo').textContent = atmos.label;
    $('#zona').textContent = player.interior >= 0 ? interiorName() : W.zonaAt(player.pos.x, player.pos.z);
    hints(); renderHud();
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
window.SV = { W, atmos, player, loot, combate, aliens, tatico: v => setTatico(v), cam, scene, renderer, setHour: h => { atmos.hour = h; }, tp: (x, z) => { player.pos.set(x, W.height(x, z), z); camT.copy(player.pos); }, weather: w => { atmos.setWeather(w); atmos.mix = { limpo: [0, 0, 0], nublado: [1, 0, 0.2], chuva: [1, 1, 0.45], neblina: [0.6, 0, 1] }[w].slice(); atmos.wet = w === 'chuva' ? 1 : 0; }, start: () => $('#bplay').click(), get zoom() { return zoomT; }, set zoom(v) { zoomT = zoom = v; } };
