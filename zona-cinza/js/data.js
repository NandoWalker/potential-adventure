'use strict';
// ============ ZONA CINZA — dados: itens, armas, comerciantes, missões, base, skills ============
// ic: chave de ícone CC0 (Project Cordon) ou 'p:nome' (ícone procedural). w,h: tamanho na grade. p: preço base (₽). wt: kg. st: pilha máx.
const CAL = {
  '9x18': { n: '9x18 PM', ic: 'p:ammo_a918', dmg: 1, pen: .1 }, '7.62x25': { n: '7.62x25 TT', ic: 'p:ammo_a918', dmg: 1.05, pen: .25 },
  '7.62x38R': { n: '7.62x38R Nagant', ic: 'p:ammo_a918', dmg: 1, pen: .15 }, '12ga': { n: '12/70 chumbo', ic: 'p:ammo_a12', dmg: 1, pen: 0 },
  '5.45x39': { n: '5.45x39', ic: 'p:ammo_a545', dmg: 1, pen: .4 }, '7.62x39': { n: '7.62x39', ic: 'p:ammo_a762', dmg: 1, pen: .45 },
  '7.62x54R': { n: '7.62x54R', ic: 'p:ammo_a762r', dmg: 1, pen: .65 },
  '5.45x18': { n: '5.45x18 PSM', ic: 'p:ammo_a54518', dmg: 1, pen: .3 }, '9x39': { n: '9x39', ic: 'p:ammo_a939', dmg: 1, pen: .6 },
};
// qualidade da munição: n nova, a artesanal, v velha, u úmida. jam = multiplicador de travamento, mis = chance de falha, dmg = dano.
const AMMO_Q = { n: { n: 'nova', jam: 1, mis: 0, dmg: 1 }, a: { n: 'artesanal', jam: 2, mis: .01, dmg: .95 }, v: { n: 'velha', jam: 3, mis: .025, dmg: .92 }, u: { n: 'úmida', jam: 5, mis: .06, dmg: .85 } };
// desgaste por tiro (pontos de 100) e chance-base de travar por tiro, por classe de arma
const GUN_WEAR = { pistol: { wear: .05, jam: .001 }, smg: { wear: .04, jam: .0008 }, rifle: { wear: .05, jam: .0006 }, sniper: { wear: .08, jam: .0005 }, shotgun: { wear: .1, jam: .001 } };
const MOD_SLOTS = [['sight', 'Mira'], ['muzzle', 'Boca do cano'], ['stock', 'Coronha'], ['tac', 'Tático'], ['mag', 'Pente']];
const I = {
  // ---- dinheiro ----
  rub: { n: 'Rublos', ic: 'ruble', w: 1, h: 1, p: 1, wt: 0, st: 50000, cat: 'dinheiro', d: 'Moeda corrente da zona. Fica no depósito.' },
  usd: { n: 'Dólares', ic: 'usd', w: 1, h: 1, p: 120, wt: 0, st: 500, cat: 'dinheiro', d: 'Valem mais que rublos para os contrabandistas.' },
  // ---- armas de fogo ----
  // wp.mags: pentes aceitos (o primeiro vem com a arma) · wp.internal: carga interna, bala a bala · wp.fit: encaixes de acessório · wp.def: acessórios de fábrica
  makarov: { n: 'PM Makarov', ic: 'makarov', w: 2, h: 1, p: 9000, wt: .73, cat: 'arma', slot: 'sec', wp: { cls: 'pistol', cal: '9x18', mag: 8, mags: ['mag_pm'], fit: { muzzle: 'pm' }, dmg: 27, rate: .17, spread: 3.6, reload: 1.7, range: 420, noise: 540, auto: false, recoil: 2 } },
  psm: { n: 'PSM', ic: 'makarov', w: 1, h: 1, p: 11000, wt: .46, cat: 'arma', slot: 'sec', tint: 'grayscale(1) brightness(1.35)', wp: { cls: 'pistol', cal: '5.45x18', mag: 8, mags: ['mag_psm'], fit: {}, dmg: 22, rate: .16, spread: 3.4, reload: 1.6, range: 400, noise: 470, auto: false, recoil: 1.4 }, d: 'Pistola compacta de oficial. Cabe em qualquer bolso.' },
  tokarev: { n: 'TT-33', ic: 'tokarev', w: 2, h: 1, p: 13000, wt: .85, cat: 'arma', slot: 'sec', wp: { cls: 'pistol', cal: '7.62x25', mag: 8, mags: ['mag_tt'], fit: {}, dmg: 33, rate: .18, spread: 3.2, reload: 1.8, range: 460, noise: 600, auto: false, recoil: 3 } },
  nagant: { n: 'Revólver Nagant', ic: 'nagant', w: 2, h: 1, p: 8000, wt: .8, cat: 'arma', slot: 'sec', wp: { cls: 'pistol', cal: '7.62x38R', mag: 7, internal: true, fit: {}, dmg: 36, rate: .32, spread: 2.8, reload: 3.6, range: 440, noise: 420, auto: false, recoil: 3 }, d: 'Tambor: carrega bala por bala. Quase não trava.' },
  aps: { n: 'Stechkin APS', ic: 'tokarev', w: 2, h: 1, p: 26000, wt: 1.02, cat: 'arma', slot: 'sec', tint: 'brightness(.75) contrast(1.3)', wp: { cls: 'pistol', cal: '9x18', mag: 20, mags: ['mag_aps'], fit: { stock: 'aps' }, dmg: 26, rate: .085, spread: 4.2, reload: 2.2, range: 420, noise: 560, auto: true, recoil: 2.4 }, d: 'Pistola automática. Com a coronha-coldre, controla bem a rajada.' },
  izh81: { n: 'IZh-81 (espingarda)', ic: 'izh81', w: 5, h: 1, p: 19000, wt: 3.4, cat: 'arma', slot: 'prim', wp: { cls: 'shotgun', cal: '12ga', mag: 4, internal: true, fit: { tac: 'tac' }, dmg: 12, pellets: 8, rate: .75, spread: 8, reload: 3, range: 300, noise: 760, auto: false, recoil: 9 } },
  saiga: { n: 'Saiga-12', ic: 'ak47', w: 4, h: 1, p: 52000, wt: 3.6, cat: 'arma', slot: 'prim', tint: 'grayscale(1) brightness(.6)', wp: { cls: 'shotgun', cal: '12ga', mag: 5, mags: ['mag_saiga5', 'mag_saiga8'], fit: { sight: 'dovetail', muzzle: 'saiga', stock: 'ak', tac: 'tac' }, def: { stock: 'stock_wood' }, dmg: 12, pellets: 8, rate: .28, spread: 8.5, reload: 2.8, range: 300, noise: 780, auto: false, recoil: 8 }, d: 'Espingarda semiautomática com pente.' },
  ppsh: { n: 'PPSh-41', ic: 'ppsh', w: 4, h: 1, p: 30000, wt: 3.6, cat: 'arma', slot: 'prim', wp: { cls: 'smg', cal: '7.62x25', mag: 35, mags: ['mag_ppsh35', 'mag_ppsh71'], fit: {}, dmg: 28, rate: .063, spread: 5.2, reload: 3.4, range: 440, noise: 650, auto: true, recoil: 1.6 }, d: 'Velha de guerra, de depósito de reserva. Cadência altíssima.' },
  bizon: { n: 'PP-19 Bizon', ic: 'bizon', w: 3, h: 1, p: 34000, wt: 2.7, cat: 'arma', slot: 'prim', wp: { cls: 'smg', cal: '9x18', mag: 64, mags: ['mag_bizon'], fit: { stock: 'ak', tac: 'tac' }, def: { stock: 'stock_fold' }, dmg: 24, rate: .086, spread: 4.6, reload: 3.1, range: 430, noise: 560, auto: true, recoil: 1.2 } },
  aks74u: { n: 'AKS-74U', ic: 'aks74u', w: 3, h: 1, p: 44000, wt: 2.7, cat: 'arma', slot: 'prim', wp: { cls: 'smg', cal: '5.45x39', mag: 30, mags: ['mag_ak545', 'mag_rpk545'], fit: { sight: 'dovetail', muzzle: 'ak545', stock: 'ak', tac: 'tac' }, def: { stock: 'stock_fold' }, dmg: 35, rate: .08, spread: 3.4, reload: 2.6, range: 520, noise: 720, auto: true, recoil: 2 } },
  sks: { n: 'SKS', ic: 'mosin', w: 4, h: 1, p: 36000, wt: 3.9, cat: 'arma', slot: 'prim', tint: 'sepia(.35) brightness(1.12)', wp: { cls: 'rifle', cal: '7.62x39', mag: 10, internal: true, fit: {}, dmg: 50, rate: .3, spread: 1.6, reload: 3.2, range: 700, noise: 820, auto: false, recoil: 4.5 }, d: 'Carabina semiautomática. Carga interna de 10, bala a bala.' },
  akm: { n: 'AKM', ic: 'ak47', w: 4, h: 1, p: 58000, wt: 3.3, cat: 'arma', slot: 'prim', wp: { cls: 'rifle', cal: '7.62x39', mag: 30, mags: ['mag_ak30', 'mag_rpk45', 'mag_rpk75'], fit: { sight: 'dovetail', muzzle: 'ak762', stock: 'ak', tac: 'tac' }, def: { stock: 'stock_wood' }, dmg: 45, rate: .1, spread: 2.6, reload: 2.8, range: 620, noise: 800, auto: true, recoil: 3 } },
  ak74: { n: 'AK-74', ic: 'ak47', w: 4, h: 1, p: 62000, wt: 3.4, cat: 'arma', slot: 'prim', tint: 'hue-rotate(-25deg) saturate(1.3) brightness(.9)', wp: { cls: 'rifle', cal: '5.45x39', mag: 30, mags: ['mag_ak545', 'mag_rpk545'], fit: { sight: 'dovetail', muzzle: 'ak545', stock: 'ak', tac: 'tac' }, def: { stock: 'stock_wood' }, dmg: 37, rate: .09, spread: 2.4, reload: 2.7, range: 620, noise: 760, auto: true, recoil: 1.8 } },
  rpk: { n: 'RPK', ic: 'ak47', w: 5, h: 1, p: 92000, wt: 4.8, cat: 'arma', slot: 'prim', tint: 'sepia(.3) brightness(.85)', wp: { cls: 'rifle', cal: '7.62x39', mag: 45, mags: ['mag_rpk45', 'mag_ak30', 'mag_rpk75'], fit: { sight: 'dovetail', muzzle: 'ak762', stock: 'ak', tac: 'tac' }, def: { stock: 'stock_wood' }, dmg: 47, rate: .095, spread: 2.2, reload: 3.4, range: 680, noise: 820, auto: true, recoil: 2.3 }, d: 'Metralhadora leve: cano pesado, aceita os pentes do AKM e o tambor de 75.' },
  vss: { n: 'VSS Vintorez', ic: 'aks74u', w: 3, h: 1, p: 150000, wt: 2.6, cat: 'arma', slot: 'prim', tint: 'sepia(.7) brightness(.72)', wp: { cls: 'rifle', cal: '9x39', mag: 10, mags: ['mag_vss10', 'mag_vss20'], fit: { sight: 'dovetail', tac: 'tac' }, def: { sight: 'pso1' }, sup: 1, dmg: 52, rate: .1, spread: 1.6, reload: 2.6, range: 520, noise: 230, auto: true, recoil: 2.2 }, d: 'Fuzil silencioso de forças especiais. Silenciador embutido.' },
  mosin: { n: 'Mosin-Nagant', ic: 'mosin', w: 5, h: 1, p: 30000, wt: 4, cat: 'arma', slot: 'prim', wp: { cls: 'sniper', cal: '7.62x54R', mag: 5, internal: true, fit: { sight: 'mosin' }, dmg: 95, rate: 1.25, spread: .8, reload: 4.2, range: 820, noise: 880, auto: false, recoil: 8 } },
  svd: { n: 'SVD Dragunov', ic: 'svd', w: 5, h: 1, p: 125000, wt: 4.3, cat: 'arma', slot: 'prim', wp: { cls: 'sniper', cal: '7.62x54R', mag: 10, mags: ['mag_svd'], fit: { sight: 'dovetail' }, def: { sight: 'pso1' }, dmg: 88, rate: .38, spread: .6, reload: 3, range: 880, noise: 900, auto: false, recoil: 6 } },
  // ---- pentes (mg.cap cartuchos; ficam com a munição dentro) ----
  mag_pm: { n: 'Pente PM (8)', ic: 'p:mag_pistol', w: 1, h: 1, p: 900, wt: .08, cat: 'pente', mg: { cal: '9x18', cap: 8 } },
  mag_aps: { n: 'Pente APS (20)', ic: 'p:mag_pistol_l', w: 1, h: 2, p: 2500, wt: .13, cat: 'pente', mg: { cal: '9x18', cap: 20 } },
  mag_tt: { n: 'Pente TT (8)', ic: 'p:mag_pistol', w: 1, h: 1, p: 1100, wt: .08, cat: 'pente', mg: { cal: '7.62x25', cap: 8 }, tint: 'hue-rotate(30deg)' },
  mag_psm: { n: 'Pente PSM (8)', ic: 'p:mag_pistol', w: 1, h: 1, p: 1200, wt: .05, cat: 'pente', mg: { cal: '5.45x18', cap: 8 }, tint: 'brightness(1.3)' },
  mag_bizon: { n: 'Carregador helicoidal Bizon (64)', ic: 'p:mag_helix', w: 2, h: 1, p: 6000, wt: .4, cat: 'pente', mg: { cal: '9x18', cap: 64 } },
  mag_ppsh35: { n: 'Pente PPSh (35)', ic: 'p:mag_box', w: 1, h: 2, p: 2500, wt: .3, cat: 'pente', mg: { cal: '7.62x25', cap: 35 } },
  mag_ppsh71: { n: 'Tambor PPSh (71)', ic: 'p:mag_drum', w: 2, h: 2, p: 9000, wt: 1.0, cat: 'pente', mg: { cal: '7.62x25', cap: 71 } },
  mag_ak545: { n: 'Pente AK 5.45 (30)', ic: 'p:mag_ak', w: 1, h: 2, p: 1800, wt: .23, cat: 'pente', mg: { cal: '5.45x39', cap: 30 }, tint: 'hue-rotate(-30deg) saturate(1.4)' },
  mag_rpk545: { n: 'Pente RPK-74 (45)', ic: 'p:mag_ak_l', w: 1, h: 2, p: 4200, wt: .3, cat: 'pente', mg: { cal: '5.45x39', cap: 45 }, tint: 'hue-rotate(-30deg) saturate(1.4)' },
  mag_ak30: { n: 'Pente AK 7.62 (30)', ic: 'p:mag_ak', w: 1, h: 2, p: 2000, wt: .33, cat: 'pente', mg: { cal: '7.62x39', cap: 30 } },
  mag_rpk45: { n: 'Pente RPK (45)', ic: 'p:mag_ak_l', w: 1, h: 2, p: 4800, wt: .45, cat: 'pente', mg: { cal: '7.62x39', cap: 45 } },
  mag_rpk75: { n: 'Tambor RPK (75)', ic: 'p:mag_drum', w: 2, h: 2, p: 14000, wt: .9, cat: 'pente', mg: { cal: '7.62x39', cap: 75 }, tint: 'sepia(.5)' },
  mag_svd: { n: 'Pente SVD (10)', ic: 'p:mag_box_s', w: 1, h: 1, p: 3500, wt: .21, cat: 'pente', mg: { cal: '7.62x54R', cap: 10 } },
  mag_vss10: { n: 'Pente VSS (10)', ic: 'p:mag_box_s', w: 1, h: 1, p: 4500, wt: .12, cat: 'pente', mg: { cal: '9x39', cap: 10 }, tint: 'sepia(.6)' },
  mag_vss20: { n: 'Pente VSS (20)', ic: 'p:mag_box', w: 1, h: 2, p: 8000, wt: .2, cat: 'pente', mg: { cal: '9x39', cap: 20 }, tint: 'sepia(.6)' },
  mag_saiga5: { n: 'Pente Saiga-12 (5)', ic: 'p:mag_box', w: 1, h: 2, p: 3000, wt: .2, cat: 'pente', mg: { cal: '12ga', cap: 5 }, tint: 'grayscale(1)' },
  mag_saiga8: { n: 'Pente Saiga-12 (8)', ic: 'p:mag_ak_l', w: 1, h: 2, p: 6500, wt: .3, cat: 'pente', mg: { cal: '12ga', cap: 8 }, tint: 'grayscale(1)' },
  // ---- acessórios (at.slot, at.fit = encaixes aceitos, at.fx = efeitos) ----
  kobra: { n: 'Colimador (mira de ponto)', ic: 'p:att_dot', w: 1, h: 1, p: 9000, wt: .25, cat: 'acessório', at: { slot: 'sight', fit: ['dovetail'], fx: { adsSpread: .8, adsCone: .56 } }, d: 'Mira rápida: melhora a precisão mirando sem fechar a visão.' },
  pso1: { n: 'Luneta PSO-1 (4x)', ic: 'p:att_scope', w: 2, h: 1, p: 26000, wt: .6, cat: 'acessório', at: { slot: 'sight', fit: ['dovetail'], fx: { adsSpread: .5, look: .8, adsCone: .32, adsMove: .8 } }, d: 'Mirando: enxerga longe e acerta mais, mas o campo de visão fecha.' },
  pu: { n: 'Luneta PU (3,5x)', ic: 'p:att_scope', w: 2, h: 1, p: 14000, wt: .27, cat: 'acessório', tint: 'brightness(.8)', at: { slot: 'sight', fit: ['mosin'], fx: { adsSpread: .55, look: .75, adsCone: .34, adsMove: .8 } } },
  sup_pm: { n: 'Silenciador artesanal (PM)', ic: 'p:att_sup', w: 2, h: 1, p: 7000, wt: .25, cat: 'acessório', tint: 'sepia(.5)', at: { slot: 'muzzle', fit: ['pm'], fx: { noise: .4, flash: .2, dmg: .93 } } },
  pbs1: { n: 'Silenciador PBS-1 (7.62)', ic: 'p:att_sup', w: 2, h: 1, p: 32000, wt: .45, cat: 'acessório', at: { slot: 'muzzle', fit: ['ak762'], fx: { noise: .35, flash: .15, dmg: .95, recoil: .9 } } },
  pbs4: { n: 'Silenciador PBS-4 (5.45)', ic: 'p:att_sup', w: 2, h: 1, p: 30000, wt: .4, cat: 'acessório', tint: 'brightness(1.2)', at: { slot: 'muzzle', fit: ['ak545'], fx: { noise: .35, flash: .15, dmg: .95, recoil: .9 } } },
  qch: { n: 'Quebra-chamas', ic: 'p:att_fh', w: 1, h: 1, p: 4000, wt: .1, cat: 'acessório', at: { slot: 'muzzle', fit: ['ak545', 'ak762', 'saiga'], fx: { flash: .35 } }, d: 'Esconde o clarão do tiro: à noite, os cinzentos te enxergam menos.' },
  comp: { n: 'Compensador', ic: 'p:att_comp', w: 1, h: 1, p: 6500, wt: .15, cat: 'acessório', at: { slot: 'muzzle', fit: ['ak545', 'ak762', 'saiga'], fx: { recoil: .75, noise: 1.1 } } },
  stock_wood: { n: 'Coronha fixa de madeira', ic: 'p:att_stock', w: 2, h: 1, p: 3000, wt: .6, cat: 'acessório', at: { slot: 'stock', fit: ['ak'], fx: { recoil: .8, adsSpread: .9 } } },
  stock_fold: { n: 'Coronha dobrável', ic: 'p:att_stockf', w: 2, h: 1, p: 4500, wt: .35, cat: 'acessório', at: { slot: 'stock', fit: ['ak'], fx: { recoil: .88, adsSpread: .95 } } },
  aps_stock: { n: 'Coronha-coldre APS', ic: 'p:att_stock', w: 2, h: 1, p: 5000, wt: .5, cat: 'acessório', tint: 'sepia(.6) brightness(.8)', at: { slot: 'stock', fit: ['aps'], fx: { recoil: .6, adsSpread: .85 } } },
  tlight: { n: 'Lanterna tática', ic: 'p:att_light', w: 1, h: 1, p: 6000, wt: .2, cat: 'acessório', at: { slot: 'tac', fit: ['tac'], fx: { light: 1 } }, d: 'Presa à arma: L acende, mesmo sem lanterna de mão. Facho mais forte.' },
  laser: { n: 'Mira laser', ic: 'p:att_laser', w: 1, h: 1, p: 11000, wt: .15, cat: 'acessório', at: { slot: 'tac', fit: ['tac'], fx: { hip: .65 } }, d: 'Atirando sem mirar, os tiros espalham bem menos.' },
  grip: { n: 'Empunhadura vertical', ic: 'p:att_grip', w: 1, h: 1, p: 5000, wt: .15, cat: 'acessório', at: { slot: 'tac', fit: ['tac'], fx: { recoil: .85, move: .8 } } },
  gunkit: { n: 'Kit de reparo de campo', ic: 'p:gunkit', w: 2, h: 1, p: 12000, wt: .6, cat: 'equipamento', ch: 60, d: 'Conserta a arma em qualquer lugar (60 pontos). Conserto de campo reduz o estado máximo da arma; bancada e comerciante não.' },
  // ---- corpo a corpo ----
  knife: { n: 'Faca de caça', ic: 'dagger', w: 1, h: 2, p: 2500, wt: .3, cat: 'branca', slot: 'melee', ml: { dmg: 22, rate: .42, reach: 26, spr: 'knife' } },
  pipe: { n: 'Cano de aço', ic: 'pipe', w: 1, h: 3, p: 1500, wt: 1.2, cat: 'branca', slot: 'melee', ml: { dmg: 26, rate: .6, reach: 32, spr: 'pipe' } },
  crowbar: { n: 'Pé de cabra', ic: 'crowbar', w: 1, h: 3, p: 3500, wt: 1.5, cat: 'branca', slot: 'melee', ml: { dmg: 31, rate: .62, reach: 32, spr: 'crowbar' } },
  hatchet: { n: 'Machadinha', ic: 'hatchet', w: 1, h: 2, p: 4500, wt: .9, cat: 'branca', slot: 'melee', ml: { dmg: 35, rate: .55, reach: 28, spr: 'axe' } },
  machete: { n: 'Facão', ic: 'machete', w: 1, h: 3, p: 7000, wt: .8, cat: 'branca', slot: 'melee', ml: { dmg: 40, rate: .5, reach: 32, spr: 'machete' } },
  fireaxe: { n: 'Machado de incêndio', ic: 'fireaxe', w: 1, h: 3, p: 9000, wt: 2.2, cat: 'branca', slot: 'melee', ml: { dmg: 52, rate: .85, reach: 34, spr: 'axe' } },
  pa: { n: 'Pá de sapador', ic: 'p:pa', w: 1, h: 2, p: 3800, wt: 1.1, cat: 'branca', slot: 'melee', ml: { dmg: 28, rate: .6, reach: 28, spr: 'shovel' }, d: 'Pá curta do exército. Golpeia e desentulha as salas do abrigo (fica no depósito ou com você).' },
  sledge: { n: 'Marreta', ic: 'sledge', w: 1, h: 4, p: 11000, wt: 4.5, cat: 'branca', slot: 'melee', ml: { dmg: 66, rate: 1.1, reach: 34, spr: 'sledge' } },
  // ---- munição ----
  a918: { n: 'Munição 9x18 PM', ic: 'p:ammo_a918', w: 1, h: 1, p: 45, wt: .01, st: 60, cat: 'munição', am: '9x18' },
  a76225: { n: 'Munição 7.62x25 TT', ic: 'p:ammo_a918', w: 1, h: 1, p: 65, wt: .01, st: 60, cat: 'munição', am: '7.62x25', tint: 'hue-rotate(30deg)' },
  a76238: { n: 'Munição 7.62x38R', ic: 'p:ammo_a918', w: 1, h: 1, p: 55, wt: .012, st: 50, cat: 'munição', am: '7.62x38R', tint: 'hue-rotate(-30deg)' },
  a12: { n: 'Cartuchos 12/70', ic: 'p:ammo_a12', w: 1, h: 1, p: 80, wt: .04, st: 20, cat: 'munição', am: '12ga' },
  a545: { n: 'Munição 5.45x39', ic: 'p:ammo_a545', w: 1, h: 1, p: 130, wt: .011, st: 60, cat: 'munição', am: '5.45x39' },
  a76239: { n: 'Munição 7.62x39', ic: 'p:ammo_a762', w: 1, h: 1, p: 160, wt: .016, st: 60, cat: 'munição', am: '7.62x39' },
  a76254: { n: 'Munição 7.62x54R', ic: 'p:ammo_a762r', w: 1, h: 1, p: 320, wt: .022, st: 40, cat: 'munição', am: '7.62x54R' },
  a54518: { n: 'Munição 5.45x18 PSM', ic: 'p:ammo_a54518', w: 1, h: 1, p: 90, wt: .005, st: 60, cat: 'munição', am: '5.45x18' },
  a939: { n: 'Munição 9x39', ic: 'p:ammo_a939', w: 1, h: 1, p: 420, wt: .023, st: 50, cat: 'munição', am: '9x39' },
  f1: { n: 'Granada F-1', ic: 'grenade', w: 1, h: 1, p: 9000, wt: .6, cat: 'granada', gr: { dmg: 140, r: 95 } },
  // ---- proteção ----
  hardhat: { n: 'Capacete de obra', ic: 'helm_hard', w: 2, h: 2, p: 3000, wt: .4, cat: 'proteção', slot: 'helm', ar: { cls: 1, dur: 25 } },
  ssh68: { n: 'Capacete SSh-68', ic: 'helm_army', w: 2, h: 2, p: 14000, wt: 1.5, cat: 'proteção', slot: 'helm', ar: { cls: 2, dur: 35 } },
  k6b7: { n: 'Capacete 6B7', ic: 'helm_kevlar', w: 2, h: 2, p: 42000, wt: 1.3, cat: 'proteção', slot: 'helm', ar: { cls: 3, dur: 40 } },
  v6b2: { n: 'Colete 6B2', ic: 'vest', w: 3, h: 3, p: 26000, wt: 4.8, cat: 'proteção', slot: 'armor', ar: { cls: 2, dur: 45 } },
  v6b3: { n: 'Colete 6B3TM', ic: 'vest', w: 3, h: 3, p: 78000, wt: 7.2, cat: 'proteção', slot: 'armor', ar: { cls: 4, dur: 60 }, tint: 'hue-rotate(60deg) saturate(.6) brightness(.85)' },
  gp5: { n: 'Máscara de gás GP-5', ic: 'gasmask', w: 2, h: 2, p: 12000, wt: .9, cat: 'proteção', slot: 'mask', psi: .4, d: 'Os Grays atacam a mente. A máscara reduz 40% do dano psíquico.' },
  pmk: { n: 'Máscara PMK', ic: 'gasmask2', w: 2, h: 2, p: 38000, wt: 1, cat: 'proteção', slot: 'mask', psi: .6, d: 'Filtro militar. Reduz 60% do dano psíquico.' },
  // ---- roupas (frio) ---- cl: ins = isolamento (°C), wp = proteção contra água (0..1), dur = durabilidade
  gorro: { n: 'Gorro de lã', ic: 'p:gorro', w: 2, h: 1, p: 1500, wt: .15, cat: 'roupa', slot: 'hat', cl: { ins: 3, wp: .1, dur: 40 } },
  ushanka: { n: 'Ushanka', ic: 'p:ushanka', w: 2, h: 2, p: 4500, wt: .35, cat: 'roupa', slot: 'hat', cl: { ins: 5, wp: .25, dur: 60 } },
  balaclava: { n: 'Balaclava', ic: 'skimask', w: 1, h: 1, p: 1800, wt: .1, cat: 'roupa', slot: 'hat', cl: { ins: 2, wp: .1, dur: 30, under: 1 }, d: 'Cabe sob o capacete sem perder isolamento.' },
  telogreika: { n: 'Telogreika', ic: 'p:telogreika', w: 3, h: 3, p: 6500, wt: 1.6, cat: 'roupa', slot: 'coat', cl: { ins: 8, wp: .25, dur: 80 }, d: 'Jaqueta acolchoada de algodão. A roupa de todo mundo no campo.' },
  sobretudo: { n: 'Sobretudo militar', ic: 'p:sobretudo', w: 3, h: 3, p: 15000, wt: 2.4, cat: 'roupa', slot: 'coat', cl: { ins: 10, wp: .35, dur: 100 } },
  parka: { n: 'Parka de inverno', ic: 'p:parka', w: 3, h: 3, p: 36000, wt: 2, cat: 'roupa', slot: 'coat', cl: { ins: 14, wp: .55, dur: 90 } },
  capa: { n: 'Capa de chuva', ic: 'p:capa', w: 2, h: 2, p: 7000, wt: .8, cat: 'roupa', slot: 'coat', cl: { ins: 2, wp: .95, dur: 50 }, d: 'Quase não aquece, mas não deixa a água passar.' },
  luvas_la: { n: 'Luvas de lã', ic: 'p:luvas', w: 2, h: 1, p: 900, wt: .1, cat: 'roupa', slot: 'gloves', cl: { ins: 2, wp: .05, dur: 30 } },
  luvas_couro: { n: 'Luvas de couro', ic: 'p:luvas', w: 2, h: 1, p: 3200, wt: .2, cat: 'roupa', slot: 'gloves', cl: { ins: 3, wp: .45, dur: 60 }, tint: 'sepia(1) brightness(.7)' },
  coturno: { n: 'Coturnos', ic: 'boots', w: 2, h: 2, p: 5500, wt: 1.4, cat: 'roupa', slot: 'boots', cl: { ins: 3, wp: .5, dur: 90 } },
  valenki: { n: 'Valenki', ic: 'p:valenki', w: 2, h: 2, p: 4800, wt: 1.1, cat: 'roupa', slot: 'boots', cl: { ins: 7, wp: 0, dur: 60 }, d: 'Botas de feltro: as mais quentes, mas encharcam na água e na lama.' },
  galocha: { n: 'Galochas', ic: 'p:galocha', w: 2, h: 2, p: 2600, wt: 1, cat: 'roupa', slot: 'boots', cl: { ins: 1, wp: 1, dur: 70 }, d: 'Frias, mas a lama e o pântano não entram.' },
  // ---- equipamentos-contêiner ----
  rig: { n: 'Colete de carga', ic: 'p:rig', w: 2, h: 2, p: 9000, wt: .8, cat: 'equipamento', slot: 'rig', grid: [4, 2] },
  // mochilas: pk = { t: tipo, lv: nível, safe: bolsos seguros, quick: atalhos, cap: kg a mais }. A grade é a do item.
  saco: { n: 'Saco de lona', ic: 'p:pack_s', w: 3, h: 2, p: 1500, wt: .3, cat: 'equipamento', slot: 'pack', grid: [4, 3], look: 'small', tint: 'grayscale(.8) brightness(.9)', pk: { t: 'kit', lv: 0, safe: 0, quick: 2, cap: 0 } },
  sacola: { n: 'Sacola esportiva', ic: 'p:pack_s', w: 3, h: 2, p: 6000, wt: .5, cat: 'equipamento', slot: 'pack', grid: [5, 4], look: 'small', pk: { t: 'saq', lv: 1, safe: 1, quick: 2, cap: 2 } },
  mochila: { n: 'Mochila de turista', ic: 'p:pack_s', w: 3, h: 3, p: 18000, wt: .9, cat: 'equipamento', slot: 'pack', grid: [6, 5], look: 'small', tint: 'sepia(.5)', pk: { t: 'saq', lv: 2, safe: 2, quick: 2, cap: 4 } },
  expedicao: { n: 'Mochila de expedição', ic: 'p:pack_b', w: 4, h: 4, p: 48000, wt: 1.6, cat: 'equipamento', slot: 'pack', grid: [7, 6], look: 'big', tint: 'sepia(.6) hue-rotate(-20deg)', pk: { t: 'saq', lv: 3, safe: 3, quick: 3, cap: 6 } },
  assalto: { n: 'Mochila de assalto', ic: 'p:pack_s', w: 3, h: 2, p: 7000, wt: .7, cat: 'equipamento', slot: 'pack', grid: [4, 4], look: 'small', tint: 'hue-rotate(40deg) saturate(.7) brightness(.8)', pk: { t: 'com', lv: 1, safe: 1, quick: 3, cap: 6 } },
  rd54: { n: 'Mochila RD-54', ic: 'p:pack_b', w: 3, h: 3, p: 22000, wt: 1.4, cat: 'equipamento', slot: 'pack', grid: [5, 5], look: 'big', pk: { t: 'com', lv: 2, safe: 1, quick: 3, cap: 10 } },
  paraq: { n: 'Mochila de paraquedista', ic: 'p:pack_b', w: 4, h: 4, p: 52000, wt: 1.9, cat: 'equipamento', slot: 'pack', grid: [5, 6], look: 'big', tint: 'hue-rotate(60deg) saturate(.6) brightness(.75)', pk: { t: 'com', lv: 3, safe: 2, quick: 4, cap: 14 } },
  patrulha: { n: 'Bolsa de patrulha', ic: 'p:pack_s', w: 2, h: 2, p: 6500, wt: .4, cat: 'equipamento', slot: 'pack', grid: [4, 3], look: 'small', tint: 'grayscale(.4) brightness(.75)', pk: { t: 'tat', lv: 1, safe: 1, quick: 4, cap: 3 } },
  tatica: { n: 'Mochila tática', ic: 'p:pack_s', w: 3, h: 2, p: 20000, wt: .8, cat: 'equipamento', slot: 'pack', grid: [5, 4], look: 'small', tint: 'grayscale(.6) brightness(.6)', pk: { t: 'tat', lv: 2, safe: 1, quick: 5, cap: 5 } },
  batedor: { n: 'Mochila de batedor', ic: 'p:pack_b', w: 3, h: 3, p: 50000, wt: 1.2, cat: 'equipamento', slot: 'pack', grid: [5, 5], look: 'big', tint: 'grayscale(.5) brightness(.55)', pk: { t: 'tat', lv: 3, safe: 2, quick: 6, cap: 7 } },
  // antigos bolsos seguros (substituídos pelos bolsos seguros da mochila; só para converter saves antigos)
  pouch: { n: 'Bolsa de documentos', ic: 'p:pouch', w: 2, h: 2, p: 0, wt: .2, cat: 'seguro', grid: [2, 2], nosell: 1, d: 'Antigo bolso seguro.' },
  maleta: { n: 'Maleta segura', ic: 'p:pouch', w: 3, h: 3, p: 0, wt: .6, cat: 'seguro', grid: [3, 3], nosell: 1, tint: 'sepia(.7) saturate(2)', d: 'Antigo bolso seguro.' },
  bandage: { n: 'Bandagem', ic: 'bandage', w: 1, h: 1, p: 1400, wt: .05, cat: 'médico', med: { bleed: 1, sprain: 1, hp: 4, time: 2.2 }, d: 'Estanca sangramento leve e enfaixa torção. Não segura sangramento forte.' },
  impband: { n: 'Atadura improvisada', ic: 'cotton', w: 1, h: 1, p: 450, wt: .05, cat: 'médico', med: { bleed: 1, sprain: 1, hp: 1, time: 3.2, dirty: .3 }, tint: 'sepia(.6) brightness(.8)', d: 'Pano rasgado. Estanca sangramento leve, mas pode infeccionar.' },
  tourniquet: { n: 'Torniquete', ic: 'p:tourniquet', w: 1, h: 1, p: 3800, wt: .1, cat: 'médico', med: { hbleed: 1, time: 2.6 }, d: 'Para sangramento forte.' },
  splint: { n: 'Tala', ic: 'p:splint', w: 1, h: 2, p: 4200, wt: .3, cat: 'médico', med: { frac: 1, time: 4.5 }, d: 'Imobiliza uma fratura (perna primeiro, depois braço).' },
  antib: { n: 'Antibióticos', ic: 'pills', w: 1, h: 1, p: 9500, wt: .05, cat: 'médico', med: { antib: 1, time: 1.5 }, tint: 'hue-rotate(150deg) saturate(1.4)', d: 'Cura infecção e febre.' },
  surgkit: { n: 'Kit cirúrgico', ic: 'medpack', w: 2, h: 1, p: 28000, wt: .7, cat: 'médico', med: { hbleed: 1, bleed: 1, frac: 1, hp: 15, time: 9 }, ch: 3, d: 'Fecha sangramento forte e trata uma fratura. 3 usos.' },
  ai2: { n: 'Kit AI-2', ic: 'medkit', w: 1, h: 1, p: 6500, wt: .15, cat: 'médico', med: { hp: 100, time: 2.8, res: 1 } },
  medbox: { n: 'Estojo médico', ic: 'medcrate', w: 2, h: 1, p: 22000, wt: .6, cat: 'médico', med: { hp: 300, bleed: 1, hbleed: 1, time: 3.5, res: 1 } },
  pills: { n: 'Analgésicos', ic: 'pills', w: 1, h: 1, p: 3500, wt: .05, cat: 'médico', med: { pk: 240, time: 1.2 }, d: 'Tira a dor por 4 min. Com fratura na perna, deixa correr.' },
  stim: { n: 'Estimulante', ic: 'injection', w: 1, h: 1, p: 15000, wt: .05, cat: 'médico', med: { stim: 60, fat: -40, time: 1.5 } },
  lebedev: { n: 'Soro Lebedeva', ic: 'injection', w: 1, h: 1, p: 48000, wt: .05, cat: 'médico', med: { psiImm: 120, regen: 60, time: 1.5 }, tint: 'hue-rotate(200deg)', d: 'Feito com tecido cinzento. Imunidade psíquica por 2 min.' },
  // ---- comida e bebida ----
  water: { n: 'Garrafa de água', ic: 'water', w: 1, h: 2, p: 1800, wt: .6, cat: 'provisão', fd: { hy: 60, time: 2.5 } },
  coffee: { n: 'Café solúvel', ic: 'p:coffee', w: 1, h: 1, p: 1600, wt: .1, cat: 'provisão', fd: { hy: -4, fat: -25, time: 1.5 }, d: 'Tira o cansaço por um tempo.' },
  tea: { n: 'Chá em folhas', ic: 'p:tea', w: 1, h: 1, p: 900, wt: .1, cat: 'provisão', fd: { hy: 3, time: 1.5 }, cook: 'tea_c', d: 'Mascar não adianta muito. Perto do fogo vira chá quente.' },
  tea_c: { n: 'Chá quente', ic: 'p:tea_c', w: 1, h: 1, p: 2200, wt: .4, cat: 'provisão', fd: { hy: 35, fat: -8, warm: 240, time: 2 } },
  kasha: { n: 'Trigo-sarraceno cru', ic: 'p:kasha', w: 1, h: 1, p: 900, wt: .4, cat: 'provisão', fd: { en: 6, hy: -12, time: 2.5 }, cook: 'kasha_c', d: 'Cru quase não alimenta. Cozido vira kasha.' },
  kasha_c: { n: 'Kasha cozida', ic: 'p:kasha_c', w: 1, h: 1, p: 3400, wt: .5, cat: 'provisão', fd: { en: 50, hy: 5, warm: 180, time: 2.5 } },
  tush_c: { n: 'Carne enlatada quente', ic: 'p:tushonka', w: 1, h: 1, p: 3900, wt: .35, cat: 'provisão', fd: { en: 62, hy: -6, warm: 150, time: 3 }, tint: 'sepia(.5) saturate(1.6)' },
  potato_b: { n: 'Batata assada', ic: 'potato', w: 1, h: 1, p: 1500, wt: .45, cat: 'provisão', fd: { en: 32, warm: 120, time: 2 }, tint: 'sepia(.8) brightness(.75)' },
  lemon: { n: 'Limonada', ic: 'tonic', w: 1, h: 2, p: 2200, wt: .5, cat: 'provisão', fd: { hy: 40, en: 15, time: 2 } },
  tushonka: { n: 'Carne enlatada', ic: 'p:tushonka', w: 1, h: 1, p: 3200, wt: .35, cat: 'provisão', fd: { en: 50, hy: -10, time: 3 }, cook: 'tush_c' },
  bread: { n: 'Pão preto', ic: 'bread', w: 1, h: 1, p: 1600, wt: .3, cat: 'provisão', fd: { en: 40, hy: -5, time: 2.5 } },
  condmilk: { n: 'Leite condensado', ic: 'p:condmilk', w: 1, h: 1, p: 2600, wt: .4, cat: 'provisão', fd: { en: 45, hy: -5, time: 2.5 } },
  potato: { n: 'Batatas cruas', ic: 'potato', w: 1, h: 1, p: 600, wt: .5, cat: 'provisão', fd: { en: 10, time: 2 }, cook: 'potato_b' },
  stew: { n: 'Ensopado', ic: 'meat', w: 1, h: 1, p: 6000, wt: .5, cat: 'provisão', fd: { en: 90, hy: 10, warm: 180, time: 3 } },
  racao: { n: 'Ração de campanha', ic: 'p:tushonka', w: 1, h: 2, p: 9000, wt: .8, cat: 'provisão', fd: { en: 100, hy: 30, warm: 120, time: 3.5 }, tint: 'hue-rotate(80deg)', d: 'Vem com aquecedor químico.' },
  samogon: { n: 'Samogon', ic: 'p:samogon', w: 1, h: 2, p: 5000, wt: .7, cat: 'provisão', fd: { hy: -10, en: 5, warm: 60, time: 2, psiImm: 45, str: -35 }, d: 'Destilado caseiro. Dizem que os Grays não leem mente bêbada (45 s). Acalma (estresse -35).' },
  // ---- materiais e escambo ----
  scrap: { n: 'Sucata de metal', ic: 'ingot', w: 2, h: 1, p: 2500, wt: 1.2, cat: 'material' },
  firewood: { n: 'Lenha', ic: 'log', w: 2, h: 1, p: 1200, wt: 1.5, cat: 'material', fire: { kind: 'fogueira', t: 240, r: 150 }, d: 'Na zona, acende uma fogueira (precisa de fósforos): aquece bem, seca a roupa e cozinha, mas ilumina e faz barulho.' },
  primus: { n: 'Fogareiro', ic: 'p:primus', w: 2, h: 2, p: 8000, wt: 1.2, cat: 'equipamento', fire: { kind: 'fogareiro', t: 120, r: 90 }, ch: 6, d: 'Na zona, acende com fósforos: aquece, seca a roupa e cozinha. Menos luz e barulho que a fogueira. 6 cargas; reabastece com querosene.' },
  kerosene: { n: 'Querosene', ic: 'p:kerosene', w: 1, h: 1, p: 1500, wt: .5, cat: 'material', d: 'Reabastece o fogareiro (6 cargas). Vai automaticamente ao acender um fogareiro vazio.' },
  sewkit: { n: 'Kit de costura', ic: 'p:sewkit', w: 1, h: 1, p: 2400, wt: .1, cat: 'equipamento', sew: 45, ch: 3, d: 'Remenda a peça de roupa vestida mais estragada (+45% de estado). 3 usos.' },
  cloth: { n: 'Tecido', ic: 'cotton', w: 1, h: 1, p: 1100, wt: .2, cat: 'material' },
  bolts: { n: 'Parafusos', ic: 'p:bolts', w: 1, h: 1, p: 1500, wt: .3, cat: 'material' },
  tabuas: { n: 'Tábuas', ic: 'p:tabuas', w: 2, h: 1, p: 1400, wt: 2.2, cat: 'material', d: 'Escoram o teto e fecham buracos ao desentulhar as salas do abrigo.' },
  nails: { n: 'Pregos', ic: 'p:nails', w: 1, h: 1, p: 1000, wt: .3, cat: 'material' },
  tape: { n: 'Fita isolante', ic: 'p:tape', w: 1, h: 1, p: 1800, wt: .1, cat: 'material' },
  wires: { n: 'Fios de cobre', ic: 'p:wires', w: 1, h: 1, p: 2600, wt: .2, cat: 'material' },
  battery: { n: 'Bateria de carro', ic: 'p:battery', w: 2, h: 2, p: 9000, wt: 6, cat: 'material' },
  tube: { n: 'Válvula de rádio', ic: 'p:tube', w: 1, h: 1, p: 7000, wt: .1, cat: 'material' },
  circuit: { n: 'Placa de circuito', ic: 'p:circuit', w: 1, h: 1, p: 11000, wt: .1, cat: 'material' },
  gunparts: { n: 'Peças de arma', ic: 'p:gunparts', w: 2, h: 1, p: 8500, wt: .8, cat: 'material' },
  fuel: { n: 'Galão de diesel', ic: 'p:fuel', w: 2, h: 2, p: 8000, wt: 9, cat: 'material', d: 'Um galão. O gerador gasta cerca de 1 a cada 10 h com tudo ligado. Abasteça andando até ele.' },
  filter: { n: 'Filtro de gás', ic: 'p:filter', w: 1, h: 1, p: 5000, wt: .3, cat: 'material' },
  matches: { n: 'Fósforos', ic: 'p:matches', w: 1, h: 1, p: 400, wt: .05, cat: 'escambo', ch: 10, d: 'Acendem fogueira e fogareiro. 10 palitos por caixa.' },
  cig: { n: 'Papirosas', ic: 'p:cig', w: 1, h: 1, p: 1300, wt: .05, cat: 'escambo', smoke: 25, d: 'Moeda do cordão. Na zona, fumar uma acalma (estresse -25).' },
  watch: { n: 'Relógio de bolso', ic: 'p:watch', w: 1, h: 1, p: 14000, wt: .1, cat: 'escambo' },
  chain: { n: 'Corrente de ouro', ic: 'p:chain', w: 1, h: 1, p: 21000, wt: .05, cat: 'escambo' },
  photo: { n: 'Fotografia antiga', ic: 'p:photo', w: 1, h: 1, p: 900, wt: .02, cat: 'escambo' },
  dogtag: { n: 'Plaqueta militar', ic: 'p:dogtag', w: 1, h: 1, p: 3000, wt: .02, cat: 'escambo', d: 'De soldados do cordão que entraram e não voltaram.' },
  docs: { n: 'Documentos do soviete', ic: 'p:notes', w: 1, h: 1, p: 18000, wt: .1, cat: 'missão', d: 'Relatórios do conselho da aldeia sobre a noite da luz cinza.' },
  labdocs: { n: 'Relatório do instituto', ic: 'p:notes', w: 1, h: 1, p: 45000, wt: .1, cat: 'missão', tint: 'hue-rotate(180deg)' },
  blueprint: { n: 'Planta técnica', ic: 'blueprint', w: 2, h: 2, p: 16000, wt: .2, cat: 'material' },
  flashlight: { n: 'Lanterna', ic: 'p:flashlight', w: 1, h: 1, p: 4500, wt: .3, cat: 'equipamento', dev: { drain: .1, n: 'lanterna', light: 1 }, d: 'Com ela na bagagem e com pilha, a tecla L acende a luz. Gasta a pilha só acesa; molhada, pode piscar.' },
  // ---- alienígena ----
  gtissue: { n: 'Tecido cinzento', ic: 'p:gtissue', w: 1, h: 1, p: 9000, wt: .2, cat: 'alienígena', d: 'Pele fina e fria. A Dra. Irina paga bem por amostras.' },
  implant: { n: 'Implante cinzento', ic: 'p:implant', w: 1, h: 1, p: 52000, wt: .05, cat: 'alienígena', d: 'Retirado da nuca de um Gray. Pulsa devagar.' },
  psicrystal: { n: 'Cristal psíquico', ic: 'p:psicrystal', w: 1, h: 2, p: 38000, wt: .4, cat: 'alienígena', d: 'Cresce nas colmeias. Zumbe quando alguém pensa perto dele.' },
  alloy: { n: 'Liga alienígena', ic: 'p:alloy', w: 2, h: 1, p: 85000, wt: .6, cat: 'alienígena' },
  // ---- chaves e mapas ----
  key_sov: { n: 'Chave do soviete', ic: 'p:key', w: 1, h: 1, p: 15000, wt: .02, cat: 'chave', key: 'sovet', ch: 3, d: 'Abre o cofre do presidente no prédio do soviete de Lesnoye. 3 usos.' },
  key_post: { n: 'Chave do posto militar', ic: 'p:key', w: 1, h: 1, p: 26000, wt: .02, cat: 'chave', key: 'post', ch: 5, tint: 'hue-rotate(120deg)', d: 'Abre o portão norte (extração) de Lesnoye. 5 usos.' },
  card_inst: { n: 'Cartão do instituto', ic: 'p:keycard', w: 1, h: 1, p: 60000, wt: .02, cat: 'chave', key: 'lab', ch: 5, d: 'Abre o cofre do laboratório do Instituto em Vostok-12. 5 usos.' },
  map_les: { n: 'Mapa de Lesnoye', ic: 'p:map', w: 2, h: 1, p: 6000, wt: .05, cat: 'mapa', map: 'lesnoye', d: 'Com ele no inventário, a tecla M mostra o mapa.' },
  map_vos: { n: 'Mapa de Vostok-12', ic: 'p:map', w: 2, h: 1, p: 14000, wt: .05, cat: 'mapa', map: 'vostok', tint: 'hue-rotate(40deg)', d: 'Com ele no inventário, a tecla M mostra o mapa.' },
  // ---- caça ----
  carne: { n: 'Carne crua', ic: 'meat', w: 1, h: 1, p: 1100, wt: .5, cat: 'provisão', fd: { en: 8, hy: -4, time: 3 }, cook: 'carne_a', tint: 'hue-rotate(-25deg) saturate(1.6) brightness(1.1)', d: 'De caça. Crua rende pouco; assada no fogo, no fogão ou na cozinha rende bem.' },
  carne_a: { n: 'Carne assada', ic: 'meat', w: 1, h: 1, p: 3600, wt: .4, cat: 'provisão', fd: { en: 55, hy: -6, warm: 200, time: 3 }, tint: 'sepia(.7) brightness(.8)' },
  gordura: { n: 'Gordura animal', ic: 'p:gordura', w: 1, h: 1, p: 900, wt: .3, cat: 'material', d: 'Sebo de caça. Entra no ensopado e no kit de reparo de campo.' },
  pele_lobo: { n: 'Pele de lobo', ic: 'p:pele', w: 2, h: 2, p: 9000, wt: 1.4, cat: 'material', d: 'Grossa e quente. Na bancada vira ushanka e tulup.' },
  pele_cao: { n: 'Pele de cão', ic: 'p:pele', w: 2, h: 1, p: 2200, wt: .7, cat: 'material', tint: 'sepia(.6) brightness(.8)', d: 'Rala, mas serve para luvas.' },
  couro_javali: { n: 'Couro de javali', ic: 'p:pele', w: 2, h: 2, p: 6500, wt: 1.8, cat: 'material', tint: 'brightness(.55) sepia(.5)', d: 'Duro e impermeável. Na bancada vira unty.' },
  couro_cervo: { n: 'Couro de cervo', ic: 'p:pele', w: 2, h: 2, p: 7000, wt: 1.2, cat: 'material', tint: 'sepia(.9) saturate(1.5)', d: 'Macio. Na bancada vira unty e tulup.' },
  ushanka_l: { n: 'Ushanka de lobo', ic: 'p:ushanka', w: 2, h: 2, p: 14000, wt: .4, cat: 'roupa', slot: 'hat', cl: { ins: 8, wp: .35, dur: 90 }, tint: 'grayscale(.8) brightness(1.2)', d: 'Feita na bancada com pele de lobo.' },
  luvas_pele: { n: 'Luvas de pele', ic: 'p:luvas', w: 2, h: 1, p: 8000, wt: .25, cat: 'roupa', slot: 'gloves', cl: { ins: 6, wp: .4, dur: 70 }, tint: 'sepia(.9) brightness(.9)', d: 'Feitas na bancada com pele de cão.' },
  tulup: { n: 'Tulup', ic: 'p:sobretudo', w: 3, h: 3, p: 48000, wt: 3.2, cat: 'roupa', slot: 'coat', cl: { ins: 18, wp: .4, dur: 120 }, tint: 'sepia(.8) brightness(1.15)', d: 'Casaco longo de pele, forrado. O mais quente de todos, e pesado.' },
  unty: { n: 'Unty', ic: 'p:valenki', w: 2, h: 2, p: 16000, wt: 1.3, cat: 'roupa', slot: 'boots', cl: { ins: 9, wp: .5, dur: 90 }, tint: 'sepia(.9) brightness(.8)', d: 'Botas de pele com sola de couro: quentes e não encharcam tão fácil.' },
  // ---- bilhetes e chaves de salas trancadas ----
  bilhete: { n: 'Bilhete', ic: 'p:notes', w: 1, h: 1, p: 600, wt: .01, cat: 'bilhete', tint: 'sepia(.6)', d: 'Escrito por quem entrou antes.' },
  key_kolk: { n: 'Chave do armazém do kolkhoz', ic: 'p:key', w: 1, h: 1, p: 18000, wt: .02, cat: 'chave', key: 'kolk', ch: 3, tint: 'hue-rotate(60deg)', d: 'Abre o armazém trancado do kolkhoz, em Lesnoye. 3 usos.' },
  key_cmd: { n: 'Chave do armário do comandante', ic: 'p:key', w: 1, h: 1, p: 24000, wt: .02, cat: 'chave', key: 'cmd', ch: 3, tint: 'hue-rotate(200deg)', d: 'Abre o armário do comandante no posto militar de Lesnoye. 3 usos.' },
  key_fab: { n: 'Chave do depósito da fábrica', ic: 'p:key', w: 1, h: 1, p: 36000, wt: .02, cat: 'chave', key: 'fab', ch: 3, tint: 'hue-rotate(260deg) saturate(1.5)', d: 'Abre o depósito trancado da fábrica nº 3, em Vostok-12. 3 usos.' },
  key_dir: { n: 'Chave do apartamento do diretor', ic: 'p:key', w: 1, h: 1, p: 30000, wt: .02, cat: 'chave', key: 'dir', ch: 3, tint: 'hue-rotate(310deg)', d: 'Abre o cofre do diretor da fábrica, num dos prédios de Vostok-12. 3 usos.' },
  // ---- etapa 4B: aparelhos, pilhas, arrombamento, fragmentos e laboratório ----
  pilha: { n: 'Pilha', ic: 'p:pilha', w: 1, h: 1, p: 700, wt: .1, cat: 'equipamento', bat: 1, d: 'Alimenta lanterna, dosímetro, detector e rádio. Arraste sobre o aparelho para trocar.' },
  pilha_r: { n: 'Pilha recarregável', ic: 'p:pilha_r', w: 1, h: 1, p: 3200, wt: .12, cat: 'equipamento', bat: 2, d: 'Como a pilha comum, mas recarrega sozinha no abrigo (depósito, porta-malas, baú ou na sua bagagem) enquanto o gerador estiver ligado.' },
  dosimetro: { n: 'Dosímetro de campo', ic: 'p:dosimetro', w: 1, h: 2, p: 14000, wt: .45, cat: 'equipamento', dev: { drain: .01, n: 'dosímetro' }, d: 'Com ele na bagagem e com pilha, você vê a contaminação no corpo e ouve os estalos perto de ninhos e distorções.' },
  detector: { n: 'Detector de distorções', ic: 'p:detector', w: 2, h: 1, p: 26000, wt: .7, cat: 'equipamento', dev: { drain: .04, n: 'detector', det: 1 }, d: 'Bipa mais rápido perto de fragmentos escondidos e os revela a cerca de 2 m. Precisa de pilha.' },
  detector2: { n: 'Detector com bússola', ic: 'p:detector', w: 2, h: 1, p: 52000, wt: .75, cat: 'equipamento', dev: { drain: .045, n: 'detector', det: 2 }, tint: 'hue-rotate(70deg)', d: 'Detector melhorado no laboratório: uma seta aponta o fragmento mais próximo e ele aparece a cerca de 3 m.' },
  detector3: { n: 'Detector com visor', ic: 'p:detector', w: 2, h: 1, p: 98000, wt: .8, cat: 'equipamento', dev: { drain: .05, n: 'detector', det: 3 }, tint: 'hue-rotate(200deg) saturate(1.5)', d: 'O melhor detector: o visor marca os fragmentos num raio de 6 m e eles aparecem a cerca de 4 m.' },
  radio_p: { n: 'Rádio portátil', ic: 'p:radio_p', w: 1, h: 2, p: 12000, wt: .6, cat: 'equipamento', dev: { drain: .015, n: 'rádio' }, d: 'Ligado e com pilha, pega os avisos do cordão: a tempestade psíquica é anunciada bem antes. Sem rádio, só a sirene, em cima da hora.' },
  gazua: { n: 'Gazuas', ic: 'p:gazua', w: 1, h: 1, p: 3500, wt: .05, cat: 'equipamento', ch: 4, d: 'Abrem cadeados, portas e cofres sem chave, em silêncio, devagar e parado. Podem quebrar (4 gazuas no estojo).' },
  mola: { n: 'Molas', ic: 'p:mola', w: 1, h: 1, p: 800, wt: .05, cat: 'material', d: 'Sai ao desmontar armas, pentes e relógios.' },
  caixa_pb: { n: 'Caixa blindada', ic: 'p:caixa_pb', w: 2, h: 2, p: 24000, wt: 2.4, cat: 'equipamento', grid: [2, 2], lead: 1, d: 'Forrada de chumbo. Fragmentos e material alienígena guardados nela não contaminam você e voltam limpos. Cabe cheia na mochila.' },
  cinto1: { n: 'Cinto de fragmentos', ic: 'p:cinto', w: 2, h: 1, p: 9000, wt: .3, cat: 'equipamento', slot: 'belt', grid: [1, 1], d: 'Vestido, os fragmentos presos nele agem sobre você: um bônus e uma penalidade cada. 1 encaixe.' },
  cinto2: { n: 'Cinto de fragmentos (2)', ic: 'p:cinto', w: 2, h: 1, p: 26000, wt: .4, cat: 'equipamento', slot: 'belt', grid: [2, 1], tint: 'hue-rotate(40deg)', d: 'Cinto reforçado no laboratório. 2 encaixes.' },
  cinto3: { n: 'Cinto de fragmentos (3)', ic: 'p:cinto', w: 2, h: 1, p: 60000, wt: .5, cat: 'equipamento', slot: 'belt', grid: [3, 1], tint: 'hue-rotate(250deg) saturate(1.4)', d: 'Cinto com placas de liga alienígena. 3 encaixes.' },
  cistamina: { n: 'Cistamina', ic: 'p:cistamina', w: 1, h: 1, p: 4200, wt: .05, cat: 'médico', med: { time: 2, ct: -15, ctBlock: 180 }, d: 'Comprimidos radioprotetores do exército. Tiram um pouco da contaminação e cortam 60% da absorção por 3 min.' },
  inj_desc: { n: 'Injeção descontaminante', ic: 'p:injecao', w: 1, h: 1, p: 16000, wt: .05, cat: 'médico', med: { time: 3, ct: -60 }, d: 'Receita do laboratório. Limpa a maior parte da contaminação do corpo.' },
  inj_psi: { n: 'Injeção antipsíquica', ic: 'p:injecao', w: 1, h: 1, p: 18000, wt: .05, cat: 'médico', med: { time: 3, psiImm: 120, str: -40 }, tint: 'hue-rotate(120deg)', d: 'Receita do laboratório. Imunidade psíquica por 2 min e acalma (estresse -40).' },
  frag_x: { n: 'Fragmento desconhecido', ic: 'p:frag0', w: 1, h: 1, p: 22000, wt: .15, cat: 'fragmento', frag: 1, d: 'Pedra fria que pesa mais do que devia. Ninguém sabe o que faz até ser estudada no laboratório. Presa no cinto, age mesmo sem você saber como.' },
  fr_veu: { n: 'Véu', ic: 'p:frag1', w: 1, h: 1, p: 58000, wt: .15, cat: 'fragmento', frag: { b: 'Os cinzentos só te enxergam de mais perto (visão deles -30%).', p: 'Fôlego máximo -15%.' } },
  fr_lastro: { n: 'Lastro', ic: 'p:frag2', w: 1, h: 1, p: 52000, wt: .15, cat: 'fragmento', frag: { b: '+8 kg de carga.', p: 'Perde calor 25% mais rápido.' } },
  fr_tepida: { n: 'Pedra tépida', ic: 'p:frag3', w: 1, h: 1, p: 48000, wt: .15, cat: 'fragmento', frag: { b: '+6 °C de sensação térmica.', p: 'Sede 40% maior.' } },
  fr_sutura: { n: 'Sutura', ic: 'p:frag1', w: 1, h: 1, p: 70000, wt: .15, cat: 'fragmento', frag: { b: 'Regenera vida devagar (0,2/s).', p: 'Contamina o corpo (+0,03/s).' }, tint: 'hue-rotate(110deg)' },
  fr_eco: { n: 'Eco mudo', ic: 'p:frag2', w: 1, h: 1, p: 62000, wt: .15, cat: 'fragmento', frag: { b: 'Passos 30% mais silenciosos.', p: 'Estresse sobe 30% mais rápido.' }, tint: 'hue-rotate(160deg)' },
  fr_ancora: { n: 'Âncora', ic: 'p:frag3', w: 1, h: 1, p: 66000, wt: .15, cat: 'fragmento', frag: { b: 'A mira treme 40% menos.', p: 'Anda 8% mais devagar.' }, tint: 'hue-rotate(220deg)' },
  fr_redoma: { n: 'Redoma', ic: 'p:frag0', w: 1, h: 1, p: 80000, wt: .15, cat: 'fragmento', frag: { b: 'Dano psíquico -35%.', p: 'Vida máxima -10.' }, tint: 'hue-rotate(60deg) saturate(1.6)' },
  fr_pulso: { n: 'Pulso', ic: 'p:frag2', w: 1, h: 1, p: 56000, wt: .15, cat: 'fragmento', frag: { b: 'Fôlego +25%.', p: 'Fome 30% maior.' }, tint: 'hue-rotate(300deg)' },
};
for (const k in I) { I[k].id = k; I[k].st = I[k].st || 1; }
// pilhas: consumíveis e materiais empilham; armas, roupas, proteção, mochilas e pentes não
const STACKS = {
  10: ['nails', 'bolts', 'tape', 'wires', 'cloth', 'matches', 'cig', 'tube', 'watch', 'chain', 'photo', 'dogtag', 'mola'],
  5: ['carne', 'carne_a', 'gordura', 'scrap', 'gunparts', 'kerosene', 'circuit', 'filter', 'bandage', 'impband', 'tourniquet', 'pills', 'antib', 'coffee', 'tea', 'tea_c', 'kasha', 'kasha_c', 'tush_c', 'potato_b', 'tushonka', 'bread', 'condmilk', 'potato', 'stew', 'gtissue', 'implant', 'alloy', 'cistamina', 'inj_desc', 'inj_psi'],
  3: ['water', 'firewood', 'tabuas', 'lemon', 'racao', 'samogon', 'splint', 'psicrystal', 'battery'],
};
for (const n in STACKS) for (const k of STACKS[n]) { const d = I[k]; if (d && !d.grid && !d.wp && !d.mg && !d.cl && !d.ar && !(d.med && d.med.res)) d.st = Math.max(d.st, +n); }
// mochilas: descrição gerada a partir dos números
const PACK_T = { kit: 'Kit de saqueador', saq: 'Saqueador', com: 'Combate', tat: 'Tática' };
for (const k in I) { const d = I[k], p = d.pk; if (!p) continue;
  d.d = `${PACK_T[p.t]}${p.lv ? ' · nível ' + p.lv : ''}. Grade ${d.grid[0]}x${d.grid[1]}, ${p.safe ? p.safe + ' bolso' + (p.safe > 1 ? 's' : '') + ' seguro' + (p.safe > 1 ? 's' : '') : 'sem bolso seguro'}, ${p.quick} atalhos${p.cap ? `, +${p.cap} kg de carga` : ''}.` +
    (p.t === 'com' ? ' O colete à prova de balas pesa metade.' : p.t === 'tat' ? ' Itens dos atalhos são usados 25% mais rápido.' : p.t === 'kit' ? ' Extraindo com ele, o Volkov troca por uma mochila de nível 1.' : ''); }
const AMMO_K = {}; for (const k in I) if (I[k].am && !AMMO_K[I[k].am]) AMMO_K[I[k].am] = k;
const AMMO_FOR = cal => AMMO_K[cal];

// ---------- tabelas de saque por tipo de contêiner ----------
const LOOT = {
  armario: [['sewkit', .5], ['gorro', .8], ['luvas_la', .8], ['telogreika', .35], ['ushanka', .3], ['capa', .3], ['valenki', .25], ['galocha', .3], ['coturno', .2], ['cloth', 5], ['photo', 3], ['watch', .6], ['chain', .3], ['cig', 3], ['matches', 3], ['rub', 4], ['usd', .8], ['sacola', .5], ['knife', .4]],
  geladeira: [['kasha', 3], ['tea', 2], ['coffee', 1], ['tushonka', 4], ['condmilk', 3], ['bread', 3], ['water', 4], ['lemon', 2], ['potato', 3], ['samogon', 1]],
  mesa: [['pilha', .8], ['gazua', .12], ['coffee', .6], ['tea', .4], ['rub', 4], ['cig', 3], ['matches', 2], ['photo', 2], ['tape', 2], ['watch', .5], ['docs', 0], ['map_les', .4], ['key_sov', .15], ['flashlight', .6], ['bilhete', .4], ['key_kolk', .1], ['key_fab', .05]],
  caixa: [['pilha', .4], ['mola', .5], ['kerosene', .6], ['kasha', 1], ['galocha', .2], ['firewood', 4], ['nails', 3], ['bolts', 3], ['scrap', 3], ['tape', 2], ['wires', 2], ['potato', 2], ['cloth', 2], ['fuel', .8], ['tabuas', 3]],
  ferramentas: [['pilha', .5], ['gazua', .3], ['mola', 1], ['pilha_r', .1], ['gunkit', .25], ['kerosene', 1], ['sewkit', .4], ['bolts', 4], ['nails', 4], ['tape', 3], ['wires', 3], ['scrap', 2], ['gunparts', .8], ['crowbar', .5], ['hatchet', .5], ['pa', .3], ['tabuas', 1.5], ['filter', .6], ['battery', .4]],
  medico: [['cistamina', 1], ['tourniquet', 1.5], ['splint', 1.5], ['antib', .8], ['impband', 1], ['surgkit', .15], ['bandage', 5], ['ai2', 2.5], ['pills', 3], ['stim', .6], ['medbox', .3], ['cloth', 2], ['filter', .8]],
  militar: [['pilha', .6], ['dosimetro', .2], ['radio_p', .15], ['cistamina', .4], ['assalto', .2], ['patrulha', .2], ['rd54', .06], ['tatica', .05], ['mag_ak30', 1.2], ['mag_ak545', 1], ['mag_pm', .8], ['mag_rpk45', .25], ['mag_svd', .2], ['kobra', .25], ['qch', .4], ['comp', .3], ['stock_fold', .3], ['tlight', .3], ['grip', .25], ['gunkit', .3], ['ak74', .12], ['sks', .2], ['aps', .12], ['rpk', .05], ['a939', .2], ['pso1', .06], ['pbs4', .05], ['sobretudo', .35], ['coturno', .5], ['luvas_couro', .4], ['ushanka', .3], ['balaclava', .3], ['tourniquet', .5], ['splint', .4], ['primus', .2], ['a918', 3], ['a545', 2], ['a76239', 1.5], ['a12', 2], ['a76254', .6], ['f1', .7], ['makarov', .6], ['aks74u', .25], ['akm', .12], ['ssh68', .4], ['v6b2', .25], ['rig', .5], ['gp5', .4], ['dogtag', 1], ['gunparts', 1], ['racao', .7], ['key_cmd', .08]],
  cofre: [['rub', 5], ['usd', 3], ['chain', 2], ['watch', 2], ['docs', 0], ['labdocs', 0], ['key_post', .3], ['key_fab', .2], ['key_dir', .15], ['bilhete', .5]],
  eletronica: [['pilha', 2], ['pilha_r', .3], ['dosimetro', .3], ['radio_p', .25], ['mola', .5], ['tube', 3], ['circuit', 2], ['wires', 3], ['battery', 1], ['tape', 2], ['flashlight', 1]],
  corpo: [['pilha', .4], ['cistamina', .15], ['mag_pm', .8], ['mag_ak545', .5], ['mag_ak30', .4], ['mag_tt', .4], ['psm', .1], ['a54518', .4], ['tourniquet', .5], ['coffee', .6], ['tea', .5], ['luvas_la', .5], ['gorro', .4], ['rub', 3], ['a918', 2], ['a545', 1], ['bandage', 2], ['ai2', 1], ['tushonka', 1], ['water', 1], ['dogtag', 2], ['cig', 2], ['makarov', .3], ['map_les', .3], ['key_sov', .1], ['bilhete', .5], ['key_kolk', .08], ['key_dir', .05]],
  colmeia: [['psicrystal', 3], ['gtissue', 3], ['implant', .4], ['alloy', .25]],
  bolsa: [['mag_pm', .5], ['a54518', .3], ['kasha', 1], ['tea', 1], ['coffee', .8], ['primus', .3], ['luvas_la', .4], ['rub', 3], ['bandage', 2], ['water', 2], ['tushonka', 2], ['cig', 2], ['a918', 1.5], ['matches', 2], ['tape', 1], ['photo', 1], ['bilhete', .6]],
  soldado: [['pilha', .5], ['cistamina', .3], ['radio_p', .08], ['mag_ak545', 1.2], ['mag_ak30', .6], ['mag_pm', .8], ['a545', 2], ['a918', 1.5], ['a76239', .8], ['tourniquet', .6], ['bandage', 1.2], ['ai2', .8], ['racao', .6], ['water', .8], ['cig', 1.5], ['f1', .4], ['dogtag', 2], ['balaclava', .3], ['luvas_couro', .3], ['flashlight', .4], ['map_les', .25], ['map_vos', .15], ['bilhete', .7], ['key_cmd', .25], ['key_post', .08]],
  stalker: [['pilha', .7], ['gazua', .3], ['cistamina', .4], ['dosimetro', .15], ['detector', .04], ['frag_x', .05], ['a12', 1.5], ['a76254', .8], ['a76239', .6], ['primus', .4], ['kerosene', .6], ['matches', 1.5], ['kasha', 1], ['tea', 1], ['tushonka', 1], ['bread', .8], ['samogon', .6], ['bandage', 1.2], ['impband', .8], ['pills', .5], ['sewkit', .4], ['knife', .3], ['flashlight', .4], ['map_les', .3], ['map_vos', .2], ['photo', 1], ['cig', 1], ['bilhete', 1.6], ['key_kolk', .1], ['key_dir', .08]],
  esconderijo: [['frag_x', .15], ['gazua', .3], ['pilha_r', .2], ['cistamina', .5], ['rub', 3], ['usd', 2], ['chain', 1], ['watch', 1], ['ai2', 1.2], ['medbox', .4], ['surgkit', .2], ['antib', .6], ['stim', .4], ['gunkit', .6], ['mag_ak30', .6], ['mag_ak545', .6], ['a545', 1], ['a76239', 1], ['a918', 1], ['a12', .8], ['f1', .6], ['racao', .6], ['samogon', .6], ['akm', .08], ['ak74', .1], ['sks', .15], ['aps', .08], ['kobra', .12], ['pso1', .05], ['v6b2', .1], ['psicrystal', .2], ['key_cmd', .15], ['key_fab', .1]],
  quente: [['ak74', .3], ['akm', .2], ['svd', .06], ['rpk', .08], ['pso1', .1], ['pbs4', .1], ['kobra', .25], ['mag_ak30', 1], ['mag_ak545', 1], ['a545', 2], ['a76239', 1.5], ['a939', .4], ['medbox', .6], ['surgkit', .4], ['stim', .6], ['lebedev', .1], ['f1', 1], ['v6b2', .2], ['k6b7', .1], ['rd54', .2], ['tatica', .15], ['gunkit', .6], ['chain', 1], ['watch', 1], ['usd', 2], ['rub', 2], ['key_cmd', .2], ['key_fab', .15], ['key_dir', .15], ['implant', .1], ['alloy', .05], ['circuit', .8], ['tube', .8]],
  comandante: [['ak74', .5], ['akm', .3], ['svd', .1], ['aps', .3], ['pso1', .2], ['kobra', .3], ['mag_ak30', 1.5], ['mag_ak545', 1.2], ['a545', 2], ['a76239', 2], ['v6b2', .5], ['k6b7', .2], ['ssh68', .4], ['f1', 1], ['key_post', .5], ['usd', 1.5], ['rub', 1.5], ['map_les', .5], ['racao', .6], ['medbox', .3]],
  deposito: [['mola', 1.2], ['pilha_r', .3], ['detector', .04], ['gunparts', 2], ['circuit', 1.5], ['tube', 1.5], ['wires', 2], ['battery', 1], ['alloy', .1], ['blueprint', .5], ['gunkit', .6], ['scrap', 2], ['fuel', 1], ['bolts', 1.5], ['key_dir', .2]],
  vazio: [['cloth', 1], ['scrap', 1], ['photo', 1], ['bolts', 1]],
  carcaca: [['carne', 1]],
};
const CONT_KIND = { // nome, sprite, grade, nº de itens [min,max], tabela
  armario: { n: 'Armário', spr: 'wardrobe', g: [4, 4], k: [1, 3] }, geladeira: { n: 'Geladeira', spr: 'fridge', g: [3, 4], k: [1, 3] },
  mesa: { n: 'Gaveta da mesa', spr: 'desk', g: [4, 2], k: [1, 2] }, caixa: { n: 'Caixote', spr: 'crate', g: [4, 3], k: [1, 3] },
  ferramentas: { n: 'Caixa de ferramentas', spr: 'toolbox', g: [4, 2], k: [1, 3] }, medico: { n: 'Armário médico', spr: 'medcab', g: [3, 3], k: [1, 3] },
  militar: { n: 'Caixa militar', spr: 'crate_mil', g: [5, 3], k: [1, 3] }, cofre: { n: 'Cofre', spr: 'safe', g: [3, 3], k: [2, 4] },
  eletronica: { n: 'Estante de peças', spr: 'shelf', g: [4, 3], k: [1, 3] }, corpo: { n: 'Corpo de um batedor', spr: 'corpse', g: [4, 3], k: [2, 4] },
  colmeia: { n: 'Colmeia cinzenta', spr: 'nest', g: [3, 3], k: [1, 3] },
  soldado: { n: 'Soldado do cordão', spr: 'corpse', g: [5, 4], k: [2, 4] }, stalker: { n: 'Corpo de um batedor', spr: 'corpse', g: [5, 4], k: [2, 4] },
  esconderijo: { n: 'Esconderijo', spr: 'mound', g: [4, 3], k: [3, 5] }, carcaca: { n: 'Carcaça', spr: 'corpse', g: [4, 3], k: [0, 0] }, bolsa: { n: 'Mochila abandonada', spr: 'bag', g: [4, 3], k: [1, 3] },
  arquivo: { n: 'Arquivo', spr: 'cabinet', g: [3, 3], k: [1, 2], t: 'mesa' }, armario_m: { n: 'Armário de metal', spr: 'locker', g: [3, 4], k: [1, 3], t: 'militar' },
};

// ---------- inimigos ----------
const FOES = {
  gray: { n: 'Cinzento', hp: 70, spd: 105, dmg: 14, reach: 22, rate: .8, sight: 300, hear: 1, xp: 120, drop: [['gtissue', .45], ['implant', .03]] },
  psi: { n: 'Cinzento psíquico', hp: 60, spd: 85, dmg: 18, rate: 2.2, sight: 340, hear: 1.1, xp: 180, ranged: 1, drop: [['gtissue', .55], ['psicrystal', .06], ['implant', .05]] },
  elder: { n: 'Cinzento ancião', hp: 220, spd: 80, dmg: 26, reach: 24, rate: 1.6, sight: 380, hear: 1.2, xp: 450, ranged: 1, blink: 1, drop: [['gtissue', 1], ['implant', .35], ['alloy', .35], ['psicrystal', .25]] },
};

// ---------- animais (Etapa 4) ----------
// sight/hear: alcance; pack: tamanho do grupo; agg: 1 ataca ao ver, .5 só se chegar perto ou for ferido, 0 foge; skin: [item, mín, máx]
const FAUNA = {
  lobo: { n: 'Lobo', hp: 48, spd: 142, dmg: 9, reach: 20, rate: 1.2, sight: 300, hear: 1.2, pack: [3, 4], agg: 1, xp: 60, r: 7, skin: [['carne', 2, 3], ['pele_lobo', 1, 1], ['gordura', 1, 1]] },
  cao: { n: 'Cão feral', hp: 30, spd: 150, dmg: 6, reach: 18, rate: .8, sight: 260, hear: 1.2, pack: [2, 4], agg: 1, xp: 35, r: 6, skin: [['carne', 1, 2], ['pele_cao', 1, 1]] },
  javali: { n: 'Javali', hp: 110, spd: 90, charge: 290, dmg: 20, reach: 20, rate: 2.4, sight: 220, hear: 1, pack: [1, 2], agg: .5, xp: 80, r: 8, skin: [['carne', 3, 5], ['couro_javali', 1, 1], ['gordura', 2, 3]] },
  cervo: { n: 'Cervo', hp: 40, spd: 180, sight: 330, hear: 1.5, pack: [1, 3], agg: 0, xp: 40, r: 7, skin: [['carne', 3, 4], ['couro_cervo', 1, 1], ['gordura', 1, 1]] },
};

// ---------- comerciantes ----------
const TRADERS = {
  volkov: {
    n: 'Sargento Volkov', t: 'Intendente do cordão', look: { jacket: '#5a6340', pants: '#3f4532', hat: 'cap', armor: true }, buys: ['arma', 'branca', 'munição', 'pente', 'acessório', 'proteção', 'equipamento', 'granada', 'escambo', 'roupa'], buyMul: .55,
    intro: 'Vendo o que o exército "perdeu". Pagamento à vista, sem perguntas.',
    stock: [[1, 'makarov', 1.15], [1, 'a918', 1.2], [1, 'pipe', 1.1], [1, 'hatchet', 1.15], [1, 'pa', 1.15], [1, 'fuel', 1.3], [1, 'izh81', 1.15], [1, 'a12', 1.2], [1, 'hardhat', 1.1], [1, 'rig', 1.2], [1, 'assalto', 1.2], [1, 'patrulha', 1.2], [1, 'sacola', 1.2], [1, 'sobretudo', 1.2], [1, 'coturno', 1.2], [1, 'luvas_couro', 1.2], [2, 'ushanka', 1.2], [2, 'balaclava', 1.2], [3, 'parka', 1.25],
      [2, 'tokarev', 1.15], [2, 'a76225', 1.2], [2, 'aks74u', 1.2], [2, 'a545', 1.25], [2, 'ssh68', 1.2], [2, 'v6b2', 1.2], [2, 'mosin', 1.2], [2, 'a76254', 1.25], [2, 'mochila', 1.2], [2, 'rd54', 1.25], [2, 'tatica', 1.25],
      [1, 'mag_pm', 1.2], [1, 'psm', 1.15], [1, 'a54518', 1.2], [1, 'mag_psm', 1.2], [1, 'stock_fold', 1.2], [1, 'pilha', 1.25], [1, 'dosimetro', 1.2], [2, 'radio_p', 1.2], [2, 'mag_tt', 1.2], [2, 'mag_ak545', 1.2], [2, 'sks', 1.2], [2, 'ppsh', 1.2], [2, 'mag_ppsh35', 1.2], [2, 'stock_wood', 1.2], [2, 'qch', 1.2], [2, 'tlight', 1.2], [2, 'sup_pm', 1.25], [2, 'pu', 1.25],
      [3, 'mag_ak30', 1.2], [3, 'mag_rpk45', 1.25], [3, 'mag_svd', 1.25], [3, 'ak74', 1.25], [3, 'aps', 1.25], [3, 'mag_aps', 1.2], [3, 'aps_stock', 1.25], [3, 'saiga', 1.25], [3, 'mag_saiga5', 1.2], [3, 'kobra', 1.25], [3, 'comp', 1.25], [3, 'grip', 1.25], [3, 'laser', 1.3], [3, 'pbs4', 1.3], [3, 'pso1', 1.3], [3, 'mag_bizon', 1.2],
      [3, 'akm', 1.25], [3, 'a76239', 1.25], [3, 'k6b7', 1.25], [3, 'v6b3', 1.3], [3, 'f1', 1.3], [3, 'expedicao', 1.3], [3, 'paraq', 1.3], [3, 'batedor', 1.3], [3, 'bizon', 1.2], [3, 'svd', 1.3]],
  },
  irina: {
    n: 'Dra. Irina Lebedeva', t: 'Médica do posto 7', look: { jacket: '#c9c4b5', pants: '#4a4a44', hat: 'scarf' }, buys: ['médico', 'provisão', 'alienígena', 'material', 'fragmento'], buyMul: .6, buyAlien: .6,
    intro: 'Traga-me amostras deles. Quero entender o que fazem com as nossas mentes.',
    stock: [[1, 'bandage', 1.15], [1, 'ai2', 1.2], [1, 'pills', 1.2], [1, 'water', 1.2], [1, 'tushonka', 1.2], [1, 'bread', 1.15], [1, 'cloth', 1.2], [1, 'tourniquet', 1.2], [1, 'splint', 1.2], [1, 'tea', 1.2], [1, 'kasha', 1.2], [1, 'coffee', 1.2], [2, 'antib', 1.25], [3, 'surgkit', 1.3],
      [1, 'cistamina', 1.2], [1, 'detector', 1.2], [1, 'cinto1', 1.2], [2, 'caixa_pb', 1.25], [3, 'inj_desc', 1.3], [2, 'gp5', 1.2], [2, 'medbox', 1.25], [2, 'stim', 1.25], [2, 'filter', 1.25], [2, 'condmilk', 1.2],
      [3, 'pmk', 1.25], [3, 'lebedev', 1.3], [3, 'racao', 1.2]],
  },
  tolik: {
    n: 'Tolik Rato', t: 'Contrabandista', look: { jacket: '#3a3434', pants: '#2e2e33', hat: 'ushanka' }, buys: null, buyMul: .42, buyAlien: .7,
    intro: 'Compro tudo, vendo tudo. Coisas deles pago em dobro. Quase.',
    stock: [[1, 'map_les', 1.2], [1, 'cig', 1.3], [1, 'matches', 1.3], [1, 'tape', 1.3], [1, 'nails', 1.3], [1, 'tabuas', 1.3], [1, 'firewood', 1.3], [1, 'bolts', 1.3], [1, 'crowbar', 1.2], [1, 'flashlight', 1.25], [1, 'gazua', 1.25], [1, 'pilha', 1.3], [2, 'pilha_r', 1.3], [3, 'frag_x', 1.4], [1, 'samogon', 1.2], [1, 'knife', 1.2], [1, 'gorro', 1.25], [1, 'luvas_la', 1.25], [1, 'telogreika', 1.25], [1, 'primus', 1.25], [1, 'kerosene', 1.25], [1, 'sewkit', 1.25], [2, 'valenki', 1.25], [2, 'galocha', 1.25], [2, 'capa', 1.25], [1, 'gunkit', 1.25], [2, 'mag_ppsh71', 1.3], [2, 'mag_rpk545', 1.3], [3, 'mag_rpk75', 1.35], [3, 'mag_saiga8', 1.3], [3, 'mag_vss10', 1.3], [3, 'a939', 1.3], [3, 'pbs1', 1.35], [3, 'rpk', 1.3], [3, 'vss', 1.4],
      [2, 'key_sov', 1.3], [2, 'map_vos', 1.25], [2, 'wires', 1.3], [2, 'tube', 1.35], [2, 'fuel', 1.2], [2, 'machete', 1.2],
      [3, 'key_post', 1.3], [2, 'key_kolk', 1.3], [2, 'key_cmd', 1.3], [3, 'key_fab', 1.3], [3, 'key_dir', 1.3], [3, 'circuit', 1.35], [3, 'battery', 1.3], [3, 'fireaxe', 1.2], [3, 'sledge', 1.2], [3, 'blueprint', 1.4]],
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
  { id: 'r1', tr: 'irina', req: ['i1'], n: 'Sinal no kolkhoz', d: 'Um radioamador ouviu uma mulher pedindo ajuda no kolkhoz de Lesnoye. Vá até lá. Se estiver viva, ensine o caminho até o Posto 7.', obj: [{ t: 'visit', map: 'lesnoye', zone: 'kolkhoz' }, { t: 'extract', map: 'lesnoye', n: 1 }], rw: { xp: 1200, rub: 5000, ref: 1, rep: .08 } },
  { id: 'r2', tr: 'volkov', req: ['v2'], n: 'O desertor', d: 'Um recruta do cordão largou o posto e está escondido na estação de Lesnoye. Se o cordão achar primeiro, fuzila. Traga-o para cá.', obj: [{ t: 'visit', map: 'lesnoye', zone: 'estacao' }, { t: 'extract', map: 'lesnoye', n: 1 }], rw: { xp: 1600, rub: 8000, ref: 1, rep: .1 } },
  { id: 'r3', tr: 'tolik', req: ['t1'], lvl: 3, n: 'Passagem paga', d: 'Uma família me pagou para entrar no Posto 7. Eu fico com o dinheiro, vocês ficam com eles. Só preciso de comida para a viagem: três latas de carne.', obj: [{ t: 'hand', item: 'tushonka', n: 3 }], rw: { xp: 900, ref: 2, rep: .08 } },
  { id: 'r4', tr: 'irina', req: ['i3'], lvl: 6, n: 'Os do instituto', d: 'Há sobreviventes escondidos perto do Instituto de Vostok-12. Funcionários. Eles viram o que aconteceu. Traga-os.', obj: [{ t: 'visit', map: 'vostok', zone: 'instituto' }, { t: 'extract', map: 'vostok', n: 1 }], rw: { xp: 4000, rub: 20000, ref: 2, rep: .15 } },
  { id: 't4', tr: 'tolik', req: ['t3'], lvl: 8, n: 'Segredos do instituto', d: 'No laboratório do instituto há um relatório. Vale uma fortuna.', obj: [{ t: 'hand', item: 'labdocs', n: 1 }], rw: { xp: 6000, rub: 70000, items: [['expedicao', 1]], rep: .2 } },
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
  beliche: { n: 'Beliches', d: 'Dormir 8 h tira o cansaço. Sem beliche, dorme no colchonete e descansa menos.', lv: [
    { req: [['cloth', 2], ['firewood', 2]], rub: 5000, fx: 'Recuperação 2x mais rápida.' },
    { req: [['cloth', 4], ['nails', 3]], rub: 20000, fx: 'Recuperação 3x mais rápida.' }] },
  radio: { n: 'Rádio', d: 'Escuta o cordão e os outros batedores.', lv: [
    { req: [['tube', 2], ['wires', 2], ['circuit', 1]], rub: 24000, gen: 1, fx: 'Setas na tela apontam para as suas extrações.' },
    { req: [['battery', 1], ['psicrystal', 1]], rub: 70000, gen: 2, fx: 'O mapa mostra as colmeias.' }] },
  ventilacao: { n: 'Ventilação', d: 'Ar limpo: aprende mais rápido.', lv: [
    { req: [['filter', 2], ['tape', 2], ['bolts', 2]], rub: 15000, gen: 1, fx: '+20% XP de skills.' }] },
  agua: { n: 'Filtro de água', d: 'Recolhe a água que escorre pelas paredes e a filtra. Produção passiva: colete no próprio filtro.', lv: [
    { req: [['filter', 1], ['tape', 1], ['wires', 1]], rub: 8000, fx: '1 garrafa de água a cada 6 h (máx. 3). Não precisa de energia.' },
    { req: [['filter', 2], ['wires', 2], ['bolts', 2]], rub: 26000, gen: 1, fx: 'Bomba elétrica: 1 garrafa a cada 3 h com energia (máx. 6).' }] },
  horta: { n: 'Horta hidropônica', d: 'Batatas e ervas em bandejas sob lâmpadas. Só cresce com energia. Produção passiva: colete na estufa.', lv: [
    { req: [['tabuas', 2], ['wires', 2], ['water', 2]], rub: 14000, gen: 1, fx: '2 batatas a cada 8 h com energia (até 8 guardadas).' },
    { req: [['circuit', 1], ['filter', 1], ['tape', 2]], rub: 38000, gen: 2, fx: '2 batatas a cada 6 h e 1 chá de ervas a cada 6 h (até 4).' }] },
  destilaria: { n: 'Destilaria de samogon', d: 'Alambique de cobre no refeitório. Ponha batatas no tonel: a cada ciclo, 3 batatas viram 1 garrafa. Não precisa de energia.', lv: [
    { req: [['scrap', 2], ['wires', 2], ['tape', 1]], rub: 12000, mods: { cozinha: 1 }, fx: '1 samogon a cada 8 h enquanto houver batata (até 4 garrafas).' },
    { req: [['bolts', 3], ['pipe', 1], ['scrap', 2]], rub: 30000, fx: '1 samogon a cada 5 h (até 6 garrafas).' }] },
  lab: { n: 'Laboratório', d: 'A bancada de análise atrás da porta blindada. Estuda fragmentos (revela bônus e penalidade e valoriza a peça), analisa amostras e faz pesquisas que liberam receitas novas. Precisa de energia.', lv: [
    { req: [['circuit', 1], ['tube', 1], ['wires', 2]], rub: 30000, gen: 1, fx: 'Estudo de fragmentos (6 h), análise de amostras e pesquisas básicas.' },
    { req: [['circuit', 2], ['tube', 2], ['psicrystal', 1]], rub: 90000, gen: 2, fx: 'Estudo e pesquisa 2x mais rápidos. Pesquisas avançadas.' }] },
  descont: { n: 'Câmara de descontaminação', d: 'Limpa sozinha, um por vez, os itens contaminados guardados no abrigo: depósito, porta-malas do UAZ, baú e a sua bagagem. Precisa de energia.', lv: [
    { req: [['filter', 2], ['tube', 1], ['bolts', 3]], rub: 25000, gen: 1, fx: '1 item (ou pilha de itens) a cada 2 h com energia.' },
    { req: [['filter', 3], ['circuit', 1], ['wires', 2]], rub: 60000, gen: 2, fx: '1 item a cada 40 min com energia.' }] },
  tiro: { n: 'Estande de tiro', d: 'Treino de pontaria dentro da base.', lv: [
    { req: [['firewood', 3], ['nails', 2]], rub: 6000, fx: 'Atire no alvo para treinar Pontaria.' }] },
};
const RECIPES = [
  { st: 'bancada', lv: 1, in: [['bolts', 1], ['scrap', 1]], out: ['a918', 60], t: 240 },
  { st: 'bancada', lv: 1, in: [['tape', 1], ['wires', 1]], out: ['flashlight', 1], t: 180 },
  { st: 'bancada', lv: 1, in: [['scrap', 1], ['firewood', 1]], out: ['a12', 20], t: 240 },
  { st: 'bancada', lv: 1, in: [['scrap', 1], ['bolts', 1], ['tape', 1]], out: ['primus', 1], t: 300 },
  { st: 'bancada', lv: 1, in: [['cloth', 2], ['nails', 1]], out: ['sewkit', 1], t: 90 },
  { st: 'bancada', lv: 1, in: [['gunparts', 1], ['tape', 1], ['cloth', 1]], out: ['gunkit', 1], t: 300 },
  { st: 'bancada', lv: 1, in: [['scrap', 1], ['bolts', 1]], out: ['a54518', 60], t: 240 },
  { st: 'bancada', lv: 2, in: [['pipe', 1], ['cloth', 2], ['tape', 1]], out: ['sup_pm', 1], t: 420 },
  { st: 'bancada', lv: 3, in: [['gunparts', 2], ['scrap', 2], ['bolts', 1]], out: ['a939', 40], t: 720 },
  { st: 'bancada', lv: 2, in: [['gunparts', 1], ['scrap', 2]], out: ['a545', 60], t: 480 },
  { st: 'bancada', lv: 2, in: [['gunparts', 1], ['scrap', 2], ['bolts', 1]], out: ['a76239', 60], t: 540 },
  { st: 'bancada', lv: 2, in: [['fuel', 1], ['bolts', 2], ['tape', 1]], out: ['f1', 2], t: 600 },
  { st: 'bancada', lv: 3, in: [['gunparts', 2], ['scrap', 3]], out: ['a76254', 40], t: 720 },
  { st: 'bancada', lv: 3, in: [['alloy', 1], ['v6b2', 1]], out: ['v6b3', 1], t: 900 },
  { st: 'medico', lv: 1, in: [['cloth', 2]], out: ['bandage', 3], t: 180 },
  { st: 'medico', lv: 1, in: [['cloth', 1]], out: ['impband', 3], t: 45 },
  { st: 'medico', lv: 1, in: [['firewood', 1], ['tape', 1]], out: ['splint', 2], t: 120 },
  { st: 'medico', lv: 2, in: [['cloth', 1], ['tape', 1], ['bolts', 1]], out: ['tourniquet', 2], t: 180 },
  { st: 'medico', lv: 2, in: [['bandage', 2], ['pills', 1], ['cloth', 1]], out: ['ai2', 1], t: 420 },
  { st: 'medico', lv: 2, in: [['ai2', 2], ['bandage', 2]], out: ['medbox', 1], t: 600 },
  { st: 'medico', lv: 3, in: [['gtissue', 2], ['stim', 1]], out: ['lebedev', 1], t: 900 },
  { st: 'cozinha', lv: 1, in: [['tea', 1], ['water', 1]], out: ['tea_c', 2], t: 30 },
  { st: 'cozinha', lv: 1, in: [['kasha', 1], ['water', 1]], out: ['kasha_c', 2], t: 90 },
  { st: 'cozinha', lv: 1, in: [['potato', 2]], out: ['potato_b', 2], t: 60 },
  { st: 'cozinha', lv: 1, in: [['tushonka', 1]], out: ['tush_c', 1], t: 20 },
  { st: 'cozinha', lv: 1, in: [['potato', 3]], out: ['samogon', 1], t: 420 },
  { st: 'cozinha', lv: 1, in: [['potato', 2], ['tushonka', 1]], out: ['stew', 1], t: 300 },
  { st: 'cozinha', lv: 2, in: [['condmilk', 1], ['bread', 1], ['water', 1]], out: ['racao', 1], t: 480 },
  { st: 'cozinha', lv: 1, in: [['carne', 1]], out: ['carne_a', 1], t: 40 },
  { st: 'cozinha', lv: 1, in: [['carne', 1], ['potato', 1], ['gordura', 1]], out: ['stew', 2], t: 240 },
  { st: 'bancada', lv: 1, in: [['gunparts', 1], ['gordura', 1], ['cloth', 1]], out: ['gunkit', 1], t: 300 },
  { st: 'bancada', lv: 1, in: [['pele_lobo', 1], ['cloth', 1]], out: ['ushanka_l', 1], t: 300 },
  { st: 'bancada', lv: 1, in: [['pele_cao', 1], ['cloth', 1]], out: ['luvas_pele', 1], t: 180 },
  { st: 'bancada', lv: 2, in: [['couro_javali', 1], ['couro_cervo', 1], ['nails', 1]], out: ['unty', 1], t: 480 },
  { st: 'bancada', lv: 2, in: [['pele_lobo', 2], ['couro_cervo', 1], ['cloth', 2]], out: ['tulup', 1], t: 900 },
  // etapa 4B
  { st: 'bancada', lv: 1, in: [['cloth', 2], ['bolts', 1]], out: ['cinto1', 1], t: 150 },
  { st: 'bancada', lv: 1, in: [['wires', 1], ['mola', 2]], out: ['gazua', 1], t: 120 },
  { st: 'lab', lv: 1, pq: 'cista', in: [['pills', 1], ['filter', 1]], out: ['cistamina', 2], t: 120 },
  { st: 'lab', lv: 1, pq: 'desc', in: [['pills', 1], ['filter', 1], ['gtissue', 1]], out: ['inj_desc', 1], t: 240 },
  { st: 'lab', lv: 1, pq: 'psi', in: [['gtissue', 1], ['pills', 1], ['stim', 1]], out: ['inj_psi', 1], t: 300 },
  { st: 'lab', lv: 1, pq: 'caixa', in: [['scrap', 4], ['bolts', 2], ['tape', 1]], out: ['caixa_pb', 1], t: 360 },
  { st: 'lab', lv: 1, pq: 'pilhar', in: [['pilha', 2], ['wires', 1], ['tube', 1]], out: ['pilha_r', 2], t: 240 },
  { st: 'lab', lv: 1, pq: 'det2', in: [['detector', 1], ['circuit', 1], ['wires', 1]], out: ['detector2', 1], t: 480 },
  { st: 'lab', lv: 2, pq: 'det3', in: [['detector2', 1], ['circuit', 1], ['tube', 1], ['psicrystal', 1]], out: ['detector3', 1], t: 720 },
  { st: 'lab', lv: 1, pq: 'cinto2', in: [['cinto1', 1], ['cloth', 2], ['gtissue', 1]], out: ['cinto2', 1], t: 360 },
  { st: 'lab', lv: 2, pq: 'cinto3', in: [['cinto2', 1], ['alloy', 1], ['cloth', 2]], out: ['cinto3', 1], t: 600 },
];
// pesquisas do laboratório: custo em pontos de pesquisa (estudo de fragmentos e análise de amostras), horas e nível do laboratório
const PESQ = {
  cista: { n: 'Cistamina caseira', d: 'Comprimidos radioprotetores com filtro e remédio comum.', pts: 1, h: 3, lv: 1 },
  caixa: { n: 'Caixa blindada', d: 'Uma caixa forrada de chumbo para carregar fragmentos sem se contaminar.', pts: 1, h: 4, lv: 1 },
  desc: { n: 'Injeção descontaminante', d: 'Limpa a maior parte da contaminação do corpo.', pts: 2, h: 5, lv: 1 },
  pilhar: { n: 'Pilha recarregável', d: 'Pilhas que recarregam com o gerador.', pts: 1, h: 3, lv: 1 },
  psi: { n: 'Injeção antipsíquica', d: 'Imunidade psíquica de 2 min, e acalma.', pts: 2, h: 6, lv: 1 },
  det2: { n: 'Detector com bússola', d: 'Uma seta aponta o fragmento mais próximo.', pts: 2, h: 6, lv: 1 },
  cinto2: { n: 'Cinto com 2 encaixes', d: 'Reforço de tecido cinzento para segurar dois fragmentos.', pts: 3, h: 6, lv: 1 },
  det3: { n: 'Detector com visor', d: 'O visor marca os fragmentos num raio de 6 m.', pts: 4, h: 10, lv: 2, req: 'det2' },
  cinto3: { n: 'Cinto com 3 encaixes', d: 'Placas de liga alienígena: três fragmentos.', pts: 5, h: 10, lv: 2, req: 'cinto2' },
};

// ---------- personagem ----------
const SKILLS = {
  resist: { n: 'Resistência', d: 'Correr. +2% de fôlego por nível.' },
  forca: { n: 'Força', d: 'Golpes e arremesso. +2% de dano corpo a corpo e +3% de alcance da granada por nível.' },
  vigor: { n: 'Vigor', d: 'Andar e correr com carga. +0,8 kg de carga confortável, -2% de fôlego gasto quando pesado e -4% de chance de torção por nível.' },
  metab: { n: 'Metabolismo', d: 'Comer e beber. -2% de gasto de energia e água por nível.' },
  furt: { n: 'Furtividade', d: 'Andar agachado. -2% de ruído por nível.' },
  mira: { n: 'Pontaria', d: 'Acertar tiros. -2% de dispersão por nível.' },
  armas: { n: 'Manuseio', d: 'Recarregar. -2% no tempo de recarga por nível.' },
  medic: { n: 'Primeiros Socorros', d: 'Tratar ferimentos. +3% de cura, -2% de tempo e -4% de chance de infecção por nível.' },
  busca: { n: 'Garimpo', d: 'Vasculhar. +3% de velocidade por nível.' },
  sobrev: { n: 'Sobrevivência', d: 'Frio, fogo e cozinha. -3% de perda de calor e +3% de rendimento da comida cozida por nível.' },
  rastro: { n: 'Rastreamento', d: 'Caça e rastros. Pegadas de bichos mais visíveis fora da neve, -3% no tempo de esfolar e +5% de chance de carne extra por nível.' },
  artes: { n: 'Artesão', d: 'Produzir na base. -2% no tempo por nível.' },
  sangue: { n: 'Sangue Frio', d: 'Sobe agindo sob pressão (no escuro, ferido, cercado). -3% de estresse ganho, -2% do tremor de dor e +4% de recuperação do estresse por nível.' },
  costura: { n: 'Remendo', d: 'Sobe consertando roupa. +3% de estado restaurado por remendo e +2,5% de chance de não gastar o uso do kit por nível.' },
  sucata: { n: 'Sucateiro', d: 'Sobe desmontando itens. +2,5% de chance de recuperar cada peça por nível.' },
  eletro: { n: 'Eletrônica', d: 'Sobe usando e trocando pilhas e montando aparelhos. -2% de gasto de pilha e -4% de falha por umidade por nível.' },
  arromb: { n: 'Arrombamento', d: 'Sobe abrindo trancas sem chave. -3% no tempo, -4% de chance de quebrar a gazua e -2% de ruído do pé de cabra por nível.' },
};
const PERKS = {
  bolsos: { n: 'Bolsos fundos', d: '+1 bolso (5 no total).', tier: 1 }, mula: { n: 'Mula', d: '+12 kg de carga confortável.', tier: 1 }, pulmao: { n: 'Pulmão de aço', d: '+30% de fôlego.', tier: 1 },
  maos: { n: 'Mãos rápidas', d: 'Recarga 20% mais rápida.', tier: 2, req: 'pulmao' }, olho: { n: 'Olho de águia', d: '-15% de dispersão e mira mais longa.', tier: 2, req: 'mula' }, faro: { n: 'Faro', d: 'Vasculha 35% mais rápido.', tier: 2, req: 'bolsos' },
  cirurgiao: { n: 'Cirurgião de campo', d: 'Cura 30% mais e mais rápido.', tier: 3, req: 'faro' }, sombra: { n: 'Sombra', d: '-30% de ruído ao andar.', tier: 3, req: 'maos' }, mente: { n: 'Mente blindada', d: '-25% de dano psíquico.', tier: 3, req: 'olho' },
  coracao: { n: 'Coração forte', d: '+20 de vida máxima.', tier: 4, req: 'cirurgiao' }, negociante: { n: 'Negociante', d: 'Preços 8% melhores nos comerciantes.', tier: 4, req: 'mente' }, engenho: { n: 'Engenhoso', d: 'Produção 25% mais rápida.', tier: 4, req: 'sombra' },
};
// ---------- dificuldade (escolhida no novo jogo) ----------
const DIFF = {
  turista: { n: 'Turista', d: 'Para conhecer a zona.', food: .6, cold: .6, fat: .6, inj: .5, foes: .75, death: 'equip' },
  stalker: { n: 'Stalker', d: 'O equilíbrio pensado para o jogo.', food: 1, cold: 1, fat: 1, inj: 1, foes: 1, death: 'pouch' },
  veterano: { n: 'Veterano', d: 'Tudo pesa mais.', food: 1.35, cold: 1.4, fat: 1.3, inj: 1.5, foes: 1.25, death: 'pouch' },
};
const DIFF_KEYS = [['food', 'Fome e sede', .5, 2], ['cold', 'Frio', .5, 2], ['fat', 'Cansaço', .5, 2], ['inj', 'Ferimentos', .5, 2], ['foes', 'Quantidade de cinzentos', .6, 1.6]];
const DEATH_OPTS = { pouch: 'Perde tudo, menos os bolsos seguros da mochila', clothes: 'Mantém as roupas e os bolsos seguros', equip: 'Perde só a bagagem (bolsos, colete de carga e mochila); os bolsos seguros voltam' };
const xpForLevel = l => Math.round(800 * Math.pow(l, 1.45));

// ---------- mapas ----------
const MAPS = {
  lesnoye: { ins: .7, n: 'Lesnoye', s: 'Aldeia e kolkhoz', d: 'Isbás de madeira, a fazenda coletiva, a estação de trem e o posto militar abandonado. Bom lugar para começar.', time: 25 * 60, lvl: 1, risk: 1 },
  vostok: { ins: .55, n: 'Vostok-12', s: 'Cidade fechada', d: 'Prédios de painéis, a fábrica e o Instituto onde tudo começou. Mais cinzentos, saque melhor.', time: 30 * 60, lvl: 4, risk: 2 },
};
