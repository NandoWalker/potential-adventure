// SINAL DE VOSTOK — incursão: mapa, cronômetro, saídas de extração.
import * as THREE from '../vendor/three.module.min.js';

export const MAPS = {
  lesnoye: {
    n: 'Lesnoye', s: 'aldeia rural', d: 'Aldeia isolada ao pé de um mastro de rádio. Casas de toras, um bloco de concreto, uma torre d\'água e uma nave caída dos Grays. Poucos Grays, saque comum.', time: 900, risk: 'baixo',
    exits: [{ id: 'sul', n: 'Estrada sul', x: 10, z: 40 }, { id: 'leste', n: 'Estrada leste', x: 41, z: 2 }, { id: 'dreno', n: 'Túnel de drenagem', x: -38, z: -14 }],
  },
};
const EXTRACT_S = 3, // provisório: rever na revisão do sistema de extração
   RAD = 3.6;
const mmss = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');

export function createRaid(c) {
  const { scene, save, hgt } = c; const $ = s => document.getElementById(s);
  const R = { active: false, left: 0, exits: [], extractT: 0, inEx: null, map: null, kills0: 0 };
  const meshes = [];
  function build(map) {
    for (const m of meshes) scene.remove(m); meshes.length = 0; R.exits = [];
    for (const e of MAPS[map].exits) {
      const y = hgt(e.x, e.z); const g = new THREE.Group(); g.position.set(e.x, y + .08, e.z);
      const ring = new THREE.Mesh(new THREE.RingGeometry(RAD - .35, RAD, 40), new THREE.MeshBasicMaterial({ color: 0x7be08a, transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false, fog: false })); ring.rotation.x = -Math.PI / 2; g.add(ring);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(RAD * .8, RAD * .8, 14, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x7be08a, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.position.y = 7; g.add(beam);
      const l = new THREE.PointLight(0x7be08a, 10, 14, 2); l.position.y = 1.5; g.add(l); scene.add(g); meshes.push(g); R.exits.push({ ...e, ring, beam, l, g });
    }
  }
  R.start = (map) => {
    R.map = map; R.active = true; R.left = MAPS[map].time; R.extractT = 0; R.inEx = null; R.kills0 = save.kills || 0; build(map);
    const e = R.exits[Math.floor(Math.random() * R.exits.length)]; const d = Math.hypot(e.x, e.z) || 1; const sp = { x: e.x - e.x / d * 6, z: e.z - e.z / d * 6, exit: e.n };
    $('rtimer').style.display = 'block'; $('rexits').style.display = 'block'; return sp;
  };
  R.stop = () => { R.active = false; for (const m of meshes) scene.remove(m); meshes.length = 0; R.exits = []; for (const id of ['rtimer', 'rexits', 'rextract']) $(id).style.display = 'none'; };
  R.update = (dt, px, pz, yaw, t) => {
    if (!R.active) return;
    R.left -= dt; $('rtimer').textContent = mmss(Math.max(0, R.left)); $('rtimer').classList.toggle('low', R.left < 90);
    if (R.left <= 0) return c.onEnd('mia');
    let inEx = null; const sy = Math.sin(yaw), cy = Math.cos(yaw); const lines = [];
    for (const e of R.exits) {
      const dx = e.x - px, dz = e.z - pz, d = Math.hypot(dx, dz); if (d < RAD) inEx = e;
      const fw = -dx * sy - dz * cy, rt = dx * cy - dz * sy, a = Math.atan2(rt, fw), arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
      lines.push(`<div>${arrow} ${e.n}${e.pay ? ` <span class="mut">(${e.pay} ₽)</span>` : ''} <b>${Math.round(d)} m</b></div>`);
      const p = .6 + .4 * Math.sin(t * 3 + e.x); e.ring.material.opacity = .45 + .35 * p; e.beam.material.opacity = .035 + .03 * p;
    }
    $('rexits').innerHTML = '<small>SAÍDAS</small>' + lines.join('');
    R.inEx = inEx; const xe = $('rextract');
    if (inEx) {
      const need = inEx.pay && !inEx.paid ? inEx.pay : 0, have = save.inv['Rublos'] || 0; xe.style.display = 'block';
      if (need && have < need) { xe.innerHTML = `<span class="bad">${inEx.n}: precisa de ${need} ₽</span>`; R.extractT = 0; }
      else { R.extractT += dt; xe.innerHTML = `<i style="width:${Math.min(100, R.extractT / EXTRACT_S * 100)}%"></i><span>Extraindo: ${inEx.n}${need ? ` (−${need} ₽)` : ''}… fique parado na zona</span>`; if (R.extractT >= EXTRACT_S) { if (need) { save.inv['Rublos'] = have - need; } c.onEnd('extract', inEx); } }
    } else { R.extractT = 0; xe.style.display = 'none'; }
  };
  return R;
}
