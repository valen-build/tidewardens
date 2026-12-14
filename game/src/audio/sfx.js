// Sound effects synthesised with the Web Audio API: no audio files. Footsteps, swings, harpoon
// whips, brine spits, hits, misses, splashes, the round bell and the tide's wash. The context
// starts on the first click or key, as browsers require.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noise = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    let seed = 7;
    for (let i = 0; i < len; i += 1) {
      seed = (seed * 16807) % 2147483647;
      data[i] = (seed / 2147483647) * 2 - 1;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, dur, type = 'sine', vol = 0.3, slide = 0, delay = 0) {
    const c = this.ctx;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  hiss(dur, freq, vol = 0.3, q = 1, delay = 0, sweep = 0) {
    const c = this.ctx;
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(freq, t);
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq + sweep), t + dur);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  play(name) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'step':
        this.hiss(0.06, 900, 0.12, 2);
        break;
      case 'select':
        this.tone(660, 0.08, 'triangle', 0.15);
        this.tone(990, 0.1, 'triangle', 0.12, 0, 0.05);
        break;
      case 'deny':
        this.tone(180, 0.15, 'square', 0.08, -60);
        break;
      case 'swing':
        this.hiss(0.18, 1800, 0.2, 0.8, 0, -1200);
        break;
      case 'harpoon':
        this.hiss(0.22, 2600, 0.18, 1.5, 0, -2000);
        this.tone(320, 0.2, 'sawtooth', 0.05, -200);
        break;
      case 'spit':
        this.hiss(0.2, 500, 0.25, 3, 0, 400);
        break;
      case 'spark':
        this.tone(880, 0.18, 'triangle', 0.15, 600);
        break;
      case 'hit':
        this.tone(140, 0.16, 'square', 0.18, -80);
        this.hiss(0.1, 1200, 0.2, 1);
        break;
      case 'crit':
        this.tone(110, 0.3, 'square', 0.22, -60);
        this.hiss(0.2, 2400, 0.25, 1);
        this.tone(1320, 0.2, 'triangle', 0.12, 0, 0.05);
        break;
      case 'miss':
        this.hiss(0.25, 3000, 0.12, 2, 0, -2400);
        break;
      case 'shove':
        this.tone(90, 0.12, 'sine', 0.3, -30);
        break;
      case 'splash':
        this.hiss(0.5, 700, 0.35, 0.7, 0, -500);
        this.hiss(0.3, 2200, 0.15, 1, 0.05);
        break;
      case 'heal':
        [523, 659, 784].forEach((f, i) => this.tone(f, 0.35, 'sine', 0.12, 0, i * 0.07));
        break;
      case 'bell':
        this.tone(392, 1.2, 'sine', 0.18);
        this.tone(588, 0.9, 'sine', 0.06);
        break;
      case 'wave':
        this.hiss(1.2, 400, 0.25, 0.5, 0, 300);
        break;
      case 'defeat':
        this.tone(220, 0.5, 'triangle', 0.15, -120);
        break;
      case 'victory':
        [392, 494, 587, 784].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.15, 0, i * 0.14));
        break;
      case 'loss':
        [330, 294, 262, 196].forEach((f, i) => this.tone(f, 0.6, 'sine', 0.15, 0, i * 0.2));
        break;
      default:
        break;
    }
  }
}
