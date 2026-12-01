// Real 3A Studio-Rigged Playable Humanoid Hero (Soldier.glb with Mixamo Skeleton + AnimationMixer + Live Gesture Acting!)
(function () {
  function createHeroShadowTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    g.addColorStop(0.0, 'rgba(0,0,0,0.68)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.28)');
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

  class PlayableHeroRig {
    constructor() {
      this.group = new THREE.Group();
      this.group.visible = false;

      this.model = null;
      this.mixer = null;
      this.actions = {};
      this.activeAnim = 'Idle';
      this.bones = {};
      this.ready = false;

      this.activeSkill = null;
      this.skillTimer = 0;
      this.skillElapsed = 0;
      this.kangkangTimer = 0;
      this.latestWebcamHands = [];
      this.lastWebcamTime = 0;

      // Smooth damped upper-body additive gesture offsets
      this.curPose = { lx: 0, lz: 0, rx: 0, rz: 0, lfx: 0, rfx: 0, spx: 0 };

      // Grounded soft contact shadow
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 1.5),
        new THREE.MeshBasicMaterial({ map: createHeroShadowTexture(), transparent: true, opacity: 0.85, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.025;
      this.group.add(shadow);

      // Hand magic aura & Doctor Strange Mandala attached to hands once loaded!
      this.mandalaMat = new THREE.MeshBasicMaterial({
        map: createArcaneMandalaTex(),
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.mandalaMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), this.mandalaMat);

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
      this.glowL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), this.glowLMat);
      this.glowR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), this.glowRMat);

      this._loadSoldierGLB();
    }

    _loadSoldierGLB() {
      const loader = window.PBRKit?.getGLTFLoader?.() || (THREE.GLTFLoader ? new THREE.GLTFLoader() : null);
      if (!loader) return;

      loader.load(
        'assets/models/Soldier.glb',
        (gltf) => {
          const model = gltf.scene;
          // Soldier.glb faces -Z natively! Scale to true 1.80m heroic height!
          model.scale.setScalar(1.04);
          model.traverse((obj) => {
            if (obj.isMesh && obj.material) {
              obj.frustumCulled = false;
              if (obj.material.envMapIntensity !== undefined) {
                obj.material.envMapIntensity = 1.25;
              }
            }
            if (obj.isBone) {
              this.bones[obj.name] = obj;
            }
          });

          // Attach glowing hand orbs & Eldritch Mandala right to the Mixamo hand bones!
          const lHand = this.bones['mixamorigLeftHand'];
          const rHand = this.bones['mixamorigRightHand'];
          if (lHand) {
            this.glowL.scale.setScalar(95); // Soldier Mixamo rig uses cm bone space (~0.01 scale)
            lHand.add(this.glowL);
            this.mandalaMesh.scale.setScalar(95);
            this.mandalaMesh.position.set(0, 14, 10);
            lHand.add(this.mandalaMesh);
          }
          if (rHand) {
            this.glowR.scale.setScalar(95);
            rHand.add(this.glowR);
          }

          this.model = model;
          this.group.add(model);

          // Setup real motion-captured Idle / Walk / Run skeletal AnimationMixer!
          this.mixer = new THREE.AnimationMixer(model);
          (gltf.animations || []).forEach((clip) => {
            const act = this.mixer.clipAction(clip);
            this.actions[clip.name] = act;
          });
          if (this.actions['Idle']) {
            this.actions['Idle'].play();
            this.activeAnim = 'Idle';
          }
          this.ready = true;
        },
        undefined,
        () => {}
      );
    }

    _switchAnim(name) {
      if (!this.actions[name] || this.activeAnim === name) return;
      const prev = this.actions[this.activeAnim];
      const next = this.actions[name];
      next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      if (prev) prev.crossFadeTo(next, 0.22, true);
      this.activeAnim = name;
    }

    setWebcamHands(handsTyped) {
      this.latestWebcamHands = handsTyped || [];
      if (this.latestWebcamHands.length > 0) this.lastWebcamTime = performance.now();
    }

    triggerSkill(skillId, duration) {
      this.activeSkill = skillId;
      this.skillTimer = duration;
      this.skillElapsed = 0;
    }

    triggerKangkang(duration = 2.6) {
      this.kangkangTimer = duration;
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
      if (!visible || !this.ready) return;

      const cdt = Math.min(dt, 0.05);
      this.group.position.set(playerPos.x, 0, playerPos.z);
      this.group.rotation.y = yaw;

      if (this.kangkangTimer > 0) this.kangkangTimer = Math.max(0, this.kangkangTimer - cdt);
      if (this.skillTimer > 0) {
        this.skillTimer = Math.max(0, this.skillTimer - cdt);
        this.skillElapsed += cdt;
        if (this.skillTimer <= 0) this.activeSkill = null;
      }

      // Switch real motion-captured locomotion clips smoothly!
      this._switchAnim(isMoving ? (this.actions['Run'] ? 'Run' : 'Walk') : 'Idle');
      if (this.mixer) this.mixer.update(cdt);

      // Compute upper-body gesture pose targets (applied cleanly onto Mixamo Arm/ForeArm/Spine bones!)
      let target = { lx: 0, lz: 0, rx: 0, rz: 0, lfx: 0, rfx: 0, spx: 0 };
      let overrideWeight = 0;
      let glowL = 0, glowR = 0, glowCol = 0xffaa28, mandalaAlpha = 0;

      const useLiveWebcam =
        !this.activeSkill &&
        this.kangkangTimer <= 0 &&
        this.latestWebcamHands.length > 0 &&
        performance.now() - this.lastWebcamTime < 900;

      if (this.kangkangTimer > 0) {
        overrideWeight = 1;
        target = { lx: -0.95, lz: 0.55, rx: -0.95, rz: -0.55, lfx: 0.75, rfx: 0.75, spx: -0.14 };
        glowL = glowR = 0.95;
        glowCol = 0xff2818;
      } else if (this.activeSkill === 'tiga') {
        overrideWeight = 1;
        const st = this.skillElapsed;
        if (st < 0.26) target = { lx: -0.8, lz: 0.65, rx: -0.8, rz: -0.65, lfx: 0.9, rfx: 0.9, spx: 0.05 };
        else if (st < 0.54) target = { lx: -0.15, lz: -0.85, rx: -0.15, rz: 0.85, lfx: 0.1, rfx: 0.1, spx: -0.12 };
        else target = { lx: -0.92, lz: 0.65, rx: -1.35, rz: -0.1, lfx: 0.4, rfx: 0.05, spx: -0.08 };
        glowL = glowR = 0.95;
        glowCol = 0x48e8ff;
      } else if (this.activeSkill === 'gun') {
        overrideWeight = 1;
        const kick = Math.exp(-((this.skillElapsed % 0.155) / 0.155) * 6.0) * 0.24;
        target = { lx: -0.35, lz: 0.2, rx: -1.15 - kick, rz: -0.12, lfx: 0.5, rfx: 0.08, spx: -kick * 0.2 };
        glowR = 0.9;
        glowCol = 0xffcf48;
      } else if (this.activeSkill === 'thumbsup' || this.activeSkill === 'thumbsdown') {
        overrideWeight = 1;
        target = { lx: 0, lz: 0, rx: this.activeSkill === 'thumbsup' ? -1.3 : -0.85, rz: -0.15, lfx: 0, rfx: 0.15, spx: 0 };
        glowR = 0.9;
        glowCol = this.activeSkill === 'thumbsup' ? 0xffd245 : 0xb828ff;
      } else if (this.activeSkill === 'crossx') {
        overrideWeight = 1;
        const slash = this.skillElapsed >= 0.30;
        target = slash
          ? { lx: -0.75, lz: -0.85, rx: -0.75, rz: 0.85, lfx: 0.1, rfx: 0.1, spx: 0.16 }
          : { lx: -0.95, lz: 0.7, rx: -0.95, rz: -0.7, lfx: 0.8, rfx: 0.8, spx: -0.1 };
        glowL = glowR = 0.95;
        glowCol = 0xff2418;
      } else if (this.activeSkill === 'six' || this.activeSkill === 'six_double') {
        overrideWeight = 1;
        const rock = Math.sin(elapsed * 22) * 0.22;
        target = {
          lx: this.activeSkill === 'six_double' ? -1.15 : 0,
          lz: this.activeSkill === 'six_double' ? -0.25 + rock : 0,
          rx: -1.15,
          rz: 0.25 - rock,
          lfx: 0.25,
          rfx: 0.25,
          spx: 0,
        };
        glowR = 0.95;
        if (this.activeSkill === 'six_double') glowL = 0.95;
        glowCol = this.activeSkill === 'six_double' ? 0xff3ca8 : 0xffb830;
      } else if (this.activeSkill === 'repulsor') {
        overrideWeight = 1;
        target = { lx: 0.15, lz: -0.2, rx: -1.25, rz: -0.08, lfx: 0.2, rfx: 0.04, spx: -0.1 };
        glowR = 1.0;
        glowCol = 0x52ecff;
      } else if (this.activeSkill === 'shield') {
        overrideWeight = 1;
        target = { lx: -1.15, lz: -0.18, rx: -1.15, rz: 0.18, lfx: 0.12, rfx: 0.12, spx: -0.06 };
        glowL = glowR = 0.92;
        glowCol = 0x3ef0ff;
      } else if (this.activeSkill === 'heart') {
        overrideWeight = 1;
        target = { lx: -1.25, lz: 0.55, rx: -1.25, rz: -0.55, lfx: 0.85, rfx: 0.85, spx: 0 };
        glowL = glowR = 0.9;
        glowCol = 0xff5eb8;
      } else if (this.activeSkill === 'spider' || this.activeSkill === 'ok') {
        overrideWeight = 1;
        target = { lx: 0, lz: 0, rx: -1.22, rz: -0.1, lfx: 0, rfx: 0.1, spx: 0.08 };
        glowR = 0.92;
        glowCol = this.activeSkill === 'spider' ? 0xd6f6ff : 0xffc83b;
      } else if (isMouseDrawing || portalState === 'CHARGING') {
        overrideWeight = 1;
        target = {
          lx: -1.05,
          lz: -0.1,
          rx: -1.15 + Math.sin(elapsed * 8.5) * 0.35,
          rz: -0.12 + Math.cos(elapsed * 8.5) * 0.35,
          lfx: 0.2,
          rfx: 0.15,
          spx: 0,
        };
        mandalaAlpha = 0.9;
        glowR = 0.95;
        glowCol = 0xff9818;
      } else if (useLiveWebcam) {
        overrideWeight = 0.85;
        this.latestWebcamHands.forEach((item) => {
          const lm = item.lm || item;
          const side = item.side || (lm[9].x < 0.5 ? 'left' : 'right');
          const elev = THREE.MathUtils.clamp((0.82 - lm[9].y) * 1.65, 0, 1.55);
          const spread = (lm[9].x - 0.5) * 0.9;
          if (side === 'left') {
            target.lx = -elev;
            target.lz = -spread;
            target.lfx = 0.25;
            glowL = 0.35;
          } else {
            target.rx = -elev;
            target.rz = -spread;
            target.rfx = 0.25;
            glowR = 0.35;
          }
        });
      }

      const k = 1 - Math.exp(-cdt * 12);
      Object.keys(this.curPose).forEach((key) => {
        this.curPose[key] += (target[key] * overrideWeight - this.curPose[key]) * k;
      });

      // Layer gesture bone rotations cleanly over Mixamo AnimationMixer!
      const bLA = this.bones['mixamorigLeftArm'];
      const bRA = this.bones['mixamorigRightArm'];
      const bLF = this.bones['mixamorigLeftForeArm'];
      const bRF = this.bones['mixamorigRightForeArm'];
      const bSP = this.bones['mixamorigSpine1'];

      if (bLA) {
        bLA.rotation.x += this.curPose.lx;
        bLA.rotation.z += this.curPose.lz;
      }
      if (bRA) {
        bRA.rotation.x += this.curPose.rx;
        bRA.rotation.z += this.curPose.rz;
      }
      if (bLF) bLF.rotation.x += this.curPose.lfx;
      if (bRF) bRF.rotation.x += this.curPose.rfx;
      if (bSP) bSP.rotation.x += this.curPose.spx;

      this.glowLMat.color.setHex(glowCol);
      this.glowRMat.color.setHex(glowCol);
      this.glowLMat.opacity += (glowL - this.glowLMat.opacity) * k;
      this.glowRMat.opacity += (glowR - this.glowRMat.opacity) * k;
      this.mandalaMat.opacity += (mandalaAlpha - this.mandalaMat.opacity) * k;
      this.mandalaMesh.rotation.z = elapsed * 2.5;
    }
  }

  window.PlayableHeroRig = PlayableHeroRig;
})();
