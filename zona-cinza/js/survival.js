'use strict';
// ============ ZONA CINZA — sobrevivência: relógio, ferimentos, frio, cansaço, fogo, peso e dificuldade ============
// Tempo: no abrigo, 1 s real = 1 min de jogo. Na zona, 1 s real = 4 s de jogo. Viagem: 1 h para ir, 1 h para voltar.
// Jogo fechado não avança o relógio.
const CLOTH_SLOTS = ['hat', 'coat', 'gloves', 'boots'];
const NIGHT_FROM = 20, NIGHT_TO = 6, TRAVEL_MIN = 60, RAID_TIME_MUL = 4, CLOCK_START = 7 * 60;
const ROUGH = [G.MUD, G.FIELD, G.GRAVEL, G.RAIL, G.SAND, G.ICE];
// cozinhar na fogueira / fogareiro (na zona): t em segundos reais
const COOK = { tea: { n: 2, water: 1, t: 6 }, kasha: { n: 2, water: 1, t: 9 }, potato: { n: 1, t: 7 }, tushonka: { n: 1, t: 4 }, carne: { n: 1, t: 8 } };
const newWounds = () => ({ lb: 0, hb: 0, fa: 0, fl: 0, pain: 0, pk: 0, inf: 0, sprain: 0, boneT: 0, sprT: 0 });

const SV = {
  // ---------- relógio ----------
  hour(c = S.clock) { return ((c % 1440) + 1440) % 1440 / 60; },
  day(c = S.clock) { return Math.floor(c / 1440) + 1; },
  isNight(c = S.clock) { const h = this.hour(c); return h >= NIGHT_FROM || h < NIGHT_TO; },
  hhmm(c = S.clock) { const m = Math.floor(((c % 1440) + 1440) % 1440); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; },
  stamp(c = S.clock) { return `Dia ${this.day(c)} · ${this.hhmm(c)}`; },
  dur(min) { min = Math.max(0, Math.round(min)); const h = Math.floor(min / 60), m = min % 60; return h ? `${h} h${m ? ' ' + String(m).padStart(2, '0') + ' min' : ''}` : `${m} min`; },
  // minutos de espera para chegar à zona na hora h (0 se já cair no período pedido)
  waitFor(want, trip = TRAVEL_MIN) {
    if (want === 'now') return 0;
    if (want.startsWith('w:')) return ZN.waitWin(+want.slice(2), trip); // janela de condição escolhida no UAZ
    const night = want === 'night'; if (this.isNight(S.clock + trip) === night) return 0;
    const target = (night ? 21 : 7) * 60 - trip, cur = ((S.clock % 1440) + 1440) % 1440;
    return (target - cur + 1440) % 1440;
  },
  dv(k) { return S.diff && S.diff[k] != null ? S.diff[k] : 1; },

  // ---------- temperatura ----------
  air(c = S.clock, inside = false) { return ZN.air(c) + (inside ? 5 : 0); }, // estação + hora do dia (zona.js)
  clothIns(slot) {
    const it = S.eq[slot]; if (!it) return 0; const c = I[it.k].cl; if (!c) return 0;
    let v = c.ins * (.3 + .7 * clamp(it.dur / c.dur, 0, 1));
    if (slot === 'hat' && S.eq.helm && !c.under) v *= .6;
    return v;
  },
  insulation() { let s = 0; for (const k of CLOTH_SLOTS) s += this.clothIns(k); return s * (1 - .6 * S.wet / 100); },
  wp(slot) { const it = S.eq[slot]; return it && I[it.k].cl && it.dur > 0 ? I[it.k].cl.wp : 0; },
  feel(air, fire, moving, sprint) { return air + this.insulation() + ZB.fx().warm + fire + (S.warm > 0 ? 4 : 0) + (sprint ? 5 : moving ? 2 : 0) - S.wet * .06; },
  bodyTemp() { return 33 + S.heat * .037; },

  // ---------- ferimentos ----------
  painful() { const w = S.w; return w.pk <= 0 && (w.pain > 0 || w.fa || w.fl || w.sprain); },
  sway() {
    const w = S.w; let s = 0, pain = 0;
    if (w.fa) pain += w.pk > 0 ? .03 : .07; if (this.painful()) pain += .03;
    s += pain * (1 - skl('sangue') * .02) + ZB.swayAdd(); // Sangue Frio segura o tremor da dor; o estresse alto treme a mira
    if (S.heat < 35) s += S.heat < 12 ? .09 : .05; if (S.fat > 85) s += .04; else if (S.fat > 60) s += .015;
    return s * ZB.fx().sway;
  },
  spreadMul() { let m = ZB.spreadMul(); if (S.w.fa) m *= S.w.pk > 0 ? 1.25 : 1.6; if (S.heat < 35) m *= 1.25; if (S.fat > 85) m *= 1.15; return m; },
  reloadMul() { let m = 1; if (S.w.fa) m *= 1.4; if (S.heat < 35) m *= 1.2; return m; },
  meleeMul() { return S.w.fa ? 1.3 : 1; },
  speedMul() { const w = S.w; let m = 1; if (w.fl) m *= w.pk > 0 ? .85 : .65; if (w.sprain) m *= .85; if (S.heat < 12) m *= .85; return m * ZB.fx().spd; },
  canSprint() { const w = S.w; return !(w.fl && w.pk <= 0) && !w.sprain; },
  injure(kind, dmg, blocked) {
    const w = S.w, m = this.dv('inj'), cut = kind === 'melee', boom = kind === 'boom', said = [];
    if (cut || boom) {
      if (!w.hb && chance((blocked ? .02 : boom ? .12 : .07) * m)) { w.hb = 1; w.lb = 0; said.push('Hemorragia! Torniquete ou kit cirúrgico.'); }
      else if (!w.hb && !w.lb && chance((blocked ? .08 : .32) * m)) { w.lb = rnd(60, 120); said.push('Sangrando. Uma bandagem resolve (H).'); }
      if (!w.fl && chance((boom ? .22 : blocked ? .01 : .035) * m)) { w.fl = 1; said.push('Perna fraturada! Use uma tala.'); }
      else if (!w.fa && chance((boom ? .18 : blocked ? .01 : .035) * m)) { w.fa = 1; said.push('Braço fraturado! Use uma tala.'); }
      if (cut && !blocked && !w.inf && chance(.1 * m * (1 - skl('medic') * .04))) w.inf = 1; // garra suja: incuba sem aviso
    }
    w.pain = Math.max(w.pain, 15 + dmg * 1.5);
    for (const s of said) toast(s, 'bad');
    const pc = CLOTH_SLOTS.filter(s => S.eq[s]); if (pc.length) { const it = S.eq[pick(pc)]; it.dur = Math.max(0, it.dur - dmg * (boom ? .5 : .3)); }
  },
  // o remédio tem o que tratar agora?
  medNeed(d) {
    const m = d.med, w = S.w;
    if (m.ct || m.ctBlock) return GAME.mode === 'raid';
    if (m.stim || m.psiImm || m.regen || m.pk || m.str) return true;
    if ((m.hbleed && w.hb) || (m.bleed && (w.lb || w.hb)) || (m.frac && (w.fa || w.fl)) || (m.sprain && w.sprain) || (m.antib && w.inf)) return true;
    return !!(m.hp && S.hp < maxHp() - .5);
  },
  medWhy(d) {
    const m = d.med;
    if (m.ct || m.ctBlock) return 'Só faz sentido na zona: no abrigo o corpo já está limpo.';
    if (m.antib) return 'Você não tem infecção.'; if (m.frac && !m.hp) return 'Você não tem fratura.'; if (m.hbleed && !m.hp) return 'Você não tem sangramento forte.';
    return 'Nada para tratar: vida cheia e sem ferimentos.';
  },
  applyMed(d) {
    const m = d.med, w = S.w, ok = [], bad = [];
    if (m.hbleed && w.hb) { w.hb = 0; ok.push('Sangramento forte contido.'); }
    if (m.bleed && w.lb) { w.lb = 0; ok.push('Sangramento estancado.'); }
    else if (m.bleed && w.hb && !m.hbleed) bad.push('A bandagem não segura sangramento forte: torniquete ou kit cirúrgico.');
    if (m.frac && (w.fl || w.fa)) { if (w.fl) { w.fl = 0; ok.push('Perna imobilizada.'); } else { w.fa = 0; ok.push('Braço imobilizado.'); } w.boneT = 0; }
    if (m.sprain && w.sprain) { w.sprain = 0; w.sprT = 0; ok.push('Torção enfaixada.'); }
    if (m.pk) { w.pk = m.pk; w.pain = 0; ok.push('A dor passou por um tempo.'); }
    if (m.antib && w.inf) { w.inf = 0; ok.push('A infecção vai ceder.'); }
    if (m.fat) S.fat = clamp(S.fat + m.fat, 0, 100);
    if (m.ct) { S.ct = clamp((S.ct || 0) + m.ct, 0, 100); ok.push(m.ct <= -50 ? 'A contaminação baixou muito.' : 'A contaminação baixou um pouco.'); }
    if (m.ctBlock) ok.push('Absorção de contaminação reduzida por 3 min.');
    if (m.str) { S.str = clamp((S.str || 0) + m.str, 0, 100); ok.push('Você se acalmou.'); }
    if (m.dirty && !w.inf && chance(m.dirty * (1 - skl('medic') * .04))) w.inf = 1;
    if (bad.length) toast(bad.join(' '), 'bad'); else if (ok.length) toast(ok.join(' '), 'good');
  },
  applyFood(d) {
    const f = d.fd, cooked = !!f.warm, y = cooked ? 1 + skl('sobrev') * .03 : 1;
    S.en = clamp(S.en + (f.en || 0) * (f.en > 0 ? y : 1), 0, 100); S.hy = clamp(S.hy + (f.hy || 0), 0, 100);
    if (f.warm) S.warm = Math.max(S.warm, f.warm * y);
    if (f.fat) S.fat = clamp(S.fat + f.fat, 0, 100);
    if (f.str) S.str = clamp((S.str || 0) + f.str, 0, 100);
    if (cooked) gainSk('sobrev', 1);
  },
  sew(it) {
    const d = I[it.k]; let worst = null, wr = 1;
    for (const s of CLOTH_SLOTS) { const c = S.eq[s]; if (!c) continue; const r = c.dur / I[c.k].cl.dur; if (r < wr) { wr = r; worst = c; } }
    if (!worst || wr > .97) { toast('Nenhuma roupa vestida precisa de remendo.'); return false; }
    const cl = I[worst.k].cl; worst.dur = Math.min(cl.dur, worst.dur + cl.dur * d.sew / 100 * (1 + skl('costura') * .03));
    gainSk('costura', 5); toast(`${I[worst.k].n} remendado: ${Math.round(100 * worst.dur / cl.dur)}%.`, 'good'); AU.play('craft', .5); return true;
  },

  // ---------- peso ----------
  BAND: [['Leve', ''], ['Pesado', 'y'], ['Sobrecarregado', 'o'], ['Crítico', 'r']],
  band(r) { return r <= .75 ? 0 : r <= 1 ? 1 : r <= 1.35 ? 2 : 3; },
  capMod() { return (S.en > 70 && S.hy > 70 ? 4 : 0) - (S.en < 20 || S.hy < 20 ? 5 : 0); },

  // ---------- passagem do tempo fora da zona ----------
  // Fora da zona o personagem não é gerido: fome, sede, cansaço e calor só existem na incursão.
  // No abrigo a vida volta aos poucos (beliche e posto médico aceleram). o: { base, sleep, bed, travel, work }
  advance(min, o = {}) {
    if (min <= 0) return; S.clock += min;
    if (!o.travel) S.hp = Math.min(maxHp(), S.hp + min * .2 * (1 + .25 * (S.mods.beliche || 0)) * (1 + .5 * (S.mods.medico || 0)) * (o.sleep ? 2 : 1));
    BASE.sim();
  },
  // toda incursão começa alimentado, hidratado, descansado, aquecido e seco
  restore() { S.en = 100; S.hy = 100; S.fat = 0; S.heat = 100; S.wet = 0; S.warm = 0; S.ct = 0; S.str = 0; },
  // a Irina trata os ferimentos na volta; devolve o que foi tratado
  treat() {
    const w = S.w, L = [];
    if (w.hb) L.push('hemorragia'); else if (w.lb) L.push('sangramento'); if (w.fl) L.push('perna fraturada'); if (w.fa) L.push('braço fraturado');
    if (w.sprain) L.push('torção'); if (w.inf >= 10) L.push('infecção');
    S.w = newWounds(); return L;
  },
  sleep(h) {
    if (GAME.mode !== 'base') return; HO.sleepAt = S.mods.beliche ? [ST_AT.beliche[0] + (S.mods.beliche >= 2 ? -17 : 0), ST_AT.beliche[1] - 14] : [COLCH[0], COLCH[1] - 2];
    const bed = S.mods.beliche || 0, toH = hh => ((hh * 60 - ((S.clock % 1440) + 1440) % 1440) + 1440) % 1440 || 1440, min = h === 'dawn' ? toH(6) : h === 'dusk' ? toH(20) : h * 60;
    closePanel(); this.advance(min, { sleep: true, bed });
    this.fade = 1.3; AU.play('ui', .4);
    const rested = bed && min >= 240 && S.bs.bt >= 14; if (rested) (S.comfort = S.comfort || {}).rest = S.clock;
    toast(`Você dormiu ${this.dur(min)}. ${this.stamp()}.` + (rested ? ' Descansado: +10% de fôlego na próxima incursão.' : bed && min >= 240 ? ' O bunker estava frio: sem bônus de descanso.' : !bed && min >= 240 ? ' Num beliche, com o bunker aquecido, você ficaria descansado.' : ''), 'good'); save(); HO.hud();
  },
  sleepHTML() {
    const bed = S.mods.beliche || 0, toDawn = ((6 * 60 - ((S.clock % 1440) + 1440) % 1440) + 1440) % 1440 || 1440, toDusk = ((20 * 60 - ((S.clock % 1440) + 1440) % 1440) + 1440) % 1440 || 1440, warm = S.bs.bt >= 14;
    return `<h3>Dormir</h3><p>${this.stamp()}. Dormir passa o tempo; as produções continuam e a vida volta mais rápido.</p>
      <p class="mut" style="font-size:12px">${bed ? `Beliche: dormindo 4 h ou mais com o bunker a 14 °C ou mais, você sai <b>descansado</b> (+10% de fôlego na próxima incursão). Agora: ${Math.round(S.bs.bt)} °C${warm ? '' : ' — acenda o fogão ou ligue o gerador'}.` : 'No colchonete não há bônus de descanso. Construa os beliches.'}</p>
      <div class="row"><button class="pri" data-act="sleep:8">Dormir 8 h</button><button data-act="sleep:2">Cochilar 2 h</button><button data-act="sleep:dawn">Até as 06:00 (${this.dur(toDawn)})</button><button data-act="sleep:dusk">Até as 20:00 (${this.dur(toDusk)})</button></div>`;
  },

  // ---------- tique na zona ----------
  raidTick(dt, P, ctx) {
    const w = S.w, fx = ZB.fx(), fm = this.dv('food') * (1 - skl('metab') * .02) * (RAID.meal && S.clock - RAID.clock0 < 30 ? .5 : 1);
    S.clock += dt * RAID_TIME_MUL / 60;
    S.en = Math.max(0, S.en - dt * .05 * fm * fx.food * (S.heat < 60 ? 1.3 : 1));
    S.hy = Math.max(0, S.hy - dt * .07 * fm * fx.thirst * (P.sprint ? 1.6 : 1) * (w.inf >= 30 ? 1.5 : 1));
    if (S.en <= 0 || S.hy <= 0) S.hp -= .25 * dt;
    // ferimentos
    if (w.hb) S.hp -= 1.3 * dt;
    else if (w.lb) { S.hp -= .45 * dt; if ((w.lb -= dt) <= 0) { w.lb = 0; toast('O sangramento parou sozinho.'); } }
    w.pain = Math.max(0, w.pain - dt); if (w.pk > 0 && (w.pk -= dt) <= 0) { w.pk = 0; if (w.fa || w.fl || w.sprain) toast('O analgésico passou.', 'bad'); }
    if (w.inf) { const was = w.inf; w.inf = Math.min(100, w.inf + dt * .03); if (was < 10 && w.inf >= 10) toast('A ferida está quente e latejando: infecção. Antibiótico resolve.', 'bad'); if (was < 30 && w.inf >= 30) toast('Febre. A sede aumenta.', 'bad'); if (w.inf >= 70) S.hp -= .08 * dt; }
    // frio
    const wx = RAID.wx || WX.limpo, out = !ctx.inside, airNow = this.air(S.clock, ctx.inside) + wx.dt - (out ? wx.wind : 0);
    const fire = ctx.fireHeat || 0, feel = this.feel(airNow, fire, P.moving, P.sprint), d = feel - 14;
    const k = d < 0 ? this.dv('cold') * (1 - skl('sobrev') * .03) * fx.cold : 1.4, h0 = S.heat;
    S.heat = clamp(S.heat + d * .01 * k * dt, 0, 100); this.lastFeel = feel;
    if (S.heat < 60) gainSk('sobrev', .06 * dt); if (fire > 0) gainSk('sobrev', .03 * dt);
    if (h0 >= 35 && S.heat < 35) toast('Você está tremendo de frio: a mira treme. Procure fogo ou roupa seca.', 'bad');
    if (h0 >= 12 && S.heat < 12) toast('Hipotermia! Você está perdendo vida.', 'bad');
    if (S.heat < 12) S.hp -= .35 * dt;
    // molhado
    if (ctx.gt === G.WATER) S.wet = Math.min(100, S.wet + dt * 35 * (1 - .5 * this.wp('boots')));
    else if (ctx.gt === G.MUD && P.moving && RAID.season !== 'inverno') S.wet = Math.min(100, S.wet + dt * 3 * (1 - this.wp('boots')));
    else if (wx.wet && out && !(ctx.fireDry > 0)) S.wet = Math.min(100, S.wet + dt * wx.wet * (1 - this.wp('coat')) * (1 - .4 * this.wp('hat')));
    else S.wet = Math.max(0, S.wet - dt * (.12 + (ctx.fireDry || 0)));
    // cansaço
    S.fat = clamp(S.fat + dt * (.012 + (P.sprint ? .04 : 0) + (ctx.band >= 1 && P.moving ? .015 * ctx.band : 0)) * this.dv('fat'), 0, 100);
    S.warm = Math.max(0, S.warm - dt);
    // desgaste da roupa
    if (P.moving && S.eq.boots) S.eq.boots.dur = Math.max(0, S.eq.boots.dur - dt * (P.sprint ? .012 : .005));
  },

  // ---------- estados (HUD e inventário) ----------
  // [ícone, texto, cor, detalhe]
  states(raid) {
    const w = S.w, L = [], P = raid ? RAID.P : null;
    if (w.hb) L.push(['st_bleed', 'Hemorragia', 'r', 'Perde vida rápido. Torniquete, kit cirúrgico ou estojo médico.']);
    else if (w.lb) L.push(['st_bleed', 'Sangrando', 'o', 'Perde vida devagar. Bandagem ou atadura; pode parar sozinho.']);
    if (w.fl) L.push(['p:st_frac', 'Perna fraturada', w.pk > 0 ? 'y' : 'r', 'Anda devagar e não corre. Tala; analgésico deixa correr.']);
    if (w.fa) L.push(['p:st_frac', 'Braço fraturado', w.pk > 0 ? 'y' : 'o', 'Mira treme, recarga e golpes mais lentos. Tala.']);
    if (w.sprain) L.push(['p:st_sprain', 'Torção', 'y', 'Anda um pouco mais devagar e não corre. Bandagem.']);
    if (this.painful()) L.push(['p:st_pain', 'Dor', 'y', 'A mira treme um pouco. Analgésico.']);
    if (w.pk > 0) L.push(['p:st_pk', 'Analgésico', 'g', `Sem dor por mais ${Math.ceil(w.pk)} s.`]);
    if (w.inf >= 10) L.push(['p:st_fever', w.inf >= 70 ? 'Infecção grave' : w.inf >= 30 ? 'Febre' : 'Infecção', w.inf >= 70 ? 'r' : w.inf >= 30 ? 'o' : 'y', 'Piora com o tempo: febre aumenta a sede; grave, tira vida. Antibiótico.']);
    if (S.heat < 12) L.push(['p:st_cold', 'Hipotermia', 'r', 'Perde vida e fica lento. Fogo, roupa seca, comida quente.']);
    else if (S.heat < 35) L.push(['p:st_cold', 'Tremendo', 'o', 'Mira e recarga piores.']);
    else if (S.heat < 60) L.push(['p:st_cold', 'Com frio', 'y', 'Gasta mais energia.']);
    if (S.wet > 70) L.push(['p:st_wet', 'Encharcado', 'o', 'A roupa quase não aquece. Seque perto do fogo.']);
    else if (S.wet > 25) L.push(['p:st_wet', 'Molhado', 'y', 'A roupa aquece menos.']);
    if (S.warm > 0 || (raid && RAID.fireHeat > 0)) L.push(['p:st_warm', 'Aquecido', 'g', 'Comida quente ou fogo por perto.']);
    if (S.en < 10) L.push(['p:st_food', 'Faminto', 'r', 'Sem energia: perde vida.']); else if (S.en < 30) L.push(['p:st_food', 'Fome', 'y', 'Coma algo.']);
    if (S.hy < 10) L.push(['p:st_water', 'Desidratado', 'r', 'Sem água: perde vida.']); else if (S.hy < 30) L.push(['p:st_water', 'Sede', 'y', 'Beba algo.']);
    if (S.fat > 85) L.push(['p:st_sleep', 'Exausto', 'o', 'Fôlego bem menor e lento para voltar. Durma.']); else if (S.fat > 60) L.push(['p:st_sleep', 'Cansado', 'y', 'Fôlego volta mais devagar. Café ajuda; dormir resolve.']);
    L.push(...ZB.states(raid));
    const b = this.band(carryWeight() / carryCap()); if (b) L.push(['p:st_weight', this.BAND[b][0], this.BAND[b][1], ['', 'Mais barulho e fôlego gasto.', 'Não corre, anda mais devagar.', 'Muito lento e vasculha devagar.'][b]]);
    if (P) {
      if (P.psi > 0) L.push(['st_stun', 'Mente atordoada', 'p', '']);
      if (P.buffs.psiImm > 0) L.push(['p:st_psi', `Imune ${Math.ceil(P.buffs.psiImm)}s`, 'g', '']);
      if (P.buffs.regen > 0) L.push(['st_regen', 'Regenerando', 'g', '']);
      if (P.buffs.stim > 0) L.push(['p:st_heart', 'Estimulado', 'g', '']);
    }
    return L;
  },
  chipsHTML(raid) {
    return this.states(raid).filter(s => raid || s[0] === 'p:st_weight').map(([ic, t, c, d]) => `<span class="${c}" title="${esc(d)}"><img src="${INV.iconURL(ic)}" class="pix">${t}</span>`).join('');
  },
  condHTML() {
    const w = S.w, raid = GAME.mode === 'raid', air = raid ? ZN.airNow(RAID.Wd.inside(RAID.P.x, RAID.P.y) >= 0) : 18;
    const feel = raid ? this.lastFeel ?? this.feel(air, 0, false, false) : 18, ins = this.insulation();
    const row = (a, b, cls = '') => `<div class="stat"><span>${a}</span><b class="${cls}">${b}</b></div>`;
    const tC = this.bodyTemp();
    if (!raid) { // no abrigo não há fome, sede, cansaço nem frio do corpo: só o que prepara a incursão
      const cf = UAZ.comfort();
      return row('Vida', `${Math.ceil(S.hp)} / ${maxHp()}`, S.hp < maxHp() * .5 ? 'am' : '') + row(HO.lv === 'sup' ? 'Ar livre' : 'Abrigo', `${Math.round(HO.lv === 'sup' ? this.air(S.clock, false) : BASE.temp())} °C`) + row('Isolamento da roupa', '+' + ins.toFixed(1).replace('.', ',') + ' °C')
        + row('Refeição quente', cf.meal ? '✓ fome e sede pela metade (30 min)' : '—', cf.meal ? 'good' : '') + row('Descansado', cf.rest ? '✓ +10% de fôlego' : '—', cf.rest ? 'good' : '')
        + '<p class="mut" style="font-size:12px;margin:4px 0">Fome, sede, cansaço e frio só contam na zona: toda incursão começa cheia.</p>';
    }
    let h = row('Vida', `${Math.ceil(S.hp)} / ${maxHp()}`, S.hp < maxHp() * .3 ? 'bad' : '') + row('Energia', Math.round(S.en), S.en < 30 ? 'am' : '') + row('Água', Math.round(S.hy), S.hy < 30 ? 'am' : '') + row('Cansaço', Math.round(S.fat) + '%', S.fat > 60 ? 'am' : '');
    h += row('Corpo', tC.toFixed(1).replace('.', ',') + ' °C', S.heat < 35 ? 'bad' : S.heat < 60 ? 'am' : '') + row(raid ? 'Ar · sensação' : HO.lv === 'sup' ? 'Ar livre' : 'Abrigo', raid ? `${Math.round(air)} · ${Math.round(feel)} °C` : `${Math.round(BASE.temp())} °C`) + row('Isolamento da roupa', '+' + ins.toFixed(1).replace('.', ',') + ' °C') + row('Roupa molhada', Math.round(S.wet) + '%', S.wet > 25 ? 'am' : '') + ZB.condRows(row);
    const W = this.states(raid).filter(s => ['st_bleed', 'p:st_frac', 'p:st_sprain', 'p:st_pain', 'p:st_fever', 'p:st_pk'].includes(s[0]));
    h += W.length ? `<div class="cond-w">${W.map(([ic, t, c, d]) => `<div class="${c}"><img src="${INV.iconURL(ic)}" class="pix"><b>${t}</b><span>${d}</span></div>`).join('')}</div>` : '<p class="mut" style="font-size:12px;margin:4px 0">Sem ferimentos.</p>';
    return h;
  },

  // ---------- fogo na zona ----------
  lightFire(it) {
    const d = I[it.k], f = d.fire, R = RAID, P = R.P;
    if (P.use) return;
    if (f.kind === 'fogueira' && R.Wd.inside(P.x, P.y) >= 0) { toast('Fogueira dentro de casa, não. Use um fogareiro.', 'bad'); return; }
    if (R.fires.some(x => dist(x.x, x.y, P.x, P.y) < 40)) { toast('Já tem fogo aqui.'); return; }
    if (d.ch && !(it.ch > 0)) { const k = findCarry(x => x.k === 'kerosene'); if (!k) { toast('Fogareiro sem querosene.', 'bad'); return; } removeOne(k.it); it.ch = d.ch; toast('Fogareiro reabastecido.'); }
    const m = findCarry(x => x.k === 'matches'); if (!m) { toast('Precisa de fósforos.', 'bad'); AU.play('deny'); return; }
    R.startUse(it, { t: 2.5 * (1 - skl('sobrev') * .02), name: f.kind === 'fogueira' ? 'Acendendo a fogueira' : 'Acendendo o fogareiro', fn: () => {
      const mm = findCarry(x => x.k === 'matches'); if (!mm || !locateItem(it)) return;
      useCharge(mm.it);
      if (d.ch) { it.ch--; if (it.ch <= 0) toast('Fogareiro vazio: precisa de querosene.'); } else removeOne(it);
      const a = P.aim, x = P.x + Math.cos(a) * 14, y = P.y + Math.sin(a) * 8 + 4, mul = 1 + skl('sobrev') * .03;
      R.fires.push({ x, y, kind: f.kind, t: f.t * mul, max: f.t * mul, r: f.r, heat: f.kind === 'fogueira' ? 20 : 12, nT: 0 });
      gainSk('sobrev', 3); AU.play('craft', .4); R.noise(x, y, f.kind === 'fogueira' ? 220 : 90);
      toast(`${f.kind === 'fogueira' ? 'Fogueira acesa' : 'Fogareiro aceso'}: aquece, seca a roupa e cozinha (E perto do fogo).`, 'good'); onInvChange();
    } });
  },
  fireTick(dt, R) {
    const P = R.P; let heat = 0, dry = 0, near = null;
    for (const f of R.fires) {
      f.t -= dt; if ((f.nT -= dt) <= 0) { f.nT = 3; R.noise(f.x, f.y, f.kind === 'fogueira' ? 220 : 90); }
      if (Math.random() < dt * (f.kind === 'fogueira' ? 14 : 6)) R.parts.push({ x: f.x + rnd(-3, 3), y: f.y - 2, z: rnd(2, 6), vx: rnd(-6, 6), vy: rnd(-4, 0), vz: rnd(10, 26), t: rnd(.4, .9), col: pick(['#ffb03a', '#ff7a2a', '#ffd27a']), s: 1, glow: 1 });
      const dd = dist(P.x, P.y, f.x, f.y), k = clamp(1 - dd / f.r, 0, 1);
      if (k > 0 && R.Wd.los(P.x, P.y - 6, f.x, f.y - 4)) { heat = Math.max(heat, f.heat * k); dry = Math.max(dry, 1.5 * k); }
      if (dd < 44) near = f;
    }
    R.fires = R.fires.filter(f => f.t > 0); R.fireHeat = heat; R.fireDry = dry; return near;
  },
  firePanel(f) {
    const R = RAID; if (!R.fires.includes(f)) { closePanel(); return; }
    const rows = Object.keys(COOK).map(k => {
      const c = COOK[k], have = carryCount(k), w = !c.water || carryCount('water') >= c.water, out = I[k].cook;
      return `<div class="card"><h4>${icon(k)} ${I[k].n} → ${icon(out)} ${I[out].n}${c.n > 1 ? ' x' + c.n : ''}</h4><div class="mut" style="font-size:12px">${c.water ? 'Gasta 1 garrafa de água · ' : ''}${Math.round(c.t * (1 - skl('sobrev') * .02))} s · você tem ${have}</div><div class="row"><button ${have && w ? '' : 'disabled'} data-act="cook:${k}">Cozinhar</button></div></div>`;
    }).join('');
    panel(f.kind === 'fogueira' ? 'Fogueira' : 'Fogareiro', `<p>Queima por mais <b>${Math.ceil(f.t)} s</b>. Perto do fogo você se aquece e a roupa seca.${f.kind === 'fogueira' ? ' A fogueira ilumina e faz barulho: atrai cinzentos.' : ''}</p>
      <h3>Cozinhar</h3><p class="mut" style="font-size:12px">Comida cozida rende mais e aquece por alguns minutos.</p><div class="cards">${rows}</div>
      <div class="row"><button data-act="fireout">Apagar o fogo</button></div>`, () => this.firePanel(f), 'fire');
    this.curFire = f;
  },
  cook(k) {
    const R = RAID, P = R.P, f = this.curFire, c = COOK[k]; if (!f || !R.fires.includes(f) || P.use) return;
    if (!carryCount(k) || (c.water && carryCount('water') < c.water)) return;
    closePanel();
    R.startUse(null, { t: c.t * (1 - skl('sobrev') * .02), name: 'Cozinhando ' + I[k].n.toLowerCase(), fn: () => {
      if (!R.fires.includes(f) || dist(P.x, P.y, f.x, f.y) > 60) { toast('Você se afastou do fogo.', 'bad'); return; }
      if (!carryCount(k) || (c.water && carryCount('water') < c.water)) return;
      carryTake(k, 1); if (c.water) carryTake('water', c.water);
      let floor = 0;
      for (let i = 0; i < c.n; i++) { const out = mkItem(I[k].cook, 1, true); if (carryAdd(out)) { R.ground.push({ x: P.x + rnd(-8, 8), y: P.y + rnd(0, 8), it: out }); floor++; } }
      if (floor) toast('Sem espaço: parte da comida ficou no chão.');
      gainSk('sobrev', 2); AU.play('eat', .4); toast(`Pronto: ${I[I[k].cook].n}${c.n > 1 ? ' x' + c.n : ''}.`, 'good'); onInvChange();
    } });
  },
  drawFire(g, f, t) {
    const x = Math.round(f.x), y = Math.round(f.y), fl = Math.sin(t * 17 + f.x) * .5 + .5, life = clamp(f.t / 20, .35, 1);
    if (f.kind === 'fogueira') {
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y + 1, 10, 4, 0, 0, TAU); g.fill();
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.fillStyle = i % 2 ? '#6a6a62' : '#58584f'; g.fillRect(x + Math.round(Math.cos(a) * 8) - 2, y + Math.round(Math.sin(a) * 3.5) - 1, 4, 3); }
      g.fillStyle = '#4a3020'; g.fillRect(x - 6, y - 2, 12, 2); g.fillStyle = '#5b3a22'; g.fillRect(x - 4, y - 3, 8, 2);
      g.fillStyle = '#ff7a2a'; g.fillRect(x - 4, y - 5 - Math.round(4 * life), 8, 3 + Math.round(4 * life));
      g.fillStyle = '#ffb03a'; g.fillRect(x - 3 + Math.round(fl), y - 8 - Math.round(5 * life), 5, 5 + Math.round(4 * life));
      g.fillStyle = '#ffe9a0'; g.fillRect(x - 1, y - 6 - Math.round(3 * life * fl), 2, 3);
    } else {
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 5, y, 10, 2);
      g.fillStyle = '#b8923a'; g.fillRect(x - 4, y - 4, 8, 4); g.fillStyle = '#d9b45a'; g.fillRect(x - 4, y - 4, 2, 4);
      g.fillStyle = '#3a3d3b'; g.fillRect(x - 5, y - 7, 10, 1); g.fillRect(x - 4, y - 6, 1, 2); g.fillRect(x + 3, y - 6, 1, 2);
      g.fillStyle = fl > .5 ? '#6aa8ff' : '#4a8adf'; g.fillRect(x - 2, y - 9, 4, 2); g.fillStyle = '#ffb03a'; g.fillRect(x - 1, y - 10, 2, 1);
    }
  },

  // ---------- dificuldade (novo jogo) ----------
  diffHTML(preset, cur) {
    const D = { ...DIFF[preset] || DIFF.stalker, ...(cur || {}) };
    const tabs = Object.entries(DIFF).map(([k, d]) => `<button class="${k === preset ? 'on' : ''}" data-act="dpreset:${k}">${d.n}</button>`).join('');
    const sl = DIFF_KEYS.map(([k, n, a, b]) => `<label class="dsl"><span>${n}</span><input type="range" min="${a}" max="${b}" step="0.05" value="${D[k]}" data-dk="${k}"><output>${Math.round(D[k] * 100)}%</output></label>`).join('');
    const op = Object.entries(DEATH_OPTS).map(([k, t]) => `<option value="${k}" ${k === D.death ? 'selected' : ''}>${t}</option>`).join('');
    return `<h2>${this.editing ? 'Dificuldade' : 'Novo jogo'}</h2><p class="mut">${this.editing ? 'Ajuste o jogo em andamento. Vale a partir da próxima incursão.' : (DIFF[preset] || DIFF.stalker).d + ' Escolha uma predefinição e ajuste o que quiser.'}</p><div class="tabs">${tabs}</div>
      <div class="dsls">${sl}<label class="dsl"><span>Ao morrer</span><select id="d-death">${op}</select></label></div>
      <p class="mut" style="font-size:12px">100% é o equilíbrio padrão. Valores maiores deixam aquele aspecto mais duro.</p>`;
  },
  readDiff() {
    const diff = { preset: this.preset }; for (const [k] of DIFF_KEYS) { const e = document.querySelector(`#m-body [data-dk="${k}"]`); diff[k] = e ? +e.value : DIFF[this.preset][k]; }
    const sel = document.querySelector('#d-death'); diff.death = sel ? sel.value : DIFF[this.preset].death;
    if (DIFF[this.preset] && DIFF_KEYS.some(([k]) => Math.abs(diff[k] - DIFF[this.preset][k]) > .001)) diff.preset = 'custom';
    return diff;
  },
  diffEdit() { // ajustar no meio do jogo (pela pausa, no abrigo)
    this.editing = true; this.preset = DIFF[S.diff.preset] ? S.diff.preset : 'stalker';
    modal(this.diffHTML(this.preset, S.diff), [['Cancelar', () => { this.editing = false; }], ['Salvar', () => { this.editing = false; S.diff = this.readDiff(); save(); toast('Dificuldade ajustada. Vale a partir da próxima incursão.', 'good'); }, 'pri']]);
  },
  diffModal(preset = 'stalker') {
    this.editing = false; this.preset = preset;
    modal(this.diffHTML(preset), [['Cancelar'], ['Começar', () => {
      const diff = { preset: this.preset }; for (const [k] of DIFF_KEYS) { const e = document.querySelector(`#m-body [data-dk="${k}"]`); diff[k] = e ? +e.value : DIFF[this.preset][k]; }
      const sel = document.querySelector('#d-death'); diff.death = sel ? sel.value : DIFF[this.preset].death;
      startNewGame(diff);
    }, 'pri']]);
  },
  diffText(d = S.diff) { return `${DIFF[d.preset] ? DIFF[d.preset].n : 'Personalizado'} · inimigos ${Math.round((d.foes ?? 1) * 100)}% · ${DEATH_OPTS[d.death] || ''}`; },
};

document.addEventListener('input', e => { const r = e.target.closest && e.target.closest('[data-dk]'); if (r) { const o = r.parentElement.querySelector('output'); if (o) o.textContent = Math.round(r.value * 100) + '%'; } });

Object.assign(ACT, {
  sleep(h) { SV.sleep(h === 'dawn' || h === 'dusk' ? h : +h); },
  cook(k) { SV.cook(k); },
  fireout() { const f = SV.curFire; if (f) { RAID.fires = RAID.fires.filter(x => x !== f); toast('Fogo apagado.'); } closePanel(); },
  dpreset(k) { SV.preset = k; $('#m-body').innerHTML = SV.diffHTML(k); },
  diffedit() { SV.diffEdit(); },
});
