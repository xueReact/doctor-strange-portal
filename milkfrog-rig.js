// Studio-Sculpted Animated 3D Milk-Frog (奶蛙) Playable Character Rig (Quaternius Frog.glb reskinned in authentic Milk-Frog Butter-Yellow & Cream PBR!)
(function () {
  function createContactShadowTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    g.addColorStop(0.0, 'rgba(0, 0, 0, 0.62)');
    g.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function createFrogMandalaTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const mid = 128;
    ctx.strokeStyle = '#ffcf54';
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

  // Apply warm Milk-Frog (奶蛙) Butter-Yellow & Cream PBR materials onto studio-sculpted Frog.glb!
  function applyMilkFrogPalette(root) {
    root.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      obj.frustumCulled = false;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const nextMats = mats.map((m) => {
        const mat = m.clone();
        const nm = (mat.name || '').toLowerCase();
        if (nm.includes('green')) {
          // Creamy butter-yellow Milk-Frog hide!
          mat.color.setHex(0xf8cb3e);
          mat.roughness = 0.44;
          mat.metalness = 0.04;
        } else if (nm.includes('yellow')) {
          // Soft warm milk-cream belly & cheeks!
          mat.color.setHex(0xfaecd0);
          mat.roughness = 0.50;
          mat.metalness = 0.02;
        } else if (nm.includes('red')) {
          // Cute coral-pink mouth / tongue
          mat.color.setHex(0xf26c7a);
          mat.roughness = 0.34;
          mat.metalness = 0.02;
        } else if (nm.includes('black')) {
          // Glossy expressive dark pupils
          mat.color.setHex(0x11151b);
          mat.roughness = 0.14;
          mat.metalness = 0.12;
        }
        if (mat.envMapIntensity !== undefined) mat.envMapIntensity = 1.25;
        return mat;
      });
      obj.material = Array.isArray(obj.material) ? nextMats : nextMats[0];
    });
  }

  const SKILL_FROG_MAP = {
    tiga:       { anim: 'Frog_Attack', color: 0x48e8ff },
    gun:        { anim: 'Frog_Attack', color: 0xffcf48 },
    thumbsup:   { anim: 'Frog_Jump',   color: 0xffd245 },
    thumbsdown: { anim: 'Frog_Attack', color: 0xb828ff },
    crossx:     { anim: 'Frog_Attack', color: 0xff2418 },
    six:        { anim: 'Frog_Jump',   color: 0xffb830 },
    six_double: { anim: 'Frog_Jump',   color: 0xff3ca8 },
    repulsor:   { anim: 'Frog_Attack', color: 0x52ecff },
    shield:     { anim: 'Frog_Idle',   color: 0x3ef0ff },
    heart:      { anim: 'Frog_Jump',   color: 0xff5eb8 },
    spider:     { anim: 'Frog_Attack', color: 0xd6f6ff },
    ok:         { anim: 'Frog_Jump',   color: 0xffc83b },
    elbow:      { anim: 'Frog_Attack', color: 0xff6228 },
  };

  class PlayableMilkFrogRig {
    constructor() {
      this.group = new THREE.Group();
      this.group.visible = false;

      this.modelWrap = new THREE.Group();
      this.group.add(this.modelWrap);

      this.model = null;
      this.mixer = null;
      this.actions = {};
      this.activeAnim = '';
      this.ready = false;

      this.activeSkill = null;
      this.skillTimer = 0;
      this.skillElapsed = 0;
      this.kangkangTimer = 0;
      this.latestWebcamHands = [];
      this.lastWebcamTime = 0;

      // Grounded soft contact shadow
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.75, 1.75),
        new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.78, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.025;
      this.group.add(shadow);

      // Floating Arcane Mandala + Energy Aura ring in front of the studio Frog during spells!
      this.mandalaMat = new THREE.MeshBasicMaterial({
        map: createFrogMandalaTexture(),
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.mandalaMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), this.mandalaMat);
      this.mandalaMesh.position.set(0, 0.82, -0.95);
      this.group.add(this.mandalaMesh);

      this.auraMat = new THREE.MeshBasicMaterial({
        color: 0xffaa28,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.auraRing = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.92, 36), this.auraMat);
      this.auraRing.rotation.x = -Math.PI / 2;
      this.auraRing.position.y = 0.06;
      this.group.add(this.auraRing);

      this._loadStudioFrogGLB();
    }

    _loadStudioFrogGLB() {
      const loader = window.PBRKit?.getGLTFLoader?.() || (THREE.GLTFLoader ? new THREE.GLTFLoader() : null);
      if (!loader) return;

      loader.load(
        'assets/models/Frog.glb',
        (gltf) => {
          const model = gltf.scene;
          applyMilkFrogPalette(model);

          // Auto-normalize studio Frog to cute chunky 1.18m height, seated cleanly on y = 0, facing -Z!
          model.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const scale = size.y > 0.001 ? 1.18 / size.y : 0.72;
          model.scale.setScalar(scale);
          model.rotation.y = Math.PI;
          model.position.set(center.x * scale, -box.min.y * scale, center.z * scale);

          this.model = model;
          this.modelWrap.add(model);

          this.mixer = new THREE.AnimationMixer(model);
          (gltf.animations || []).forEach((clip) => {
            const act = this.mixer.clipAction(clip);
            // Store by both full name and short suffix (e.g. 'Frog_Idle', 'Frog_Jump', 'Frog_Attack')
            this.actions[clip.name] = act;
            const shortName = clip.name.includes('|') ? clip.name.split('|').pop() : clip.name;
            this.actions[shortName] = act;
          });

          this._playClip('Frog_Idle', true);
          this.ready = true;
        },
        undefined,
        () => {}
      );
    }

    _playClip(name, loop = true, fade = 0.16) {
      const act = this.actions[name] || this.actions['Frog_Idle'];
      if (!act) return;
      if (this.activeAnim === name && loop) return;
      const prev = this.actions[this.activeAnim];
      act.reset();
      act.setEffectiveTimeScale(1);
      act.setEffectiveWeight(1);
      act.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      act.clampWhenFinished = !loop;
      act.play();
      if (prev && prev !== act) prev.crossFadeTo(act, fade, true);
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
      const spec = SKILL_FROG_MAP[skillId];
      if (spec && this.ready) this._playClip(spec.anim, true, 0.1);
    }

    triggerKangkang(duration = 2.6) {
      this.kangkangTimer = duration;
      if (this.ready) this._playClip('Frog_Attack', true, 0.1);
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

      let auraAlpha = 0, mandalaAlpha = 0, auraCol = 0xffaa28;
      if (this.kangkangTimer > 0) {
        this._playClip('Frog_Attack', true, 0.12);
        auraAlpha = 0.9;
        mandalaAlpha = 0.85;
        auraCol = 0xff2818;
      } else if (this.activeSkill && SKILL_FROG_MAP[this.activeSkill]) {
        const spec = SKILL_FROG_MAP[this.activeSkill];
        this._playClip(spec.anim, true, 0.12);
        auraAlpha = 0.8;
        mandalaAlpha = this.activeSkill === 'shield' ? 0.85 : 0.45;
        auraCol = spec.color;
      } else if (isMouseDrawing || portalState === 'CHARGING') {
        this._playClip('Frog_Jump', true, 0.14);
        auraAlpha = 0.75;
        mandalaAlpha = 0.92;
        auraCol = 0xff9818;
      } else if (isMoving) {
        this._playClip('Frog_Jump', true, 0.14);
      } else {
        this._playClip('Frog_Idle', true, 0.2);
      }

      if (this.mixer) this.mixer.update(cdt);

      // Expressive lean & squash-stretch synced to webcam hand height when live!
      let targetTilt = 0;
      const useLiveWebcam =
        !this.activeSkill &&
        this.kangkangTimer <= 0 &&
        this.latestWebcamHands.length > 0 &&
        performance.now() - this.lastWebcamTime < 900;
      if (useLiveWebcam) {
        const avgY = this.latestWebcamHands.reduce((s, h) => s + (h.lm || h)[9].y, 0) / this.latestWebcamHands.length;
        targetTilt = THREE.MathUtils.clamp((0.55 - avgY) * 0.55, -0.22, 0.35);
        auraAlpha = Math.max(auraAlpha, 0.28);
      }
      const k = 1 - Math.exp(-cdt * 10);
      this.modelWrap.rotation.x += (targetTilt - this.modelWrap.rotation.x) * k;

      this.auraMat.color.setHex(auraCol);
      this.auraMat.opacity += (auraAlpha - this.auraMat.opacity) * k;
      this.auraRing.rotation.z = elapsed * 2.1;

      this.mandalaMat.opacity += (mandalaAlpha - this.mandalaMat.opacity) * k;
      this.mandalaMesh.rotation.z = elapsed * 2.6;
    }
  }

  window.applyMilkFrogPalette = applyMilkFrogPalette;
  window.PlayableMilkFrogRig = PlayableMilkFrogRig;
})();
