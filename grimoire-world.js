// 《魔导秘典 · 魔杖练习场》 Polished Edition
// Detailed Arcane Academy Practice Courtyard + Zero-Glare Skinned 3D Grimoire + Sculpted 3D Staff GLB + 10 Original Fantasy Spells!
(function () {
  function createStarryMoonSkyMat() {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec3 vDir;
        float hash31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
        void main() {
          vec3 d = normalize(vDir);
          float y = clamp(d.y, 0.0, 1.0);
          // Deep royal indigo zenith -> mystic twilight violet-blue horizon
          vec3 col = mix(
            mix(vec3(0.14, 0.16, 0.30), vec3(0.06, 0.10, 0.22), smoothstep(0.0, 0.34, y)),
            vec3(0.02, 0.03, 0.09),
            smoothstep(0.28, 0.92, y)
          );
          // Luminous silver-blue Harvest Moon with soft atmospheric aureole
          vec3 moonDir = normalize(vec3(-0.34, 0.42, -0.84));
          float md = max(dot(d, moonDir), 0.0);
          col += vec3(0.55, 0.72, 1.0) * pow(md, 14.0) * 0.34;
          col += vec3(0.92, 0.96, 1.0) * smoothstep(0.9982, 0.9994, md) * 1.65;
          // Crisp starfield + faint Milky Way band
          if (y > 0.03) {
            float mw = exp(-pow((d.x * 0.7 + d.y * 0.45 - 0.15) * 3.8, 2.0));
            col += vec3(0.12, 0.16, 0.30) * mw * 0.32 * smoothstep(0.04, 0.35, y);
            float s = hash31(floor(d * 240.0));
            if (s > 0.991) {
              col += vec3(0.90, 0.95, 1.0) * smoothstep(0.991, 1.0, s) * 1.35 * smoothstep(0.03, 0.22, y);
            }
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  // Engraved Golden Celestial Astrolabe Floor Mandala Texture (1024x1024)
  function createAstrolabeFloorTexture() {
    const s = 1024, mid = 512;
    const c = document.createElement('canvas');
    c.width = s; c.height = s;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, s, s);

    ctx.strokeStyle = 'rgba(245, 200, 102, 0.85)';
    ctx.shadowColor = 'rgba(255, 184, 62, 0.55)';
    ctx.shadowBlur = 10;

    [486, 466, 392, 378, 260, 248, 128].forEach((r, i) => {
      ctx.lineWidth = i % 2 === 0 ? 4.5 : 2;
      ctx.beginPath(); ctx.arc(mid, mid, r, 0, Math.PI * 2); ctx.stroke();
    });

    // 72 compass ticks + 12 celestial spokes
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const major = i % 6 === 0;
      ctx.lineWidth = major ? 3.2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(mid + Math.cos(a) * (major ? 260 : 466), mid + Math.sin(a) * (major ? 260 : 466));
      ctx.lineTo(mid + Math.cos(a) * 486, mid + Math.sin(a) * 486);
      ctx.stroke();
    }

    // Sacred Star Octagram
    const drawPoly = (n, r, rot) => {
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const a = rot + (i / n) * Math.PI * 2;
        const x = mid + Math.cos(a) * r, y = mid + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineWidth = 3;
      ctx.stroke();
    };
    drawPoly(4, 378, 0);
    drawPoly(4, 378, Math.PI * 0.25);
    drawPoly(8, 248, Math.PI / 8);

    const runes = ['ᚠ','ᚢ','ᚦ','ᚨ','ᚱ','ᚲ','ᚷ','ᚹ','ᚺ','ᚾ','ᛁ','ᛃ','ᛇ','ᛈ','ᛉ','ᛊ','ᛏ','ᛒ','ᛖ','ᛗ','ᛚ','ᛜ','ᛞ','ᛟ'];
    ctx.font = 'bold 30px serif';
    ctx.fillStyle = 'rgba(255, 224, 138, 0.92)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    runes.forEach((rn, i) => {
      const a = (i / runes.length) * Math.PI * 2;
      ctx.save();
      ctx.translate(mid, mid);
      ctx.rotate(a);
      ctx.fillText(rn, 0, -430);
      ctx.restore();
    });

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // Animated Volumetric Northern Lights Aurora Ribbon Shader (for Spell X!)
  function createAuroraShaderMat() {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAlpha: { value: 1.0 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.z += sin(uv.x * 9.0 + uTime * 1.8) * 2.2 + cos(uv.x * 15.0 - uTime * 1.2) * 1.1;
          p.y += sin(uv.x * 6.0 - uTime * 1.1) * 1.4;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          float curtain = sin(vUv.x * 26.0 + uTime * 2.6) * 0.5 + 0.5;
          float curtain2 = sin(vUv.x * 48.0 - uTime * 3.4) * 0.5 + 0.5;
          float rays = pow(curtain * 0.65 + curtain2 * 0.35, 1.6);
          float vFade = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
          float hFade = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
          vec3 colBot = vec3(0.18, 1.0, 0.68);
          vec3 colMid = vec3(0.24, 0.78, 1.0);
          vec3 colTop = vec3(0.68, 0.28, 1.0);
          vec3 col = mix(colBot, colMid, smoothstep(0.15, 0.55, vUv.y));
          col = mix(col, colTop, smoothstep(0.50, 0.92, vUv.y));
          float a = (0.35 + rays * 0.85) * vFade * hFade * uAlpha;
          gl_FragColor = vec4(col * 1.45, a);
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
      this.renderer.toneMappingExposure = 0.90;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x0b1022, 0.0072);

      this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.05, 600);
      this.camera.position.set(0, 3.3, 15.2);
      this.yaw = 0;
      this.pitch = -0.04;
      this.scene.add(this.camera);

      this.vfx = new window.CinematicVFXEngine(this.scene);
      this.phoenixVfx = window.PhoenixVFXSystem ? new window.PhoenixVFXSystem(this.scene) : null;
      this.studioVfx = window.StudioVFXManager ? new window.StudioVFXManager(this.scene) : null;
      this.glowTex = new THREE.TextureLoader().load('assets/vfx/spark_06.png');

      // Optional live telemetry overlay when ?perf=1 is in URL (keeps normal gameplay UI completely clean!)
      this._perfShow = /[?&]perf=1/i.test(window.location.search);
      this._perfFrames = 0;
      this._perfLastMs = performance.now();
      this._perfFps = 0;
      if (this._perfShow) {
        const badge = document.createElement('div');
        badge.id = 'perf-badge';
        badge.style.cssText = 'position:fixed;left:12px;top:12px;z-index:30;padding:6px 10px;border-radius:8px;background:rgba(6,8,16,0.78);border:1px solid rgba(255,204,104,0.4);color:#ffeec4;font:600 12px/1.4 monospace;pointer-events:none;';
        document.body.appendChild(badge);
        this._perfBadge = badge;
      }
      window.setPhoenixQuality = (q) => {
        this.phoenixVfx?.setQuality(q);
        this.studioVfx?.setQuality(q);
      };

      this.activeEffects = [];
      this.brazierFlames = [];
      this.armillaries = [];
      this.swordPrototype = null;

      this._setupLights();
      this._preloadSwordModel();
      this._buildArcaneCourtyard();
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
      // Soft museum-grade diffuse lighting: evenly illuminates open parchment with ZERO point-light specular glare dot!
      this.ambient = new THREE.AmbientLight(0xd4c6b0, 0.44);
      this.scene.add(this.ambient);

      this.hemi = new THREE.HemisphereLight(0x7ca2e4, 0x261d2a, 0.66);
      this.scene.add(this.hemi);

      // Moonlit key directional light from high back-left
      this.moonLight = new THREE.DirectionalLight(0xb8d4ff, 0.92);
      this.moonLight.position.set(-22, 38, -28);
      this.scene.add(this.moonLight);

      // Gentle distant warm fill for foreground wand carving & book parchment (DirectionalLight never creates a circular dot!)
      this.warmFill = new THREE.DirectionalLight(0xffdfb0, 0.44);
      this.warmFill.position.set(14, 18, 26);
      this.scene.add(this.warmFill);

      // Real Poly Haven 1K HDRI for physically-based metallic/stone IBL reflections (keeps starry night sky visible!)
      if (window.PBRKit?.applyRealHDRI) {
        window.PBRKit.applyRealHDRI(this.renderer, this.scene, 'assets/env/moonless_golf_1k.hdr', {
          setBackground: false,
          delayMs: 80,
        });
      }
    }

    _preloadSwordModel() {
      const loader = window.PBRKit?.getGLTFLoader?.();
      if (!loader) return;
      loader.load('assets/models/arcane_sword.glb', (gltf) => {
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const sc = 3.2 / Math.max(size.x, size.y, size.z, 0.001);
        const wrap = new THREE.Group();
        root.scale.setScalar(sc);
        root.position.set(-center.x * sc, -center.y * sc, -center.z * sc);
        wrap.add(root);
        this.swordPrototype = wrap;
      });
    }

    // ==================== DETAILED ARCANE ACADEMY PRACTICE COURTYARD ====================
    _buildArcaneCourtyard() {
      this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(340, 28, 18), createStarryMoonSkyMat()));

      const flagTex = window.PBRKit?.createFlagstoneTextures?.(20, 20);
      const stoneDarkMat = new THREE.MeshStandardMaterial({
        color: 0x2a2f42,
        map: flagTex?.map || null,
        bumpMap: flagTex?.bumpMap || null,
        bumpScale: 0.28,
        roughnessMap: flagTex?.roughnessMap || null,
        roughness: 0.78,
        metalness: 0.14,
      });
      const stoneTrimMat = new THREE.MeshStandardMaterial({ color: 0x33394e, roughness: 0.68, metalness: 0.22 });
      const brassMat = new THREE.MeshStandardMaterial({ color: 0xdcb056, roughness: 0.26, metalness: 0.88 });
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x252832, roughness: 0.45, metalness: 0.78 });

      // 1) Main Cobblestone Practice Courtyard Floor
      const floor = new THREE.Mesh(new THREE.CircleGeometry(56, 64), stoneDarkMat);
      floor.rotation.x = -Math.PI * 0.5;
      this.scene.add(floor);

      // 2) Stepped Octagonal Arcane Dueling Dais + Illuminated Celestial Astrolabe Inlay!
      const daisOuter = new THREE.Mesh(new THREE.CylinderGeometry(19.5, 20.6, 0.28, 8), stoneTrimMat);
      daisOuter.position.set(0, 0.14, -7);
      this.scene.add(daisOuter);

      const daisRim = new THREE.Mesh(new THREE.TorusGeometry(19.6, 0.12, 8, 64), brassMat);
      daisRim.rotation.x = Math.PI * 0.5;
      daisRim.position.set(0, 0.30, -7);
      this.scene.add(daisRim);

      const astrolabe = new THREE.Mesh(
        new THREE.PlaneGeometry(34, 34),
        new THREE.MeshBasicMaterial({
          map: createAstrolabeFloorTexture(),
          color: 0xffd27a,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      astrolabe.rotation.x = -Math.PI * 0.5;
      astrolabe.position.set(0, 0.31, -7);
      this.scene.add(astrolabe);
      this.astrolabeFloor = astrolabe;

      // Subtle drifting atmospheric ground mist across the moonlit courtyard
      if (window.PBRKit?.createGroundMistLayer) {
        this.groundMist = window.PBRKit.createGroundMistLayer(0x3a5496, 68, 0.09);
        this.groundMist.mesh.position.set(0, 0.48, -8);
        this.scene.add(this.groundMist.mesh);
      }

      // 3) Gothic Stone Colonnade Amphitheater + Pointed Archways + Stone Balustrades
      const loader = window.PBRKit?.getGLTFLoader?.();
      const ringRadius = 31;
      const archCount = 12;
      for (let i = 0; i < archCount; i++) {
        const a = (i / archCount) * Math.PI * 2;
        const px = Math.cos(a) * ringRadius;
        const pz = -7 + Math.sin(a) * ringRadius;

        // Carved Stone Pedestal Base + Fluted Column + Corinthian Capital
        const colGroup = new THREE.Group();
        colGroup.position.set(px, 0, pz);
        colGroup.lookAt(0, 0, -7);

        const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.3, 2.8), stoneTrimMat);
        plinth.position.y = 0.65;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 1.02, 11.5, 12), stoneDarkMat);
        shaft.position.y = 7.0;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.9, 2.7), stoneTrimMat);
        cap.position.y = 13.0;
        const brassBand = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.08, 8, 24), brassMat);
        brassBand.rotation.x = Math.PI * 0.5;
        brassBand.position.y = 12.4;
        colGroup.add(plinth, shaft, cap, brassBand);

        // Low Gothic Stone Parapet Wall connecting adjacent columns
        const parapet = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.5, 0.85), stoneDarkMat);
        parapet.position.set(0, 0.75, -0.2);
        parapet.rotation.y = Math.PI / archCount;
        colGroup.add(parapet);

        // Crimson-Gold Hanging Academy Banner on inner column faces!
        if (i % 2 === 0) {
          const banner = new THREE.Mesh(
            new THREE.PlaneGeometry(1.45, 5.4),
            new THREE.MeshStandardMaterial({
              color: i % 4 === 0 ? 0x7c1824 : 0x1e2c64,
              roughness: 0.78,
              side: THREE.DoubleSide,
            })
          );
          banner.position.set(0, 8.8, 1.08);
          const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 8), brassMat);
          rod.rotation.z = Math.PI * 0.5;
          rod.position.set(0, 11.55, 1.08);
          const trimBot = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.16, 0.05), brassMat);
          trimBot.position.set(0, 6.1, 1.09);
          colGroup.add(banner, rod, trimBot);
        }

        // Cast-Iron Flame Brazier / Torch Sconce on alternating columns!
        if (i % 2 === 1) {
          const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.36, 0.7, 10), ironMat);
          bowl.position.set(0, 3.6, 2.4);
          const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 3.3, 8), ironMat);
          stand.position.set(0, 1.65, 2.4);
          const flameCore = new THREE.Mesh(
            new THREE.ConeGeometry(0.42, 1.35, 8),
            new THREE.MeshBasicMaterial({ color: 0xffd268, transparent: true, opacity: 0.92 })
          );
          flameCore.position.set(0, 4.45, 2.4);
          const flameHalo = new THREE.Sprite(
            new THREE.SpriteMaterial({ map: this.glowTex, color: 0xff8424, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          flameHalo.scale.set(3.4, 3.4, 1);
          flameHalo.position.set(0, 4.6, 2.4);
          colGroup.add(bowl, stand, flameCore, flameHalo);

          // Add warm flickering PointLight on the 4 front-facing braziers!
          if (pz < 4) {
            const pLight = new THREE.PointLight(0xff8e34, 1.8, 22);
            pLight.position.set(0, 5.1, 2.5);
            colGroup.add(pLight);
            this.brazierFlames.push({ core: flameCore, halo: flameHalo, light: pLight, ph: i * 1.1 });
          } else {
            this.brazierFlames.push({ core: flameCore, halo: flameHalo, light: null, ph: i * 1.1 });
          }
        }

        this.scene.add(colGroup);
      }

      // 4) Grand Distant Arcane Gatehouse Archway & Rotating Twin Brass Armillary Spheres!
      const archCenter = new THREE.Group();
      archCenter.position.set(0, 0, -29);
      const leftPier = new THREE.Mesh(new THREE.BoxGeometry(3.2, 16, 3.2), stoneTrimMat);
      leftPier.position.set(-7.5, 8, 0);
      const rightPier = new THREE.Mesh(new THREE.BoxGeometry(3.2, 16, 3.2), stoneTrimMat);
      rightPier.position.set(7.5, 8, 0);
      const archTop = new THREE.Mesh(new THREE.TorusGeometry(7.5, 1.25, 10, 32, Math.PI), stoneTrimMat);
      archTop.position.set(0, 15.6, 0);
      const archBrass = new THREE.Mesh(new THREE.TorusGeometry(6.3, 0.14, 8, 36, Math.PI), brassMat);
      archBrass.position.set(0, 15.6, 0.9);
      archCenter.add(leftPier, rightPier, archTop, archBrass);
      this.scene.add(archCenter);

      // Load studio CC0 Castle Arch GLB normalized cleanly via Box3 to 13m tall framing the outer flanks!
      if (loader) {
        loader.load('assets/models/castle_arch.glb', (gltf) => {
          const proto = gltf.scene;
          const b = new THREE.Box3().setFromObject(proto);
          const sz = b.getSize(new THREE.Vector3());
          const sc = 13.5 / Math.max(sz.y, 0.01);
          [[-21, -24, 0.42], [21, -24, -0.42]].forEach(([x, z, ry]) => {
            const clone = proto.clone(true);
            clone.scale.setScalar(sc);
            clone.position.set(x, -b.min.y * sc, z);
            clone.rotation.y = ry;
            clone.traverse((o) => {
              if (o.isMesh && o.material) {
                o.material = o.material.clone();
                if (o.material.color) o.material.color.multiplyScalar(0.58);
              }
            });
            this.scene.add(clone);
          });
        });
      }

      // Twin Rotating Celestial Brass Armillary Sculptures flanking the courtyard
      [[-15.5, 5.2, -16], [15.5, 5.2, -16]].forEach(([x, y, z], idx) => {
        const arm = new THREE.Group();
        arm.position.set(x, y, z);
        const r1 = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.08, 10, 42), brassMat);
        const r2 = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.07, 10, 42), brassMat);
        const r3 = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.06, 10, 36), brassMat);
        const orb = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.55, 1),
          new THREE.MeshStandardMaterial({ color: 0x72d8ff, emissive: 0x42b4ff, emissiveIntensity: 1.1, roughness: 0.12, metalness: 0.3 })
        );
        arm.add(r1, r2, r3, orb);
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 2.4, 8), stoneTrimMat);
        ped.position.set(x, 1.2, z);
        this.scene.add(ped, arm);
        this.armillaries.push({ r1, r2, r3, orb, ph: idx * 2.1 });
      });

      // 5) 24 Floating Hogwarts Enchanted Candles overhead!
      this.candles = [];
      const waxMat = new THREE.MeshStandardMaterial({ color: 0xf4ebd6, roughness: 0.72 });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd268 });
      for (let i = 0; i < 24; i++) {
        const g = new THREE.Group();
        const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.68, 8), waxMat);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 6), flameMat);
        flame.position.y = 0.43;
        const halo = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: this.glowTex, color: 0xffba52, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        halo.scale.set(0.88, 0.88, 1);
        halo.position.y = 0.44;
        g.add(wax, flame, halo);
        const cx = (Math.random() - 0.5) * 40;
        const cy = 6.2 + Math.random() * 7.2;
        const cz = -24 + Math.random() * 28;
        g.position.set(cx, cy, cz);
        this.scene.add(g);
        this.candles.push({ group: g, baseY: cy, ph: Math.random() * Math.PI * 2 });
      }

      // 6) 10 Detailed Interactive Practice Targets!
      //    - 4 Real 3D Armored Knight / Skeleton Duelist Statues on Carved Stone Pedestals!
      //    - 4 Ornate Brass Gyroscope Crystal Targets!
      //    - 2 Floating Runic Prism Bells flanking the back gate!
      this.targets = [];
      const statueCoords = [
        { x: -10.5, z: -6.5, model: 'assets/models/Knight.glb', col: 0xffc65c },
        { x: -3.6,  z: -11.0, model: 'assets/models/Skeleton_Warrior.glb', col: 0x74e8ff },
        { x: 3.6,   z: -11.0, model: 'assets/models/Knight.glb', col: 0xff92c8 },
        { x: 10.5,  z: -6.5, model: 'assets/models/Skeleton_Warrior.glb', col: 0xa288ff },
      ];

      statueCoords.forEach((sc, idx) => {
        const g = new THREE.Group();
        g.position.set(sc.x, 0.28, sc.z);
        g.lookAt(0, 0.28, 15.2);

        // Carved Stone Plinth + Glowing Target Ring
        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.38, 0.85, 8), stoneTrimMat);
        plinth.position.y = 0.42;
        const ringBase = new THREE.Mesh(
          new THREE.RingGeometry(1.22, 1.44, 32),
          new THREE.MeshBasicMaterial({ color: sc.col, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
        );
        ringBase.rotation.x = -Math.PI * 0.5;
        ringBase.position.y = 0.87;
        g.add(plinth, ringBase);

        // Fallback sculpted knight silhouette until GLB loads
        const placeholder = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 2.3, 10), stoneTrimMat);
        placeholder.position.y = 2.05;
        g.add(placeholder);

        if (loader) {
          loader.load(sc.model, (gltf) => {
            const m = gltf.scene;
            const b = new THREE.Box3().setFromObject(m);
            const sz = b.getSize(new THREE.Vector3());
            const scale = 2.95 / Math.max(sz.y, 0.01);
            m.scale.setScalar(scale);
            m.position.y = 0.85 - b.min.y * scale;
            g.remove(placeholder);
            g.add(m);
          });
        }

        this.scene.add(g);
        this.targets.push({
          type: 'statue',
          group: g,
          basePos: new THREE.Vector3(sc.x, 0.28, sc.z),
          pos: new THREE.Vector3(sc.x, 2.5, sc.z),
          radius: 2.3,
          col: sc.col,
          alive: true,
          respawnAt: 0,
          levitateUntil: 0,
          levitateHeight: 0,
          ph: idx * 1.4,
        });
      });

      const gyroCoords = [
        [-13, -14, 5.2, 0x6ce8ff],
        [-6.2, -17.5, 6.6, 0xff9a38],
        [6.2, -17.5, 6.6, 0xff8ec8],
        [13, -14, 5.2, 0x58ffb8],
        [-4.5, -23, 8.2, 0xffe072],
        [4.5, -23, 8.2, 0xc888ff],
      ];
      gyroCoords.forEach(([x, z, y, col], i) => {
        const g = new THREE.Group();
        const prism = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.92, 0),
          new THREE.MeshStandardMaterial({ color: col, metalness: 0.55, roughness: 0.12, emissive: col, emissiveIntensity: 0.78 })
        );
        prism.scale.set(0.82, 1.42, 0.82);
        const outerBrass = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.07, 8, 36), brassMat);
        const innerGlow = new THREE.Mesh(
          new THREE.TorusGeometry(1.22, 0.04, 8, 32),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending })
        );
        g.add(prism, outerBrass, innerGlow);
        g.position.set(x, y, z);
        this.scene.add(g);
        this.targets.push({
          type: 'crystal',
          group: g,
          prism,
          outerBrass,
          innerGlow,
          basePos: new THREE.Vector3(x, y, z),
          pos: new THREE.Vector3(x, y, z),
          radius: 2.3,
          col,
          alive: true,
          respawnAt: 0,
          levitateUntil: 0,
          levitateHeight: 0,
          ph: i * 1.15,
        });
      });
    }

    _setupGrimoireAndWand() {
      // 1) Open 30-Bone Skinned Grimoire Book (ZERO glare overlay mesh! Clean matte parchment!)
      this.book = new window.GrimoireBook3D();
      this.book.group.scale.setScalar(0.27);
      this.book.group.position.set(-0.27, -0.25, -0.94);
      this.book.group.rotation.set(-0.52, 0.26, 0.05);
      this.camera.add(this.book.group);

      // Subtle rising sparkle anchor tucked cleanly ABOVE the upper parchment edge (never a dot on the paper!)
      this.bookMagicAnchor = new THREE.Object3D();
      this.bookMagicAnchor.position.set(-0.27, -0.05, -0.95);
      this.camera.add(this.bookMagicAnchor);

      // 2) Real Sculpted 3D Arcane Staff / Magic Wand on the right side!
      this.wand = new window.GrimoireWandRig(this.glowTex);
      this.camera.add(this.wand.group);
    }

    _playPageTurnSound() {
      this.audio.init();
      const ctx = this.audio.ctx;
      if (!ctx || !this.audio.noiseBuf || this.audio.muted) return;
      this.audio._noise(0.22, 'bandpass', 1800, 650, 0.26, 0);
      this.audio._noise(0.14, 'highpass', 2600, 1200, 0.15, 0.08);
      const freqs = [523.2, 587.3, 659.2, 698.5, 784.0, 880.0, 987.8, 1046.5, 554.4, 739.9];
      const f = freqs[this.book.spreadIndex % freqs.length];
      this.audio._tone('triangle', f * 0.85, f, 0.30, 0.11, 0.05);
    }

    turnPage(delta) {
      const ok = delta > 0 ? this.book.nextSpread() : this.book.prevSpread();
      if (!ok) return;
      this._playPageTurnSound();
      this._syncSpellUI();

      const bp = this.bookMagicAnchor.getWorldPosition(new THREE.Vector3());
      const sp = this.book.currentSpell;
      this.vfx.emitSparks(bp, 24, { color: sp.colorHex, color2: 0xfff4cc, speed: 1.9, spread: 0.22, size: 0.18, life: 0.75, gravity: 0.5 });
    }

    _syncSpellUI() {
      const sp = this.book.currentSpell;
      this.wand.setSpellColor(sp.colorHex);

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
        if (ray.distanceToPoint(t.pos) < t.radius + 0.5) {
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
          t.respawnAt = now + 4.4;
          this.vfx.emitSparks(t.pos, 110, { color: t.col || colorHex, color2: 0xfff2c2, speed: 15, size: 1.7, life: 1.0 });
          this.audio?.playShatter?.(t.type === 'crystal');
        }
      }
    }

    _spawnBeamMesh(start, end, colorHex, rEnd = 0.14, rStart = null) {
      const dir = new THREE.Vector3().subVectors(end, start);
      const len = Math.max(0.1, dir.length());
      const rs = rStart !== null ? rStart : rEnd;
      const beamGroup = new THREE.Group();
      beamGroup.position.copy(start).addScaledVector(dir, 0.5);
      beamGroup.lookAt(end);

      // Vivid saturated inner laser core (CylinderGeometry top=+Y -> rotated +Z faces `end`, bottom=-Y -> -Z faces `start`!)
      const coreGeo = new THREE.CylinderGeometry(rEnd * 0.62, rs * 0.62, len, 10, 1, false);
      coreGeo.rotateX(Math.PI * 0.5);
      const coreMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.96,
      });
      const auraGeo = new THREE.CylinderGeometry(rEnd * 1.4, rs * 1.4, len, 10, 1, true);
      auraGeo.rotateX(Math.PI * 0.5);
      const auraMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      beamGroup.add(new THREE.Mesh(coreGeo, coreMat), new THREE.Mesh(auraGeo, auraMat));
      beamGroup.userData = { coreMat, auraMat };
      this.scene.add(beamGroup);
      return beamGroup;
    }

    // ==================== 10 AAA REALTIMEVFX + EFFEKSEER + KENNEY SPELL CHOREOGRAPHIES ====================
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

      // Subtle localized wand-tip ignition sparks
      this.vfx.emitSparks(tipWorld, 18, { color: sp.colorHex, color2: 0xfff4cc, speed: 3.4, spread: 0.10, size: 0.32, life: 0.36, gravity: 0 });

      const ctx = {
        vfx: this.vfx,
        audio: this.audio,
        camera: this.camera,
        swordPrototype: this.swordPrototype,
        onImpact: (ip, radius, colHex) => this._hitTargetsInRadius(ip, radius, colHex || sp.colorHex),
        onShake: (mag) => { this.shakeMag = Math.max(this.shakeMag, mag); },
      };

      switch (sp.id) {
        case 'slash':     this.studioVfx?.castCaelumSlash(tipWorld, dest, ctx); break;
        case 'phoenix':
          this.phoenixVfx?.spawn(tipWorld, dest, {
            vfx: this.vfx,
            audio: this.audio,
            onImpact: (ip, rad) => this._hitTargetsInRadius(ip, rad, 0xff8c2b),
            onShake: (mag) => { this.shakeMag = Math.max(this.shakeMag, mag); },
          });
          break;
        case 'hyperbeam': this.studioVfx?.castSolarHyperbeam(tipWorld, dest, ctx); break;
        case 'abyss':     this.studioVfx?.castAbyssalEye(tipWorld, dest, ctx); break;
        case 'thunder':   this.studioVfx?.castMjolnirTempest(tipWorld, dest, ctx); break;
        case 'glacial':   this.studioVfx?.castGlacialCathedral(tipWorld, dest, ctx); break;
        case 'swords':    this.studioVfx?.castAstralSwordDomain(tipWorld, dest, ctx); break;
        case 'sakura':    this.studioVfx?.castSakuraVortex(tipWorld, dest, ctx); break;
        case 'emerald':   this.studioVfx?.castEmeraldNovaVortex(tipWorld, dest, ctx); break;
        case 'aurora':    this.studioVfx?.castAstralisAurora(tipWorld, dest, ctx); break;
      }
    }

    // I · 守护神咒 (Expecto Patronum): Radiant Silver-Cyan Charging Spirit Stag Orb + Expanding Protective Dome!
    _castPatronus(start, dest) {
      this.audio?.playTimeRewind?.();
      this._flashScreen('rgba(142,242,255,0.22)', 160);
      const group = new THREE.Group();
      group.position.copy(start);

      const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.65, 2),
        new THREE.MeshBasicMaterial({ color: 0xeaffff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
      );
      // Glowing ethereal antler wings on the charging spirit!
      const antlerMat = new THREE.MeshBasicMaterial({ color: 0x8ef2ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      [-1, 1].forEach((s) => {
        const arc = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.055, 8, 20, Math.PI * 0.72), antlerMat);
        arc.position.set(s * 0.62, 0.55, 0);
        arc.rotation.z = s * -0.55;
        group.add(arc);
      });
      const domeMat = new THREE.MeshBasicMaterial({
        color: 0x90f4ff,
        transparent: true,
        opacity: 0.0,
        wireframe: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), domeMat);
      group.add(core, dome);
      this.scene.add(group);

      let burstDone = false;
      this.activeEffects.push({
        age: 0, dur: 2.35,
        update: (dt, age, p) => {
          if (p < 0.36) {
            const k = p / 0.36;
            group.position.lerpVectors(start, dest, k);
            group.position.y += Math.sin(k * Math.PI) * 1.4;
            group.rotation.y += dt * 4.5;
            this.vfx.emitSparks(group.position, 6, { color: 0xd8fcff, color2: 0x58ccff, speed: 3.2, spread: 0.6, size: 0.85, life: 0.65, gravity: 0.2 });
          } else {
            if (!burstDone) {
              burstDone = true;
              this.shakeMag = Math.max(this.shakeMag, 0.32);
              this.vfx.flashLight(dest, 0x9cf4ff, 4.5, 0.95);
              this.vfx.spawnShockwaveRing(new THREE.Vector3(dest.x, 0.4, dest.z), { color: 0xb6f8ff, rStart: 1.0, rEnd: 18, duration: 1.1 });
              this.vfx.emitSparks(dest, 320, { color: 0xffffff, color2: 0x62d4ff, speed: 18, size: 1.7, life: 1.35, gravity: 0.3 });
              this._hitTargetsInRadius(dest, 8.5, 0x8ef2ff);
            }
            const k2 = (p - 0.36) / 0.64;
            const r = 1.2 + Math.sin(k2 * Math.PI * 0.65) * 8.5;
            dome.scale.setScalar(r);
            dome.rotation.y += dt * 1.2;
            domeMat.opacity = (1 - k2) * 0.46;
            core.scale.setScalar(1.1 * (1 - k2 * 0.65));
          }
        },
        dispose: () => this.scene.remove(group),
      });
    }

    // II · 凤凰涅槃 (Phoenix Ascension): Cinematic 5-Stage Golden-Crimson Skeletal Phoenix with Continuous Ribbon Trails!
    _castPhoenix(start, dest) {
      if (this.phoenixVfx) {
        this.phoenixVfx.spawn(start, dest, {
          vfx: this.vfx,
          audio: this.audio,
          onImpact: (ip, radius) => {
            this._hitTargetsInRadius(ip, radius, 0xff8c2b);
          },
          onShake: (mag) => {
            this.shakeMag = Math.max(this.shakeMag, mag);
          },
        });
      }
    }

    // III · 幻蝶星梦 (Papillon Lumina): 36 Real 3D Flapping Iridescent Neon Butterflies swirling outward!
    _castButterflySwarm(start, dest) {
      this.audio?.playTimeRewind?.();
      const swarm = new THREE.Group();
      const palette = [0x68d4ff, 0xa278ff, 0xff8ed6, 0xffe478, 0x5effd8];
      const wingGeo = new THREE.PlaneGeometry(0.46, 0.62);
      wingGeo.translate(0.23, 0, 0);

      const flies = [];
      for (let i = 0; i < 36; i++) {
        const bf = new THREE.Group();
        const col = palette[i % palette.length];
        const mat = new THREE.MeshBasicMaterial({
          color: col, transparent: true, opacity: 0.92,
          blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
        });
        const lw = new THREE.Mesh(wingGeo, mat);
        const rw = new THREE.Mesh(wingGeo, mat);
        rw.scale.x = -1;
        bf.add(lw, rw);
        bf.position.copy(start);
        const sc = 0.65 + Math.random() * 0.75;
        bf.scale.setScalar(sc);
        swarm.add(bf);

        const spread = new THREE.Vector3((Math.random() - 0.5) * 11, (Math.random() - 0.15) * 6.5, (Math.random() - 0.5) * 11);
        flies.push({
          bf, lw, rw, mat,
          target: dest.clone().add(spread),
          speed: 0.62 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          orbitR: 1.2 + Math.random() * 3.4,
          orbitSpd: (Math.random() > 0.5 ? 1 : -1) * (1.8 + Math.random() * 2.4),
        });
      }
      this.scene.add(swarm);
      let hitDone = false;

      this.activeEffects.push({
        age: 0, dur: 3.1,
        update: (dt, age, p) => {
          for (let i = 0; i < flies.length; i++) {
            const f = flies[i];
            const k = Math.min(1, p * 1.45 * f.speed);
            const ease = 1 - Math.pow(1 - k, 2.5);
            const base = new THREE.Vector3().lerpVectors(start, f.target, ease);
            const ang = age * f.orbitSpd + f.phase;
            base.x += Math.cos(ang) * f.orbitR * ease;
            base.y += Math.sin(age * 3.2 + f.phase) * 0.85 + ease * 1.1;
            base.z += Math.sin(ang) * f.orbitR * ease;
            f.bf.lookAt(base);
            f.bf.position.copy(base);
            const flap = Math.sin(age * 24 + f.phase) * 1.05;
            f.lw.rotation.y = flap;
            f.rw.rotation.y = -flap;
            f.mat.opacity = p > 0.72 ? (1 - (p - 0.72) / 0.28) * 0.92 : 0.92;
          }
          if (Math.random() < 0.75) {
            const f = flies[Math.floor(Math.random() * flies.length)];
            this.vfx.emitSparks(f.bf.position, 2, { color: 0xb6e8ff, color2: 0xffa6e8, speed: 2.2, size: 0.55, life: 0.75, gravity: 0.4 });
          }
          if (!hitDone && p > 0.34) {
            hitDone = true;
            this.vfx.flashLight(dest, 0x86c8ff, 4.2, 0.75);
            this._hitTargetsInRadius(dest, 8.8, 0x70c8ff);
          }
        },
        dispose: () => this.scene.remove(swarm),
      });
    }

    // IV · 万剑归宗 (Gladius Aether): 12 Real Sculpted 3D Flying Greatswords fanning mid-air then railgun-volleying!
    _castCelestialSwords(start, dest) {
      this.audio?.playIceFreeze?.();
      this._flashScreen('rgba(255,224,114,0.16)', 140);
      const group = new THREE.Group();
      const swords = [];
      const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
      const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
      const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
      const fanCenter = this.camera.position.clone().addScaledVector(camForward, 6.2).addScaledVector(camUp, 1.2);

      for (let i = 0; i < 12; i++) {
        const sw = new THREE.Group();
        if (this.swordPrototype) {
          const clone = this.swordPrototype.clone(true);
          clone.rotation.x = Math.PI * 0.5; // Tip forward along +Z for lookAt()!
          clone.traverse((o) => {
            if (o.isMesh && o.material) {
              o.material = o.material.clone();
              o.material.emissive = new THREE.Color(i % 2 === 0 ? 0xffcc48 : 0x52e2ff);
              o.material.emissiveIntensity = 0.85;
            }
          });
          sw.add(clone);
        } else {
          const blade = new THREE.Mesh(
            new THREE.ConeGeometry(0.18, 3.0, 4),
            new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffe47c : 0x72ecff, blending: THREE.AdditiveBlending })
          );
          blade.rotation.x = Math.PI * 0.5;
          sw.add(blade);
        }
        const a = ((i / 11) - 0.5) * Math.PI * 1.15;
        const r = 3.2 + (i % 2) * 0.9;
        const hoverPos = fanCenter.clone()
          .addScaledVector(camRight, Math.sin(a) * r)
          .addScaledVector(camUp, Math.cos(a) * r * 0.72);
        const landPos = dest.clone().add(new THREE.Vector3((Math.random() - 0.5) * 7.0, (Math.random() - 0.3) * 2.5, (Math.random() - 0.5) * 7.0));
        sw.position.copy(hoverPos);
        sw.lookAt(landPos);
        sw.scale.setScalar(0.01);
        group.add(sw);
        swords.push({ sw, hoverPos, landPos, launchAt: 0.38 + i * 0.055, hit: false });
      }
      this.scene.add(group);

      this.activeEffects.push({
        age: 0, dur: 2.1,
        update: (dt, age) => {
          for (let i = 0; i < swords.length; i++) {
            const s = swords[i];
            if (age < s.launchAt) {
              const pop = Math.min(1, age / 0.24);
              s.sw.scale.setScalar(pop * 0.95);
              s.sw.position.copy(s.hoverPos);
              s.sw.position.y += Math.sin(age * 8 + i) * 0.14;
              s.sw.lookAt(s.landPos);
            } else {
              const flyT = Math.min(1, (age - s.launchAt) / 0.24);
              s.sw.position.lerpVectors(s.hoverPos, s.landPos, flyT * flyT);
              if (flyT < 1) {
                this.vfx.emitSparks(s.sw.position, 2, { color: 0xffe888, color2: 0x56dcff, speed: 2.8, size: 0.75, life: 0.35, gravity: 0 });
              } else if (!s.hit) {
                s.hit = true;
                this.shakeMag = Math.max(this.shakeMag, 0.22);
                this.audio?.playShatter?.(true);
                this.vfx.spawnShockwaveRing(new THREE.Vector3(s.landPos.x, 0.4, s.landPos.z), { color: 0xffe47c, rStart: 0.4, rEnd: 4.5, duration: 0.45 });
                this.vfx.emitSparks(s.landPos, 32, { color: 0xfff4b0, color2: 0x4ad8ff, speed: 12, size: 1.3, life: 0.7 });
                this._hitTargetsInRadius(s.landPos, 4.4, 0xffe072);
              }
            }
          }
        },
        dispose: () => this.scene.remove(group),
      });
    }

    // V · 樱舞千华 (Sakura Tempest): Swirling Helical Ribbon River of 220 Luminous Cherry-Blossom Petals!
    _castSakuraTempest(start, dest) {
      this.audio?.playTornado?.();
      this._flashScreen('rgba(255,152,206,0.16)', 150);
      const group = new THREE.Group();
      const petalGeo = new THREE.PlaneGeometry(0.32, 0.48);
      const cols = [0xffa6d8, 0xffd2ec, 0xff6cb4, 0xffe8b8];
      const petals = [];
      for (let i = 0; i < 200; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: cols[i % cols.length],
          transparent: true, opacity: 0.92,
          blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
        });
        const m = new THREE.Mesh(petalGeo, mat);
        m.position.copy(start);
        group.add(m);
        petals.push({
          m, mat,
          delay: (i / 200) * 0.55,
          angOff: Math.random() * Math.PI * 2,
          rad: 0.7 + Math.random() * 4.2,
          yOff: (Math.random() - 0.2) * 5.2,
          spinX: 3 + Math.random() * 6,
          spinY: 3 + Math.random() * 6,
        });
      }
      this.scene.add(group);
      let burstDone = false;

      this.activeEffects.push({
        age: 0, dur: 2.8,
        update: (dt, age, p) => {
          for (let i = 0; i < petals.length; i++) {
            const pt = petals[i];
            const k = Math.max(0, Math.min(1, (age - pt.delay) / 1.55));
            const along = new THREE.Vector3().lerpVectors(start, dest, Math.min(1, k * 1.15));
            const helixA = k * Math.PI * 5.0 + pt.angOff;
            const r = pt.rad * Math.sin(Math.min(1, k) * Math.PI * 0.85 + 0.15);
            pt.m.position.set(
              along.x + Math.cos(helixA) * r,
              along.y + pt.yOff * k + Math.sin(helixA * 0.7) * 0.8,
              along.z + Math.sin(helixA) * r
            );
            pt.m.rotation.x += dt * pt.spinX;
            pt.m.rotation.y += dt * pt.spinY;
            pt.mat.opacity = p > 0.74 ? (1 - (p - 0.74) / 0.26) * 0.92 : (k > 0 ? 0.92 : 0);
          }
          if (!burstDone && p > 0.42) {
            burstDone = true;
            this.vfx.flashLight(dest, 0xff8ec8, 4.5, 0.9);
            this.vfx.spawnShockwaveRing(new THREE.Vector3(dest.x, 0.5, dest.z), { color: 0xffa6d8, rStart: 1.0, rEnd: 16, duration: 0.95 });
            this.vfx.emitSparks(dest, 240, { color: 0xffcce8, color2: 0xff60ac, speed: 15, size: 1.6, life: 1.3, gravity: -1.5 });
            this._hitTargetsInRadius(dest, 9.0, 0xff8ec8);
          }
        },
        dispose: () => this.scene.remove(group),
      });
    }

    // VI · 棱镜折光 (Prisma Refractio): Wand White-Gold Laser -> Floating Crystal Prism -> 7 Vivid Rainbow Spectral Lasers!
    _castPrismRefraction(start, dest) {
      this.audio?.playLightning?.();
      this._flashScreen('rgba(160,220,255,0.12)', 120);
      const prismPos = start.clone().lerp(dest, 0.44);
      prismPos.y = Math.max(3.6, prismPos.y + 1.3);

      // Faceted crystalline octahedron prism (glossy translucent diamond with subtle cyan-violet sheen, NOT blown-out white!)
      const prismMat = new THREE.MeshStandardMaterial({
        color: 0xd8f4ff,
        emissive: 0x3888cc,
        emissiveIntensity: 0.55,
        roughness: 0.08,
        metalness: 0.35,
        transparent: true,
        opacity: 0.88,
      });
      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), prismMat);
      const prismWire = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.12, 0),
        new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.55 })
      );
      prism.add(prismWire);
      prism.position.copy(prismPos);
      this.scene.add(prism);

      const inBeam = this._spawnBeamMesh(start, prismPos, 0xffe898, 0.095, 0.014);
      const rainbow = [0xff1e2a, 0xff7c10, 0xffd814, 0x18e858, 0x10ccff, 0x3858ff, 0xb828ff];
      const outBeams = [];

      // Refract 7 unmistakable vivid rainbow spectral beams fanning cleanly across the courtyard!
      const aliveTargets = this.targets.filter((t) => t.alive);
      rainbow.forEach((col, idx) => {
        const offsetAngle = (idx - 3) * 0.20;
        const baseDir = new THREE.Vector3().subVectors(dest, prismPos).normalize();
        const dir = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), offsetAngle);
        let endPt = prismPos.clone().addScaledVector(dir, 22);
        if (idx < aliveTargets.length) endPt = aliveTargets[idx].pos.clone();
        const b = this._spawnBeamMesh(prismPos, endPt, col, 0.13);
        outBeams.push({ mesh: b, endPt, col });
        this.vfx.emitSparks(endPt, 42, { color: col, color2: 0xffffff, speed: 12, size: 1.4, life: 0.85 });
        this._hitTargetsInRadius(endPt, 4.0, col);
      });

      this.vfx.flashLight(prismPos, 0x88d8ff, 3.6, 0.65);
      this.shakeMag = Math.max(this.shakeMag, 0.28);

      this.activeEffects.push({
        age: 0, dur: 1.25,
        update: (dt, age, p) => {
          prism.rotation.y += dt * 5.5;
          prism.rotation.x += dt * 3.2;
          const fade = Math.max(0, 1 - Math.pow(p, 1.9));
          prism.scale.setScalar(1 + p * 0.35);
          prismMat.opacity = fade * 0.88;
          inBeam.userData.coreMat.opacity = fade * 0.95;
          inBeam.userData.auraMat.opacity = fade * 0.32;
          inBeam.scale.set(fade, fade, 1);
          outBeams.forEach((b) => {
            b.mesh.userData.coreMat.opacity = fade * 0.96;
            b.mesh.userData.auraMat.opacity = fade * 0.35;
            b.mesh.scale.set(0.6 + fade * 0.5, 0.6 + fade * 0.5, 1);
          });
        },
        dispose: () => {
          this.scene.remove(prism, inBeam);
          outBeams.forEach((b) => this.scene.remove(b.mesh));
        },
      });
    }

    // VII · 暗影锁链 (Umbra Catena): 5 Articulated 3D Glowing Crimson-Violet Spectral Chains binding targets!
    _castShadowChains(start, dest) {
      this.audio?.playGravityWave?.(true);
      this._flashScreen('rgba(202,68,255,0.18)', 150);
      const group = new THREE.Group();
      const linkGeo = new THREE.TorusGeometry(0.24, 0.065, 6, 14);
      const chains = [];

      for (let c = 0; c < 5; c++) {
        const ang = (c / 5) * Math.PI * 2;
        const endPt = dest.clone().add(new THREE.Vector3(Math.cos(ang) * 3.8, (c % 2) * 1.5, Math.sin(ang) * 3.8));
        const ctrl = start.clone().lerp(endPt, 0.5).add(new THREE.Vector3(Math.cos(ang + 1) * 4.5, 2.5 + (c % 3), Math.sin(ang + 1) * 4.5));
        const curve = new THREE.QuadraticBezierCurve3(start, ctrl, endPt);
        const links = [];
        const mat = new THREE.MeshBasicMaterial({
          color: c % 2 === 0 ? 0xd846ff : 0xff3678,
          transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending,
        });
        for (let k = 0; k < 22; k++) {
          const lm = new THREE.Mesh(linkGeo, mat);
          lm.visible = false;
          group.add(lm);
          links.push(lm);
        }
        chains.push({ curve, links, mat, endPt });
      }
      this.scene.add(group);
      let snapped = false;

      this.activeEffects.push({
        age: 0, dur: 1.75,
        update: (dt, age, p) => {
          const extend = Math.min(1, p / 0.42);
          chains.forEach((ch, ci) => {
            ch.links.forEach((lm, li) => {
              const frac = li / (ch.links.length - 1);
              if (frac <= extend) {
                lm.visible = true;
                const pos = ch.curve.getPoint(frac);
                const nxt = ch.curve.getPoint(Math.min(1, frac + 0.04));
                pos.y += Math.sin(age * 12 + li * 0.6 + ci) * 0.14 * (1 - p);
                lm.position.copy(pos);
                lm.lookAt(nxt);
                lm.rotation.z = (li % 2) * (Math.PI * 0.5);
              }
            });
            ch.mat.opacity = p > 0.65 ? (1 - (p - 0.65) / 0.35) : 0.95;
          });
          if (!snapped && p > 0.44) {
            snapped = true;
            this.shakeMag = Math.max(this.shakeMag, 0.38);
            this.vfx.flashLight(dest, 0xd846ff, 4.8, 0.75);
            this.vfx.spawnShockwaveRing(new THREE.Vector3(dest.x, 0.5, dest.z), { color: 0xe058ff, rStart: 1.0, rEnd: 14, duration: 0.75 });
            this.vfx.emitSparks(dest, 280, { color: 0xff72b8, color2: 0xa236ff, speed: 18, size: 1.7, life: 1.0 });
            this._hitTargetsInRadius(dest, 8.2, 0xd648ff);
          }
        },
        dispose: () => this.scene.remove(group),
      });
    }

    // VIII · 羽加迪姆 (Wingardium Leviosa): Shimmering Lavender Ribbons physically LEVITATING targets into the sky!
    _castWingardiumLeviosa(start, dest) {
      this.audio?.playTimeRewind?.();
      this._flashScreen('rgba(194,152,255,0.18)', 160);
      const now = this.clock.elapsedTime;
      const group = new THREE.Group();

      // Physically lift every target within 12m weightlessly into the air for 4.2 seconds!
      let liftedCount = 0;
      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        if (!t.alive) continue;
        if (t.pos.distanceTo(dest) < 13.5 || liftedCount < 2) {
          t.levitateUntil = now + 4.2;
          t.levitateHeight = 4.6 + (i % 3) * 1.4;
          liftedCount++;
          this.vfx.emitSparks(t.pos, 48, { color: 0xdcb8ff, color2: 0xffe88c, speed: 6, size: 1.2, life: 1.1, gravity: 1.8 });
        }
      }

      // Conjure floating golden-lavender levitation rings & glowing quills around dest
      const rings = [];
      for (let r = 0; r < 4; r++) {
        const rm = new THREE.Mesh(
          new THREE.TorusGeometry(2.2 + r * 1.35, 0.055, 8, 48),
          new THREE.MeshBasicMaterial({ color: r % 2 === 0 ? 0xc89cff : 0xffe692, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending })
        );
        rm.rotation.x = Math.PI * 0.5;
        rm.position.set(dest.x, 0.6 + r * 1.2, dest.z);
        group.add(rm);
        rings.push(rm);
      }
      this.scene.add(group);
      this.vfx.flashLight(dest.clone().add(new THREE.Vector3(0, 3, 0)), 0xc298ff, 4.4, 1.3);

      this.activeEffects.push({
        age: 0, dur: 2.6,
        update: (dt, age, p) => {
          rings.forEach((rm, idx) => {
            rm.position.y = 0.6 + idx * 1.15 + p * 4.8;
            rm.rotation.z = age * (idx % 2 === 0 ? 2.2 : -2.2);
            rm.material.opacity = (1 - p) * 0.85;
          });
          if (Math.random() < 0.65) {
            this.vfx.emitSparks(
              dest.clone().add(new THREE.Vector3((Math.random() - 0.5) * 8, 1 + p * 5, (Math.random() - 0.5) * 8)),
              4, { color: 0xdab8ff, color2: 0xfff2a8, speed: 3.5, size: 0.9, life: 1.0, gravity: 2.2 }
            );
          }
        },
        dispose: () => this.scene.remove(group),
      });
    }

    // IX · 龙息吐焰 (Draconis Breath): 14 Expanding Spiralling Jade-Gold Dragon-Fire Plasma Rings surging forward!
    _castDragonBreath(start, dest) {
      this.audio?.playFireball?.();
      this._flashScreen('rgba(66,255,178,0.18)', 150);
      const group = new THREE.Group();
      const dir = new THREE.Vector3().subVectors(dest, start).normalize();
      const dist = Math.min(28, Math.max(12, start.distanceTo(dest)));
      const rings = [];

      for (let i = 0; i < 14; i++) {
        const col = i % 2 === 0 ? 0x38ffaa : 0xffd252;
        const m = new THREE.Mesh(
          new THREE.TorusGeometry(0.55, 0.11, 8, 32),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending })
        );
        m.position.copy(start);
        m.lookAt(dest);
        group.add(m);
        rings.push({ m, delay: i * 0.055, hit: false });
      }
      this.scene.add(group);
      this.shakeMag = Math.max(this.shakeMag, 0.42);

      this.activeEffects.push({
        age: 0, dur: 1.65,
        update: (dt, age) => {
          rings.forEach((rg, idx) => {
            const k = (age - rg.delay) / 0.72;
            if (k < 0 || k > 1) {
              rg.m.visible = false;
              return;
            }
            rg.m.visible = true;
            const p = start.clone().addScaledVector(dir, k * dist);
            p.x += Math.sin(k * 10 + idx) * 0.45 * k;
            p.y += Math.cos(k * 10 + idx) * 0.45 * k;
            rg.m.position.copy(p);
            rg.m.scale.setScalar(0.5 + k * 6.5);
            rg.m.rotation.z = age * 6 + idx;
            rg.m.material.opacity = Math.sin(k * Math.PI) * 0.92;
            if (Math.random() < 0.35) {
              this.vfx.emitSparks(p, 4, { color: 0x4effb8, color2: 0xffe066, speed: 6, spread: 1.5, size: 1.2, life: 0.65, gravity: 0.5 });
            }
            if (!rg.hit && k > 0.75) {
              rg.hit = true;
              this._hitTargetsInRadius(p, 5.2, 0x42ffb2);
            }
          });
        },
        dispose: () => this.scene.remove(group),
      });
    }

    // X · 星海极光 (Astralis Aurora): Volumetric Undulating Northern Lights Veil + 16 Shooting Stars!
    _castAstralisAurora(start, dest) {
      this.audio?.playTimeRewind?.();
      this._flashScreen('rgba(88,255,224,0.18)', 180);
      const group = new THREE.Group();

      // Massive undulating Northern Lights Aurora Curtain across the night sky!
      const auroraMat = createAuroraShaderMat();
      const ribbon1 = new THREE.Mesh(new THREE.PlaneGeometry(54, 15, 48, 8), auroraMat);
      ribbon1.position.set(0, 15.5, -18);
      ribbon1.rotation.y = 0.14;
      const ribbon2 = new THREE.Mesh(new THREE.PlaneGeometry(46, 12, 40, 8), auroraMat);
      ribbon2.position.set(2, 18.5, -12);
      ribbon2.rotation.y = -0.22;
      group.add(ribbon1, ribbon2);

      // 16 Shooting Stars streaking diagonally down across the courtyard!
      const stars = [];
      for (let i = 0; i < 16; i++) {
        const sStart = new THREE.Vector3(-22 + Math.random() * 44, 24 + Math.random() * 12, -26 + Math.random() * 18);
        const sEnd = dest.clone().add(new THREE.Vector3((Math.random() - 0.5) * 18, 0.4, (Math.random() - 0.5) * 16));
        const st = new THREE.Mesh(
          new THREE.ConeGeometry(0.18, 3.6, 6),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x86ffe8 : 0xd6b0ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
        );
        st.geometry.rotateX(Math.PI * 0.5);
        st.visible = false;
        group.add(st);
        stars.push({ st, sStart, sEnd, delay: 0.2 + i * 0.12, hit: false });
      }
      this.scene.add(group);

      this.activeEffects.push({
        age: 0, dur: 3.8,
        update: (dt, age, p) => {
          auroraMat.uniforms.uTime.value = age;
          auroraMat.uniforms.uAlpha.value = Math.sin(Math.min(1, p) * Math.PI) * 0.95;

          stars.forEach((s) => {
            const k = (age - s.delay) / 0.42;
            if (k < 0 || k > 1) {
              s.st.visible = false;
              return;
            }
            s.st.visible = true;
            s.st.position.lerpVectors(s.sStart, s.sEnd, k);
            s.st.lookAt(s.sEnd);
            if (!s.hit && k > 0.88) {
              s.hit = true;
              this.vfx.spawnShockwaveRing(new THREE.Vector3(s.sEnd.x, 0.4, s.sEnd.z), { color: 0x66ffe4, rStart: 0.6, rEnd: 5.5, duration: 0.55 });
              this.vfx.emitSparks(s.sEnd, 36, { color: 0x88ffec, color2: 0xc292ff, speed: 11, size: 1.4, life: 0.8 });
              this._hitTargetsInRadius(s.sEnd, 4.8, 0x58ffe0);
            }
          });
        },
        dispose: () => this.scene.remove(group),
      });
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

      this.camera.position.set(
        (Math.random() - 0.5) * this.shakeMag * 0.35,
        3.3 + (Math.random() - 0.5) * this.shakeMag * 0.35,
        15.2
      );
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = this.pitch;

      // Update floating 30-bone Skinned Grimoire Book & Real Sculpted 3D Staff
      this.book.update(dt, t);
      this.wand.setAim(this.aimNdc);
      this.wand.update(dt, t);

      // Slow mystical rotation of floor astrolabe, ground mist & twin brass armillaries!
      if (this.astrolabeFloor) this.astrolabeFloor.rotation.z = t * 0.04;
      if (this.groundMist?.uniforms) this.groundMist.uniforms.uTime.value = t;
      for (let i = 0; i < this.armillaries.length; i++) {
        const a = this.armillaries[i];
        a.r1.rotation.set(t * 0.45 + a.ph, t * 0.3, 0);
        a.r2.rotation.set(-t * 0.6, t * 0.5 + a.ph, 0.4);
        a.r3.rotation.set(0.5, -t * 0.85, t * 0.65);
        a.orb.rotation.y = t * 1.1;
      }

      // Flicker cast-iron flame braziers around the Gothic colonnade!
      for (let i = 0; i < this.brazierFlames.length; i++) {
        const b = this.brazierFlames[i];
        const flick = 0.88 + 0.20 * Math.sin(t * 11 + b.ph) + 0.10 * Math.cos(t * 19 + b.ph);
        b.core.scale.set(0.9 + flick * 0.14, flick, 0.9 + flick * 0.14);
        b.halo.scale.setScalar(3.1 + flick * 0.55);
        if (b.light) b.light.intensity = 1.55 + flick * 0.5;
      }

      // Delicate spell-colored sparkles rising cleanly above the open book's top edge (NO glare blob on paper!)
      this._pageEmitterTimer += dt;
      if (!this.inTitle && this._pageEmitterTimer >= 0.12) {
        this._pageEmitterTimer = 0;
        const sp = this.book.currentSpell;
        const pageWorld = this.bookMagicAnchor.getWorldPosition(new THREE.Vector3());
        this.vfx.emitSparks(pageWorld, 2, {
          color: sp.colorHex,
          color2: 0xfff6dc,
          speed: 0.68,
          spread: 0.22,
          size: 0.13,
          life: 0.82,
          gravity: 0.42,
          drag: 0.96,
          upBias: 0.9,
          alpha: 0.72,
        });
      }

      // Update active custom 3D spell choreographies!
      for (let i = this.activeEffects.length - 1; i >= 0; i--) {
        const ef = this.activeEffects[i];
        ef.age += dt;
        const p = Math.min(1, ef.age / ef.dur);
        ef.update(dt, ef.age, p);
        if (ef.age >= ef.dur) {
          ef.dispose();
          this.activeEffects.splice(i, 1);
        }
      }

      // Move reticle
      const ret = document.getElementById('reticle');
      if (ret && !this.inTitle) {
        ret.style.left = `${((this.aimNdc.x * 0.5 + 0.5) * 100).toFixed(2)}%`;
        ret.style.top  = `${((-this.aimNdc.y * 0.5 + 0.5) * 100).toFixed(2)}%`;
      }

      // Bob floating Hogwarts candles
      for (let i = 0; i < this.candles.length; i++) {
        const c = this.candles[i];
        c.group.position.y = c.baseY + Math.sin(t * 1.4 + c.ph) * 0.24;
      }

      // Animate & Levitate Practice Targets (Armored Knights, Skeletons & Brass Gyroscopes!)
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
        // Smooth Wingardium Leviosa weightless levitation!
        const wantLift = t < tg.levitateUntil ? tg.levitateHeight + Math.sin(t * 2.8 + tg.ph) * 0.45 : 0;
        const targetY = tg.basePos.y + wantLift + (tg.type === 'crystal' ? Math.sin(t * 1.6 + tg.ph) * 0.35 : 0);
        tg.group.position.y += (targetY - tg.group.position.y) * Math.min(1, dt * 4.5);
        tg.pos.set(tg.group.position.x, tg.group.position.y + (tg.type === 'statue' ? 2.1 : 0), tg.group.position.z);

        if (wantLift > 0.1) {
          tg.group.rotation.y += dt * 1.5;
        }
        if (tg.type === 'crystal') {
          tg.prism.rotation.y = t * 1.2 + tg.ph;
          tg.outerBrass.rotation.set(t * 0.8, t * 1.1, tg.ph);
          tg.innerGlow.rotation.set(-t * 1.3, t * 0.7, tg.ph);
        }
      }

      this.phoenixVfx?.update(dt, this.camera);
      this.studioVfx?.update(dt, this.camera);
      this.vfx.update(dt, this.camera);
      this.renderer.render(this.scene, this.camera);

      // Update live performance telemetry (sampled every 250ms)
      this._perfFrames++;
      const nowPerf = performance.now();
      if (nowPerf - this._perfLastMs >= 250) {
        this._perfFps = Math.round((this._perfFrames * 1000) / (nowPerf - this._perfLastMs));
        this._perfFrames = 0;
        this._perfLastMs = nowPerf;
        const mem = this.renderer.info.memory;
        const rnd = this.renderer.info.render;
        window.__phoenixPerf = {
          fps: this._perfFps,
          geometries: mem.geometries,
          textures: mem.textures,
          calls: rnd.calls,
          triangles: rnd.triangles,
          activePhoenix: this.phoenixVfx ? this.phoenixVfx.activeCount : 0,
          modelReady: !!(this.phoenixVfx && this.phoenixVfx.modelReady),
          quality: this.phoenixVfx ? this.phoenixVfx.cfg.quality : 'n/a',
        };
        if (this._perfBadge) {
          this._perfBadge.textContent =
            `FPS:${this._perfFps} | Calls:${rnd.calls} | Geo:${mem.geometries} | Tex:${mem.textures} | Phx:${window.__phoenixPerf.activePhoenix} (${window.__phoenixPerf.quality})`;
        }
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.__grimoireApp = new GrimoirePracticeApp();
  });
})();
