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
  bandagem: { n: 'Bandagem', p: 0.05, v: 20, w: 1, h: 1, st: 1, cat: 'medico', med: { t: 2.6, leve: 1 } },
  iodo: { n: 'Frasco de iodo', p: 0.1, v: 15, w: 1, h: 1, st: 1, cat: 'medico', med: { t: 1.6, desinf: 1, cura: 12 } },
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
  r918p: { n: 'Cartuchos 9×18 perfurantes', p: 0.012, v: 5, w: 1, h: 1, st: 50, cat: 'municao', cal: 'm918' },
  r918t: { n: 'Cartuchos 9×18 traçantes', p: 0.012, v: 4, w: 1, h: 1, st: 50, cat: 'municao', cal: 'm918' },
  r762p: { n: 'Cartuchos 7,62×39 perfurantes', p: 0.016, v: 7, w: 1, h: 1, st: 60, cat: 'municao', cal: 'municao' },
  r762t: { n: 'Cartuchos 7,62×39 traçantes', p: 0.016, v: 5, w: 1, h: 1, st: 60, cat: 'municao', cal: 'municao' },
  // pentes: arma em que entram e capacidade; as balas ficam dentro, a última que entra é a primeira que sai
  pm8: { n: 'Pente de Makarov (8)', p: 0.09, v: 20, w: 1, h: 1, st: 1, cat: 'municao', pente: { arma: 'pm', cap: 8, cal: 'm918' } },
  akm30: { n: 'Pente de AK (30)', p: 0.33, v: 45, w: 1, h: 2, st: 1, cat: 'municao', pente: { arma: 'akm', cap: 30, cal: 'municao' } },
  akm10: { n: 'Pente curto de AK (10)', p: 0.2, v: 30, w: 1, h: 1, st: 1, cat: 'municao', pente: { arma: 'akm', cap: 10, cal: 'municao' } },
  rpk40: { n: 'Pente de RPK (40)', p: 0.42, v: 90, w: 1, h: 2, st: 1, cat: 'municao', pente: { arma: 'akm', cap: 40, cal: 'municao' } },
  // armas e equipamento
  akm: { n: 'Fuzil AKM', p: 3.6, v: 600, w: 5, h: 2, st: 1, cat: 'arma', slot: 'prim', arma: 'akm' },
  pm: { n: 'Pistola Makarov PM', p: 0.8, v: 180, w: 2, h: 1, st: 1, cat: 'arma', slot: 'sec', arma: 'pm' },
  ushanka: { n: 'Ushanka', p: 0.3, v: 15, w: 2, h: 2, st: 1, cat: 'equip', slot: 'hat', prot: { frio: 0.25 } },
  colete: { n: 'Colete de carga', p: 1.1, v: 90, w: 3, h: 3, st: 1, cat: 'equip', slot: 'rig', grid: [4, 2] },
  veshmeshok: { n: 'Mochila de lona', p: 0.9, v: 60, w: 3, h: 3, st: 1, cat: 'equip', slot: 'pack', grid: [5, 4] },
  // ---- médicos (med: t = segundos para usar; efeitos aplicados em saude.js) ----
  atadura: { n: 'Atadura elástica', p: 0.08, v: 25, w: 1, h: 1, st: 1, cat: 'medico', med: { t: 3, leve: 1, torcao: 1 } },
  garrote: { n: 'Garrote improvisado', p: 0.1, v: 30, w: 1, h: 1, st: 1, cat: 'medico', med: { t: 4, forteMembro: 1, garrote: 1 } },
  garrotemil: { n: 'Garrote militar', p: 0.1, v: 70, w: 1, h: 1, st: 1, cat: 'medico', med: { t: 2, forteMembro: 1, garrote: 1 } },
  gaze: { n: 'Gaze hemostática', p: 0.1, v: 90, w: 1, h: 1, st: 1, cat: 'medico', med: { t: 4, forte: 1, leve: 1 } },
  talamad: { n: 'Tala de madeira', p: 0.4, v: 20, w: 1, h: 2, st: 1, cat: 'medico', med: { t: 6, tala: 1 } },
  talaalu: { n: 'Tala de alumínio', p: 0.2, v: 80, w: 1, h: 2, st: 1, cat: 'medico', med: { t: 4, tala: 2 } },
  kitcir: { n: 'Kit cirúrgico militar', p: 0.9, v: 400, w: 2, h: 1, st: 1, cat: 'medico', med: { t: 15, cirurgia: 1 } },
  kitvet: { n: 'Kit cirúrgico de veterinário', p: 1.1, v: 180, w: 2, h: 1, st: 1, cat: 'medico', med: { t: 22, cirurgia: 1, sujo: 1 } },
  ai2: { n: 'Kit AI-2', p: 0.2, v: 120, w: 1, h: 1, st: 1, cat: 'medico', ch: 3, med: { t: 3, leve: 1, analg: 60, iodeto: 120 } },
  enfermaria: { n: 'Kit de enfermaria', p: 1.4, v: 220, w: 2, h: 2, st: 1, cat: 'medico', med: { t: 12, cura: 60 } },
  alcool: { n: 'Frasco de álcool', p: 0.3, v: 15, w: 1, h: 1, st: 1, cat: 'medico', med: { t: 2, desinf: 1 } },
  esparadrapo: { n: 'Esparadrapo', p: 0.03, v: 8, w: 1, h: 1, st: 3, cat: 'medico', med: { t: 1, cura: 6 } },
  antibiotico: { n: 'Antibiótico', p: 0.05, v: 90, w: 1, h: 1, st: 1, cat: 'medico', med: { t: 2, antibio: 1 } },
  sutura: { n: 'Agulha e linha de sutura', p: 0.05, v: 45, w: 1, h: 1, st: 1, cat: 'medico', med: { t: 7, sutura: 1 } },
  // ---- remédios ----
  analgin: { n: 'Analgin', p: 0.03, v: 25, w: 1, h: 1, st: 4, cat: 'medico', med: { t: 1.5, analg: 120 } },
  promedol: { n: 'Seringa de promedol', p: 0.05, v: 150, w: 1, h: 1, st: 1, cat: 'medico', med: { t: 2, analg: 300, promedol: 300 } },
  iodeto: { n: 'Iodeto de potássio', p: 0.03, v: 40, w: 1, h: 1, st: 4, cat: 'medico', med: { t: 1.5, iodeto: 300 } },
  antirrad: { n: 'Antirradiação injetável', p: 0.05, v: 160, w: 1, h: 1, st: 1, cat: 'medico', med: { t: 2.5, antirrad: 40 } },
  estimulante: { n: 'Estimulante militar', p: 0.05, v: 130, w: 1, h: 1, st: 1, cat: 'medico', med: { t: 2, estim: 60 } },
  calmante: { n: 'Calmante', p: 0.03, v: 45, w: 1, h: 1, st: 4, cat: 'medico', med: { t: 1.5, calm: 180 } },
  vitaminas: { n: 'Vitaminas', p: 0.05, v: 30, w: 1, h: 1, st: 4, cat: 'medico', med: { t: 1.5, vitam: 300 } },
  colirio: { n: 'Colírio', p: 0.03, v: 20, w: 1, h: 1, st: 1, cat: 'medico', med: { t: 2, colirio: 1 } },
  // ---- proteção (prot: fis = física na parte coberta, frio, rad, psi; dur = durabilidade do que é balístico) ----
  gorro: { n: 'Gorro de lã', p: 0.1, v: 10, w: 1, h: 1, st: 1, cat: 'equip', slot: 'hat', prot: { frio: 0.12 } },
  bone: { n: 'Boné de motorista', p: 0.08, v: 6, w: 1, h: 1, st: 1, cat: 'equip', slot: 'hat', prot: {} },
  ssh68: { n: 'Capacete SSh-68', p: 1.4, v: 160, w: 2, h: 2, st: 1, cat: 'equip', slot: 'hat', prot: { fis: 0.5, dur: 80 }, surdo: 1 },
  ssh40: { n: 'Capacete SSh-40', p: 1.6, v: 90, w: 2, h: 2, st: 1, cat: 'equip', slot: 'hat', prot: { fis: 0.4, dur: 70 }, surdo: 1 },
  tanquista: { n: 'Capacete de tanquista', p: 0.6, v: 60, w: 2, h: 2, st: 1, cat: 'equip', slot: 'hat', prot: { fis: 0.15, frio: 0.15, psi: 0.1, dur: 40 } },
  moto: { n: 'Capacete de motociclista', p: 1.2, v: 70, w: 2, h: 2, st: 1, cat: 'equip', slot: 'hat', prot: { fis: 0.35, frio: 0.1, dur: 50 } },
  capuz: { n: 'Capuz forrado de chumbo', p: 1.8, v: 120, w: 2, h: 2, st: 1, cat: 'equip', slot: 'hat', prot: { rad: 0.15, psi: 0.1 } },
  mineiro: { n: 'Capacete de mineiro', p: 0.9, v: 80, w: 2, h: 2, st: 1, cat: 'equip', slot: 'hat', prot: { fis: 0.2, dur: 50 } },
  chapeu: { n: 'Chapéu de pele de soldado', p: 0.4, v: 30, w: 2, h: 2, st: 1, cat: 'equip', slot: 'hat', prot: { frio: 0.3 } },
  gp5: { n: 'Máscara de gás GP-5', p: 0.9, v: 90, w: 2, h: 2, st: 1, cat: 'equip', slot: 'face', prot: { rad: 0.35, psi: 0.05 } },
  pmk: { n: 'Máscara de gás PMK', p: 0.8, v: 140, w: 2, h: 2, st: 1, cat: 'equip', slot: 'face', prot: { rad: 0.35, psi: 0.05 } },
  respirador: { n: 'Respirador de pedreiro', p: 0.15, v: 20, w: 1, h: 1, st: 1, cat: 'equip', slot: 'face', prot: { rad: 0.12 } },
  cachecol: { n: 'Cachecol', p: 0.2, v: 12, w: 1, h: 1, st: 1, cat: 'equip', slot: 'face', prot: { frio: 0.1 } },
  balaclava: { n: 'Balaclava', p: 0.1, v: 20, w: 1, h: 1, st: 1, cat: 'equip', slot: 'face', prot: { frio: 0.12 }, ruido: 0.9 },
  oculossolda: { n: 'Óculos de solda', p: 0.2, v: 25, w: 1, h: 1, st: 1, cat: 'equip', slot: 'face', prot: { psi: 0.15 } },
  oculosesqui: { n: 'Óculos de esqui', p: 0.15, v: 35, w: 1, h: 1, st: 1, cat: 'equip', slot: 'face', prot: { frio: 0.05 } },
  mascaracarvao: { n: 'Máscara com filtro de carvão', p: 0.5, v: 70, w: 2, h: 1, st: 1, cat: 'equip', slot: 'face', prot: { rad: 0.2 } },
  abafador: { n: 'Fone abafador', p: 0.3, v: 50, w: 2, h: 1, st: 1, cat: 'equip', slot: 'face', prot: { psi: 0.3 }, surdo: 1 },
  telogreika: { n: 'Telogreika acolchoada', p: 1.6, v: 40, w: 2, h: 3, st: 1, cat: 'equip', slot: 'coat', prot: { frio: 0.35 } },
  sobretudo: { n: 'Sobretudo do exército', p: 2.6, v: 70, w: 2, h: 3, st: 1, cat: 'equip', slot: 'coat', prot: { frio: 0.5 } },
  capachuva: { n: 'Capa de chuva', p: 0.7, v: 30, w: 2, h: 2, st: 1, cat: 'equip', slot: 'coat', prot: { frio: 0.05 }, chuva: 1 },
  jaqueta: { n: 'Jaqueta de couro', p: 1.8, v: 110, w: 2, h: 3, st: 1, cat: 'equip', slot: 'coat', prot: { fis: 0.1, frio: 0.25, dur: 60 } },
  agasalho: { n: 'Agasalho esportivo', p: 0.6, v: 45, w: 2, h: 2, st: 1, cat: 'equip', slot: 'coat', prot: { frio: 0.12 }, ruido: 0.85 },
  klmk: { n: 'Camuflado KLMK', p: 0.5, v: 60, w: 2, h: 2, st: 1, cat: 'equip', slot: 'coat', prot: { frio: 0.08 }, ruido: 0.85 },
  l1: { n: 'Roupa de proteção L-1', p: 3.2, v: 200, w: 3, h: 3, st: 1, cat: 'equip', slot: 'coat', prot: { frio: 0.15, rad: 0.45 }, ruido: 1.3 },
  avental: { n: 'Avental de chumbo', p: 6.5, v: 150, w: 3, h: 3, st: 1, cat: 'equip', slot: 'coat', prot: { rad: 0.3 } },
  calcaacol: { n: 'Calça acolchoada', p: 1.0, v: 30, w: 2, h: 3, st: 1, cat: 'equip', slot: 'legs', prot: { frio: 0.15 } },
  calcaex: { n: 'Calça do exército', p: 0.8, v: 35, w: 2, h: 3, st: 1, cat: 'equip', slot: 'legs', prot: { frio: 0.1 } },
  luvasla: { n: 'Luvas de lã', p: 0.1, v: 12, w: 1, h: 1, st: 1, cat: 'equip', slot: 'hands', prot: { frio: 0.1 }, luvas: 1 },
  luvastat: { n: 'Luvas táticas', p: 0.15, v: 60, w: 1, h: 1, st: 1, cat: 'equip', slot: 'hands', prot: { frio: 0.05 }, luvas: 1, recarga: 0.85 },
  valenki: { n: 'Valenki (botas de feltro)', p: 1.2, v: 40, w: 2, h: 2, st: 1, cat: 'equip', slot: 'feet', prot: { frio: 0.2 }, ruido: 0.8, molha: 1 },
  botasex: { n: 'Botas do exército', p: 1.4, v: 60, w: 2, h: 2, st: 1, cat: 'equip', slot: 'feet', prot: { frio: 0.1 }, firme: 1 },
  botasborracha: { n: 'Botas de borracha', p: 1.1, v: 25, w: 2, h: 2, st: 1, cat: 'equip', slot: 'feet', prot: { frio: 0.05 }, chuvaPe: 1 },
  c6b2: { n: 'Colete 6B2', p: 4.8, v: 350, w: 3, h: 3, st: 1, cat: 'equip', slot: 'armor', prot: { fis: 0.45, dur: 110 }, ruido: 1.1 },
  c6b3: { n: 'Colete 6B3', p: 8.5, v: 600, w: 3, h: 3, st: 1, cat: 'equip', slot: 'armor', prot: { fis: 0.65, dur: 150 }, ruido: 1.2 },
  cmilicia: { n: 'Colete da milícia', p: 2.8, v: 180, w: 3, h: 3, st: 1, cat: 'equip', slot: 'armor', prot: { fis: 0.25, dur: 70 } },
  placaaco: { n: 'Placa de aço improvisada', p: 5.5, v: 90, w: 2, h: 3, st: 1, cat: 'equip', slot: 'armor', prot: { fis: 0.4, dur: 90 }, ruido: 1.25 },
  ccouro: { n: 'Colete de couro reforçado', p: 2.2, v: 70, w: 3, h: 3, st: 1, cat: 'equip', slot: 'armor', prot: { fis: 0.15, dur: 60 } },
  cceramica: { n: 'Colete com placa cerâmica', p: 6.0, v: 700, w: 3, h: 3, st: 1, cat: 'equip', slot: 'armor', prot: { fis: 0.6, dur: 60 } },
  chicom: { n: 'Chicom (colete chinês)', p: 0.6, v: 70, w: 3, h: 2, st: 1, cat: 'equip', slot: 'rig', grid: [3, 2] },
  cinto: { n: 'Cinto com bornal', p: 0.5, v: 30, w: 2, h: 2, st: 1, cat: 'equip', slot: 'rig', grid: [2, 2] },
  bandoleira: { n: 'Bandoleira de cartuchos', p: 0.4, v: 25, w: 2, h: 1, st: 1, cat: 'equip', slot: 'rig', grid: [4, 1], soMunicao: 1 },
  pescador: { n: 'Colete de pescador', p: 0.5, v: 40, w: 3, h: 2, st: 1, cat: 'equip', slot: 'rig', grid: [4, 2] },
  portapentes: { n: 'Porta-pentes de lona', p: 0.6, v: 45, w: 2, h: 2, st: 1, cat: 'equip', slot: 'rig', grid: [2, 3] },
  pochete: { n: 'Pochete', p: 0.2, v: 15, w: 2, h: 1, st: 1, cat: 'equip', slot: 'rig', grid: [2, 1] },
  rd54: { n: 'Mochila RD-54', p: 1.3, v: 150, w: 3, h: 3, st: 1, cat: 'equip', slot: 'pack', grid: [4, 5] },
  paraquedista: { n: 'Mochila de paraquedista', p: 1.8, v: 220, w: 3, h: 4, st: 1, cat: 'equip', slot: 'pack', grid: [5, 6] },
  turista: { n: 'Mochila de turista soviético', p: 2.0, v: 120, w: 4, h: 4, st: 1, cat: 'equip', slot: 'pack', grid: [6, 5], ruido: 1.2 },
  sacola: { n: 'Sacola de feira (xadrez)', p: 0.7, v: 20, w: 3, h: 3, st: 1, cat: 'equip', slot: 'pack', grid: [6, 6], semCorrer: 1 },
  bolsaombro: { n: 'Bolsa de lona de ombro', p: 0.6, v: 35, w: 3, h: 2, st: 1, cat: 'equip', slot: 'pack', grid: [4, 3] },
  mala: { n: 'Mala velha', p: 2.2, v: 25, w: 3, h: 3, st: 1, cat: 'equip', slot: 'pack', grid: [6, 4], lento: 0.9 },
  bornal: { n: 'Bornal de caçador', p: 0.4, v: 40, w: 2, h: 2, st: 1, cat: 'equip', slot: 'pack', grid: [3, 3], ruido: 0.9 },
  escolar: { n: 'Mochila escolar', p: 0.5, v: 15, w: 2, h: 3, st: 1, cat: 'equip', slot: 'pack', grid: [3, 4] },
  mochilaradio: { n: 'Mochila de rádio militar', p: 4.0, v: 260, w: 3, h: 3, st: 1, cat: 'equip', slot: 'pack', grid: [4, 4] },
};
export const SOLTA = { m918: 'r918', municao: 'r762' };      // calibre → cartuchos soltos comuns
// tipos de bala: dano relativo, penetração de proteção (0–1) e traçante
export const BALA = { r918: { dano: 1, pen: 0.1 }, r918p: { dano: 0.85, pen: 0.45 }, r918t: { dano: 0.95, pen: 0.15, tr: 1 }, r762: { dano: 1, pen: 0.3 }, r762p: { dano: 0.9, pen: 0.7 }, r762t: { dano: 0.95, pen: 0.35, tr: 1 } };
export const PENTE = { pm: 'pm8', akm: 'akm30' };              // pente de fábrica de cada arma
// estimativa do pente, como quem confere no peso e na janela
export function estimativa(n, cap) {
  if (n <= 0) return 'vazio'; const f = n / cap;
  return f > 0.85 ? 'cheio' : f > 0.55 ? 'quase cheio' : f > 0.3 ? 'pela metade' : f > 0.12 ? 'menos da metade' : 'quase vazio';
}
// slots do personagem (silhueta) e atalhos rápidos (teclas 4–7: remédio e comida)
export const SLOTS = { hat: 'Cabeça', face: 'Rosto', coat: 'Casaco', armor: 'Colete balístico', rig: 'Colete de carga', pack: 'Mochila', hands: 'Luvas', legs: 'Calça', feet: 'Botas', prim: 'Arma principal', back: 'Segunda arma', sec: 'Pistola', melee: 'Faca' };
export const QUICK = ['q0', 'q1', 'q2', 'q3'];
export const COMIDA = { tushonka: { t: 2.2, cura: 8 }, kasha: { t: 2.2, cura: 7 }, racao: { t: 2.6, cura: 15 }, pao: { t: 1.6, cura: 5 } };
export const usavel = k => !!(ITENS[k] && ITENS[k].med) || !!COMIDA[k];
export const ATALHO = { has: usavel };
export const slotAccepts = (s, it) => { const d = ITENS[it.k]; return QUICK.includes(s) ? ATALHO.has(it.k) : d.slot === s || (s === 'back' && d.slot === 'prim'); };

// recipientes do mapa: grade de cada um
export const KINDS = {
  armario: { n: 'Armário', t: 'casa', g: [5, 4] }, bau: { n: 'Baú', t: 'casa', g: [5, 3] }, geladeira: { n: 'Geladeira', t: 'comida', g: [4, 4] },
  prateleira: { n: 'Prateleira', t: 'loja', g: [6, 2] }, caixote: { n: 'Caixote', t: 'ferramentas', g: [5, 3] }, ferramentas: { n: 'Caixa de ferramentas', t: 'ferramentas', g: [4, 2] },
  portamalas: { n: 'Porta-malas', t: 'carro', g: [6, 3] }, militar: { n: 'Caixa militar', t: 'militar', g: [6, 4] }, lixo: { n: 'Contêiner de lixo', t: 'lixo', g: [4, 3] },
  mochila: { n: 'Mochila abandonada', t: 'mochila', g: [5, 4] }, destrocos: { n: 'Destroços', t: 'estranho', g: [4, 3] },
  corpo: { n: 'Corpo do cinzento', t: 'estranho', g: [4, 3] }, restos: { n: 'Seus pertences', t: 'nada', g: [10, 8] }, chao: { n: 'No chão', t: 'nada', g: [6, 4] },
  teste1: { n: 'Baú de teste — médicos', t: 'nada', g: [16, 14] }, teste2: { n: 'Baú de teste — roupas', t: 'nada', g: [16, 14] },
  teste3: { n: 'Baú de teste — coletes e mochilas', t: 'nada', g: [16, 14] }, teste4: { n: 'Baú de teste — diversos', t: 'nada', g: [16, 14] },
};
const TAB = {
  casa: [['pao', 3], ['kasha', 3], ['tushonka', 2], ['vodka', 2], ['cha', 2], ['papirosy', 3], ['fosforos', 4], ['velas', 3], ['rublos', 3], ['relogio', 1], ['cassete', 2], ['iodo', 1], ['bandagem', 1], ['m918', 1], ['bilhete', 3], ['atadura', 1], ['analgin', 1], ['alcool', 1], ['esparadrapo', 1], ['vitaminas', 1], ['calmante', 1], ['colirio', 1], ['gorro', 1], ['cachecol', 1], ['luvasla', 1], ['telogreika', 1], ['calcaacol', 1], ['valenki', 1], ['chapeu', 1], ['bone', 1], ['agasalho', 1], ['escolar', 1], ['bolsaombro', 1], ['mala', 1], ['sacola', 1], ['pm8', 0.3]],
  comida: [['pao', 2], ['kasha', 4], ['tushonka', 3], ['vodka', 2], ['cha', 2], ['vitaminas', 0.5]],
  loja: [['kasha', 4], ['tushonka', 3], ['cha', 3], ['papirosy', 4], ['fosforos', 4], ['velas', 3], ['pilhas', 2], ['vodka', 3], ['rublos', 1]],
  ferramentas: [['chave', 3], ['fita', 3], ['parafusos', 4], ['fio', 2], ['lampada', 2], ['querosene', 2], ['pilhas', 1], ['respirador', 1], ['oculossolda', 1], ['abafador', 1], ['luvasla', 1], ['botasborracha', 1], ['garrote', 1], ['talamad', 1], ['mineiro', 0.7], ['placaaco', 0.5], ['avental', 0.3], ['cinto', 1], ['pochete', 1]],
  carro: [['querosene', 2], ['chave', 2], ['fita', 2], ['cassete', 3], ['mapa', 1], ['vodka', 1], ['rublos', 1], ['dolares', 1], ['moto', 0.7], ['jaqueta', 0.7], ['capachuva', 1], ['balaclava', 1], ['oculosesqui', 1], ['kitvet', 0.4], ['turista', 0.5], ['pescador', 0.7], ['ccouro', 0.4], ['pm8', 0.4]],
  militar: [['municao', 4], ['m918', 3], ['racao', 3], ['mascara', 2], ['bandagem', 3], ['dosimetro', 1], ['mapa', 1], ['akm', 1], ['colete', 1], ['bilhete', 2], ['garrotemil', 1], ['gaze', 1], ['talaalu', 1], ['kitcir', 0.5], ['ai2', 1], ['promedol', 1], ['antirrad', 1], ['estimulante', 1], ['iodeto', 1], ['antibiotico', 1], ['ssh68', 1], ['ssh40', 0.5], ['tanquista', 0.5], ['gp5', 1], ['pmk', 0.5], ['sobretudo', 1], ['klmk', 1], ['l1', 0.5], ['calcaex', 1], ['botasex', 1], ['luvastat', 0.5], ['c6b2', 0.7], ['c6b3', 0.3], ['cceramica', 0.2], ['chicom', 1], ['bandoleira', 1], ['portapentes', 1], ['rd54', 0.7], ['paraquedista', 0.3], ['mochilaradio', 0.3], ['akm30', 2], ['akm10', 0.5], ['rpk40', 0.3], ['pm8', 1], ['r762p', 0.6], ['r762t', 0.6], ['r918p', 0.4], ['r918t', 0.4]],
  lixo: [['lampada', 2], ['parafusos', 2], ['fio', 1], ['cassete', 2], ['papirosy', 1], ['bilhete', 1]],
  mochila: [['tushonka', 2], ['papirosy', 2], ['pilhas', 2], ['bandagem', 2], ['m918', 2], ['mapa', 1], ['rublos', 2], ['radio', 1], ['veshmeshok', 1], ['bilhete', 3], ['atadura', 1], ['analgin', 1], ['sutura', 0.7], ['iodeto', 0.7], ['gorro', 1], ['luvasla', 1], ['bornal', 0.7], ['turista', 0.5], ['pescador', 0.5], ['cmilicia', 0.3], ['pm8', 0.6], ['akm30', 0.3], ['r918t', 0.3]],
  estranho: [['fragmento', 3], ['tecido', 2], ['dosimetro', 1], ['capuz', 0.5], ['mascaracarvao', 0.5], ['antirrad', 0.5]],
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
  if (d.ch) it.ch = d.ch;
  if (d.pente) { it.m = []; it.sabe = 'vazio'; it.gasto = 0; }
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
export function itemWeight(it) { let w = ITENS[it.k].p * it.n; if (it.g) for (const e of it.g.items) w += itemWeight(e.it); if (it.m) for (const b of it.m) w += ITENS[b].p; if (it.a && it.a.pente) w += itemWeight(it.a.pente); return w; }

export class Loot {
  constructor(W) {
    this.W = W; this.open = null; this.timer = 0; this.rand = mulberry(31); this.notes = 0; this.cap = 28;
    this.eq = {}; this.pockets = newGrid(4, 1); this.kit();
  }
  // equipamento de quem entra na zona
  kit() {
    this.eq = this.vazio(); Object.assign(this.eq, { hat: mkItem('ushanka'), pack: mkItem('veshmeshok'), sec: mkItem('pm') });
    const pe = this.encher(mkItem('pm8'), 8, 'r918'); pe.sabe = 'cheio'; pe.gasto = 0.1;
    this.eq.sec.a = { pente: pe, travada: false, desgaste: 0.15 };
    this.pockets = newGrid(4, 1); gridAdd(this.pockets, mkItem('r918', 16)); gridAdd(this.pockets, mkItem('pm8'));
  }
  arma(it) { // estado de uma arma achada: com o pente de fábrica, carga desconhecida
    it.a = { pente: this.penteAchado(mkItem(PENTE[it.k])), travada: false, desgaste: 0.35 };
    return it;
  }
  // põe n balas do tipo k no pente
  encher(pe, n, k) { const c = ITENS[pe.k].pente.cap; for (let i = 0; i < n && pe.m.length < c; i++) pe.m.push(k); return pe; }
  // pente achado: carga aleatória, quase sempre bala comum, às vezes misturada; você não sabe quanto tem
  penteAchado(pe) {
    const P = ITENS[pe.k].pente, comum = SOLTA[P.cal], n = Math.floor(this.rand() * (P.cap + 1));
    for (let i = 0; i < n; i++) { const r = this.rand(); pe.m.push(r < 0.08 ? comum + 'p' : r < 0.14 ? comum + 't' : comum); }
    pe.sabe = '?'; pe.gasto = 0.1 + this.rand() * 0.5; return pe;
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
  // usa uma vez: itens com cargas (AI-2) gastam uma carga; os outros, uma unidade. Devolve false se não tinha
  gastar(k) {
    const ach = () => { for (const q of QUICK) if (this.eq[q] && this.eq[q].k === k) return { q, it: this.eq[q] }; const f = this.find(k); return f && { g: f.g, it: f.it }; };
    const f = ach(); if (!f) return false;
    if (f.it.ch > 1) { f.it.ch--; return true; }
    if (f.it.n > 1) { f.it.n--; if (ITENS[k].ch) f.it.ch = ITENS[k].ch; return true; }
    if (f.q) this.eq[f.q] = null; else gridRemove(f.g, f.it);
    return true;
  }
  // baús de teste: um de cada item (exceto bilhetes), separados em médicos, roupas, coletes/mochilas e diversos
  teste(n) {
    const K = KINDS['teste' + n], g = newGrid(K.g[0], K.g[1]), fora = [];
    const grupo = d => d.med || d.cat === 'comida' ? 1 : ['hat', 'face', 'coat', 'legs', 'hands', 'feet'].includes(d.slot) ? 2 : ['armor', 'rig', 'pack'].includes(d.slot) ? 3 : 4;
    const ks = Object.keys(ITENS).filter(k => k !== 'bilhete' && grupo(ITENS[k]) === n).sort((a, b) => ITENS[b].w * ITENS[b].h - ITENS[a].w * ITENS[a].h);
    for (const k of ks) { const it = mkItem(k); if (ITENS[k].arma) { it.a = { pente: this.encher(mkItem(PENTE[k]), 99, SOLTA[ITENS[k].arma === 'pm' ? 'm918' : 'municao']), travada: false, desgaste: 0.1 }; it.a.pente.sabe = 'cheio'; } if (gridAdd(g, it)) fora.push(k); }
    if (fora.length) console.warn('baú de teste sem espaço para', fora);
    return g;
  }
  carryAdd(it) { let left = it.n; if (nestBad(it)) return left; for (const g of this.carryGrids()) { if (g === (this.eq.rig && this.eq.rig.g) && ITENS[this.eq.rig.k].soMunicao && ITENS[it.k].cat !== 'municao') continue; left = gridAdd(g, it); if (!left) return 0; } return left; }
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
      const it = mkItem(id); if (id === 'bilhete') it.nota = this.notes++; if (ITENS[id].arma) this.arma(it); if (ITENS[id].pente) this.penteAchado(it);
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
