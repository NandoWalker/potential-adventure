'use strict';
// ============ ZONA CINZA — personagens, Grays, objetos e ícones procedurais ============
const SKIN = '#c29676', SKIN_D = '#9c7259';
// ---------- humano (quadros pré-renderizados por equipamento) ----------
function humanSig(L) { return [L.helm || '', L.mask ? 1 : 0, L.armor ? 1 : 0, L.pack || '', L.jacket, L.pants, L.hat || ''].join('|'); }
function humanFrame(L, dir, fr, crouch) {
  const k = 'h' + humanSig(L) + dir + fr + (crouch ? 'c' : ''); if (ART[k]) return ART[k];
  const { c, x } = mk(26, 32), ox = 13, oy = 29, R = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(ox + a, oy + b, w, h); };
  const J = L.jacket || '#4b5638', Jd = shade(J, -.28), Jl = shade(J, .15), P = L.pants || '#3b3f31', Pd = shade(P, -.3);
  const cr = crouch ? 3 : 0, side = dir >= 2, flip = dir === 2;
  const lp = fr === 0 ? 0 : [0, 1, 0, -1][fr - 1] * 2;
  // pernas
  if (!side) {
    const l1 = crouch ? 3 : 6;
    R(P, -4, -l1 - 1 + Math.max(0, lp), 3, l1 - Math.max(0, lp)); R(P, 1, -l1 - 1 + Math.max(0, -lp), 3, l1 - Math.max(0, -lp));
    R('#1d1a16', -4, -2, 3, 2); R('#1d1a16', 1, -2, 3, 2); R(Pd, -2, -l1 - 1, 1, l1 - 1);
  } else {
    const l1 = crouch ? 3 : 6, s = flip ? -1 : 1;
    R(Pd, -2 - lp * s * .5 | 0, -l1 - 1, 3, l1 - 1); R(P, -1 + (lp * s * .5 | 0), -l1 - 1, 3, l1 - 1);
    R('#1d1a16', -2 - (lp * s * .5 | 0) + (flip ? -1 : 0), -2, 4, 2); R('#26221c', -1 + (lp * s * .5 | 0) + (flip ? -1 : 0), -2, 4, 2);
  }
  const ty = -16 + cr, hy = -23 + cr;
  // mochila atrás (vista de frente aparece nos ombros)
  if (L.pack && dir === 0) R('#3a3a2a', -5, ty - 1, 10, 2);
  if (L.pack && side) R(L.pack === 'big' ? '#3d4030' : '#4a4433', flip ? 3 : -7, ty + 1, 4, 8);
  // tronco
  R(J, -5, ty, 10, 9); R(Jd, -5, ty, 1, 9); R(Jd, 4, ty, 1, 9); R(Jl, -4, ty, 2, 1); R(Jd, -5, ty + 7, 10, 1);
  if (!side) R(Jd, 0, ty + 1, 1, 6);
  if (L.armor) { R('#353a2c', -4, ty + 1, 8, 6); R('#2a2e23', -4, ty + 4, 8, 1); R('#41473a', -3, ty + 1, 2, 2); R('#41473a', 1, ty + 1, 2, 2); }
  if (L.pack && dir === 1) { const pc = L.pack === 'big' ? '#3d4030' : '#4a4433'; R(pc, -4, ty - 1, 8, 9); R(shade(pc, -.3), -4, ty + 6, 8, 2); R(shade(pc, .2), -3, ty, 6, 1); R('#26271f', -1, ty + 2, 2, 2); }
  // braços (laterais)
  if (!side) { R(Jd, -6, ty + 1, 1, 6); R(Jd, 5, ty + 1, 1, 6); }
  // cabeça
  const hx = side ? (flip ? -5 : -3) : -4;
  R(SKIN, hx, hy, 8, 7); R(SKIN_D, hx, hy + 6, 8, 1);
  if (dir === 0) { R('#1a1412', hx + 2, hy + 3, 1, 1); R('#1a1412', hx + 5, hy + 3, 1, 1); R(SKIN_D, hx + 3, hy + 5, 2, 1); }
  else if (side) { R('#1a1412', flip ? hx + 1 : hx + 6, hy + 3, 1, 1); R('#4a3a2c', flip ? hx + 5 : hx, hy + 2, 3, 4); }
  else R('#4a3a2c', hx, hy + 1, 8, 5);
  if (L.mask) { R('#2b2e2c', hx, hy + 2, 8, 5); R('#141615', hx, hy + 6, 8, 1); if (dir !== 1) { R('#7a8c8c', dir === 0 ? hx + 1 : flip ? hx : hx + 5, hy + 3, 2, 2); if (dir === 0) R('#7a8c8c', hx + 5, hy + 3, 2, 2); R('#3d4240', dir === 0 ? hx + 3 : flip ? hx - 1 : hx + 7, hy + 5, 2, 3); } }
  // chapéu / capacete
  if (L.helm) {
    const hc = L.helm === 'helm_kevlar' ? '#3a3f33' : L.helm === 'helm_hard' ? '#b08a2a' : '#4b5a3c';
    R(hc, hx - 1, hy - 2, 10, 4); R(shade(hc, .25), hx + 1, hy - 2, 4, 1); R(shade(hc, -.3), hx - 1, hy + 1, 10, 1);
  } else if (L.hat === 'ushanka') {
    R('#4f3d2b', hx - 1, hy - 2, 10, 3); R('#6b5a45', hx - 1, hy, 10, 1); R(shade('#4f3d2b', .2), hx + 1, hy - 2, 4, 1);
    if (dir !== 1) { R('#5a4632', hx - 1, hy + 1, 1, 4); R('#5a4632', hx + 8, hy + 1, 1, 4); }
  } else if (L.hat === 'gorro') {
    R('#3a4a3a', hx - 1, hy - 2, 10, 3); R('#4a5c48', hx, hy - 3, 8, 1); R('#2c3a2c', hx - 1, hy, 10, 1); R('#c9c3b1', hx + 3, hy - 4, 2, 1);
  } else if (L.hat === 'balaclava') { R('#24262a', hx - 1, hy - 2, 10, 4); if (dir === 0) { R('#24262a', hx - 1, hy + 2, 10, 3); R('#c8a07a', hx + 1, hy + 2, 6, 1); } }
  else if (L.hat === 'cap') { R('#2e3a4a', hx, hy - 1, 8, 2); if (dir === 0) R('#222c38', hx, hy + 1, 8, 1); }
  else if (L.hat === 'scarf') { R('#5c2f2a', hx - 1, hy - 1, 10, 3); R('#4a2420', hx - 1, hy + 1, 1, 4); }
  outline(c, '#11130f');
  return ART[k] = { c, ox, oy };
}
const GUNS = {
  pistol: { len: 10, parts: [['#2a2b2d', 3, -2, 7, 2], ['#1d1e20', 3, 0, 3, 1], ['#3a2a1e', 3, 0, 2, 3]], hands: [[2, 0]] },
  smg: { len: 16, parts: [['#222', -2, -1, 4, 2], ['#2b2c2e', 2, -2, 9, 3], ['#1d1e20', 6, 1, 2, 4], ['#2b2c2e', 11, -1, 5, 1]], hands: [[3, 0], [9, 0]] },
  rifle: { len: 21, parts: [['#5e3a22', -4, -1, 6, 3], ['#2b2c2e', 2, -2, 9, 3], ['#4a3020', 7, 1, 2, 3], ['#4a3020', 8, 4, 2, 1], ['#6b4226', 11, -2, 5, 3], ['#2b2c2e', 16, -1, 5, 1], ['#2b2c2e', 19, -2, 1, 1]], hands: [[3, 0], [12, 0]] },
  sniper: { len: 24, parts: [['#5e3a22', -5, -1, 7, 3], ['#2b2c2e', 2, -2, 10, 2], ['#151515', 4, -4, 7, 2], ['#6b4226', 9, -1, 6, 2], ['#2b2c2e', 12, -1, 12, 1]], hands: [[3, 0], [12, 0]] },
  shotgun: { len: 21, parts: [['#5e3a22', -4, -1, 6, 3], ['#2b2c2e', 2, -2, 7, 3], ['#2b2c2e', 9, -2, 12, 1], ['#6b4226', 10, -1, 5, 2]], hands: [[3, 0], [12, 0]] },
  axe: { len: 15, parts: [['#6b4226', 0, -1, 14, 2], ['#8d969b', 11, -4, 4, 5], ['#5f676b', 11, 0, 4, 1]], hands: [[1, -1], [5, -1]] },
  crowbar: { len: 16, parts: [['#7d2a22', 0, -1, 15, 1], ['#7d2a22', 14, -3, 1, 3], ['#561d17', 13, -3, 1, 1]], hands: [[1, -1], [5, -1]] },
  pipe: { len: 16, parts: [['#6d7377', 0, -1, 15, 2], ['#4d5357', 0, 0, 15, 1]], hands: [[1, -1], [5, -1]] },
  machete: { len: 15, parts: [['#2a211b', 0, -1, 4, 2], ['#a3aaae', 4, -2, 11, 3], ['#c8ced2', 4, -2, 11, 1]], hands: [[1, -1]] },
  knife: { len: 10, parts: [['#2a211b', 0, -1, 3, 2], ['#a3aaae', 3, -1, 7, 2]], hands: [[1, -1]] },
  shovel: { len: 17, parts: [['#6b4226', 0, -1, 12, 2], ['#5f676b', 11, -3, 6, 6], ['#7d868b', 11, -3, 6, 1]], hands: [[1, -1], [6, -1]] },
  sledge: { len: 16, parts: [['#6b4226', 0, -1, 13, 2], ['#4c5256', 12, -4, 5, 8], ['#6c7377', 12, -4, 5, 2]], hands: [[1, -1], [5, -1]] },
};
function drawGun(g, px, py, ang, kind, swing = 0) {
  const G2 = GUNS[kind]; if (!G2) return;
  g.save(); g.translate(px, py); g.rotate(ang + swing); if (Math.cos(ang) < 0) g.scale(1, -1);
  g.fillStyle = 'rgba(10,10,10,.9)'; for (const [, a, b, w, h] of G2.parts) g.fillRect(a - .5, b - .5, w + 1, h + 1);
  for (const [col, a, b, w, h] of G2.parts) { g.fillStyle = col; g.fillRect(a, b, w, h); }
  g.fillStyle = SKIN; for (const [a, b] of G2.hands) g.fillRect(a, b, 2, 2);
  g.restore();
}
function drawHuman(g, x, y, L) {
  x = Math.round(x); y = Math.round(y);
  const a = L.aim, cs = Math.cos(a), sn = Math.sin(a);
  const dir = Math.abs(cs) > Math.abs(sn) * 1.15 ? (cs > 0 ? 3 : 2) : (sn > 0 ? 0 : 1);
  const fr = L.moving ? 1 + (Math.floor(L.phase * 1.6) % 4) : 0, F = humanFrame(L, dir, fr, L.crouch);
  g.fillStyle = 'rgba(0,0,0,.32)'; g.beginPath(); g.ellipse(x, y, 7, 3, 0, 0, TAU); g.fill();
  const bob = L.moving && fr % 2 ? 1 : 0, cr = L.crouch ? 3 : 0, py = y - 11 + bob + cr;
  const up = sn < -.35;
  if (up && L.gun) drawGun(g, x + (dir === 2 ? -2 : 2), py, a, L.gun, L.swing || 0);
  if (L.hurt > 0) { g.globalAlpha = .9; }
  g.drawImage(F.c, x - F.ox, y - F.oy + bob);
  if (L.hurt > 0) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 1; }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (!up && L.gun) drawGun(g, x + (dir === 2 ? -2 : dir === 3 ? 2 : 0), py, a, L.gun, L.swing || 0);
}
function muzzlePos(x, y, ang, kind, crouch) { const G2 = GUNS[kind] || GUNS.pistol, py = y - 11 + (crouch ? 3 : 0); return [x + Math.cos(ang) * G2.len, py + Math.sin(ang) * G2.len]; }

// ---------- Gray (cinzento) ----------
const GRAY_PAL = {
  gray: ['#2b2f33', '#626970', '#8f969c', '#b7bdc2'], psi: ['#2c2838', '#655e78', '#958ca8', '#bfb6d2'], elder: ['#2d2a2a', '#6e6662', '#9d9590', '#c9c1ba'],
};
function grayFrame(type, dir, fr, charge) {
  const k = `gr${type}${dir}${fr}${charge ? 1 : 0}`; if (ART[k]) return ART[k];
  const big = type === 'elder', { c, x } = mk(24, 30), ox = 12, oy = 27, P = GRAY_PAL[type] || GRAY_PAL.gray;
  const R = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(ox + a, oy + b, w, h); };
  const side = dir >= 2, flip = dir === 2, lp = fr === 0 ? 0 : [1, 0, -1, 0][fr - 1];
  // pernas finas
  if (!side) { R(P[1], -2, -6 + Math.max(0, lp), 1, 6 - Math.max(0, lp)); R(P[1], 1, -6 + Math.max(0, -lp), 1, 6 - Math.max(0, -lp)); R(P[0], -3, -1, 2, 1); R(P[0], 1, -1, 2, 1); }
  else { R(P[1], -1 + lp, -6, 1, 6); R(P[2], 0 - lp, -6, 1, 6); }
  // corpo
  R(P[2], -3, -11, 6, 6); R(P[1], -3, -7, 6, 2); R(P[3], -2, -11, 2, 1);
  // braços longos
  if (charge) { R(P[2], -5, -11, 1, 2); R(P[2], 4, -11, 1, 2); R(P[3], -6, -13, 1, 2); R(P[3], 5, -13, 1, 2); }
  else if (!side) { R(P[1], -4, -10, 1, 7); R(P[1], 3, -10, 1, 7); R(P[2], -4, -4 + (lp > 0 ? 1 : 0), 1, 2); R(P[2], 3, -4 + (lp < 0 ? 1 : 0), 1, 2); }
  else R(P[1], flip ? -1 : 0, -10, 1, 7);
  // cabeça grande
  const hw = big ? 12 : 10, hh = big ? 10 : 9, hx = -Math.floor(hw / 2) + (side ? (flip ? -1 : 1) : 0), hy = -11 - hh + 1;
  for (let yy = 0; yy < hh; yy++) { const t = yy / (hh - 1), half = Math.round(hw / 2 * Math.sqrt(1 - Math.pow((t - .42) * 1.25, 2))), w = Math.max(2, half * 2); R(yy < 3 ? P[3] : yy > hh - 3 ? P[1] : P[2], hx + hw / 2 - w / 2, hy + yy, w, 1); }
  R(P[3], hx + 2, hy + 1, 3, 1);
  const E = charge ? '#d7b4ff' : '#07080a';
  if (dir === 0) { R(E, hx + 1, hy + 4, 3, 2); R(E, hx + 2, hy + 6, 2, 1); R(E, hx + hw - 4, hy + 4, 3, 2); R(E, hx + hw - 4, hy + 6, 2, 1); if (!charge) { R('#5b6a7a', hx + 2, hy + 4, 1, 1); R('#5b6a7a', hx + hw - 3, hy + 4, 1, 1); } R(P[1], hx + hw / 2 - 1, hy + 8, 2, 1); }
  else if (side) { const ex = flip ? hx + 1 : hx + hw - 4; R(E, ex, hy + 4, 3, 2); R(E, flip ? ex : ex + 1, hy + 6, 2, 1); }
  outline(c, P[0]);
  return ART[k] = { c, ox, oy };
}
function drawGray(g, x, y, Gx) {
  x = Math.round(x); y = Math.round(y);
  const a = Gx.face, cs = Math.cos(a), sn = Math.sin(a), dir = Math.abs(cs) > Math.abs(sn) * 1.15 ? (cs > 0 ? 3 : 2) : (sn > 0 ? 0 : 1);
  const fr = Gx.moving ? 1 + (Math.floor(Gx.phase * 2) % 4) : 0, F = grayFrame(Gx.type, dir, fr, Gx.charge > 0);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y, 6, 2.5, 0, 0, TAU); g.fill();
  const bob = Math.round(Math.sin(Gx.t * 3 + Gx.seed) * .6);
  if (Gx.hurt > 0) { g.globalAlpha = .55 + .45 * Math.sin(Gx.hurt * 60); }
  g.drawImage(F.c, x - F.ox, y - F.oy + bob);
  g.globalAlpha = 1;
}

// ---------- objetos (pré-renderizados, âncora na base) ----------
function prop(kind, v = 0) {
  const k = 'p' + kind + v; if (ART[k]) return ART[k];
  const R2 = mulberry(v * 977 + kind.length * 131 + 7), pk = a => a[Math.floor(R2() * a.length)];
  let w = 24, h = 24, draw;
  const box = (x, col, a, b, ww, hh) => { x.fillStyle = col; x.fillRect(a, b, ww, hh); };
  switch (kind) {
    case 'bed': w = 22; h = 32; draw = x => { box(x, '#4a3626', 0, 0, 22, 32); box(x, '#8f8a7a', 2, 2, 18, 27); box(x, '#c9c3b1', 4, 3, 14, 6); const bc = pk(['#5b3a3a', '#3d4a5b', '#4b5a3a', '#6b5a3a']); box(x, bc, 2, 11, 18, 18); box(x, shade(bc, -.25), 2, 26, 18, 3); box(x, shade(bc, .15), 3, 12, 16, 1); }; break;
    case 'table': w = 28; h = 20; draw = x => { box(x, '#3a2a1e', 2, 14, 3, 6); box(x, '#3a2a1e', 23, 14, 3, 6); box(x, '#6b4c33', 0, 2, 28, 13); box(x, '#7d5a3d', 0, 2, 28, 2); box(x, '#4e3725', 0, 13, 28, 2); if (R2() < .6) { box(x, '#c9c3b1', 4, 5, 6, 4); box(x, '#8a2f24', 16, 6, 4, 4); } }; break;
    case 'chair': w = 10; h = 14; draw = x => { box(x, '#5b412c', 0, 0, 10, 5); box(x, '#6b4c33', 0, 5, 10, 5); box(x, '#3a2a1e', 1, 10, 2, 4); box(x, '#3a2a1e', 7, 10, 2, 4); }; break;
    case 'stove': w = 30; h = 36; draw = x => { box(x, '#cfc9bb', 0, 6, 30, 30); box(x, '#e2ddd0', 0, 6, 30, 3); box(x, '#a9a396', 0, 32, 30, 4); box(x, '#b8b2a5', 24, 9, 6, 23); box(x, '#1b1512', 8, 20, 12, 9); box(x, '#4a2a1a', 9, 26, 10, 3); box(x, '#d06a2a', 11, 27, 5, 1); box(x, '#9a948a', 18, 0, 8, 8); box(x, '#7d776d', 18, 0, 8, 2); }; break;
    case 'wardrobe': w = 24; h = 34; draw = x => { box(x, '#4e3725', 0, 0, 24, 6); box(x, '#6b4c33', 0, 6, 24, 28); box(x, '#4e3725', 11, 6, 2, 28); box(x, '#c2a26a', 9, 18, 1, 3); box(x, '#c2a26a', 14, 18, 1, 3); box(x, '#3a2a1e', 0, 32, 24, 2); }; break;
    case 'shelf': w = 30; h = 26; draw = x => { box(x, '#4e3725', 0, 0, 30, 26); for (let i = 0; i < 3; i++) { box(x, '#2a1f17', 2, 2 + i * 8, 26, 6); for (let j = 0; j < 6; j++) if (R2() < .7) box(x, pk(['#8a2f24', '#3d4a5b', '#c9c3b1', '#4b5a3a', '#b08a2a', '#6a6a6a']), 3 + j * 4, 3 + i * 8 + Math.floor(R2() * 2), 3, 5); } }; break;
    case 'fridge': w = 16; h = 30; draw = x => { box(x, '#d9d6cc', 0, 0, 16, 30); box(x, '#eceae2', 0, 0, 16, 3); box(x, '#b5b2a8', 0, 12, 16, 1); box(x, '#8a877e', 12, 5, 2, 5); box(x, '#8a877e', 12, 15, 2, 8); box(x, '#a7a49a', 0, 28, 16, 2); if (R2() < .5) box(x, '#7b4a2c', 3, 20, 3, 2); }; break;
    case 'sofa': w = 34; h = 20; draw = x => { const sc = pk(['#5b3a3a', '#4a4a3a', '#3d4a4f']); box(x, shade(sc, -.2), 0, 0, 34, 8); box(x, sc, 0, 8, 34, 10); box(x, shade(sc, -.3), 0, 6, 5, 12); box(x, shade(sc, -.3), 29, 6, 5, 12); box(x, shade(sc, .12), 6, 9, 10, 1); box(x, shade(sc, .12), 18, 9, 10, 1); box(x, '#2a1f17', 1, 18, 3, 2); box(x, '#2a1f17', 30, 18, 3, 2); }; break;
    case 'tv': w = 18; h = 22; draw = x => { box(x, '#4e3725', 2, 14, 14, 8); box(x, '#3a3a38', 0, 0, 18, 15); box(x, '#151a1a', 2, 2, 11, 10); box(x, '#2a3a3a', 3, 3, 4, 2); box(x, '#8a8a80', 14, 3, 2, 2); box(x, '#8a8a80', 14, 7, 2, 2); }; break;
    case 'desk': w = 32; h = 20; draw = x => { box(x, '#5b6355', 0, 2, 32, 12); box(x, '#6e7766', 0, 2, 32, 2); box(x, '#454c40', 0, 12, 32, 8); box(x, '#3a4036', 22, 13, 9, 6); box(x, '#8a8a80', 26, 15, 2, 1); box(x, '#d8d4c4', 4, 4, 8, 6); box(x, '#c9c3b1', 6, 5, 7, 6); box(x, '#2a2b2d', 16, 4, 4, 3); }; break;
    case 'cabinet': w = 18; h = 26; draw = x => { box(x, '#55604f', 0, 0, 18, 26); box(x, '#67735f', 0, 0, 18, 3); for (let i = 0; i < 3; i++) { box(x, '#47503f', 1, 4 + i * 7, 16, 6); box(x, '#9a9a8a', 7, 6 + i * 7, 4, 1); } }; break;
    case 'medcab': w = 18; h = 24; draw = x => { box(x, '#d4d1c6', 0, 0, 18, 24); box(x, '#e6e3da', 0, 0, 18, 3); box(x, '#a9a69c', 8, 4, 1, 19); box(x, '#b3261e', 4, 8, 3, 1); box(x, '#b3261e', 5, 7, 1, 3); box(x, '#b3261e', 11, 8, 3, 1); box(x, '#b3261e', 12, 7, 1, 3); }; break;
    case 'safe': w = 18; h = 18; draw = x => { box(x, '#2f3436', 0, 0, 18, 18); box(x, '#454c4f', 0, 0, 18, 3); box(x, '#262a2c', 2, 4, 14, 12); box(x, '#8a8f8f', 8, 8, 3, 3); box(x, '#c2a26a', 13, 9, 2, 1); }; break;
    case 'toolbox': w = 18; h = 12; draw = x => { box(x, '#9a2a22', 0, 3, 18, 9); box(x, '#b8352b', 0, 3, 18, 2); box(x, '#3a3a38', 6, 0, 6, 3); box(x, '#6a1d17', 0, 10, 18, 2); }; break;
    case 'crate': w = 20; h = 18; draw = x => { box(x, '#7a5a38', 0, 0, 20, 18); box(x, '#8f6c45', 0, 0, 20, 4); box(x, '#5c4229', 0, 8, 20, 1); box(x, '#5c4229', 0, 13, 20, 1); box(x, '#5c4229', 2, 4, 2, 14); box(x, '#5c4229', 16, 4, 2, 14); }; break;
    case 'crate_mil': w = 28; h = 16; draw = x => { box(x, '#3f4a33', 0, 0, 28, 16); box(x, '#4e5b3f', 0, 0, 28, 4); box(x, '#2c3424', 0, 14, 28, 2); box(x, '#2c3424', 4, 4, 2, 10); box(x, '#2c3424', 22, 4, 2, 10); box(x, '#c9c3a0', 9, 7, 10, 1); box(x, '#c9c3a0', 9, 9, 6, 1); }; break;
    case 'barrel': w = 14; h = 18; draw = x => { const bc = pk(['#5b3a22', '#3f4a33', '#3d4a5b']); box(x, bc, 0, 2, 14, 16); box(x, shade(bc, .2), 0, 0, 14, 4); box(x, shade(bc, -.35), 1, 1, 12, 2); box(x, shade(bc, -.3), 0, 8, 14, 1); box(x, shade(bc, -.3), 0, 13, 14, 1); box(x, '#6a3d24', 3, 10, 3, 2); }; break;
    case 'locker': w = 14; h = 30; draw = x => { box(x, '#4f5d63', 0, 0, 14, 30); box(x, '#62727a', 0, 0, 14, 3); box(x, '#3e4a4f', 6, 3, 1, 27); for (let i = 0; i < 3; i++) box(x, '#2c3538', 2, 5 + i * 2, 3, 1); box(x, '#9aa0a0', 8, 14, 1, 3); }; break;
    case 'bag': w = 16; h = 11; draw = x => { const bc = pk(['#2e3a4a', '#4a3a2a', '#3a4a2e']); box(x, bc, 0, 2, 16, 9); box(x, shade(bc, .2), 1, 2, 14, 2); box(x, '#1a1a18', 5, 0, 6, 2); box(x, '#b5b2a8', 7, 5, 2, 1); }; break;
    case 'corpse': w = 28; h = 14; draw = x => { box(x, '#3a1814', 2, 9, 24, 5); box(x, '#4b5638', 6, 3, 12, 8); box(x, '#3b3f31', 18, 4, 8, 6); box(x, SKIN, 1, 4, 6, 6); box(x, '#4f3d2b', 0, 3, 4, 7); box(x, '#1d1a16', 25, 4, 3, 6); box(x, '#4b5638', 8, 1, 3, 3); }; break;
    case 'rug': w = 42; h = 28; draw = x => { const rc = pk(['#6b2a24', '#5a2a3a', '#3a3a5a']); box(x, rc, 0, 0, 42, 28); box(x, shade(rc, .25), 3, 3, 36, 22); box(x, rc, 6, 6, 30, 16); for (let i = 0; i < 6; i++) box(x, '#c2a26a', 9 + i * 5, 13, 2, 2); }; break;
    case 'well': w = 22; h = 30; draw = x => { box(x, '#4a3626', 2, 18, 18, 12); box(x, '#5b412c', 2, 18, 18, 3); box(x, '#0d0e0c', 5, 20, 12, 3); box(x, '#3a2a1e', 3, 6, 2, 13); box(x, '#3a2a1e', 17, 6, 2, 13); box(x, '#5a4f45', 0, 2, 22, 6); box(x, '#4a3f35', 0, 6, 22, 2); }; break;
    case 'hay': w = 28; h = 22; draw = x => { for (let yy = 0; yy < 22; yy++) for (let xx = 0; xx < 28; xx++) { const d = Math.hypot((xx - 14) / 14, (yy - 13) / 10); if (d < 1) { x.fillStyle = hash2(xx, yy, 5) < .3 ? '#7a6a32' : yy < 10 ? '#a8924a' : '#8f7c3e'; x.fillRect(xx, yy, 1, 1); } } }; break;
    case 'logs': w = 36; h = 18; draw = x => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) { const lx = 2 + j * 11 + i * 5, ly = 10 - i * 6; box(x, '#5b412c', lx, ly, 10, 7); box(x, '#a58256', lx + 2, ly + 1, 6, 5); box(x, '#7d5f3c', lx + 4, ly + 3, 2, 1); } }; break;
    case 'outhouse': w = 20; h = 34; draw = x => { box(x, '#4a3f35', 0, 0, 20, 8); box(x, '#5b5045', 1, 8, 18, 26); box(x, '#3a3129', 1, 8, 1, 26); box(x, '#3a3129', 18, 8, 1, 26); box(x, '#2a231d', 8, 13, 4, 3); box(x, '#2a231d', 9, 12, 2, 1); }; break;
    case 'bench': w = 24; h = 12; draw = x => { box(x, '#6b4c33', 0, 2, 24, 3); box(x, '#5b412c', 0, 5, 24, 3); box(x, '#2a2b2d', 2, 8, 2, 4); box(x, '#2a2b2d', 20, 8, 2, 4); }; break;
    case 'pole': w = 10; h = 64; draw = x => { box(x, '#4a3626', 3, 6, 4, 58); box(x, '#5b412c', 3, 6, 1, 58); box(x, '#3a2a1e', 0, 6, 10, 2); box(x, '#c9c3b1', 0, 4, 2, 2); box(x, '#c9c3b1', 8, 4, 2, 2); }; break;
    case 'lamp': w = 14; h = 56; draw = x => { box(x, '#3a3d3b', 6, 6, 2, 50); box(x, '#3a3d3b', 6, 4, 7, 2); box(x, '#2a2b2d', 9, 5, 4, 3); box(x, '#8a8a70', 10, 7, 2, 1); box(x, '#2a2b2d', 4, 52, 6, 4); }; break;
    case 'sign': w = 14; h = 30; draw = x => { box(x, '#8a8f8f', 6, 12, 2, 18); box(x, '#c9c3b1', 0, 0, 14, 12); box(x, '#b3261e', 1, 1, 12, 10); box(x, '#c9c3b1', 3, 5, 8, 2); }; break;
    case 'nest': w = 44; h = 32; draw = x => { const P = ['#2b2836', '#454056', '#615a78', '#8a80a6']; for (let yy = 0; yy < 32; yy++) for (let xx = 0; xx < 44; xx++) { let best = 9; for (const [cx2, cy2, r] of [[12, 20, 10], [26, 18, 12], [36, 23, 7], [20, 12, 7]]) best = Math.min(best, Math.hypot(xx - cx2, (yy - cy2) * 1.2) / r); if (best < 1) { const l = clamp(Math.round(3 - best * 2.4 - yy / 20 + hash2(xx, yy, 3) - .5), 0, 3); x.fillStyle = P[l]; x.fillRect(xx, yy, 1, 1); } } box(x, '#c79bff', 24, 15, 3, 2); box(x, '#c79bff', 11, 18, 2, 2); }; break;
    case 'mound': w = 22; h = 13; draw = x => { for (let yy = 0; yy < 9; yy++) for (let xx = 0; xx < 22; xx++) { const d = Math.hypot((xx - 11) / 11, (yy - 6) / 4.5); if (d < 1) box(x, d < .4 ? '#6a5640' : d < .75 ? '#5a4834' : '#47382a', xx, yy + 4, 1, 1); } box(x, '#3a2a1e', 15, 0, 2, 9); box(x, '#c9c3b1', 15, 0, 3, 2); box(x, '#2a2016', 6, 8, 2, 1); }; break;
    case 'bricks': w = 18; h = 10; draw = x => { box(x, '#6e3528', 1, 5, 7, 4); box(x, '#7d4030', 9, 5, 7, 4); box(x, '#5e2d22', 5, 1, 7, 4); box(x, '#8a4636', 5, 1, 7, 1); box(x, '#4a3a33', 1, 8, 15, 1); box(x, '#9a5a46', 10, 5, 5, 1); }; break;
    case 'pod': w = 16; h = 22; draw = x => { const P = ['#2b2836', '#454056', '#615a78', '#8a80a6']; for (let yy = 0; yy < 22; yy++) for (let xx = 0; xx < 16; xx++) { const d = Math.hypot((xx - 8) / 7, (yy - 12) / 10); if (d < 1) { x.fillStyle = P[clamp(Math.round(3 - d * 2.6 + (xx < 7 ? .5 : -.3)), 0, 3)]; x.fillRect(xx, yy, 1, 1); } } box(x, '#d7b4ff', 6, 9, 4, 5); box(x, '#f0e0ff', 7, 10, 2, 2); }; break;
  }
  if (!draw) { w = 12; h = 12; draw = x => box(x, '#f0f', 0, 0, 12, 12); }
  const { c, x } = mk(w + 2, h + 2); x.translate(1, 1); draw(x); outline(c, '#121310');
  return ART[k] = { c, ax: (w + 2) / 2, ay: h + 1, w, h };
}
// veículos: horizontais (orient 0) ou verticais (orient 1)
function vehicle(kind, color, orient, v = 0) {
  const k = `v${kind}${color}${orient}${v}`; if (ART[k]) return ART[k];
  const R2 = mulberry(v * 31 + kind.length), dims = { car: [58, 32], van: [62, 34], truck: [96, 40], btr: [88, 40], tractor: [50, 34], uaz: [54, 30] }[kind] || [58, 32];
  const [w, h] = dims, { c, x } = mk(w + 2, h + 2), b = (col, a, bb, ww, hh) => { x.fillStyle = col; x.fillRect(a + 1, bb + 1, ww, hh); };
  const C = color, Cd = shade(C, -.3), Cl = shade(C, .18), rust = '#5a3220';
  // rodas
  b('#141414', 6, 0, 10, 3); b('#141414', w - 16, 0, 10, 3); b('#141414', 6, h - 3, 10, 3); b('#141414', w - 16, h - 3, 10, 3);
  if (kind === 'car') { b(C, 0, 3, w, h - 6); b(Cl, 2, 3, w - 4, 2); b(Cd, 0, h - 7, w, 4); b(shade(C, -.12), 16, 6, 26, h - 14); b('#1b2226', 13, 7, 4, h - 16); b('#1b2226', 42, 7, 3, h - 16); b('#2a3438', 14, 8, 1, 3); b('#d8d2b0', w - 2, 6, 2, 3); b('#d8d2b0', w - 2, h - 10, 2, 3); b('#7a1e18', 0, 6, 2, 3); b('#7a1e18', 0, h - 10, 2, 3); }
  if (kind === 'van') { b(C, 0, 3, w, h - 6); b(Cl, 2, 3, w - 4, 2); b(Cd, 0, h - 7, w, 4); b('#1b2226', w - 12, 7, 5, h - 14); b(shade(C, -.1), 4, 6, w - 18, h - 13); b('#1b2226', 10, 5, 8, 2); b('#1b2226', 24, 5, 8, 2); b('#d8d2b0', w - 2, 7, 2, 3); }
  if (kind === 'truck') { b('#2f3a2a', 0, 3, 60, h - 6); b('#3c4a35', 2, 3, 56, 3); for (let i = 0; i < 6; i++) b('#28311f', 4 + i * 9, 6, 1, h - 12); b(C, 62, 4, 34, h - 8); b(Cl, 62, 4, 34, 2); b('#1b2226', 84, 8, 5, h - 16); b(Cd, 62, h - 8, 34, 4); }
  if (kind === 'btr') { b(C, 2, 3, w - 4, h - 6); b(Cl, 4, 4, w - 8, 3); b(Cd, 2, h - 8, w - 4, 5); b(shade(C, -.15), 30, 10, 22, 20); b('#1d221a', 38, 16, 8, 8); b('#1d221a', 52, 19, 30, 2); for (let i = 0; i < 4; i++) b('#141414', 8 + i * 20, 0, 12, 3), b('#141414', 8 + i * 20, h - 3, 12, 3); }
  if (kind === 'uaz') {
    // jipe soviético de capota de lona: capô à direita, estepe na traseira
    b(C, 0, 3, w, h - 6); b(Cl, 2, 3, w - 4, 2); b(Cd, 0, h - 7, w, 4);
    b('#5e5a44', 4, 5, 30, h - 10); b('#6b6750', 5, 6, 28, 2); for (let i = 0; i < 4; i++) b('#4d4a38', 8 + i * 7, 6, 1, h - 12);
    b('#1b2226', 35, 6, 3, h - 12); b('#2a3438', 35, 7, 1, 4); b(shade(C, -.08), 39, 5, 14, h - 10); b(Cd, 40, 9, 12, 1); b(Cd, 40, h - 11, 12, 1);
    b('#141414', -1, 10, 3, 10); b('#2b2b2b', 0, 12, 1, 6); b('#d8d2b0', w - 2, 6, 2, 3); b('#d8d2b0', w - 2, h - 10, 2, 3); b('#7a1e18', 0, 5, 2, 2); b('#7a1e18', 0, h - 8, 2, 2);
  }
  if (kind === 'tractor') { b('#141414', 2, 0, 14, 5); b('#141414', 2, h - 5, 14, 5); b(C, 0, 6, w - 6, h - 12); b(Cl, 0, 6, w - 6, 2); b('#2a2b2d', 6, 10, 14, h - 20); b('#1b2226', 8, 11, 10, h - 22); b(Cd, 24, 8, 22, h - 16); b('#2a2b2d', 40, 4, 3, 4); }
  for (let i = 0; i < 9; i++) { const rx = Math.floor(R2() * (w - 6)), ry = 4 + Math.floor(R2() * (h - 10)); b(rust, rx, ry, 2 + Math.floor(R2() * 4), 1 + Math.floor(R2() * 2)); }
  outline(c, '#0f100e');
  let out = c;
  if (orient === 1) { const r = mk(c.height, c.width); r.x.translate(c.height, 0); r.x.rotate(Math.PI / 2); r.x.drawImage(c, 0, 0); out = r.c; }
  return ART[k] = { c: out, w: out.width, h: out.height };
}

// ---------- cercas (por tile) ----------
function fenceTile(kind, horiz, v) {
  const k = `f${kind}${horiz ? 1 : 0}${v}`; if (ART[k]) return ART[k];
  let c;
  if (kind === 'wood') {
    if (horiz) { c = mk(32, 18); const x = c.x; for (let i = 0; i < 4; i++) { const tall = 13 + (hash2(i, v, 3) * 3 | 0); x.fillStyle = '#4e4840'; x.fillRect(i * 8 + 1, 18 - tall, 5, tall); x.fillStyle = '#625b51'; x.fillRect(i * 8 + 1, 18 - tall, 2, tall); x.fillStyle = '#3a352f'; x.fillRect(i * 8 + 1, 18 - tall, 5, 1); } x.fillStyle = '#3d3832'; x.fillRect(0, 7, 32, 2); x.fillRect(0, 13, 32, 2); }
    else { c = mk(8, 40); const x = c.x; x.fillStyle = '#4e4840'; x.fillRect(2, 0, 4, 40); x.fillStyle = '#625b51'; x.fillRect(2, 0, 1, 40); for (let i = 0; i < 5; i++) { x.fillStyle = '#3a352f'; x.fillRect(1, i * 8 + 2, 6, 2); } }
  } else if (kind === 'conc') { // cerca de concreto soviética
    if (horiz) { c = mk(32, 30); const x = c.x; x.fillStyle = '#7c7e78'; x.fillRect(0, 2, 32, 28); x.fillStyle = '#8f918a'; x.fillRect(0, 2, 32, 3); x.fillStyle = '#5f615b'; for (let i = 0; i < 4; i++) { const dx = i * 8 + 4; x.fillRect(dx - 2, 12, 4, 1); x.fillRect(dx - 1, 11, 2, 3); x.fillRect(dx - 3, 13, 6, 1); } x.fillStyle = '#6a6c66'; x.fillRect(0, 22, 32, 2); if (v % 4 === 0) { x.fillStyle = '#55574f'; x.fillRect(31, 2, 1, 28); } x.fillStyle = '#4a4c46'; x.fillRect(0, 28, 32, 2); if (hash2(v, 1) > .6) { x.fillStyle = '#5a4a3a'; x.fillRect(6 + v % 15, 16, 4, 3); } }
    else { c = mk(10, 46); const x = c.x; x.fillStyle = '#6f716b'; x.fillRect(1, 0, 8, 46); x.fillStyle = '#8f918a'; x.fillRect(1, 0, 3, 46); x.fillStyle = '#55574f'; x.fillRect(1, 44, 8, 2); }
  } else { // tela de arame
    if (horiz) { c = mk(32, 22); const x = c.x; x.fillStyle = 'rgba(150,155,150,.55)'; for (let i = 0; i < 32; i += 3) for (let j = 2; j < 20; j += 3) x.fillRect(i + (j % 2), j, 1, 1); x.fillStyle = '#5a5f5c'; x.fillRect(0, 2, 32, 1); x.fillRect(0, 2, 2, 20); }
    else { c = mk(6, 40); const x = c.x; x.fillStyle = '#5a5f5c'; x.fillRect(2, 0, 2, 40); x.fillStyle = 'rgba(150,155,150,.5)'; for (let j = 0; j < 40; j += 2) x.fillRect(1 + (j % 4 ? 2 : 0), j, 1, 1); }
  }
  outline(c.c, '#141512');
  return ART[k] = c.c;
}

// ---------- ícones procedurais (itens sem arte CC0) ----------
function procIcon(name) {
  const k = 'i' + name; if (ART[k]) return ART[k];
  const { c, x } = mk(32, 32), b = (col, a, bb, w, h) => { x.fillStyle = col; x.fillRect(a, bb, w, h); };
  switch (name) {
    // ---- etapa 4B ----
    case 'pilha': b('#2a2b2d', 10, 6, 12, 22); b('#3e8a4a', 10, 9, 12, 9); b('#5aa86a', 11, 9, 3, 9); b('#c8ced2', 14, 3, 4, 3); b('#e8e2d0', 12, 21, 8, 1); b('#1a1b1d', 10, 26, 12, 2); break;
    case 'pilha_r': b('#1e2a44', 10, 6, 12, 22); b('#2f4a8a', 10, 9, 12, 12); b('#4a6aaa', 11, 9, 3, 12); b('#c8ced2', 14, 3, 4, 3); b('#ffd24a', 16, 11, 3, 3); b('#ffd24a', 14, 14, 3, 3); b('#ffd24a', 15, 17, 2, 3); b('#1a1b1d', 10, 26, 12, 2); break;
    case 'dosimetro': b('#4a5240', 8, 4, 16, 26); b('#5a6450', 9, 4, 4, 26); b('#1a1b1d', 11, 7, 10, 7); b('#9ab87a', 12, 8, 8, 5); b('#2a2b2d', 15, 9, 1, 3); b('#c9a34a', 11, 18, 4, 4); b('#c9a34a', 17, 18, 4, 4); b('#2a2b2d', 12, 25, 8, 2); b('#8f969b', 22, 0, 2, 6); break;
    case 'detector': b('#2a2b2d', 2, 13, 8, 7); b('#3e4446', 2, 13, 8, 2); b('#6c7377', 9, 15, 14, 2); b('#8f969b', 9, 15, 14, 1); x.fillStyle = '#4a5240'; x.beginPath(); x.ellipse(26, 16, 5, 9, 0, 0, TAU); x.fill(); x.strokeStyle = '#c79bff'; x.lineWidth = 1; x.beginPath(); x.ellipse(26, 16, 3, 6, 0, 0, TAU); x.stroke(); b('#5bd15b', 4, 10, 2, 2); break;
    case 'radio_p': b('#3a3d3b', 7, 7, 18, 23); b('#4a4e4b', 8, 7, 4, 23); for (let i = 0; i < 4; i++) b('#1a1b1d', 10, 18 + i * 3, 12, 1); b('#c9a34a', 11, 10, 10, 4); b('#2a2b2d', 15, 11, 1, 2); b('#8f969b', 21, 0, 2, 8); b('#d1452b', 9, 9, 2, 2); break;
    case 'gazua': b('#5a3a22', 3, 19, 26, 8); b('#7a5232', 3, 19, 26, 2); for (let i = 0; i < 5; i++) { b('#c8ced2', 7 + i * 4, 5 + (i % 2) * 2, 1, 15); b('#c8ced2', 7 + i * 4 + (i % 2 ? -1 : 1), 5 + (i % 2) * 2, 2, 1); } break;
    case 'mola': x.strokeStyle = '#9aa0a6'; x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= 8; i++) x.lineTo(i % 2 ? 22 : 10, 4 + i * 3); x.stroke(); x.strokeStyle = '#c8ced2'; x.lineWidth = 1; x.beginPath(); for (let i = 0; i <= 8; i++) x.lineTo(i % 2 ? 21 : 11, 4 + i * 3); x.stroke(); break;
    case 'caixa_pb': b('#3e4446', 4, 7, 24, 21); b('#5f676b', 4, 7, 24, 4); b('#2a2b2d', 4, 25, 24, 3); b('#8f969b', 14, 5, 4, 3); b('#d9b13a', 12, 14, 8, 8); b('#2a2b2d', 14, 16, 4, 4); b('#d9b13a', 15, 17, 2, 2); break;
    case 'cinto': b('#5a3a22', 0, 13, 32, 7); b('#7a5232', 0, 13, 32, 2); b('#c9a34a', 1, 11, 5, 11); b('#5a3a22', 2, 14, 3, 5); for (const o of [9, 17, 25]) { b('#3a3f48', o, 10, 6, 12); b('#5a6270', o, 10, 6, 2); b('#c79bff', o + 2, 15, 2, 2); } break;
    case 'frag0': x.fillStyle = '#5e586c'; x.beginPath(); for (const [a, bb] of [[9, 7], [19, 5], [26, 11], [27, 21], [20, 27], [10, 26], [5, 17]]) x.lineTo(a, bb); x.closePath(); x.fill(); b('#8a82a0', 10, 9, 8, 4); x.strokeStyle = '#c79bff'; x.lineWidth = 1; x.beginPath(); x.moveTo(9, 18); x.lineTo(15, 15); x.lineTo(19, 20); x.lineTo(24, 16); x.stroke(); b('#f0e0ff', 15, 15, 1, 1); break;
    case 'frag1': for (const [a, bb, w, h] of [[13, 3, 6, 25], [6, 11, 6, 16], [20, 8, 6, 19]]) { b('#4a3a6a', a, bb, w, h); b('#8a72c0', a + 1, bb + 2, 2, h - 6); } b('#d9c8ff', 14, 6, 2, 6); b('#2a2438', 5, 26, 22, 3); break;
    case 'frag2': x.strokeStyle = '#5e586c'; x.lineWidth = 6; x.beginPath(); x.arc(16, 16, 9, 0, TAU); x.stroke(); x.strokeStyle = '#9a90b0'; x.lineWidth = 2; x.beginPath(); x.arc(16, 16, 10, 3.6, 5.4); x.stroke(); x.fillStyle = '#c79bff'; x.beginPath(); x.arc(16, 16, 2.5, 0, TAU); x.fill(); break;
    case 'frag3': x.fillStyle = '#56606a'; x.beginPath(); x.ellipse(16, 17, 12, 9, -.3, 0, TAU); x.fill(); x.strokeStyle = '#a8f0e0'; x.lineWidth = 1; x.beginPath(); for (let i = 0; i < 26; i++) { const a = i * .5, r = 1 + i * .35; x.lineTo(16 + Math.cos(a) * r, 17 + Math.sin(a) * r * .75); } x.stroke(); break;
    case 'cistamina': b('#c8ced2', 5, 8, 22, 17); b('#e8ecee', 5, 8, 22, 3); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { b('#d9b13a', 8 + i * 6, 13 + j * 6, 4, 4); b('#f0d878', 8 + i * 6, 13 + j * 6, 2, 1); } break;
    case 'injecao': b('#e8f0f0', 8, 13, 15, 6); b('#5ab06a', 9, 14, 10, 4); b('#2a2b2d', 22, 12, 2, 8); b('#8f969b', 24, 15, 6, 2); b('#2a2b2d', 29, 13, 2, 6); b('#c8ced2', 2, 15, 6, 1); break;
    case 'st_ct': x.fillStyle = '#b48cff'; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * TAU / 3; x.beginPath(); x.moveTo(16, 16); x.arc(16, 16, 13, a - .5, a + .5); x.closePath(); x.fill(); } x.fillStyle = '#1a1b1d'; x.beginPath(); x.arc(16, 16, 4, 0, TAU); x.fill(); x.fillStyle = '#b48cff'; x.beginPath(); x.arc(16, 16, 2, 0, TAU); x.fill(); break;
    case 'st_str': x.strokeStyle = '#ff9a5a'; x.lineWidth = 3; x.beginPath(); for (const [a, bb] of [[1, 17], [8, 17], [11, 8], [15, 26], [19, 5], [23, 21], [26, 17], [31, 17]]) x.lineTo(a, bb); x.stroke(); break;
    case 'st_bat': b('#e8e2d0', 4, 9, 22, 14); b('#1a1b1d', 6, 11, 18, 10); b('#e8e2d0', 26, 13, 3, 6); b('#e04a2a', 7, 12, 4, 8); break;
    case 'st_det': x.strokeStyle = '#7ee08a'; x.lineWidth = 2.5; for (let r = 5; r <= 15; r += 5) { x.beginPath(); x.arc(9, 23, r, -1.3, .1); x.stroke(); } b('#7ee08a', 7, 21, 4, 4); break;
    case 'pele': x.fillStyle = '#6e665c'; x.beginPath(); for (const [a, bb] of [[5, 6], [12, 9], [20, 9], [27, 6], [24, 13], [28, 21], [22, 22], [20, 28], [16, 25], [12, 28], [10, 22], [4, 21], [8, 13]]) x.lineTo(a, bb); x.closePath(); x.fill(); b('#8e867a', 11, 11, 10, 10); b('#a39a8c', 13, 13, 4, 6); b('#4e4840', 15, 9, 2, 16); break;
    case 'gordura': b('#e8e0c8', 7, 12, 18, 13); b('#f4eedc', 8, 12, 8, 4); b('#d0c6a8', 7, 22, 18, 3); b('#c9a07a', 18, 15, 5, 5); b('#e0d6b8', 12, 18, 4, 3); break;
    case 'key': b('#b9a34a', 4, 12, 9, 9); b('#2a2a22', 7, 15, 3, 3); b('#b9a34a', 13, 15, 15, 3); b('#b9a34a', 22, 18, 2, 4); b('#b9a34a', 26, 18, 2, 3); b('#e0cc70', 5, 12, 6, 2); break;
    case 'keycard': b('#2f4a6a', 3, 9, 26, 15); b('#c9c3b1', 5, 12, 10, 2); b('#d9b13a', 20, 14, 6, 5); b('#e8e2d0', 5, 16, 8, 1); break;
    case 'map': b('#c9bf9a', 3, 6, 26, 21); b('#a89c74', 11, 6, 1, 21); b('#a89c74', 20, 6, 1, 21); b('#5b7a4a', 5, 9, 5, 6); b('#4a6a8a', 22, 16, 5, 7); b('#8a2f24', 13, 12, 6, 1); b('#8a2f24', 15, 13, 1, 6); break;
    case 'dogtag': b('#8f969b', 7, 6, 14, 20); b('#c8ced2', 8, 7, 12, 2); b('#6c7377', 10, 12, 8, 1); b('#6c7377', 10, 15, 6, 1); b('#6c7377', 10, 18, 7, 1); b('#4c5256', 12, 2, 8, 1); b('#4c5256', 20, 3, 1, 4); break;
    case 'battery': b('#2a2b2d', 6, 8, 20, 18); b('#3e7a3a', 6, 12, 20, 8); b('#c8ced2', 10, 5, 3, 3); b('#c8ced2', 19, 5, 3, 3); b('#e0e0d0', 9, 15, 6, 1); break;
    case 'wires': x.strokeStyle = '#b3261e'; x.lineWidth = 2; x.beginPath(); x.arc(16, 16, 9, 0, 5.5); x.stroke(); x.strokeStyle = '#2f4a6a'; x.beginPath(); x.arc(16, 16, 5, 1, 6.2); x.stroke(); b('#d9b13a', 24, 10, 3, 2); break;
    case 'tube': b('#6c7377', 11, 22, 10, 6); b('#2a2b2d', 12, 27, 2, 3); b('#2a2b2d', 18, 27, 2, 3); b('rgba(190,210,220,.8)', 10, 5, 12, 18); b('#e8f0f0', 12, 7, 2, 10); b('#d06a2a', 14, 14, 4, 4); break;
    case 'circuit': b('#2f5a3a', 4, 6, 24, 20); b('#3e7a4a', 4, 6, 24, 2); b('#151515', 8, 11, 6, 5); b('#151515', 18, 15, 6, 6); b('#d9b13a', 6, 22, 20, 1); b('#d9b13a', 16, 9, 1, 12); b('#b3261e', 22, 9, 3, 3); break;
    case 'gtissue': b('#7a7f86', 6, 10, 20, 14); b('#9aa0a6', 8, 10, 14, 4); b('#5b4e6a', 10, 16, 8, 4); b('#c79bff', 19, 18, 3, 2); b('#c8ccd0', 6, 9, 20, 1); break;
    case 'implant': b('#3a3f48', 8, 8, 16, 16); b('#5a6270', 10, 10, 12, 12); b('#c79bff', 13, 13, 6, 6); b('#f0e0ff', 15, 15, 2, 2); b('#8a90a0', 4, 15, 4, 2); b('#8a90a0', 24, 15, 4, 2); break;
    case 'psicrystal': b('#4a3a6a', 12, 4, 8, 24); b('#7a62aa', 13, 6, 4, 18); b('#c79bff', 14, 8, 2, 8); b('#4a3a6a', 6, 14, 6, 12); b('#7a62aa', 7, 16, 3, 8); b('#4a3a6a', 21, 12, 6, 14); b('#9a82ca', 22, 14, 2, 8); break;
    case 'alloy': b('#5a6270', 4, 12, 24, 10); b('#8a90a0', 4, 12, 24, 3); b('#3a3f48', 4, 20, 24, 2); b('#c79bff', 10, 16, 12, 1); break;
    case 'cig': b('#c9c3b1', 7, 8, 18, 16); b('#b3261e', 7, 8, 18, 5); b('#e8e2d0', 9, 15, 14, 1); b('#d06a2a', 11, 5, 3, 3); b('#e8e2d0', 15, 5, 3, 3); break;
    case 'matches': b('#5a3a22', 8, 10, 16, 12); b('#c9a34a', 8, 10, 16, 3); b('#e8e2d0', 11, 15, 10, 4); b('#b3261e', 12, 7, 2, 3); break;
    case 'fuel': b('#3f4a33', 7, 6, 18, 22); b('#4e5b3f', 7, 6, 18, 3); b('#2c3424', 9, 10, 14, 1); b('#2c3424', 9, 20, 14, 1); b('#8a8f8f', 20, 3, 4, 3); b('#2a2b2d', 10, 3, 6, 2); break;
    case 'tushonka': b('#8f969b', 8, 9, 16, 16); b('#c8ced2', 8, 9, 16, 3); b('#2f4a6a', 8, 14, 16, 7); b('#e8e2d0', 11, 16, 10, 2); b('#6c7377', 8, 23, 16, 2); break;
    case 'condmilk': b('#8f969b', 9, 9, 14, 15); b('#4a6a9a', 9, 13, 14, 8); b('#e8e2d0', 11, 15, 10, 3); b('#c8ced2', 9, 9, 14, 2); break;
    case 'tape': b('#8f969b', 7, 7, 18, 18); b('#2a2b2d', 12, 12, 8, 8); b('#c8ced2', 7, 7, 18, 3); break;
    case 'bolts': for (let i = 0; i < 5; i++) { const a = 5 + (i % 3) * 8, bb = 8 + Math.floor(i / 3) * 10; b('#8f969b', a, bb, 6, 4); b('#6c7377', a + 2, bb + 4, 2, 6); } break;
    case 'tabuas': for (let i = 0; i < 3; i++) { const y = 7 + i * 6; b('#6b4c33', 2 + i, y, 27, 5); b('#8a6644', 2 + i, y, 27, 1); b('#4e3725', 2 + i, y + 4, 27, 1); b('#3a2a1e', 8 + i * 5, y + 2, 2, 1); b('#3a2a1e', 21 - i * 3, y + 1, 1, 2); } break;
    case 'pa': b('#4a5a3a', 13, 3, 6, 2); b('#6b4226', 15, 4, 2, 15); b('#5a3a22', 15, 4, 1, 15); b('#5f676b', 10, 18, 12, 11); b('#7d868b', 10, 18, 12, 2); b('#454c50', 11, 27, 10, 2); b('#8d969b', 12, 20, 1, 7); break;
    case 'nails': for (let i = 0; i < 6; i++) { b('#9aa0a6', 6 + i * 4, 8 + (i % 2) * 3, 1, 14); b('#6c7377', 5 + i * 4, 7 + (i % 2) * 3, 3, 1); } break;
    case 'watch': b('#2a1f17', 14, 3, 4, 26); b('#c9a34a', 9, 10, 14, 12); b('#e8e2d0', 11, 12, 10, 8); b('#2a2b2d', 16, 13, 1, 4); b('#2a2b2d', 16, 16, 3, 1); break;
    case 'chain': x.strokeStyle = '#d9b13a'; x.lineWidth = 2; for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(8 + i * 5, 10 + i * 4, 4, 2.5, .6, 0, TAU); x.stroke(); } break;
    case 'filter': b('#2a2b2d', 9, 6, 14, 20); b('#3e4446', 9, 6, 14, 3); for (let i = 0; i < 3; i++) b('#151515', 12 + i * 3, 12, 1, 10); break;
    case 'gunparts': b('#2b2c2e', 4, 12, 16, 5); b('#2b2c2e', 18, 8, 3, 14); b('#6c7377', 22, 18, 7, 3); b('#4a4c4e', 6, 20, 8, 6); break;
    case 'notes': b('#d8d2c0', 6, 4, 18, 24); b('#c2bca8', 8, 6, 18, 24); b('#6a6a60', 11, 10, 11, 1); b('#6a6a60', 11, 13, 9, 1); b('#6a6a60', 11, 16, 11, 1); b('#8a2f24', 11, 21, 6, 3); break;
    case 'photo': b('#e8e2d0', 6, 7, 20, 18); b('#4a4a44', 8, 9, 16, 12); b('#7a7a70', 12, 12, 5, 6); b('#9a9a90', 18, 11, 4, 4); break;
    case 'samogon': b('rgba(200,210,210,.7)', 11, 8, 10, 20); b('#e8f0f0', 12, 9, 2, 14); b('#2a1f17', 13, 4, 6, 4); b('#c9c3b1', 11, 16, 10, 6); break;
    case 'rig': b('#3a4030', 5, 6, 22, 20); b('#2a2e23', 5, 14, 22, 2); for (let i = 0; i < 4; i++) b('#4a5240', 6 + i * 5, 17, 4, 7); b('#2a2e23', 9, 3, 3, 4); b('#2a2e23', 20, 3, 3, 4); break;
    case 'pack_s': b('#4a4433', 7, 5, 18, 23); b('#5e5640', 8, 5, 16, 3); b('#3a3527', 9, 14, 14, 9); b('#2a2b2d', 14, 9, 4, 2); break;
    case 'pack_b': b('#3d4030', 5, 3, 22, 27); b('#4f523f', 6, 3, 20, 3); b('#2c2e22', 8, 10, 16, 2); b('#2c2e22', 7, 17, 18, 10); b('#4f523f', 9, 19, 6, 6); b('#4f523f', 17, 19, 6, 6); break;
    case 'pouch': b('#2a2b2d', 7, 8, 18, 18); b('#3e4446', 7, 8, 18, 4); b('#c9a34a', 14, 15, 4, 3); break;
    case 'flashlight': b('#2a2b2d', 6, 13, 16, 6); b('#8a8f8f', 21, 11, 6, 10); b('#e8e0a0', 26, 12, 1, 8); break;
    case 'grenade_f1': b('#3f4a33', 10, 10, 13, 16); b('#2c3424', 10, 15, 13, 1); b('#2c3424', 10, 20, 13, 1); b('#8a8f8f', 13, 5, 6, 5); b('#c9a34a', 19, 4, 5, 2); break;
    // ---- roupas ----
    case 'gorro': b('#4a5c48', 9, 8, 14, 3); b('#4a5c48', 7, 10, 18, 9); b('#5a6e57', 9, 10, 4, 8); b('#3a4a3a', 6, 18, 20, 7); for (let i = 0; i < 5; i++) b('#2c3a2c', 8 + i * 4, 19, 1, 6); b('#c9c3b1', 14, 4, 4, 4); b('#e8e2d0', 15, 4, 2, 2); break;
    case 'ushanka': b('#4a3a2a', 8, 7, 16, 9); b('#5a4632', 10, 7, 6, 3); b('#8a6a48', 5, 14, 22, 5); b('#a07c56', 6, 14, 20, 2); b('#7a5c3e', 4, 18, 6, 10); b('#7a5c3e', 22, 18, 6, 10); b('#8a6a48', 5, 19, 3, 8); b('#c9a34a', 15, 9, 2, 2); break;
    case 'telogreika': b('#3c4232', 2, 8, 6, 17); b('#3c4232', 24, 8, 6, 17); b('#454c3a', 7, 6, 18, 23); for (let y = 9; y < 29; y += 4) { b('#323828', 7, y, 18, 1); b('#323828', 2, y, 6, 1); b('#323828', 24, y, 6, 1); } b('#2a2e22', 15, 7, 2, 22); b('#2e3326', 11, 3, 10, 4); b('#8f969b', 13, 11, 1, 1); b('#8f969b', 13, 17, 1, 1); b('#8f969b', 13, 23, 1, 1); break;
    case 'sobretudo': b('#4e4a3c', 2, 8, 6, 16); b('#4e4a3c', 24, 8, 6, 16); b('#5a5446', 8, 5, 16, 26); b('#67604f', 9, 5, 3, 26); b('#3a2a1e', 8, 15, 16, 2); b('#c9a34a', 15, 15, 2, 2); for (let y = 8; y < 28; y += 5) { b('#c9a34a', 12, y, 1, 1); b('#c9a34a', 19, y, 1, 1); } b('#454033', 10, 2, 12, 4); b('#3a3529', 15, 5, 2, 26); break;
    case 'parka': b('#46553a', 2, 9, 6, 16); b('#46553a', 24, 9, 6, 16); b('#506244', 7, 7, 18, 23); b('#5c7050', 9, 8, 3, 21); b('#2a2e22', 15, 8, 2, 22); b('#a8987a', 8, 1, 16, 7); b('#c9bb98', 10, 2, 12, 2); b('#2a2b2d', 12, 4, 8, 3); b('#3a4630', 9, 20, 5, 4); b('#3a4630', 18, 20, 5, 4); break;
    case 'capa': x.fillStyle = '#4f5a3a'; x.beginPath(); x.moveTo(16, 3); x.lineTo(28, 29); x.lineTo(4, 29); x.closePath(); x.fill(); b('#3e4830', 12, 3, 8, 6); b('#6a7650', 14, 9, 2, 18); b('#6a7650', 18, 14, 1, 12); b('#2f3824', 4, 27, 24, 2); break;
    case 'luvas': for (const o of [2, 17]) { b('#4a4a44', o, 10, 11, 13); b('#5a5a52', o + 1, 10, 9, 2); for (let i = 0; i < 4; i++) b('#4a4a44', o + i * 3, 6, 2, 5); b('#4a4a44', o + 10, 13, 3, 5); b('#3a3a34', o, 21, 11, 4); } break;
    case 'valenki': for (const o of [3, 17]) { b('#6a665e', o, 3, 10, 22); b('#7a766c', o + 1, 3, 3, 20); b('#6a665e', o + (o < 10 ? -1 : 0), 22, 13, 6); b('#55524b', o, 27, 13, 2); b('#5a564f', o, 3, 10, 2); } break;
    case 'galocha': for (const o of [3, 17]) { b('#1e2022', o, 4, 10, 21); b('#34383b', o + 1, 4, 2, 19); b('#1e2022', o + (o < 10 ? -1 : 0), 22, 13, 6); b('#4a2a22', o, 26, 13, 3); b('#34383b', o, 4, 10, 2); } break;
    // ---- médicos e provisões novos ----
    case 'tourniquet': b('#1e2022', 4, 14, 24, 5); b('#34383b', 4, 14, 24, 1); b('#b3261e', 22, 12, 6, 9); b('#c9c3b1', 13, 8, 3, 17); b('#8f969b', 13, 8, 3, 2); break;
    case 'splint': b('#8a6a40', 6, 3, 6, 26); b('#a07c4e', 7, 3, 2, 26); b('#8a6a40', 20, 3, 6, 26); b('#a07c4e', 21, 3, 2, 26); for (const y of [7, 16, 25]) b('#d8d2c0', 4, y, 24, 3); break;
    case 'coffee': b('#5a3a22', 8, 8, 16, 20); b('#7a5232', 9, 8, 3, 20); b('#c9a34a', 8, 13, 16, 8); b('#3a2414', 11, 15, 10, 4); b('#2a2b2d', 7, 4, 18, 4); break;
    case 'tea': b('#2f5a3a', 6, 8, 20, 18); b('#3e7a4a', 6, 8, 20, 3); b('#d9b13a', 9, 14, 14, 6); b('#2f5a3a', 12, 16, 8, 2); b('#c9c3b1', 15, 4, 2, 4); break;
    case 'tea_c': b('#c9c3b1', 7, 12, 16, 15); b('#e8e2d0', 8, 12, 3, 14); b('#8a4a1e', 8, 13, 14, 3); b('#c9c3b1', 23, 15, 5, 2); b('#c9c3b1', 26, 15, 2, 8); b('#c9c3b1', 23, 21, 5, 2); b('#e8f0f0', 10, 3, 2, 6); b('#e8f0f0', 15, 5, 2, 5); break;
    case 'kasha': b('#a08a5a', 7, 7, 18, 21); b('#b8a06a', 8, 7, 4, 21); b('#7a6a44', 7, 5, 18, 3); b('#5a3a22', 10, 15, 12, 6); b('#e8e2d0', 12, 17, 8, 2); break;
    case 'kasha_c': b('#3a3d3b', 4, 14, 24, 13); b('#55594f', 4, 14, 24, 2); b('#8a5a32', 6, 15, 20, 4); b('#a06a3a', 9, 15, 5, 2); b('#2a2b2d', 1, 16, 4, 2); b('#2a2b2d', 27, 16, 4, 2); b('#e8f0f0', 11, 5, 2, 7); b('#e8f0f0', 17, 7, 2, 6); break;
    case 'primus': b('#b8923a', 7, 17, 18, 10); b('#d9b45a', 8, 17, 4, 10); b('#8a6a24', 7, 26, 18, 2); b('#3a3d3b', 8, 7, 2, 11); b('#3a3d3b', 22, 7, 2, 11); b('#3a3d3b', 6, 7, 20, 2); b('#6a6d6b', 14, 10, 4, 7); b('#4a8adf', 13, 8, 6, 2); b('#2a2b2d', 24, 20, 5, 2); break;
    case 'kerosene': b('#7a2a22', 9, 8, 14, 20); b('#9a3a2e', 10, 8, 3, 20); b('#d9b13a', 9, 14, 14, 6); b('#2a2b2d', 12, 16, 8, 2); b('#8f969b', 18, 4, 4, 4); break;
    case 'sewkit': b('#6b4c33', 5, 10, 22, 14); b('#7d5a3d', 5, 10, 22, 3); b('#c9c3b1', 9, 15, 4, 6); b('#b3261e', 15, 15, 4, 6); b('#2f4a6a', 21, 15, 3, 6); b('#e8e2d0', 8, 4, 1, 8); b('#e8e2d0', 7, 4, 3, 1); break;
    // ---- pentes ----
    case 'mag_pistol': b('#2a2b2d', 12, 4, 8, 24); b('#3e4446', 13, 4, 2, 24); b('#1a1b1d', 11, 26, 10, 3); b('#b88a4a', 14, 2, 4, 3); break;
    case 'mag_pistol_l': b('#2a2b2d', 12, 1, 8, 30); b('#3e4446', 13, 1, 2, 30); b('#1a1b1d', 11, 28, 10, 3); b('#6c7377', 13, 10, 6, 1); b('#6c7377', 13, 18, 6, 1); break;
    case 'mag_box': b('#2a2b2d', 10, 2, 12, 28); b('#3e4446', 11, 2, 3, 28); b('#1a1b1d', 9, 27, 14, 3); b('#b88a4a', 13, 0, 6, 3); for (let i = 0; i < 4; i++) b('#4a4c4e', 18, 6 + i * 6, 3, 2); break;
    case 'mag_box_s': b('#2a2b2d', 10, 6, 12, 22); b('#3e4446', 11, 6, 3, 22); b('#1a1b1d', 9, 25, 14, 3); b('#b88a4a', 13, 4, 6, 3); break;
    case 'mag_ak': x.fillStyle = '#5a3a22'; x.beginPath(); x.moveTo(10, 2); x.lineTo(20, 2); x.quadraticCurveTo(22, 18, 28, 29); x.lineTo(18, 30); x.quadraticCurveTo(12, 18, 10, 2); x.fill(); x.fillStyle = '#7a5232'; x.beginPath(); x.moveTo(11, 3); x.lineTo(14, 3); x.quadraticCurveTo(16, 18, 21, 29); x.lineTo(19, 29); x.quadraticCurveTo(13, 18, 11, 3); x.fill(); b('#b88a4a', 12, 0, 6, 3); break;
    case 'mag_ak_l': x.fillStyle = '#4a3a2a'; x.beginPath(); x.moveTo(11, 0); x.lineTo(19, 0); x.quadraticCurveTo(21, 20, 27, 31); x.lineTo(19, 31); x.quadraticCurveTo(13, 20, 11, 0); x.fill(); x.fillStyle = '#6a5440'; x.beginPath(); x.moveTo(12, 1); x.lineTo(14, 1); x.quadraticCurveTo(16, 20, 21, 31); x.lineTo(20, 31); x.quadraticCurveTo(14, 20, 12, 1); x.fill(); break;
    case 'mag_drum': x.fillStyle = '#2a2b2d'; x.beginPath(); x.arc(16, 18, 13, 0, TAU); x.fill(); x.fillStyle = '#3e4446'; x.beginPath(); x.arc(16, 18, 9, 0, TAU); x.fill(); x.fillStyle = '#1a1b1d'; x.beginPath(); x.arc(16, 18, 3, 0, TAU); x.fill(); b('#2a2b2d', 13, 1, 7, 7); b('#b88a4a', 14, 0, 5, 2); break;
    case 'mag_helix': b('#2a2b2d', 2, 11, 28, 11); b('#3e4446', 2, 11, 28, 3); for (let i = 0; i < 6; i++) b('#4a4c4e', 4 + i * 4, 15, 2, 6); b('#1a1b1d', 28, 9, 3, 15); break;
    // ---- acessórios ----
    case 'att_dot': b('#2a2b2d', 6, 12, 20, 10); b('#3e4446', 6, 12, 20, 2); b('#1a1b1d', 4, 22, 24, 3); b('#5a7a8a', 8, 14, 5, 6); b('#ff3a2a', 10, 16, 2, 2); break;
    case 'att_scope': b('#1a1b1d', 2, 11, 6, 10); b('#1a1b1d', 24, 10, 7, 12); b('#2a2b2d', 6, 13, 20, 6); b('#3e4446', 6, 13, 20, 2); b('#2a2b2d', 13, 8, 6, 5); b('#2a2b2d', 12, 19, 8, 6); b('#4a7aaa', 29, 12, 2, 8); break;
    case 'att_sup': b('#2a2b2d', 2, 12, 28, 9); b('#3e4446', 2, 12, 28, 2); b('#1a1b1d', 28, 12, 3, 9); b('#4a4c4e', 10, 14, 1, 6); b('#4a4c4e', 18, 14, 1, 6); break;
    case 'att_fh': b('#2a2b2d', 6, 12, 20, 9); b('#3e4446', 6, 12, 20, 2); for (let i = 0; i < 3; i++) b('#0d0e0c', 14 + i * 4, 14, 2, 7); break;
    case 'att_comp': b('#2a2b2d', 6, 12, 20, 9); b('#3e4446', 6, 12, 20, 2); for (let i = 0; i < 3; i++) b('#0d0e0c', 12 + i * 4, 12, 2, 3); b('#1a1b1d', 24, 10, 3, 13); break;
    case 'att_stock': x.fillStyle = '#6b4c33'; x.beginPath(); x.moveTo(2, 12); x.lineTo(14, 12); x.lineTo(30, 14); x.lineTo(30, 24); x.lineTo(14, 18); x.lineTo(2, 18); x.fill(); b('#7d5a3d', 2, 12, 12, 2); b('#2a2b2d', 28, 14, 3, 10); break;
    case 'att_stockf': b('#2a2b2d', 2, 12, 26, 3); b('#2a2b2d', 2, 21, 26, 3); b('#2a2b2d', 26, 12, 4, 12); b('#2a2b2d', 2, 12, 3, 12); b('#4a4c4e', 3, 13, 24, 1); break;
    case 'att_light': b('#2a2b2d', 4, 12, 18, 9); b('#3e4446', 4, 12, 18, 2); b('#4a4c4e', 21, 10, 7, 13); b('#e8e0a0', 27, 11, 2, 11); b('#1a1b1d', 8, 9, 6, 3); break;
    case 'att_laser': b('#2a2b2d', 6, 12, 16, 9); b('#3e4446', 6, 12, 16, 2); b('#1a1b1d', 8, 9, 6, 3); b('#ff3a2a', 22, 15, 9, 2); break;
    case 'att_grip': b('#1a1b1d', 6, 4, 20, 5); b('#2a2b2d', 11, 8, 10, 21); b('#3e4446', 12, 8, 3, 21); for (let i = 0; i < 4; i++) b('#1a1b1d', 11, 12 + i * 4, 10, 1); break;
    case 'gunkit': b('#3f4a33', 2, 9, 28, 17); b('#4e5b3f', 2, 9, 28, 3); b('#2c3424', 2, 23, 28, 3); b('#8f969b', 6, 14, 12, 2); b('#6c7377', 16, 12, 3, 6); b('#c9a34a', 21, 13, 6, 6); b('#2a2b2d', 12, 5, 8, 4); break;
    // ---- ícones de estado (HUD) ----
    case 'st_cold': x.strokeStyle = '#bfe4ff'; x.lineWidth = 3; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; x.beginPath(); x.moveTo(16 - Math.cos(a) * 12, 16 - Math.sin(a) * 12); x.lineTo(16 + Math.cos(a) * 12, 16 + Math.sin(a) * 12); x.stroke(); } b('#ffffff', 14, 14, 4, 4); break;
    case 'st_wet': for (const [a, bb] of [[8, 6], [18, 12], [10, 18]]) { b('#5aa8e0', a + 2, bb, 2, 3); b('#5aa8e0', a + 1, bb + 3, 4, 3); b('#5aa8e0', a, bb + 6, 6, 4); b('#bfe4ff', a + 1, bb + 6, 2, 2); } break;
    case 'st_frac': b('#e8e2d0', 9, 9, 14, 4); b('#e8e2d0', 5, 6, 5, 5); b('#e8e2d0', 5, 11, 5, 5); b('#e8e2d0', 9, 19, 14, 4); b('#e8e2d0', 22, 16, 5, 5); b('#e8e2d0', 22, 21, 5, 5); b('#ff5a3a', 14, 12, 3, 8); b('#ff5a3a', 17, 14, 2, 3); break;
    case 'st_pain': x.fillStyle = '#ffb03a'; x.beginPath(); x.moveTo(19, 2); x.lineTo(7, 18); x.lineTo(15, 18); x.lineTo(12, 30); x.lineTo(25, 12); x.lineTo(17, 12); x.closePath(); x.fill(); break;
    case 'st_fever': b('#e8e2d0', 13, 3, 6, 20); b('#e8e2d0', 11, 20, 10, 9); b('#d04a2a', 15, 10, 2, 14); b('#d04a2a', 13, 22, 6, 5); b('#8a8f8f', 19, 7, 3, 1); b('#8a8f8f', 19, 11, 3, 1); b('#8a8f8f', 19, 15, 3, 1); break;
    case 'st_sleep': x.fillStyle = '#c9c3ff'; x.font = 'bold 18px monospace'; x.fillText('Z', 3, 27); x.font = 'bold 13px monospace'; x.fillText('z', 16, 17); x.font = 'bold 10px monospace'; x.fillText('z', 24, 9); break;
    case 'st_food': b('#c99a4a', 5, 12, 22, 12); b('#e0b868', 6, 10, 20, 4); b('#a07832', 9, 15, 1, 6); b('#a07832', 15, 15, 1, 6); b('#a07832', 21, 15, 1, 6); break;
    case 'st_water': x.fillStyle = '#5aa8e0'; x.beginPath(); x.moveTo(16, 3); x.quadraticCurveTo(27, 18, 24, 23); x.arc(16, 22, 8, 0, Math.PI); x.quadraticCurveTo(5, 18, 16, 3); x.fill(); b('#bfe4ff', 11, 18, 3, 4); break;
    case 'st_weight': b('#6c7377', 8, 12, 16, 15); b('#8f969b', 9, 12, 4, 14); b('#6c7377', 11, 5, 10, 3); b('#6c7377', 11, 5, 3, 8); b('#6c7377', 18, 5, 3, 8); b('#2a2b2d', 12, 18, 8, 4); break;
    case 'st_sprain': b('#c9a07a', 10, 3, 7, 16); b('#c9a07a', 10, 17, 16, 8); b('#e8e2d0', 9, 12, 9, 7); b('#ff5a3a', 18, 19, 2, 2); b('#ff5a3a', 21, 17, 2, 2); break;
    case 'st_warm': x.fillStyle = '#ff8a3a'; x.beginPath(); x.moveTo(16, 2); x.quadraticCurveTo(28, 16, 22, 26); x.quadraticCurveTo(16, 32, 10, 26); x.quadraticCurveTo(4, 16, 16, 2); x.fill(); x.fillStyle = '#ffd27a'; x.beginPath(); x.moveTo(16, 12); x.quadraticCurveTo(22, 20, 19, 25); x.quadraticCurveTo(16, 28, 13, 25); x.quadraticCurveTo(10, 20, 16, 12); x.fill(); break;
    case 'st_pk': b('#e8e2d0', 6, 10, 20, 12); b('#4a8adf', 6, 10, 10, 12); b('#bfe4ff', 8, 12, 3, 3); break;
    case 'st_psi': x.strokeStyle = '#c79bff'; x.lineWidth = 2; for (let r = 4; r < 15; r += 4) { x.beginPath(); x.arc(16, 16, r, 0, TAU); x.stroke(); } b('#f0e0ff', 15, 15, 3, 3); break;
    case 'st_heart': b('#c83a2e', 6, 8, 8, 8); b('#c83a2e', 18, 8, 8, 8); b('#c83a2e', 5, 12, 22, 6); b('#c83a2e', 8, 18, 16, 4); b('#c83a2e', 11, 22, 10, 3); b('#c83a2e', 14, 25, 4, 2); b('#ff8b76', 8, 10, 3, 3); break;
    default: if (name.startsWith('ammo_')) { const col = { a918: '#b8a36a', a762: '#b88a4a', a545: '#7a8a5a', a12: '#a02a22', a762r: '#8a6a3a', a54518: '#c9b87a', a939: '#5a6a4a' }[name.slice(5)] || '#999'; b('#4a4433', 4, 10, 24, 16); b('#5e5640', 4, 10, 24, 3); for (let i = 0; i < 5; i++) { b(col, 6 + i * 4, 4 + (i % 2), 3, 7); b('#d9b13a', 6 + i * 4, 9 + (i % 2), 3, 2); } b('#c9c3b1', 8, 17, 16, 3); }
      else b('#f0f', 8, 8, 16, 16);
  }
  outline(c, '#111');
  return ART[k] = c;
}
