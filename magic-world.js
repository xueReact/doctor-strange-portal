(function () {
  class MagicWorldApp {
    constructor() {
      this.canvas = document.getElementById('magic-canvas');
      this.audio = new window.MagicWorldAudio();
      this.elements = window.MAGIC_ELEMENTS || [];
      this.activeElementId = 'fire';

      // Skill Cooldown State & No-CD Mode Toggle
      this.noCdMode = false;
      this.cooldownEnds = {}; // key: `${elementId}:${action}` -> { endMs, totalMs }

      // Two-Stage Prime -> Confirm Release State (Shared by Webcam & Mouse/Keyboard!)
      this.chargeState = { active: false, source: null, action: null, progress: 0, startMs: 0, durationMs: 450, ndc: { x: 0, y: 0 } };

      // Peace-Sign Select & Camera Steer State
      this.selectMode = false;
      this.selectSteer = { x: 0, y: 0 };
      this.hoverEntity = null;

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.2));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 0.95;
      this.renderer.shadowMap.enabled = false;

      this.camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.08, 280);

      this.world = new window.MagicSanctumWorld(this.renderer, this.audio, {
        onWorldProgress: (done, total) => this._updateLoadProgress(done, total),
        onWeatherChange: (w) => {
          this._updateWeatherUI(w);
          this.showBanner(`${w.icon} ${w.name}`, '#ffe594');
        },
        onImpactFrame: (cssColor, durMs) => this._triggerAnimeImpact(cssColor, durMs),
        onTimeScrubUpdate: (info) => this._updateTimeScrubHUD(info),
        onWaveBanner: (title, sub, col) => this.showBanner(title, col, sub),
        onTrialHud: (info) => this._updateTrialHUD(info),
        onTrialComplete: (res) => this._showTrialResult(res),
      });

      this.handsRig = new window.FirstPersonHandsRig();
      // Refine skin tone & studio lights so sculpted hands look natural & dimensional (never chalky white!)
      if (this.handsRig.skinMat) {
        this.handsRig.skinMat.color.setHex(0xc89474);
        this.handsRig.skinMat.roughness = 0.66;
        if (this.handsRig.skinMat.envMapIntensity !== undefined) this.handsRig.skinMat.envMapIntensity = 0.45;
      }
      if (this.handsRig.keyLight) this.handsRig.keyLight.intensity = 0.28;
      if (this.handsRig.fillLight) this.handsRig.fillLight.intensity = 0.16;
      if (this.handsRig.castLight) this.handsRig.castLight.intensity = 0.12;
      this.camera.add(this.handsRig.group);
      this.world.scene.add(this.camera);

      // Shadertoy-Style Procedural GLSL Magic Circle floating in front of Right Palm while charging!
      this.chargeCircle = window.MagicVFXAtlas ? window.MagicVFXAtlas.createShadertoyChargeCircle() : null;
      if (this.chargeCircle) {
        this.chargeCircle.mesh.position.set(0.24, -0.06, -0.78);
        this.camera.add(this.chargeCircle.mesh);
      }
      this.inTitleScreen = true;

      this.leftSigilMat = new THREE.MeshBasicMaterial({
        map: this.world.elementMandalas.fire,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.leftSigilMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), this.leftSigilMat);
      this.leftSigilMesh.position.set(-0.46, -0.22, -0.82);
      this.camera.add(this.leftSigilMesh);

      if (this.world.timeDial?.group) {
        this.world.timeDial.group.position.set(0.28, -0.05, -0.92);
        this.camera.add(this.world.timeDial.group);
      }

      this.fingerBeacon = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.world.glowTexGold,
          color: 0xff6a22,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.fingerBeacon.scale.set(0.36, 0.36, 1);
      this.world.scene.add(this.fingerBeacon);

      this.playerPos = new THREE.Vector3(0, 2.35, 19.5);
      this.flyOffset = 0;
      this.yaw = 0;
      this.pitch = 0.03;
      this.keys = {};
      this.isMouseLooking = false;
      this.rightDragDist = 0;
      this.lastMouse = { x: 0, y: 0 };
      this.mouseNorm = { x: 0.5, y: 0.5 };
      this.rightAimNdc = { x: 0, y: 0 };
      this.usingWebcamAim = false;
      this.lastWebcamAimTime = 0;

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
      this.showToast(this.noCdMode ? '∞ 无CD模式已开启（无限释放）' : '⏱ 技能CD模式已开启（克制蓄势）');
    }

    _buildLeftHandHUD() {
      const fingerDock = document.getElementById('left-hand-wheel');
      if (!fingerDock) return;
      const shortGest = {
        fire: '弯拇指',
        lightning: '捏食指',
        ice: '捏中指',
        cosmos: '捏无名指',
        nature: '捏小指',
      };
      fingerDock.innerHTML = this.elements
        .map(
          (el) => `
          <button class="lh-orb" data-element="${el.id}" style="--el-col:${el.cssColor};--el-glow:${el.glowCss};" title="${el.name}（${el.finger} · 按键 ${el.key}）">
            <span class="orb-core">${el.short}</span>
            <span class="orb-key">${el.key}</span>
            <span class="orb-tag">${el.icon} ${shortGest[el.id] || ''}</span>
          </button>`
        )
        .join('');

      fingerDock.querySelectorAll('[data-element]').forEach((btn) => {
        btn.addEventListener('click', () => this._selectElement(btn.getAttribute('data-element'), false));
      });
    }

    _renderRightActionDock() {
      const dock = document.getElementById('right-action-dock');
      const bar = document.getElementById('bottom-bar');
      const chargeHud = document.getElementById('charge-ring-hud');
      const el = this.activeElement;
      if (!dock || !el) return;
      if (bar) {
        bar.style.setProperty('--el-col', el.cssColor);
        bar.style.setProperty('--el-glow', el.glowCss);
      }
      if (chargeHud) {
        chargeHud.style.setProperty('--el-col', el.cssColor);
        chargeHud.style.setProperty('--el-glow', el.glowCss);
      }

      const shortNames = {
        fire:      ['炎龙斩', '陨石雨', '业火抓取'],
        lightning: ['苍穹落雷', '万雷天牢', '雷锁抓取'],
        ice:       ['钻石星辰', '暴雪冰城', '寒霜抓取'],
        cosmos:    ['虚式黑洞', '万物浮空', '时间静止'],
        nature:    ['风神龙卷', '变换天气', '平移倒流'],
      };
      const names = shortNames[el.id] || ['神技', '领域', '秘法'];
      const metas = [el.pointSpell, el.palmSpell, el.fistSpell];
      const icons = ['👆', '🖐', '✊'];
      const acts = ['point', 'palm', 'fist'];
      const hints = [
        `长按左键蓄势释放 · CD ${metas[0].cd}s (${metas[0].sub})`,
        `长按 E 蓄势释放 · CD ${metas[1].cd}s (${metas[1].sub})`,
        `按 F / 握拳掌控 · CD ${metas[2].cd}s (${metas[2].sub})`,
      ];

      dock.innerHTML = acts
        .map((act, idx) => {
          const tier = metas[idx]?.tier || '';
          const tierBadge = tier && tier !== 'U' ? `<span class="rp-tier tier-${tier}">${tier}</span>` : '';
          return `
            <button class="rad-pill" data-right-act="${act}" title="${hints[idx]}">
              <span class="rp-k">${icons[idx]}</span>
              <span>${names[idx]}</span>
              ${tierBadge}
              <span class="rp-cd"></span>
            </button>`;
        })
        .join('');

      dock.querySelectorAll('[data-right-act]').forEach((btn) => {
        btn.addEventListener('click', () => this.triggerRightAction(btn.getAttribute('data-right-act'), { x: 0, y: 0 }));
      });
      this._updateCooldownUI();
    }

    _updateCooldownUI() {
      const dock = document.getElementById('right-action-dock');
      if (!dock) return;
      const now = performance.now();
      const elId = this.activeElementId;
      dock.querySelectorAll('.rad-pill').forEach((btn) => {
        const act = btn.getAttribute('data-right-act');
        const cdEl = btn.querySelector('.rp-cd');
        const rec = !this.noCdMode ? this.cooldownEnds[`${elId}:${act}`] : null;
        if (rec && rec.endMs > now) {
          const left = (rec.endMs - now) / 1000;
          const pct = Math.min(100, ((rec.endMs - now) / rec.totalMs) * 100);
          btn.classList.add('on-cd');
          btn.style.setProperty('--cd-pct', `${pct.toFixed(1)}%`);
          if (cdEl) cdEl.textContent = `${left.toFixed(1)}s`;
        } else {
          btn.classList.remove('on-cd');
          btn.style.setProperty('--cd-pct', '0%');
          if (cdEl) cdEl.textContent = '';
        }
      });
    }

    _updateChargeHUD(action, progress, readyThresh = 0.4) {
      const hud = document.getElementById('charge-ring-hud');
      const arc = document.getElementById('cr-arc');
      const hint = document.getElementById('cr-hint');
      if (!hud) return;

      if (!action || progress <= 0.01) {
        hud.classList.remove('active', 'ready');
        return;
      }
      const p = THREE.MathUtils.clamp(progress, 0, 1);
      const isReady = p >= readyThresh;
      hud.classList.add('active');
      hud.classList.toggle('ready', isReady);
      if (arc) {
        const circ = 2 * Math.PI * 30;
        arc.style.strokeDasharray = `${circ}`;
        arc.style.strokeDashoffset = `${circ * (1 - p)}`;
      }
      if (hint) {
        if (this.chargeState.source === 'webcam') {
          hint.textContent = action === 'palm'
            ? (isReady ? '💥 握拳 / 前推释放！' : `🖐 领域蓄势 ${Math.round(p * 100)}%`)
            : (isReady ? '⚡ 甩指 / 捏合释放！' : `👆 神技蓄势 ${Math.round(p * 100)}%`);
        } else {
          hint.textContent = isReady
            ? (action === 'palm' ? '💥 松开 E 释放领域！' : '⚡ 松开左键释放神技！')
            : `蓄势中 ${Math.round(p * 100)}%（右键取消）`;
        }
      }
    }

    _updateTargetHUD(entity, isHolding) {
      const hud = document.getElementById('target-lock-hud');
      if (!hud) return;
      if (!entity) {
        hud.classList.remove('active', 'holding');
        return;
      }
      hud.classList.add('active');
      hud.classList.toggle('holding', isHolding);
      const nameEl = document.getElementById('tl-name');
      const hpTxt = document.getElementById('tl-hp-txt');
      const hpFill = document.getElementById('tl-hp-fill');
      const actEl = document.getElementById('tl-act');
      const hp = Math.max(0, Math.round(entity.hp));
      const maxHp = Math.max(1, Math.round(entity.maxHp));
      if (nameEl) nameEl.textContent = `${isHolding ? '✋' : '🎯'} ${entity.label}`;
      if (hpTxt) hpTxt.textContent = `${hp}/${maxHp}`;
      if (hpFill) hpFill.style.width = `${Math.round((hp / maxHp) * 100)}%`;
      if (actEl) {
        actEl.textContent = isHolding
          ? '🪶 慢松 / 按G 稳重放下 · 💨 快甩 / 左键 抛掷'
          : (this.selectMode ? '✌️ 选定中 · ✊ 握拳 / 按F 抓起' : '✊ 握拳 / 按F 抓取');
      }
    }

    _cancelCharge() {
      if (!this.chargeState.active) return;
      this.chargeState.active = false;
      this.chargeState.action = null;
      this.chargeState.progress = 0;
      this.chargeState.source = null;
      this._updateChargeHUD(null, 0);
    }

    _selectElement(elId, silent = false) {
      if (this.activeElementId === elId && !silent) return;
      const el = this.elements.find((e) => e.id === elId);
      if (!el) return;
      this._cancelCharge();
      this.activeElementId = elId;

      if (this.world.elementMandalas[elId]) {
        this.leftSigilMat.map = this.world.elementMandalas[elId];
        this.leftSigilMat.needsUpdate = true;
      }
      this.leftSigilMesh.scale.setScalar(1.36);
      this.fingerBeacon.material.color.setHex(el.colorHex);
      this.world.fingerLight.color.setHex(el.colorHex);
      this.world.aimRingMat.color.setHex(el.colorHex);

      document.querySelectorAll('.lh-orb').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-element') === elId);
      });
      this._renderRightActionDock();

      if (!silent) {
        this.audio.init();
        this.audio.playTelekinesisGrab();
        this.showToast(`${el.icon} ${el.short}`);
      }
    }

    triggerRightAction(actionType, ndc = { x: 0, y: 0 }) {
      this.audio.init();
      const el = this.activeElement;
      const meta = this._getSpellMeta(el, actionType);

      // Exempt toggling OFF an active sustained state (Time Scrub / Telekinesis Throw / Time Freeze off) from CD check
      const isClosingActive =
        (actionType === 'fist' && el.id === 'nature' && this.world.timeScrubbing) ||
        (actionType === 'fist' && el.id === 'cosmos' && this.world.timeFrozen) ||
        (actionType === 'fist' && this.world.grabbedEntity);

      if (!isClosingActive) {
        const cdLeft = this._getCooldownLeft(el.id, actionType);
        if (cdLeft > 0.05) {
          this.showToast(`⏳ 冷却中 ${cdLeft.toFixed(1)}s（按 U 可开无CD）`);
          return false;
        }
      }

      const aim = this.world.raycastAim(this.camera, ndc.x, ndc.y);
      const camDir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
      const fingerPos = this.handsRig.getCastingTipWorld(this.camera, new THREE.Vector3());

      if (actionType === 'point') {
        if (el.id === 'fire') {
          this.world.castFireSlash(fingerPos, camDir);
          this.handsRig.triggerFlick();
        } else if (el.id === 'lightning') {
          this.world.castLightning(aim.point, aim.entity, true);
          this.handsRig.triggerSkillPose('repulsor', 0.65);
        } else if (el.id === 'ice') {
          this.world.castIceStorm(this.playerPos, camDir);
          this.handsRig.triggerSkillPose('shield', 0.9);
        } else if (el.id === 'cosmos') {
          this.world.castBlackHole(fingerPos, camDir);
          this.handsRig.triggerSkillPose('tiga', 1.1);
        } else if (el.id === 'nature') {
          this.world.castTornado(aim.point);
          this.handsRig.triggerFlick();
        }
        this._startCooldown(el.id, 'point', meta?.cd || 3.5);
        this.showBanner(`${el.icon} ${el.pointSpell.name}`, el.cssColor);
      } else if (actionType === 'palm') {
        if (el.id === 'fire') {
          this.world.castMeteorRain(aim.point);
          this.handsRig.triggerSkillPose('tiga', 1.2);
          this.showBanner(`☄️ ${el.palmSpell.name}`, el.cssColor);
        } else if (el.id === 'lightning') {
          this.world.castThunderDomain(aim.point);
          this.handsRig.triggerSkillPose('shield', 1.2);
          this.showBanner(`⚡ ${el.palmSpell.name}`, el.cssColor);
        } else if (el.id === 'ice') {
          this.world.castBlizzardDomain(this.playerPos);
          this.handsRig.triggerSkillPose('shield', 1.2);
          this.showBanner(`❄️ ${el.palmSpell.name}`, el.cssColor);
        } else if (el.id === 'cosmos') {
          const up = this.world.toggleAntiGravity(this.playerPos);
          this.handsRig.triggerSkillPose('shield', 1.2);
          this.showBanner(up ? '🌌 万象浮空' : '💥 重力砸落', el.cssColor);
        } else if (el.id === 'nature') {
          this.world.cycleWeather(1);
          this.handsRig.triggerFlick();
        }
        this._startCooldown(el.id, 'palm', meta?.cd || 7.5);
      } else if (actionType === 'fist') {
        if (el.id === 'cosmos') {
          const frozen = this.world.toggleTimeFreeze(this.camera);
          document.getElementById('timefreeze-overlay')?.classList.toggle('active', frozen);
          this.handsRig.triggerSkillPose('ok', 1.0);
          this.showBanner(frozen ? '⏳ 时间静止' : '▶ 时间恢复', '#42ffaa');
          if (!frozen) this._startCooldown(el.id, 'fist', meta?.cd || 5.0);
        } else if (el.id === 'nature') {
          if (this.world.timeScrubbing) {
            const res = this.world.endTimeScrub(this.playerPos);
            document.getElementById('timefreeze-overlay')?.classList.remove('active');
            this.showToast(`⏳ 复原锁定 ${Math.round((res?.finalP || 0) * 100)}%`);
            this._startCooldown(el.id, 'fist', meta?.cd || 2.0);
          } else {
            this.world.beginTimeScrub(this.playerPos);
            document.getElementById('timefreeze-overlay')?.classList.add('active');
            this.handsRig.triggerFistClose();
            this.showBanner('⏳ 时光平移轮盘', '#42ffaa');
          }
        } else {
          if (this.world.grabbedEntity) {
            this.world.releaseTelekinesis(camDir);
            this.showToast(`${el.icon} 念力甩飞！`);
            this._startCooldown(el.id, 'fist', meta?.cd || 1.2);
          } else {
            const targetEnt = aim.entity || this.hoverEntity;
            if (targetEnt && targetEnt.state !== 'shattered') {
              this.world.startTelekinesis(targetEnt, aim.point, el.colorHex);
              this.showBanner(`${el.icon} 锁定「${targetEnt.label}」`, el.cssColor);
            } else {
              this.showToast('先用 ✌️ 转向或准星对准物体，再握拳 / 按 F 抓取');
              return false;
            }
          }
        }
      }
      this._updateCooldownUI();
      return true;
    }

    _initGestures() {
      const video = document.getElementById('webcam-video');
      const overlay = document.getElementById('hand-overlay');
      const camPanel = document.getElementById('webcam-panel');
      const camDot = document.getElementById('cam-dot');
      const camTitle = document.getElementById('cam-title');
      const gestTag = document.getElementById('gesture-tag');

      this.gestureEngine = new window.MagicGestureEngine(video, overlay, {
        onStatus: (st, msg) => {
          camDot.className = 'cam-dot ' + (st === 'live' ? 'live' : st === 'loading' ? 'loading' : '');
          camTitle.textContent = st === 'live' ? '双手魔法追踪中' : st === 'loading' ? '启动中...' : '摄像头';
          camPanel.classList.toggle('cam-off', st === 'off');
          document.getElementById('btn-cam-toggle')?.classList.toggle('active', st === 'live');
          this.showToast(msg);
        },
        onLabel: (txt) => { gestTag.textContent = txt; },
        onHands: (handsTyped) => { this.handsRig.setWebcamHands(handsTyped); },
        onElementSelect: (elId) => { this._selectElement(elId, false); },
        onRightAim: (ndc) => {
          this.rightAimNdc.x = THREE.MathUtils.clamp(ndc.x, -0.85, 0.85);
          this.rightAimNdc.y = THREE.MathUtils.clamp(ndc.y, -0.75, 0.75);
          this.usingWebcamAim = true;
          this.lastWebcamAimTime = performance.now();
        },
        onSelectMode: (active, steerX, steerY) => {
          this.selectMode = active;
          this.selectSteer.x = steerX || 0;
          this.selectSteer.y = steerY || 0;
          document.getElementById('reticle')?.classList.toggle('selecting', active);
        },
        onRightCharge: (action, progress, ndc) => {
          if (!action) {
            if (this.chargeState.source === 'webcam') this._cancelCharge();
            return;
          }
          // Do not charge visually if skill is still on CD!
          if (this._getCooldownLeft(this.activeElementId, action) > 0.05) {
            this._updateChargeHUD(null, 0);
            return;
          }
          this.chargeState.active = true;
          this.chargeState.source = 'webcam';
          this.chargeState.action = action;
          this.chargeState.progress = progress;
          if (ndc) this.chargeState.ndc = ndc;
          this._updateChargeHUD(action, progress, action === 'palm' ? 0.55 : 0.45);
        },
        onRightRelease: (actionType, ndc) => {
          this._cancelCharge();
          this.triggerRightAction(actionType, ndc);
        },
        onRightFistStart: (ndc) => {
          this.triggerRightAction('fist', ndc);
        },
        onRightFistSlide: (deltaX) => {
          if (this.world.timeScrubbing) {
            this.world.scrubTimeBySlide(deltaX);
          }
        },
        onRightFistHold: (ndc) => {
          this.rightAimNdc.x = THREE.MathUtils.clamp(ndc.x, -0.85, 0.85);
          this.rightAimNdc.y = THREE.MathUtils.clamp(ndc.y, -0.75, 0.75);
          // Subtle edge steering while holding an object so you can carry it anywhere!
          if (this.world.grabbedEntity && Math.abs(ndc.x) > 0.42) {
            this.yaw -= (ndc.x - Math.sign(ndc.x) * 0.42) * 0.032;
          }
        },
        onRightFistRelease: (isThrow) => {
          if (this.world.timeScrubbing) {
            const res = this.world.endTimeScrub(this.playerPos);
            document.getElementById('timefreeze-overlay')?.classList.remove('active');
            this.showToast(`⏳ 复原锁定 ${Math.round((res?.finalP || 0) * 100)}%`);
            this._startCooldown('nature', 'fist', 2.0);
          } else if (this.world.grabbedEntity) {
            if (isThrow) {
              const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
              this.world.releaseTelekinesis(fwd);
              this.showToast('💨 念力甩飞！');
            } else {
              const placed = this.world.placeTelekinesisGently();
              if (placed) this.showToast(`🪶 已稳重放下「${placed.label}」`);
            }
            this._startCooldown(this.activeElementId, 'fist', 1.2);
          }
        },
      });
    }

    async toggleCamera(forceOn = false) {
      this.audio.init();
      if (this.gestureEngine.active && !forceOn) { this.gestureEngine.stop(); return; }
      if (this.gestureEngine.active) return;
      try {
        await this.gestureEngine.start();
      } catch (err) {
        const msg = err?.message || '摄像头启动失败，可继续用键鼠施法';
        document.getElementById('cam-title').textContent = '摄像头未就绪（按 V 重试）';
        document.getElementById('gesture-tag').textContent = msg;
        this.showToast(`⚠ ${msg}`);
      }
    }

    _updateWeatherUI(w) {
      const chip = document.getElementById('weather-chip');
      if (chip) {
        chip.textContent = w.icon;
        chip.title = `${w.name}（点击或按 T 切换）`;
      }
    }

    _updateTimeScrubHUD(info) {
      const hud = document.getElementById('time-scrub-hud');
      if (!hud) return;
      hud.classList.toggle('active', Boolean(info.active));
      if (!info.active) return;

      const pct = Math.round((info.progress || 0) * 100);
      const pctEl = document.getElementById('ts-pct');
      const dirEl = document.getElementById('ts-dir');
      const cntEl = document.getElementById('ts-count');
      const arcEl = document.getElementById('ts-arc');
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (dirEl) {
        if (info.dir > 0) {
          dirEl.textContent = '→ 向右平移 · 复原递增';
          dirEl.className = 'ts-dir cw';
        } else if (info.dir < 0) {
          dirEl.textContent = '← 向左平移 · 退回废墟';
          dirEl.className = 'ts-dir ccw';
        } else {
          dirEl.textContent = '⇄ 缓慢左右平移 / 滚轮微调';
          dirEl.className = 'ts-dir';
        }
      }
      if (cntEl) {
        cntEl.textContent = info.total > 0 ? `已复原 ${info.restored} / ${info.total}` : '圣域完好';
      }
      if (arcEl) {
        const circ = 2 * Math.PI * 26;
        arcEl.style.strokeDasharray = `${circ}`;
        arcEl.style.strokeDashoffset = `${circ * (1 - (info.progress || 0))}`;
      }
    }

    _triggerAnimeImpact(cssColor, durMs = 75) {
      const flash = document.getElementById('flash-overlay');
      const lines = document.getElementById('anime-speedlines');
      if (flash) {
        flash.style.background = `radial-gradient(circle, #ffffff 0%, ${cssColor} 48%, rgba(0,0,0,0) 100%)`;
        flash.style.opacity = '0.88';
        clearTimeout(this._flashTimer);
        this._flashTimer = setTimeout(() => { flash.style.opacity = '0'; }, durMs);
      }
      if (lines) {
        lines.style.opacity = '0.82';
        clearTimeout(this._linesTimer);
        this._linesTimer = setTimeout(() => { lines.style.opacity = '0'; }, durMs + 220);
      }
    }

    _updateLoadProgress(done, total) {
      const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 100;
      const fill = document.getElementById('load-bar-fill');
      const txt = document.getElementById('load-status');
      if (fill) fill.style.width = `${Math.max(18, pct)}%`;
      if (txt) txt.textContent = pct >= 100 ? '✨ 提瓦特圣域构建完毕 · 随时可入境' : `正在加载圣域模型 ${pct}%...`;
    }

    _updateTrialHUD(info) {
      const hud = document.getElementById('trial-hud');
      const btn = document.getElementById('btn-trial-toggle');
      if (btn) btn.classList.toggle('active', Boolean(info.active));
      if (!hud) return;
      hud.classList.toggle('active', Boolean(info.active));
      if (!info.active) return;

      const waveEl = document.getElementById('th-wave');
      const shrineEl = document.getElementById('th-shrine');
      const scoreEl = document.getElementById('th-score');
      const comboEl = document.getElementById('th-combo');
      if (waveEl) waveEl.textContent = `⚔️ 第 ${info.wave}/${info.totalWaves} 波 · 剩 ${info.alive}`;
      if (shrineEl) shrineEl.textContent = `🛡 神庙 ${info.shrineHp}%`;
      if (scoreEl) scoreEl.textContent = `✨ ${info.score}`;
      if (comboEl) comboEl.textContent = info.combo >= 2 ? `🔥 ×${info.combo}` : '';

      const bossHud = document.getElementById('boss-hud');
      if (bossHud) {
        bossHud.classList.toggle('active', Boolean(info.boss));
        if (info.boss) {
          document.getElementById('bh-name').textContent = `👑 ${info.boss.name}`;
          document.getElementById('bh-hp').textContent = `${info.boss.hp}/${info.boss.maxHp}`;
          document.getElementById('bh-fill').style.width = `${Math.round((info.boss.hp / info.boss.maxHp) * 100)}%`;
        }
      }
    }

    _showTrialResult(res) {
      const ov = document.getElementById('result-overlay');
      if (!ov) return;
      document.getElementById('res-rank').textContent = res.rank;
      document.getElementById('res-title').textContent = res.victory ? '圣域守护成功！' : '神庙防线失守';
      document.getElementById('res-score').textContent = res.score;
      document.getElementById('res-combo').textContent = `×${res.maxCombo}`;
      document.getElementById('res-react').textContent = `${res.reactions} 次`;
      document.getElementById('res-shrine').textContent = `${res.shrineHp}%`;
      ov.classList.add('active');
    }

    toggleTrialMode() {
      if (!this.world.trial) return;
      document.getElementById('result-overlay')?.classList.remove('active');
      if (this.world.trial.active) {
        this.world.trial.stop();
        this.showToast('🌍 已切换为自由沙盒模式');
      } else {
        this.world.trial.start();
        this.showToast('⚔️ 圣域试炼开始！利用元素反应击退深渊魔物');
      }
    }

    showBanner(title, accentCss = '#ffd57a', sub = '') {
      const el = document.getElementById('spell-banner');
      if (!el) return;
      const tEl = document.getElementById('sb-title');
      const sEl = document.getElementById('sb-sub');
      tEl.textContent = title;
      tEl.style.textShadow = `0 0 28px ${accentCss}, 0 4px 18px rgba(0,0,0,0.92)`;
      if (sEl) sEl.textContent = sub || '';
      el.classList.add('active');
      clearTimeout(this._bannerTimer);
      this._bannerTimer = setTimeout(() => el.classList.remove('active'), sub ? 2100 : 1350);
    }

    showToast(msg) {
      const el = document.getElementById('toast-msg');
      if (!el || !msg) return;
      el.textContent = msg;
      el.classList.add('visible');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => el.classList.remove('visible'), 2300);
    }

    _bindEvents() {
      window.addEventListener('resize', () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.2));
        this.renderer.setSize(w, h);
      });

      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      // Gentle Damped Mouse Wheel Scrubbing when Wind Time-Dial is active (±3.5% per notch!)
      this.canvas.addEventListener(
        'wheel',
        (e) => {
          if (!this.world.timeScrubbing) return;
          e.preventDefault();
          this.world.scrubTimeByDelta(-Math.sign(e.deltaY) * 0.035);
        },
        { passive: false }
      );

      this.canvas.addEventListener('pointerdown', (e) => {
        this.audio.init();
        this.lastMouse = { x: e.clientX, y: e.clientY };
        if (e.button === 2) {
          // Right click cancels charging if priming; otherwise starts camera look (and tap places gently if holding!)
          if (this.chargeState.active) {
            this._cancelCharge();
            this.showToast('已取消蓄势');
            return;
          }
          this.isMouseLooking = true;
          this.rightDragDist = 0;
          return;
        }
        if (e.button === 0) {
          const ndc = { x: (e.clientX / window.innerWidth) * 2 - 1, y: -(e.clientY / window.innerHeight) * 2 + 1 };
          if (this.world.grabbedEntity) {
            const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
            this.world.releaseTelekinesis(fwd);
            this.showToast('💨 念力甩飞！');
            return;
          }
          // Two-stage Mouse Charge: Hold Left Mouse to Prime -> Release to Confirm!
          const cdLeft = this._getCooldownLeft(this.activeElementId, 'point');
          if (cdLeft > 0.05) {
            this.showToast(`⏳ 冷却中 ${cdLeft.toFixed(1)}s（按 U 可开无CD）`);
            return;
          }
          this.chargeState = {
            active: true,
            source: 'mouse',
            action: 'point',
            progress: 0.02,
            startMs: performance.now(),
            durationMs: 420,
            ndc,
          };
        }
      });

      window.addEventListener('pointermove', (e) => {
        const dx = e.clientX - this.lastMouse.x;
        const dy = e.clientY - this.lastMouse.y;
        this.lastMouse = { x: e.clientX, y: e.clientY };
        this.mouseNorm.x = e.clientX / window.innerWidth;
        this.mouseNorm.y = e.clientY / window.innerHeight;
        if (this.chargeState.active && this.chargeState.source === 'mouse') {
          this.chargeState.ndc = { x: this.mouseNorm.x * 2 - 1, y: -(this.mouseNorm.y * 2 - 1) };
        }
        if (this.world.timeScrubbing && !this.isMouseLooking && Math.abs(dx) > 0) {
          // Steady, low-sensitivity horizontal mouse slide (matches weighted fist slide!)
          this.world.scrubTimeBySlide(dx * 0.00075);
        }
        if (this.isMouseLooking) {
          this.rightDragDist += Math.hypot(dx, dy);
          this.yaw -= dx * 0.0045;
          this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0038, -0.85, 0.85);
        }
      });

      window.addEventListener('pointerup', (e) => {
        if (e.button === 2) {
          // Quick Right-Click tap while holding an object -> Gently Place upright on terrain!
          if (this.isMouseLooking && this.rightDragDist < 6 && this.world.grabbedEntity) {
            const placed = this.world.placeTelekinesisGently();
            if (placed) this.showToast(`🪶 已稳重放下「${placed.label}」`);
          }
          this.isMouseLooking = false;
          return;
        }
        if (e.button === 0 && this.chargeState.active && this.chargeState.source === 'mouse') {
          const p = this.chargeState.progress;
          const ndc = this.chargeState.ndc;
          this._cancelCharge();
          if (p >= 0.30 || this.noCdMode) {
            this.triggerRightAction('point', ndc);
          } else {
            this.showToast('长按左键蓄势后再松开释放');
          }
        }
      });

      window.addEventListener('keydown', (e) => {
        if (e.repeat) return;
        const c = e.code;
        this.keys[c] = true;
        if (c === 'Digit1') this._selectElement('fire', false);
        else if (c === 'Digit2') this._selectElement('lightning', false);
        else if (c === 'Digit3') this._selectElement('ice', false);
        else if (c === 'Digit4') this._selectElement('cosmos', false);
        else if (c === 'Digit5') this._selectElement('nature', false);
        else if (c === 'KeyE') {
          // Hold E to Prime Ultimate -> Release E to Detonate!
          const cdLeft = this._getCooldownLeft(this.activeElementId, 'palm');
          if (cdLeft > 0.05) {
            this.showToast(`⏳ 领域冷却中 ${cdLeft.toFixed(1)}s（按 U 可开无CD）`);
            return;
          }
          this.chargeState = {
            active: true,
            source: 'key',
            action: 'palm',
            progress: 0.02,
            startMs: performance.now(),
            durationMs: 560,
            ndc: { x: 0, y: 0 },
          };
        } else if (c === 'KeyF') this.triggerRightAction('fist', { x: 0, y: 0 });
        else if (c === 'KeyG' && this.world.grabbedEntity) {
          const placed = this.world.placeTelekinesisGently();
          if (placed) this.showToast(`🪶 已稳重放下「${placed.label}」`);
        } else if (c === 'KeyU') this.toggleNoCdMode();
        else if (c === 'KeyB') this.toggleTrialMode();
        else if (c === 'Escape') {
          if (this.chargeState.active) this._cancelCharge();
          if (this.world.timeScrubbing) {
            this.world.endTimeScrub(this.playerPos);
            document.getElementById('timefreeze-overlay')?.classList.remove('active');
          }
        } else if (c === 'KeyT') this.world.cycleWeather(1);
        else if (c === 'KeyR') {
          this.world.castTimeRewind(this.playerPos);
          document.getElementById('timefreeze-overlay')?.classList.remove('active');
          this.showBanner('🔄 万物复苏', '#42ffaa');
        } else if (c === 'KeyV') this.toggleCamera(false);
        else if (c === 'KeyM') {
          this.audio.setMuted(!this.audio.muted);
          this.showToast(this.audio.muted ? '🔇 静音' : '🔊 音效开启');
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
        if (e.code === 'KeyE' && this.chargeState.active && this.chargeState.source === 'key') {
          const p = this.chargeState.progress;
          this._cancelCharge();
          if (p >= 0.35 || this.noCdMode) {
            this.triggerRightAction('palm', { x: 0, y: 0 });
          } else {
            this.showToast('长按 E 蓄势后再松开释放领域');
          }
        }
      });

      const enterWorld = (startTrial = false) => {
        this.audio.init();
        this.inTitleScreen = false;
        this.yaw = 0;
        this.pitch = 0.03;
        document.getElementById('start-overlay')?.classList.add('hidden');
        document.getElementById('result-overlay')?.classList.remove('active');
        if (startTrial) this.world.trial?.start();
      };

      document.getElementById('btn-start-trial')?.addEventListener('click', () => enterWorld(true));
      document.getElementById('btn-start-mouse')?.addEventListener('click', () => enterWorld(false));
      document.getElementById('btn-start-cam')?.addEventListener('click', async () => {
        enterWorld(true);
        await this.toggleCamera(true);
      });
      document.getElementById('btn-retry-trial')?.addEventListener('click', () => {
        document.getElementById('result-overlay')?.classList.remove('active');
        this.world.castTimeRewind(this.playerPos);
        setTimeout(() => this.world.trial?.start(), 500);
      });
      document.getElementById('btn-free-sandbox')?.addEventListener('click', () => {
        document.getElementById('result-overlay')?.classList.remove('active');
        this.world.trial?.stop();
      });
      document.getElementById('btn-trial-toggle')?.addEventListener('click', () => this.toggleTrialMode());
      document.getElementById('btn-nocd-toggle')?.addEventListener('click', () => this.toggleNoCdMode());
      document.getElementById('weather-chip')?.addEventListener('click', () => this.world.cycleWeather(1));
      document.getElementById('btn-cam-toggle')?.addEventListener('click', () => this.toggleCamera(false));
      document.getElementById('btn-rewind-top')?.addEventListener('click', () => {
        this.world.castTimeRewind(this.playerPos);
        document.getElementById('timefreeze-overlay')?.classList.remove('active');
        this.showBanner('🔄 万物复苏', '#42ffaa');
      });
    }

    _animate() {
      requestAnimationFrame(() => this._animate());
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      // Update Mouse/Keyboard Two-Stage Charge Progress
      if (this.chargeState.active && (this.chargeState.source === 'mouse' || this.chargeState.source === 'key')) {
        const p = Math.min(1, (performance.now() - this.chargeState.startMs) / this.chargeState.durationMs);
        this.chargeState.progress = p;
        const thresh = this.chargeState.action === 'palm' ? 0.35 : 0.30;
        this._updateChargeHUD(this.chargeState.action, p, thresh);
      }

      // Live Cooldown Bar & Countdown Tick
      this._updateCooldownUI();

      // Peace-Sign (✌️) Smooth Camera Steering + Keyboard Look
      if (this.selectMode) {
        this.yaw -= this.selectSteer.x * 1.15 * dt;
        this.pitch = THREE.MathUtils.clamp(this.pitch - this.selectSteer.y * 0.85 * dt, -0.75, 0.75);
      }
      if (this.keys['KeyQ'] || this.keys['ArrowLeft']) this.yaw += 1.65 * dt;
      if (this.keys['ArrowRight']) this.yaw -= 1.65 * dt;

      const speed = 9.8 * dt;
      const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const rgt = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      let isMoving = false;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) { this.playerPos.addScaledVector(fwd, speed); isMoving = true; }
      if (this.keys['KeyS'] || this.keys['ArrowDown']) { this.playerPos.addScaledVector(fwd, -speed); isMoving = true; }
      if (this.keys['KeyA']) { this.playerPos.addScaledVector(rgt, -speed); isMoving = true; }
      if (this.keys['KeyD']) { this.playerPos.addScaledVector(rgt, speed); isMoving = true; }
      if (this.keys['Space']) this.flyOffset = Math.min(34, this.flyOffset + 8.5 * dt);
      if (this.keys['ShiftLeft'] || this.keys['ShiftRight']) this.flyOffset = Math.max(0, this.flyOffset - 8.5 * dt);

      this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -56, 56);
      this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -56, 56);
      const groundY = window.MagicLandscape ? Math.max(-0.1, window.MagicLandscape.getTerrainHeight(this.playerPos.x, this.playerPos.z)) : 0;
      const targetEyeY = groundY + 2.25 + this.flyOffset;
      this.playerPos.y += (targetEyeY - this.playerPos.y) * Math.min(1, dt * 10);

      const desiredFov = THREE.MathUtils.clamp(65 + this.world.fovPunch - (this.chargeState.active ? this.chargeState.progress * 3.5 : 0), 50, 82);
      if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
        this.camera.fov += (desiredFov - this.camera.fov) * Math.min(1, dt * 12);
        this.camera.updateProjectionMatrix();
      }

      // Subtle scenic camera sway while viewing the Title Overlay
      if (this.inTitleScreen) {
        this.yaw = Math.sin(elapsed * 0.22) * 0.16;
        this.pitch = 0.04 + Math.sin(elapsed * 0.35) * 0.02;
      }

      const sh = Math.min(2.8, this.world.shakeIntensity * this.world.shakeIntensity);
      const sx = sh > 0.01 ? (Math.random() - 0.5) * 0.26 * sh : 0;
      const sy = sh > 0.01 ? (Math.random() - 0.5) * 0.26 * sh : 0;

      this.camera.position.set(this.playerPos.x + sx, this.playerPos.y + sy, this.playerPos.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = this.pitch;
      this.camera.updateMatrixWorld(true);

      this.handsRig.update(dt, elapsed, {
        isMoving,
        isMouseDrawing: Boolean(this.world.grabbedEntity) || this.chargeState.active,
        mouseNorm: this.mouseNorm,
        portalState: 'CLOSED',
        chargeProgress: this.chargeState.active ? this.chargeState.progress : 0,
      });

      this.leftSigilMesh.rotation.z = elapsed * (this.chargeState.active ? 3.2 : 1.45);
      const curSigSc = this.leftSigilMesh.scale.x;
      this.leftSigilMesh.scale.setScalar(curSigSc + (1.0 - curSigSc) * Math.min(1, dt * 8));

      const fingerPos = this.handsRig.getCastingTipWorld(this.camera, new THREE.Vector3());
      this.fingerBeacon.position.copy(fingerPos);
      // Fingertip energy orb swells intensely while charging a spell!
      const chargeBoost = this.chargeState.active ? 0.35 + this.chargeState.progress * 0.85 : 0;
      this.fingerBeacon.scale.setScalar(0.32 + chargeBoost + Math.sin(elapsed * (this.chargeState.active ? 22 : 10)) * 0.07);
      this.world.fingerLight.position.copy(fingerPos);
      this.world.fingerLight.intensity = 0.42 + chargeBoost * 2.2;

      // Animate Shadertoy GLSL Charge Circle in front of right palm!
      if (this.chargeCircle) {
        const ch = this.chargeState.active ? this.chargeState.progress : 0;
        this.chargeCircle.mesh.visible = ch > 0.01;
        if (ch > 0.01) {
          this.chargeCircle.uniforms.uTime.value = elapsed;
          this.chargeCircle.uniforms.uCharge.value = ch;
          this.chargeCircle.uniforms.uColor.value.setHex(this.activeElement.colorHex);
          this.chargeCircle.mesh.scale.setScalar(0.55 + ch * 0.82);
        }
      }

      const camActive = this.usingWebcamAim && performance.now() - this.lastWebcamAimTime < 900;
      const aimNdc = camActive ? this.rightAimNdc : { x: this.mouseNorm.x * 2 - 1, y: -(this.mouseNorm.y * 2 - 1) };

      if (this.world.grabbedEntity) {
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(aimNdc.x, aimNdc.y), this.camera);
        const holdPt = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, 15);
        this.world.updateTelekinesis(fingerPos, holdPt, dt);
        this.world.aimRing.visible = false;
        this._updateTargetHUD(this.world.grabbedEntity, true);
      } else {
        const hover = this.world.raycastAim(this.camera, 0, 0);
        this.hoverEntity = hover.entity || null;
        const ret = document.getElementById('reticle');
        if (hover.enemy) {
          this.world.aimRing.visible = false;
          if (ret) ret.classList.add('locked');
          const auraTag = hover.enemy.aura === 'cryo' ? '❄️冰附着' : hover.enemy.aura === 'pyro' ? '🔥火附着' : hover.enemy.aura === 'electro' ? '⚡雷附着' : '深渊目标';
          this._updateTargetHUD({ label: `${hover.enemy.label} · ${auraTag}`, hp: hover.enemy.hp, maxHp: hover.enemy.maxHp }, false);
        } else if (hover.entity) {
          this.world.aimRing.visible = true;
          const hx = hover.entity.group.position.x;
          const hz = hover.entity.group.position.z;
          const hy = window.MagicLandscape ? window.MagicLandscape.getTerrainHeight(hx, hz) : 0;
          this.world.aimRing.position.set(hx, hy + 0.16, hz);
          this.world.aimRing.scale.setScalar(Math.max(1.1, hover.entity.radius * 0.95));
          this.world.aimRing.rotation.z = elapsed * 1.8;
          if (ret) ret.classList.add('locked');
          // Show crisp durability / target lock pill when damaged, in Select Mode, or aiming close!
          const showLock = this.selectMode || hover.entity.hp < hover.entity.maxHp || hover.distance < 38;
          this._updateTargetHUD(showLock ? hover.entity : null, false);
        } else {
          this.world.aimRing.visible = false;
          if (ret) ret.classList.remove('locked');
          this._updateTargetHUD(null, false);
        }
      }

      this.world.update(dt, elapsed, this.camera);
      this.world.combatText?.update(dt, this.camera);
      this.renderer.render(this.world.scene, this.camera);
    }
  }

  function bootMagicWorld() {
    if (!window.magicWorldApp) {
      window.magicWorldApp = new MagicWorldApp();
    }
  }
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', bootMagicWorld);
  } else {
    bootMagicWorld();
  }
})();
