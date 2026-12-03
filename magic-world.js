// 《神明指尖 · 浮空秘境》 Main Controller
// Clean, 60 FPS orchestration connecting:
// - Left-Hand 5-Element Switching (1-5 / click / Left-Hand 5-finger gestures)
// - Right-Hand Two-Stage Prime -> Confirm Release Casting (Hold & Release / Webcam Flick or Fist Clench)
// - Skill Cooldowns + ∞ No-CD Mode Toggle
// - ✌️ Select/Steer + ✊ Grab / Gentle Place / Hurl + 🌪 Weighted Horizontal Time-Slide
(function () {
  class MagicWorldApp {
    constructor() {
      this.canvas = document.getElementById('magic-canvas');
      this.audio = new window.MagicWorldAudio();
      this.elements = window.MAGIC_ELEMENTS || [];
      this.activeElementId = 'fire';

      this.noCdMode = false;
      this.cooldownEnds = {};
      this.chargeState = { active: false, source: null, action: null, progress: 0, startMs: 0, durationMs: 420, ndc: { x: 0, y: 0 } };
      this.selectMode = false;
      this.selectSteer = { x: 0, y: 0 };
      this.hoverEntity = null;
      this.inTitleScreen = true;

      // High-performance WebGLRenderer (ACES Filmic, crisp pixelRatio cap for 60 FPS)
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 0.98;
      this.renderer.shadowMap.enabled = false;

      this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 1400);

      this.world = new window.MagicSanctumWorld(this.renderer, this.audio, {
        onWorldProgress: (done, total, msg) => this._updateLoadProgress(done, total, msg),
        onWeatherChange: (w) => {
          this._updateWeatherUI(w);
          this.showBanner(`${w.icon} ${w.name}`, '#ffe694');
        },
        onImpactFrame: (cssColor, durMs) => this._triggerAnimeImpact(cssColor, durMs),
        onTimeScrubUpdate: (info) => this._updateTimeScrubHUD(info),
        onWaveBanner: (title, sub, col) => this.showBanner(title, col, sub),
        onTrialHud: (info) => this._updateTrialHUD(info),
        onTrialComplete: (res) => this._showTrialResult(res),
      });

      // Sleek First-Person Hands Rig (warm sculpted tone, low & unobtrusive framing!)
      this.handsRig = new window.FirstPersonHandsRig();
      if (this.handsRig.skinMat) {
        this.handsRig.skinMat.color.setHex(0xb87c5c);
        this.handsRig.skinMat.roughness = 0.78;
        if (this.handsRig.skinMat.envMapIntensity !== undefined) this.handsRig.skinMat.envMapIntensity = 0.14;
      }
      if (this.handsRig.keyLight) this.handsRig.keyLight.intensity = 0.16;
      if (this.handsRig.fillLight) this.handsRig.fillLight.intensity = 0.10;
      if (this.handsRig.castLight) this.handsRig.castLight.intensity = 0.10;
      this.handsRig.group.position.set(0, -0.055, -0.02);
      this.camera.add(this.handsRig.group);
      this.world.scene.add(this.camera);

      // Shadertoy + Kenney Sacred Charge Circle floating at right palm while charging!
      this.chargeCircle = window.MagicVFXAtlas?.createShadertoyChargeCircle?.() || null;
      if (this.chargeCircle) {
        this.chargeCircle.mesh.position.set(0.24, -0.06, -0.82);
        this.camera.add(this.chargeCircle.mesh);
      }

      // Mount Iconic 3D Doctor Strange Eye of Agamotto Time Dial right over the player's right fist!
      if (this.world.timeDial?.group) {
        this.world.timeDial.group.position.set(0.24, -0.04, -0.82);
        this.camera.add(this.world.timeDial.group);
      }

      // Global Cast Cadence Guard (prevents overlapping double-casts!)
      this.lastGlobalCastMs = 0;

      // Left-hand glowing elemental sigil (uses real Kenney magic_05.png!)
      this.leftSigilMat = new THREE.MeshBasicMaterial({
        map: this.world.magicTex,
        color: 0xff6e28,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.leftSigilMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.30), this.leftSigilMat);
      this.leftSigilMesh.position.set(-0.46, -0.22, -0.82);
      this.camera.add(this.leftSigilMesh);

      // Aiming beacon sprite (real Kenney spark_06.png!)
      this.fingerBeacon = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.world.glowTexGold,
          color: 0xff7d38,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.fingerBeacon.scale.set(0.9, 0.9, 1);
      this.world.scene.add(this.fingerBeacon);

      // Hero establishing camera overlooking the Grand Destructible Trial Arena!
      this.playerPos = new THREE.Vector3(0, 12.0, 21.0);
      this.yaw = 0;
      this.pitch = -0.22;
      this.keys = {};
      this.isRightDragging = false;
      this.lastMouse = { x: 0, y: 0 };
      this.mouseNorm = { x: 0.5, y: 0.5 };
      this.rightAimNdc = { x: 0, y: 0 };
      this.usingWebcamAim = false;
      this.lastWebcamAimTime = 0;

      // Mouse Time-Scrub drag support (hold E + move mouse left/right in Wind mode!)
      this.keyTimeScrubbing = false;
      this.lastScrubMouseX = 0;

      this._buildLeftHandHUD();
      this._selectElement('fire', true);
      this._initGestures();
      this._bindEvents();
      this._updateWeatherUI(window.MAGIC_WEATHERS[0]);

      this.clock = new THREE.Clock();
      this._animate();
    }

    get activeElement() {
      return this.elements.find((e) => e.id === this.activeElementId) || this.elements[0];
    }

    _getSpellMeta(el, actionType) {
      if (!el) return null;
      if (actionType === 'point') return el.pointSpell;
      if (actionType === 'palm') return el.palmSpell;
      if (actionType === 'fist') return el.fistSpell;
      return null;
    }

    _getCooldownLeft(elId, actionType) {
      if (this.noCdMode) return 0;
      const rec = this.cooldownEnds[`${elId}:${actionType}`];
      if (!rec) return 0;
      return Math.max(0, (rec.endMs - performance.now()) / 1000);
    }

    _startCooldown(elId, actionType, sec) {
      if (this.noCdMode || !sec || sec <= 0) return;
      const ms = sec * 1000;
      this.cooldownEnds[`${elId}:${actionType}`] = { endMs: performance.now() + ms, totalMs: ms };
    }

    toggleNoCdMode() {
      this.noCdMode = !this.noCdMode;
      if (this.noCdMode) this.cooldownEnds = {};
      document.getElementById('btn-nocd-toggle')?.classList.toggle('active', this.noCdMode);
      this._updateCooldownUI();
      this.showToast(this.noCdMode ? '∞ 无CD模式已开启' : '⏱ 技能CD模式已开启');
    }

    _buildLeftHandHUD() {
      const wheel = document.getElementById('left-hand-wheel');
      if (!wheel) return;
      // ONLY keep the ability character + glowing arcane orb frame (ZERO extra labels or numbers!)
      wheel.innerHTML = this.elements.map((el) => `
        <button class="lh-orb" data-el="${el.id}" style="--el-col:${el.cssColor}; --el-glow:${el.cssColor}88" aria-label="${el.name}">
          <span class="orb-core">${el.name}</span>
        </button>
      `).join('');

      wheel.querySelectorAll('.lh-orb').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.audio.init();
          this._selectElement(btn.dataset.el, false);
        });
      });
    }

    _selectElement(id, silent = false) {
      if (!this.elements.some((e) => e.id === id)) return;
      if (this.activeElementId === id && !silent) return;
      this.activeElementId = id;
      const el = this.activeElement;
      // Ensure Doctor Strange Time Dial closes immediately if switching away from Wind
      if (id !== 'nature' && this.world?.timeScrub) {
        this.world.timeScrub.dialActive = false;
      }

      document.querySelectorAll('.lh-orb').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.el === id);
      });
      const bar = document.getElementById('bottom-bar');
      if (bar) {
        bar.style.setProperty('--el-col', el.cssColor);
        bar.style.setProperty('--el-glow', `${el.cssColor}66`);
      }

      this.leftSigilMat.color.setHex(el.colorHex);
      this.fingerBeacon.material.color.setHex(el.colorHex);
      if (this.chargeCircle) this.chargeCircle.uniforms.uColor.value.setHex(el.colorHex);

      this._renderBottomDock();
      if (!silent) {
        this.audio?.playTimeDialOpen?.();
      }
    }

    _renderBottomDock() {
      const dock = document.getElementById('right-action-dock');
      if (!dock) return;
      const el = this.activeElement;
      const items = [
        { act: 'point', ico: '👆', meta: el.pointSpell },
        { act: 'palm',  ico: '🖐', meta: el.palmSpell  },
        { act: 'fist',  ico: '✊', meta: el.fistSpell  },
      ];

      dock.innerHTML = items.map((it) => `
        <button class="rad-pill" data-act="${it.act}" style="--el-col:${el.cssColor}; --el-glow:${el.cssColor}77">
          <div class="rp-fx-clip">
            <div class="rp-sheen"></div>
            <div class="rp-charge-fill"></div>
            <div class="rp-cd-fill"></div>
          </div>
          <span class="rp-k">${it.ico}</span>
          <span class="rp-name">${it.meta.name}</span>
          <span class="rp-cd" data-cd-act="${it.act}"></span>
        </button>
      `).join('');

      dock.querySelectorAll('.rad-pill').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.audio.init();
          const act = btn.dataset.act;
          this._triggerPillCastFX(act);
          if (act === 'fist' && this.activeElementId === 'nature') {
            if (this.world.getBrokenCount() > 0) {
              this.world.beginTimeScrub();
            }
            return;
          }
          this._executeAction(act, { x: 0, y: -0.08 });
        });
      });
      this._updateCooldownUI();
    }

    _triggerPillCastFX(actionType) {
      const pill = document.querySelector(`.rad-pill[data-act="${actionType}"]`);
      const bar = document.getElementById('bottom-bar');
      if (pill) {
        pill.classList.remove('casting');
        void pill.offsetWidth;
        pill.classList.add('casting');
        clearTimeout(pill._castTimer);
        pill._castTimer = setTimeout(() => pill.classList.remove('casting'), 640);
      }
      if (bar) {
        bar.classList.remove('cast-surge');
        void bar.offsetWidth;
        bar.classList.add('cast-surge');
        clearTimeout(this._dockSurgeTimer);
        this._dockSurgeTimer = setTimeout(() => bar.classList.remove('cast-surge'), 640);
      }
    }

    _updateCooldownUI() {
      ['point', 'palm', 'fist'].forEach((act) => {
        const badge = document.querySelector(`[data-cd-act="${act}"]`);
        const pill = document.querySelector(`.rad-pill[data-act="${act}"]`);
        if (!badge || !pill) return;
        const left = this._getCooldownLeft(this.activeElementId, act);
        const rec = this.cooldownEnds[`${this.activeElementId}:${act}`];
        if (left > 0.05 && rec) {
          badge.textContent = `${left.toFixed(1)}s`;
          pill.classList.add('on-cd');
          pill.style.setProperty('--cd-pct', `${Math.min(100, Math.round(((left * 1000) / rec.totalMs) * 100))}%`);
        } else {
          badge.textContent = '';
          pill.classList.remove('on-cd');
          pill.style.setProperty('--cd-pct', '0%');
        }
      });
    }

    _updateLoadProgress(done, total, msg) {
      const fill = document.getElementById('load-bar-fill');
      const txt = document.getElementById('load-status');
      const pct = Math.min(100, Math.round((done / Math.max(1, total)) * 100));
      if (fill) fill.style.width = `${pct}%`;
      if (txt) txt.textContent = msg || (pct >= 100 ? '浮空秘境已就绪' : `正在加载 ${pct}%`);
    }

    _buildRealmBar() {
      const bar = document.getElementById('realm-bar');
      const realms = window.MAGIC_REALMS || [];
      if (!bar || !realms.length) return;
      bar.innerHTML = realms.map((r, idx) => `
        <button class="realm-chip${idx === 0 ? ' active' : ''}" data-realm="${idx}" title="${r.name} · ${r.sub}">
          <span>${r.icon}</span>
          <span>${r.name}</span>
        </button>
      `).join('');
      bar.querySelectorAll('.realm-chip').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.audio.init();
          this.world.loadRealm(Number(btn.dataset.realm), false);
        });
      });
    }

    _updateWeatherUI(w) {
      const btn = document.getElementById('weather-chip');
      if (btn && w) {
        btn.textContent = w.icon;
        btn.title = `当前秘境：${w.name}（点击或按 T 切换）`;
      }
      const realms = window.MAGIC_REALMS || [];
      const activeIdx = realms.findIndex((r) => r.id === w?.id);
      document.querySelectorAll('.realm-chip').forEach((chip, i) => {
        chip.classList.toggle('active', i === activeIdx);
      });
    }

    _updateTrialHUD(info) {
      const hud = document.getElementById('trial-hud');
      if (!hud) return;
      hud.classList.toggle('active', Boolean(info.active));
      document.getElementById('btn-trial-toggle')?.classList.toggle('active', Boolean(info.active));
      if (!info.active) return;

      const waveEl = document.getElementById('th-wave');
      const tgtEl = document.getElementById('th-shrine');
      const scoreEl = document.getElementById('th-score');
      const comboEl = document.getElementById('th-combo');
      if (waveEl) waveEl.textContent = `⚔️ 第 ${info.wave}/${info.maxWaves} 波`;
      if (tgtEl) tgtEl.textContent = `🎯 灵核 ${info.alive}/${info.total}`;
      if (scoreEl) scoreEl.textContent = `✨ ${info.score}`;
      if (comboEl) comboEl.textContent = info.combo >= 2 ? `🔥 ${info.combo} 连击` : '';
    }

    _showTrialResult(res) {
      const ov = document.getElementById('result-overlay');
      if (!ov) return;
      document.getElementById('res-rank').textContent = res.rank;
      document.getElementById('res-title').textContent = res.title;
      document.getElementById('res-score').textContent = res.score;
      document.getElementById('res-combo').textContent = res.maxCombo;
      document.getElementById('res-react').textContent = res.reactions;
      document.getElementById('res-shrine').textContent = `${res.shrinePct}%`;
      ov.classList.add('active');
    }

    _updateTimeScrubHUD(info) {
      const hud = document.getElementById('time-scrub-hud');
      if (!hud) return;
      const shouldShow = Boolean(info.active || info.hasBroken);
      hud.classList.toggle('active', shouldShow);
      if (!shouldShow) return;
      const pct = Math.round((info.progress || 0) * 100);
      const arc = document.getElementById('ts-arc');
      const pctEl = document.getElementById('ts-pct');
      const dirEl = document.getElementById('ts-dir');
      const cntEl = document.getElementById('ts-count');
      const slider = document.getElementById('time-scrub-slider');
      if (arc) arc.style.strokeDashoffset = `${(163.36 * (1 - (info.progress || 0))).toFixed(1)}`;
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (slider && document.activeElement !== slider) slider.value = `${pct}`;
      if (dirEl) {
        dirEl.textContent = info.dir > 0.002
          ? '→ 时光正向重组中'
          : (info.dir < -0.002 ? '← 时光逆向碎裂中' : '⇄ 拖动滑块 / 风✊左右平移控时');
      }
      if (cntEl) cntEl.textContent = `已毁 ${info.broken} / ${info.total}`;
    }

    _triggerAnimeImpact(cssColor, durMs = 180) {
      const flash = document.getElementById('flash-overlay');
      const lines = document.getElementById('anime-speedlines');
      if (flash) {
        flash.style.background = `radial-gradient(circle, ${cssColor}, transparent 72%)`;
        flash.classList.add('active');
        setTimeout(() => flash.classList.remove('active'), durMs);
      }
      if (lines) {
        lines.classList.add('active');
        setTimeout(() => lines.classList.remove('active'), durMs + 140);
      }
    }

    showBanner(title, cssColor = '#ffe48a', sub = '') {
      const box = document.getElementById('spell-banner');
      const tEl = document.getElementById('sb-title');
      const sEl = document.getElementById('sb-sub');
      if (!box || !tEl) return;
      tEl.textContent = title;
      tEl.style.color = cssColor;
      tEl.style.textShadow = `0 0 22px ${cssColor}aa, 0 3px 12px rgba(0,0,0,0.9)`;
      if (sEl) sEl.textContent = sub;
      box.classList.remove('active');
      void box.offsetWidth;
      box.classList.add('active');
      clearTimeout(this._bannerTimer);
      this._bannerTimer = setTimeout(() => box.classList.remove('active'), 1900);
    }

    showToast(msg) {
      const el = document.getElementById('toast-msg');
      if (!el) return;
      el.textContent = msg;
      el.classList.add('visible');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => el.classList.remove('visible'), 2200);
    }

    // ==================== TWO-STAGE CHARGE -> CONFIRM CASTING ====================
    _beginManualCharge(action, source, ndc) {
      const meta = this._getSpellMeta(this.activeElement, action);
      if (!meta) return;
      const cdLeft = this._getCooldownLeft(this.activeElementId, action);
      if (cdLeft > 0.05) {
        this.showToast(`⏳ ${meta.name} 冷却中 (${cdLeft.toFixed(1)}s)`);
        return;
      }
      this.chargeState = {
        active: true,
        source,
        action,
        progress: 0,
        startMs: performance.now(),
        durationMs: action === 'palm' ? 540 : 340,
        ndc: { x: ndc.x, y: ndc.y },
      };
      this.audio?.playTimeDialOpen?.();
    }

    _releaseManualCharge(ndc) {
      if (!this.chargeState.active) return;
      const { action, progress } = this.chargeState;
      this.chargeState.active = false;
      this._syncChargeHUD(null, 0);
      if (progress >= 0.42) {
        this._executeAction(action, ndc || this.chargeState.ndc);
      } else {
        this.showToast('蓄势未满 · 长按蓄力后松手释放');
      }
    }

    _syncChargeHUD(action, progress) {
      const hud = document.getElementById('charge-ring-hud');
      const arc = document.getElementById('cr-arc');
      const hint = document.getElementById('cr-hint');
      const active = Boolean(action) && progress > 0.02;

      if (hud) {
        hud.classList.toggle('active', active);
        hud.classList.toggle('ready', progress >= 0.45);
        hud.style.setProperty('--el-col', this.activeElement.cssColor);
        hud.style.setProperty('--el-glow', `${this.activeElement.cssColor}aa`);
      }
      if (arc) {
        arc.style.strokeDashoffset = `${(188.5 * (1 - Math.min(1, progress))).toFixed(1)}`;
      }
      if (hint && active) {
        const meta = this._getSpellMeta(this.activeElement, action);
        hint.textContent = progress >= 0.45 ? `${meta?.name || '释法'} · 就绪` : `蓄势 ${Math.round(progress * 100)}%`;
      }
      // Mirror live charge progress right onto the matching bottom skill button!
      document.querySelectorAll('.rad-pill').forEach((p) => {
        const isChargingThis = active && p.dataset.act === action;
        p.classList.toggle('charging', isChargingThis);
        p.style.setProperty('--charge-pct', isChargingThis ? `${Math.round(Math.min(1, progress) * 100)}%` : '0%');
      });
      if (this.chargeCircle) {
        this.chargeCircle.mesh.visible = active;
        this.chargeCircle.uniforms.uCharge.value = active ? progress : 0;
        this.chargeCircle.uniforms.uColor.value.setHex(this.activeElement.colorHex);
      }
    }

    _executeAction(actionType, ndc) {
      const el = this.activeElement;
      const meta = this._getSpellMeta(el, actionType);
      if (!meta) return;

      // Global anti-overlap guard (450ms minimum gap so skills never stack/overlap accidentally!)
      const now = performance.now();
      if (now - this.lastGlobalCastMs < 450) return;

      const cdLeft = this._getCooldownLeft(el.id, actionType);
      if (cdLeft > 0.05) {
        this.showToast(`⏳ ${meta.name} 冷却中 (${cdLeft.toFixed(1)}s)`);
        return;
      }

      this.lastGlobalCastMs = now;
      const aim = this.world.raycastAim(this.camera, ndc || { x: 0, y: 0 });
      this.world.castSkill(el.id, actionType, aim.point, this.camera.position);
      this._triggerPillCastFX(actionType);
      this._startCooldown(el.id, actionType, meta.cd);
      this._updateCooldownUI();

      // Update Time Freeze overlay if Cosmos Fist toggled it
      document.getElementById('timefreeze-overlay')?.classList.toggle('active', Boolean(this.world.timeFrozen));
    }

    // ==================== WEBCAM DUAL-HAND GESTURES ====================
    _initGestures() {
      const video = document.getElementById('webcam-video');
      const overlay = document.getElementById('hand-overlay');
      const tag = document.getElementById('gesture-tag');
      const dot = document.getElementById('cam-dot');
      const title = document.getElementById('cam-title');
      if (!video || !overlay || !window.MagicGestureEngine) return;

      this.gestures = new window.MagicGestureEngine(video, overlay, {
        onStatus: (state, msg) => {
          if (dot) dot.className = `cam-dot ${state}`;
          if (title) title.textContent = state === 'live' ? '手势在线' : (state === 'loading' ? '加载中...' : '摄像头');
          document.getElementById('webcam-panel')?.classList.toggle('cam-off', state === 'off');
          document.getElementById('btn-cam-toggle')?.classList.toggle('active', state === 'live');
          if (msg && state !== 'live') this.showToast(msg);
        },
        onLabel: (txt) => { if (tag) tag.textContent = txt; },
        onHands: (hands) => {
          if (this.handsRig && this.handsRig.setWebcamHands) this.handsRig.setWebcamHands(hands);
        },
        onElementSelect: (elId) => {
          this.audio.init();
          this._selectElement(elId, false);
        },
        onRightAim: (ndc) => {
          this.rightAimNdc = ndc;
          this.usingWebcamAim = true;
          this.lastWebcamAimTime = performance.now();
        },
        onSelectMode: (active, steerX, steerY) => {
          this.selectMode = active;
          this.selectSteer.x = steerX || 0;
          this.selectSteer.y = steerY || 0;
        },
        onRightCharge: (action, progress, ndc) => {
          if (ndc) this.rightAimNdc = ndc;
          this._syncChargeHUD(action, progress);
        },
        onRightRelease: (action, ndc) => {
          this.audio.init();
          this._syncChargeHUD(null, 0);
          this._executeAction(action, ndc || this.rightAimNdc);
        },
        onRightFistStart: (ndc) => {
          this.audio.init();
          if (this.activeElementId === 'nature') {
            this._triggerPillCastFX('fist');
            this.world.beginTimeScrub();
            return;
          }
          // Fire element's unique Fist skill cleanly (zero accidental grab/skill overlap!)
          this._executeAction('fist', ndc);
        },
        onRightFistSlide: (dx) => {
          if (this.activeElementId === 'nature') {
            this.world.scrubTimeHorizontal(dx);
          }
        },
        onRightFistHold: (ndc) => {
          if (this.world.grabbedTarget) {
            const aim = this.world.raycastAim(this.camera, ndc || this.rightAimNdc);
            this.world.holdGrabbedTarget(aim.point);
          }
        },
        onRightFistRelease: (isThrow) => {
          if (this.world.timeScrub.active) {
            this.world.endTimeScrub();
          }
          if (this.world.grabbedTarget) {
            this.world.releaseGrabbedTarget(isThrow, this.camera);
            this.showToast(isThrow ? '💨 甩手抛掷！' : '🪶 稳重放下');
          }
        },
      });
    }

    async _toggleWebcam() {
      if (!this.gestures) return;
      if (this.gestures.active) {
        this.gestures.stop();
      } else {
        try {
          await this.gestures.start();
        } catch (err) {
          this.showToast(err?.message || '摄像头启动失败');
        }
      }
    }

    // ==================== INPUT & UI EVENTS ====================
    _bindEvents() {
      window.addEventListener('resize', () => {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
      });

      const enterScene = (startTrial = false, withCam = false) => {
        this.audio.init();
        this.inTitleScreen = false;
        document.getElementById('start-overlay')?.classList.add('hidden');
        document.getElementById('result-overlay')?.classList.remove('active');
        if (startTrial) this.world.startTrial();
        else this.world.stopTrial();
        if (withCam) this._toggleWebcam();
      };

      document.getElementById('btn-start-mouse')?.addEventListener('click', () => enterScene(false, false));
      document.getElementById('btn-start-trial')?.addEventListener('click', () => enterScene(true, false));
      document.getElementById('btn-start-cam')?.addEventListener('click', () => enterScene(false, true));
      document.getElementById('btn-retry-trial')?.addEventListener('click', () => enterScene(true, false));
      document.getElementById('btn-free-sandbox')?.addEventListener('click', () => enterScene(false, false));

      document.getElementById('btn-trial-toggle')?.addEventListener('click', () => {
        this.audio.init();
        if (this.world.trial.active) this.world.stopTrial();
        else this.world.startTrial();
      });
      document.getElementById('btn-nocd-toggle')?.addEventListener('click', () => this.toggleNoCdMode());
      document.getElementById('btn-cam-toggle')?.addEventListener('click', () => {
        this.audio.init();
        this._toggleWebcam();
      });
      document.getElementById('weather-chip')?.addEventListener('click', () => {
        this.audio.init();
        this.world.cycleWeather();
      });
      document.getElementById('btn-rewind-top')?.addEventListener('click', () => {
        this.audio.init();
        this.world.rewindAll();
        this.showBanner('↺ 时光全城复原', '#58ffba');
      });

      // Interactive continuous Time-Rewind slider (0% <-> 100% live scrubbing!)
      const scrubSlider = document.getElementById('time-scrub-slider');
      if (scrubSlider) {
        scrubSlider.addEventListener('mousedown', (e) => e.stopPropagation());
        scrubSlider.addEventListener('input', (e) => {
          e.stopPropagation();
          this.audio.init();
          const v = Number(scrubSlider.value) / 100;
          this.world.setTimeRewindProgress(v, false);
        });
        scrubSlider.addEventListener('change', (e) => {
          e.stopPropagation();
          const v = Number(scrubSlider.value) / 100;
          if (v >= 0.98) {
            this.world.commitFullRestoration();
            this.showBanner('↺ 试炼建筑 100% 复原', '#58ffba');
          } else if (v <= 0.02) {
            this.world.endTimeScrub();
          }
        });
      }

      // Keyboard controls
      window.addEventListener('keydown', (e) => {
        if (e.repeat) return;
        const k = e.key.toLowerCase();
        this.keys[k] = true;
        if (this.inTitleScreen) return;

        if (k === '1') this._selectElement('fire');
        else if (k === '2') this._selectElement('lightning');
        else if (k === '3') this._selectElement('ice');
        else if (k === '4') this._selectElement('cosmos');
        else if (k === '5') this._selectElement('nature');
        else if (k === 'u') this.toggleNoCdMode();
        else if (k === 'v') this._toggleWebcam();
        else if (k === 't') this.world.cycleWeather();
        else if (k === 'r') { this.world.rewindAll(); this.showBanner('↺ 时光全城复原', '#58ffba'); }
        else if (k === 'b') { if (this.world.trial.active) this.world.stopTrial(); else this.world.startTrial(); }
        else if (k === 'q') {
          this.audio.init();
          this._beginManualCharge('palm', 'key', this._mouseNdc());
        } else if (k === 'e') {
          this.audio.init();
          if (this.activeElementId === 'nature') {
            this.keyTimeScrubbing = true;
            this.lastScrubMouseX = this.mouseNorm.x;
            this.world.beginTimeScrub();
          } else {
            this._executeAction('fist', this._mouseNdc());
          }
        }
      });

      window.addEventListener('keyup', (e) => {
        const k = e.key.toLowerCase();
        this.keys[k] = false;
        if (k === 'q' && this.chargeState.active && this.chargeState.source === 'key') {
          this._releaseManualCharge(this._mouseNdc());
        }
        if (k === 'e') {
          if (this.keyTimeScrubbing) {
            this.keyTimeScrubbing = false;
            this.world.endTimeScrub();
          }
          if (this.world.grabbedTarget) {
            this.world.releaseGrabbedTarget(false, this.camera);
          }
        }
      });

      // Mouse controls (Left-hold = Two-Stage Charge -> Release, Right-drag = Orbit/Look, Wheel = Dolly)
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      this.canvas.addEventListener('mousedown', (e) => {
        if (this.inTitleScreen) return;
        this.audio.init();
        if (e.button === 2) {
          this.isRightDragging = true;
          this.lastMouse = { x: e.clientX, y: e.clientY };
        } else if (e.button === 0) {
          this._beginManualCharge('point', 'mouse', this._mouseNdc());
        }
      });

      window.addEventListener('mousemove', (e) => {
        this.mouseNorm.x = e.clientX / Math.max(1, window.innerWidth);
        this.mouseNorm.y = e.clientY / Math.max(1, window.innerHeight);

        if (this.isRightDragging) {
          const dx = e.clientX - this.lastMouse.x;
          const dy = e.clientY - this.lastMouse.y;
          this.lastMouse = { x: e.clientX, y: e.clientY };
          this.yaw -= dx * 0.0042;
          this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0036, -1.05, 0.85);
        }

        if (this.keyTimeScrubbing) {
          const dx = this.mouseNorm.x - this.lastScrubMouseX;
          this.lastScrubMouseX = this.mouseNorm.x;
          if (Math.abs(dx) > 0.001) this.world.scrubTimeHorizontal(dx);
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 2) this.isRightDragging = false;
        if (e.button === 0 && this.chargeState.active && this.chargeState.source === 'mouse') {
          this._releaseManualCharge(this._mouseNdc());
        }
      });

      this.canvas.addEventListener('wheel', (e) => {
        if (this.inTitleScreen) return;
        const fwd = new THREE.Vector3();
        this.camera.getWorldDirection(fwd);
        this.playerPos.addScaledVector(fwd, -Math.sign(e.deltaY) * 2.2);
        this.playerPos.y = Math.max(2.0, Math.min(48, this.playerPos.y));
      }, { passive: true });
    }

    _mouseNdc() {
      return {
        x: this.mouseNorm.x * 2 - 1,
        y: -(this.mouseNorm.y * 2 - 1),
      };
    }

    _updateTargetLockHUD(entity) {
      const hud = document.getElementById('target-lock-hud');
      if (!hud) return;
      const show = Boolean(entity && entity.alive && !this.inTitleScreen);
      hud.classList.toggle('active', show);
      hud.classList.toggle('holding', Boolean(this.world.grabbedTarget));
      if (!show) return;
      document.getElementById('tl-name').textContent = entity.name;
      document.getElementById('tl-hp-txt').textContent = `${entity.hp}/${entity.maxHp}`;
      document.getElementById('tl-hp-fill').style.width = `${Math.round((entity.hp / entity.maxHp) * 100)}%`;
    }

    _animate() {
      requestAnimationFrame(() => this._animate());
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const t = this.clock.elapsedTime;

      // 1) Camera Control (Cinematic Hero Orbit on Title Screen; Free Flight + ✌️ Steer when Playing)
      if (this.inTitleScreen) {
        const ang = Math.sin(t * 0.16) * 0.38;
        this.camera.position.set(Math.sin(ang) * 44, 15.5 + Math.sin(t * 0.4) * 0.9, -14 + Math.cos(ang) * 44);
        this.camera.lookAt(0, 8.2, -14);
      } else {
        if (this.selectMode) {
          this.yaw -= this.selectSteer.x * dt * 1.4;
          this.pitch = THREE.MathUtils.clamp(this.pitch - this.selectSteer.y * dt * 1.1, -1.05, 0.85);
        }

        const speed = (this.keys.shift ? 26 : 14) * dt;
        const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        if (this.keys.w || this.keys.arrowup) this.playerPos.addScaledVector(fwd, speed);
        if (this.keys.s || this.keys.arrowdown) this.playerPos.addScaledVector(fwd, -speed);
        if (this.keys.a || this.keys.arrowleft) this.playerPos.addScaledVector(right, -speed);
        if (this.keys.d || this.keys.arrowright) this.playerPos.addScaledVector(right, speed);
        if (this.keys[' ']) this.playerPos.y += speed * 0.9;
        if (this.keys.c || this.keys.control) this.playerPos.y -= speed * 0.9;
        this.playerPos.y = Math.max(2.0, Math.min(48, this.playerPos.y));

        const shake = this.world.shakeMag || 0;
        this.camera.position.set(
          this.playerPos.x + (Math.random() - 0.5) * shake * 0.65,
          this.playerPos.y + (Math.random() - 0.5) * shake * 0.65,
          this.playerPos.z
        );
        this.camera.rotation.order = 'YXZ';
        this.camera.rotation.y = this.yaw;
        this.camera.rotation.x = this.pitch;
      }

      // 2) Manual Charge Progress Update
      if (this.chargeState.active) {
        this.chargeState.progress = Math.min(1, (performance.now() - this.chargeState.startMs) / this.chargeState.durationMs);
        this._syncChargeHUD(this.chargeState.action, this.chargeState.progress);
      }

      // 3) Shadertoy Charge Circle & Left Sigil Animations
      if (this.chargeCircle && this.chargeCircle.mesh.visible) {
        this.chargeCircle.uniforms.uTime.value = t;
      }
      if (this.leftSigilMesh) {
        this.leftSigilMesh.visible = !this.inTitleScreen;
        this.leftSigilMesh.rotation.z = t * 0.9;
      }
      if (this.handsRig) {
        this.handsRig.group.visible = !this.inTitleScreen;
        if (this.handsRig.update && !this.inTitleScreen) {
          const isMoving = Boolean(this.keys.w || this.keys.a || this.keys.s || this.keys.d);
          this.handsRig.update(dt, t, {
            isMoving,
            isMouseDrawing: this.chargeState.active,
            mouseNorm: this.mouseNorm,
            portalState: this.chargeState.active ? 'CHARGING' : 'CLOSED',
            chargeProgress: this.chargeState.progress,
          });
          if (this.handsRig.castLight) {
            this.handsRig.castLight.intensity = Math.min(this.handsRig.castLight.intensity, 0.28);
          }
        }
      }

      // 4) Fast Analytical Aim & Beacon Update
      const useCam = this.usingWebcamAim && (performance.now() - this.lastWebcamAimTime < 1500);
      const aimNdc = useCam ? this.rightAimNdc : this._mouseNdc();
      if (!this.inTitleScreen) {
        const aim = this.world.raycastAim(this.camera, aimNdc);
        this.fingerBeacon.visible = true;
        this.fingerBeacon.position.lerp(aim.point, 0.38);
        this.hoverEntity = aim.entity;
        this._updateTargetLockHUD(this.world.grabbedTarget || this.hoverEntity);
        if (this.world.grabbedTarget && this.keys.e) {
          this.world.holdGrabbedTarget(aim.point);
        }
      } else {
        this.fingerBeacon.visible = false;
      }

      // 5) Refresh Cooldown Badges (~15Hz)
      if (Math.floor(t * 15) !== this._lastCdTick) {
        this._lastCdTick = Math.floor(t * 15);
        this._updateCooldownUI();
      }

      // 6) Step Real-Asset World & Render!
      this.world.update(dt, this.camera);
      this.renderer.render(this.world.scene, this.camera);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.__magicApp = new MagicWorldApp();
  });
})();
