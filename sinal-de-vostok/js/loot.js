// SINAL DE VOSTOK — itens e inventário em grade: cada item ocupa células, empilha até um limite; bolsos, colete e mochila
// têm grade própria; recipientes do mapa abrem como grade e os itens se revelam um a um enquanto você vasculha.
import { mulberry } from './lib.js';

// w×h: células · st: pilha máxima · p: peso (kg, por unidade) · v: valor (₽) · cat: cor da célula
// slot: onde equipa · grid: espaço interno (mochila, colete) · cal: munição solta/caixa de um calibre
export const ITENS = {
  pao: { n: 'Pão preto', p: 0.3, v: 8, w: 1, h: 1, st: 1, cat: 'comida' },
  kasha: { n: 'Lata de kasha', p: 0.4, v: 20, w: 1, h: 1, st: 1, cat: 'comida' },
  tushonka: { n: 'Lata de tushonka', p: 0.4, v: 30, w: 1, h: 1, st: 1, cat: 'comida' },
  cha: { n: 'Chá em tijolo', p: 0.2, v: 15, w: 1, h: 1, st: 1, cat: 'comida' },
  vodka: { n: 'Garrafa de vodka', p: 0.7, v: 45, w: 1, h: 2, st: 1, cat: 'troca' },
  papirosy: { n: 'Maço de papirosy', p: 0.05, v: 12, w: 1, h: 1, st: 5, cat: 'troca' },
  fosforos: { n: 'Caixa de fósforos', p: 0.02, v: 4, w: 1, h: 1, st: 10, cat: 'troca' },
  velas: { n: 'Velas', p: 0.2, v: 6, w: 1, h: 1, st: 4, cat: 'troca' },
  pilhas: { n: 'Pilhas', p: 0.1, v: 18, w: 1, h: 1, st: 4, cat: 'material' },
  bandagem: { n: 'Bandagem', p: 0.05, v: 20, w: 1, h: 1, st: 1, cat: 'medico' },
  iodo: { n: 'Frasco de iodo', p: 0.1, v: 15, w: 1, h: 1, st: 1, cat: 'medico' },
  rublos: { n: 'Maço de rublos', p: 0.02, v: 25, w: 1, h: 1, st: 20, cat: 'dinheiro' },
  dolares: { n: 'Notas de dólar', p: 0.01, v: 120, w: 1, h: 1, st: 20, cat: 'dinheiro' },
  cassete: { n: 'Fita cassete', p: 0.05, v: 10, w: 1, h: 1, st: 1, cat: 'troca' },
  relogio: { n: 'Relógio de pulso', p: 0.05, v: 70, w: 1, h: 1, st: 1, cat: 'troca' },
  fio: { n: 'Rolo de fio de cobre', p: 0.6, v: 35, w: 2, h: 1, st: 1, cat: 'material' },
  lampada: { n: 'Lâmpada', p: 0.1, v: 6, w: 1, h: 1, st: 1, cat: 'material' },
  chave: { n: 'Chave inglesa', p: 0.8, v: 22, w: 2, h: 1, st: 1, cat: 'material' },
  fita: { n: 'Fita isolante', p: 0.1, v: 9, w: 1, h: 1, st: 1, cat: 'material' },
  parafusos: { n: 'Parafusos', p: 0.2, v: 7, w: 1, h: 1, st: 10, cat: 'material' },
  querosene: { n: 'Lata de querosene', p: 1.2, v: 30, w: 2, h: 2, st: 1, cat: 'material' },
  racao: { n: 'Ração militar', p: 0.7, v: 50, w: 2, h: 1, st: 1, cat: 'comida' },
  mascara: { n: 'Máscara de gás', p: 0.9, v: 80, w: 2, h: 2, st: 1, cat: 'equip' },
  mapa: { n: 'Mapa topográfico', p: 0.05, v: 40, w: 1, h: 1, st: 1, cat: 'troca' },
  radio: { n: 'Rádio portátil quebrado', p: 0.8, v: 35, w: 2, h: 2, st: 1, cat: 'material' },
  dosimetro: { n: 'Dosímetro', p: 0.4, v: 110, w: 1, h: 1, st: 1, cat: 'equip' },
  fragmento: { n: 'Fragmento violeta', p: 0.2, v: 400, w: 1, h: 1, st: 1, cat: 'raro', raro: true },
  tecido: { n: 'Amostra de tecido cinzento', p: 0.3, v: 250, w: 1, h: 1, st: 1, cat: 'raro', raro: true },
  bilhete: { n: 'Bilhete', p: 0.01, v: 0, w: 1, h: 1, st: 1, cat: 'nota', nota: true },
  // munição: caixa fechada e cartuchos soltos
  m918: { n: 'Caixa de 9×18', p: 0.3, v: 35, w: 1, h: 1, st: 1, cat: 'municao', cal: 'm918', caixa: 16 },
  municao: { n: 'Caixa de 7,62×39', p: 0.5, v: 60, w: 1, h: 1, st: 1, cat: 'municao', cal: 'municao', caixa: 20 },
  r918: { n: 'Cartuchos 9×18', p: 0.012, v: 2, w: 1, h: 1, st: 50, cat: 'municao', cal: 'm918' },
  r762: { n: 'Cartuchos 7,62×39', p: 0.016, v: 3, w: 1, h: 1, st: 60, cat: 'municao', cal: 'municao' },
  // armas e equipamento
  akm: { n: 'Fuzil AKM', p: 3.6, v: 600, w: 5, h: 2, st: 1, cat: 'arma', slot: 'prim', arma: 'akm' },
  pm: { n: 'Pistola Makarov PM', p: 0.8, v: 180, w: 2, h: 1, st: 1, cat: 'arma', slot: 'sec', arma: 'pm' },
  ushanka: { n: 'Ushanka', p: 0.3, v: 15, w: 2, h: 2, st: 1, cat: 'equip', slot: 'hat' },
  colete: { n: 'Colete de carga', p: 1.1, v: 90, w: 3, h: 3, st: 1, cat: 'equip', slot: 'rig', grid: [4, 2] },
  veshmeshok: { n: 'Mochila de lona', p: 0.9, v: 60, w: 3, h: 3, st: 1, cat: 'equip', slot: 'pack', grid: [5, 4] },
};
export const SOLTA = { m918: 'r918', municao: 'r762' };      // calibre → cartuchos soltos
// slots do personagem (silhueta) e atalhos rápidos (teclas 4–7: remédio e comida)
export const SLOTS = { hat: 'Cabeça', face: 'Rosto', coat: 'Casaco', armor: 'Colete balístico', rig: 'Colete de carga', pack: 'Mochila', prim: 'Arma principal', back: 'Segunda arma', sec: 'Pistola', melee: 'Faca' };
export const QUICK = ['q0', 'q1', 'q2', 'q3'];
export const ATALHO = new Set(['bandagem', 'iodo', 'tushonka', 'kasha', 'racao', 'pao']);
export const slotAccepts = (s, it) => { const d = ITENS[it.k]; return QUICK.includes(s) ? ATALHO.has(it.k) : d.slot === s || (s === 'back' && d.slot === 'prim'); };

// recipientes do mapa: grade de cada um
export const KINDS = {
  armario: { n: 'Armário', t: 'casa', g: [5, 4] }, bau: { n: 'Baú', t: 'casa', g: [5, 3] }, geladeira: { n: 'Geladeira', t: 'comida', g: [4, 4] },
  prateleira: { n: 'Prateleira', t: 'loja', g: [6, 2] }, caixote: { n: 'Caixote', t: 'ferramentas', g: [5, 3] }, ferramentas: { n: 'Caixa de ferramentas', t: 'ferramentas', g: [4, 2] },
  portamalas: { n: 'Porta-malas', t: 'carro', g: [6, 3] }, militar: { n: 'Caixa militar', t: 'militar', g: [6, 4] }, lixo: { n: 'Contêiner de lixo', t: 'lixo', g: [4, 3] },
  mochila: { n: 'Mochila abandonada', t: 'mochila', g: [5, 4] }, destrocos: { n: 'Destroços', t: 'estranho', g: [4, 3] },
  corpo: { n: 'Corpo do cinzento', t: 'estranho', g: [4, 3] }, restos: { n: 'Seus pertences', t: 'nada', g: [10, 8] }, chao: { n: 'No chão', t: 'nada', g: [6, 4] },
};
const TAB = {
  casa: [['pao', 3], ['kasha', 3], ['tushonka', 2], ['vodka', 2], ['cha', 2], ['papirosy', 3], ['fosforos', 4], ['velas', 3], ['rublos', 3], ['relogio', 1], ['cassete', 2], ['iodo', 1], ['bandagem', 1], ['m918', 1], ['bilhete', 3]],
  comida: [['pao', 2], ['kasha', 4], ['tushonka', 3], ['vodka', 2], ['cha', 2]],
  loja: [['kasha', 4], ['tushonka', 3], ['cha', 3], ['papirosy', 4], ['fosforos', 4], ['velas', 3], ['pilhas', 2], ['vodka', 3], ['rublos', 1]],
  ferramentas: [['chave', 3], ['fita', 3], ['parafusos', 4], ['fio', 2], ['lampada', 2], ['querosene', 2], ['pilhas', 1]],
  carro: [['querosene', 2], ['chave', 2], ['fita', 2], ['cassete', 3], ['mapa', 1], ['vodka', 1], ['rublos', 1], ['dolares', 1]],
  militar: [['municao', 4], ['m918', 3], ['racao', 3], ['mascara', 2], ['bandagem', 3], ['dosimetro', 1], ['mapa', 1], ['akm', 1], ['colete', 1], ['bilhete', 2]],
  lixo: [['lampada', 2], ['parafusos', 2], ['fio', 1], ['cassete', 2], ['papirosy', 1], ['bilhete', 1]],
  mochila: [['tushonka', 2], ['papirosy', 2], ['pilhas', 2], ['bandagem', 2], ['m918', 2], ['mapa', 1], ['rublos', 2], ['radio', 1], ['veshmeshok', 1], ['bilhete', 3]],
  estranho: [['fragmento', 3], ['tecido', 2], ['dosimetro', 1]],
  nada: [],
};
export const NOTAS = [
  '14 de outubro. A luz no céu outra vez, para os lados da floresta. O rádio só chia — mas é um chiado com ritmo. Kolya diz que é o exército. Eu não acho.',
  'Lena, se ler isto: fomos para a cidade no caminhão dos soldados. A Murka ficou. Deixei comida no armário e a chave com a vizinha da casa de baixo. — Mãe',
  'Administração do distrito. Aviso. Por ordem do comando militar, fica proibido o acesso à área a leste da estrada. Não tocar em objetos estranhos. Não beber a água da lagoa.',
  'Os soldados não voltaram da cratera. O sinal continua toda noite: três toques longos, um curto. A caixa d’água do colcoz tem a melhor vista. Não subam.',
  'Recibo de troca: 2 latas de tushonka por 1 caixa de pilhas. Volkov, posto da estrada. Pagamento em dólar, não aceito rublo.',
];

// ---------- grade ----------
let uidN = 1;
export const newGrid = (w, h) => ({ w, h, items: [] });
export function mkItem(k, n = 1) {
  const d = ITENS[k]; if (!d) throw new Error('item ' + k);
  const it = { u: 'i' + uidN++, k, n: Math.min(n, d.st), r: 0 };
  if (d.grid) it.g = newGrid(d.grid[0], d.grid[1]);
  return it;
}
export const dims = it => { const d = ITENS[it.k]; return it.r ? [d.h, d.w] : [d.w, d.h]; };
export function fits(g, x, y, w, h, ignore) {
  if (x < 0 || y < 0 || x + w > g.w || y + h > g.h) return false;
  for (const e of g.items) { if (e.it === ignore) continue; const [ew, eh] = dims(e.it); if (x < e.x + ew && x + w > e.x && y < e.y + eh && y + h > e.y) return false; }
  return true;
}
export function findSpot(g, it, ignore) {
  const d = ITENS[it.k];
  for (const r of d.w === d.h ? [0] : [0, 1]) { const [w, h] = r ? [d.h, d.w] : [d.w, d.h]; for (let y = 0; y <= g.h - h; y++) for (let x = 0; x <= g.w - w; x++) if (fits(g, x, y, w, h, ignore)) return { x, y, r }; }
  return null;
}
// adiciona (empilha primeiro); devolve quantos sobraram (0 = tudo entrou)
export function gridAdd(g, it) {
  const d = ITENS[it.k];
  if (d.st > 1) for (const e of g.items) { if (e.it === it || e.it.k !== it.k || e.it.n >= d.st || e.it.hidden || it.hidden) continue; const m = Math.min(it.n, d.st - e.it.n); e.it.n += m; it.n -= m; if (!it.n) return 0; }
  const s = findSpot(g, it); if (!s) return it.n;
  it.r = s.r; g.items.push({ it, x: s.x, y: s.y }); return 0;
}
export const gridRemove = (g, it) => { const i = g.items.findIndex(e => e.it === it); if (i >= 0) g.items.splice(i, 1); return i >= 0; };
// contêiner com coisas dentro não entra em outro contêiner
export const nestBad = it => !!(it.g && it.g.items.length);
export function itemWeight(it) { let w = ITENS[it.k].p * it.n; if (it.g) for (const e of it.g.items) w += itemWeight(e.it); return w; }

export class Loot {
  constructor(W) {
    this.W = W; this.open = null; this.timer = 0; this.rand = mulberry(31); this.notes = 0; this.cap = 28;
    this.eq = {}; this.pockets = newGrid(4, 1); this.kit();
  }
  // equipamento de quem entra na zona
  kit() {
    this.eq = this.vazio(); Object.assign(this.eq, { hat: mkItem('ushanka'), pack: mkItem('veshmeshok'), sec: mkItem('pm') });
    this.eq.sec.a = { mag: 8, travada: false, desgaste: 0.15, sabe: 'cheio' };
    this.pockets = newGrid(4, 1); gridAdd(this.pockets, mkItem('r918', 16));
  }
  arma(it) { // estado de uma arma achada: pente desconhecido
    it.a = { mag: 12 + Math.floor(this.rand() * 18), travada: false, desgaste: 0.35, sabe: '?' }; if (it.k === 'pm') it.a.mag = 3 + Math.floor(this.rand() * 6);
    return it;
  }
  vazio() { const e = {}; for (const s of [...Object.keys(SLOTS), ...QUICK]) e[s] = null; return e; }
  // grades que você carrega, na ordem em que se procura espaço
  carryGrids() { const r = [this.pockets]; for (const s of ['rig', 'pack']) if (this.eq[s] && this.eq[s].g) r.push(this.eq[s].g); return r; }
  weight() { let w = 0; for (const s in this.eq) if (this.eq[s]) w += itemWeight(this.eq[s]); for (const e of this.pockets.items) w += itemWeight(e.it); return w; }
  band() { const r = this.weight() / this.cap; return r <= 0.75 ? 0 : r <= 1 ? 1 : r <= 1.35 ? 2 : 3; }
  count(k) { let n = 0; for (const q of QUICK) if (this.eq[q] && this.eq[q].k === k) n += this.eq[q].n; for (const g of this.carryGrids()) for (const e of g.items) if (e.it.k === k) n += e.it.n; return n; }
  find(k) { for (const g of this.carryGrids()) for (const e of g.items) if (e.it.k === k) return { g, it: e.it, e }; return null; }
  // gasta n unidades; devolve quantas faltaram
  take(k, n) { for (const q of QUICK) { const it = this.eq[q]; if (n && it && it.k === k) { const m = Math.min(n, it.n); it.n -= m; n -= m; if (!it.n) this.eq[q] = null; } } for (const g of this.carryGrids()) for (const e of [...g.items].sort((a, b) => a.it.n - b.it.n)) { if (!n) return 0; if (e.it.k !== k) continue; const m = Math.min(n, e.it.n); e.it.n -= m; n -= m; if (!e.it.n) gridRemove(g, e.it); } return n; }
  carryAdd(it) { let left = it.n; if (nestBad(it)) return left; for (const g of this.carryGrids()) { left = gridAdd(g, it); if (!left) return 0; } return left; }
  // tudo o que você carrega, num monte (ao morrer)
  dump() {
    const out = []; for (const s in this.eq) if (this.eq[s]) out.push(this.eq[s]);
    for (const e of this.pockets.items) out.push(e.it); this.eq = this.vazio(); this.pockets = newGrid(4, 1);
    return out;
  }
  // ---- recipientes do mapa ----
  roll(L) {
    const K = KINDS[L.kind], g = newGrid(K.g[0], K.g[1]), t = TAB[K.t]; if (!t.length) return g;
    const tot = t.reduce((s, e) => s + e[1], 0);
    const r = this.rand(); let n = r < 0.12 ? 0 : r < 0.45 ? 1 : r < 0.75 ? 2 : r < 0.92 ? 3 : 4;
    if (L.kind === 'destrocos') n = 2 + Math.floor(this.rand() * 2);
    if (L.kind === 'corpo') n = 1 + Math.floor(this.rand() * 2);
    for (let i = 0; i < n; i++) {
      let x = this.rand() * tot, id = t[0][0]; for (const [k, w] of t) { x -= w; if (x <= 0) { id = k; break; } }
      if (id === 'bilhete' && this.notes >= NOTAS.length) continue;
      const it = mkItem(id); if (id === 'bilhete') it.nota = this.notes++; if (ITENS[id].arma) this.arma(it);
      if (ITENS[id].st > 1) it.n = 1 + Math.floor(this.rand() * Math.min(4, ITENS[id].st));
      it.hidden = true; if (gridAdd(g, it) && id === 'bilhete') this.notes--;
    }
    return g;
  }
  // um recipiente novo no mapa com estes itens (restos, chão), já vasculhado
  pile(kind, p, interior, items) {
    const K = KINDS[kind], g = newGrid(K.g[0], K.g[1]); for (const it of items) gridAdd(g, it);
    const L = { id: this.W.loot.length, kind, x: p.x, z: p.z, y: p.y, inside: interior, searched: true, grid: g }; this.W.loot.push(L); return L;
  }
  near(p, interior) {
    let best = null, bd = 1.75;
    for (const L of this.W.loot) {
      if (L.inside !== interior || L.vazio) continue;
      const d = Math.hypot(L.x - p.x, L.z - p.z); if (d < bd && Math.abs(L.y - p.y) < 1.6) { bd = d; best = L; }
    }
    return best;
  }
  start(L) { if (!L.grid) L.grid = this.roll(L); this.open = L; this.timer = this.hiddenLeft(L) ? 0.6 + this.rand() * 0.6 : 0; }
  close() { const L = this.open; this.open = null; if (L && L.kind === 'chao' && !L.grid.items.length) L.vazio = true; }
  hiddenLeft(L) { return L.grid.items.filter(e => e.it.hidden).length; }
  // revela o próximo item escondido; devolve true quando algo mudou
  update(dt, p, k = 1) {
    const L = this.open; if (!L) return false;
    if (Math.hypot(L.x - p.x, L.z - p.z) > 2.4) { this.close(); return true; }
    if (this.timer > 0) {
      this.timer -= dt * k;
      if (this.timer <= 0) {
        const e = L.grid.items.slice().sort((a, b) => a.y - b.y || a.x - b.x).find(e => e.it.hidden);
        if (e) delete e.it.hidden;
        this.timer = this.hiddenLeft(L) ? 0.7 + this.rand() * 0.8 : 0;
        if (!this.timer) L.searched = true;
        return true;
      }
    }
    return false;
  }
  get searching() { return !!this.open && this.timer > 0; }
}
