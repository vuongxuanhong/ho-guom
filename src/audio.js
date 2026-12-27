// Background music and street ambience, all synthesised with Web Audio (no audio files).
// Music: plucked-zither phrases (Karplus–Strong, with the slide-up "nhấn" and tremolo "vê" of the đàn tranh)
// on a Vietnamese five-note scale, over a soft monochord-like drone with slow glides.
// Ambience: traffic murmur, passing motorbikes and horns near street level; birds by day, crickets at night.

const SCALE = [0, 2, 5, 7, 9]; // five-note mode (hò – xự – xang – xê – cống), on D
const BASE = 146.83; // D3
const freqOf = (deg) => { const o = Math.floor(deg / 5), i = ((deg % 5) + 5) % 5; return BASE * Math.pow(2, o + SCALE[i] / 12); };

function pluckBuffer(ctx, f, dur = 3.2, bright = 0.5) { // Karplus–Strong string
  const sr = ctx.sampleRate, n = Math.floor(sr * dur), buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
  const P = Math.max(2, Math.round(sr / f)), decay = 0.998 - (f / 3000) * 0.006;
  for (let i = 0; i < P; i++) d[i] = (Math.random() * 2 - 1) * 0.8;
  for (let i = P; i < n; i++) { const a = d[i - P], c = d[i - P - 1] || 0; d[i] = decay * (bright * a + (1 - bright) * 0.5 * (a + c)); }
  for (let i = 0; i < 48; i++) d[i] *= i / 48;
  for (let i = n - 2000; i < n; i++) d[i] *= (n - i) / 2000;
  return buf;
}

function noiseBuffer(ctx, secs = 4, brown = true) {
  const sr = ctx.sampleRate, n = sr * secs, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); let last = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
  return b;
}

export class Sound {
  constructor() { this.on = false; this.ctx = null; this.state = { h: 300, night: 0 }; }

  start() {
    if (!this.ctx) this._init();
    this.ctx.resume(); this.on = true;
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.setTargetAtTime(0.9, this.ctx.currentTime, 0.6);
  }
  stop() {
    if (!this.ctx) return; this.on = false;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
  }
  toggle() { this.on ? this.stop() : this.start(); return this.on; }

  _init() {
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; comp.connect(ctx.destination);
    this.master = ctx.createGain(); this.master.gain.value = 0; this.master.connect(comp);
    // light reverb: a few damped feedback delays (a long convolver is too heavy for phones)
    this.verb = ctx.createGain(); const vg = ctx.createGain(); vg.gain.value = 0.3; vg.connect(this.master);
    for (const [dt, fb, pan] of [[0.037, 0.55, -0.5], [0.053, 0.5, 0.5], [0.079, 0.45, -0.2], [0.113, 0.4, 0.3]]) {
      const d = ctx.createDelay(0.2); d.delayTime.value = dt; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
      const g = ctx.createGain(); g.gain.value = fb; const pn = ctx.createStereoPanner(); pn.pan.value = pan;
      this.verb.connect(d); d.connect(lp); lp.connect(g); g.connect(d); lp.connect(pn); pn.connect(vg);
    }
    this.music = ctx.createGain(); this.music.gain.value = 0.5; this.music.connect(this.master); this.music.connect(this.verb);
    this.amb = ctx.createGain(); this.amb.gain.value = 0.6; this.amb.connect(this.master);
    // plucked notes, degrees -3..12 (A2 .. D5)
    this.notes = new Map();
    for (let dg = -3; dg <= 12; dg++) this.notes.set(dg, pluckBuffer(ctx, freqOf(dg), dg < 2 ? 4 : 3, dg < 2 ? 0.35 : 0.55));
    this._drone(); this._ambience();
    this.next = ctx.currentTime + 0.3; this.deg = 5; this.beat = 0;
    this.timer = setInterval(() => this._schedule(), 200);
    // pause with the tab: background timers are throttled and would make the music stumble
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.ctx.suspend(); else if (this.on) { this.ctx.resume(); this.next = Math.max(this.next, this.ctx.currentTime + 0.15); } });
  }

  // ---------- music ----------
  _pluck(dg, t, vel = 0.6, bend = 0) {
    dg = Math.max(-3, Math.min(12, dg));
    const ctx = this.ctx, s = ctx.createBufferSource(); s.buffer = this.notes.get(dg);
    const g = ctx.createGain(); g.gain.value = vel; const pan = ctx.createStereoPanner(); pan.pan.value = (dg - 4) / 14;
    s.connect(g); g.connect(pan); pan.connect(this.music);
    if (bend) { // nhấn: press the string after the attack and let it fall back
      const r = Math.pow(2, bend / 12);
      s.playbackRate.setValueAtTime(1, t); s.playbackRate.linearRampToValueAtTime(r, t + 0.18);
      s.playbackRate.setValueAtTime(r, t + 0.45); s.playbackRate.linearRampToValueAtTime(1, t + 0.7);
    }
    s.start(t); s.stop(t + 3.5);
  }
  _schedule() {
    if (!this.on) { this.next = Math.max(this.next, this.ctx.currentTime + 0.1); return; }
    const night = this.state.night;
    const spb = 60 / (night > 0.5 ? 58 : 70); // seconds per beat: slower at night
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + 0.05; // fell behind: skip, don't burst
    while (this.next < this.ctx.currentTime + 1.2) {
      const t = this.next, b = this.beat % 16;
      if (b % 8 === 0) { this._pluck(b === 0 ? -3 : -1, t, 0.55); this._pluck(b === 0 ? 2 : 4, t + 0.02, 0.25); this._droneTo(b === 0 ? 0 : 3, t); }
      if (b === 15 || b === 7) { // phrase end: long note with tremolo (vê)
        const end = b === 15 ? 5 : (Math.random() < 0.5 ? 7 : 4);
        for (let k = 0; k < 7; k++) this._pluck(end, t + k * spb / 8, 0.32 * (1 - k / 9));
        this.deg = end;
      } else {
        const pat = Math.random();
        const nNotes = night > 0.5 ? (pat < 0.55 ? 1 : 0) : (pat < 0.25 ? 2 : pat < 0.85 ? 1 : 0);
        for (let k = 0; k < nNotes; k++) {
          const step = [-2, -1, -1, 1, 1, 2, 0, 3][Math.floor(Math.random() * 8)];
          this.deg = Math.max(2, Math.min(11, this.deg + step));
          const bend = Math.random() < 0.18 ? (SCALE[this.deg % 5] === 5 || SCALE[this.deg % 5] === 0 ? 2 : 1) : 0;
          this._pluck(this.deg, t + k * spb / 2 + (Math.random() - 0.5) * 0.02, 0.45 + Math.random() * 0.2, bend);
        }
      }
      this.beat++; this.next += spb;
    }
  }
  _drone() { // monochord-like: sine + a touch of 2nd/3rd harmonic, slow vibrato
    const ctx = this.ctx; this.dOsc = ctx.createOscillator(); this.dOsc.type = 'sine'; this.dOsc.frequency.value = freqOf(0);
    const h2 = ctx.createOscillator(); h2.type = 'triangle'; h2.frequency.value = freqOf(0) * 2;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 4.6; const lg = ctx.createGain(); lg.gain.value = 0.5; // gentle: deep vibrato beat against the plucked strings lfo.connect(lg); lg.connect(this.dOsc.frequency);
    const g = ctx.createGain(); g.gain.value = 0.032; const g2 = ctx.createGain(); g2.gain.value = 0.006;
    this.dOsc.connect(g); h2.connect(g2); g.connect(this.music); g2.connect(this.music);
    this.dH2 = h2; this.dOsc.start(); h2.start(); lfo.start();
  }
  _droneTo(dg, t) { const f = freqOf(dg) / 2; this.dOsc.frequency.setTargetAtTime(f * 2, t, 0.6); this.dH2.frequency.setTargetAtTime(f * 4, t, 0.6); }

  // ---------- ambience ----------
  _ambience() {
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx, 6, true); src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90;
    this.traffic = ctx.createGain(); this.traffic.gain.value = 0;
    src.connect(hp); hp.connect(lp); lp.connect(this.traffic); this.traffic.connect(this.amb); src.start();
    this.white = noiseBuffer(ctx, 2, false);
    this.events = setInterval(() => this._event(), 700);
  }
  _event() {
    if (!this.on) return;
    const { h, night } = this.state, t = this.ctx.currentTime, near = Math.max(0, Math.min(1, 1 - (h - 4) / 120));
    if (near > 0.2 && Math.random() < 0.35 * near) this._moto(t, near);
    if (near > 0.4 && Math.random() < 0.08 * near * (1 - night * 0.6)) this._horn(t + Math.random() * 0.4, near);
    if (night < 0.4 && Math.random() < 0.45) this._bird(t + Math.random() * 0.5);
    if (night > 0.5 && Math.random() < 0.7) this._cricket(t + Math.random() * 0.4);
  }
  _moto(t, near) { // band-passed noise sweeping by with a doppler-ish pitch fall
    const ctx = this.ctx, s = ctx.createBufferSource(); s.buffer = this.white; s.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3; const f0 = 180 + Math.random() * 120;
    bp.frequency.setValueAtTime(f0 * 1.4, t); bp.frequency.linearRampToValueAtTime(f0, t + 2.2);
    const g = ctx.createGain(); const peak = 0.12 * near; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 1.0); g.gain.linearRampToValueAtTime(0, t + 2.4);
    const pan = ctx.createStereoPanner(); const dir = Math.random() < 0.5 ? -1 : 1; pan.pan.setValueAtTime(-0.8 * dir, t); pan.pan.linearRampToValueAtTime(0.8 * dir, t + 2.4);
    s.connect(bp); bp.connect(g); g.connect(pan); pan.connect(this.amb); s.start(t); s.stop(t + 2.5);
  }
  _horn(t, near) { // two short scooter beeps
    const ctx = this.ctx; const f = 380 + Math.random() * 160;
    for (let k = 0; k < (Math.random() < 0.5 ? 1 : 2); k++) {
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = f * 1.26;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
      const g = ctx.createGain(); const a = t + k * 0.22; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(0.025 * near, a + 0.01); g.gain.setValueAtTime(0.025 * near, a + 0.13); g.gain.linearRampToValueAtTime(0, a + 0.16);
      const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8;
      o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(pan); pan.connect(this.amb); o.start(a); o2.start(a); o.stop(a + 0.2); o2.stop(a + 0.2);
    }
  }
  _bird(t) { // a few quick FM chirps
    const ctx = this.ctx, n = 2 + Math.floor(Math.random() * 4), f = 2600 + Math.random() * 2200, pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 2 - 1; pan.connect(this.amb);
    for (let k = 0; k < n; k++) {
      const a = t + k * (0.09 + Math.random() * 0.05), o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(f * (1.3 + Math.random() * 0.4), a + 0.06);
      g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(0.018, a + 0.01); g.gain.linearRampToValueAtTime(0, a + 0.07);
      o.connect(g); g.connect(pan); o.start(a); o.stop(a + 0.08);
    }
  }
  _cricket(t) { // pulsed high sine
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain(), pan = ctx.createStereoPanner();
    o.frequency.value = 4300 + Math.random() * 600; pan.pan.value = Math.random() * 2 - 1;
    const pulses = 3 + Math.floor(Math.random() * 4);
    g.gain.setValueAtTime(0, t);
    for (let k = 0; k < pulses; k++) { const a = t + k * 0.045; g.gain.setValueAtTime(0.012, a); g.gain.setValueAtTime(0, a + 0.025); }
    o.connect(g); g.connect(pan); pan.connect(this.amb); o.start(t); o.stop(t + pulses * 0.045 + 0.05);
  }

  // call every frame (cheap): camera height above ground and night factor
  update(h, night) {
    this.state.h = h; this.state.night = night;
    if (!this.ctx || !this.on) return;
    const now = performance.now(); if (now - (this._lu || 0) < 250) return; this._lu = now; // 4 Hz is plenty for slow fades
    const near = Math.max(0, Math.min(1, 1 - (h - 4) / 160));
    this.traffic.gain.setTargetAtTime(0.008 + 0.16 * near * near * (1 - 0.4 * night), this.ctx.currentTime, 0.5);
    this.music.gain.setTargetAtTime(0.55 - 0.15 * near, this.ctx.currentTime, 0.8);
  }
}
