// Stylized Studio-Crafted Chibi Hero Roster (8 KayKit CC0 Characters with 76 Studio Animations Each + Lazy On-Demand Loading!)
(function () {
  const HERO_ROSTER = [
    { id: 'mage',             name: 'Q版小法师',  icon: '🧙', path: 'assets/models/Mage.glb',             height: 1.72, desc: '奥术巫师帽 · 悬戒秘法传人' },
    { id: 'knight',           name: '圣殿小骑士', icon: '🛡', path: 'assets/models/Knight.glb',           height: 1.72, desc: '银甲战盔 · 绝对防御守护者' },
    { id: 'rogue_hooded',     name: '兜帽小侠客', icon: '🗡', path: 'assets/models/Rogue_Hooded.glb',     height: 1.68, desc: '暗影兜帽 · 灵动穿越行者' },
    { id: 'barbarian',        name: '狂战小勇士', icon: '🪓', path: 'assets/models/Barbarian.glb',        height: 1.78, desc: '重肘猛将 · 霸气近战先锋' },
    { id: 'rogue',            name: '游侠小刺客', icon: '🏹', path: 'assets/models/Rogue.glb',            height: 1.68, desc: '轻装游侠 · 疾风迅捷射手' },
    { id: 'skeleton_mage',    name: '骷髅大法师', icon: '💀', path: 'assets/models/Skeleton_Mage.glb',    height: 1.72, desc: '冥界法袍 · 暗黑秘术大师' },
    { id: 'skeleton_warrior', name: '骸骨小武士', icon: '⚔', path: 'assets/models/Skeleton_Warrior.glb', height: 1.70, desc: '骨甲战士 · 不灭意志剑客' },
    { id: 'skeleton_rogue',   name: '暗影骷髅侠', icon: '🥷', path: 'assets/models/Skeleton_Rogue.glb',   height: 1.68, desc: '幽影刺客 · 诡秘灵动身影' },
  ];

  function createHeroShadowTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    g.addColorStop(0.0, 'rgba(0,0,0,0.62)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.24)');
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function createArcaneMandalaTex() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const mid = 128;
    ctx.strokeStyle = '#ffd15c';
    ctx.shadowColor = '#ff7b00';
    ctx.shadowBlur = 14;
    [110, 96, 68, 40].forEach((r, i) => {
      ctx.lineWidth = i % 2 === 0 ? 4 : 2;
      ctx.beginPath();
      ctx.arc(mid, mid, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    for (let k = 0; k < 2; k++) {
      ctx.save();
      ctx.translate(mid, mid);
      ctx.rotate((k * Math.PI) / 4);
      ctx.lineWidth = 3;
      ctx.strokeRect(-68, -68, 136, 136);
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Map every gesture skill to an authentic studio-animated KayKit animation clip!
  const SKILL_ANIM_MAP = {
    tiga:       { clip: 'Spellcast_Shoot',          color: 0x48e8ff, both: true },
    gun:        { clip: '1H_Ranged_Shooting',       color: 0xffcf48, both: false },
    thumbsup:   { clip: 'Cheer',                    color: 0xffd245, both: true },
    thumbsdown: { clip: '2H_Melee_Attack_Slice',    color: 0xb828ff, both: false },
    crossx:     { clip: '2H_Melee_Attack_Slice',    color: 0xff2418, both: true },
    six:        { clip: 'Cheer',                    color: 0xffb830, both: false },
    six_double: { clip: 'Cheer',                    color: 0xff3ca8, both: true },
    repulsor:   { clip: 'Spellcast_Shoot',          color: 0x52ecff, both: false },
    shield:     { clip: 'Blocking',                 color: 0x3ef0ff, both: true },
    heart:      { clip: 'Cheer',                    color: 0xff5eb8, both: true },
    spider:     { clip: 'Spellcast_Shoot',          color: 0xd6f6ff, both: false },
    ok:         { clip: 'Interact',                 color: 0xffc83b, both: false },
    elbow:      { clip: '2H_Melee_Attack_Spinning', color: 0xff6228, both: true },
  };

  class PlayableHeroRig {
    constructor(spec, opts = {}) {
      this.spec = spec;
      this.glbPath = spec.path;
      this.targetHeight = spec.height || 1.72;
      this.onLoaded = opts.onLoaded || null;

      this.group = new THREE.Group();
      this.group.visible = false;

      this.modelWrap = new THREE.Group();
      this.group.add(this.modelWrap);

      this.model = null;
      this.mixer = null;
      this.actions = {};
      this.activeAnim = '';
      this.bones = {};
      this.loading = false;
      this.ready = false;

      this.activeSkill = null;
      this.skillTimer = 0;
      this.skillElapsed = 0;
      this.kangkangTimer = 0;
      this.latestWebcamHands = [];
      this.lastWebcamTime = 0;

      // Grounded soft contact shadow + glowing golden summoning ring (visible while GLB downloads!)
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.45, 1.45),
        new THREE.MeshBasicMaterial({ map: createHeroShadowTexture(), transparent: true, opacity: 0.8, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.025;
      this.group.add(shadow);

      this.summonRingMat = new THREE.MeshBasicMaterial({
        map: createArcaneMandalaTex(),
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.summonRing = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), this.summonRingMat);
      this.summonRing.rotation.x = -Math.PI / 2;
      this.summonRing.position.y = 0.05;
      this.group.add(this.summonRing);
      this.retryCount = 0;

      // Hand magic aura & Doctor Strange Mandala attached cleanly to KayKit handslot bones!
      this.mandalaMat = new THREE.MeshBasicMaterial({
        map: createArcaneMandalaTex(),
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.mandalaMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), this.mandalaMat);

      this.glowLMat = new THREE.MeshBasicMaterial({
        color: 0xffaa28,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.glowRMat = new THREE.MeshBasicMaterial({
        color: 0xffaa28,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.glowL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), this.glowLMat);
      this.glowR = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), this.glowRMat);

      this.curCam = { lx: 0, lz: 0, rx: 0, rz: 0 };

      if (opts.preload) {
        this.ensureLoaded();
      }
    }

    ensureLoaded() {
      if (this.ready || this.loading) return;
      const loader = window.PBRKit?.getGLTFLoader?.() || (THREE.GLTFLoader ? new THREE.GLTFLoader() : null);
      if (!loader) return;
      this.loading = true;

      loader.load(
        this.glbPath,
        (gltf) => {
          const model = gltf.scene;

          // Compute exact world bounding box & normalize height + seat feet cleanly on y = 0!
          model.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const scale = size.y > 0.01 ? this.targetHeight / size.y : 0.72;
          model.scale.setScalar(scale);
          // KayKit characters face +Z natively -> rotate PI to face -Z (forward along camera aim!)
          model.rotation.y = Math.PI;
          model.position.set(center.x * scale, -box.min.y * scale, center.z * scale);

          model.traverse((obj) => {
            if (obj.isMesh && obj.material) {
              obj.frustumCulled = false;
              const mat = obj.material;
              if (mat.roughness !== undefined) mat.roughness = 0.56;
              if (mat.metalness !== undefined) mat.metalness = 0.08;
              if (mat.envMapIntensity !== undefined) mat.envMapIntensity = 1.15;
            }
            if (obj.isBone || obj.name) {
              this.bones[obj.name] = obj;
            }
          });

          // Attach glowing hand orbs & Eldritch Mandala cleanly to KayKit handslot bones!
          const lHand = this.bones['handslot.l'] || this.bones['hand.l'];
          const rHand = this.bones['handslot.r'] || this.bones['hand.r'];
          if (lHand) {
            this.glowL.position.set(0, 0.05, 0.08);
            lHand.add(this.glowL);
            this.mandalaMesh.position.set(0, 0.14, 0.24);
            lHand.add(this.mandalaMesh);
          }
          if (rHand) {
            this.glowR.position.set(0, 0.05, 0.08);
            rHand.add(this.glowR);
          }

          this.model = model;
          this.modelWrap.add(model);

          // Setup AnimationMixer with all 76 studio-crafted KayKit clips!
          this.mixer = new THREE.AnimationMixer(model);
          (gltf.animations || []).forEach((clip) => {
            const act = this.mixer.clipAction(clip);
            this.actions[clip.name] = act;
          });

          this._playClip('Idle', true);
          this.loading = false;
          this.ready = true;
          this.summonRing.visible = false;
          if (this.onLoaded) this.onLoaded(this);
        },
        undefined,
        () => {
          this.loading = false;
          if (this.retryCount < 2) {
            this.retryCount++;
            setTimeout(() => this.ensureLoaded(), 900);
          }
        }
      );
    }

    _playClip(name, loop = true, fade = 0.18) {
      const targetName = this.actions[name] ? name : this.actions['Idle'] ? 'Idle' : Object.keys(this.actions)[0];
      if (!targetName || !this.actions[targetName]) return;
      if (this.activeAnim === targetName && loop) return;

      const prev = this.actions[this.activeAnim];
      const next = this.actions[targetName];
      next.reset();
      next.setEffectiveTimeScale(1);
      next.setEffectiveWeight(1);
      next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      next.clampWhenFinished = !loop;
      next.play();
      if (prev && prev !== next) {
        prev.crossFadeTo(next, fade, true);
      }
      this.activeAnim = targetName;
    }

    setWebcamHands(handsTyped) {
      this.latestWebcamHands = handsTyped || [];
      if (this.latestWebcamHands.length > 0) this.lastWebcamTime = performance.now();
    }

    triggerSkill(skillId, duration) {
      this.activeSkill = skillId;
      this.skillTimer = duration;
      this.skillElapsed = 0;
      const spec = SKILL_ANIM_MAP[skillId];
      if (spec && this.ready) {
        this._playClip(spec.clip, true, 0.12);
      }
    }

    triggerKangkang(duration = 2.6) {
      this.kangkangTimer = duration;
      if (this.ready) {
        this._playClip('Spellcast_Raise', true, 0.12);
      }
    }

    update(dt, elapsed, state) {
      const {
        playerPos,
        yaw = 0,
        isMoving = false,
        isMouseDrawing = false,
        portalState = 'CLOSED',
        visible = false,
      } = state;

      this.group.visible = visible;
      if (!visible) return;
      if (!this.ready) {
        this.ensureLoaded();
        this.group.position.set(playerPos.x, 0, playerPos.z);
        this.group.rotation.y = yaw;
        this.summonRing.visible = true;
        this.summonRing.rotation.z = elapsed * 2.5;
        return;
      }

      const cdt = Math.min(dt, 0.05);
      this.group.position.set(playerPos.x, 0, playerPos.z);
      this.group.rotation.y = yaw;

      if (this.kangkangTimer > 0) this.kangkangTimer = Math.max(0, this.kangkangTimer - cdt);
      if (this.skillTimer > 0) {
        this.skillTimer = Math.max(0, this.skillTimer - cdt);
        this.skillElapsed += cdt;
        if (this.skillTimer <= 0) this.activeSkill = null;
      }

      let glowL = 0, glowR = 0, glowCol = 0xffaa28, mandalaAlpha = 0;
      if (this.kangkangTimer > 0) {
        this._playClip('Spellcast_Raise', true, 0.14);
        glowL = glowR = 0.95;
        glowCol = 0xff2818;
        mandalaAlpha = 0.7;
      } else if (this.activeSkill && SKILL_ANIM_MAP[this.activeSkill]) {
        const spec = SKILL_ANIM_MAP[this.activeSkill];
        this._playClip(spec.clip, true, 0.14);
        glowR = 0.95;
        if (spec.both) glowL = 0.95;
        glowCol = spec.color;
        if (this.activeSkill === 'shield' || this.activeSkill === 'tiga') mandalaAlpha = 0.55;
      } else if (isMouseDrawing || portalState === 'CHARGING') {
        this._playClip('Spellcasting', true, 0.16);
        glowL = 0.55;
        glowR = 0.95;
        glowCol = 0xff9818;
        mandalaAlpha = 0.9;
      } else if (isMoving) {
        this._playClip('Running_A', true, 0.18);
      } else {
        this._playClip('Idle', true, 0.22);
      }

      if (this.mixer) this.mixer.update(cdt);

      const useLiveWebcam =
        !this.activeSkill &&
        this.kangkangTimer <= 0 &&
        !isMouseDrawing &&
        portalState !== 'CHARGING' &&
        this.latestWebcamHands.length > 0 &&
        performance.now() - this.lastWebcamTime < 900;

      let tlx = 0, tlz = 0, trx = 0, trz = 0;
      if (useLiveWebcam) {
        this.latestWebcamHands.forEach((item) => {
          const lm = item.lm || item;
          const side = item.side || (lm[9].x < 0.5 ? 'left' : 'right');
          const elev = THREE.MathUtils.clamp((0.8 - lm[9].y) * 1.45, 0, 1.35);
          const spread = (lm[9].x - 0.5) * 0.9;
          if (side === 'left') {
            tlx = -elev;
            tlz = spread * 0.5;
            glowL = 0.32;
          } else {
            trx = -elev;
            trz = -spread * 0.5;
            glowR = 0.32;
          }
        });
      }

      const k = 1 - Math.exp(-cdt * 11);
      this.curCam.lx += (tlx - this.curCam.lx) * k;
      this.curCam.lz += (tlz - this.curCam.lz) * k;
      this.curCam.rx += (trx - this.curCam.rx) * k;
      this.curCam.rz += (trz - this.curCam.rz) * k;

      const uL = this.bones['upperarm.l'];
      const uR = this.bones['upperarm.r'];
      if (uL && Math.abs(this.curCam.lx) > 0.01) {
        uL.rotation.x += this.curCam.lx;
        uL.rotation.z += this.curCam.lz;
      }
      if (uR && Math.abs(this.curCam.rx) > 0.01) {
        uR.rotation.x += this.curCam.rx;
        uR.rotation.z += this.curCam.rz;
      }

      this.glowLMat.color.setHex(glowCol);
      this.glowRMat.color.setHex(glowCol);
      this.glowLMat.opacity += (glowL - this.glowLMat.opacity) * k;
      this.glowRMat.opacity += (glowR - this.glowRMat.opacity) * k;
      this.mandalaMat.opacity += (mandalaAlpha - this.mandalaMat.opacity) * k;
      this.mandalaMesh.rotation.z = elapsed * 2.4;
    }
  }

  window.HERO_ROSTER = HERO_ROSTER;
  window.PlayableHeroRig = PlayableHeroRig;
})();
