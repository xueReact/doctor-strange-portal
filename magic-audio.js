// Cinematic Procedural Web Audio Engine for 《神明指尖 · 魔法秘境》
(function () {
  class MagicWorldAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseBuf = null;
      this.muted = false;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.72;
      this.master.connect(this.ctx.destination);

      // Pre-generate 2.5s white noise buffer for thunder, fire, wind & shatter impacts
      const len = Math.floor(this.ctx.sampleRate * 2.5);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }

    setMuted(m) {
      this.muted = Boolean(m);
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
      }
    }

    _noise(dur, filterType, freqStart, freqEnd, gainPeak, delay = 0) {
      if (!this.ctx || !this.noiseBuf || this.muted) return;
      const t = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = filterType;
      flt.frequency.setValueAtTime(freqStart, t);
      flt.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gainPeak, t + Math.min(0.04, dur * 0.15));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      src.start(t);
      src.stop(t + dur + 0.05);
    }

    _tone(type, f0, f1, dur, gainPeak, delay = 0) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gainPeak, t + Math.min(0.03, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    }

    playLightning() {
      this.init();
      // Blinding electric crack + rolling sub-bass thunderclap!
      this._noise(0.18, 'highpass', 2400, 700, 0.52, 0);
      this._tone('sawtooth', 1100, 62, 0.24, 0.28, 0);
      this._noise(1.85, 'lowpass', 420, 48, 0.68, 0.06);
      this._tone('sine', 95, 28, 1.35, 0.55, 0.05);
    }

    playMeteorStrike() {
      this.init();
      // Apocalyptic sub-bass impact + volcanic shockwave roar!
      this._tone('sine', 130, 22, 1.8, 0.72, 0);
      this._noise(2.2, 'lowpass', 680, 55, 0.78, 0);
      this._noise(0.55, 'bandpass', 1400, 220, 0.45, 0.04);
    }

    playMeteorWhoosh() {
      this.init();
      this._noise(1.1, 'bandpass', 260, 1200, 0.36, 0);
      this._tone('triangle', 220, 75, 1.05, 0.22, 0);
    }

    playTornado() {
      this.init();
      this._noise(2.1, 'bandpass', 180, 620, 0.44, 0);
      this._tone('sine', 110, 220, 1.4, 0.22, 0);
    }

    playIceFreeze() {
      this.init();
      // Crystalline shattering chimes + frost wind rush
      [1318, 1760, 2093, 2637, 3136].forEach((f, i) => {
        this._tone('sine', f, f * 1.04, 0.75, 0.14, i * 0.045);
      });
      this._noise(0.95, 'highpass', 3200, 900, 0.32, 0);
    }

    playFireball() {
      this.init();
      this._noise(0.65, 'bandpass', 950, 160, 0.45, 0);
      this._tone('sawtooth', 260, 58, 0.42, 0.24, 0);
    }

    playGravityWave(lifting) {
      this.init();
      if (lifting) {
        this._tone('sine', 55, 290, 1.5, 0.48, 0);
        this._tone('triangle', 110, 580, 1.35, 0.22, 0.08);
        this._noise(1.2, 'bandpass', 240, 1400, 0.24, 0);
      } else {
        this._tone('sine', 240, 26, 0.9, 0.65, 0);
        this._noise(1.1, 'lowpass', 520, 50, 0.58, 0.12);
      }
    }

    playTimeStop(frozen) {
      this.init();
      if (frozen) {
        // Iconic ZA WARUDO / Eye of Agamotto time-drop bass!
        this._tone('sawtooth', 320, 28, 0.95, 0.46, 0);
        this._tone('sine', 880, 55, 0.85, 0.35, 0);
        this._noise(0.55, 'lowpass', 1800, 90, 0.32, 0);
      } else {
        this._tone('sine', 60, 520, 0.45, 0.35, 0);
        this._tone('triangle', 440, 880, 0.38, 0.18, 0.05);
      }
    }

    playTimeRewind() {
      this.init();
      // Ethereal ascending emerald time-chimes!
      [392, 493.8, 587.3, 784, 987.8, 1174.6, 1568].forEach((f, i) => {
        this._tone('triangle', f * 0.92, f, 0.65, 0.16, i * 0.075);
      });
      this._noise(1.2, 'bandpass', 420, 2400, 0.22, 0);
    }

    playTimeDialOpen() {
      this.init();
      [523.2, 659.2, 784, 1046.5].forEach((f, i) => {
        this._tone('sine', f, f * 1.02, 0.55, 0.13, i * 0.04);
      });
      this._noise(0.45, 'bandpass', 700, 2200, 0.14, 0);
    }

    playTimeScrubTick(progress = 0.5, clockwise = true) {
      this.init();
      const base = 360 + Math.max(0, Math.min(1, progress)) * 880;
      const f0 = clockwise ? base : base * 1.08;
      const f1 = clockwise ? base * 1.12 : base * 0.92;
      this._tone('triangle', f0, f1, 0.09, 0.11, 0);
      this._tone('sine', f0 * 2.0, f1 * 2.0, 0.07, 0.05, 0);
    }

    playTelekinesisGrab() {
      this.init();
      this._tone('sine', 180, 420, 0.35, 0.26, 0);
      this._tone('triangle', 360, 720, 0.3, 0.14, 0.04);
    }

    playTelekinesisThrow() {
      this.init();
      this._noise(0.32, 'bandpass', 1600, 280, 0.42, 0);
      this._tone('sawtooth', 420, 88, 0.28, 0.26, 0);
    }

    playEarthQuake() {
      this.init();
      this._tone('sine', 78, 24, 1.5, 0.65, 0);
      this._noise(1.5, 'lowpass', 340, 55, 0.62, 0);
    }

    playWeatherShift() {
      this.init();
      [261.6, 329.6, 392, 523.2, 659.2].forEach((f, i) => {
        this._tone('sine', f, f * 1.01, 1.25, 0.12, i * 0.06);
      });
      this._noise(1.0, 'bandpass', 600, 1800, 0.18, 0);
    }

    playShatter(icy = false) {
      this.init();
      if (icy) {
        [2200, 2850, 3400].forEach((f, i) => this._tone('sine', f, f * 0.7, 0.24, 0.12, i * 0.025));
      }
      this._noise(0.36, 'bandpass', icy ? 2800 : 900, 180, 0.35, 0);
    }
  }

  window.MagicWorldAudio = MagicWorldAudio;
})();
