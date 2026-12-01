// Procedural Web Audio API sound engine for Doctor Strange Sling Ring Portal
(function () {
  class PortalAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.initialized = false;
      this.humGain = null;
      this.humOsc1 = null;
      this.humOsc2 = null;
      this.sizzleGain = null;
      this.sizzleFilter = null;
      this.lastSparkTime = 0;
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.72;
      this.master.connect(this.ctx.destination);

      // Build continuous portal hum + spark sizzle bed (controlled via gain)
      this._setupAmbientPortalLoop();
      this.initialized = true;
    }

    _createNoiseBuffer(seconds = 2.0) {
      const length = Math.floor(this.ctx.sampleRate * seconds);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    _setupAmbientPortalLoop() {
      // Deep dimensional hum (dual detuned oscillators through lowpass)
      const humFilter = this.ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.value = 210;

      this.humGain = this.ctx.createGain();
      this.humGain.gain.value = 0.0001;

      this.humOsc1 = this.ctx.createOscillator();
      this.humOsc1.type = 'sawtooth';
      this.humOsc1.frequency.value = 58;

      this.humOsc2 = this.ctx.createOscillator();
      this.humOsc2.type = 'triangle';
      this.humOsc2.frequency.value = 87.3;

      this.humOsc1.connect(humFilter);
      this.humOsc2.connect(humFilter);
      humFilter.connect(this.humGain);
      this.humGain.connect(this.master);

      this.humOsc1.start();
      this.humOsc2.start();

      // Continuous high-frequency spinning sparks sizzle
      const noiseBuf = this._createNoiseBuffer(2.5);
      const noiseSrc = this.ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      this.sizzleFilter = this.ctx.createBiquadFilter();
      this.sizzleFilter.type = 'bandpass';
      this.sizzleFilter.frequency.value = 3600;
      this.sizzleFilter.Q.value = 1.4;

      this.sizzleGain = this.ctx.createGain();
      this.sizzleGain.gain.value = 0.0001;

      noiseSrc.connect(this.sizzleFilter);
      this.sizzleFilter.connect(this.sizzleGain);
      this.sizzleGain.connect(this.master);
      noiseSrc.start();
    }

    setMuted(muted) {
      this.muted = muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.05);
      }
    }

    // Update continuous hum + sizzle based on portal openness (0..1) and spin energy
    updatePortalAmbience(openness, chargingEnergy) {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const targetHum = openness * 0.19 + chargingEnergy * 0.08;
      const targetSizzle = openness * 0.13 + chargingEnergy * 0.16;

      this.humGain.gain.setTargetAtTime(Math.max(0.0001, targetHum), now, 0.08);
      this.sizzleGain.gain.setTargetAtTime(Math.max(0.0001, targetSizzle), now, 0.06);
      this.sizzleFilter.frequency.setTargetAtTime(2400 + openness * 1600 + chargingEnergy * 2400, now, 0.08);
    }

    // Crackle sound while drawing circle / slinging sparks
    playSparkCrackle(intensity = 0.7) {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      if (now - this.lastSparkTime < 0.065) return;
      this.lastSparkTime = now;

      // Metallic high-frequency ping + noise crackle
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const baseFreq = 1100 + Math.random() * 1800 + intensity * 700;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.09);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.06 * intensity, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.095);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    // Iconic Doctor Strange portal ignition boom + golden harmonic ring
    playPortalOpen() {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;

      // Sub-bass swell
      const bass = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(115, now);
      bass.frequency.exponentialRampToValueAtTime(42, now + 0.65);

      bassGain.gain.setValueAtTime(0.001, now);
      bassGain.gain.linearRampToValueAtTime(0.42, now + 0.04);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

      bass.connect(bassGain);
      bassGain.connect(this.master);
      bass.start(now);
      bass.stop(now + 0.78);

      // Arcane shimmering chord (D minor/sus mystical feel)
      const freqs = [293.66, 440.0, 587.33, 880.0];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f * 0.96, now + idx * 0.025);
        osc.frequency.exponentialRampToValueAtTime(f, now + 0.25 + idx * 0.025);

        g.gain.setValueAtTime(0.0008, now + idx * 0.025);
        g.gain.linearRampToValueAtTime(0.065, now + 0.08 + idx * 0.025);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.95);

        osc.connect(g);
        g.connect(this.master);
        osc.start(now + idx * 0.025);
        osc.stop(now + 1.0);
      });
    }

    // Stepping through the portal into a new dimension!
    playPortalTraverse() {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;

      // Sweeping filtered noise whoosh
      const src = this.ctx.createBufferSource();
      src.buffer = this._createNoiseBuffer(1.0);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 2.0;
      filter.frequency.setValueAtTime(280, now);
      filter.frequency.exponentialRampToValueAtTime(2800, now + 0.28);
      filter.frequency.exponentialRampToValueAtTime(360, now + 0.82);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.35, now + 0.16);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(now);
      src.stop(now + 0.88);

      // Warm dimensional arrival chime
      const notes = [329.63, 493.88, 659.25, 987.77];
      notes.forEach((f, i) => {
        const o = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, now + 0.12 + i * 0.04);
        og.gain.setValueAtTime(0.001, now + 0.12 + i * 0.04);
        og.gain.linearRampToValueAtTime(0.06, now + 0.2 + i * 0.04);
        og.gain.exponentialRampToValueAtTime(0.0008, now + 1.1);
        o.connect(og);
        og.connect(this.master);
        o.start(now + 0.12 + i * 0.04);
        o.stop(now + 1.15);
      });
    }

    // Reroll destination scene inside open portal
    playSceneSwap() {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now + i * 0.035);
        g.gain.setValueAtTime(0.001, now + i * 0.035);
        g.gain.linearRampToValueAtTime(0.065, now + i * 0.035 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.035 + 0.35);
        o.connect(g);
        g.connect(this.master);
        o.start(now + i * 0.035);
        o.stop(now + i * 0.035 + 0.38);
      });
    }

    // Fist snap / portal collapse
    playPortalClose() {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(220, now);
      o.frequency.exponentialRampToValueAtTime(38, now + 0.32);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(900, now);
      lp.frequency.exponentialRampToValueAtTime(120, now + 0.32);

      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      o.connect(lp);
      lp.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.36);
    }

    // KangKang "以下犯上" Title Slam: 4 rhythmic heavy 808 + metallic blade impacts!
    playKangkangTitleSlam() {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      [0, 0.09, 0.18, 0.27].forEach((offset, idx) => {
        const t = now + offset;
        const sub = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(140 + idx * 12, t);
        sub.frequency.exponentialRampToValueAtTime(38, t + 0.26);
        sg.gain.setValueAtTime(0.001, t);
        sg.gain.linearRampToValueAtTime(idx === 3 ? 0.55 : 0.34, t + 0.012);
        sg.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        sub.connect(sg);
        sg.connect(this.master);
        sub.start(t);
        sub.stop(t + 0.36);

        // Metallic katana/champions sting on final character "上"
        if (idx === 3) {
          const ring = this.ctx.createOscillator();
          const rg = this.ctx.createGain();
          ring.type = 'sawtooth';
          ring.frequency.setValueAtTime(980, t);
          ring.frequency.exponentialRampToValueAtTime(490, t + 0.45);
          const hp = this.ctx.createBiquadFilter();
          hp.type = 'bandpass';
          hp.frequency.value = 1800;
          rg.gain.setValueAtTime(0.18, t);
          rg.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
          ring.connect(hp);
          hp.connect(rg);
          rg.connect(this.master);
          ring.start(t);
          ring.stop(t + 0.5);
        }
      });
    }

    // High-altitude dense energy orb plummeting whistle
    playOrbDrop() {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(2200, now);
      o.frequency.exponentialRampToValueAtTime(180, now + 0.8);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
      o.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.84);
    }

    // Split-second breathless 0.50s gravity-collapse vacuum right before apex detonation!
    playImplosionVacuum() {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(52, now);
      o.frequency.exponentialRampToValueAtTime(640, now + 0.46);
      g.gain.setValueAtTime(0.02, now);
      g.gain.linearRampToValueAtTime(0.36, now + 0.42);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.49);
      o.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.50);
    }

    // Cataclysmic earth-shaking Megaton Explosion!
    playMegaExplosion() {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;

      // 1) Dual-stacked seismic sub-bass shock drop (chest-thumping 110Hz -> 18Hz!)
      [110, 68].forEach((startF, i) => {
        const sub = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        sub.type = i === 0 ? 'sine' : 'triangle';
        sub.frequency.setValueAtTime(startF, now);
        sub.frequency.exponentialRampToValueAtTime(18, now + 2.2);
        sg.gain.setValueAtTime(i === 0 ? 0.95 : 0.45, now);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
        sub.connect(sg);
        sg.connect(this.master);
        sub.start(now);
        sub.stop(now + 2.55);
      });

      // 2) Sharp supersonic initial crack transient
      const crackSrc = this.ctx.createBufferSource();
      crackSrc.buffer = this._createNoiseBuffer(0.35);
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 950;
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.75, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      crackSrc.connect(hp);
      hp.connect(cg);
      cg.connect(this.master);
      crackSrc.start(now);
      crackSrc.stop(now + 0.3);

      // 3) Massive roaring broadband shockwave & rolling thunder tail
      const src = this.ctx.createBufferSource();
      src.buffer = this._createNoiseBuffer(3.6);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(4200, now);
      lp.frequency.exponentialRampToValueAtTime(110, now + 3.2);

      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.88, now + 0.018);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 3.45);

      src.connect(lp);
      lp.connect(ng);
      ng.connect(this.master);
      src.start(now);
      src.stop(now + 3.5);
    }

    // 1) Tiga Zeperion Beam: 0.56s iconic cross->spread cosmic light gather -> roaring Zeperion Beam!
    playTigaBeam() {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const ch = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      ch.type = 'sawtooth';
      ch.frequency.setValueAtTime(220, now);
      ch.frequency.exponentialRampToValueAtTime(1420, now + 0.54);
      cg.gain.setValueAtTime(0.001, now);
      cg.gain.linearRampToValueAtTime(0.22, now + 0.48);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      ch.connect(cg);
      cg.connect(this.master);
      ch.start(now);
      ch.stop(now + 0.60);

      // Sustained Zeperion Beam roar at exact L-lock (t + 0.56s!)
      const tFire = now + 0.56;
      [185, 370, 740].forEach((f, idx) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = idx === 0 ? 'sawtooth' : 'triangle';
        o.frequency.setValueAtTime(f, tFire);
        o.frequency.linearRampToValueAtTime(f * 0.92, tFire + 1.8);
        g.gain.setValueAtTime(0.001, tFire);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.24 : 0.11, tFire + 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, tFire + 1.85);
        o.connect(g);
        g.connect(this.master);
        o.start(tFire);
        o.stop(tFire + 1.88);
      });

      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this._createNoiseBuffer(2.0);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1450;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, tFire);
      ng.gain.linearRampToValueAtTime(0.32, tFire + 0.08);
      ng.gain.exponentialRampToValueAtTime(0.001, tFire + 1.82);
      nSrc.connect(bp);
      bp.connect(ng);
      ng.connect(this.master);
      nSrc.start(tFire);
      nSrc.stop(tFire + 1.86);
    }

    // 2) Finger Gun crisp punchy gunshot
    playFingerGunShot() {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(420, now);
      o.frequency.exponentialRampToValueAtTime(58, now + 0.11);
      g.gain.setValueAtTime(0.42, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      o.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.14);

      const n = this.ctx.createBufferSource();
      n.buffer = this._createNoiseBuffer(0.14);
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 2200;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.32, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      n.connect(hp);
      hp.connect(ng);
      ng.connect(this.master);
      n.start(now);
      n.stop(now + 0.12);
    }

    // 3) Thumbs-Up cheerful rising power-chime barrage
    playThumbsBarrage() {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        const t = now + i * 0.055;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        o.connect(g);
        g.connect(this.master);
        o.start(t);
        o.stop(t + 0.36);
      });
    }

    // 4) Giant Red X Double Energy Slash
    playRedXSlash() {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      [0, 0.09].forEach((off) => {
        const t = now + off;
        const n = this.ctx.createBufferSource();
        n.buffer = this._createNoiseBuffer(0.45);
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 2.6;
        bp.frequency.setValueAtTime(3200, t);
        bp.frequency.exponentialRampToValueAtTime(340, t + 0.34);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.45, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
        n.connect(bp);
        bp.connect(g);
        g.connect(this.master);
        n.start(t);
        n.stop(t + 0.38);

        const o = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(680, t);
        o.frequency.exponentialRampToValueAtTime(95, t + 0.28);
        og.gain.setValueAtTime(0.18, t);
        og.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        o.connect(og);
        og.connect(this.master);
        o.start(t);
        o.stop(t + 0.32);
      });
    }

    // 5) 666 Attack (Single or Two-Hand Enhanced Overdrive!)
    playSixBarrage(enhanced = false) {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const notes = enhanced
        ? [392, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : [440, 587.33, 659.25, 880];
      notes.forEach((f, i) => {
        const t = now + i * 0.045;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = enhanced ? 'sawtooth' : 'triangle';
        o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(enhanced ? 0.14 : 0.12, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + (enhanced ? 0.48 : 0.32));
        o.connect(g);
        g.connect(this.master);
        o.start(t);
        o.stop(t + 0.52);
      });
    }

    // 6) Iron Man Repulsor: Iconic rising servo/capacitor whine -> sharp plasma blast!
    playIronManRepulsor() {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      // Ascending Repulsor charge whine
      const whine = this.ctx.createOscillator();
      const wg = this.ctx.createGain();
      whine.type = 'sine';
      whine.frequency.setValueAtTime(320, now);
      whine.frequency.exponentialRampToValueAtTime(2900, now + 0.42);
      wg.gain.setValueAtTime(0.001, now);
      wg.gain.linearRampToValueAtTime(0.24, now + 0.38);
      wg.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      whine.connect(wg);
      wg.connect(this.master);
      whine.start(now);
      whine.stop(now + 0.46);

      // Repulsor laser blast at t + 0.42s
      const tFire = now + 0.42;
      const blast = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      blast.type = 'sawtooth';
      blast.frequency.setValueAtTime(520, tFire);
      blast.frequency.exponentialRampToValueAtTime(64, tFire + 0.95);
      bg.gain.setValueAtTime(0.38, tFire);
      bg.gain.exponentialRampToValueAtTime(0.001, tFire + 1.15);
      blast.connect(bg);
      bg.connect(this.master);
      blast.start(tFire);
      blast.stop(tFire + 1.2);

      const n = this.ctx.createBufferSource();
      n.buffer = this._createNoiseBuffer(1.2);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2600, tFire);
      bp.frequency.exponentialRampToValueAtTime(420, tFire + 1.1);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.34, tFire);
      ng.gain.exponentialRampToValueAtTime(0.001, tFire + 1.15);
      n.connect(bp);
      bp.connect(ng);
      ng.connect(this.master);
      n.start(tFire);
      n.stop(tFire + 1.18);
    }

    // 7) Dual-Palm Hex Energy Shield deploy + deflect ricochet ping
    playShieldDeploy() {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      [261.63, 392.0, 523.25, 783.99].forEach((f, i) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f * 0.85, now);
        o.frequency.exponentialRampToValueAtTime(f, now + 0.18);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.09, now + 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
        o.connect(g);
        g.connect(this.master);
        o.start(now);
        o.stop(now + 0.9);
      });
    }

    playShieldDeflect() {
      if (!this.initialized || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(1450 + Math.random() * 450, now);
      o.frequency.exponentialRampToValueAtTime(520, now + 0.18);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      o.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.22);
    }
  }

  window.PortalAudio = PortalAudio;
})();
