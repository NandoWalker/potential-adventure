// SINAL DE VOSTOK — som gerado na hora (sem arquivos): vento, chuva, zumbido da cratera, o sinal, passos e busca.
export class Sound {
  constructor() { this.ctx = null; this.on = true; }
  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(); this.master = c.createGain(); this.master.gain.value = this.on ? 0.8 : 0; this.master.connect(c.destination);
    const noise = (brown) => { const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } return b; };
    const loop = (buf, filt, f, q) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = filt; fl.frequency.value = f; fl.Q.value = q || 0.7; const g = c.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(this.master); s.start(); return { g, fl }; };
    this.brown = noise(true); this.white = noise(false);
    this.wind = loop(this.brown, 'lowpass', 500); this.rain = loop(this.white, 'highpass', 1400);
    const o1 = c.createOscillator(), o2 = c.createOscillator(); o1.frequency.value = 46; o2.frequency.value = 49.5; o2.type = 'triangle';
    this.hum = c.createGain(); this.hum.gain.value = 0; o1.connect(this.hum); o2.connect(this.hum); this.hum.connect(this.master); o1.start(); o2.start();
    const beep = c.createOscillator(); beep.frequency.value = 610; beep.type = 'sine'; this.beepG = c.createGain(); this.beepG.gain.value = 0;
    const bf = c.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 650; bf.Q.value = 3;
    beep.connect(bf).connect(this.beepG).connect(this.master); beep.start();
  }
  setOn(v) { this.on = v; if (this.master) this.master.gain.setTargetAtTime(v ? 0.8 : 0, this.ctx.currentTime, 0.1); }
  update(st) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.wind.g.gain.setTargetAtTime(0.05 + st.wind * 0.13 + st.indoor * -0.03, t, 0.5);
    this.wind.fl.frequency.setTargetAtTime(380 + Math.sin(t * 0.3) * 120 + st.wind * 300, t, 0.5);
    this.rain.g.gain.setTargetAtTime(st.rain * (st.indoor ? 0.05 : 0.11), t, 0.5);
    const near = Math.max(0, 1 - st.crashDist / 45);
    this.hum.gain.setTargetAtTime(near * near * 0.12, t, 0.3);
    this.beepG.gain.setTargetAtTime(st.signal * (0.015 + near * 0.08), t, 0.03);
  }
  step(run, surface, quiet) {
    if (!this.ctx || !this.on) return; const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.white; const f = c.createBiquadFilter(); f.type = 'bandpass';
    f.frequency.value = surface === 'madeira' ? 520 : surface === 'asfalto' ? 1600 : 900; f.Q.value = 1.4;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(run ? 0.09 : quiet ? 0.022 : 0.055, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    s.connect(f).connect(g).connect(this.master); s.start(t, Math.random() * 2, 0.15);
  }
  rustle() {
    if (!this.ctx || !this.on) return; const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.white; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.8;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.04, t + 0.05); g.gain.linearRampToValueAtTime(0, t + 0.35);
    s.connect(f).connect(g).connect(this.master); s.start(t, Math.random() * 2, 0.4);
  }
  click(hi) {
    if (!this.ctx || !this.on) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.frequency.value = hi ? 880 : 420; o.type = 'square'; g.gain.setValueAtTime(0.02, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.1);
  }
}
