// Main First-Person Controller for 《神明指尖 · 魔法秘境》
(function () {
  const SPELLS = [
    { id: 'lightning', key: '1', gest: '👆', icon: '⚡', name: '指尖落雷', sub: 'THOR LIGHTNING · 雷神天罚', color: 0x62e8ff },
    { id: 'telekinesis', key: '2', gest: '🤏', icon: '🌀', name: '念力抓取', sub: 'TELEKINESIS · 万象天引（按住抓/松手扔）', color: 0x54f6ff },
    { id: 'meteor', key: '3', gest: '✊', icon: '☄️', name: '陨石天降', sub: 'HEAVENLY METEOR · 天碍震星', color: 0xff6e24 },
    { id: 'tornado', key: '4', gest: '🌀', icon: '🌪', name: '风暴龙卷', sub: 'ARCANE TORNADO · 28米飓风卷物', color: 0xa2e4ff },
    { id: 'ice', key: '5', gest: '🖐', icon: '❄️', name: '冰封千里', sub: 'ABSOLUTE ZERO · 寒冰尖刺与冻结', color: 0x90f2ff },
    { id: 'fire', key: '6', gest: '🤘', icon: '🔥', name: '龙息烈焰', sub: 'DRAGON FLAME · 熔岩火球焚城', color: 0xff5a18 },
    { id: 'antigrav', key: '7', gest: '🙌', icon: '🌌', name: '万物浮空', sub: 'ZERO GRAVITY · 反重力神域', color: 0xc278ff },
    { id: 'timestop', key: '8', gest: '👌', icon: '⏳', name: '时间静止', sub: 'EYE OF AGAMOTTO · 冻结时空', color: 0x3effa2 },
    { id: 'rewind', key: '9', gest: '✌️', icon: '🔄', name: '时间倒流', sub: 'TIME REWIND · 废墟瞬时复原', color: 0x4effb8 },
    { id: 'earth', key: '0', gest: '👊', icon: '🌍', name: '地裂神柱', sub: 'TECTONIC RISE · 巨岩破土冲天', color: 0xff9e38 },
  ];

  class MagicWorldApp {
    constructor() {
      this.canvas = document.getElementById('magic-canvas');
      this.audio = new window.MagicWorldAudio();

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.1;
      this.renderer.shadowMap.enabled = false;

      this.camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.08, 280);

      // Build Open-World Magic Sanctum
      this.world = new window.MagicSanctumWorld(this.renderer, this.audio, {
        onWorldProgress: (done, total, entityCount) => {
          const el = document.getElementById('world-count');
          if (el) el.textContent = `🏰 ${entityCount} 个可破坏模型`;
        },
        onWeatherChange: (w) => {
          this._updateWeatherUI(w);
          this.showBanner(`${w.icon} ${w.name}`, w.sub);
        },
        onDestructionChange: (affected, total) => {
          const el = document.getElementById('destruct-count');
          if (el) el.textContent = `💥 魔法影响 ${affected}/${total}`;
        },
        onFlash: (cssColor, opacity) => this._triggerFlash(cssColor, opacity),
      });

      // First-Person Articulated 3D Hands + Glowing Arcane Fingertip Orb!
      this.handsRig = new window.FirstPersonHandsRig();
      this.camera.add(this.handsRig.group);
      this.world.scene.add(this.camera);

      this.fingerBeacon = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.world.glowTexGold,
          color: 0x62e8ff,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.fingerBeacon.scale.set(0.32, 0.32, 1);
      this.world.scene.add(this.fingerBeacon);

      // Player First-Person State (starts overlooking the picturesque medieval square & bell tower!)
      this.playerPos = new THREE.Vector3(0, 2.2, 17.5);
      this.yaw = 0;
      this.pitch = -0.04;
      this.keys = {};
      this.activeSpell = 'lightning';
      this.isMouseLooking = false;
      this.isMouseGrabbing = false;
      this.lastMouse = { x: 0, y: 0 };
      this.mouseNorm = { x: 0.5, y: 0.5 };
      this.fingerAimNdc = { x: 0, y: 0 };
      this.usingWebcamAim = false;
      this.lastWebcamAimTime = 0;

      this._buildGrimoireUI();
      this._initGestures();
      this._bindEvents();
      this._updateWeatherUI(window.MAGIC_WEATHERS[0]);

      this.clock = new THREE.Clock();
      this._animate();
    }

    _buildGrimoireUI() {
      const dock = document.getElementById('grimoire-dock');
      if (!dock) return;
      dock.innerHTML = SPELLS.map(
        (sp) => `
        <button class="spell-slot ${sp.id === this.activeSpell ? 'active' : ''}" data-spell="${sp.id}" title="${sp.name}（按键 ${sp.key} · 手势 ${sp.gest}）">
          <span class="sp-key">${sp.key}</span>
          <span class="sp-gest">${sp.gest}</span>
          <span class="sp-icon">${sp.icon}</span>
          <span class="sp-name">${sp.name}</span>
        </button>`
      ).join('') + `
        <button class="spell-slot" data-spell="weather" title="切换 5 大电影级天气（按键 T · 手势 👍）">
          <span class="sp-key">T</span>
          <span class="sp-gest">👍</span>
          <span class="sp-icon">🌦</span>
          <span class="sp-name">变换天气</span>
        </button>`;

      dock.querySelectorAll('[data-spell]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-spell');
          if (id === 'weather') {
            this.world.cycleWeather(1);
            return;
          }
          this.selectSpell(id, true);
        });
      });
    }

    selectSpell(spellId, alsoCastInstant = false) {
      const sp = SPELLS.find((s) => s.id === spellId);
      if (!sp) return;
      this.activeSpell = spellId;
      this.fingerBeacon.material.color.setHex(sp.color);
      this.world.fingerLight.color.setHex(sp.color);

      document.querySelectorAll('.spell-slot').forEach((el) => {
        el.classList.toggle('active', el.getAttribute('data-spell') === spellId);
      });

      // Instant-cast global or targeted spells when pressed via hotkey / dock!
      if (alsoCastInstant && spellId !== 'telekinesis') {
        this.castSpellById(spellId, { x: 0, y: 0 });
      } else if (spellId === 'telekinesis') {
        this.showToast('🌀 念力模式已就绪：按住鼠标左键（或捏合手指 🤏）抓起任意房屋/树木并甩飞！');
      }
    }

    castSpellById(spellId, ndc = { x: 0, y: 0 }) {
      this.audio.init();
      const sp = SPELLS.find((s) => s.id === spellId);
      const aim = this.world.raycastAim(this.camera, ndc.x, ndc.y);
      const camDir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
      const fingerPos = this.handsRig.getCastingTipWorld(this.camera, new THREE.Vector3());

      if (spellId === 'lightning') {
        this.world.castLightning(aim.point, aim.entity);
        this.handsRig.triggerSkillPose('repulsor', 0.65);
      } else if (spellId === 'meteor') {
        this.world.castMeteor(aim.point);
        this.handsRig.triggerSkillPose('tiga', 1.1);
      } else if (spellId === 'tornado') {
        this.world.castTornado(aim.point);
        this.handsRig.triggerFlick();
      } else if (spellId === 'ice') {
        this.world.castIceStorm(this.playerPos, camDir);
        this.handsRig.triggerSkillPose('shield', 1.0);
      } else if (spellId === 'fire') {
        this.world.castFireball(fingerPos, camDir);
        this.handsRig.triggerSkillPose('gun', 0.45);
      } else if (spellId === 'antigrav') {
        const up = this.world.toggleAntiGravity(this.playerPos);
        this.handsRig.triggerSkillPose('shield', 1.2);
        this.showBanner(up ? '🌌 反重力神域 · 万物浮空' : '💥 重力轰然坠落！', up ? 'ZERO GRAVITY FIELD' : 'GRAVITY SLAM');
        return;
      } else if (spellId === 'timestop') {
        const frozen = this.world.toggleTimeFreeze(this.camera);
        document.getElementById('timefreeze-overlay')?.classList.toggle('active', frozen);
        this.handsRig.triggerSkillPose('ok', 1.0);
        this.showBanner(frozen ? '⏳ 时间静止 · 阿戈摩托之眼' : '▶ 时间恢复流动', frozen ? 'TIME FROZEN' : 'TIME RESUMED');
        return;
      } else if (spellId === 'rewind') {
        this.world.castTimeRewind(this.playerPos);
        document.getElementById('timefreeze-overlay')?.classList.remove('active');
        this.handsRig.triggerSkillPose('ok', 1.3);
      } else if (spellId === 'earth') {
        this.world.castEarthPillars(this.playerPos, camDir);
        this.handsRig.triggerSkillPose('crossx', 0.9);
      } else if (spellId === 'weather_next') {
        this.world.cycleWeather(1);
        return;
      } else if (spellId === 'weather_storm') {
        this.world.setWeather(this.world.targetWeather.id === 'storm' ? 'bloodmoon' : 'storm');
        return;
      }

      if (sp) {
        this.showBanner(`${sp.icon} ${sp.name}`, sp.sub);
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
          camTitle.textContent = st === 'live' ? '魔法手势追踪中' : st === 'loading' ? '启动中...' : '摄像头';
          camPanel.classList.toggle('cam-off', st === 'off');
          const btnCam = document.getElementById('btn-cam-toggle');
          if (btnCam) btnCam.classList.toggle('active', st === 'live');
          this.showToast(msg);
        },
        onLabel: (txt) => {
          gestTag.textContent = txt;
        },
        onHands: (mirrored) => {
          this.handsRig.setWebcamHands(mirrored);
        },
        onFingerAim: (ndc) => {
          this.fingerAimNdc.x = THREE.MathUtils.clamp(ndc.x, -0.85, 0.85);
          this.fingerAimNdc.y = THREE.MathUtils.clamp(ndc.y, -0.75, 0.75);
          this.usingWebcamAim = true;
          this.lastWebcamAimTime = performance.now();
        },
        onSpell: (spellId, ndc) => {
          this.castSpellById(spellId, ndc);
        },
        onPinchStart: (ndc) => {
          const aim = this.world.raycastAim(this.camera, ndc.x, ndc.y);
          if (aim.entity) {
            this.world.startTelekinesis(aim.entity, aim.point);
            this.showToast(`🌀 念力锁住「${aim.entity.label}」· 移动手掌并松开甩飞！`);
          }
        },
        onPinchMove: (ndc) => {
          this.fingerAimNdc.x = THREE.MathUtils.clamp(ndc.x, -0.85, 0.85);
          this.fingerAimNdc.y = THREE.MathUtils.clamp(ndc.y, -0.75, 0.75);
        },
        onPinchEnd: () => {
          const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
          this.world.releaseTelekinesis(fwd);
        },
      });
    }

    async toggleCamera(forceOn = false) {
      this.audio.init();
      if (this.gestureEngine.active && !forceOn) {
        this.gestureEngine.stop();
        return;
      }
      if (this.gestureEngine.active) return;
      try {
        await this.gestureEngine.start();
      } catch (err) {
        const msg = err?.message || '摄像头启动失败，可继续用鼠标施法';
        document.getElementById('cam-title').textContent = '摄像头未就绪（按 V 重试）';
        document.getElementById('gesture-tag').textContent = msg;
        this.showToast(`⚠ ${msg}`);
      }
    }

    _updateWeatherUI(w) {
      const chip = document.getElementById('weather-chip');
      if (chip) chip.textContent = `${w.icon} ${w.name}（点此 / T 切换）`;
    }

    _triggerFlash(cssColor, opacity) {
      const el = document.getElementById('flash-overlay');
      if (!el) return;
      el.style.background = `radial-gradient(circle, #ffffff 0%, ${cssColor} 45%, rgba(0,0,0,0) 100%)`;
      el.style.opacity = String(opacity);
      clearTimeout(this._flashTimer);
      this._flashTimer = setTimeout(() => { el.style.opacity = '0'; }, 110);
    }

    showBanner(title, sub) {
      const el = document.getElementById('spell-banner');
      if (!el) return;
      document.getElementById('sb-title').textContent = title;
      document.getElementById('sb-sub').textContent = sub || '';
      el.classList.add('active');
      clearTimeout(this._bannerTimer);
      this._bannerTimer = setTimeout(() => el.classList.remove('active'), 1650);
    }

    showToast(msg) {
      const el = document.getElementById('toast-msg');
      if (!el || !msg) return;
      el.textContent = msg;
      el.classList.add('visible');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => el.classList.remove('visible'), 2800);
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

      this.canvas.addEventListener('pointerdown', (e) => {
        this.audio.init();
        this.lastMouse = { x: e.clientX, y: e.clientY };
        if (e.button === 2) {
          this.isMouseLooking = true;
          return;
        }
        if (e.button === 0) {
          const ndc = {
            x: (e.clientX / window.innerWidth) * 2 - 1,
            y: -(e.clientY / window.innerHeight) * 2 + 1,
          };
          if (this.activeSpell === 'telekinesis') {
            const aim = this.world.raycastAim(this.camera, ndc.x, ndc.y);
            if (aim.entity) {
              this.isMouseGrabbing = true;
              this.world.startTelekinesis(aim.entity, aim.point);
              this.showToast(`🌀 念力锁住「${aim.entity.label}」· 拖动并松开左键甩飞！`);
            } else {
              this.showToast('瞄准任意房屋、树木、马车、木桶按住左键即可隔空抓起！');
            }
          } else {
            this.castSpellById(this.activeSpell, ndc);
          }
        }
      });

      window.addEventListener('pointermove', (e) => {
        const dx = e.clientX - this.lastMouse.x;
        const dy = e.clientY - this.lastMouse.y;
        this.lastMouse = { x: e.clientX, y: e.clientY };
        this.mouseNorm.x = e.clientX / window.innerWidth;
        this.mouseNorm.y = e.clientY / window.innerHeight;

        if (this.isMouseLooking) {
          this.yaw -= dx * 0.0045;
          this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0038, -0.85, 0.85);
        }
      });

      window.addEventListener('pointerup', () => {
        this.isMouseLooking = false;
        if (this.isMouseGrabbing) {
          this.isMouseGrabbing = false;
          const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
          this.world.releaseTelekinesis(fwd);
        }
      });

      window.addEventListener('keydown', (e) => {
        const c = e.code;
        this.keys[c] = true;
        if (c === 'Digit1') this.selectSpell('lightning', true);
        else if (c === 'Digit2') this.selectSpell('telekinesis', false);
        else if (c === 'Digit3') this.selectSpell('meteor', true);
        else if (c === 'Digit4') this.selectSpell('tornado', true);
        else if (c === 'Digit5') this.selectSpell('ice', true);
        else if (c === 'Digit6') this.selectSpell('fire', true);
        else if (c === 'Digit7') this.selectSpell('antigrav', true);
        else if (c === 'Digit8') this.selectSpell('timestop', true);
        else if (c === 'Digit9' || c === 'KeyR') this.selectSpell('rewind', true);
        else if (c === 'Digit0') this.selectSpell('earth', true);
        else if (c === 'KeyT') this.world.cycleWeather(1);
        else if (c === 'KeyV') this.toggleCamera(false);
        else if (c === 'KeyM') {
          this.audio.setMuted(!this.audio.muted);
          this.showToast(this.audio.muted ? '🔇 音效已静音' : '🔊 音效已开启');
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
      });

      // UI Buttons
      document.getElementById('btn-start-cam')?.addEventListener('click', async () => {
        this.audio.init();
        document.getElementById('start-overlay')?.classList.add('hidden');
        await this.toggleCamera(true);
      });
      document.getElementById('btn-start-mouse')?.addEventListener('click', () => {
        this.audio.init();
        document.getElementById('start-overlay')?.classList.add('hidden');
        this.showToast('✨ 左键点击建筑/地面施法 · 右键拖动环顾 · Space/Shift 浮空飞行！');
      });
      document.getElementById('weather-chip')?.addEventListener('click', () => this.world.cycleWeather(1));
      document.getElementById('btn-cam-toggle')?.addEventListener('click', () => this.toggleCamera(false));
      document.getElementById('btn-rewind-top')?.addEventListener('click', () => this.castSpellById('rewind'));
    }

    _animate() {
      requestAnimationFrame(() => this._animate());
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      // Movement (WASD + Q/E turn + Space/Shift gentle god-flight!)
      if (this.keys['KeyQ'] || this.keys['ArrowLeft']) this.yaw += 1.65 * dt;
      if (this.keys['KeyE'] || this.keys['ArrowRight']) this.yaw -= 1.65 * dt;

      const speed = 9.5 * dt;
      const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const rgt = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      let isMoving = false;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) { this.playerPos.addScaledVector(fwd, speed); isMoving = true; }
      if (this.keys['KeyS'] || this.keys['ArrowDown']) { this.playerPos.addScaledVector(fwd, -speed); isMoving = true; }
      if (this.keys['KeyA']) { this.playerPos.addScaledVector(rgt, -speed); isMoving = true; }
      if (this.keys['KeyD']) { this.playerPos.addScaledVector(rgt, speed); isMoving = true; }
      if (this.keys['Space']) { this.playerPos.y = Math.min(24, this.playerPos.y + 7.5 * dt); }
      if (this.keys['ShiftLeft'] || this.keys['ShiftRight']) { this.playerPos.y = Math.max(1.8, this.playerPos.y - 7.5 * dt); }

      this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -46, 46);
      this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -46, 46);

      // Apply camera trauma shake
      const sh = Math.min(2.6, this.world.shakeIntensity * this.world.shakeIntensity);
      const sx = sh > 0.01 ? (Math.random() - 0.5) * 0.24 * sh : 0;
      const sy = sh > 0.01 ? (Math.random() - 0.5) * 0.24 * sh : 0;

      this.camera.position.set(this.playerPos.x + sx, this.playerPos.y + sy, this.playerPos.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = this.pitch;
      this.camera.updateMatrixWorld(true);

      // Update first-person 3D hands + glowing fingertip beacon!
      this.handsRig.update(dt, elapsed, {
        isMoving,
        isMouseDrawing: this.isMouseGrabbing,
        mouseNorm: this.mouseNorm,
        portalState: 'CLOSED',
        chargeProgress: 0,
      });

      const fingerPos = this.handsRig.getCastingTipWorld(this.camera, new THREE.Vector3());
      this.fingerBeacon.position.copy(fingerPos);
      this.fingerBeacon.scale.setScalar(0.28 + Math.sin(elapsed * 9) * 0.06);
      this.world.fingerLight.position.copy(fingerPos);

      // Hover aim ring & live Telekinesis update
      const camActive = this.usingWebcamAim && performance.now() - this.lastWebcamAimTime < 900;
      const aimNdc = camActive
        ? this.fingerAimNdc
        : { x: this.mouseNorm.x * 2 - 1, y: -(this.mouseNorm.y * 2 - 1) };

      if (this.world.grabbedEntity) {
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(aimNdc.x, aimNdc.y), this.camera);
        const holdPt = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, 14);
        this.world.updateTelekinesis(fingerPos, holdPt, dt);
        this.world.aimRing.visible = false;
      } else {
        const hover = this.world.raycastAim(this.camera, 0, 0);
        const ret = document.getElementById('reticle');
        if (hover.entity) {
          this.world.aimRing.visible = true;
          this.world.aimRing.position.set(hover.entity.group.position.x, 0.14, hover.entity.group.position.z);
          this.world.aimRing.scale.setScalar(Math.max(1.1, hover.entity.radius * 0.95));
          this.world.aimRing.rotation.z = elapsed * 1.8;
          if (ret) ret.classList.add('locked');
        } else {
          this.world.aimRing.visible = false;
          if (ret) ret.classList.remove('locked');
        }
      }

      // Tick open-world simulation & render
      this.world.update(dt, elapsed, this.playerPos);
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
