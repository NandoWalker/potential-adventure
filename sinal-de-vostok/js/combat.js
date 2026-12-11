// SINAL DE VOSTOK — etapa 2: armas, Grays (IA), vida, pausa tática.
import * as THREE from '../vendor/three.module.min.js';

export const WEAPONS = {
  pistol: { name: 'Pistola', ammo: 'Cartuchos 7,62', mag: 8, dmg: 24, pellets: 1, spread: .025, cd: .36, range: 42, reload: 1.0, noise: 38, eff: 24 },
  shotgun: { name: 'Espingarda', ammo: 'Cartuchos 12', mag: 4, dmg: 10, pellets: 6, spread: .11, cd: .95, range: 18, reload: 1.9, noise: 46, eff: 9 },
};
const KINDS = {
  drone: { name: 'Gray', hp: 60, speed: 4.8, wander: 1.3, sight: 18, melee: true, dmg: 12 },
  atirador: { name: 'Gray atirador', hp: 45, speed: 3.4, wander: 1.1, sight: 20, melee: false, dmg: 9 },
};
const SPAWNS = [['drone', -26, 10], ['atirador', -34, 24], ['drone', 27, -27], ['atirador', 34, -14], ['drone', -14, 33]];
const rnd = (a, b) => a + Math.random() * (b - a);
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export function createCombat(c) {
  const { scene, camera, canvas, world, player, save } = c;
  const S = { tactical: false, fireDown: false, enemies: [], bolts: [], dead: false, aimAng: 0, aimPt: new THREE.Vector3(), hasAim: false };
  save.hp ??= 100; save.wi ??= 'pistol'; save.weapons ??= { pistol: 1, shotgun: 0 }; save.mag ??= { pistol: 8, shotgun: 0 }; save.kills ??= 0;
  let cd = 0, reload = 0, healing = 0, bleed = false, hurtT = 0, queue = [], flashT = 0;

  // ---------- colisão de tiros ----------
  function segHit(ax, az, bx, bz, solidOnly = true) {
    let best = 1; const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz; if (L2 < 1e-6) return 1;
    for (const o of world.colliders) {
      if (o.low) continue;
      if (o.t === 'c') { const fx = ax - o.x, fz = az - o.z; const a = L2, b = 2 * (fx * dx + fz * dz), cc = fx * fx + fz * fz - o.r * o.r; const D = b * b - 4 * a * cc; if (D >= 0) { const t = (-b - Math.sqrt(D)) / (2 * a); if (t >= 0 && t < best) best = t; } }
      else { const cs = Math.cos(o.rot), sn = Math.sin(o.rot); const lax = (ax - o.x) * cs - (az - o.z) * sn, laz = (ax - o.x) * sn + (az - o.z) * cs, ldx = dx * cs - dz * sn, ldz = dx * sn + dz * cs; let t0 = 0, t1 = 1, ok = true; for (const [p, d, h] of [[lax, ldx, o.hw], [laz, ldz, o.hd]]) { if (Math.abs(d) < 1e-8) { if (Math.abs(p) > h) ok = false; } else { let a = (-h - p) / d, b = (h - p) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); } } if (ok && t0 <= t1 && t0 < best && t1 >= 0) best = Math.max(0, t0); }
    }
    return best;
  }
  const los = (ax, az, bx, bz) => segHit(ax, az, bx, bz) >= .999;

  // ---------- efeitos ----------
  const tracers = []; for (let i = 0; i < 14; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0, fog: false })); l.frustumCulled = false; scene.add(l); tracers.push({ l, t: 0 }); }
  let ti = 0; function tracer(x1, y1, z1, x2, y2, z2, col = 0xffe2a0) { const t = tracers[ti++ % tracers.length]; const p = t.l.geometry.attributes.position; p.setXYZ(0, x1, y1, z1); p.setXYZ(1, x2, y2, z2); p.needsUpdate = true; t.l.material.color.set(col); t.t = .09; }
  const muzzle = new THREE.PointLight(0xffa850, 0, 16, 2); scene.add(muzzle);
  const sparks = []; const sparkMat = new THREE.MeshBasicMaterial({ color: 0x9be8c8 }); for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.TetrahedronGeometry(.07), sparkMat); m.visible = false; scene.add(m); sparks.push({ m, t: 0, v: new THREE.Vector3() }); }
  let si = 0; function spark(x, y, z, n = 3) { for (let k = 0; k < n; k++) { const s = sparks[si++ % sparks.length]; s.m.position.set(x, y, z); s.v.set(rnd(-2, 2), rnd(1, 3), rnd(-2, 2)); s.t = .35; s.m.visible = true; } }
  const splatGeo = new THREE.CircleGeometry(1, 9), splatMat = new THREE.MeshBasicMaterial({ color: 0x0c1410, transparent: true, opacity: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); const splats = [];
  function splat(x, z, s) { const m = new THREE.Mesh(splatGeo, splatMat); m.rotation.x = -Math.PI / 2; m.position.set(x, c.hgt(x, z) + .03, z); m.scale.set(s, s * rnd(.7, 1.2), 1); m.rotation.z = rnd(0, 6); scene.add(m); splats.push(m); if (splats.length > 40) scene.remove(splats.shift()); }
  const reticle = new THREE.Mesh(new THREE.RingGeometry(.28, .36, 20), new THREE.MeshBasicMaterial({ color: 0xe8e0c0, transparent: true, opacity: .8, depthTest: false, side: THREE.DoubleSide, fog: false })); reticle.rotation.x = -Math.PI / 2; reticle.renderOrder = 20; scene.add(reticle);
  const aimLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthTest: false, fog: false })); aimLine.renderOrder = 20; aimLine.frustumCulled = false; aimLine.visible = false; scene.add(aimLine);
  const rangeRing = new THREE.Mesh(new THREE.RingGeometry(.985, 1, 64), new THREE.MeshBasicMaterial({ color: 0xd6ae5c, transparent: true, opacity: .55, depthTest: false, side: THREE.DoubleSide, fog: false })); rangeRing.rotation.x = -Math.PI / 2; rangeRing.renderOrder = 19; rangeRing.visible = false; scene.add(rangeRing);
  const qMarks = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(.3, .45, 16), new THREE.MeshBasicMaterial({ color: 0xff8a50, transparent: true, opacity: .9, depthTest: false, side: THREE.DoubleSide, fog: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 21; m.visible = false; scene.add(m); qMarks.push(m); }

  // ---------- Grays ----------
  function mkGray(kind) {
    const g = new THREE.Group(), k = kind === 'atirador'; const sk = new THREE.MeshStandardMaterial({ color: k ? 0x7f8a8c : 0x939c9a, roughness: .7, flatShading: true, emissive: 0x000000 }); const eye = new THREE.MeshBasicMaterial({ color: 0x050607 });
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
    const body = new THREE.Group(); g.add(body);
    const tor = add(new THREE.BoxGeometry(.5, .9, .3), sk, 0, 1.25, 0); body.add(tor); 
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(.32, 0), sk); head.scale.set(.95, 1.35, .9); head.position.set(0, 2.0, .02); head.castShadow = true; body.add(head);
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.1, 6, 4), eye); e.scale.set(1, 1.5, .5); e.position.set(sx * .13, 2.0, .26); e.rotation.z = sx * .5; body.add(e); }
    const limb = (x, y, h, w) => { const p = new THREE.Group(); p.position.set(x, y, 0); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), sk); m.position.y = -h / 2; m.castShadow = true; p.add(m); body.add(p); return p; };
    const armL = limb(-.34, 1.62, 1.05, .1), armR = limb(.34, 1.62, 1.05, .1), legL = limb(-.14, .85, .85, .13), legR = limb(.14, .85, .85, .13);
    let glow = null; if (k) { glow = new THREE.Mesh(new THREE.OctahedronGeometry(.14), new THREE.MeshBasicMaterial({ color: 0x8fe8d0, fog: false })); glow.position.set(0, -1.1, .1); armR.add(glow); const lt = new THREE.PointLight(0x78e0c4, 6, 8, 2); glow.add(lt); }
    // barra de vida
    const bg = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x0a0c0b, depthTest: false })), fl = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xc8503c, depthTest: false })); bg.scale.set(1.1, .12, 1); fl.scale.set(1.04, .07, 1); bg.position.y = fl.position.y = 2.7; bg.renderOrder = 30; fl.renderOrder = 31; bg.visible = fl.visible = false; g.add(bg, fl);
    // aviso de percepção (tático)
    const ring = new THREE.Mesh(new THREE.RingGeometry(.985, 1, 64), new THREE.MeshBasicMaterial({ color: 0xe8c36a, transparent: true, opacity: .5, depthTest: false, side: THREE.DoubleSide, fog: false })); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 18; ring.visible = false; scene.add(ring);
    const cone = new THREE.Mesh(new THREE.CircleGeometry(1, 20, -1.0 + Math.PI / 2, 2.0), new THREE.MeshBasicMaterial({ color: 0xe8c36a, transparent: true, opacity: .14, depthTest: false, side: THREE.DoubleSide, fog: false })); cone.rotation.x = -Math.PI / 2; cone.renderOrder = 17; cone.visible = false; scene.add(cone);
    return { g, body, sk, armL, armR, legL, legR, bg, fl, ring, cone, glow };
  }
  function spawnAll() {
    for (const e of S.enemies) { scene.remove(e.m.g); scene.remove(e.m.ring); scene.remove(e.m.cone); } S.enemies.length = 0;
    for (const [kind, x, z] of SPAWNS) { const K = KINDS[kind]; const m = mkGray(kind); scene.add(m.g); S.enemies.push({ kind, K, m, x, z, hx: x, hz: z, hp: K.hp, ang: rnd(0, 6.28), state: 'idle', wt: rnd(1, 4), tx: x, tz: z, lastSeen: 99, cd: 1, lx: x, lz: z, dead: false, deadT: 0, flash: 0, wlk: 0, spd: 0, windup: 0 }); }
  }
  function alert(e, px, pz) { if (e.dead) return; if (e.state !== 'alert') c.log('<span style="color:#e8a070">Um Gray percebeu você.</span>'); e.state = 'alert'; e.lastSeen = 0; e.lx = px; e.lz = pz; }
  function killEnemy(e) {
    e.dead = true; e.state = 'dead'; e.deadT = 0; save.kills++; splat(e.x, e.z, 1.1); splat(e.x + rnd(-.8, .8), e.z + rnd(-.8, .8), .6); e.m.bg.visible = e.m.fl.visible = false; e.m.ring.visible = e.m.cone.visible = false; if (e.m.glow) e.m.glow.children[0].intensity = 0;
    const drops = []; if (Math.random() < .4) drops.push(['Peças de rádio', 1]); if (Math.random() < .25) drops.push(['Fragmento cinzento', 1]); if (Math.random() < .45) drops.push(['Cartuchos 7,62', 3 + Math.floor(Math.random() * 4)]); if (Math.random() < .3) drops.push(['Cartuchos 12', 2 + Math.floor(Math.random() * 3)]);
    for (const [n, q] of drops) save.inv[n] = (save.inv[n] || 0) + q; c.persist(); c.renderInv(); c.log(`<b>${e.K.name}</b> abatido` + (drops.length ? ': ' + drops.map(d => (d[1] > 1 ? d[1] + '× ' : '') + d[0]).join(', ') : '.'));
  }
  function damageEnemy(e, dmg, hx, hz) { if (e.dead) return; e.hp -= dmg; e.flash = .12; spark(hx, 1.5, hz, 3); splat(hx + rnd(-.3, .3), hz + rnd(-.3, .3), .25); if (e.state === 'idle') alert(e, player.position.x, player.position.z); if (e.hp <= 0) killEnemy(e); }

  // ---------- jogador ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
  function updateAim() {
    const r = canvas.getBoundingClientRect(); ndc.set((c.mouse.x - r.left) / r.width * 2 - 1, -((c.mouse.y - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); plane.constant = -(player.position.y + 1.1);
    if (ray.ray.intersectPlane(plane, hitP)) { S.aimPt.copy(hitP); S.hasAim = true; const dx = hitP.x - player.position.x, dz = hitP.z - player.position.z; if (dx * dx + dz * dz > .09) S.aimAng = Math.atan2(dx, dz); }
  }
  const W = () => WEAPONS[save.wi];
  const reserve = () => save.inv[W().ammo] || 0;
  function hitscan(ox, oz, a, range) {
    const dx = Math.sin(a), dz = Math.cos(a); const tw = segHit(ox, oz, ox + dx * range, oz + dz * range) * range; let best = tw, who = null;
    for (const e of S.enemies) { if (e.dead) continue; const fx = ox - e.x, fz = oz - e.z, b = fx * dx + fz * dz, cc = fx * fx + fz * fz - .6 * .6, D = b * b - cc; if (D >= 0) { const t = -b - Math.sqrt(D); if (t >= 0 && t < best) { best = t; who = e; } } }
    return { d: best, who, x: ox + dx * best, z: oz + dz * best };
  }
  function shoot(a) {
    const w = W(), mag = save.mag[save.wi]; if (cd > 0 || reload > 0 || healing > 0 || S.dead) return false;
    if (mag <= 0) { c.burst(1800, .04, .15, 'bandpass'); cd = .3; if (reserve() > 0) startReload(); else c.toast('Sem munição'); return false; }
    save.mag[save.wi]--; cd = w.cd; const ox = player.position.x + Math.sin(a) * .55, oz = player.position.z + Math.cos(a) * .55, oy = player.position.y + 1.35;
    for (let i = 0; i < w.pellets; i++) {
      const aa = a + (Math.random() - .5) * 2 * w.spread, h = hitscan(ox, oz, aa, w.range); tracer(ox, oy, oz, h.x, oy, h.z, w.pellets > 1 ? 0xffc47a : 0xffe2a0);
      if (h.who) { const fall = w.pellets > 1 ? Math.max(.25, Math.min(1, 1 - (h.d - 5) / 12)) : 1; damageEnemy(h.who, w.dmg * fall, h.x, h.z); } else if (h.d < w.range - .1) spark(h.x, 1.0, h.z, 1);
    }
    muzzle.position.set(ox, oy, oz); flashT = .06; muzzle.intensity = 70; c.burst(w.pellets > 1 ? 380 : 1100, w.pellets > 1 ? .32 : .14, w.pellets > 1 ? .9 : .6);
    for (const e of S.enemies) if (!e.dead && e.state === 'idle' && Math.hypot(e.x - player.position.x, e.z - player.position.z) < w.noise) alert(e, player.position.x, player.position.z);
    if (save.mag[save.wi] <= 0 && reserve() > 0) setTimeout(() => { if (!S.dead && !S.tactical) startReload(); }, 250);
    return true;
  }
  function startReload() { const w = W(); if (reload > 0 || S.dead) return; if (save.mag[save.wi] >= w.mag) return; if (reserve() <= 0) { c.toast('Sem munição de reserva'); return; } reload = w.reload; c.burst(700, .1, .3, 'bandpass'); }
  function finishReload() { const w = W(); const need = w.mag - save.mag[save.wi], take = Math.min(need, reserve()); save.mag[save.wi] += take; save.inv[w.ammo] = reserve() - take; c.persist(); c.renderInv(); }
  function swap(k) { if (!save.weapons[k] || save.wi === k) return; save.wi = k; reload = 0; cd = .35; c.toast(WEAPONS[k].name); }
  function bandage() { if (healing > 0 || S.dead) return; if ((save.inv['Ataduras'] || 0) <= 0) return c.toast('Sem ataduras'); if (save.hp >= 100 && !bleed) return c.toast('Você não está ferido'); healing = 1.3; c.toast('Fazendo curativo…'); }
  function hurt(n, bleedChance = 0) {
    if (S.dead) return; save.hp = Math.max(0, save.hp - n); hurtT = .5; c.burst(250, .15, .5); if (Math.random() < bleedChance && !bleed) { bleed = true; c.log('<span style="color:#e86a5a">Você está sangrando. Use ataduras (B).</span>'); }
    if (save.hp <= 0) die();
  }
  function die() {
    S.dead = true; S.fireDown = false; queue = []; if (S.tactical) toggleTactical(); document.getElementById('dead').classList.add('on'); loseLoot();
  }
  function loseLoot() {
    for (const k of Object.keys(save.inv)) if (k !== 'Rublos') delete save.inv[k]; save.inv['Rublos'] = Math.floor((save.inv['Rublos'] || 0) / 2); save.weapons = { pistol: 1, shotgun: 0 }; save.mag = { pistol: 8, shotgun: 0 }; save.wi = 'pistol'; save.inv['Cartuchos 7,62'] = 8; save.inv['Ataduras'] = 1; bleed = false; c.persist(); c.renderInv();
  }
  function respawn() {
    S.dead = false; save.hp = 60; bleed = false; document.getElementById('dead').classList.remove('on'); c.persist(); c.renderInv(); c.onRespawn();
  }
  document.getElementById('revive').onclick = respawn;
  function toggleTactical() {
    if (S.dead) return; S.tactical = !S.tactical; document.getElementById('tact').classList.toggle('on', S.tactical); if (S.tactical) { queue = []; S.fireDown = false; } else { for (const m of qMarks) m.visible = false; }
  }
  function click() {
    if (S.dead) return; if (S.tactical) { if (queue.length >= 3) return c.toast('Máximo de 3 disparos agendados'); const mag = save.mag[save.wi] - queue.length; if (mag <= 0) return c.toast('Sem balas no pente para agendar'); queue.push({ a: S.aimAng, p: S.aimPt.clone() }); document.getElementById('tactn').textContent = queue.length; return; }
    S.fireDown = true; S.pending = true;
  }

  // ---------- atualização ----------
  const tmpV = new THREE.Vector3();
  function update(dt, rdt, T) {
    updateAim(); const px = player.position.x, pz = player.position.z;
    // tático: visuais
    const tact = S.tactical; const w = W();
    reticle.visible = !S.dead; reticle.position.set(S.aimPt.x, S.aimPt.y, S.aimPt.z); { const d = Math.hypot(S.aimPt.x - px, S.aimPt.z - pz); reticle.scale.setScalar(.7 + d * .02); reticle.material.color.set(d > w.eff ? 0xa59f8a : 0xe8e0c0); }
    rangeRing.visible = tact; if (tact) { rangeRing.position.set(px, player.position.y + .12, pz); rangeRing.scale.setScalar(w.eff); }
    aimLine.visible = tact; if (tact) { const h = hitscan(px + Math.sin(S.aimAng) * .55, pz + Math.cos(S.aimAng) * .55, S.aimAng, w.range); const p = aimLine.geometry.attributes.position; p.setXYZ(0, px, player.position.y + 1.35, pz); p.setXYZ(1, h.x, player.position.y + 1.35, h.z); p.needsUpdate = true; aimLine.material.color.set(h.who ? 0x7be08a : (h.d < w.range - .5 ? 0xe86a5a : 0xffffff)); const hint = document.getElementById('tactinfo'); hint.textContent = h.who ? 'Acerta: ' + h.who.K.name + ' (' + Math.round(h.d) + ' m' + (h.d > w.eff ? ', fora do alcance eficaz' : '') + ')' : (h.d < w.range - .5 ? 'Linha bloqueada' : 'Sem alvo'); }
    qMarks.forEach((m, i) => { const q = queue[i]; m.visible = tact && !!q; if (q) { m.position.set(q.p.x, q.p.y, q.p.z); } });
    for (const e of S.enemies) { const v = tact && !e.dead; e.m.ring.visible = v; e.m.cone.visible = v && e.state === 'idle'; if (v) { const sight = e.sight || e.K.sight; e.m.ring.position.set(e.x, c.hgt(e.x, e.z) + .1, e.z); e.m.ring.scale.setScalar(sight); e.m.ring.material.color.set(e.state === 'alert' ? 0xe86a5a : 0xe8c36a); e.m.cone.position.copy(e.m.ring.position); e.m.cone.scale.setScalar(sight); e.m.cone.rotation.order = 'YXZ'; e.m.cone.rotation.set(-Math.PI / 2, e.ang + Math.PI, 0); } }
    // efeitos (tempo real)
    for (const t of tracers) { if (t.t > 0) { t.t -= rdt; t.l.material.opacity = Math.max(0, t.t / .09); } else t.l.material.opacity = 0; }
    if (flashT > 0) { flashT -= rdt; if (flashT <= 0) muzzle.intensity = 0; }
    for (const s of sparks) if (s.t > 0) { s.t -= rdt; s.v.y -= 9 * rdt; s.m.position.addScaledVector(s.v, rdt); if (s.t <= 0) s.m.visible = false; }
    if (hurtT > 0) hurtT -= rdt; document.getElementById('hurt').style.opacity = Math.max(0, hurtT / .5) * .8 + (save.hp < 30 ? .12 + .08 * Math.sin(T * 6) : 0);
    // se a simulação está parada, só visual
    if (dt <= 0) { hud(); return; }
    // jogador: armas
    cd -= dt; if (reload > 0) { reload -= dt; if (reload <= 0) { reload = 0; finishReload(); } }
    if (healing > 0) { healing -= dt; if (healing <= 0) { healing = 0; save.inv['Ataduras']--; save.hp = Math.min(100, save.hp + 40); bleed = false; c.persist(); c.renderInv(); c.log('Curativo feito.'); } }
    if (bleed && !S.dead) { hurt(dt * 1.2); }
    if (!S.dead) { if (queue.length && cd <= 0) { if (shoot(queue[0].a)) queue.shift(); else queue.shift(); } else if (S.fireDown || S.pending) shoot(S.aimAng); S.pending = false; }
    // inimigos
    const night = world.night || 0, spd = c.getSpeed();
    for (const e of S.enemies) {
      if (e.dead) { e.deadT += dt; const k = Math.min(1, e.deadT / .5); e.m.g.rotation.x = -Math.PI / 2 * k; e.m.g.position.y = c.hgt(e.x, e.z) + .25 * k; if (e.deadT > 90) e.m.g.visible = false; continue; }
      const dx = px - e.x, dz = pz - e.z, d = Math.hypot(dx, dz), toP = Math.atan2(dx, dz); e.cd -= dt; e.flash -= dt; e.sight = e.K.sight - 7 * night;
      const noise = spd > 5.5 ? 11 : spd > 1 ? 6 : 0; const hearing = !S.dead && d < noise;
      const inCone = Math.abs(angDiff(toP, e.ang)) < 1.0; const seen = !S.dead && d < e.sight && (inCone || e.state === 'alert' || d < 4) && los(e.x, e.z, px, pz);
      if (seen || hearing) { if (e.state === 'idle') alert(e, px, pz); e.lastSeen = 0; e.lx = px; e.lz = pz; } else e.lastSeen += dt;
      let mx = 0, mz = 0, sp = 0;
      if (e.state === 'idle') {
        e.wt -= dt; if (e.wt <= 0) { e.wt = rnd(2, 6); if (Math.random() < .35) { e.tx = e.x; e.tz = e.z; } else { const a = rnd(0, 6.28), r = rnd(2, 7); e.tx = e.hx + Math.sin(a) * r; e.tz = e.hz + Math.cos(a) * r; } }
        const tx = e.tx - e.x, tz = e.tz - e.z, td = Math.hypot(tx, tz); if (td > .4) { mx = tx / td; mz = tz / td; sp = e.K.wander; }
      } else {
        if (e.lastSeen > 7 || S.dead) { e.state = 'idle'; e.wt = 1; e.tx = e.hx; e.tz = e.hz; }
        else if (e.K.melee) {
          const tx = e.lx - e.x, tz = e.lz - e.z, td = Math.hypot(tx, tz); if (td > 1.3) { mx = tx / td; mz = tz / td; sp = e.K.speed; }
          if (d < 1.7 && e.cd <= 0 && !S.dead) { e.cd = 1.1; e.windup = .25; }
          if (e.windup > 0) { e.windup -= dt; sp = 0; if (e.windup <= 0 && d < 2.0) { hurt(e.K.dmg, .3); c.burst(200, .12, .4); } }
        } else {
          const tx = e.lx - e.x, tz = e.lz - e.z, td = Math.hypot(tx, tz);
          if (seen) { if (d > 14) { mx = tx / td; mz = tz / td; sp = e.K.speed; } else if (d < 8) { mx = -tx / td; mz = -tz / td; sp = e.K.speed; } else { mx = -tz / td * .6; mz = tx / td * .6; sp = e.K.speed * .5; }
            if (e.cd <= 0 && d < 24) { e.cd = rnd(1.7, 2.5); const a = Math.atan2(dx, dz); const sx = e.x + Math.sin(a) * .8, sz = e.z + Math.cos(a) * .8; const m = new THREE.Mesh(new THREE.SphereGeometry(.16, 6, 4), new THREE.MeshBasicMaterial({ color: 0x8fe8d0, fog: false })); m.position.set(sx, c.hgt(sx, sz) + 1.3, sz); scene.add(m); S.bolts.push({ m, x: sx, z: sz, vx: Math.sin(a) * 17, vz: Math.cos(a) * 17, life: 2.2 }); c.burst(2600, .18, .25, 'bandpass'); }
          } else if (td > 1) { mx = tx / td; mz = tz / td; sp = e.K.speed; }
        }
      }
      if (sp > 0) { const ta = Math.atan2(mx, mz); e.ang += angDiff(ta, e.ang) * Math.min(1, dt * 8); e.x += mx * sp * dt; e.z += mz * sp * dt; } else if (e.state === 'alert' && d < 30) e.ang += angDiff(toP, e.ang) * Math.min(1, dt * 6);
      { const o = { x: e.x, z: e.z }; c.collide(o, .45); e.x = o.x; e.z = o.z; }
      e.spd += (sp - e.spd) * Math.min(1, dt * 8); e.wlk += dt * e.spd * 2.2; const sw = Math.min(1, e.spd / 3), s = Math.sin(e.wlk) * .7 * sw; const m = e.m;
      m.g.position.set(e.x, c.hgt(e.x, e.z), e.z); m.g.rotation.y = e.ang; m.legL.rotation.x = s; m.legR.rotation.x = -s; m.armL.rotation.x = -s * .7; m.armR.rotation.x = e.K.melee && e.windup > 0 ? -2.2 : (e.K.melee ? s * .7 : -1.1);
      m.sk.emissive.setRGB(e.flash > 0 ? .7 : 0, e.flash > 0 ? .15 : 0, e.flash > 0 ? .1 : 0);
      const show = e.hp < e.K.hp; m.bg.visible = m.fl.visible = show; if (show) { const f = Math.max(0, e.hp / e.K.hp); m.fl.scale.x = 1.04 * f; m.fl.position.x = 0; }
    }
    // raios dos Grays
    for (let i = S.bolts.length - 1; i >= 0; i--) {
      const b = S.bolts[i]; const nx = b.x + b.vx * dt, nz = b.z + b.vz * dt; b.life -= dt; let gone = b.life <= 0 || segHit(b.x, b.z, nx, nz) < .999;
      if (!gone && !S.dead && Math.hypot(nx - px, nz - pz) < .6) { hurt(9); gone = true; }
      b.x = nx; b.z = nz; b.m.position.set(nx, c.hgt(nx, nz) + 1.3, nz); if (gone) { scene.remove(b.m); S.bolts.splice(i, 1); spark(nx, 1.2, nz, 2); }
    }
    hud();
  }
  let lastHud = '';
  function hud() {
    const w = W(), res = reserve(); const s = `${save.hp}|${save.wi}|${save.mag[save.wi]}|${res}|${bleed}|${reload > 0}|${healing > 0}|${queue.length}`; if (s === lastHud) return; lastHud = s;
    document.getElementById('hpfill').style.width = save.hp + '%'; document.getElementById('hptxt').textContent = Math.ceil(save.hp);
    document.getElementById('ammo').innerHTML = `<b>${w.name}</b> ${reload > 0 ? 'recarregando…' : save.mag[save.wi] + ' / ' + w.mag} <span>reserva ${res}</span>`;
    document.getElementById('status').textContent = [bleed ? 'Sangrando' : '', healing > 0 ? 'Curativo' : ''].filter(Boolean).join(' · ');
    document.getElementById('tactn').textContent = queue.length;
  }
  spawnAll();
  Object.assign(S, { weapon: () => WEAPONS[save.wi], loseLoot, spawnAll, clearBolts: () => { for (const b of S.bolts) scene.remove(b.m); S.bolts.length = 0; queue = []; S.fireDown = false; }, heal: n => { save.hp = Math.min(100, save.hp + n); }, update, click, swap, startReload, bandage, toggleTactical, respawn, release: () => { S.fireDown = false; }, hurt, hitscan, killEnemy });
  return S;
}
