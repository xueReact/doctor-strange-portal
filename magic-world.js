// Main First-Person Controller for 《神明指尖 · 魔法秘境》
// Features: UnrealBloomPass HDR Post-Processing + Left-Hand 5-Finger Element Wheel + Right-Hand 3-Gesture Anime Releases!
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

      // Build 3A HDRI World + Anime Sakuga 15-Spell VFX Engine
      this.world = new window.MagicSanctumWorld(this.renderer, this.audio, {
        onWorldProgress: (done, total, entityCount) => {
          const el = document.getElementById('world-count');
          if (el) el.textContent = `🏰 ${entityCount} 个可破坏模型`;
        },
        onWeatherChange: (w) => {
          this._updateWeatherUI(w);
          this.showBanner(`${w.icon} ${w.name}`, w.sub, '#ffe594');
        },
        onDestructionChange: (affected, total) => {
          const el = document.getElementById('destruct-count');
          if (el) el.textContent = `💥 魔法影响 ${affected}/${total}`;
        },
        onImpactFrame: (cssColor, durMs) => this._triggerAnimeImpact(cssColor, durMs),
        onTimeScrubUpdate: (info) => this._updateTimeScrubHUD(info),
      });

      // Use native ACESFilmicToneMapping + sRGBEncoding directly (crisp 3A contrast, ZERO Bloom white-wash!)
      this.composer = null;
      this.bloomPass = null;

      // First-Person Articulated 3D Hands + Left-Palm Floating Elemental Sigil + Right-Fingertip HDR Beacon!
      this.handsRig = new window.FirstPersonHandsRig();
      this.camera.add(this.handsRig.group);
      this.world.scene.add(this.camera);

      // Left-Hand Floating 3D Elemental Mandala (sleek translucent sigil in bottom-left corner of view!)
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

      // Attach Exquisite 3-Layer 3D Doctor Strange Time Clockwork Dial right in front of the Right Fist!
      if (this.world.timeDial?.group) {
        this.world.timeDial.group.position.set(0.28, -0.05, -0.92);
        this.camera.add(this.world.timeDial.group);
      }

      // Right-Hand Glowing HDR Fingertip Beacon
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

      // Player First-Person State
      this.playerPos = new THREE.Vector3(0, 2.3, 18.0);
      this.yaw = 0;
      this.pitch = -0.03;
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

    // Build Left-Hand 5-Finger Element Wheel HUD + Bottom Right-Hand 3-Action Bar!
    _buildLeftHandHUD() {
      const fingerDock = document.getElementById('left-hand-wheel');
      if (fingerDock) {
        fingerDock.innerHTML = `
          <div class="lh-head">🖐 左手五指 · 切换元素神权</div>
          <div class="lh-list">
            ${this.elements
              .map(
                (el) => `
              <button class="lh-finger" data-element="${el.id}" style="--el-col:${el.cssColor};--el-glow:${el.glowCss};">
                <span class="lhf-badge">${el.short}</span>
                <span class="lhf-icon">${el.icon}</span>
                <span class="lhf-text">
                  <b>${el.name}</b>
                  <em>${el.finger} · 按键 ${el.key}</em>
                </span>
              </button>`
              )
              .join('')}
          </div>`;

        fingerDock.querySelectorAll('[data-element]').forEach((btn) => {
          btn.addEventListener('click', () => this._selectElement(btn.getAttribute('data-element'), false));
        });
      }
    }

    _renderRightActionDock() {
      const dock = document.getElementById('right-action-dock');
      const el = this.activeElement;
      if (!dock || !el) return;
      dock.style.setProperty('--el-col', el.cssColor);
      dock.style.setProperty('--el-glow', el.glowCss);

      dock.innerHTML = `
        <div class="rad-active-crest">
          <span class="rad-crest-icon">${el.icon}</span>
          <div>
            <div class="rad-crest-title">当前左手选中：<b>${el.name}</b></div>
            <div class="rad-crest-sub">右手手势或点击下方按钮立即释放动漫大招</div>
          </div>
        </div>
        <div class="rad-btns">
          <button class="rad-btn" data-right-act="point">
            <span class="rad-gest">👆 单指 / 左键</span>
            <b>${el.pointSpell.name}</b>
            <em>${el.pointSpell.sub}</em>
          </button>
          <button class="rad-btn" data-right-act="palm">
            <span class="rad-gest">🖐 张掌 / 按 E</span>
            <b>${el.palmSpell.name}</b>
            <em>${el.palmSpell.sub}</em>
          </button>
          <button class="rad-btn" data-right-act="fist">
            <span class="rad-gest">✊ 握拳 / 按 F</span>
            <b>${el.fistSpell.name}</b>
            <em>${el.fistSpell.sub}</em>
          </button>
        </div>`;

      dock.querySelectorAll('[data-right-act]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.getAttribute('data-right-act');
          this.triggerRightAction(act, { x: 0, y: 0 });
        });
      });
    }

    _selectElement(elId, silent = false) {
      if (this.activeElementId === elId && !silent) return;
      const el = this.elements.find((e) => e.id === elId);
      if (!el) return;
      this.activeElementId = elId;

      // Update 3D Left-Hand floating sigil & right fingertip HDR aura!
      if (this.world.elementMandalas[elId]) {
        this.leftSigilMat.map = this.world.elementMandalas[elId];
        this.leftSigilMat.needsUpdate = true;
      }
      this.leftSigilMesh.scale.setScalar(1.38); // pop scale animation
      this.fingerBeacon.material.color.setHex(el.colorHex);
      this.world.fingerLight.color.setHex(el.colorHex);
      this.world.aimRingMat.color.setHex(el.colorHex);

      // Update Left-Hand 5-Finger HUD highlight + Right-Hand 3-Skill Bar
      document.querySelectorAll('.lh-finger').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-element') === elId);
      });
      this._renderRightActionDock();

      if (!silent) {
        this.audio.init();
        this.audio.playTelekinesisGrab();
        this.showToast(`${el.icon} 左手已切换神权：【${el.name}】 — 右手单指 / 张掌 / 握拳释放！`);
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
        this.showBanner(`${el.icon} ${el.pointSpell.name}`, el.pointSpell.sub, el.cssColor);
      } else if (actionType === 'palm') {
        if (el.id === 'fire') {
          this.world.castMeteorRain(aim.point);
          this.handsRig.triggerSkillPose('tiga', 1.2);
          this.showBanner(`☄️ ${el.palmSpell.name}`, el.palmSpell.sub, el.cssColor);
        } else if (el.id === 'lightning') {
          this.world.castThunderDomain(aim.point);
          this.handsRig.triggerSkillPose('shield', 1.2);
          this.showBanner(`⚡ ${el.palmSpell.name}`, el.palmSpell.sub, el.cssColor);
        } else if (el.id === 'ice') {
          this.world.castBlizzardDomain(this.playerPos);
          this.handsRig.triggerSkillPose('shield', 1.2);
          this.showBanner(`❄️ ${el.palmSpell.name}`, el.palmSpell.sub, el.cssColor);
        } else if (el.id === 'cosmos') {
          const up = this.world.toggleAntiGravity(this.playerPos);
          this.handsRig.triggerSkillPose('shield', 1.2);
          this.showBanner(up ? '🌌 反重力神域 · 万象浮空' : '💥 天崩地裂 · 重力砸落！', up ? 'ZERO GRAVITY FIELD' : 'GRAVITY SLAM', el.cssColor);
        } else if (el.id === 'nature') {
          this.world.cycleWeather(1);
          this.handsRig.triggerFlick();
        }
      } else if (actionType === 'fist') {
        if (el.id === 'cosmos') {
          const frozen = this.world.toggleTimeFreeze(this.camera);
          document.getElementById('timefreeze-overlay')?.classList.toggle('active', frozen);
          this.handsRig.triggerSkillPose('ok', 1.0);
          this.showBanner(frozen ? '⏳ 阿戈摩托之眼 · 时间静止' : '▶ 时间恢复流动', frozen ? 'TIME FROZEN' : 'TIME RESUMED', '#42ffaa');
        } else if (el.id === 'nature') {
          // 🌪 Wind + Fist -> Toggle / Begin Interactive Doctor Strange Fist-Rotation Time Dial!
          if (this.world.timeScrubbing) {
            const res = this.world.endTimeScrub(this.playerPos);
            document.getElementById('timefreeze-overlay')?.classList.remove('active');
            this.showToast(`⏳ 时间轮盘已锁定 · 最终复原 ${Math.round((res?.finalP || 0) * 100)}%（已重构 ${res?.restoredNow || 0} 处建筑）`);
          } else {
            this.world.beginTimeScrub(this.playerPos);
            document.getElementById('timefreeze-overlay')?.classList.add('active');
            this.handsRig.triggerFistClose();
            this.showBanner('⏳ 阿戈摩托时光轮盘', '顺时针转拳复原更多 · 逆时针退回废墟 · 松拳锁定', '#42ffaa');
          }
        } else {
          // Elemental Telekinesis Grab! (Or if already holding via F key, release & hurl!)
          if (this.world.grabbedEntity) {
            this.world.releaseTelekinesis(camDir);
            this.showToast(`${el.icon} 念力抛掷轰击！`);
          } else if (aim.entity) {
            this.world.startTelekinesis(aim.entity, aim.point, el.colorHex);
            this.showBanner(`${el.icon} ${el.fistSpell.name}`, `已隔空锁住「${aim.entity.label}」· 松拳/再按 F 甩飞！`, el.cssColor);
          } else {
            this.showToast('请将准星对准任意房屋、大树或马车再握拳（或按 F）即可隔空抓起！');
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
            this.showToast(`⏳ 时光锁定 · 复原进度 ${Math.round((res?.finalP || 0) * 100)}%（重构 ${res?.restoredNow || 0} 处）`);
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
      if (chip) chip.textContent = `${w.icon} ${w.name}（点此 / T 切换）`;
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
          dirEl.textContent = '↻ 顺时针 · 复原越来越多';
          dirEl.className = 'ts-dir cw';
        } else if (info.dir < 0) {
          dirEl.textContent = '↺ 逆时针 · 复原越来越少';
          dirEl.className = 'ts-dir ccw';
        } else {
          dirEl.textContent = '⏸ 时空悬停 · 转动拳头/滚轮调节';
          dirEl.className = 'ts-dir';
        }
      }
      if (cntEl) {
        cntEl.textContent =
          info.total > 0
            ? `已重构 ${info.restored} / ${info.total} 处被毁建筑与树木`
            : '城镇完好无损（先破坏建筑再转拳复原效果更震撼！）';
      }
      if (arcEl) {
        const circ = 2 * Math.PI * 26;
        arcEl.style.strokeDasharray = `${circ}`;
        arcEl.style.strokeDashoffset = `${circ * (1 - (info.progress || 0))}`;
      }
    }

    // Authentic Anime Sakuga Impact Frame + Radial Speedlines Flash!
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

    showBanner(title, sub, accentCss = '#ffd57a') {
      const el = document.getElementById('spell-banner');
      if (!el) return;
      const tEl = document.getElementById('sb-title');
      tEl.textContent = title;
      tEl.style.textShadow = `0 0 28px ${accentCss}, 0 4px 18px rgba(0,0,0,0.92)`;
      document.getElementById('sb-sub').textContent = sub || '';
      el.classList.add('active');
      clearTimeout(this._bannerTimer);
      this._bannerTimer = setTimeout(() => el.classList.remove('active'), 1750);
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
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
        this.renderer.setSize(w, h);
        if (this.composer) this.composer.setSize(w, h);
        if (this.bloomPass) this.bloomPass.setSize(Math.floor(w * 0.75), Math.floor(h * 0.75));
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
          this.showBanner('🔄 时间倒流 · 万物复苏', 'TIME REWIND · FULL RESTORE', '#42ffaa');
        } else if (c === 'KeyV') this.toggleCamera(false);
        else if (c === 'KeyM') {
          this.audio.setMuted(!this.audio.muted);
          this.showToast(this.audio.muted ? '🔇 音效已静音' : '🔊 音效已开启');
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
        this.showToast('✨ 数字键 1~5 切换五大元素 · 左键指尖神技 · E 领域爆发 · F 念力/时空 · Space 升空飞行！');
      });
      document.getElementById('weather-chip')?.addEventListener('click', () => this.world.cycleWeather(1));
      document.getElementById('btn-cam-toggle')?.addEventListener('click', () => this.toggleCamera(false));
      document.getElementById('btn-rewind-top')?.addEventListener('click', () => {
        this.world.castTimeRewind(this.playerPos);
        document.getElementById('timefreeze-overlay')?.classList.remove('active');
        this.showBanner('🔄 时间倒流 · 万物复苏', 'TIME REWIND · FULL RESTORE', '#42ffaa');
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
      if (this.keys['Space']) this.playerPos.y = Math.min(26, this.playerPos.y + 8.0 * dt);
      if (this.keys['ShiftLeft'] || this.keys['ShiftRight']) this.playerPos.y = Math.max(1.8, this.playerPos.y - 8.0 * dt);

      this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -46, 46);
      this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -46, 46);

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
          this.world.aimRing.position.set(hover.entity.group.position.x, 0.14, hover.entity.group.position.z);
          this.world.aimRing.scale.setScalar(Math.max(1.1, hover.entity.radius * 0.95));
          this.world.aimRing.rotation.z = elapsed * 1.8;
          if (ret) ret.classList.add('locked');
        } else {
          this.world.aimRing.visible = false;
          if (ret) ret.classList.remove('locked');
        }
      }

      this.world.update(dt, elapsed);

      if (this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.world.scene, this.camera);
      }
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
