// Main Doctor Strange Sling Ring Portal 3D Game Controller
(function () {
  const EYE_HEIGHT = 1.72;
  const PORTAL_HEIGHT = 1.92;
  const PORTAL_DISTANCE = 4.2;
  const PORTAL_RADIUS = 1.68;

  class StrangePortalGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.audio = new window.PortalAudio();

      // Three.js Renderer & Main Camera
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
      // Cap pixel ratio to 1.35 & skip heavy double-scene shadow maps for rock-solid silky 60fps!
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
      this.renderer.shadowMap.enabled = false;

      this.camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.08, 220);
      this.portalCamera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.08, 220);

      // Offscreen RenderTarget at 0.72x resolution cuts fragment load by ~50% while staying sharp inside the portal!
      const drawBuf = new THREE.Vector2();
      this.renderer.getDrawingBufferSize(drawBuf);
      this.portalRT = new THREE.WebGLRenderTarget(
        Math.max(1, Math.floor(drawBuf.x * 0.72)),
        Math.max(1, Math.floor(drawBuf.y * 0.72)),
        { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, encoding: THREE.LinearEncoding }
      );

      // Build all 7 AAA Art-Directed 3D Worlds (including the Red King Earth Showdown Boss Arena!)
      this.worlds = window.WorldFactory.createAllWorlds(this.renderer);
      this.currentWorldIdx = 0; // Start at Kamar-Taj Sanctum
      this.redKingWorldIdx = this.worlds.findIndex((w) => w.id === 'redking_earth');
      this.targetWorldIdx = this.redKingWorldIdx >= 0 ? this.redKingWorldIdx : 1;
      // Put Red King Earth Showdown first in initial shuffle bag so opening your first portal leads straight to it!
      this.shuffleBag = this.redKingWorldIdx >= 0 ? [this.redKingWorldIdx] : [];

      // Doctor Strange Portal VFX
      this.portalVFX = new window.StrangePortalVFX(PORTAL_RADIUS);
      this.portalVFX.setRenderTarget(this.portalRT);
      this.portalVFX.setResolution(drawBuf.x, drawBuf.y);

      // KangKang "以下犯上" Ultimate Orb-Drop & 3D Mega-Explosion VFX
      this.ultimateVFX = new window.KangkangUltimateVFX(this.audio);

      // 7+ Superhero & Meme Combat Skill VFX Engine
      this.skillsVFX = new window.SkillsVFXEngine(this.audio);

      // Red King Kaiju Boss Encounter Engine (lives inside World 7: redking_earth!)
      this.redKingBoss = new window.RedKingBossManager(this.audio, {
        onFinalHitWarning: () => {
          this.showToast('⚡ 雷德王残血！再来一招手势大招终结它！', 3000);
        },
        onBossDefeated: () => {
          this.showToast('🏆 雷德王已被击败！现在空中画圈（或按 O）开任意门换场景吧！', 4200);
        },
      });
      if (this.redKingWorldIdx >= 0) {
        this.worlds[this.redKingWorldIdx].scene.add(this.redKingBoss.group);
      }

      // Articulated 3D First-Person Hands (attached to camera so you always see your hands & Sling Ring!)
      this.handsRig = new window.FirstPersonHandsRig();
      this.camera.add(this.handsRig.group);

      // Playable Studio-Crafted Chibi Hero Roster (8 KayKit CC0 Characters — lazy-loaded on demand!)
      this.heroRoster = window.HERO_ROSTER || [];
      this.heroMap = {};
      this.avatars = [];
      this.heroRoster.forEach((spec, idx) => {
        if (!window.PlayableHeroRig) return;
        const rig = new window.PlayableHeroRig(spec, {
          preload: idx === 0, // Only preload Q-version Mage at startup for instant boot!
          onLoaded: () => {
            if (this.viewMode === spec.id) {
              this.showToast(`${spec.icon} 「${spec.name}」已登场！按住滚轮可 360° 环绕欣赏`);
            }
          },
        });
        this.heroMap[spec.id] = rig;
        this.avatars.push(rig);
      });
      this.viewMode = 'first'; // 'first' | hero spec.id ('mage', 'knight', 'rogue_hooded', ...)

      // Attach camera, playable avatars, portal, ultimate VFX, skills VFX & drawing spark trail to current world's scene
      this.currentWorld.scene.add(this.camera);
      this.avatars.forEach((av) => this.currentWorld.scene.add(av.group));
      this.currentWorld.scene.add(this.portalVFX.group);
      this.currentWorld.scene.add(this.portalVFX.trailLines);
      this.currentWorld.scene.add(this.ultimateVFX.group);
      this.currentWorld.scene.add(this.skillsVFX.group);

      // Player First-Person State
      this.playerPos = new THREE.Vector3(0, EYE_HEIGHT, 3.8);
      this.yaw = 0;
      this.pitch = 0;
      this.keys = {};
      this.autoWalking = false;

      // Portal State Machine: 'CLOSED' | 'CHARGING' | 'OPEN' | 'CLOSING'
      this.portalState = 'CLOSED';
      this.portalPos = new THREE.Vector3(0, PORTAL_HEIGHT, -0.4);
      this.portalYaw = 0;
      this.chargeProgress = 0;
      this.prevLocalZ = 99;
      this.traversingCooldown = 0;

      // Mouse Draw-Circle, Look & Middle-Button 360° Character Orbit Controls
      this.isMouseDrawing = false;
      this.isMouseLooking = false;
      this.isMouseOrbiting = false;
      this.orbitDragMoved = 0;
      this.orbitYawOffset = 0;
      this.orbitPitchOffset = 0;
      this.orbitDistOffset = 0;
      this._curOrbitYaw = 0;
      this._curOrbitPitch = 0;
      this._curOrbitDist = 0;
      this.mouseTrail = [];
      this.mouseSweep = 0;
      this.lastMouse = { x: 0, y: 0 };
      this.mouseNorm = { x: 0.5, y: 0.5 };

      // Reusable transform matrices for exact 3D portal camera math
      this._mPortalSrc = new THREE.Matrix4();
      this._mPortalSrcInv = new THREE.Matrix4();
      this._mPortalDst = new THREE.Matrix4();
      this._mCamSrc = new THREE.Matrix4();
      this._mCamDst = new THREE.Matrix4();
      this._qTmp = new THREE.Quaternion();
      this._vTmp = new THREE.Vector3();
      this._vTmp2 = new THREE.Vector3();

      this._cacheUI();
      this._initGestures();
      this._bindEvents();
      this._updateWorldHUD();

      // Staggered GPU shader & texture pre-warming for all worlds + portal + ultimate VFX!
      this._prewarmAllWorlds();

      // Load starting world's heavy HDRI + DragonSculpt.glb AFTER a 1.8s breather so Mage.glb & Webcam get 100% bandwidth priority!
      setTimeout(() => {
        this.currentWorld?.loadHeavyAssets?.();
      }, 1800);

      this.clock = new THREE.Clock();
      this._animate();
    }

    _prewarmAllWorlds() {
      // Pre-compile portal, ultimate & all 7 skill shaders immediately while welcome screen is displayed
      const prevVisP = this.portalVFX.group.visible;
      const prevVisU = this.ultimateVFX.group.visible;
      this.portalVFX.group.visible = true;
      this.ultimateVFX.group.visible = true;
      this.skillsVFX.beamGroup.visible = true;
      this.skillsVFX.crossGroup.visible = true;
      this.skillsVFX.shieldGroup.visible = true;
      this.skillsVFX.namasteGroup.visible = true;
      this.skillsVFX.webGroup.visible = true;
      this.skillsVFX.okGroup.visible = true;
      this.skillsVFX.shushGroup.visible = true;
      this.skillsVFX.spiritGroup.visible = true;
      this.skillsVFX.elbowGroup.visible = true;
      this.renderer.compile(this.currentWorld.scene, this.camera);
      this.portalVFX.group.visible = prevVisP;
      this.ultimateVFX.group.visible = prevVisU;
      this.skillsVFX.beamGroup.visible = false;
      this.skillsVFX.crossGroup.visible = false;
      this.skillsVFX.shieldGroup.visible = false;
      this.skillsVFX.namasteGroup.visible = false;
      this.skillsVFX.webGroup.visible = false;
      this.skillsVFX.okGroup.visible = false;
      this.skillsVFX.shushGroup.visible = false;
      this.skillsVFX.spiritGroup.visible = false;
      this.skillsVFX.elbowGroup.visible = false;

      // Stagger remaining destination worlds one-by-one every 85ms:
      // 1 tiny offscreen pre-render into portalRT uploads ALL textures + compiles ALL shaders into VRAM during welcome screen!
      for (let i = 1; i < this.worlds.length; i++) {
        const worldObj = this.worlds[i];
        const worldScene = worldObj.scene;
        setTimeout(() => {
          if (worldObj.isBossArena && this.redKingBoss) {
            this.redKingBoss.group.visible = true;
            this.redKingBoss.kaiju.root.visible = true;
          }
          this.renderer.compile(worldScene, this.portalCamera);
          this.renderer.setRenderTarget(this.portalRT);
          this.renderer.render(worldScene, this.portalCamera);
          this.renderer.setRenderTarget(null);
          if (worldObj.isBossArena && this.redKingBoss && this.redKingBoss.state === 'INACTIVE') {
            this.redKingBoss.group.visible = false;
            this.redKingBoss.kaiju.root.visible = false;
          }
        }, i * 85);
      }
    }

    get currentWorld() {
      return this.worlds[this.currentWorldIdx];
    }

    get targetWorld() {
      return this.worlds[this.targetWorldIdx];
    }

    get isThirdPerson() {
      return this.viewMode !== 'first';
    }

    _cacheUI() {
      this.ui = {
        worldIcon: document.getElementById('world-icon'),
        worldName: document.getElementById('world-name'),
        worldSub: document.getElementById('world-sub'),
        destPill: document.getElementById('portal-dest-pill'),
        destName: document.getElementById('portal-dest-name'),
        chargeWrap: document.getElementById('charge-bar-wrap'),
        chargeFill: document.getElementById('charge-bar-fill'),
        toast: document.getElementById('status-toast'),
        portalControls: document.getElementById('portal-controls'),
        warpFlash: document.getElementById('warp-flash'),
        speedlines: document.getElementById('speedlines-overlay'),
        skillCallout: document.getElementById('skill-callout'),
        skillCalloutText: document.getElementById('sc-text'),
        camDot: document.getElementById('cam-dot'),
        camTitle: document.getElementById('cam-title'),
        gestureTag: document.getElementById('gesture-tag'),
        guidePanel: document.getElementById('guide-panel'),
        charPanel: document.getElementById('char-panel'),
        charGrid: document.getElementById('char-grid'),
        guideCamState: document.getElementById('guide-cam-state'),
        guideMuteState: document.getElementById('guide-mute-state'),
        guideViewState: document.getElementById('guide-view-state'),
        btnToggleView: document.getElementById('btn-toggle-view'),
        btnEnter: document.getElementById('btn-enter-portal'),
        btnSwap: document.getElementById('btn-swap-scene'),
        btnClose: document.getElementById('btn-close-portal'),
        libModal: document.getElementById('gesture-lib-modal'),
        btnCloseLib: document.getElementById('btn-close-lib'),
        startOverlay: document.getElementById('start-overlay'),
        loadNote: document.getElementById('load-note'),
      };
    }

    _initGestures() {
      const video = document.getElementById('webcam-video');
      const overlay = document.getElementById('hand-overlay');

      this.gestureEngine = new window.StrangeGestureEngine(video, overlay, {
        onStatus: (state, msg) => {
          this.ui.camDot.className = 'cam-dot ' + (state === 'live' ? 'live' : state === 'loading' ? 'loading' : '');
          this.ui.camTitle.textContent = state === 'live' ? '手势追踪中' : state === 'loading' ? '启动中...' : '摄像头';
          if (this.ui.guideCamState) {
            this.ui.guideCamState.textContent = state === 'live' ? '追踪中' : state === 'loading' ? '启动中' : '已关闭';
            this.ui.guideCamState.classList.toggle('on', state === 'live');
          }
          const camPanel = document.getElementById('webcam-panel');
          if (camPanel) camPanel.classList.toggle('cam-off', state === 'off');
          this.showToast(msg);
        },
        onGestureLabel: (text) => {
          this.ui.gestureTag.textContent = text;
        },
        onHandsLandmarks: (handsMirrored) => {
          this.handsRig.setWebcamHands(handsMirrored);
          this.avatars.forEach((av) => av.setWebcamHands(handsMirrored));
        },
        onCircleDraw: ({ nx, ny, vx, vy, charge, twoHands }) => {
          this.audio.init();
          this._handleCircleCharge(nx, ny, vx, vy, charge, twoHands);
        },
        onCircleDecay: (charge) => {
          if (this.portalState === 'CHARGING') {
            this.chargeProgress = charge;
            this._updateChargeUI(charge);
            if (charge < 0.04) {
              this.portalState = 'CLOSED';
            }
          }
        },
        onCircleComplete: () => {
          this.openPortal();
        },
        onPushEnterProgress: (p) => {
          if (p > 0.05) {
            this._updateChargeUI(p);
            this.showToast(`🖐 正在穿过任意门前往「${this.targetWorld.name}」...`);
          } else {
            this._updateChargeUI(0);
          }
        },
        onPushEnterComplete: () => {
          this._updateChargeUI(0);
          this.startAutoWalkIntoPortal();
        },
        onSwipeSwapScene: () => {
          this.rerollTargetWorld();
        },
        onFistClose: () => {
          this.closePortal();
        },
        onKangkangGesture: () => {
          this.triggerKangkangUltimate();
        },
        onSkillGesture: (skillId) => {
          this.triggerCombatSkill(skillId);
        },
      });
    }

    triggerKangkangUltimate() {
      this.audio.init();
      if (this.skillsVFX.isLocked()) return;
      const fired = this.ultimateVFX.trigger(this.playerPos, this.yaw);
      if (fired) {
        this.handsRig.triggerKangkangPose(2.4);
        this.avatars.forEach((av) => av.triggerKangkang(2.6));
        this.gestureEngine?.lockActions(6500, '⚡ 以下犯上');
        if (this.currentWorld.isBossArena && this.redKingBoss?.isBossTargetable()) {
          this.redKingBoss.onPlayerAttack('kangkang');
        }
      }
    }

    triggerCombatSkill(skillId) {
      this.audio.init();
      if (this.ultimateVFX.active) return;

      const metaMap = {
        tiga:       { dur: 2.45, lock: 2700, name: '哉佩利敖射线！' },
        gun:        { dur: 1.55, lock: 1800, name: 'biubiubiu打你打你' },
        thumbsup:   { dur: 1.75, lock: 2000, name: '收藏加关注后台私信' },
        crossx:     { dur: 1.65, lock: 1900, name: '不要再打啦，给你叉叉！' },
        six:        { dur: 1.65, lock: 1900, name: '哈哈哈哈可以呀 666 呀！' },
        six_double: { dur: 2.15, lock: 2400, name: '双倍 666！这波操作太秀啦！' },
        repulsor:   { dur: 2.05, lock: 2300, name: '贾维斯，给我轰他丫的！' },
        shield:     { dur: 2.95, lock: 3200, name: '想打我？绝对防御弹反！' },
        thumbsdown: { dur: 1.85, lock: 2050, name: '菜就多练，给你差评！' },
        heart:      { dur: 1.95, lock: 2150, name: '疯狂星期四，V我50！' },
        spider:     { dur: 1.95, lock: 2150, name: '你的好邻居来咯，粘住你！' },
        ok:         { dur: 1.75, lock: 1950, name: '尊嘟假嘟？小小拿捏！' },
        elbow:      { dur: 3.45, lock: 3700, name: '黑龙江省重肘出击！' },
      };
      const meta = metaMap[skillId];
      if (!meta) return;

      const fired = this.skillsVFX.trigger(skillId, this.playerPos, this.yaw, this.pitch);
      if (fired) {
        this.handsRig.triggerSkillPose(skillId, meta.dur);
        this.avatars.forEach((av) => av.triggerSkill(skillId, meta.dur));
        this.gestureEngine?.lockActions(meta.lock, meta.name);
        this.showSkillCallout(meta.name, skillId);
        if (this.currentWorld.isBossArena && this.redKingBoss?.isBossTargetable()) {
          this.redKingBoss.onPlayerAttack(skillId);
        }
      }
    }

    toggleCameraPerspective(forceMode) {
      this.audio.init();
      const order = ['first', ...this.heroRoster.map((h) => h.id)];
      if (forceMode && order.includes(forceMode)) {
        this.viewMode = forceMode;
      } else {
        const nextIdx = (order.indexOf(this.viewMode) + 1) % order.length;
        this.viewMode = order[nextIdx];
      }

      if (this.viewMode === 'first') {
        this.orbitYawOffset = 0;
        this.orbitPitchOffset = 0;
        this.orbitDistOffset = 0;
      } else {
        const rig = this.heroMap[this.viewMode];
        if (rig && !rig.ready) rig.ensureLoaded();
      }

      const heroSpec = this.heroRoster.find((h) => h.id === this.viewMode);
      const btnText = heroSpec ? `${heroSpec.icon} ${heroSpec.name} ▾` : '👁 第一人称 ▾';
      const stateText = heroSpec ? heroSpec.name : '第一人称';

      if (this.ui.btnToggleView) {
        this.ui.btnToggleView.textContent = btnText;
      }
      if (this.ui.guideViewState) {
        this.ui.guideViewState.textContent = stateText;
        this.ui.guideViewState.classList.toggle('on', this.viewMode !== 'first');
      }
      if (this.ui.charGrid) {
        this.ui.charGrid.querySelectorAll('[data-char-mode]').forEach((el) => {
          el.classList.toggle('active', el.getAttribute('data-char-mode') === this.viewMode);
        });
      }
      if (!forceMode) {
        if (!heroSpec) {
          this.showToast('👁 已切回第一人称双手视角（按 Tab 或左下角角色栏随时切换）');
        } else {
          const rig = this.heroMap[heroSpec.id];
          if (rig && !rig.ready) {
            this.showToast(`${heroSpec.icon} 正在召唤「${heroSpec.name}」...（自带 76 套动捕动作）`);
          } else {
            this.showToast(`${heroSpec.icon} 已切换「${heroSpec.name}」· 按住滚轮可 360° 围绕转动！`);
          }
        }
      }
    }

    _initCharacterPickerUI() {
      const panel = this.ui.charPanel;
      const grid = this.ui.charGrid;
      const btn = this.ui.btnToggleView;
      if (!panel || !grid || !btn) return;

      let html = `
        <button class="char-item full-row active" data-char-mode="first">
          <span class="char-item-icon">👁</span>
          <span class="char-item-info"><b>第一人称双手</b><em>沉浸式悬戒施法视角</em></span>
        </button>`;
      this.heroRoster.forEach((h) => {
        html += `
          <button class="char-item" data-char-mode="${h.id}">
            <span class="char-item-icon">${h.icon}</span>
            <span class="char-item-info"><b>${h.name}</b><em>${h.desc}</em></span>
          </button>`;
      });
      grid.innerHTML = html;

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.ui.guidePanel) this.ui.guidePanel.classList.remove('open');
        panel.classList.toggle('open');
      });
      document.addEventListener('click', (e) => {
        if (panel.classList.contains('open') && !panel.contains(e.target)) {
          panel.classList.remove('open');
        }
      });
      grid.querySelectorAll('[data-char-mode]').forEach((el) => {
        el.addEventListener('click', () => {
          const mode = el.getAttribute('data-char-mode');
          panel.classList.remove('open');
          this.toggleCameraPerspective(mode);
          const heroSpec = this.heroRoster.find((h) => h.id === mode);
          if (!heroSpec) {
            this.showToast('👁 已切回第一人称双手视角');
          } else {
            const rig = this.heroMap[heroSpec.id];
            this.showToast(
              rig && !rig.ready
                ? `${heroSpec.icon} 正在召唤「${heroSpec.name}」...`
                : `${heroSpec.icon} 已切换「${heroSpec.name}」· 按住滚轮可 360° 环绕欣赏！`
            );
          }
        });
      });
    }

    showSkillCallout(title, skillId) {
      const el = this.ui.skillCallout;
      const txt = this.ui.skillCalloutText;
      if (!el || !txt) return;
      txt.textContent = title;
      el.className = `theme-${skillId}`;
      void el.offsetWidth; // trigger smooth replay
      el.classList.add('active');
    }

    toggleGestureLibrary(forceOpen) {
      if (!this.ui.libModal) return;
      const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : this.ui.libModal.classList.contains('hidden');
      this.ui.libModal.classList.toggle('hidden', !shouldOpen);
    }

    _initGestureLibraryUI() {
      const body = document.getElementById('lib-body');
      const tabs = document.querySelectorAll('#lib-tabs .lib-tab');
      const searchInput = document.getElementById('lib-search-input');
      const catalog = window.GESTURE_CATALOG || [];
      if (!body || catalog.length === 0) return;

      const sections = [
        { key: 'meme', title: '🔥 精选热梗大招（共 5 招）' },
        { key: 'classic', title: '⚔ 超能力 & 康康终极核爆（共 9 招）' },
        { key: 'portal', title: '🌀 奇异博士 · 悬戒任意门基础秘法（共 4 招）' },
      ];

      let activeFilter = 'all';

      const runDemo = (action) => {
        this.toggleGestureLibrary(false);
        this.ui.startOverlay.classList.add('hidden');
        if (action === 'kangkang') this.triggerKangkangUltimate();
        else if (action === 'portal_open') this.openPortal();
        else if (action === 'portal_swap') this.rerollTargetWorld();
        else if (action === 'portal_enter') {
          if (this.portalState !== 'OPEN') this.openPortal();
          setTimeout(() => this.startAutoWalkIntoPortal(), 500);
        } else if (action === 'portal_close') this.closePortal();
        else this.triggerCombatSkill(action);
      };

      const renderLib = () => {
        const q = searchInput ? searchInput.value.trim().toLowerCase() : '';
        let html = '';
        sections.forEach((sec) => {
          if (activeFilter !== 'all' && activeFilter !== sec.key) return;
          const items = catalog.filter((item) => {
            if (item.category !== sec.key) return false;
            if (!q) return true;
            const hay = `${item.name} ${item.pose} ${item.effect} ${item.key} ${item.tags.join(' ')}`.toLowerCase();
            return hay.includes(q);
          });
          if (items.length === 0) return;

          html += `<div class="lib-section-title">${sec.title}</div><div class="lib-grid">`;
          items.forEach((item) => {
            const tagsHtml = item.tags
              .map((t) => {
                const cls = t === '热梗' ? 'lib-tag meme' : t === '双手' || t === '最强终极' ? 'lib-tag two' : 'lib-tag';
                return `<span class="${cls}">${t}</span>`;
              })
              .join(' ');
            const btnCls = item.id === 'kangkang' ? 'arcane-btn kangkang lib-demo-btn' : 'arcane-btn primary lib-demo-btn';
            html += `
              <div class="lib-card">
                <div class="lib-card-top">
                  <div class="lib-icon">${item.icon}</div>
                  <div class="lib-title-wrap">
                    <div class="lib-title">${item.name} ${tagsHtml}</div>
                  </div>
                </div>
                <div class="lib-desc"><b>手势做法：</b>${item.pose}<br/><b>特效亮点：</b>${item.effect}</div>
                <div class="lib-card-foot">
                  <span class="kbd">按键 ${item.key}</span>
                  <button class="${btnCls}" data-demo-skill="${item.id}">▶ 立即演示</button>
                </div>
              </div>`;
          });
          html += '</div>';
        });

        body.innerHTML = html || '<div style="text-align:center;padding:36px;color:#c6b69d;">没有找到匹配的手势，换个关键词试试~</div>';
        body.querySelectorAll('[data-demo-skill]').forEach((btn) => {
          btn.addEventListener('click', () => runDemo(btn.getAttribute('data-demo-skill')));
        });
      };

      tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          tabs.forEach((t) => t.classList.remove('active'));
          tab.classList.add('active');
          activeFilter = tab.getAttribute('data-lib-filter');
          renderLib();
        });
      });

      if (searchInput) {
        searchInput.addEventListener('input', renderLib);
      }

      renderLib();
    }

    _pickRandomNextWorldIdx(excludeCurrent = true, excludeTarget = false) {
      if (this.shuffleBag.length === 0) {
        this.shuffleBag = this.worlds.map((_, i) => i);
        for (let i = this.shuffleBag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [this.shuffleBag[i], this.shuffleBag[j]] = [this.shuffleBag[j], this.shuffleBag[i]];
        }
      }

      // Find first valid candidate from shuffle bag
      for (let i = 0; i < this.shuffleBag.length; i++) {
        const idx = this.shuffleBag[i];
        if (excludeCurrent && idx === this.currentWorldIdx) continue;
        if (excludeTarget && idx === this.targetWorldIdx) continue;
        this.shuffleBag.splice(i, 1);
        return idx;
      }

      // Fallback random different world
      const candidates = this.worlds
        .map((_, i) => i)
        .filter((i) => (!excludeCurrent || i !== this.currentWorldIdx) && (!excludeTarget || i !== this.targetWorldIdx));
      return candidates[Math.floor(Math.random() * candidates.length)];
    }

    // Place portal cleanly in front of player's current facing direction
    _positionPortalInFront() {
      const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      this.portalPos.copy(this.playerPos).addScaledVector(forward, PORTAL_DISTANCE);
      this.portalPos.y = PORTAL_HEIGHT;
      this.portalYaw = this.yaw;

      this.portalVFX.group.position.copy(this.portalPos);
      this.portalVFX.group.rotation.set(0, this.portalYaw, 0);
      this.prevLocalZ = PORTAL_DISTANCE;
    }

    _handleCircleCharge(nx, ny, vx, vy, charge, twoHands = false) {
      if (this.portalState === 'OPEN') return;

      if (this.portalState !== 'CHARGING') {
        this.portalState = 'CHARGING';
        this.targetWorldIdx = this._pickRandomNextWorldIdx(true, false);
        this._positionPortalInFront();
      }

      this.chargeProgress = Math.max(this.chargeProgress, charge);
      this._updateChargeUI(this.chargeProgress);

      // Emit fiery sparks directly from the visible 3D casting fingertip (or Milk-Frog hand in 3rd-person!)
      this.camera.updateMatrixWorld(true);
      let worldPt;
      if (this.isThirdPerson) {
        const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        const rgt = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        worldPt = this.playerPos
          .clone()
          .addScaledVector(fwd, 1.05)
          .addScaledVector(rgt, (nx - 0.5) * 1.1)
          .add(new THREE.Vector3(0, -0.35 - (ny - 0.5) * 0.9, 0));
      } else {
        worldPt = this.handsRig.getCastingTipWorld(this.camera, new THREE.Vector3());
      }

      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
      const tangent = right.multiplyScalar(vx).addScaledVector(up, -vy);
      if (tangent.lengthSq() > 0.0001) tangent.normalize();

      this.portalVFX.emitDrawingSparks(worldPt, tangent, twoHands ? 26 : 18);
      this.audio.playSparkCrackle(0.5 + charge * 0.6);

      if (charge > 0.25) {
        this.showToast(
          twoHands
            ? `✨ 双手悬戒共鸣中 ${Math.round(charge * 100)}% — 继续画圈开启任意门！`
            : `🔥 火星凝聚中 ${Math.round(charge * 100)}% — 继续画圈召唤传送门！`
        );
      }
    }

    openPortal() {
      this.audio.init();
      if (this.portalState !== 'CHARGING') {
        this.targetWorldIdx = this._pickRandomNextWorldIdx(true, false);
        this._positionPortalInFront();
      }
      this.portalState = 'OPEN';
      this.chargeProgress = 1;
      this.autoWalking = false;
      this.targetWorld?.loadHeavyAssets?.();
      if (this.targetWorld?.isBossArena) this.redKingBoss?.ensureLoaded?.();
      this._updateChargeUI(0);
      this.portalVFX.triggerBurst(1.9);
      this.audio.playPortalOpen();
      this.gestureEngine.setPortalOpen(true);

      this._updatePortalHUD();
      if (this.redKingBoss && this.redKingBoss.state === 'DEFEATED') {
        this.redKingBoss._hideBanner();
      }
      this.showToast(`🌀 任意门已开启！前方是「${this.targetWorld.name}」— 右手掌往前一挥（或按 W / Space）进入！`);
    }

    rerollTargetWorld() {
      if (this.portalState !== 'OPEN') {
        this.openPortal();
        return;
      }
      this.audio.init();
      this.targetWorldIdx = this._pickRandomNextWorldIdx(true, true);
      this.targetWorld?.loadHeavyAssets?.();
      if (this.targetWorld?.isBossArena) this.redKingBoss?.ensureLoaded?.();
      this.portalVFX.triggerSwapWave();
      this.handsRig.triggerFlick();
      this.audio.playSceneSwap();
      this._updatePortalHUD();
      this.showToast(`🎲 已切换随机目标场景：「${this.targetWorld.name}」`);
    }

    closePortal() {
      if (this.portalState === 'CLOSED') return;
      this.audio.init();
      this.portalState = 'CLOSED';
      this.chargeProgress = 0;
      this.autoWalking = false;
      this.handsRig.triggerFistClose();
      this.audio.playPortalClose();
      this.portalVFX.triggerBurst(1.2);
      this.gestureEngine.setPortalOpen(false);
      this.gestureEngine.resetCircle();
      this._updateChargeUI(0);
      this._updatePortalHUD();
      this.showToast('✨ 传送门已收拢 · 画圈可随时再开新世界');
    }

    startAutoWalkIntoPortal() {
      if (this.portalState !== 'OPEN') return;
      this.audio.init();
      this.autoWalking = true;
      this.showToast(`🚀 正在步入「${this.targetWorld.name}」...`);
    }

    // Direct jump into the Red King Earth Showdown Boss Arena (via hotkey N or Guide click!)
    enterRedKingArena() {
      if (this.redKingWorldIdx < 0) return;
      this.audio.init();
      this.ui.startOverlay.classList.add('hidden');

      // Detach shared rigs from old world
      this.currentWorld.scene.remove(this.camera);
      this.avatars.forEach((av) => this.currentWorld.scene.remove(av.group));
      this.currentWorld.scene.remove(this.portalVFX.group);
      this.currentWorld.scene.remove(this.portalVFX.trailLines);
      this.currentWorld.scene.remove(this.ultimateVFX.group);
      this.currentWorld.scene.remove(this.skillsVFX.group);

      this.currentWorldIdx = this.redKingWorldIdx;
      this.playerPos.set(0, EYE_HEIGHT, 3.8);
      this.yaw = 0;
      this.pitch = 0.08;

      // Attach shared rigs to Red King Earth Showdown world
      this.currentWorld.scene.add(this.camera);
      this.avatars.forEach((av) => this.currentWorld.scene.add(av.group));
      this.currentWorld.scene.add(this.portalVFX.group);
      this.currentWorld.scene.add(this.portalVFX.trailLines);
      this.currentWorld.scene.add(this.ultimateVFX.group);
      this.currentWorld.scene.add(this.skillsVFX.group);

      this.audio.playPortalTraverse();
      this.ui.warpFlash.style.opacity = '0.88';
      setTimeout(() => { this.ui.warpFlash.style.opacity = '0'; }, 180);

      this.portalState = 'CLOSED';
      this.chargeProgress = 0;
      this.prevLocalZ = 99;
      this.portalVFX.openProgress = 0.0;
      this.portalVFX.group.visible = false;
      this.gestureEngine.setPortalOpen(false);
      this.gestureEngine.resetCircle();

      this._updateWorldHUD();
      this._updatePortalHUD();
      this.currentWorld?.loadHeavyAssets?.();
      this.redKingBoss?.ensureLoaded?.();
      this.redKingBoss.startEncounter();
    }

    // Seamless 1:1 Portal Crossing! Swap currentWorld <-> targetWorld on exact plane threshold
    _completePortalTraversal() {
      if (this.traversingCooldown > 0) return;
      this.traversingCooldown = 0.9;
      this.autoWalking = false;

      // Compute exact player position & facing inside the destination world
      this._updatePortalCameraMatrix();
      const newPos = new THREE.Vector3();
      const newQuat = new THREE.Quaternion();
      const newScale = new THREE.Vector3();
      this._mCamDst.decompose(newPos, newQuat, newScale);

      const euler = new THREE.Euler().setFromQuaternion(newQuat, 'YXZ');

      // Detach camera (with 3D hands), avatars, portal, ultimate VFX, skills VFX & trail from old scene
      this.currentWorld.scene.remove(this.camera);
      this.avatars.forEach((av) => this.currentWorld.scene.remove(av.group));
      this.currentWorld.scene.remove(this.portalVFX.group);
      this.currentWorld.scene.remove(this.portalVFX.trailLines);
      this.currentWorld.scene.remove(this.ultimateVFX.group);
      this.currentWorld.scene.remove(this.skillsVFX.group);

      // Swap world! Step slightly forward along camera heading so player lands cleanly past the threshold
      this.currentWorldIdx = this.targetWorldIdx;
      const stepForwardX = -Math.sin(euler.y) * 0.35;
      const stepForwardZ = -Math.cos(euler.y) * 0.35;
      this.playerPos.set(newPos.x + stepForwardX, EYE_HEIGHT, newPos.z + stepForwardZ);
      this.yaw = euler.y;
      this.pitch = THREE.MathUtils.clamp(euler.x, -0.55, 0.55);

      // Attach camera (with 3D hands), avatars, portal, ultimate VFX, skills VFX & trail to new world
      this.currentWorld.scene.add(this.camera);
      this.avatars.forEach((av) => this.currentWorld.scene.add(av.group));
      this.currentWorld.scene.add(this.portalVFX.group);
      this.currentWorld.scene.add(this.portalVFX.trailLines);
      this.currentWorld.scene.add(this.ultimateVFX.group);
      this.currentWorld.scene.add(this.skillsVFX.group);

      // Golden warp flash + rushing traversal sound
      this.audio.playPortalTraverse();
      this.ui.warpFlash.style.opacity = '0.92';
      setTimeout(() => {
        this.ui.warpFlash.style.opacity = '0';
      }, 180);

      // Close portal cleanly behind us so user can explore & summon the next random portal!
      this.portalState = 'CLOSED';
      this.chargeProgress = 0;
      this.prevLocalZ = 99;
      this.portalVFX.openProgress = 0.0;
      this.portalVFX.group.visible = false;
      this.gestureEngine.setPortalOpen(false);
      this.gestureEngine.resetCircle();

      this._updateWorldHUD();
      this._updatePortalHUD();
      this.currentWorld?.loadHeavyAssets?.();

      if (this.currentWorld.isBossArena && this.redKingBoss) {
        // Face Red King's crater cleanly and begin 3-second Earth arrival countdown!
        this.playerPos.set(0, EYE_HEIGHT, 3.8);
        this.yaw = 0;
        this.pitch = 0.08;
        this.redKingBoss.ensureLoaded?.();
        this.redKingBoss.startEncounter();
      } else {
        this.redKingBoss?.stopEncounter();
        this.showToast(`🌟 已抵达「${this.currentWorld.name}」！可四处探索，或再次画圈打开下一个随机场景`);
      }
    }

    _updatePortalCameraMatrix() {
      // M_portal_src: portal transform in currentScene
      this._qTmp.setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.portalYaw);
      this._mPortalSrc.compose(this.portalPos, this._qTmp, new THREE.Vector3(1, 1, 1));
      this._mPortalSrcInv.copy(this._mPortalSrc).invert();

      // M_portal_dst: arrival vista anchor at (0, PORTAL_HEIGHT, 0) facing +Z in targetScene
      this._mPortalDst.makeTranslation(0, PORTAL_HEIGHT, 0);

      // M_cam_src: live player camera matrix
      this.camera.updateMatrixWorld(true);
      this._mCamSrc.copy(this.camera.matrixWorld);

      // M_cam_dst = M_portal_dst * M_portal_src^-1 * M_cam_src
      this._mCamDst.copy(this._mPortalDst).multiply(this._mPortalSrcInv).multiply(this._mCamSrc);
      this.portalCamera.matrixAutoUpdate = false;
      this.portalCamera.position.setFromMatrixPosition(this._mCamDst);
      this.portalCamera.matrix.copy(this._mCamDst);
      this.portalCamera.matrixWorld.copy(this._mCamDst);
      this.portalCamera.matrixWorldInverse.copy(this._mCamDst).invert();
    }

    _updateWorldHUD() {
      const w = this.currentWorld;
      this.ui.worldIcon.textContent = w.icon;
      this.ui.worldName.textContent = w.name;
      this.ui.worldSub.textContent = w.subtitle;
    }

    _updatePortalHUD() {
      const isOpen = this.portalState === 'OPEN';
      this.ui.destPill.classList.toggle('visible', isOpen);
      this.ui.destName.textContent = `${this.targetWorld.icon} ${this.targetWorld.name}`;
      this.ui.portalControls.classList.toggle('hidden', !isOpen);
      this.ui.btnEnter.disabled = !isOpen;
      this.ui.btnClose.disabled = !isOpen;
    }

    _updateChargeUI(val) {
      const clamped = Math.max(0, Math.min(1, val));
      this.ui.chargeWrap.classList.toggle('visible', clamped > 0.03);
      this.ui.chargeFill.style.width = `${Math.round(clamped * 100)}%`;
    }

    showToast(msg, durationMs = 2400) {
      if (!msg) return;
      this.ui.toast.textContent = msg;
      this.ui.toast.classList.add('visible');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => {
        this.ui.toast.classList.remove('visible');
      }, durationMs);
    }

    toggleMute() {
      this.audio.init();
      const nextMuted = !this.audio.muted;
      this.audio.setMuted(nextMuted);
      if (this.ui.guideMuteState) {
        this.ui.guideMuteState.textContent = nextMuted ? '已静音' : '已开启';
        this.ui.guideMuteState.classList.toggle('on', !nextMuted);
      }
      this.showToast(nextMuted ? '🔇 游戏音效已静音（按 M 恢复）' : '🔊 游戏音效已开启');
    }

    async toggleCamera(forceEnable = false) {
      this.audio.init();
      if (this.gestureEngine.active && !forceEnable) {
        this.gestureEngine.stop();
        return;
      }
      if (this.gestureEngine.active) return;

      try {
        await this.gestureEngine.start();
      } catch (err) {
        const reason = err?.message || '无法开启摄像头';
        this.ui.camDot.className = 'cam-dot';
        this.ui.camTitle.textContent = '摄像头未就绪（按 V 重试）';
        this.ui.gestureTag.textContent = reason;
        if (this.ui.guideCamState) {
          this.ui.guideCamState.textContent = '启动失败';
          this.ui.guideCamState.classList.remove('on');
        }
        this.showToast(`⚠ ${reason}`, 4200);
        if (this.ui.loadNote) {
          this.ui.loadNote.textContent = reason;
        }
      }
    }

    _bindEvents() {
      // Resize
      window.addEventListener('resize', () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const pr = Math.min(window.devicePixelRatio || 1, 1.35);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.portalCamera.aspect = w / h;
        this.portalCamera.updateProjectionMatrix();
        this.renderer.setPixelRatio(pr);
        this.renderer.setSize(w, h);
        const drawBuf = new THREE.Vector2();
        this.renderer.getDrawingBufferSize(drawBuf);
        this.portalRT.setSize(
          Math.max(1, Math.floor(drawBuf.x * 0.72)),
          Math.max(1, Math.floor(drawBuf.y * 0.72))
        );
        this.portalVFX.setResolution(drawBuf.x, drawBuf.y);
      });

      // Keyboard controls (ignore single-letter shortcuts while typing inside gesture library search!)
      window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
          if (e.code === 'Escape') {
            e.target.blur();
            this.toggleGestureLibrary(false);
          }
          return;
        }
        const code = e.code;
        this.keys[code] = true;
        if (code === 'Space' || code === 'Enter') {
          if (this.portalState === 'OPEN') {
            e.preventDefault();
            this.startAutoWalkIntoPortal();
          }
        } else if (code === 'KeyR') {
          this.rerollTargetWorld();
        } else if (code === 'KeyC' || code === 'KeyX') {
          this.closePortal();
        } else if (code === 'KeyO') {
          this.openPortal();
        } else if (code === 'KeyK') {
          this.triggerKangkangUltimate();
        } else if (code === 'KeyG') {
          this.toggleGestureLibrary();
        } else if (code === 'KeyV') {
          this.toggleCamera(false);
        } else if (code === 'KeyM') {
          this.toggleMute();
        } else if (code === 'Escape') {
          this.toggleGestureLibrary(false);
          if (this.ui.guidePanel) this.ui.guidePanel.classList.remove('open');
          if (this.ui.charPanel) this.ui.charPanel.classList.remove('open');
        } else if (code === 'Digit1') {
          this.triggerCombatSkill('tiga');
        } else if (code === 'Digit2') {
          this.triggerCombatSkill('gun');
        } else if (code === 'Digit3') {
          this.triggerCombatSkill('thumbsup');
        } else if (code === 'Digit4') {
          this.triggerCombatSkill('crossx');
        } else if (code === 'Digit5') {
          this.triggerCombatSkill('six');
        } else if (code === 'Digit6') {
          this.triggerCombatSkill('six_double');
        } else if (code === 'Digit7') {
          this.triggerCombatSkill('repulsor');
        } else if (code === 'Digit8') {
          this.triggerCombatSkill('shield');
        } else if (code === 'Digit9') {
          this.triggerCombatSkill('thumbsdown');
        } else if (code === 'KeyZ') {
          this.triggerCombatSkill('heart');
        } else if (code === 'KeyF') {
          this.triggerCombatSkill('spider');
        } else if (code === 'KeyT') {
          this.triggerCombatSkill('ok');
        } else if (code === 'KeyB') {
          this.triggerCombatSkill('elbow');
        } else if (code === 'KeyN') {
          this.enterRedKingArena();
        } else if (code === 'Tab' || code === 'KeyP') {
          e.preventDefault();
          this.toggleCameraPerspective();
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
      });

      // Mouse Draw-Circle (Left Drag) + Middle-Click 360° Orbit Around Character + Look Around (Right Drag)
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      // Prevent browser middle-click auto-scroll icon on Windows/Chrome!
      this.canvas.addEventListener('mousedown', (e) => {
        if (e.button === 1) e.preventDefault();
      });
      this.canvas.addEventListener('auxclick', (e) => {
        if (e.button === 1) e.preventDefault();
      });

      this.canvas.addEventListener(
        'wheel',
        (e) => {
          if (!this.isThirdPerson) return;
          e.preventDefault();
          this.orbitDistOffset = THREE.MathUtils.clamp(
            this.orbitDistOffset + Math.sign(e.deltaY) * 0.35,
            -1.65,
            3.0
          );
        },
        { passive: false }
      );

      this.canvas.addEventListener('pointerdown', (e) => {
        this.audio.init();
        this.lastMouse = { x: e.clientX, y: e.clientY };
        if (e.button === 1) {
          e.preventDefault();
          if (!this.isThirdPerson) {
            this.toggleCameraPerspective('mage');
            this.showToast('🎥 已自动切换第三人称 Q版小法师 · 按住滚轮滑动可 360° 围绕人物旋转（轻点滚轮重置视角）');
          }
          this.isMouseOrbiting = true;
          this.orbitDragMoved = 0;
          this.canvas.style.cursor = 'grabbing';
        } else if (e.button === 2) {
          this.isMouseLooking = true;
        } else if (e.button === 0) {
          if (this.portalState === 'OPEN') {
            // Left drag when portal is open lets you smoothly look around
            this.isMouseLooking = true;
          } else {
            this.isMouseDrawing = true;
            this.mouseTrail = [{ x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight }];
            this.mouseSweep = 0;
          }
        }
      });

      window.addEventListener('pointermove', (e) => {
        const dx = e.clientX - this.lastMouse.x;
        const dy = e.clientY - this.lastMouse.y;
        this.lastMouse = { x: e.clientX, y: e.clientY };
        this.mouseNorm.x = e.clientX / window.innerWidth;
        this.mouseNorm.y = e.clientY / window.innerHeight;

        if (this.isMouseOrbiting) {
          this.orbitYawOffset -= dx * 0.0072;
          this.orbitPitchOffset = THREE.MathUtils.clamp(this.orbitPitchOffset + dy * 0.0055, -0.42, 0.92);
          this.orbitDragMoved += Math.hypot(dx, dy);
          return;
        }

        if (this.isMouseLooking) {
          this.yaw -= dx * 0.0045;
          this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0038, -0.65, 0.65);
          return;
        }

        if (this.isMouseDrawing && this.portalState !== 'OPEN') {
          const nx = e.clientX / window.innerWidth;
          const ny = e.clientY / window.innerHeight;
          const prev = this.mouseTrail[this.mouseTrail.length - 1];
          this.mouseTrail.push({ x: nx, y: ny });
          if (this.mouseTrail.length > 36) this.mouseTrail.shift();

          // Compute centroid & angular sweep
          let cx = 0, cy = 0;
          for (const p of this.mouseTrail) {
            cx += p.x;
            cy += p.y;
          }
          cx /= this.mouseTrail.length;
          cy /= this.mouseTrail.length;

          let avgR = 0;
          for (const p of this.mouseTrail) {
            avgR += Math.hypot(p.x - cx, p.y - cy);
          }
          avgR /= this.mouseTrail.length;

          const vx = (nx - prev.x) * 35;
          const vy = (ny - prev.y) * 35;

          if (this.mouseTrail.length >= 5 && avgR > 0.03) {
            const a1 = Math.atan2(prev.y - cy, prev.x - cx);
            const a2 = Math.atan2(ny - cy, nx - cx);
            let dA = a2 - a1;
            while (dA > Math.PI) dA -= Math.PI * 2;
            while (dA < -Math.PI) dA += Math.PI * 2;

            if (Math.abs(dA) < 1.0) {
              this.mouseSweep += dA;
            }
          }

          const charge = Math.min(1, Math.abs(this.mouseSweep) / (Math.PI * 2.1));
          this._handleCircleCharge(nx, ny, vx, vy, charge, false);
          if (charge >= 1) {
            this.isMouseDrawing = false;
            this.mouseTrail = [];
            this.mouseSweep = 0;
            this.openPortal();
          }
        }
      });

      window.addEventListener('pointerup', (e) => {
        if (this.isMouseOrbiting) {
          if (
            this.orbitDragMoved < 6 &&
            (Math.abs(this.orbitYawOffset) > 0.02 ||
              Math.abs(this.orbitPitchOffset) > 0.02 ||
              Math.abs(this.orbitDistOffset) > 0.05)
          ) {
            this.orbitYawOffset = 0;
            this.orbitPitchOffset = 0;
            this.orbitDistOffset = 0;
            this.showToast('🎯 已重置为标准第三人称跟随视角');
          }
          this.isMouseOrbiting = false;
          this.canvas.style.cursor = '';
        }
        if (this.isMouseDrawing && this.portalState === 'CHARGING') {
          if (this.chargeProgress >= 0.72) {
            this.openPortal();
          } else {
            this.portalState = 'CLOSED';
            this.chargeProgress = 0;
            this._updateChargeUI(0);
            this.showToast('画圈幅度再大一点即可开启任意门！');
          }
        }
        this.isMouseDrawing = false;
        this.isMouseLooking = false;
      });

      // UI Buttons
      document.getElementById('btn-start-cam').addEventListener('click', async () => {
        this.audio.init();
        this.ui.startOverlay.classList.add('hidden');
        await this.toggleCamera(true);
      });

      document.getElementById('btn-start-mouse').addEventListener('click', () => {
        this.audio.init();
        this.ui.startOverlay.classList.add('hidden');
        this.showToast('✨ 按住鼠标左键在空中画圈，即可召唤奇异博士任意门！');
      });

      // Click toggles for minimal hover/click info pills
      const guidePanel = this.ui.guidePanel;
      const btnGuide = document.getElementById('btn-guide-toggle');
      if (btnGuide && guidePanel) {
        btnGuide.addEventListener('click', (e) => {
          e.stopPropagation();
          guidePanel.classList.toggle('open');
        });
        document.addEventListener('click', (e) => {
          if (guidePanel.classList.contains('open') && !guidePanel.contains(e.target)) {
            guidePanel.classList.remove('open');
          }
        });
        guidePanel.querySelectorAll('[data-guide-action]').forEach((item) => {
          item.addEventListener('click', () => {
            const action = item.getAttribute('data-guide-action');
            if (action === 'boss_redking') {
              guidePanel.classList.remove('open');
              this.enterRedKingArena();
            } else if (action === 'toggle_view') {
              this.toggleCameraPerspective();
            } else if (action === 'cam') {
              this.toggleCamera(false);
            } else if (action === 'mute') {
              this.toggleMute();
            } else if (action === 'lib') {
              guidePanel.classList.remove('open');
              this.toggleGestureLibrary();
            } else if (action === 'kangkang') {
              guidePanel.classList.remove('open');
              this.triggerKangkangUltimate();
            } else if (action === 'portal_open') {
              guidePanel.classList.remove('open');
              if (this.portalState === 'OPEN') this.rerollTargetWorld();
              else this.openPortal();
            } else if (action === 'portal_enter') {
              guidePanel.classList.remove('open');
              if (this.portalState !== 'OPEN') this.openPortal();
              setTimeout(() => this.startAutoWalkIntoPortal(), 450);
            } else if (action === 'portal_swap') {
              this.rerollTargetWorld();
            } else if (action === 'portal_close') {
              this.closePortal();
            } else {
              guidePanel.classList.remove('open');
              this.triggerCombatSkill(action);
            }
          });
        });
      }
      const worldBadge = document.getElementById('world-badge');
      if (worldBadge) {
        worldBadge.addEventListener('click', () => worldBadge.classList.toggle('expanded'));
      }

      this.ui.btnEnter.addEventListener('click', () => this.startAutoWalkIntoPortal());
      this.ui.btnSwap.addEventListener('click', () => this.rerollTargetWorld());
      this.ui.btnClose.addEventListener('click', () => this.closePortal());

      const btnOpenLibPill = document.getElementById('btn-open-lib-pill');
      if (btnOpenLibPill) {
        btnOpenLibPill.addEventListener('click', () => this.toggleGestureLibrary());
      }
      this._initCharacterPickerUI();

      if (this.ui.btnCloseLib) {
        this.ui.btnCloseLib.addEventListener('click', () => this.toggleGestureLibrary(false));
      }
      if (this.ui.libModal) {
        this.ui.libModal.addEventListener('click', (e) => {
          if (e.target === this.ui.libModal) this.toggleGestureLibrary(false);
        });
        this._initGestureLibraryUI();
      }

      document.getElementById('btn-min-cam').addEventListener('click', () => {
        document.getElementById('webcam-panel').classList.toggle('minimized');
      });
    }

    _updateMovement(dt) {
      if (this.traversingCooldown > 0) {
        this.traversingCooldown = Math.max(0, this.traversingCooldown - dt);
      }

      // Keyboard turn (Q/E or Left/Right arrows)
      if (this.keys['KeyQ'] || this.keys['ArrowLeft']) this.yaw += 1.65 * dt;
      if (this.keys['KeyE'] || this.keys['ArrowRight']) this.yaw -= 1.65 * dt;

      if (this.autoWalking && this.portalState === 'OPEN') {
        // Glide smoothly straight into the portal center!
        const toPortal = this._vTmp.copy(this.portalPos).sub(this.playerPos);
        toPortal.y = 0;
        const dist = toPortal.length();
        const targetYaw = Math.atan2(-toPortal.x, -toPortal.z);

        // Smooth shortest-angle yaw turn
        let diff = targetYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * Math.min(1, dt * 6.0);
        this.pitch += (0 - this.pitch) * Math.min(1, dt * 5.0);

        if (dist > 0.05) {
          toPortal.normalize();
          this.playerPos.addScaledVector(toPortal, 5.4 * dt);
        }
      } else {
        // Standard WASD / Up-Down movement
        const moveSpeed = 4.8 * dt;
        const forward = this._vTmp.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        const right = this._vTmp2.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

        if (this.keys['KeyW'] || this.keys['ArrowUp']) {
          this.playerPos.addScaledVector(forward, moveSpeed);
        }
        if (this.keys['KeyS'] || this.keys['ArrowDown']) {
          this.playerPos.addScaledVector(forward, -moveSpeed);
        }
        if (this.keys['KeyA']) {
          this.playerPos.addScaledVector(right, -moveSpeed);
        }
        if (this.keys['KeyD']) {
          this.playerPos.addScaledVector(right, moveSpeed);
        }
      }

      // Soft boundary so player stays within the curated low-poly world area
      this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -26, 26);
      this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -26, 22);
      this.playerPos.y = EYE_HEIGHT;

      // Apply camera transform + combined dynamic explosion/skill/boss trauma shake + FOV pressure punch!
      const shake = Math.max(
        this.ultimateVFX ? this.ultimateVFX.shakeIntensity : 0,
        this.skillsVFX ? this.skillsVFX.shakeIntensity : 0,
        this.redKingBoss ? this.redKingBoss.shakeIntensity : 0
      );
      const shakeSq = Math.min(3.2, shake * shake);
      const sx = shakeSq > 0.001 ? (Math.random() - 0.5) * 0.24 * shakeSq : 0;
      const sy = shakeSq > 0.001 ? (Math.random() - 0.5) * 0.24 * shakeSq : 0;
      const sPitch = shakeSq > 0.001 ? (Math.random() - 0.5) * 0.075 * shakeSq : 0;
      const sRoll = shakeSq > 0.001 ? (Math.random() - 0.5) * 0.095 * shakeSq : 0;

      // Dynamic FOV compression on charge & explosive FOV snap on blast!
      const fovDelta =
        (this.ultimateVFX ? this.ultimateVFX.fovOffset : 0) +
        (this.skillsVFX ? this.skillsVFX.fovOffset : 0);
      const desiredFov = THREE.MathUtils.clamp(64 + fovDelta, 44, 84);
      if (Math.abs(this.camera.fov - desiredFov) > 0.04) {
        this.camera.fov += (desiredFov - this.camera.fov) * Math.min(1, dt * 14);
        this.camera.updateProjectionMatrix();
        this.portalCamera.fov = this.camera.fov;
        this.portalCamera.updateProjectionMatrix();
      }

      // Drive radial anime/esports speedlines overlay
      if (this.ui.speedlines) {
        const slAlpha = Math.max(
          this.ultimateVFX ? this.ultimateVFX.speedlineAlpha : 0,
          this.skillsVFX ? this.skillsVFX.speedlineAlpha : 0
        );
        this.ui.speedlines.style.opacity = slAlpha > 0.02 ? slAlpha.toFixed(2) : '0';
      }

      this.camera.position.set(this.playerPos.x + sx, this.playerPos.y + sy, this.playerPos.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = this.pitch + sPitch;
      this.camera.rotation.z = sRoll;

      // Check Portal Plane Crossing (rock-solid, impossible to miss or get stuck!)
      if (this.portalState === 'OPEN' && this.portalVFX.openProgress > 0.42 && this.traversingCooldown <= 0) {
        const rel = this._vTmp.copy(this.playerPos).sub(this.portalPos);
        const invQ = this._qTmp.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -this.portalYaw);
        rel.applyQuaternion(invQ);

        const radialDist = Math.hypot(rel.x, rel.y);
        const horizDist = Math.hypot(rel.x, rel.z);
        const crossedFront = this.prevLocalZ > 0.12 && rel.z <= 0.34;
        const steppedInside = rel.z <= 0.32 && rel.z >= -0.45 && radialDist < PORTAL_RADIUS * 1.15;
        const autoArrived = this.autoWalking && horizDist < 0.52;

        if ((crossedFront || steppedInside || autoArrived) && radialDist < PORTAL_RADIUS * 1.18) {
          this._completePortalTraversal();
          return;
        }
        this.prevLocalZ = rel.z;
      }
    }

    _animate() {
      requestAnimationFrame(() => this._animate());
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      this._updateMovement(dt);

      // Update articulated 3D first-person hands (real-time webcam landmarks or procedural mouse casting!)
      const isMoving =
        this.autoWalking ||
        Boolean(
          this.keys['KeyW'] ||
          this.keys['KeyS'] ||
          this.keys['KeyA'] ||
          this.keys['KeyD'] ||
          this.keys['ArrowUp'] ||
          this.keys['ArrowDown']
        );
      this.handsRig.update(dt, elapsed, {
        isMoving,
        isMouseDrawing: this.isMouseDrawing,
        mouseNorm: this.mouseNorm,
        portalState: this.portalState,
        chargeProgress: this.chargeProgress,
      });

      // Update current world animation, KangKang Ultimate VFX, Combat Skill VFX & Red King Boss!
      this.currentWorld.update(dt, elapsed);
      this.ultimateVFX.update(dt, elapsed);
      this.skillsVFX.update(dt, elapsed, this.playerPos, this.yaw, this.pitch);
      if (this.currentWorld.isBossArena && this.redKingBoss) {
        this.redKingBoss.update(dt, elapsed);
      }

      // Seamless 3rd-person camera modes:
      // 1) Priority A: Skill Cinematic Override (e.g. 《生死狙击》 spinning Milk-Frog cyclone!)
      // 2) Priority B: User-toggled 3rd-Person Stylized Chibi Mage / Hooded Rogue / Studio Milk-Frog (Tab / P)!
      const camOv = this.skillsVFX.cameraOverride;
      if (camOv && camOv.active) {
        this.handsRig.group.visible = false;
        this.avatars.forEach((av) => (av.group.visible = false));
        const sh = Math.min(2.4, this.skillsVFX.shakeIntensity * this.skillsVFX.shakeIntensity);
        const ox = sh > 0.01 ? (Math.random() - 0.5) * 0.28 * sh : 0;
        const oy = sh > 0.01 ? (Math.random() - 0.5) * 0.28 * sh : 0;
        this.camera.position.set(camOv.pos.x + ox, camOv.pos.y + oy, camOv.pos.z);
        this.camera.lookAt(camOv.lookAt);
        if (camOv.roll) this.camera.rotateZ(camOv.roll);
      } else if (this.isThirdPerson) {
        this.handsRig.group.visible = false;
        const activeAvatar = this.heroMap[this.viewMode] || this.avatars[0];

        const avatarState = {
          playerPos: this.playerPos,
          yaw: this.yaw,
          isMoving,
          isMouseDrawing: this.isMouseDrawing,
          portalState: this.portalState,
          chargeProgress: this.chargeProgress,
          visible: true,
        };
        this.avatars.forEach((av) => {
          if (av === activeAvatar) av.update(dt, elapsed, avatarState);
          else av.group.visible = false;
        });

        // Smooth spring-damped 360° spherical orbit around character (hold middle mouse button & drag, wheel to zoom!)
        const damp = Math.min(1, dt * 14);
        this._curOrbitYaw += (this.orbitYawOffset - this._curOrbitYaw) * damp;
        this._curOrbitPitch += (this.orbitPitchOffset - this._curOrbitPitch) * damp;
        this._curOrbitDist += (this.orbitDistOffset - this._curOrbitDist) * damp;

        const baseDist = 3.45;
        const camDist = THREE.MathUtils.clamp(baseDist + this._curOrbitDist, 1.85, 6.85);
        const pivotY = 1.18;

        const orbitAz = this.yaw + this._curOrbitYaw;
        const orbitEl = THREE.MathUtils.clamp(0.26 - this.pitch * 0.55 + this._curOrbitPitch, -0.16, 1.12);
        const horizR = camDist * Math.cos(orbitEl);
        const vertY = camDist * Math.sin(orbitEl);

        // Blend cleanly between over-the-shoulder aim (when orbit = 0) and centered 360° character inspection (when orbiting!)
        const orbitBlend = Math.min(1, (Math.abs(this._curOrbitYaw) + Math.abs(this._curOrbitPitch)) * 2.8);
        const shoulderRight = 0.42 * (1 - orbitBlend);

        const fwdX = -Math.sin(this.yaw);
        const fwdZ = -Math.cos(this.yaw);
        const rgtX = Math.cos(this.yaw);
        const rgtZ = -Math.sin(this.yaw);

        // Behind vector for azimuth `orbitAz` is (+sin(orbitAz), +cos(orbitAz))
        const backX = Math.sin(orbitAz);
        const backZ = Math.cos(orbitAz);

        const shake = Math.max(
          this.ultimateVFX ? this.ultimateVFX.shakeIntensity : 0,
          this.skillsVFX ? this.skillsVFX.shakeIntensity : 0,
          this.redKingBoss ? this.redKingBoss.shakeIntensity : 0
        );
        const shSq = Math.min(2.6, shake * shake);
        const ox = shSq > 0.01 ? (Math.random() - 0.5) * 0.22 * shSq : 0;
        const oy = shSq > 0.01 ? (Math.random() - 0.5) * 0.22 * shSq : 0;

        this.camera.position.set(
          this.playerPos.x + backX * horizR + rgtX * shoulderRight + ox,
          Math.max(0.42, pivotY + vertY) + oy,
          this.playerPos.z + backZ * horizR + rgtZ * shoulderRight
        );

        const lookFwdDist = 6.5 * (1 - orbitBlend);
        const lookY = 1.42 + this.pitch * 3.8;
        this.camera.lookAt(
          this.playerPos.x + fwdX * lookFwdDist,
          lookY * (1 - orbitBlend) + pivotY * orbitBlend,
          this.playerPos.z + fwdZ * lookFwdDist
        );
      } else {
        this.handsRig.group.visible = true;
        this.avatars.forEach((av) => (av.group.visible = false));
      }

      // Determine portal VFX target open scale
      let targetOpen = 0;
      let isCharging = false;
      if (this.portalState === 'OPEN') {
        targetOpen = 1.0;
      } else if (this.portalState === 'CHARGING') {
        targetOpen = Math.max(0.14, this.chargeProgress * 0.78);
        isCharging = true;
      }

      this.portalVFX.update(dt, elapsed, targetOpen, isCharging);
      this.audio.updatePortalAmbience(
        this.portalState === 'OPEN' ? this.portalVFX.openProgress : 0,
        isCharging ? this.chargeProgress : 0
      );

      // If portal is visible, animate destination world and render it to portalRT!
      if (this.portalVFX.openProgress > 0.02) {
        this.targetWorld.update(dt, elapsed);
        this._updatePortalCameraMatrix();

        this.renderer.setRenderTarget(this.portalRT);
        this.renderer.clear();
        this.renderer.render(this.targetWorld.scene, this.portalCamera);
        this.renderer.setRenderTarget(null);
      }

      // Render main scene with live portal window!
      this.renderer.render(this.currentWorld.scene, this.camera);
    }
  }

  function bootGame() {
    if (!window.strangeGame) {
      window.strangeGame = new StrangePortalGame();
    }
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', bootGame);
  } else {
    bootGame();
  }
})();
