// 《魔导秘典 · 魔杖练习场》 Main Engine
// First-person Wizard Practice Courtyard + Open-Source Skinned 3D Grimoire Book + Ornate 3D Magic Wand
// + Left-Hand Palm Flip Page Turn + Right-Hand Pen-Wand Forward Poke Casting!
(function () {
  function createNightSkyMat() {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec3 vDir;
        float hash31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
        void main() {
          float y = clamp(vDir.y, 0.0, 1.0);
          vec3 col = mix(mix(vec3(0.11, 0.15, 0.28), vec3(0.05, 0.09, 0.20), smoothstep(0.0, 0.36, y)),
                         vec3(0.02, 0.03, 0.08), smoothstep(0.28, 0.9, y));
          if (y > 0.04) {
            float s = hash31(floor(vDir * 220.0));
            if (s > 0.992) col += vec3(0.92, 0.96, 1.0) * smoothstep(0.992, 1.0, s) * 1.2 * smoothstep(0.04, 0.26, y);
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  class GrimoirePracticeApp {
    constructor() {
      this.canvas = document.getElementById('grimoire-canvas');
      this.audio = new window.MagicWorldAudio();
      this.inTitle = true;

      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.4));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 0.98;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x0b1020, 0.0085);

      this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.05, 600);
      this.camera.position.set(0, 3.2, 14.5);
      this.yaw = 0;
      this.pitch = -0.04;
      this.scene.add(this.camera);

      this.vfx = new window.CinematicVFXEngine(this.scene);
      this.glowTex = new THREE.TextureLoader().load('assets/vfx/spark_06.png');

      this._setupLights();
      this._buildPracticeCourtyard();
      this._setupGrimoireAndWand();

      // Input & Tracking State
      this.aimNdc = { x: 0, y: 0 };
      this.usingWebcamAim = false;
      this.lastCamAimMs = 0;
      this.isRightDragging = false;
      this.lastMouse = { x: 0, y: 0 };
      this.shakeMag = 0;
      this._pageEmitterTimer = 0;

      this._syncSpellUI();
      this._initGestures();
      this._bindEvents();

      this.clock = new THREE.Clock();
      this._animate();
    }

    _setupLights() {
      this.hemi = new THREE.HemisphereLight(0x7ca2e0, 0x221b26, 0.78);
      this.scene.add(this.hemi);

      this.moonLight = new THREE.DirectionalLight(0xc2dcff, 1.05);
      this.moonLight.position.set(22, 36, 18);
      this.scene.add(this.moonLight);

      // Dedicated warm candlelight mounted in camera space so the open Grimoire pages & sculpted wand look museum-lit!
      this.bookLight = new THREE.PointLight(0xffdfa8, 1.35, 3.5);
      this.bookLight.position.set(-0.08, 0.25, -0.45);
      this.camera.add(this.bookLight);

      if (window.PBRKit?.buildSceneEnvMap) {
        try {
          this.scene.environment = window.PBRKit.buildSceneEnvMap(this.renderer, {
            zenith: '#1a284c', horizon: '#5a5068', ground: '#18141c',
          });
        } catch (_) {}
      }
    }

    // Simple, atmospheric candlelit Wizard Stone Practice Courtyard + 10 Enchanted Targets
    _buildPracticeCourtyard() {
      this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(320, 24, 16), createNightSkyMat()));

      const flagTex = window.PBRKit?.createFlagstoneTextures?.(16, 16);
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(48, 64),
        new THREE.MeshStandardMaterial({
          color: 0x3b4052,
          map: flagTex?.map || null,
          bumpMap: flagTex?.bumpMap || null,
          bumpScale: 0.22,
          roughnessMap: flagTex?.roughnessMap || null,
          roughness: 0.72,
          metalness: 0.16,
        })
      );
      floor.rotation.x = -Math.PI * 0.5;
      this.scene.add(floor);

      // Subtle glowing magic practice rings on the stone courtyard
      [10, 20, 32].forEach((r, idx) => {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(r - 0.09, r + 0.09, 72),
          new THREE.MeshBasicMaterial({
            color: idx === 0 ? 0xffcb68 : 0x62b4ff,
            transparent: true, opacity: idx === 0 ? 0.5 : 0.24,
            blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
          })
        );
        ring.rotation.x = -Math.PI * 0.5;
        ring.position.set(0, 0.02, -6);
        this.scene.add(ring);
      });

      // Ancient perimeter stone columns framing the courtyard
      const colMat = new THREE.MeshStandardMaterial({ color: 0x2e3342, roughness: 0.75, metalness: 0.2 });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const h = 10 + (i % 3) * 3;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, h, 8), colMat);
        col.position.set(Math.cos(a) * 38, h * 0.5, -6 + Math.sin(a) * 38);
        this.scene.add(col);
      }

      // Floating Hogwarts-style Warm Glowing Candles overhead!
      this.candles = [];
      const waxMat = new THREE.MeshStandardMaterial({ color: 0xf4ebd6, roughness: 0.7 });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd268 });
      for (let i = 0; i < 18; i++) {
        const g = new THREE.Group();
        const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.7, 8), waxMat);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 6), flameMat);
        flame.position.y = 0.44;
        const halo = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: this.glowTex, color: 0xffbb52, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        halo.scale.set(0.9, 0.9, 1);
        halo.position.y = 0.45;
        g.add(wax, flame, halo);
        const cx = (Math.random() - 0.5) * 34;
        const cy = 6.5 + Math.random() * 6.0;
        const cz = -20 + Math.random() * 24;
        g.position.set(cx, cy, cz);
        this.scene.add(g);
        this.candles.push({ group: g, baseY: cy, ph: Math.random() * Math.PI * 2 });
      }

      // 10 Interactive Practice Targets (Wooden Dummies + Floating Enchanted Crystal Prisms!)
      this.targets = [];
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5334, roughness: 0.82 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xdca84a, metalness: 0.82, roughness: 0.25 });

      const dummyCoords = [[-9, -6], [-3.2, -10], [3.2, -10], [9, -6], [0, -16]];
      dummyCoords.forEach(([x, z], i) => {
        const g = new THREE.Group();
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 3.2, 8), woodMat);
        post.position.y = 1.6;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.48, 1.5, 10), woodMat);
        body.position.y = 2.4;
        const bull = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 8, 24), goldMat);
        bull.position.set(0, 2.4, 0.54);
        const arms = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.22), woodMat);
        arms.position.y = 2.65;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), woodMat);
        head.position.y = 3.5;
        g.add(post, body, bull, arms, head);
        g.position.set(x, 0, z);
        this.scene.add(g);
        this.targets.push({
          type: 'dummy', group: g, basePos: new THREE.Vector3(x, 0, z),
          pos: new THREE.Vector3(x, 2.5, z), radius: 2.2, alive: true, respawnAt: 0, wobble: 0,
        });
      });

      const crystalCoords = [[-12, -13, 4.8], [-6, -16, 6.2], [6, -16, 6.2], [12, -13, 4.8], [0, -21, 7.2]];
      const crystalCols = [0xff8638, 0x56d8ff, 0x90f4ff, 0xc87eff, 0x52ffbc];
      crystalCoords.forEach(([x, z, y], i) => {
        const col = crystalCols[i % crystalCols.length];
        const g = new THREE.Group();
        const prism = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.95, 0),
          new THREE.MeshStandardMaterial({ color: col, metalness: 0.72, roughness: 0.12, emissive: col, emissiveIntensity: 0.7 })
        );
        prism.scale.set(0.85, 1.4, 0.85);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.5, 0.05, 8, 36),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending })
        );
        g.add(prism, ring);
        g.position.set(x, y, z);
        this.scene.add(g);
        this.targets.push({
          type: 'crystal', group: g, prism, ring, basePos: new THREE.Vector3(x, y, z),
          pos: new THREE.Vector3(x, y, z), radius: 2.3, col, alive: true, respawnAt: 0, ph: i * 1.3,
        });
      });
    }

    _setupGrimoireAndWand() {
      // 1) Floating Open 30-Bone Skinned Grimoire Book on the lower-left foreground (clear view of both open pages!)
      this.book = new window.GrimoireBook3D();
      this.book.group.scale.setScalar(0.27);
      this.book.group.position.set(-0.27, -0.25, -0.94);
      this.book.group.rotation.set(-0.52, 0.26, 0.05);
      this.camera.add(this.book.group);

      // Anchor in camera space right above the open book pages for emitting live page magic!
      this.bookMagicAnchor = new THREE.Object3D();
      this.bookMagicAnchor.position.set(-0.26, -0.14, -0.88);
      this.camera.add(this.bookMagicAnchor);

      // Live hovering miniature arcane aura ring right over the open book spread!
      this.pageAuraMat = new THREE.MeshBasicMaterial({
        map: new THREE.TextureLoader().load('assets/vfx/magic_05.png'),
        color: this.book.currentSpell.colorHex,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      this.pageAuraMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), this.pageAuraMat);
      this.pageAuraMesh.position.set(-0.27, -0.19, -0.88);
      this.pageAuraMesh.rotation.set(-1.05, 0.24, 0.0);
      this.camera.add(this.pageAuraMesh);

      // 2) Ornate Sculpted First-Person 3D Magic Wand on the right side!
      this.wand = new window.GrimoireWandRig(this.glowTex);
      this.camera.add(this.wand.group);
    }

    // Realistic synthesized paper-flip foley + gentle arcane page shimmer!
    _playPageTurnSound() {
      this.audio.init();
      const ctx = this.audio.ctx;
      if (!ctx || !this.audio.noiseBuf || this.audio.muted) return;
      // Soft crisp paper swoosh
      this.audio._noise(0.24, 'bandpass', 1800, 650, 0.28, 0);
      this.audio._noise(0.14, 'highpass', 2600, 1200, 0.16, 0.08);
      const sp = this.book.currentSpell;
      const noteMap = { fire: 523.2, lightning: 659.2, ice: 784.0, cosmos: 587.3, wind: 698.5, light: 880.0 };
      const f = noteMap[sp.id] || 660;
      this.audio._tone('triangle', f * 0.85, f, 0.32, 0.12, 0.05);
    }

    turnPage(delta) {
      const ok = delta > 0 ? this.book.nextSpread() : this.book.prevSpread();
      if (!ok) return;
      this._playPageTurnSound();
      this._syncSpellUI();

      // Burst of delicate magic page sparks straight off the turning parchment!
      const bp = this.bookMagicAnchor.getWorldPosition(new THREE.Vector3());
      const sp = this.book.currentSpell;
      this.vfx.emitSparks(bp, 32, { color: sp.colorHex, color2: 0xfff4cc, speed: 2.2, spread: 0.25, size: 0.22, life: 0.85, gravity: 0.4 });
    }

    _syncSpellUI() {
      const sp = this.book.currentSpell;
      this.wand.setSpellColor(sp.colorHex);
      this.pageAuraMat.color.setHex(sp.colorHex);

      const dock = document.getElementById('grimoire-dock');
      const pill = document.getElementById('spell-pill');
      const ret  = document.getElementById('reticle');
      if (dock) {
        dock.style.setProperty('--sp-col', sp.cssColor);
        dock.style.setProperty('--sp-glow', `${sp.cssColor}66`);
      }
      if (ret) ret.style.setProperty('--sp-glow', `${sp.cssColor}99`);
      if (pill) pill.textContent = `${sp.num} · ${sp.name}`;
    }

    _raycastPracticeTarget(ndc) {
      const rc = new THREE.Raycaster();
      rc.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), this.camera);
      const ray = rc.ray;

      let best = null, bestD = Infinity;
      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        if (!t.alive) continue;
        if (ray.distanceToPoint(t.pos) < t.radius) {
          const d = ray.origin.distanceTo(t.pos);
          if (d < bestD) { bestD = d; best = t; }
        }
      }
      if (best) return { point: best.pos.clone(), target: best };

      const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4);
      const hit = new THREE.Vector3();
      if (ray.intersectPlane(floor, hit) && hit.distanceTo(this.camera.position) < 42) {
        return { point: hit, target: null };
      }
      return { point: ray.origin.clone().addScaledVector(ray.direction, 22), target: null };
    }

    _hitTargetsInRadius(center, radius, colorHex) {
      const now = this.clock.elapsedTime;
      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        if (!t.alive) continue;
        if (t.pos.distanceTo(center) <= radius + t.radius) {
          t.alive = false;
          t.group.visible = false;
          t.respawnAt = now + 4.2;
          this.vfx.emitSparks(t.pos, 110, { color: t.col || colorHex, color2: 0xfff2c2, speed: 16, size: 1.8, life: 1.0 });
          this.audio?.playShatter?.(t.type === 'crystal');
        }
      }
    }

    // ==================== WAND FORWARD-POKE SPELL CASTING (MATCHES OPEN BOOK PAGE!) ====================
    castCurrentPageSpell(ndc) {
      this.audio.init();
      const sp = this.book.currentSpell;
      this.wand.triggerPoke();

      const ret = document.getElementById('reticle');
      if (ret) {
        ret.classList.add('cast-pop');
        setTimeout(() => ret.classList.remove('cast-pop'), 180);
      }

      const tipWorld = this.wand.getTipWorldPosition(new THREE.Vector3());
      const aim = this._raycastPracticeTarget(ndc || this.aimNdc);
      const dest = aim.point;

      // Muzzle flash sparks right at the ornate wand tip!
      this.vfx.emitSparks(tipWorld, 36, { color: sp.colorHex, color2: 0xffffff, speed: 4.5, spread: 0.14, size: 0.45, life: 0.45, gravity: 0 });

      if (sp.id === 'fire') {
        this.audio?.playFireball?.();
        this.vfx.spawnMeteor(tipWorld, dest, {
          radius: 0.45, duration: 0.36,
          onImpact: (ip) => {
            this.audio?.playMeteorStrike?.();
            this.shakeMag = Math.max(this.shakeMag, 0.55);
            this._flashScreen('rgba(255,126,38,0.22)', 140);
            this.vfx.flashLight(ip, 0xff7820, 14, 0.9);
            this.vfx.spawnVolumetricSphere(ip, { inner: 0xfff6d4, mid: 0xff7014, outer: 0xaa1404, rStart: 1.0, rEnd: 9.5, duration: 1.15 });
            this.vfx.spawnShockwaveRing(new THREE.Vector3(ip.x, 0.2, ip.z), { color: 0xff9834, rStart: 1.2, rEnd: 16, duration: 0.85 });
            this.vfx.spawnScorchDecal(ip, { color: 0xff5a12, size: 10, duration: 7.0 });
            this.vfx.emitSparks(ip, 480, { color: 0xffe488, color2: 0xff2800, speed: 24, size: 2.2, life: 1.35, gravity: -11 });
            this.vfx.emitSmoke(ip, 32, { color: 0x5c3624, color2: 0x161214, speed: 9, spread: 3.0, size: 7.5, life: 1.8, alpha: 0.42 });
            this._hitTargetsInRadius(ip, 7.5, 0xff7b28);
          },
        });
      } else if (sp.id === 'lightning') {
        this.audio?.playLightning?.();
        this.shakeMag = Math.max(this.shakeMag, 0.52);
        this._flashScreen('rgba(96,216,255,0.22)', 130);
        this.vfx.flashLight(dest, 0x4cd4ff, 14, 0.55);
        // Arc straight from wand tip to target + sky thunderbolt down onto target!
        this.vfx.spawnLightningBolt(tipWorld, dest, { coreColor: 0xeefaff, glowColor: 0x26a6ff, branches: 4, jitter: 2.2, radius: 0.12, duration: 0.42 });
        this.vfx.spawnLightningBolt(dest.clone().add(new THREE.Vector3(0, 38, 0)), dest, { coreColor: 0xeefaff, glowColor: 0x229eff, branches: 6, jitter: 5.5, radius: 0.22, duration: 0.48 });
        this.vfx.spawnShockwaveRing(new THREE.Vector3(dest.x, 0.2, dest.z), { color: 0x62e2ff, rStart: 1.0, rEnd: 16, duration: 0.78 });
        this.vfx.emitSparks(dest, 420, { color: 0xe6fbff, color2: 0x2288ff, speed: 26, size: 2.1, life: 1.1, gravity: -12, kind: 2.0 });
        this._hitTargetsInRadius(dest, 7.5, 0x4ed4ff);
      } else if (sp.id === 'ice') {
        this.audio?.playIceFreeze?.();
        this.vfx.spawnFrostArrow(tipWorld, new THREE.Vector3(dest.x, 0.3, dest.z), {
          onImpact: (ip) => {
            this.audio?.playShatter?.(true);
            this.shakeMag = Math.max(this.shakeMag, 0.38);
            this.vfx.flashLight(ip.clone().add(new THREE.Vector3(0, 3, 0)), 0x86f0ff, 12, 0.85);
            this.vfx.spawnShockwaveRing(ip, { color: 0x9ef6ff, rStart: 1.2, rEnd: 15, duration: 0.9 });
            this.vfx.spawnScorchDecal(ip, { color: 0x70e8ff, size: 11, icy: true, duration: 7.0 });
            this.vfx.emitSparks(ip, 380, { color: 0xf4feff, color2: 0x3eb8ff, speed: 22, size: 2.0, life: 1.4, gravity: -6 });
            this._hitTargetsInRadius(ip, 7.5, 0x86f0ff);
          },
        });
      } else if (sp.id === 'cosmos') {
        this.audio?.playGravityWave?.(true);
        const bhPos = dest.clone().add(new THREE.Vector3(0, 3.2, 0));
        this.vfx.flashLight(bhPos, 0xc278ff, 12, 2.2);
        this.vfx.emitSparks(bhPos, 320, { color: 0xdc94ff, color2: 0xffd068, speed: 9, ringRadius: 12, size: 1.9, life: 2.0, gravity: 0 });
        this.vfx.spawnBlackHole(bhPos, {
          size: 13.5, duration: 2.1,
          onCollapse: (cp) => {
            this.audio?.playMeteorStrike?.();
            this.shakeMag = Math.max(this.shakeMag, 0.65);
            this._flashScreen('rgba(202,118,255,0.22)', 160);
            this.vfx.spawnVolumetricSphere(cp, { inner: 0xffffff, mid: 0xd072ff, outer: 0x4810aa, rStart: 2.0, rEnd: 15, duration: 1.2, riseSpeed: 0 });
            this.vfx.spawnShockwaveRing(cp, { color: 0xe298ff, rStart: 2, rEnd: 24, duration: 1.0, horizontal: false });
            this.vfx.emitSparks(cp, 600, { color: 0xffe6a8, color2: 0x9b42ff, speed: 28, size: 2.2, life: 1.5, gravity: -3 });
            this._hitTargetsInRadius(cp, 11.0, 0xc278ff);
          },
        });
      } else if (sp.id === 'wind') {
        this.audio?.playTornado?.();
        this.vfx.spawnReturningChakram(tipWorld, dest, {
          color: 0x52ffbc, size: 5.5,
          onHitSweep: (cp) => {
            this._hitTargetsInRadius(cp, 5.5, 0x4cf5b0);
          },
        });
      } else if (sp.id === 'light') {
        this.audio?.playTimeRewind?.();
        this._flashScreen('rgba(255,232,126,0.22)', 160);
        const center = new THREE.Vector3(dest.x, 0.3, dest.z);
        this.vfx.spawnSacredMandala(center, { color: 0xffe484, scale: 20, horizontal: true, duration: 2.2 });
        this.vfx.spawnArrowVolley(center, {
          count: 14, radius: 11, color: 0xffe68a,
          onArrowLand: (lp) => this._hitTargetsInRadius(lp, 4.5, 0xffe078),
          onFinalShatter: () => {
            this.vfx.flashLight(center.clone().add(new THREE.Vector3(0, 4, 0)), 0xffe484, 14, 0.8);
            this.vfx.spawnShockwaveRing(center, { color: 0xfff0a4, rStart: 2, rEnd: 22, duration: 0.95 });
            this._hitTargetsInRadius(center, 12, 0xffe078);
          },
        });
      }
    }

    _flashScreen(cssCol, durMs) {
      const el = document.getElementById('flash-overlay');
      if (!el) return;
      el.style.background = `radial-gradient(circle, ${cssCol}, transparent 72%)`;
      el.classList.add('active');
      setTimeout(() => el.classList.remove('active'), durMs);
    }

    showToast(msg) {
      const el = document.getElementById('toast-msg');
      if (!el) return;
      el.textContent = msg;
      el.classList.add('visible');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => el.classList.remove('visible'), 2000);
    }

    _initGestures() {
      const video = document.getElementById('webcam-video');
      const overlay = document.getElementById('hand-overlay');
      const tag = document.getElementById('gesture-tag');
      const dot = document.getElementById('cam-dot');
      if (!video || !overlay || !window.GrimoireGestureEngine) return;

      this.gestures = new window.GrimoireGestureEngine(video, overlay, {
        onStatus: (state, msg) => {
          if (dot) dot.className = `cam-dot ${state}`;
          document.getElementById('webcam-panel')?.classList.toggle('cam-off', state === 'off');
          document.getElementById('btn-cam-toggle')?.classList.toggle('active', state === 'live');
          if (msg && state !== 'live') this.showToast(msg);
        },
        onLabel: (txt) => { if (tag) tag.textContent = txt; },
        onPageTurn: (dir) => {
          if (!this.inTitle) this.turnPage(dir);
        },
        onWandAim: (ndc) => {
          this.aimNdc = ndc;
          this.usingWebcamAim = true;
          this.lastCamAimMs = performance.now();
        },
        onWandCast: (ndc) => {
          if (!this.inTitle) this.castCurrentPageSpell(ndc);
        },
      });
    }

    async _toggleCam() {
      if (!this.gestures) return;
      if (this.gestures.active) this.gestures.stop();
      else {
        try { await this.gestures.start(); }
        catch (err) { this.showToast(err?.message || '摄像头启动失败'); }
      }
    }

    _bindEvents() {
      window.addEventListener('resize', () => {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
      });

      const enter = (withCam) => {
        this.audio.init();
        this.inTitle = false;
        document.getElementById('start-overlay')?.classList.add('hidden');
        if (withCam) this._toggleCam();
      };
      document.getElementById('btn-start-cam')?.addEventListener('click', () => enter(true));
      document.getElementById('btn-start-mouse')?.addEventListener('click', () => enter(false));

      document.getElementById('btn-prev-page')?.addEventListener('click', (e) => { e.stopPropagation(); this.turnPage(-1); });
      document.getElementById('btn-next-page')?.addEventListener('click', (e) => { e.stopPropagation(); this.turnPage(+1); });
      document.getElementById('btn-cam-toggle')?.addEventListener('click', (e) => { e.stopPropagation(); this._toggleCam(); });

      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      this.canvas.addEventListener('mousedown', (e) => {
        if (this.inTitle) return;
        if (e.button === 2) {
          this.isRightDragging = true;
          this.lastMouse = { x: e.clientX, y: e.clientY };
        } else if (e.button === 0) {
          this.castCurrentPageSpell(this.aimNdc);
        }
      });

      window.addEventListener('mousemove', (e) => {
        if (this.isRightDragging) {
          const dx = e.clientX - this.lastMouse.x;
          const dy = e.clientY - this.lastMouse.y;
          this.lastMouse = { x: e.clientX, y: e.clientY };
          this.yaw -= dx * 0.004;
          this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.003, -0.55, 0.55);
        }
        if (!this.usingWebcamAim || performance.now() - this.lastCamAimMs > 1200) {
          this.aimNdc = {
            x: (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1,
            y: -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1),
          };
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 2) this.isRightDragging = false;
      });

      // Scroll wheel or ArrowLeft/Right flips pages smoothly!
      this.canvas.addEventListener('wheel', (e) => {
        if (this.inTitle) return;
        if (Math.abs(e.deltaY) > 10) this.turnPage(e.deltaY > 0 ? +1 : -1);
      }, { passive: true });

      window.addEventListener('keydown', (e) => {
        if (this.inTitle) return;
        const k = e.key.toLowerCase();
        if (k === 'arrowright' || k === 'd') this.turnPage(+1);
        else if (k === 'arrowleft' || k === 'a') this.turnPage(-1);
        else if (k === 'v') this._toggleCam();
        else if (k === ' ') this.castCurrentPageSpell(this.aimNdc);
      });
    }

    _animate() {
      requestAnimationFrame(() => this._animate());
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const t = this.clock.elapsedTime;
      this.shakeMag = Math.max(0, this.shakeMag - dt * 2.2);

      // Camera subtle shake + look rotation
      this.camera.position.set(
        (Math.random() - 0.5) * this.shakeMag * 0.35,
        3.2 + (Math.random() - 0.5) * this.shakeMag * 0.35,
        14.5
      );
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = this.pitch;

      // Update floating 30-bone Skinned Grimoire Book & Ornate 3D Magic Wand
      this.book.update(dt, t);
      this.wand.setAim(this.aimNdc);
      this.wand.update(dt, t);

      // Rotate live miniature arcane ring above the open Grimoire page
      this.pageAuraMesh.rotation.z = t * 0.75;
      this.pageAuraMat.opacity = 0.42 + 0.14 * Math.sin(t * 3.0);

      // Emit continuous live ambient magic sparks rising directly off the open Grimoire page!
      this._pageEmitterTimer += dt;
      if (!this.inTitle && this._pageEmitterTimer >= 0.09) {
        this._pageEmitterTimer = 0;
        const sp = this.book.currentSpell;
        const pageWorld = this.bookMagicAnchor.getWorldPosition(new THREE.Vector3());
        this.vfx.emitSparks(pageWorld, 2, {
          color: sp.colorHex,
          color2: 0xfff6dc,
          speed: sp.id === 'lightning' ? 1.4 : 0.75,
          spread: 0.24,
          size: 0.16,
          life: 0.85,
          gravity: sp.id === 'ice' ? -0.3 : 0.45,
          drag: 0.96,
          upBias: 0.85,
          alpha: 0.78,
        });
      }

      // Move on-screen reticle to current aimNdc
      const ret = document.getElementById('reticle');
      if (ret && !this.inTitle) {
        ret.style.left = `${((this.aimNdc.x * 0.5 + 0.5) * 100).toFixed(2)}%`;
        ret.style.top  = `${((-this.aimNdc.y * 0.5 + 0.5) * 100).toFixed(2)}%`;
      }

      // Gently bob floating Hogwarts candles & enchanted targets (and respawn shattered targets!)
      for (let i = 0; i < this.candles.length; i++) {
        const c = this.candles[i];
        c.group.position.y = c.baseY + Math.sin(t * 1.4 + c.ph) * 0.22;
      }
      for (let i = 0; i < this.targets.length; i++) {
        const tg = this.targets[i];
        if (!tg.alive) {
          if (t >= tg.respawnAt) {
            tg.alive = true;
            tg.group.visible = true;
            this.vfx.emitSparks(tg.pos, 32, { color: 0xffe48a, color2: 0x58ffbc, speed: 6, size: 1.2, life: 0.7 });
          }
          continue;
        }
        if (tg.type === 'crystal') {
          tg.group.position.y = tg.basePos.y + Math.sin(t * 1.6 + tg.ph) * 0.35;
          tg.pos.copy(tg.group.position);
          tg.prism.rotation.y = t * 1.2 + tg.ph;
          tg.ring.rotation.set(t * 0.9, t * 1.3, tg.ph);
        }
      }

      this.vfx.update(dt, this.camera);
      this.renderer.render(this.scene, this.camera);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.__grimoireApp = new GrimoirePracticeApp();
  });
})();
