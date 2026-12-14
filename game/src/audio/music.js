// A quiet generative sea-shanty drone: a low open fifth that swells like surf and a plucked
// melody wandering a dorian scale, a new phrase every few bars. Toggled with M.

const SCALE = [0, 2, 3, 5, 7, 9, 10, 12];
const ROOT = 146.83; // D3

export class Music {
  constructor(sfx) {
    this.sfx = sfx;
    this.timer = null;
    this.step = 0;
    this.phrase = [];
  }

  start() {
    const ctx = this.sfx.ctx;
    if (!ctx || this.timer) return;
    this.drone = ctx.createGain();
    this.drone.gain.value = 0.025;
    this.drone.connect(this.sfx.master);
    for (const ratio of [0.5, 0.75, 1]) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = ROOT * ratio;
      o.connect(this.drone);
      o.start();
    }
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 0.09;
    depth.gain.value = 0.015;
    lfo.connect(depth).connect(this.drone.gain);
    lfo.start();
    this.timer = setInterval(() => this.tick(), 420);
  }

  newPhrase() {
    let degree = 4;
    this.phrase = [];
    for (let i = 0; i < 8; i += 1) {
      degree = Math.max(0, Math.min(SCALE.length - 1, degree + [-2, -1, 1, 2, 0][Math.floor(Math.random() * 5)]));
      this.phrase.push(Math.random() < 0.3 ? null : degree);
    }
  }

  tick() {
    if (this.sfx.muted || !this.sfx.ctx) return;
    if (this.step % 16 === 0) this.newPhrase();
    const degree = this.phrase[this.step % 8];
    if (degree !== null && this.step % 16 < 12) {
      const f = ROOT * 2 * Math.pow(2, SCALE[degree] / 12);
      this.sfx.tone(f, 0.7, 'triangle', 0.035);
    }
    this.step += 1;
  }
}
