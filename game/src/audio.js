// Gobble Dash — every sound is synthesized with WebAudio. No audio files,
// no network: oscillators, filtered noise and a tiny plucked melody loop.
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.muted = false;
    // A plucky autumn melody (A minor pentatonic) with a walking bass.
    this.melody = [
      440, 0, 523, 659, 0, 587, 523, 0,
      440, 0, 523, 659, 784, 659, 523, 0,
      392, 0, 440, 523, 0, 440, 392, 0,
      330, 0, 392, 440, 0, 0, 392, 0,
    ];
    this.bass = [110, 0, 0, 110, 0, 0, 165, 0, 110, 0, 0, 110, 0, 0, 196, 0,
      98, 0, 0, 98, 0, 0, 147, 0, 82, 0, 0, 82, 0, 0, 147, 0];
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol, filterFreq, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  gobble() {
    // The turkey's own call: two quick pitch-dropping honks.
    this.tone(340, 0.09, 'sawtooth', 0.16, 0, 180);
    this.tone(300, 0.11, 'sawtooth', 0.16, 0.1, 150);
    this.tone(520, 0.06, 'square', 0.06, 0.02, 420);
  }

  jump() {
    this.tone(280, 0.16, 'sine', 0.2, 0, 620);
    this.noise(0.12, 0.08, 1400);
  }

  coin() {
    this.tone(988, 0.09, 'sine', 0.18);
    this.tone(1319, 0.16, 'sine', 0.18, 0.07);
  }

  feather() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.16, i * 0.06));
  }

  hit() {
    this.tone(140, 0.25, 'sine', 0.3, 0, 55);
    this.noise(0.22, 0.22, 700);
  }

  dash() {
    this.noise(0.28, 0.2, 3200);
    this.tone(500, 0.22, 'sine', 0.1, 0, 900);
  }

  stumble() {
    this.tone(220, 0.18, 'sawtooth', 0.14, 0, 110);
  }

  caughtSting() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.2, i * 0.16));
  }

  fanfare() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.2, i * 0.11));
    this.tone(1319, 0.5, 'sine', 0.14, 0.66);
  }

  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    this.musicTimer = window.setInterval(() => this.musicTick(), 170);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  musicTick() {
    if (this.muted || !this.ctx) return;
    const i = this.musicStep % 32;
    const m = this.melody[i];
    const b = this.bass[i];
    if (m) this.tone(m, 0.16, 'triangle', 0.07);
    if (b) this.tone(b, 0.3, 'sine', 0.1);
    this.musicStep++;
  }
}
