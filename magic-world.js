(function () {
  class MagicWorldApp {
    constructor() {
      this.canvas = document.getElementById('magic-canvas');
      this.audio = new window.MagicWorldAudio();
      this.elements = window.MAGIC_ELEMENTS || [];
      this.activeElementId = 'fire';

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 0.95;
      this.renderer.shadowMap.enabled = false;

      this.camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.08, 280);

      this.world = new window.MagicSanctumWorld(this.renderer, this.audio, {
        onWeatherChange: (w) => {
          this._updateWeatherUI(w);
          this.showBanner(`${w.icon} ${w.name}`, '#ffe594');
        },
        onImpactFrame: (cssColor, durMs) => this._triggerAnimeImpact(cssColor, durMs),
        onTimeScrubUpdate: (info) => this._updateTimeScrubHUD(info),
      });

      this.handsRig = new window.FirstPersonHandsRig();
      this.camera.add(this.handsRig.group);
      this.world.scene.add(this.camera);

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
      this.isMouseGrabbing = false;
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
      const el = this.activeElement;
      if (!dock || !el) return;
      if (bar) {
        bar.style.setProperty('--el-col', el.cssColor);
        bar.style.setProperty('--el-glow', el.glowCss);
      }

      const shortNames = {
        fire:      ['炎龙斩', '陨石雨', '业火抓取'],
        lightning: ['苍穹落雷', '万雷天牢', '雷锁抛掷'],
        ice:       ['钻石星辰', '暴雪冰城', '寒霜投掷'],
        cosmos:    ['虚式黑洞', '万物浮空', '时间静止'],
        nature:    ['风神龙卷', '变换天气', '拳转倒流'],
      };
      const names = shortNames[el.id] || ['神技', '领域', '秘法'];

      dock.innerHTML = `
        <button class="rad-pill" data-right-act="point" title="右手单指 / 鼠标左键">
          <span class="rp-k">👆</span><span>${names[0]}</span>
        </button>
        <button class="rad-pill" data-right-act="palm" title="右手张掌 / 按键 E">
          <span class="rp-k">🖐</span><span>${names[1]}</span>
        </button>
        <button class="rad-pill" data-right-act="fist" title="右手握拳 / 按键 F">
          <span class="rp-k">✊</span><span>${names[2]}</span>
        </button>`;

      dock.querySelectorAll('[data-right-act]').forEach((btn) => {
        btn.addEventListener('click', () => this.triggerRightAction(btn.getAttribute('data-right-act'), { x: 0, y: 0 }));
      });
    }

    _selectElement(elId, silent = false) {
      if (this.activeElementId === elId && !silent) return;
      const el = this.elements.find((e) => e.id === elId);
      if (!el) return;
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

    // Trigger Right-Hand Release tailored to currently active Left-Hand Element!
    triggerRightAction(actionType, ndc = { x: 0, y: 0 }) {
      this.audio.init();
      const el = this.activeElement;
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
      } else if (actionType === 'fist') {
        if (el.id === 'cosmos') {
          const frozen = this.world.toggleTimeFreeze(this.camera);
          document.getElementById('timefreeze-overlay')?.classList.toggle('active', frozen);
          this.handsRig.triggerSkillPose('ok', 1.0);
          this.showBanner(frozen ? '⏳ 时间静止' : '▶ 时间恢复', '#42ffaa');
        } else if (el.id === 'nature') {
          if (this.world.timeScrubbing) {
            const res = this.world.endTimeScrub(this.playerPos);
            document.getElementById('timefreeze-overlay')?.classList.remove('active');
            this.showToast(`⏳ 复原锁定 ${Math.round((res?.finalP || 0) * 100)}%`);
          } else {
            this.world.beginTimeScrub(this.playerPos);
            document.getElementById('timefreeze-overlay')?.classList.add('active');
            this.handsRig.triggerFistClose();
            this.showBanner('⏳ 时光轮盘', '#42ffaa');
          }
        } else {
          if (this.world.grabbedEntity) {
            this.world.releaseTelekinesis(camDir);
            this.showToast(`${el.icon} 抛掷`);
          } else if (aim.entity) {
            this.world.startTelekinesis(aim.entity, aim.point, el.colorHex);
            this.showBanner(`${el.icon} 锁定「${aim.entity.label}」`, el.cssColor);
          } else {
            this.showToast('准星对准建筑或树木后再握拳 / 按 F');
          }
        }
      }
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
        onRightRelease: (actionType, ndc) => {
          this.triggerRightAction(actionType, ndc);
        },
        onRightFistStart: (ndc) => {
          this.triggerRightAction('fist', ndc);
        },
        onRightFistRotate: (deltaRad) => {
          if (this.world.timeScrubbing) {
            this.world.scrubTimeByDelta(deltaRad);
          }
        },
        onRightFistHold: (ndc) => {
          this.rightAimNdc.x = THREE.MathUtils.clamp(ndc.x, -0.85, 0.85);
          this.rightAimNdc.y = THREE.MathUtils.clamp(ndc.y, -0.75, 0.75);
        },
        onRightFistRelease: () => {
          if (this.world.timeScrubbing) {
            const res = this.world.endTimeScrub(this.playerPos);
            document.getElementById('timefreeze-overlay')?.classList.remove('active');
            this.showToast(`⏳ 复原锁定 ${Math.round((res?.finalP || 0) * 100)}%`);
          } else if (this.world.grabbedEntity) {
            const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
            this.world.releaseTelekinesis(fwd);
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
        const msg = err?.message || '摄像头启动失败，可继续用鼠标与按键施法';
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
          dirEl.textContent = '↻ 顺时针 · 复原递增';
          dirEl.className = 'ts-dir cw';
        } else if (info.dir < 0) {
          dirEl.textContent = '↺ 逆时针 · 退回废墟';
          dirEl.className = 'ts-dir ccw';
        } else {
          dirEl.textContent = '⏸ 转拳 / 滚轮调节';
          dirEl.className = 'ts-dir';
        }
      }
      if (cntEl) {
        cntEl.textContent = info.total > 0 ? `已复原 ${info.restored} / ${info.total}` : '城镇完好';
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

    showBanner(title, accentCss = '#ffd57a') {
      const el = document.getElementById('spell-banner');
      if (!el) return;
      const tEl = document.getElementById('sb-title');
      tEl.textContent = title;
      tEl.style.textShadow = `0 0 28px ${accentCss}, 0 4px 18px rgba(0,0,0,0.92)`;
      el.classList.add('active');
      clearTimeout(this._bannerTimer);
      this._bannerTimer = setTimeout(() => el.classList.remove('active'), 1350);
    }

    showToast(msg) {
      const el = document.getElementById('toast-msg');
      if (!el || !msg) return;
      el.textContent = msg;
      el.classList.add('visible');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => el.classList.remove('visible'), 2200);
    }

    _bindEvents() {
      window.addEventListener('resize', () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
        this.renderer.setSize(w, h);
      });

      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      // Mouse Wheel Scrubbing when Wind Time-Dial is active (Scroll Up = Clockwise ↻, Scroll Down = Counter-Clockwise ↺!)
      this.canvas.addEventListener(
        'wheel',
        (e) => {
          if (!this.world.timeScrubbing) return;
          e.preventDefault();
          this.world.scrubTimeByDelta(-Math.sign(e.deltaY) * 0.42);
        },
        { passive: false }
      );

      this.canvas.addEventListener('pointerdown', (e) => {
        this.audio.init();
        this.lastMouse = { x: e.clientX, y: e.clientY };
        if (e.button === 2) {
          this.isMouseLooking = true;
          return;
        }
        if (e.button === 0) {
          const ndc = { x: (e.clientX / window.innerWidth) * 2 - 1, y: -(e.clientY / window.innerHeight) * 2 + 1 };
          if (this.world.grabbedEntity) {
            const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
            this.world.releaseTelekinesis(fwd);
          } else {
            this.triggerRightAction('point', ndc);
          }
        }
      });

      window.addEventListener('pointermove', (e) => {
        const dx = e.clientX - this.lastMouse.x;
        const dy = e.clientY - this.lastMouse.y;
        this.lastMouse = { x: e.clientX, y: e.clientY };
        this.mouseNorm.x = e.clientX / window.innerWidth;
        this.mouseNorm.y = e.clientY / window.innerHeight;
        if (this.world.timeScrubbing && !this.isMouseLooking && Math.abs(dx) > 0) {
          // Horizontal mouse sweep also smoothly rotates the 3D Time Dial (right = clockwise ↻, left = counter-clockwise ↺!)
          this.world.scrubTimeByDelta(dx * 0.015);
        }
        if (this.isMouseLooking) {
          this.yaw -= dx * 0.0045;
          this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0038, -0.85, 0.85);
        }
      });

      window.addEventListener('pointerup', () => { this.isMouseLooking = false; });

      window.addEventListener('keydown', (e) => {
        if (e.repeat) return;
        const c = e.code;
        this.keys[c] = true;
        if (c === 'Digit1') this._selectElement('fire', false);
        else if (c === 'Digit2') this._selectElement('lightning', false);
        else if (c === 'Digit3') this._selectElement('ice', false);
        else if (c === 'Digit4') this._selectElement('cosmos', false);
        else if (c === 'Digit5') this._selectElement('nature', false);
        else if (c === 'KeyE') this.triggerRightAction('palm', { x: 0, y: 0 });
        else if (c === 'KeyF') this.triggerRightAction('fist', { x: 0, y: 0 });
        else if (c === 'Escape' && this.world.timeScrubbing) {
          this.world.endTimeScrub(this.playerPos);
          document.getElementById('timefreeze-overlay')?.classList.remove('active');
        }
        else if (c === 'KeyT') this.world.cycleWeather(1);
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

      window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

      document.getElementById('btn-start-cam')?.addEventListener('click', async () => {
        this.audio.init();
        document.getElementById('start-overlay')?.classList.add('hidden');
        await this.toggleCamera(true);
      });
      document.getElementById('btn-start-mouse')?.addEventListener('click', () => {
        this.audio.init();
        document.getElementById('start-overlay')?.classList.add('hidden');
      });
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

      // WASD Movement + Q/E Look + Space/Shift Flight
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

      // Anime FOV Zoom Punch + Trauma Shake
      const desiredFov = THREE.MathUtils.clamp(65 + this.world.fovPunch, 50, 82);
      if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
        this.camera.fov += (desiredFov - this.camera.fov) * Math.min(1, dt * 12);
        this.camera.updateProjectionMatrix();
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
        isMouseDrawing: Boolean(this.world.grabbedEntity),
        mouseNorm: this.mouseNorm,
        portalState: 'CLOSED',
        chargeProgress: 0,
      });

      // Animate Left-Hand Floating 3D Elemental Mandala!
      this.leftSigilMesh.rotation.z = elapsed * 1.45;
      const curSigSc = this.leftSigilMesh.scale.x;
      this.leftSigilMesh.scale.setScalar(curSigSc + (1.0 - curSigSc) * Math.min(1, dt * 8));

      const fingerPos = this.handsRig.getCastingTipWorld(this.camera, new THREE.Vector3());
      this.fingerBeacon.position.copy(fingerPos);
      this.fingerBeacon.scale.setScalar(0.32 + Math.sin(elapsed * 10) * 0.07);
      this.world.fingerLight.position.copy(fingerPos);

      // Hover Aim Ring & Live Telekinesis
      const camActive = this.usingWebcamAim && performance.now() - this.lastWebcamAimTime < 900;
      const aimNdc = camActive ? this.rightAimNdc : { x: this.mouseNorm.x * 2 - 1, y: -(this.mouseNorm.y * 2 - 1) };

      if (this.world.grabbedEntity) {
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(aimNdc.x, aimNdc.y), this.camera);
        const holdPt = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, 15);
        this.world.updateTelekinesis(fingerPos, holdPt, dt);
        this.world.aimRing.visible = false;
      } else {
        const hover = this.world.raycastAim(this.camera, 0, 0);
        const ret = document.getElementById('reticle');
        if (hover.entity) {
          this.world.aimRing.visible = true;
          const hx = hover.entity.group.position.x;
          const hz = hover.entity.group.position.z;
          const hy = window.MagicLandscape ? window.MagicLandscape.getTerrainHeight(hx, hz) : 0;
          this.world.aimRing.position.set(hx, hy + 0.16, hz);
          this.world.aimRing.scale.setScalar(Math.max(1.1, hover.entity.radius * 0.95));
          this.world.aimRing.rotation.z = elapsed * 1.8;
          if (ret) ret.classList.add('locked');
        } else {
          this.world.aimRing.visible = false;
          if (ret) ret.classList.remove('locked');
        }
      }

      this.world.update(dt, elapsed);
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
