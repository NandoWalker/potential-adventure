// SINAL DE VOSTOK — saúde: sangramento leve e forte, dor, infecção, torção, fratura com tala, frio, radiação,
// proteção física e psi do que você veste, e o efeito de cada remédio.
import { ITENS } from './loot.js';
import { PARTES, BRACO, ferirParte } from './corpo.js';
import { clamp } from './lib.js';

const VESTE = ['hat', 'face', 'coat', 'armor', 'legs', 'hands', 'feet', 'rig', 'pack'];
// onde cada peça protege fisicamente
const COBRE = { hat: ['cab'], armor: ['tor'], coat: ['tor'] };

export class Saude {
  constructor(player, loot, W, atmos) { this.pl = player; this.loot = loot; this.W = W; this.atmos = atmos; this.reset(); }
  reset() {
    this.forte = [];          // partes com sangramento forte
    this.feridas = [];        // ferimentos ainda não desinfetados: segundos até infeccionar
    this.infec = false; this.torcao = false; this.talas = {}; this.garrote = {};
    this.dorT = 0;            // dor recente dos golpes (some sozinha)
    this.t = { analg: 0, promedol: 0, iodeto: 0, nausea: 0, estim: 0, cansaco: 0, calm: 0, vitam: 0, rebote: 0 };
    this.calor = 100; this.rad = 0; this.radRate = 0;
  }
  // ---- o que você veste ----
  pecas() { return VESTE.map(s => this.loot.eq[s]).filter(Boolean); }
  prot(k) { let v = 0; for (const it of this.pecas()) { const p = ITENS[it.k].prot; if (p && p[k]) v += p[k] * (k === 'fis' ? this.estado(it) : 1); } return v; }
  estado(it) { const p = ITENS[it.k].prot; return p && p.dur ? (it.dur ?? p.dur) / p.dur : 1; }
  tem(flag) { return this.pecas().some(it => ITENS[it.k][flag]); }
  ruido() { let m = 1; for (const it of this.pecas()) if (ITENS[it.k].ruido) m *= ITENS[it.k].ruido; return m; }
  barras() {   // para o menu: física (cabeça e tórax), frio, radiação, psi
    const fis = Math.max(...['hat', 'armor'].map(s => { const it = this.loot.eq[s], p = it && ITENS[it.k].prot; return p && p.fis ? p.fis * this.estado(it) : 0; }));
    return [['Física', clamp(fis / 0.65, 0, 1)], ['Frio', clamp(this.prot('frio') / 1.2, 0, 1)], ['Radiação', clamp(this.radProt() / 0.8, 0, 1)], ['Psi', clamp(this.psiProt() / 0.5, 0, 1)]];
  }
  radProt() { return Math.min(0.9, this.prot('rad') + (this.t.iodeto > 0 ? 0.3 : 0)); }
  psiProt() { return Math.min(0.8, this.prot('psi') + (this.t.calm > 0 ? 0.4 : 0)); }
  // dano físico absorvido pelo capacete/colete da parte atingida (e o desgaste da peça)
  absorver(parte, d) {
    for (const s in COBRE) {
      if (!COBRE[s].includes(parte)) continue; const it = this.loot.eq[s], p = it && ITENS[it.k].prot; if (!p || !p.fis) continue;
      const k = p.fis * this.estado(it); it.dur = Math.max(0, (it.dur ?? p.dur) - d * 0.6); d *= 1 - k;
    }
    return d;
  }
  // ---- estados ----
  // perna zerada sem tala: manca (promedol esconde enquanto dura)
  fratura() { return ['pe', 'pd'].some(p => this.pl.corpo[p].hp <= 0 && !this.talas[p]) && !(this.t.promedol > 0); }
  pernaRuim() { return ['pe', 'pd'].some(p => this.pl.corpo[p].hp <= 0) || this.torcao; }
  podeCorrer() { return !this.fratura() && !['pe', 'pd'].some(p => this.pl.corpo[p].hp <= 0 && this.talas[p] === 1 && !(this.t.promedol > 0)) && !this.tem('semCorrer') && this.calor > 15; }
  vel() {
    let v = 1; if (this.fratura()) v *= 0.6; else if (this.torcao && !(this.t.promedol > 0)) v *= 0.8;
    if (this.t.estim > 0) v *= 1.15; if (this.t.cansaco > 0) v *= 0.9; for (const it of this.pecas()) if (ITENS[it.k].lento) v *= ITENS[it.k].lento;
    return v;
  }
  bracoFerido() { return ['be', 'bd'].some(p => this.pl.corpo[p].hp <= 0 || this.garrote[p]); }
  dor() {
    if (this.t.analg > 0) return 0;
    let d = Math.min(1, this.dorT); for (const p of PARTES) if (this.pl.corpo[p].hp <= 0) d = Math.max(d, 0.6);
    if (this.torcao) d = Math.max(d, 0.3); return d;
  }
  frio() { return this.calor < 40; }
  // dispersão extra: dor, frio (pior sem luvas), náusea, braço ferido
  tremor() {
    let m = 1 + this.dor() * 0.6; if (this.frio()) m *= this.tem('luvas') ? 1.15 : 1.35; if (this.t.nausea > 0) m *= 1.4; if (this.bracoFerido()) m *= 1.6;
    return m;
  }
  recarga() { let m = this.bracoFerido() ? 1.4 : 1; for (const it of this.pecas()) if (ITENS[it.k].recarga) m *= ITENS[it.k].recarga; if (this.frio() && !this.tem('luvas')) m *= 1.2; return m; }
  mira() { return this.t.calm > 0 ? 0.7 : 1; }   // calmante: firma a mira mais devagar
  capVida() { return 1 - Math.min(0.6, this.rad / 200); }   // radiação reduz a vida máxima
  // ---- ao ser ferido ----
  ferido(parte, d, sangra) {
    this.dorT = Math.min(1, this.dorT + d / 30);
    if (sangra) this.feridas.push(90);
    if (sangra === 'forte' && !this.forte.includes(parte)) this.forte.push(parte);
  }
  // ---- passo do tempo ----
  update(dt, ctx) {
    const pl = this.pl; if (pl.dead) return;
    for (const k in this.t) if (this.t[k] > 0) { this.t[k] -= dt; if (this.t[k] <= 0) this.acabou(k); }
    this.dorT = Math.max(0, this.dorT - dt * 0.04);
    // sangramento forte drena a parte (membro com garrote não sangra)
    for (const p of this.forte) if (!this.garrote[p] && ferirParte(pl.corpo, p, 3.5 * dt).morto) { pl.morrer(); return; }
    // ferida sem desinfetar infecciona; infecção drena devagar e corta a cura pela metade
    for (let i = 0; i < this.feridas.length; i++) { this.feridas[i] -= dt; if (this.feridas[i] <= 0) { this.infec = true; this.feridas.splice(i--, 1); ctx.aviso('Uma ferida infeccionou.'); } }
    if (this.infec && ferirParte(pl.corpo, 'tor', 0.15 * dt).morto) { pl.morrer(); return; }
    pl.curaK = (this.infec ? 0.5 : 1) * (this.t.vitam > 0 ? 1.5 : 1);
    // torção: correr pesado em terreno ruim
    if (!this.torcao && ctx.correndo && this.loot.band() >= 1 && Math.random() < dt * (this.tem('firme') ? 0.003 : 0.008)) { this.torcao = true; ctx.aviso('Você torceu o tornozelo.'); }
    // frio: noite, chuva, vento e roupa molhada esfriam; dentro de casa e com roupa, aquece
    const A = this.atmos, chuva = A.mix[1] * (this.tem('chuva') ? 0.3 : 1), ambiente = 0.25 + 0.5 * A.night + 0.45 * chuva + (pl.interior >= 0 ? -0.6 : 0);
    const isol = this.prot('frio') + (this.tem('chuvaPe') ? 0.05 * A.mix[1] : 0) - (this.tem('molha') ? 0.15 * A.mix[1] : 0);
    const liquido = ambiente - isol; this.calor = clamp(this.calor - liquido * dt * (liquido > 0 ? 0.4 : 0.8), 0, 100);
    if (this.calor < 15 && ferirParte(pl.corpo, 'tor', 0.3 * dt).morto) { pl.morrer(); return; }
    // radiação: perto do disco caído; a proteção corta o que entra; some muito devagar
    const c = this.W.crash, dc = c ? Math.hypot(pl.pos.x - c.x, pl.pos.z - c.z) : 999;
    this.radRate = dc < 28 ? 2.2 * (1 - dc / 28) ** 1.5 * (1 - this.radProt()) : 0;
    this.rad = Math.max(0, this.rad + this.radRate * dt - 0.01 * dt);
    const cap = this.capVida(); for (const p of PARTES) { const P = pl.corpo[p]; P.hp = Math.min(P.hp, P.max * cap); }
    pl.capK = cap;
  }
  acabou(k) {
    if (k === 'estim') this.t.cansaco = 60;
    if (k === 'promedol') { this.t.rebote = 20; this.pl.psi = Math.max(this.pl.psi, 0.4); }
  }
  // ---- usar um remédio: devolve a mensagem ou null se não serve agora ----
  podeUsar(k) {
    const m = ITENS[k].med, pl = this.pl; if (!m) return null;
    const leves = pl.sangraEm.length, fortes = this.forte.length, membroForte = this.forte.some(p => p !== 'tor' && p !== 'cab');
    if (m.forteMembro && !membroForte) return 'Não há sangramento forte num braço ou perna.';
    if (m.forte && !fortes && !leves && !Object.keys(this.garrote).length) return 'Não há sangramento.';
    if (m.tala && !['pe', 'pd', 'be', 'bd'].some(p => pl.corpo[p].hp <= 0 && !(this.talas[p] >= m.tala))) return 'Não há fratura para imobilizar.';
    if (m.cirurgia && !PARTES.some(p => pl.corpo[p].hp <= 0)) return 'Nenhum membro precisa de cirurgia.';
    if (m.antibio && !this.infec) return 'Não há infecção.';
    if (m.sutura && !leves) return 'Não há corte para suturar.';
    if (m.desinf && !m.cura && !this.feridas.length && !this.infec) return 'Não há ferida para desinfetar.';
    if (m.leve && !m.forte && !m.analg && !m.torcao && !leves) return fortes ? 'Isso não segura um sangramento forte.' : 'Não há sangramento.';
    if (m.torcao && !this.torcao && !leves) return 'Não há torção nem sangramento.';
    return '';
  }
  aplicar(k) {
    const m = ITENS[k].med, pl = this.pl, msg = [];
    if (m.leve && pl.sangraEm.length) { pl.estancar(); msg.push('sangramento estancado'); }
    if (m.forte && (this.forte.length || Object.keys(this.garrote).length)) { this.forte = []; this.garrote = {}; msg.push('sangramento forte contido'); }
    if (m.forteMembro) { const p = this.forte.find(p => p !== 'tor' && p !== 'cab'); if (p) { this.forte = this.forte.filter(x => x !== p); if (m.garrote) this.garrote[p] = 1; msg.push(BRACO(p) ? 'garrote no braço' : 'garrote na perna'); } }
    if (m.torcao && this.torcao) { this.torcao = false; msg.push('tornozelo enfaixado'); }
    if (m.tala) { const p = ['pe', 'pd', 'be', 'bd'].find(p => pl.corpo[p].hp <= 0 && !(this.talas[p] >= m.tala)); if (p) { this.talas[p] = m.tala; msg.push('membro imobilizado'); } }
    if (m.cirurgia) { const p = PARTES.find(p => pl.corpo[p].hp <= 0); if (p) { pl.corpo[p].hp = pl.corpo[p].max * 0.3; delete this.talas[p]; delete this.garrote[p]; this.forte = this.forte.filter(x => x !== p); if (m.sujo && Math.random() < 0.5) this.feridas.push(40); msg.push('cirurgia feita'); } }
    if (m.desinf) { if (this.feridas.length) msg.push('ferida desinfetada'); this.feridas = []; }
    if (m.antibio && this.infec) { this.infec = false; msg.push('infecção tratada'); }
    if (m.sutura && pl.sangraEm.length) { const p = pl.sangraEm.pop(); pl.sangra = pl.sangraEm.length; pl.corpo[p].hp = Math.min(pl.corpo[p].max, pl.corpo[p].hp + 10); msg.push('corte suturado'); }
    if (m.cura) pl.cura += m.cura;
    if (m.analg) { this.t.analg = Math.max(this.t.analg, m.analg); msg.push('a dor passa'); }
    if (m.promedol) this.t.promedol = m.promedol;
    if (m.iodeto) this.t.iodeto = Math.max(this.t.iodeto, m.iodeto);
    if (m.antirrad) { this.rad = Math.max(0, this.rad - m.antirrad); this.t.nausea = 30; msg.push('náusea'); }
    if (m.estim) { this.t.estim = m.estim; this.t.cansaco = 0; }
    if (m.calm) this.t.calm = m.calm;
    if (m.vitam) this.t.vitam = m.vitam;
    if (m.colirio) pl.psi = 0;
    return msg.length ? msg.join(', ') : 'feito';
  }
  // ---- estados para a tela ----
  status() {
    const L = [], pl = this.pl;
    if (this.forte.length) L.push(['sg', 'sangramento forte']);
    if (pl.sangraEm.length) L.push(['sg', `sangrando${pl.sangraEm.length > 1 ? ' ×' + pl.sangraEm.length : ''}`]);
    if (['pe', 'pd'].some(p => pl.corpo[p].hp <= 0)) L.push(['sg', this.talas.pe || this.talas.pd ? 'perna na tala' : 'perna fraturada']);
    if (['be', 'bd'].some(p => pl.corpo[p].hp <= 0)) L.push(['sg', 'braço inutilizado']);
    if (Object.keys(this.garrote).length) L.push(['sg', 'garrote']);
    if (this.torcao) L.push(['sg', 'torção']);
    if (this.infec) L.push(['sg', 'infecção']); else if (this.feridas.length) L.push(['am', 'ferida suja']);
    if (this.dor() > 0.25) L.push(['sg', 'dor']);
    if (this.calor < 15) L.push(['fr', 'congelando']); else if (this.frio()) L.push(['fr', 'com frio']);
    if (this.radRate > 0.05) L.push(['rd', 'radiação']);
    if (this.rad > 10) L.push(['rd', `dose ${Math.round(this.rad)}`]);
    if (this.t.nausea > 0) L.push(['rd', 'náusea']);
    if (this.t.analg > 0) L.push(['cu', 'analgésico']);
    if (this.t.estim > 0) L.push(['cu', 'estimulado']); if (this.t.cansaco > 0) L.push(['am', 'cansado']);
    if (this.t.calm > 0) L.push(['cu', 'calmo']);
    return L;
  }
}
