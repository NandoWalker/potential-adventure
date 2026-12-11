// SINAL DE VOSTOK — saque: itens, tabelas por tipo de contêiner, busca com itens que aparecem aos poucos e mochila por peso.
import { mulberry } from './lib.js';

export const ITENS = {
  pao: { n: 'Pão preto', p: 0.3, v: 8 }, kasha: { n: 'Lata de kasha', p: 0.4, v: 20 }, tushonka: { n: 'Lata de tushonka', p: 0.4, v: 30 },
  cha: { n: 'Chá em tijolo', p: 0.2, v: 15 }, vodka: { n: 'Garrafa de vodka', p: 0.7, v: 45 }, papirosy: { n: 'Maço de papirosy', p: 0.05, v: 12 },
  fosforos: { n: 'Caixa de fósforos', p: 0.02, v: 4 }, velas: { n: 'Velas', p: 0.2, v: 6 }, pilhas: { n: 'Pilhas', p: 0.1, v: 18 },
  bandagem: { n: 'Bandagem', p: 0.05, v: 20 }, iodo: { n: 'Frasco de iodo', p: 0.1, v: 15 }, rublos: { n: 'Maço de rublos', p: 0.02, v: 25 },
  dolares: { n: 'Notas de dólar', p: 0.01, v: 120 }, cassete: { n: 'Fita cassete', p: 0.05, v: 10 }, relogio: { n: 'Relógio de pulso', p: 0.05, v: 70 },
  fio: { n: 'Rolo de fio de cobre', p: 0.6, v: 35 }, lampada: { n: 'Lâmpada', p: 0.1, v: 6 }, chave: { n: 'Chave inglesa', p: 0.8, v: 22 },
  fita: { n: 'Fita isolante', p: 0.1, v: 9 }, parafusos: { n: 'Parafusos', p: 0.2, v: 7 }, querosene: { n: 'Lata de querosene', p: 1.2, v: 30 },
  municao: { n: 'Caixa de 7,62×39', p: 0.5, v: 60 }, racao: { n: 'Ração militar', p: 0.7, v: 50 }, mascara: { n: 'Máscara de gás', p: 0.9, v: 80 },
  mapa: { n: 'Mapa topográfico', p: 0.05, v: 40 }, radio: { n: 'Rádio portátil quebrado', p: 0.8, v: 35 }, dosimetro: { n: 'Dosímetro', p: 0.4, v: 110 },
  fragmento: { n: 'Fragmento violeta', p: 0.2, v: 400, raro: true }, tecido: { n: 'Amostra de tecido cinzento', p: 0.3, v: 250, raro: true },
  bilhete: { n: 'Bilhete', p: 0.01, v: 0, nota: true },
  m918: { n: 'Caixa de 9×18', p: 0.3, v: 35 }, akm: { n: 'Fuzil AKM', p: 3.6, v: 600, arma: true },
};
export const KINDS = {
  armario: { n: 'Armário', t: 'casa' }, bau: { n: 'Baú', t: 'casa' }, geladeira: { n: 'Geladeira', t: 'comida' },
  prateleira: { n: 'Prateleira', t: 'loja' }, caixote: { n: 'Caixote', t: 'ferramentas' }, ferramentas: { n: 'Caixa de ferramentas', t: 'ferramentas' },
  portamalas: { n: 'Porta-malas', t: 'carro' }, militar: { n: 'Caixa militar', t: 'militar' }, lixo: { n: 'Contêiner de lixo', t: 'lixo' },
  mochila: { n: 'Mochila abandonada', t: 'mochila' }, destrocos: { n: 'Destroços', t: 'estranho' },
  corpo: { n: 'Corpo do cinzento', t: 'estranho' }, restos: { n: 'Seus pertences', t: 'nada' },
};
const TAB = {
  casa: [['pao', 3], ['kasha', 3], ['tushonka', 2], ['vodka', 2], ['cha', 2], ['papirosy', 3], ['fosforos', 4], ['velas', 3], ['rublos', 3], ['relogio', 1], ['cassete', 2], ['iodo', 1], ['bandagem', 1], ['m918', 1], ['bilhete', 3]],
  comida: [['pao', 2], ['kasha', 4], ['tushonka', 3], ['vodka', 2], ['cha', 2]],
  loja: [['kasha', 4], ['tushonka', 3], ['cha', 3], ['papirosy', 4], ['fosforos', 4], ['velas', 3], ['pilhas', 2], ['vodka', 3], ['rublos', 1]],
  ferramentas: [['chave', 3], ['fita', 3], ['parafusos', 4], ['fio', 2], ['lampada', 2], ['querosene', 2], ['pilhas', 1]],
  carro: [['querosene', 2], ['chave', 2], ['fita', 2], ['cassete', 3], ['mapa', 1], ['vodka', 1], ['rublos', 1], ['dolares', 1]],
  militar: [['municao', 4], ['m918', 3], ['racao', 3], ['mascara', 2], ['bandagem', 3], ['dosimetro', 1], ['mapa', 1], ['akm', 1], ['bilhete', 2]],
  lixo: [['lampada', 2], ['parafusos', 2], ['fio', 1], ['cassete', 2], ['papirosy', 1], ['bilhete', 1]],
  mochila: [['tushonka', 2], ['papirosy', 2], ['pilhas', 2], ['bandagem', 2], ['m918', 2], ['mapa', 1], ['rublos', 2], ['radio', 1], ['bilhete', 3]],
  estranho: [['fragmento', 3], ['tecido', 2], ['dosimetro', 1]],
  nada: [['pao', 1]],
};
export const NOTAS = [
  '14 de outubro. A luz no céu outra vez, para os lados da floresta. O rádio só chia — mas é um chiado com ritmo. Kolya diz que é o exército. Eu não acho.',
  'Lena, se ler isto: fomos para a cidade no caminhão dos soldados. A Murka ficou. Deixei comida no armário e a chave com a vizinha da casa de baixo. — Mãe',
  'Administração do distrito. Aviso. Por ordem do comando militar, fica proibido o acesso à área a leste da estrada. Não tocar em objetos estranhos. Não beber a água da lagoa.',
  'Os soldados não voltaram da cratera. O sinal continua toda noite: três toques longos, um curto. A caixa d’água do colcoz tem a melhor vista. Não subam.',
  'Recibo de troca: 2 latas de tushonka por 1 caixa de pilhas. Volkov, posto da estrada. Pagamento em dólar, não aceito rublo.',
];

export class Loot {
  constructor(W) { this.W = W; this.onTake = null; this.inv = []; this.cap = 28; this.open = null; this.timer = 0; this.rand = mulberry(31); this.notes = 0; }
  weight() { return this.inv.reduce((s, it) => s + ITENS[it.id].p * it.n, 0); }
  value() { return this.inv.reduce((s, it) => s + ITENS[it.id].v * it.n, 0); }
  roll(L) {
    const t = TAB[KINDS[L.kind].t], tot = t.reduce((s, e) => s + e[1], 0), out = [];
    const r = this.rand(); let n = r < 0.12 ? 0 : r < 0.45 ? 1 : r < 0.75 ? 2 : r < 0.92 ? 3 : 4;
    if (L.kind === 'destrocos') n = 2 + Math.floor(this.rand() * 2);
    if (L.kind === 'corpo') n = 1 + Math.floor(this.rand() * 2);
    for (let i = 0; i < n; i++) {
      let x = this.rand() * tot, id = t[0][0]; for (const [k, w] of t) { x -= w; if (x <= 0) { id = k; break; } }
      if (id === 'bilhete') { if (this.notes < NOTAS.length) out.push({ id, nota: this.notes++ }); }
      else out.push({ id });
    }
    return out;
  }
  near(p, interior) {
    let best = null, bd = 1.75;
    for (const L of this.W.loot) {
      if (L.inside !== interior) continue;
      const d = Math.hypot(L.x - p.x, L.z - p.z); if (d < bd && Math.abs(L.y - p.y) < 1.6) { bd = d; best = L; }
    }
    return best;
  }
  start(L) {
    if (!L.items) { L.items = this.roll(L); L.shown = 0; }
    this.open = L; this.timer = L.shown < L.items.length ? 0.6 + this.rand() * 0.6 : 0;
    if (!L.items.length) this.timer = 1.1;
  }
  close() { this.open = null; }
  // devolve true quando algo mudou (para redesenhar o painel)
  update(dt, p) {
    const L = this.open; if (!L) return false;
    if (Math.hypot(L.x - p.x, L.z - p.z) > 2.4) { this.close(); return true; }
    if (this.timer > 0) {
      this.timer -= dt;
      if (this.timer <= 0) {
        if (L.shown < L.items.length) { L.shown++; this.timer = L.shown < L.items.length ? 0.7 + this.rand() * 0.8 : 0; }
        if (L.shown >= L.items.length) { L.searched = true; this.timer = 0; }
        return true;
      }
    }
    return false;
  }
  get searching() { return !!this.open && this.timer > 0; }
  take(i) {
    const L = this.open; if (!L || i >= L.shown) return 'ok';
    const it = L.items[i], def = ITENS[it.id];
    if (!(def.arma && this.onTake && this.onTake(it, true)) && this.weight() + def.p > this.cap + 1e-6) return 'cheia';
    L.items.splice(i, 1); L.shown--;
    if (this.onTake && this.onTake(it)) return 'equipado';
    if (def.nota) this.inv.push({ id: it.id, n: 1, nota: it.nota });
    else { const s = this.inv.find(x => x.id === it.id); if (s) s.n++; else this.inv.push({ id: it.id, n: 1 }); }
    return def.raro ? 'raro' : 'ok';
  }
  takeAll() { let r = 'ok'; for (let i = (this.open ? this.open.shown : 0) - 1; i >= 0; i--) { const x = this.take(i); if (x === 'cheia') r = 'cheia'; else if (x === 'raro' && r !== 'cheia') r = 'raro'; } return r; }
  drop(i) { const it = this.inv[i]; if (!it) return; if (--it.n <= 0) this.inv.splice(i, 1); }
}
