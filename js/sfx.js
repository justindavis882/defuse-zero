// js/sfx.js — Zero-asset Web Audio API synthesizer for DEFUSE // ZERO

const STORAGE_KEY = "defuse_zero_muted";

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem(STORAGE_KEY) === "true";
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted() {
    return this.muted;
  }

  setMuted(value) {
    this.muted = Boolean(value);
    localStorage.setItem(STORAGE_KEY, String(this.muted));
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  _tone({ freq, endFreq = null, duration = 0.12, type = "sine", gainPeak = 0.09, delay = 0 }) {
    if (this.muted) return;
    const ctx = this.unlock();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise({ duration = 0.18, filterFreq = 1800, gainPeak = 0.12, delay = 0 }) {
    if (this.muted) return;
    const ctx = this.unlock();
    if (!ctx) return;

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;

    const now = ctx.currentTime + delay;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  // Gameplay cues
  tick(urgent = false) {
    this._tone({
      freq: urgent ? 1040 : 560,
      duration: 0.045,
      type: urgent ? "square" : "sine",
      gainPeak: urgent ? 0.06 : 0.035
    });
  }

  switchFlip(isOn) {
    this._tone({
      freq: isOn ? 460 : 320,
      endFreq: isOn ? 620 : 240,
      duration: 0.06,
      type: "triangle",
      gainPeak: 0.07
    });
  }

  keypadStep(stepIndex) {
    this._tone({
      freq: 520 + stepIndex * 110,
      duration: 0.09,
      type: "sine",
      gainPeak: 0.08
    });
  }

  wireSnip() {
    this._noise({ duration: 0.07, filterFreq: 3400, gainPeak: 0.14 });
    this._tone({ freq: 260, endFreq: 95, duration: 0.08, type: "triangle", gainPeak: 0.06 });
  }

  strike() {
    this._tone({ freq: 165, endFreq: 72, duration: 0.36, type: "sawtooth", gainPeak: 0.13 });
    this._noise({ duration: 0.18, filterFreq: 700, gainPeak: 0.09, delay: 0.04 });
  }

  moduleSolved() {
    [587.33, 783.99, 1046.5].forEach((freq, i) => {
      this._tone({ freq, duration: 0.14, type: "triangle", gainPeak: 0.08, delay: i * 0.07 });
    });
  }

  victory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this._tone({ freq, duration: 0.24, type: "triangle", gainPeak: 0.1, delay: i * 0.11 });
    });
  }

  detonate() {
    this._noise({ duration: 0.9, filterFreq: 320, gainPeak: 0.28 });
    this._tone({ freq: 110, endFreq: 28, duration: 0.85, type: "sawtooth", gainPeak: 0.2 });
  }
}

export const sfx = new SoundEngine();