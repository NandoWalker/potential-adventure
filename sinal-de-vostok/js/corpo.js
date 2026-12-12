// SINAL DE VOSTOK — corpo por partes (você e os cinzentos): vida de cada parte, dano que transborda dos membros
// para o tórax e volumes de acerto presos aos ossos do esqueleto animado.
import * as THREE from 'three';

export const PARTES = ['cab', 'tor', 'be', 'bd', 'pe', 'pd'];
export const NOMES = { cab: 'Cabeça', tor: 'Tórax', be: 'Braço esq.', bd: 'Braço dir.', pe: 'Perna esq.', pd: 'Perna dir.' };
export const BRACO = p => p === 'be' || p === 'bd', PERNA = p => p === 'pe' || p === 'pd';

export function novoCorpo(max) { const c = {}; for (const k of PARTES) c[k] = { hp: max[k], max: max[k] }; return c; }
// aplica dano numa parte; membro já zerado passa o que sobra ao tórax. Morre quando cabeça ou tórax zeram.
export function ferirParte(c, parte, d) {
  const P = c[parte], antes = P.hp; P.hp = Math.max(0, P.hp - d);
  let resto = d - (antes - P.hp); if (resto > 0 && parte !== 'cab' && parte !== 'tor') { c.tor.hp = Math.max(0, c.tor.hp - resto); resto = 0; }
  return { zerou: antes > 0 && P.hp === 0, morto: c.cab.hp <= 0 || c.tor.hp <= 0 };
}
export const total = c => { let h = 0, m = 0; for (const k of PARTES) { h += c[k].hp; m += c[k].max; } return h / m; };

// volumes de acerto: cápsulas entre ossos (membros em dois segmentos) e uma esfera alongada na cabeça
const SEGS = [['tor', 'pelvis', 'neck_01'], ['be', 'upperarm_l', 'lowerarm_l'], ['be', 'lowerarm_l', 'hand_l'], ['bd', 'upperarm_r', 'lowerarm_r'], ['bd', 'lowerarm_r', 'hand_r'],
  ['pe', 'thigh_l', 'calf_l'], ['pe', 'calf_l', 'foot_l'], ['pd', 'thigh_r', 'calf_r'], ['pd', 'calf_r', 'foot_r']];
export function volumes(model, R) {
  const b = n => model.getObjectByName(n), list = [];
  for (const [p, a, c] of SEGS) { const A = b(a), C = b(c); if (A && C) list.push({ p, A, C, r: R[p] }); }
  const head = b('Head'), neck = b('neck_01'); if (head) list.push({ p: 'cab', A: head, C: null, neck, r: R.cab, up: R.cabUp });
  return list;
}
const va = new THREE.Vector3(), vc = new THREE.Vector3(), w0 = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
// primeira parte atravessada pelo raio (origem o, direção unitária d, até tmax); devolve { p, t } ou null
export function raioParte(vols, o, d, tmax) {
  let best = null;
  for (const V of vols) {
    V.A.getWorldPosition(va);
    if (V.C) V.C.getWorldPosition(vc);
    else { V.neck.getWorldPosition(vc); vc.subVectors(va, vc).normalize().multiplyScalar(V.up).add(va); }   // cabeça: do osso para cima
    // ponto mais próximo entre o raio e o segmento va–vc
    u.copy(d); v.subVectors(vc, va); w0.subVectors(o, va);
    const a = 1, bb = u.dot(v), c = v.dot(v), dd = u.dot(w0), e = v.dot(w0), den = a * c - bb * bb;
    let s = den > 1e-8 ? (bb * e - c * dd) / den : 0, q = den > 1e-8 ? (a * e - bb * dd) / den : 0;
    q = Math.max(0, Math.min(1, q)); s = Math.max(0, bb * q - dd);
    const px = o.x + d.x * s - (va.x + v.x * q), py = o.y + d.y * s - (va.y + v.y * q), pz = o.z + d.z * s - (va.z + v.z * q);
    const dist = Math.sqrt(px * px + py * py + pz * pz);
    if (dist < V.r && s < tmax) { const t = s - Math.sqrt(Math.max(0, V.r * V.r - dist * dist)); if (!best || t < best.t) best = { p: V.p, t: Math.max(0, t) }; }
  }
  return best;
}
