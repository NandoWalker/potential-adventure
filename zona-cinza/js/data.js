'use strict';
// ============ ZONA CINZA — dados: itens, armas, comerciantes, missões, base, skills ============
// ic: chave de ícone CC0 (Project Cordon) ou 'p:nome' (ícone procedural). w,h: tamanho na grade. p: preço base (₽). wt: kg. st: pilha máx.
const CAL = {
  '9x18': { n: '9x18 PM', ic: 'p:ammo_a918', dmg: 1, pen: .1 }, '7.62x25': { n: '7.62x25 TT', ic: 'p:ammo_a918', dmg: 1.05, pen: .25 },
  '7.62x38R': { n: '7.62x38R Nagant', ic: 'p:ammo_a918', dmg: 1, pen: .15 }, '12ga': { n: '12/70 chumbo', ic: 'p:ammo_a12', dmg: 1, pen: 0 },
  '5.45x39': { n: '5.45x39', ic: 'p:ammo_a545', dmg: 1, pen: .4 }, '7.62x39': { n: '7.62x39', ic: 'p:ammo_a762', dmg: 1, pen: .45 },
  '7.62x54R': { n: '7.62x54R', ic: 'p:ammo_a762r', dmg: 1, pen: .65 },
};
const I = {
  // ---- dinheiro ----
  rub: { n: 'Rublos', ic: 'ruble', w: 1, h: 1, p: 1, wt: 0, st: 50000, cat: 'dinheiro', d: 'Moeda corrente da zona. Fica no depósito.' },
  usd: { n: 'Dólares', ic: 'usd', w: 1, h: 1, p: 120, wt: 0, st: 500, cat: 'dinheiro', d: 'Valem mais que rublos para os contrabandistas.' },
  // ---- armas de fogo ----
  makarov: { n: 'PM Makarov', ic: 'makarov', w: 2, h: 1, p: 9000, wt: .73, cat: 'arma', slot: 'sec', wp: { cls: 'pistol', cal: '9x18', mag: 8, dmg: 27, rate: .17, spread: 3.6, reload: 1.7, range: 420, noise: 540, auto: false, recoil: 2 } },
  tokarev: { n: 'TT-33', ic: 'tokarev', w: 2, h: 1, p: 13000, wt: .85, cat: 'arma', slot: 'sec', wp: { cls: 'pistol', cal: '7.62x25', mag: 8, dmg: 33, rate: .18, spread: 3.2, reload: 1.8, range: 460, noise: 600, auto: false, recoil: 3 } },
  nagant: { n: 'Revólver Nagant', ic: 'nagant', w: 2, h: 1, p: 8000, wt: .8, cat: 'arma', slot: 'sec', wp: { cls: 'pistol', cal: '7.62x38R', mag: 7, dmg: 36, rate: .32, spread: 2.8, reload: 3.6, range: 440, noise: 420, auto: false, recoil: 3 } },
  izh81: { n: 'IZh-81 (espingarda)', ic: 'izh81', w: 5, h: 1, p: 19000, wt: 3.4, cat: 'arma', slot: 'prim', wp: { cls: 'shotgun', cal: '12ga', mag: 4, dmg: 12, pellets: 8, rate: .75, spread: 8, reload: 3, range: 300, noise: 760, auto: false, recoil: 9 } },
  bizon: { n: 'PP-19 Bizon', ic: 'bizon', w: 3, h: 1, p: 34000, wt: 2.7, cat: 'arma', slot: 'prim', wp: { cls: 'smg', cal: '9x18', mag: 64, dmg: 24, rate: .086, spread: 4.6, reload: 3.1, range: 430, noise: 560, auto: true, recoil: 1.2 } },
  aks74u: { n: 'AKS-74U', ic: 'aks74u', w: 3, h: 1, p: 44000, wt: 2.7, cat: 'arma', slot: 'prim', wp: { cls: 'smg', cal: '5.45x39', mag: 30, dmg: 35, rate: .08, spread: 3.4, reload: 2.6, range: 520, noise: 720, auto: true, recoil: 2 } },
  akm: { n: 'AKM', ic: 'ak47', w: 4, h: 1, p: 58000, wt: 3.3, cat: 'arma', slot: 'prim', wp: { cls: 'rifle', cal: '7.62x39', mag: 30, dmg: 45, rate: .1, spread: 2.6, reload: 2.8, range: 620, noise: 800, auto: true, recoil: 3 } },
  mosin: { n: 'Mosin-Nagant', ic: 'mosin', w: 5, h: 1, p: 30000, wt: 4, cat: 'arma', slot: 'prim', wp: { cls: 'sniper', cal: '7.62x54R', mag: 5, dmg: 95, rate: 1.25, spread: .8, reload: 4.2, range: 820, noise: 880, auto: false, recoil: 8 } },
  svd: { n: 'SVD Dragunov', ic: 'svd', w: 5, h: 1, p: 125000, wt: 4.3, cat: 'arma', slot: 'prim', wp: { cls: 'sniper', cal: '7.62x54R', mag: 10, dmg: 88, rate: .38, spread: .6, reload: 3, range: 880, noise: 900, auto: false, recoil: 6 } },
  // ---- corpo a corpo ----
  knife: { n: 'Faca de caça', ic: 'dagger', w: 1, h: 2, p: 2500, wt: .3, cat: 'branca', slot: 'melee', ml: { dmg: 22, rate: .42, reach: 26, spr: 'knife' } },
  pipe: { n: 'Cano de aço', ic: 'pipe', w: 1, h: 3, p: 1500, wt: 1.2, cat: 'branca', slot: 'melee', ml: { dmg: 26, rate: .6, reach: 32, spr: 'pipe' } },
  crowbar: { n: 'Pé de cabra', ic: 'crowbar', w: 1, h: 3, p: 3500, wt: 1.5, cat: 'branca', slot: 'melee', ml: { dmg: 31, rate: .62, reach: 32, spr: 'crowbar' } },
  hatchet: { n: 'Machadinha', ic: 'hatchet', w: 1, h: 2, p: 4500, wt: .9, cat: 'branca', slot: 'melee', ml: { dmg: 35, rate: .55, reach: 28, spr: 'axe' } },
  machete: { n: 'Facão', ic: 'machete', w: 1, h: 3, p: 7000, wt: .8, cat: 'branca', slot: 'melee', ml: { dmg: 40, rate: .5, reach: 32, spr: 'machete' } },
  fireaxe: { n: 'Machado de incêndio', ic: 'fireaxe', w: 1, h: 3, p: 9000, wt: 2.2, cat: 'branca', slot: 'melee', ml: { dmg: 52, rate: .85, reach: 34, spr: 'axe' } },
  sledge: { n: 'Marreta', ic: 'sledge', w: 1, h: 4, p: 11000, wt: 4.5, cat: 'branca', slot: 'melee', ml: { dmg: 66, rate: 1.1, reach: 34, spr: 'sledge' } },
  // ---- munição ----
  a918: { n: 'Munição 9x18 PM', ic: 'p:ammo_a918', w: 1, h: 1, p: 45, wt: .01, st: 60, cat: 'munição', am: '9x18' },
  a76225: { n: 'Munição 7.62x25 TT', ic: 'p:ammo_a918', w: 1, h: 1, p: 65, wt: .01, st: 60, cat: 'munição', am: '7.62x25', tint: 'hue-rotate(30deg)' },
  a76238: { n: 'Munição 7.62x38R', ic: 'p:ammo_a918', w: 1, h: 1, p: 55, wt: .012, st: 50, cat: 'munição', am: '7.62x38R', tint: 'hue-rotate(-30deg)' },
  a12: { n: 'Cartuchos 12/70', ic: 'p:ammo_a12', w: 1, h: 1, p: 80, wt: .04, st: 20, cat: 'munição', am: '12ga' },
  a545: { n: 'Munição 5.45x39', ic: 'p:ammo_a545', w: 1, h: 1, p: 130, wt: .011, st: 60, cat: 'munição', am: '5.45x39' },
  a76239: { n: 'Munição 7.62x39', ic: 'p:ammo_a762', w: 1, h: 1, p: 160, wt: .016, st: 60, cat: 'munição', am: '7.62x39' },
  a76254: { n: 'Munição 7.62x54R', ic: 'p:ammo_a762r', w: 1, h: 1, p: 320, wt: .022, st: 40, cat: 'munição', am: '7.62x54R' },
  f1: { n: 'Granada F-1', ic: 'grenade', w: 1, h: 1, p: 9000, wt: .6, cat: 'granada', gr: { dmg: 140, r: 95 } },
  // ---- proteção ----
  hardhat: { n: 'Capacete de obra', ic: 'helm_hard', w: 2, h: 2, p: 3000, wt: .4, cat: 'proteção', slot: 'helm', ar: { cls: 1, dur: 25 } },
  ssh68: { n: 'Capacete SSh-68', ic: 'helm_army', w: 2, h: 2, p: 14000, wt: 1.5, cat: 'proteção', slot: 'helm', ar: { cls: 2, dur: 35 } },
  k6b7: { n: 'Capacete 6B7', ic: 'helm_kevlar', w: 2, h: 2, p: 42000, wt: 1.3, cat: 'proteção', slot: 'helm', ar: { cls: 3, dur: 40 } },
  v6b2: { n: 'Colete 6B2', ic: 'vest', w: 3, h: 3, p: 26000, wt: 4.8, cat: 'proteção', slot: 'armor', ar: { cls: 2, dur: 45 } },
  v6b3: { n: 'Colete 6B3TM', ic: 'vest', w: 3, h: 3, p: 78000, wt: 7.2, cat: 'proteção', slot: 'armor', ar: { cls: 4, dur: 60 }, tint: 'hue-rotate(60deg) saturate(.6) brightness(.85)' },
  gp5: { n: 'Máscara de gás GP-5', ic: 'gasmask', w: 2, h: 2, p: 12000, wt: .9, cat: 'proteção', slot: 'mask', psi: .4, d: 'Os Grays atacam a mente. A máscara reduz 40% do dano psíquico.' },
  pmk: { n: 'Máscara PMK', ic: 'gasmask2', w: 2, h: 2, p: 38000, wt: 1, cat: 'proteção', slot: 'mask', psi: .6, d: 'Filtro militar. Reduz 60% do dano psíquico.' },
  // ---- equipamentos-contêiner ----
  rig: { n: 'Colete de carga', ic: 'p:rig', w: 2, h: 2, p: 9000, wt: .8, cat: 'equipamento', slot: 'rig', grid: [4, 2] },
  sacola: { n: 'Sacola esportiva', ic: 'p:pack_s', w: 3, h: 2, p: 4000, wt: .5, cat: 'equipamento', slot: 'pack', grid: [4, 3], look: 'small' },
  mochila: { n: 'Mochila de lona', ic: 'p:pack_s', w: 3, h: 3, p: 11000, wt: .9, cat: 'equipamento', slot: 'pack', grid: [5, 4], look: 'small', tint: 'sepia(.5)' },
  rd54: { n: 'Mochila RD-54', ic: 'p:pack_b', w: 4, h: 4, p: 32000, wt: 1.4, cat: 'equipamento', slot: 'pack', grid: [5, 6], look: 'big' },
  pouch: { n: 'Bolsa de documentos', ic: 'p:pouch', w: 2, h: 2, p: 0, wt: .2, cat: 'seguro', slot: 'pouch', grid: [2, 2], nosell: 1, d: 'Contêiner seguro: o que está aqui volta com você mesmo se morrer.' },
  maleta: { n: 'Maleta segura', ic: 'p:pouch', w: 3, h: 3, p: 0, wt: .6, cat: 'seguro', slot: 'pouch', grid: [3, 3], nosell: 1, tint: 'sepia(.7) saturate(2)', d: 'Contêiner seguro maior (3x3).' },
  // ---- médicos ----
  bandage: { n: 'Bandagem', ic: 'bandage', w: 1, h: 1, p: 1400, wt: .05, cat: 'médico', med: { bleed: 1, hp: 4, time: 2.2 } },
  ai2: { n: 'Kit AI-2', ic: 'medkit', w: 1, h: 1, p: 6500, wt: .15, cat: 'médico', med: { hp: 100, time: 2.8, res: 1 } },
  medbox: { n: 'Estojo médico', ic: 'medcrate', w: 2, h: 1, p: 22000, wt: .6, cat: 'médico', med: { hp: 300, bleed: 1, time: 3.5, res: 1 } },
  pills: { n: 'Analgésicos', ic: 'pills', w: 1, h: 1, p: 3500, wt: .05, cat: 'médico', med: { regen: 30, time: 1.2 } },
  stim: { n: 'Estimulante', ic: 'injection', w: 1, h: 1, p: 15000, wt: .05, cat: 'médico', med: { stim: 60, time: 1.5 } },
  lebedev: { n: 'Soro Lebedeva', ic: 'injection', w: 1, h: 1, p: 48000, wt: .05, cat: 'médico', med: { psiImm: 120, regen: 60, time: 1.5 }, tint: 'hue-rotate(200deg)', d: 'Feito com tecido cinzento. Imunidade psíquica por 2 min.' },
  // ---- comida e bebida ----
  water: { n: 'Garrafa de água', ic: 'water', w: 1, h: 2, p: 1800, wt: .6, cat: 'provisão', fd: { hy: 60, time: 2.5 } },
  lemon: { n: 'Limonada', ic: 'tonic', w: 1, h: 2, p: 2200, wt: .5, cat: 'provisão', fd: { hy: 40, en: 15, time: 2 } },
  tushonka: { n: 'Carne enlatada', ic: 'p:tushonka', w: 1, h: 1, p: 3200, wt: .35, cat: 'provisão', fd: { en: 55, hy: -10, time: 3 } },
  bread: { n: 'Pão preto', ic: 'bread', w: 1, h: 1, p: 1600, wt: .3, cat: 'provisão', fd: { en: 40, hy: -5, time: 2.5 } },
  condmilk: { n: 'Leite condensado', ic: 'p:condmilk', w: 1, h: 1, p: 2600, wt: .4, cat: 'provisão', fd: { en: 45, hy: -5, time: 2.5 } },
  potato: { n: 'Batatas', ic: 'potato', w: 1, h: 1, p: 600, wt: .5, cat: 'provisão', fd: { en: 15, time: 2 } },
  stew: { n: 'Ensopado', ic: 'meat', w: 1, h: 1, p: 6000, wt: .5, cat: 'provisão', fd: { en: 90, hy: 10, time: 3 } },
  racao: { n: 'Ração de campanha', ic: 'p:tushonka', w: 1, h: 2, p: 9000, wt: .8, cat: 'provisão', fd: { en: 100, hy: 30, time: 3.5 }, tint: 'hue-rotate(80deg)' },
  samogon: { n: 'Samogon', ic: 'p:samogon', w: 1, h: 2, p: 5000, wt: .7, cat: 'provisão', fd: { hy: -10, en: 5, time: 2, psiImm: 45 }, d: 'Destilado caseiro. Dizem que os Grays não leem mente bêbada (45 s).' },
  // ---- materiais e escambo ----
  scrap: { n: 'Sucata de metal', ic: 'ingot', w: 2, h: 1, p: 2500, wt: 1.2, cat: 'material' },
  firewood: { n: 'Lenha', ic: 'log', w: 2, h: 1, p: 1200, wt: 1.5, cat: 'material' },
  cloth: { n: 'Tecido', ic: 'cotton', w: 1, h: 1, p: 1100, wt: .2, cat: 'material' },
  bolts: { n: 'Parafusos', ic: 'p:bolts', w: 1, h: 1, p: 1500, wt: .3, cat: 'material' },
  nails: { n: 'Pregos', ic: 'p:nails', w: 1, h: 1, p: 1000, wt: .3, cat: 'material' },
  tape: { n: 'Fita isolante', ic: 'p:tape', w: 1, h: 1, p: 1800, wt: .1, cat: 'material' },
  wires: { n: 'Fios de cobre', ic: 'p:wires', w: 1, h: 1, p: 2600, wt: .2, cat: 'material' },
  battery: { n: 'Bateria de carro', ic: 'p:battery', w: 2, h: 2, p: 9000, wt: 6, cat: 'material' },
  tube: { n: 'Válvula de rádio', ic: 'p:tube', w: 1, h: 1, p: 7000, wt: .1, cat: 'material' },
  circuit: { n: 'Placa de circuito', ic: 'p:circuit', w: 1, h: 1, p: 11000, wt: .1, cat: 'material' },
  gunparts: { n: 'Peças de arma', ic: 'p:gunparts', w: 2, h: 1, p: 8500, wt: .8, cat: 'material' },
  fuel: { n: 'Galão de diesel', ic: 'p:fuel', w: 2, h: 2, p: 12000, wt: 9, cat: 'material' },
  filter: { n: 'Filtro de gás', ic: 'p:filter', w: 1, h: 1, p: 5000, wt: .3, cat: 'material' },
  matches: { n: 'Fósforos', ic: 'p:matches', w: 1, h: 1, p: 400, wt: .05, cat: 'escambo' },
  cig: { n: 'Papirosas', ic: 'p:cig', w: 1, h: 1, p: 1300, wt: .05, cat: 'escambo' },
  watch: { n: 'Relógio de bolso', ic: 'p:watch', w: 1, h: 1, p: 14000, wt: .1, cat: 'escambo' },
  chain: { n: 'Corrente de ouro', ic: 'p:chain', w: 1, h: 1, p: 21000, wt: .05, cat: 'escambo' },
  photo: { n: 'Fotografia antiga', ic: 'p:photo', w: 1, h: 1, p: 900, wt: .02, cat: 'escambo' },
  dogtag: { n: 'Plaqueta militar', ic: 'p:dogtag', w: 1, h: 1, p: 3000, wt: .02, cat: 'escambo', d: 'De soldados do cordão que entraram e não voltaram.' },
  docs: { n: 'Documentos do soviete', ic: 'p:notes', w: 1, h: 1, p: 18000, wt: .1, cat: 'missão', d: 'Relatórios do conselho da aldeia sobre a noite da luz cinza.' },
  labdocs: { n: 'Relatório do instituto', ic: 'p:notes', w: 1, h: 1, p: 45000, wt: .1, cat: 'missão', tint: 'hue-rotate(180deg)' },
  blueprint: { n: 'Planta técnica', ic: 'blueprint', w: 2, h: 2, p: 16000, wt: .2, cat: 'material' },
  flashlight: { n: 'Lanterna', ic: 'p:flashlight', w: 1, h: 1, p: 4500, wt: .3, cat: 'equipamento', d: 'Com ela no inventário, a tecla L acende a luz.' },
  // ---- alienígena ----
  gtissue: { n: 'Tecido cinzento', ic: 'p:gtissue', w: 1, h: 1, p: 9000, wt: .2, cat: 'alienígena', d: 'Pele fina e fria. A Dra. Irina paga bem por amostras.' },
  implant: { n: 'Implante cinzento', ic: 'p:implant', w: 1, h: 1, p: 52000, wt: .05, cat: 'alienígena', d: 'Retirado da nuca de um Gray. Pulsa devagar.' },
  psicrystal: { n: 'Cristal psíquico', ic: 'p:psicrystal', w: 1, h: 2, p: 38000, wt: .4, cat: 'alienígena', d: 'Cresce nas colmeias. Zumbe quando alguém pensa perto dele.' },
  alloy: { n: 'Liga alienígena', ic: 'p:alloy', w: 2, h: 1, p: 85000, wt: .6, cat: 'alienígena' },
  // ---- chaves e mapas ----
  key_sov: { n: 'Chave do soviete', ic: 'p:key', w: 1, h: 1, p: 15000, wt: .02, cat: 'chave', key: 'sovet', d: 'Abre a sala do presidente no prédio do soviete de Lesnoye.' },
  key_post: { n: 'Chave do posto militar', ic: 'p:key', w: 1, h: 1, p: 26000, wt: .02, cat: 'chave', key: 'post', tint: 'hue-rotate(120deg)', d: 'Abre o portão norte (extração) de Lesnoye.' },
  card_inst: { n: 'Cartão do instituto', ic: 'p:keycard', w: 1, h: 1, p: 60000, wt: .02, cat: 'chave', key: 'lab', d: 'Abre o laboratório do Instituto em Vostok-12.' },
  map_les: { n: 'Mapa de Lesnoye', ic: 'p:map', w: 2, h: 1, p: 6000, wt: .05, cat: 'mapa', map: 'lesnoye', d: 'Com ele no inventário, a tecla M mostra o mapa.' },
  map_vos: { n: 'Mapa de Vostok-12', ic: 'p:map', w: 2, h: 1, p: 14000, wt: .05, cat: 'mapa', map: 'vostok', tint: 'hue-rotate(40deg)', d: 'Com ele no inventário, a tecla M mostra o mapa.' },
};
for (const k in I) { I[k].id = k; I[k].st = I[k].st || 1; }
const AMMO_FOR = cal => Object.keys(I).find(k => I[k].am === cal);

// ---------- tabelas de saque por tipo de contêiner ----------
const LOOT = {
  armario: [['cloth', 5], ['photo', 3], ['watch', .6], ['chain', .3], ['cig', 3], ['matches', 3], ['rub', 4], ['usd', .8], ['sacola', .5], ['knife', .4]],
  geladeira: [['tushonka', 4], ['condmilk', 3], ['bread', 3], ['water', 4], ['lemon', 2], ['potato', 3], ['samogon', 1]],
  mesa: [['rub', 4], ['cig', 3], ['matches', 2], ['photo', 2], ['tape', 2], ['watch', .5], ['docs', 0], ['map_les', .4], ['key_sov', .15], ['flashlight', .6]],
  caixa: [['firewood', 4], ['nails', 3], ['bolts', 3], ['scrap', 3], ['tape', 2], ['wires', 2], ['potato', 2], ['cloth', 2], ['fuel', .5]],
  ferramentas: [['bolts', 4], ['nails', 4], ['tape', 3], ['wires', 3], ['scrap', 2], ['gunparts', .8], ['crowbar', .5], ['hatchet', .5], ['filter', .6], ['battery', .4]],
  medico: [['bandage', 5], ['ai2', 2.5], ['pills', 3], ['stim', .6], ['medbox', .3], ['cloth', 2], ['filter', .8]],
  militar: [['a918', 3], ['a545', 2], ['a76239', 1.5], ['a12', 2], ['a76254', .6], ['f1', .7], ['makarov', .6], ['aks74u', .25], ['akm', .12], ['ssh68', .4], ['v6b2', .25], ['rig', .5], ['gp5', .4], ['dogtag', 1], ['gunparts', 1], ['racao', .7]],
  cofre: [['rub', 5], ['usd', 3], ['chain', 2], ['watch', 2], ['docs', 0], ['labdocs', 0], ['key_post', .3]],
  eletronica: [['tube', 3], ['circuit', 2], ['wires', 3], ['battery', 1], ['tape', 2], ['flashlight', 1]],
  corpo: [['rub', 3], ['a918', 2], ['a545', 1], ['bandage', 2], ['ai2', 1], ['tushonka', 1], ['water', 1], ['dogtag', 2], ['cig', 2], ['makarov', .3], ['map_les', .3], ['key_sov', .1]],
  colmeia: [['psicrystal', 3], ['gtissue', 3], ['implant', .4], ['alloy', .25]],
  bolsa: [['rub', 3], ['bandage', 2], ['water', 2], ['tushonka', 2], ['cig', 2], ['a918', 1.5], ['matches', 2], ['tape', 1], ['photo', 1]],
};
const CONT_KIND = { // nome, sprite, grade, nº de itens [min,max], tabela
  armario: { n: 'Armário', spr: 'wardrobe', g: [4, 4], k: [1, 3] }, geladeira: { n: 'Geladeira', spr: 'fridge', g: [3, 4], k: [1, 3] },
  mesa: { n: 'Gaveta da mesa', spr: 'desk', g: [4, 2], k: [1, 2] }, caixa: { n: 'Caixote', spr: 'crate', g: [4, 3], k: [1, 3] },
  ferramentas: { n: 'Caixa de ferramentas', spr: 'toolbox', g: [4, 2], k: [1, 3] }, medico: { n: 'Armário médico', spr: 'medcab', g: [3, 3], k: [1, 3] },
  militar: { n: 'Caixa militar', spr: 'crate_mil', g: [5, 3], k: [1, 3] }, cofre: { n: 'Cofre', spr: 'safe', g: [3, 3], k: [2, 4] },
  eletronica: { n: 'Estante de peças', spr: 'shelf', g: [4, 3], k: [1, 3] }, corpo: { n: 'Corpo de um batedor', spr: 'corpse', g: [4, 3], k: [2, 4] },
  colmeia: { n: 'Colmeia cinzenta', spr: 'nest', g: [3, 3], k: [1, 3] }, bolsa: { n: 'Mochila abandonada', spr: 'bag', g: [4, 3], k: [1, 3] },
  arquivo: { n: 'Arquivo', spr: 'cabinet', g: [3, 3], k: [1, 2], t: 'mesa' }, armario_m: { n: 'Armário de metal', spr: 'locker', g: [3, 4], k: [1, 3], t: 'militar' },
};

// ---------- inimigos ----------
const FOES = {
  gray: { n: 'Cinzento', hp: 70, spd: 105, dmg: 14, reach: 22, rate: .8, sight: 300, hear: 1, xp: 120, drop: [['gtissue', .45], ['implant', .03]] },
  psi: { n: 'Cinzento psíquico', hp: 60, spd: 85, dmg: 18, rate: 2.2, sight: 340, hear: 1.1, xp: 180, ranged: 1, drop: [['gtissue', .55], ['psicrystal', .06], ['implant', .05]] },
  elder: { n: 'Cinzento ancião', hp: 220, spd: 80, dmg: 26, reach: 24, rate: 1.6, sight: 380, hear: 1.2, xp: 450, ranged: 1, blink: 1, drop: [['gtissue', 1], ['implant', .35], ['alloy', .35], ['psicrystal', .25]] },
};

// ---------- comerciantes ----------
const TRADERS = {
  volkov: {
    n: 'Sargento Volkov', t: 'Intendente do cordão', look: { jacket: '#5a6340', pants: '#3f4532', hat: 'cap', armor: true }, buys: ['arma', 'branca', 'munição', 'proteção', 'equipamento', 'granada', 'escambo'], buyMul: .55,
    intro: 'Vendo o que o exército "perdeu". Pagamento à vista, sem perguntas.',
    stock: [[1, 'makarov', 1.15], [1, 'a918', 1.2], [1, 'pipe', 1.1], [1, 'hatchet', 1.15], [1, 'izh81', 1.15], [1, 'a12', 1.2], [1, 'hardhat', 1.1], [1, 'rig', 1.2], [1, 'sacola', 1.2],
      [2, 'tokarev', 1.15], [2, 'a76225', 1.2], [2, 'aks74u', 1.2], [2, 'a545', 1.25], [2, 'ssh68', 1.2], [2, 'v6b2', 1.2], [2, 'mosin', 1.2], [2, 'a76254', 1.25], [2, 'mochila', 1.2],
      [3, 'akm', 1.25], [3, 'a76239', 1.25], [3, 'k6b7', 1.25], [3, 'v6b3', 1.3], [3, 'f1', 1.3], [3, 'rd54', 1.25], [3, 'bizon', 1.2], [3, 'svd', 1.3]],
  },
  irina: {
    n: 'Dra. Irina Lebedeva', t: 'Médica do posto 7', look: { jacket: '#c9c4b5', pants: '#4a4a44', hat: 'scarf' }, buys: ['médico', 'provisão', 'alienígena', 'material'], buyMul: .6,
    intro: 'Traga-me amostras deles. Quero entender o que fazem com as nossas mentes.',
    stock: [[1, 'bandage', 1.15], [1, 'ai2', 1.2], [1, 'pills', 1.2], [1, 'water', 1.2], [1, 'tushonka', 1.2], [1, 'bread', 1.15], [1, 'cloth', 1.2],
      [2, 'gp5', 1.2], [2, 'medbox', 1.25], [2, 'stim', 1.25], [2, 'filter', 1.25], [2, 'condmilk', 1.2],
      [3, 'pmk', 1.25], [3, 'lebedev', 1.3], [3, 'racao', 1.2]],
  },
  tolik: {
    n: 'Tolik Rato', t: 'Contrabandista', look: { jacket: '#3a3434', pants: '#2e2e33', hat: 'ushanka' }, buys: null, buyMul: .42, buyAlien: .7,
    intro: 'Compro tudo, vendo tudo. Coisas deles pago em dobro. Quase.',
    stock: [[1, 'map_les', 1.2], [1, 'cig', 1.3], [1, 'matches', 1.3], [1, 'tape', 1.3], [1, 'nails', 1.3], [1, 'bolts', 1.3], [1, 'flashlight', 1.25], [1, 'samogon', 1.2], [1, 'knife', 1.2],
      [2, 'key_sov', 1.3], [2, 'map_vos', 1.25], [2, 'wires', 1.3], [2, 'tube', 1.35], [2, 'fuel', 1.3], [2, 'crowbar', 1.2], [2, 'machete', 1.2],
      [3, 'key_post', 1.3], [3, 'circuit', 1.35], [3, 'battery', 1.3], [3, 'fireaxe', 1.2], [3, 'sledge', 1.2], [3, 'blueprint', 1.4]],
  },
};
const LL_REQ = [null, { lvl: 1, rep: 0 }, { lvl: 5, rep: .2 }, { lvl: 11, rep: .5 }];

// ---------- missões ----------
// tipos de objetivo: kill {n, foe?, map?}, hand {item, n, fir}, visit {map, zone}, extract {map, n}
const QUESTS = [
  { id: 'v1', tr: 'volkov', n: 'Primeiro contato', d: 'Meus rapazes dizem que eles não sangram. Mate três cinzentos e prove o contrário.', obj: [{ t: 'kill', n: 3 }], rw: { xp: 900, rub: 9000, items: [['a918', 60]], rep: .08 } },
  { id: 'v2', tr: 'volkov', req: ['v1'], n: 'Patrulha perdida', d: 'Uma patrulha sumiu em Lesnoye. Traga as plaquetas deles.', obj: [{ t: 'hand', item: 'dogtag', n: 2, fir: 1 }], rw: { xp: 1500, rub: 16000, items: [['ssh68', 1]], rep: .12 } },
  { id: 'v3', tr: 'volkov', req: ['v2'], lvl: 3, n: 'O rádio do posto', d: 'O posto velho na estrada de Lesnoye parou de transmitir. Vá até lá e volte vivo.', obj: [{ t: 'visit', map: 'lesnoye', zone: 'posto' }, { t: 'extract', map: 'lesnoye', n: 1 }], rw: { xp: 2200, rub: 22000, items: [['aks74u', 1], ['a545', 60]], rep: .12 } },
  { id: 'v4', tr: 'volkov', req: ['v3'], lvl: 6, n: 'Limpeza em Vostok', d: 'Quero a praça central de Vostok-12 livre. Dez cinzentos.', obj: [{ t: 'kill', n: 10, map: 'vostok' }], rw: { xp: 5000, rub: 60000, items: [['v6b2', 1]], rep: .2 } },
  { id: 'v5', tr: 'volkov', req: ['v4'], lvl: 9, n: 'O ancião', d: 'Há um maior entre eles. Mate um ancião.', obj: [{ t: 'kill', n: 1, foe: 'elder' }], rw: { xp: 8000, rub: 90000, items: [['svd', 1]], rep: .25 } },
  { id: 'i1', tr: 'irina', n: 'Curativos', d: 'O posto está sem bandagens. Três, por favor.', obj: [{ t: 'hand', item: 'bandage', n: 3 }], rw: { xp: 700, rub: 6000, items: [['ai2', 2]], rep: .08 } },
  { id: 'i2', tr: 'irina', req: ['i1'], n: 'Amostras', d: 'Preciso de tecido cinzento fresco. Dois pedaços encontrados na zona.', obj: [{ t: 'hand', item: 'gtissue', n: 2, fir: 1 }], rw: { xp: 1600, rub: 15000, items: [['gp5', 1]], rep: .12 } },
  { id: 'i3', tr: 'irina', req: ['i2'], lvl: 4, n: 'Ar limpo', d: 'Filtros de gás. Dois. Os meus pacientes respiram mal.', obj: [{ t: 'hand', item: 'filter', n: 2 }], rw: { xp: 1800, rub: 12000, items: [['medbox', 1]], rep: .12 } },
  { id: 'i4', tr: 'irina', req: ['i3'], lvl: 7, n: 'O implante', d: 'Eles têm algo na nuca. Traga-me um implante encontrado na zona.', obj: [{ t: 'hand', item: 'implant', n: 1, fir: 1 }], rw: { xp: 4500, rub: 55000, items: [['lebedev', 2]], rep: .2 } },
  { id: 't1', tr: 'tolik', n: 'Negócio é negócio', d: 'Papirosas. Duas caixas. O cordão inteiro fuma.', obj: [{ t: 'hand', item: 'cig', n: 2 }], rw: { xp: 500, rub: 5000, items: [['map_les', 1]], rep: .08 } },
  { id: 't2', tr: 'tolik', req: ['t1'], n: 'O cofre do soviete', d: 'O presidente do soviete guardou papéis sobre a noite da luz. Estão no cofre da sala dele.', obj: [{ t: 'hand', item: 'docs', n: 1 }], rw: { xp: 2000, rub: 25000, items: [['mochila', 1]], rep: .15 } },
  { id: 't3', tr: 'tolik', req: ['t2'], lvl: 5, n: 'Cristal', d: 'Um cliente quer um cristal das colmeias. Não pergunte.', obj: [{ t: 'hand', item: 'psicrystal', n: 1 }], rw: { xp: 3000, rub: 40000, items: [['card_inst', 1]], rep: .15 } },
  { id: 't4', tr: 'tolik', req: ['t3'], lvl: 8, n: 'Segredos do instituto', d: 'No laboratório do instituto há um relatório. Vale uma fortuna.', obj: [{ t: 'hand', item: 'labdocs', n: 1 }], rw: { xp: 6000, rub: 70000, items: [['maleta', 1]], rep: .2 } },
];

// ---------- base (abrigo) ----------
const MODS = {
  gerador: { n: 'Gerador', d: 'Energia para a base. Libera os níveis mais altos dos outros módulos.', lv: [
    { req: [['fuel', 1], ['wires', 2], ['bolts', 2]], rub: 12000, fx: 'Luz elétrica. Libera nível 2 dos módulos.' },
    { req: [['fuel', 2], ['battery', 1], ['circuit', 1]], rub: 45000, mods: { bancada: 1 }, fx: 'Libera nível 3 dos módulos.' },
    { req: [['fuel', 3], ['alloy', 1], ['circuit', 2]], rub: 110000, mods: { bancada: 2 }, fx: 'Produção 20% mais rápida.' }] },
  estoque: { n: 'Depósito', d: 'Mais espaço no depósito.', start: 1, lv: [
    { fx: 'Depósito 10x30.' }, { req: [['firewood', 3], ['nails', 2]], rub: 18000, fx: 'Depósito 10x44.' },
    { req: [['scrap', 4], ['bolts', 4]], rub: 60000, gen: 1, fx: 'Depósito 10x60.' }] },
  bancada: { n: 'Bancada', d: 'Munição, peças e equipamentos.', lv: [
    { req: [['firewood', 2], ['nails', 2], ['tape', 1]], rub: 8000, fx: 'Crafts básicos.' },
    { req: [['scrap', 3], ['bolts', 3], ['gunparts', 1]], rub: 32000, gen: 1, fx: 'Munição de fuzil.' },
    { req: [['circuit', 2], ['gunparts', 2]], rub: 85000, gen: 2, fx: 'Coletes e munição pesada.' }] },
  medico: { n: 'Posto médico', d: 'Remédios e recuperação entre as saídas.', lv: [
    { req: [['cloth', 2], ['bandage', 2]], rub: 6000, fx: 'Bandagens. +50% recuperação na base.' },
    { req: [['filter', 2], ['tube', 1]], rub: 28000, gen: 1, fx: 'Kits AI-2.' },
    { req: [['gtissue', 3], ['implant', 1]], rub: 80000, gen: 2, fx: 'Soro Lebedeva.' }] },
  cozinha: { n: 'Cozinha', d: 'Comida e samogon.', lv: [
    { req: [['firewood', 2], ['matches', 2]], rub: 4000, fx: 'Samogon e ensopado.' },
    { req: [['fuel', 1], ['scrap', 2]], rub: 22000, gen: 1, fx: 'Ração de campanha.' }] },
  beliche: { n: 'Beliches', d: 'Descanso: recupera energia, hidratação e vida mais rápido.', lv: [
    { req: [['cloth', 2], ['firewood', 2]], rub: 5000, fx: 'Recuperação 2x mais rápida.' },
    { req: [['cloth', 4], ['nails', 3]], rub: 20000, fx: 'Recuperação 3x mais rápida.' }] },
  radio: { n: 'Rádio', d: 'Escuta o cordão e os outros batedores.', lv: [
    { req: [['tube', 2], ['wires', 2], ['circuit', 1]], rub: 24000, gen: 1, fx: 'Setas na tela apontam para as suas extrações.' },
    { req: [['battery', 1], ['psicrystal', 1]], rub: 70000, gen: 2, fx: 'O mapa mostra as colmeias.' }] },
  ventilacao: { n: 'Ventilação', d: 'Ar limpo: aprende mais rápido.', lv: [
    { req: [['filter', 2], ['tape', 2], ['bolts', 2]], rub: 15000, gen: 1, fx: '+20% XP de skills.' }] },
  agua: { n: 'Coletor de água', d: 'Filtra água da chuva.', lv: [
    { req: [['filter', 1], ['tape', 1], ['wires', 1]], rub: 8000, fx: '1 garrafa de água a cada 15 min (máx. 3).' }] },
  tiro: { n: 'Estande de tiro', d: 'Treino de pontaria dentro da base.', lv: [
    { req: [['firewood', 3], ['nails', 2]], rub: 6000, fx: 'Atire no alvo para treinar Pontaria.' }] },
};
const RECIPES = [
  { st: 'bancada', lv: 1, in: [['bolts', 1], ['scrap', 1]], out: ['a918', 60], t: 240 },
  { st: 'bancada', lv: 1, in: [['tape', 1], ['wires', 1]], out: ['flashlight', 1], t: 180 },
  { st: 'bancada', lv: 1, in: [['scrap', 1], ['firewood', 1]], out: ['a12', 20], t: 240 },
  { st: 'bancada', lv: 2, in: [['gunparts', 1], ['scrap', 2]], out: ['a545', 60], t: 480 },
  { st: 'bancada', lv: 2, in: [['gunparts', 1], ['scrap', 2], ['bolts', 1]], out: ['a76239', 60], t: 540 },
  { st: 'bancada', lv: 2, in: [['fuel', 1], ['bolts', 2], ['tape', 1]], out: ['f1', 2], t: 600 },
  { st: 'bancada', lv: 3, in: [['gunparts', 2], ['scrap', 3]], out: ['a76254', 40], t: 720 },
  { st: 'bancada', lv: 3, in: [['alloy', 1], ['v6b2', 1]], out: ['v6b3', 1], t: 900 },
  { st: 'medico', lv: 1, in: [['cloth', 2]], out: ['bandage', 3], t: 180 },
  { st: 'medico', lv: 2, in: [['bandage', 2], ['pills', 1], ['cloth', 1]], out: ['ai2', 1], t: 420 },
  { st: 'medico', lv: 2, in: [['ai2', 2], ['bandage', 2]], out: ['medbox', 1], t: 600 },
  { st: 'medico', lv: 3, in: [['gtissue', 2], ['stim', 1]], out: ['lebedev', 1], t: 900 },
  { st: 'cozinha', lv: 1, in: [['potato', 3]], out: ['samogon', 1], t: 420 },
  { st: 'cozinha', lv: 1, in: [['potato', 2], ['tushonka', 1]], out: ['stew', 1], t: 300 },
  { st: 'cozinha', lv: 2, in: [['condmilk', 1], ['bread', 1], ['water', 1]], out: ['racao', 1], t: 480 },
];

// ---------- personagem ----------
const SKILLS = {
  resist: { n: 'Resistência', d: 'Correr. +2% de fôlego por nível.' }, forca: { n: 'Força', d: 'Carregar peso e golpes. +1 kg e +2% de dano corpo a corpo por nível.' },
  mira: { n: 'Pontaria', d: 'Acertar tiros. -2% de dispersão por nível.' }, armas: { n: 'Manuseio', d: 'Recarregar. -2% no tempo de recarga por nível.' },
  medic: { n: 'Medicina', d: 'Usar remédios. +3% de cura e -2% de tempo por nível.' }, furt: { n: 'Furtividade', d: 'Andar agachado. -2% de ruído por nível.' },
  busca: { n: 'Busca', d: 'Vasculhar. +3% de velocidade por nível.' }, metab: { n: 'Metabolismo', d: 'Comer e beber. -2% de gasto por nível.' },
  artes: { n: 'Artesão', d: 'Produzir na base. -2% no tempo por nível.' },
};
const PERKS = {
  bolsos: { n: 'Bolsos fundos', d: '+1 bolso (5 no total).', tier: 1 }, mula: { n: 'Mula', d: '+12 kg de carga.', tier: 1 }, pulmao: { n: 'Pulmão de aço', d: '+30% de fôlego.', tier: 1 },
  maos: { n: 'Mãos rápidas', d: 'Recarga 20% mais rápida.', tier: 2, req: 'pulmao' }, olho: { n: 'Olho de águia', d: '-15% de dispersão e mira mais longa.', tier: 2, req: 'mula' }, faro: { n: 'Faro', d: 'Vasculha 35% mais rápido.', tier: 2, req: 'bolsos' },
  cirurgiao: { n: 'Cirurgião de campo', d: 'Cura 30% mais e mais rápido.', tier: 3, req: 'faro' }, sombra: { n: 'Sombra', d: '-30% de ruído ao andar.', tier: 3, req: 'maos' }, mente: { n: 'Mente blindada', d: '-25% de dano psíquico.', tier: 3, req: 'olho' },
  coracao: { n: 'Coração forte', d: '+20 de vida máxima.', tier: 4, req: 'cirurgiao' }, negociante: { n: 'Negociante', d: 'Preços 8% melhores nos comerciantes.', tier: 4, req: 'mente' }, engenho: { n: 'Engenhoso', d: 'Produção 25% mais rápida.', tier: 4, req: 'sombra' },
};
const xpForLevel = l => Math.round(800 * Math.pow(l, 1.45));

// ---------- mapas ----------
const MAPS = {
  lesnoye: { n: 'Lesnoye', s: 'Aldeia e kolkhoz', d: 'Isbás de madeira, a fazenda coletiva, a estação de trem e o posto militar abandonado. Bom lugar para começar.', time: 25 * 60, lvl: 1, risk: 1 },
  vostok: { n: 'Vostok-12', s: 'Cidade fechada', d: 'Prédios de painéis, a fábrica e o Instituto onde tudo começou. Mais cinzentos, saque melhor.', time: 30 * 60, lvl: 4, risk: 2 },
};
