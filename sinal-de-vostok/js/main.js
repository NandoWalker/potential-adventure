// SINAL DE VOSTOK — etapa 2: mapa, personagem, dia e noite, saque, combate com os cinzentos e combate por parte do corpo.
import * as THREE from 'three';
import { store, clamp, lerp } from './lib.js';
import { buildWorld } from './world.js';
import { Atmos } from './atmos.js';
import { Player } from './player.js';
import { Loot, ITENS, KINDS, NOTAS, gridAdd } from './loot.js';
import { makeInv } from './inv.js';
import { Sound } from './audio.js';
import { GLTFLoader } from './vendor/jsm/loaders/GLTFLoader.js';
import { Combate, ARMAS, CAL } from './combat.js';
import { Aliens } from './aliens.js';
import { PARTES, NOMES } from './corpo.js';
import { Saude } from './saude.js';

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
const saude = new Saude(player, loot, W, atmos); player.saude = combate.saude = saude; player.novaVida();
const START = [10.5, 4.6];
for (const L of W.loot) if (L.kind.startsWith('teste')) { L.grid = loot.teste(+L.kind.slice(5)); L.searched = true; }
const sound = new Sound(); sound.on = store.get('som', true);
const camT = player.pos.clone();

// ---------- entrada ----------
const keys = new Set(); let mouse = null, paused = true, started = false, mouseL = false, mouseR = false;
const aimPt = new THREE.Vector3(), ndc = new THREE.Vector2(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), aim = new THREE.Vector3();
addEventListener('keydown', e => {
  if (e.code === 'Tab') e.preventDefault();
  if (e.repeat) { keys.add(e.code); return; }
  keys.add(e.code);
  if (e.code === 'Escape') { if (!$('#note').hidden) $('#note').hidden = true; else if (INV.menu) INV.closeMenu(); else if (INV.open) fecharInv(); else setPaused(!paused); return; }
  if (paused || player.dead) return;
  if (!$('#note').hidden) { if (e.code === 'KeyF' || e.code === 'Enter') $('#note').hidden = true; return; }
  // com o inventário aberto, só Tab/F fecham (R gira o item arrastado)
  if (INV.open) { if (e.code === 'Tab' || e.code === 'KeyF') fecharInv(); return; }
  if (e.code === 'Space') e.preventDefault();
  switch (e.code) {
    case 'Digit1': combate.sacar('pm'); return;
    case 'Digit2': combate.sacar('akm'); return;
    case 'KeyR': combate.recarregar(); return;
    case 'KeyV': combate.conferir(); return;
    case 'Digit4': case 'Digit5': case 'Digit6': case 'Digit7': { const it = loot.eq['q' + (+e.code.slice(5) - 4)]; if (it) combate.usar(it.k); return; }
    case 'KeyH': combate.usar('bandagem'); return;
  }
  switch (e.code) {
    case 'KeyF': { const L = loot.near(player.pos, player.interior); if (L) { loot.start(L); sound.rustle(); abrirInv(L); } break; }
    case 'Tab': abrirInv(null); break;
    case 'KeyC': player.toggleCrouch(); break;
    case 'KeyL': player.toggleLamp(); sound.click(player.lampOn); seen.lamp = true; break;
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
// inventário em grade (tela cheia): o mundo continua correndo
const INV = makeInv(loot, {
  prot: () => saude.barras(),
  cond: () => PARTES.map(k => { const P = player.corpo[k], f = P.hp / P.max; return `<span class="pt${f <= 0 ? ' z' : f < 0.5 ? ' b' : ''}">${NOMES[k]}<i><s style="width:${f * 100}%"></s></i></span>`; }).join('') + saude.status().filter(([c]) => c !== 'cu').map(([c, t]) => `<span class="${c === 'sg' ? 'sg' : 'wy'}">${t}</span>`).join(' · '),
  change: () => { syncArmas(); renderHud(); },
  use: k => { if (combate.usar(k) && INV.aba !== 'saude') fecharInv(); },
  useOn: (k, parte) => combate.usar(k, parte),
  carregar: (pe, src, g) => combate.carregar(pe, src, g), descarregar: pe => combate.descarregar(pe), conferirPente: pe => combate.conferirPente(pe), acao: () => player.acao,
  podeUsar: (k, parte) => ITENS[k] && ITENS[k].med ? saude.podeUsar(k, parte) : 'Isso não é remédio.',
  saude: () => { const a = player.acao && player.acao.tipo === 'usar' ? player.acao : null; return saude.painel(a && { txt: `${(USO[a.item] || 'tomando…').replace('…', '')} — ${ITENS[a.item].n}${a.parte ? ' · ' + NOMES[a.parte].toLowerCase() : ''}`, k: 1 - a.t / a.total }); },
  read: n => { $('#nt').textContent = NOTAS[n]; $('#note').hidden = false; },
  drop: (f, detach) => { detach(); largar(f.it); return true; },
  sound: ok => { if (ok) sound.click(false); },
  toast: m => toast(m),
});
$('#inv-x').addEventListener('click', fecharInv);
function abrirInv(L) { mouseL = mouseR = false; INV.show(L); seen.loot = true; }
function fecharInv() { INV.hide(); loot.close(); syncArmas(); renderHud(); }
// largar no chão: junta num monte perto dos pés
function largar(it) {
  let L = W.loot.find(l => l.kind === 'chao' && !l.vazio && l.inside === player.interior && Math.hypot(l.x - player.pos.x, l.z - player.pos.z) < 1.2);
  if (!L || gridAdd(L.grid, it)) loot.pile('chao', player.pos, player.interior, [it]);   // o que não coube vai num monte novo
}
// as armas equipadas no inventário são as que o personagem pode sacar
function syncArmas() {
  player.armas.pm = loot.eq.sec ? loot.eq.sec.a : null; player.armas.akm = loot.eq.prim ? loot.eq.prim.a : null;
  if (player.slot && !player.armas[player.slot]) { player.slot = null; player.acao = null; }
  player.carga = loot.band();
}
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
  const u = cam.userData;
  if (!paused && !INV.open) u.azT += ((keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0)) * 1.9 * dt;   // segurar Q/E gira o mundo
  u.az = lerp(u.az, u.azT, Math.min(1, dt * 9));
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

// ---------- combate: eventos, morte ----------
const dist = (x, z) => Math.hypot(x - player.pos.x, z - player.pos.z);
combate.onEvent = (tp, d) => {
  if (tp === 'tiro') { sound.tiro(d.id); aliens.ouvir(d.x, d.z, d.r); }
  else if (tp === 'seco') sound.seco();
  else if (tp === 'trava') sound.trava();
  else if (tp === 'recarga') sound.recarga(ARMAS[d].recarga);
  else if (tp === 'destravar') sound.recarga(1.1);
  else if (tp === 'acerto') { sound.acerto(d.cab); if (d.cab) toast('Na cabeça.'); }
  else if (tp === 'aviso') toast(d);
  else if (tp === 'pente') toast('Pente: ' + d + '.');
  else if (tp === 'inv') INV.render();
  else if (tp === 'larga') { largar(d); sound.click(true); }
  else if (tp === 'saque') sound.click(false);
  renderHud();
};
aliens.onEvent = (tp, al) => {
  const dd = dist(al.pos.x, al.pos.z);
  if (tp === 'psi') { const pp = 1 - saude.psiProt(); player.dano(6 * pp, false, 'cab'); player.psi = Math.max(player.psi, pp); sound.alien('psi', dd); sound.dor(); }
  else if (tp === 'golpe') {
    // o golpe cai no tórax ou num braço; capacete/colete absorvem e se desgastam; o que passa pode abrir sangramento (forte em ~30%)
    const r = Math.random(), parte = r < 0.6 ? 'tor' : r < 0.8 ? 'be' : 'bd', d0 = 16 * aliens.forca(al), d = saude.absorver(parte, d0);
    const sg = Math.random() < 0.45 * (d / d0) ? (Math.random() < 0.3 ? 'forte' : true) : false;
    player.dano(d, sg, parte); sound.alien('golpe', dd); sound.dor();
    if (sg === 'forte') toast('Sangramento forte! Garrote ou gaze.', 'mau'); else if (sg) toast('Você está sangrando. [H] enfaixa.', 'mau');
  }
  else if (tp === 'morte') { sound.alien('morte', dd); W.loot.push({ id: W.loot.length, kind: 'corpo', x: al.pos.x, z: al.pos.z, y: al.pos.y, inside: al.interior, searched: false, items: null }); }
  else sound.alien(tp, dd);
  renderHud();
};
const ACAO = { recarga: 'trocando o pente…', destravar: 'destravando…', conferir: 'conferindo o pente…', carregar: 'carregando o pente…', descarregar: 'descarregando o pente…', conferirp: 'conferindo o pente…' };
const USO = { bandagem: 'enfaixando…', atadura: 'enfaixando…', iodo: 'desinfetando…', alcool: 'desinfetando…', garrote: 'apertando o garrote…', garrotemil: 'apertando o garrote…', gaze: 'tamponando…', talamad: 'imobilizando…', talaalu: 'imobilizando…', kitcir: 'operando…', kitvet: 'operando…', sutura: 'suturando…', enfermaria: 'tratando…', esparadrapo: 'tratando…', ai2: 'abrindo o AI-2…' };
function renderHud() {
  const hp = Math.max(0, player.hp), hb = $('#hbar'); hb.style.width = hp + '%'; hb.classList.toggle('baixa', hp < 30);
  const st = saude.status().map(([c, t]) => `<span class="${c}">${t}</span>`); if (player.tontura()) st.push('<span class="ps">tontura</span>'); if (player.psi > 0.2) st.push('<span class="ps">atordoado</span>'); if (player.cura > 0.5) st.push('<span class="cu">recuperando</span>');
  const sh = st.join(''); if ($('#stat').innerHTML !== sh) $('#stat').innerHTML = sh;
  const a = player.slot && player.armas[player.slot];
  $('#anome').textContent = player.slot ? ARMAS[player.slot].n : 'Desarmado';
  const pe = $('#apente'); pe.classList.toggle('trav', !!(a && a.travada));
  pe.textContent = !a ? (player.armas.akm ? '[1] pistola · [2] AKM' : '[1] saca a pistola') : a.travada ? 'travada — [R]' : a.pente ? `pente: ${a.pente.sabe === '?' ? 'não conferido' : a.pente.sabe}` : 'sem pente — [R]';
  $('#ares').textContent = a ? (n => `${n ? n + (n > 1 ? ' pentes prontos' : ' pente pronto') : 'nenhum pente pronto'} · ${combate.soltas(ARMAS[player.slot].cal)} balas ${CAL[ARMAS[player.slot].cal]} soltas`)(combate.prontos(player.slot).length) : '';
  $('#peso').textContent = `Carga ${kg(loot.weight())} / ${loot.cap} kg${['', ' · pesado', ' · sobrecarregado', ' · crítico'][player.carga]}`;
  document.body.classList.toggle('armado', !!player.slot && !paused);
}
let beat = 0, mortoT = 0, sdT = 0;
function morte(dt) {
  if (!player.dead) { mortoT = 0; return; }
  mortoT += dt;
  if (mortoT > 2.4 && $('#morte').hidden) {
    $('#morte').hidden = false;
    // o que carregava fica no chão, num monte que dá para revistar depois
    fecharInv(); const items = loot.dump();
    if (items.length) loot.pile('restos', player.pos, player.interior, items);
    syncArmas();
  }
}
$('#bvolta').addEventListener('click', () => {
  $('#morte').hidden = true; player.novaVida(); loot.kit(); syncArmas(); player.pos.set(START[0], W.height(...START), START[1]); camT.copy(player.pos); aliens.reset(); renderHud(); cv.focus();
});

// ---------- dicas ----------
const seen = { move: false, loot: false, lamp: false, arma: false };
let hintT = 0;
function hints() {
  const out = [];
  if (!seen.move) out.push('<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> para andar · mouse para virar</span>');
  if (seen.move && !player.slot && !seen.arma) out.push('<span><kbd>1</kbd> saca a pistola · botão direito mira · esquerdo atira</span>');
  if (player.slot) seen.arma = true;
  if (atmos.night > 0.6 && !player.lampOn && !seen.lamp) out.push('<span><kbd>L</kbd> liga a lanterna</span>');
  if (!seen.loot && started) out.push('<span>Procure armários, caixotes e porta-malas. <kbd>F</kbd> vasculha · <kbd>Tab</kbd> inventário</span>');
  const h = out.join(''); if ($('#hint').innerHTML !== h) $('#hint').innerHTML = h;
}

// ---------- laço ----------
const clock = new THREE.Clock(); let t = 0, hudT = 0, saveT = 0, lastLoot = null;
function surface() { if (player.interior >= 0) return 'madeira'; return W.zonaAt(player.pos.x, player.pos.z) === 'Estrada de Vostok' ? 'asfalto' : 'terra'; }
player.onZerou = p => toast(p === 'pe' || p === 'pd' ? 'Perna fraturada — uma tala ajuda a andar.' : 'Braço inutilizado — a mira treme.', 'mau');
player.onStep = (run, quiet) => { sound.step(run, surface(), quiet); aliens.ouvir(player.pos.x, player.pos.z, (run ? 9 : quiet ? 1.5 : 4) * (player.carga >= 1 ? 1.25 : 1) * saude.ruido()); };
function frame() {
  const dt = Math.min(0.05, clock.getDelta()); t += dt;
  const sdt = paused ? 0 : dt;
  if (!paused) {
    const k = c => keys.has(c);
    const inp = { f: (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0), r: (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0), run: k('ShiftLeft') || k('ShiftRight'), aim: null };
    if (inp.f || inp.r) seen.move = true;
    if (mouse) { ndc.set(mouse[0] / innerWidth * 2 - 1, -(mouse[1] / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam); plane.constant = -(player.pos.y + 1); if (ray.ray.intersectPlane(plane, aim)) inp.aim = aim; }
    if (player.dead || INV.open) { inp.f = inp.r = 0; inp.run = false; }
    inp.mira = mouseR && !INV.open; inp.fogo = mouseL && !INV.open; inp.aimPt = inp.aim;
    // o cursor sobre um cinzento mira a parte do corpo que está embaixo dele (cabeça, tórax, braço, perna)
    let parteMira = null;
    if (mouse && player.slot) { const h = aliens.raio(ray.ray.origin, ray.ray.direction, 1000); if (h) { inp.aimPt = aimPt.copy(ray.ray.direction).multiplyScalar(h.t + 0.04).add(ray.ray.origin); parteMira = NOMES[h.p]; } }
    if (inp.fogo && player.slot && !inp.mira) inp.mira = true;   // atirar sem mirar: levanta a arma e atira (pior)
    player.busy = loot.open ? 1 : 0; player.target = loot.open;
    if (sdt > 0) combate.update(sdt, inp);
    player.update(sdt, inp, cam, t);
    if (sdt > 0) saude.update(sdt, { aviso: m => toast(m, 'mau'), correndo: player.speed > 3.6 });
    if (INV.open && INV.aba === 'saude') { sdT -= dt; if (sdT < 0) { sdT = 0.3; INV.renderSaude(); } }
    sound.setSurdo(saude.tem('surdo'));
    aliens.update(sdt, player, atmos.night);
    morte(dt);
    if (sdt > 0 && player.hp < 30 && !player.dead) { beat -= sdt; if (beat < 0) { beat = 0.85; sound.coracao(); } }
    { const L0 = loot.open, h0 = L0 ? loot.hiddenLeft(L0) : 0;
      if (loot.update(sdt, player.pos, player.carga >= 3 ? 0.6 : 1)) { if (L0 && !loot.open) INV.hide(); else { INV.render(); if (loot.hiddenLeft(L0) < h0) sound.rustle(); } } }
    if (loot.open && loot.timer > 0) { if (loot.timer > tmax || lastLoot !== loot.open) tmax = loot.timer; const b = $('#inv-busca'); if (b) b.style.width = `${(1 - loot.timer / tmax) * 100}%`; }
    lastLoot = loot.open;
    const near = INV.open ? null : loot.near(player.pos, player.interior);
    if (player.acao) { const a = player.acao; prompt(player.pos, `<b>${ACAO[a.tipo] || USO[a.item] || (ITENS[a.item] && ITENS[a.item].med ? 'tomando…' : 'comendo…')}</b>`, 1 - a.t / a.total); }
    else prompt(player.dead ? null : near, near ? `<b>${near.searched ? 'abrir' : 'vasculhar'}</b> ${KINDS[near.kind].n}` : '', 0);
    player.ring.material.opacity = near ? 0.35 : 0;
    // mira: o círculo mostra a dispersão real
    const mi = $('#mira'), arm = !!player.slot && !player.dead && !!mouse && !INV.open;
    mi.hidden = !arm;
    if (arm) { const def = ARMAS[player.slot], firme = clamp(player.mirando / 0.6, 0, 1), mov = clamp(player.speed / 2, 0, 1.6);
      const sp = combate.disp(def);
      const dd = inp.aim ? Math.hypot(inp.aim.x - player.pos.x, inp.aim.z - player.pos.z) : 5, r = clamp(Math.tan(sp) * dd / (2 * zoom / innerHeight), 5, 160);
      mi.style.width = mi.style.height = (r * 2) + 'px'; mi.style.margin = `${-r}px 0 0 ${-r}px`; mi.style.transform = `translate(${mouse[0]}px, ${mouse[1]}px)`; mi.classList.toggle('mirando', firme > 0.95); if ((mi.dataset.parte || null) !== parteMira) { if (parteMira) mi.dataset.parte = parteMira; else delete mi.dataset.parte; } }
    $('#dano').style.opacity = Math.min(1, player.flashDano * 0.9 + (player.hp < 30 && !player.dead ? 0.25 + 0.12 * Math.sin(t * 5) : 0));
    document.body.classList.toggle('psi', player.psi > 0.2);
  } else { prompt(null); $('#mira').hidden = true; }
  atmos.update(dt, player.pos, cam, zoom, paused ? 0 : (keys.has('KeyT') ? 40 : 1));
  updateCamera(dt); occlusion(dt);
  hudT -= dt;
  if (hudT < 0) {
    hudT = 0.2;
    $('#hora').textContent = atmos.clock(); $('#dia').textContent = `Dia ${atmos.day}`; $('#tempo').textContent = atmos.label;
    $('#zona').textContent = player.interior >= 0 ? interiorName() : W.zonaAt(player.pos.x, player.pos.z);
    hints(); syncArmas(); renderHud();
    sound.update({ wind: W.windS.value, rain: atmos.mix[1], indoor: player.interior >= 0 ? 1 : 0, crashDist: Math.hypot(player.pos.x - W.crash.x, player.pos.z - W.crash.z), signal: atmos.signalNow || 0 });
  }
  saveT -= dt; if (saveT < 0) { saveT = 5; store.set('hora', +atmos.hour.toFixed(3)); store.set('tempo', atmos.weather); store.set('dia', atmos.day); store.set('zoom', +zoomT.toFixed(2)); }
  renderer.render(scene, cam);
  requestAnimationFrame(frame);
}
function interiorName() { const z = W.zonaAt(player.pos.x, player.pos.z); return z === 'Loja «Produtos»' ? 'Loja «Produtos»' : z === 'Colcoz «Zarya»' ? 'Galpão do colcoz' : 'Isbá abandonada'; }

resize(); updateCamera(1); atmos.update(0.016, player.pos, cam, zoom, 0);
renderer.compile(scene, cam);
syncArmas();
$('#load').textContent = `Pronto. Qualidade ${QN[qk].toLowerCase()}.`; $('#bplay').disabled = false;
requestAnimationFrame(frame);

// para testes e depuração
window.SV = { W, atmos, player, loot, combate, aliens, INV, cam, scene, renderer, setHour: h => { atmos.hour = h; }, tp: (x, z) => { player.pos.set(x, W.height(x, z), z); camT.copy(player.pos); }, weather: w => { atmos.setWeather(w); atmos.mix = { limpo: [0, 0, 0], nublado: [1, 0, 0.2], chuva: [1, 1, 0.45], neblina: [0.6, 0, 1] }[w].slice(); atmos.wet = w === 'chuva' ? 1 : 0; }, start: () => $('#bplay').click(), get zoom() { return zoomT; }, set zoom(v) { zoomT = zoom = v; } };
