// RUNTUH RAYA — audio.js
// All sound is synthesized with WebAudio: thuds, creaks, boings, crashes
// and pops. No audio files, no network.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.lastThud = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  // Short filtered noise burst, the body of every impact sound.
  noiseBurst(duration, filterFreq, gainValue) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
  }

  tone(freqFrom, freqTo, duration, type, gainValue) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t + duration);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  // Impact strength 0..1, called from the physics engine's onImpact.
  thud(strength) {
    const now = performance.now();
    if (now - this.lastThud < 45) return; // don't machine-gun the speaker
    this.lastThud = now;
    if (!this.ensure()) return;
    const s = Math.min(1, strength);
    this.noiseBurst(0.12 + s * 0.1, 300 + s * 500, 0.25 + s * 0.55);
    this.tone(110 + s * 40, 45, 0.16, 'sine', 0.3 + s * 0.4);
  }

  creak() {
    if (!this.ensure()) return;
    // A wobbly sawtooth slide: wood bending under load.
    this.tone(190, 90, 0.35, 'sawtooth', 0.08);
    this.tone(240, 120, 0.3, 'triangle', 0.06);
  }

  boing() {
    if (!this.ensure()) return;
    this.tone(160, 520, 0.22, 'sine', 0.3);
    this.tone(320, 900, 0.18, 'triangle', 0.12);
  }

  crash() {
    if (!this.ensure()) return;
    this.noiseBurst(0.5, 900, 0.7);
    this.noiseBurst(0.3, 2400, 0.35);
    this.tone(90, 30, 0.4, 'sine', 0.5);
  }

  pop() {
    if (!this.ensure()) return;
    this.tone(500, 900, 0.07, 'square', 0.15);
  }

  clank() {
    if (!this.ensure()) return;
    this.tone(620, 580, 0.12, 'square', 0.14);
    this.tone(930, 880, 0.09, 'square', 0.08);
    this.noiseBurst(0.06, 3200, 0.2);
  }

  fanfare() {
    if (!this.ensure()) return;
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => {
      setTimeout(() => this.tone(f, f, 0.22, 'triangle', 0.22), i * 110);
    });
  }
}
