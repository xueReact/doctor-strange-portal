// 《神明指尖 · 古神试炼场》 — Grand Destructible Trial Arena + 15 Distinct ParticleFX/PixelFX Skills + Scrubbable Time Rewind
(function () {
  const MAGIC_ELEMENTS = [
    {
      id: 'fire', name: '炎', title: '烈焰', icon: '🔥', colorHex: 0xff7828, cssColor: '#ff8538', finger: '弯大拇指', key: '1',
      pointSpell: { name: '弹跳爆弹', cd: 2.2, tier: 'B' },
      palmSpell:  { name: '天外陨星', cd: 7.5, tier: 'S' },
      fistSpell:  { name: '炽炎月斩', cd: 2.4, tier: 'B' },
    },
    {
      id: 'lightning', name: '雷', title: '雷霆', icon: '⚡', colorHex: 0x52d0ff, cssColor: '#5cd8ff', finger: '拇指+食指', key: '2',
      pointSpell: { name: '链式雷枪', cd: 2.4, tier: 'B' },
      palmSpell:  { name: '苍穹雷罚', cd: 7.0, tier: 'A' },
      fistSpell:  { name: '电磁脉冲', cd: 2.6, tier: 'C' },
    },
    {
      id: 'ice', name: '冰', title: '寒霜', icon: '❄️', colorHex: 0x82ebff, cssColor: '#8ef0ff', finger: '拇指+中指', key: '3',
      pointSpell: { name: '破冰锥箭', cd: 2.4, tier: 'B' },
      palmSpell:  { name: '万箭冰雨', cd: 7.0, tier: 'A' },
      fistSpell:  { name: '极寒霜壁', cd: 2.6, tier: 'C' },
    },
    {
      id: 'cosmos', name: '空', title: '虚界', icon: '🌌', colorHex: 0xc278ff, cssColor: '#cf8aff', finger: '拇指+无名指', key: '4',
      pointSpell: { name: '分裂星矢', cd: 2.6, tier: 'A' },
      palmSpell:  { name: '视界黑洞', cd: 8.5, tier: 'S' },
      fistSpell:  { name: '时间静止', cd: 2.5, tier: 'U' },
    },
    {
      id: 'nature', name: '风', title: '时光', icon: '🌪', colorHex: 0x4ef5b0, cssColor: '#58ffbc', finger: '拇指+小指', key: '5',
      pointSpell: { name: '回旋光轮', cd: 2.5, tier: 'B' },
      palmSpell:  { name: '苍翠龙卷', cd: 6.5, tier: 'A' },
      fistSpell:  { name: '时光回溯', cd: 0,   tier: 'U' },
    },
  ];

  // Subtle lighting moods for the Single Grand Trial Arena (toggleable via T!)
  const ARENA_MOODS = [
    { id: 'night',  name: '星夜试炼场', icon: '🌌', top: 0x040714, mid: 0x0d1b38, hor: 0x1a2c4e, fog: 0x0b1224, sunCol: 0x9ec8ff, sunInt: 1.25, hemiSky: 0x5c88cc, hemiGnd: 0x1a1e2e, hemiInt: 0.78 },
    { id: 'dusk',   name: '暮光角斗场', icon: '🌅', top: 0x120a22, mid: 0x421c38, hor: 0x9c4838, fog: 0x2a1828, sunCol: 0xffa862, sunInt: 1.50, hemiSky: 0xff9a6e, hemiGnd: 0x261a24, hemiInt: 0.82 },
    { id: 'storm',  name: '雷鸣圣殿',   icon: '⛈', top: 0x060c18, mid: 0x132436, hor: 0x284058, fog: 0x121e2c, sunCol: 0x8ad0ff, sunInt: 1.10, hemiSky: 0x6290b2, hemiGnd: 0x151e28, hemiInt: 0.72 },
  ];

  const REACTIONS = {
    'fire+ice':         { name: '🔥 融化 ×2.0', mult: 2.0, color: '#ff9648' },
    'ice+fire':         { name: '🔥 融化 ×2.0', mult: 2.0, color: '#ff9648' },
    'fire+lightning':   { name: '💥 超载 ×1.8', mult: 1.8, color: '#ff66b0' },
    'lightning+fire':   { name: '💥 超载 ×1.8', mult: 1.8, color: '#ff66b0' },
    'ice+lightning':    { name: '⚡ 超导 ×1.6', mult: 1.6, color: '#8ef0ff' },
    'lightning+ice':    { name: '⚡ 超导 ×1.6', mult: 1.6, color: '#8ef0ff' },
    'cosmos+fire':      { name: '🌌 虚空坍缩 ×2.2', mult: 2.2, color: '#d892ff' },
    'cosmos+lightning': { name: '🌌 虚空坍缩 ×2.2', mult: 2.2, color: '#d892ff' },
    'cosmos+ice':       { name: '🌌 虚空坍缩 ×2.2', mult: 2.2, color: '#d892ff' },
    'nature+fire':      { name: '🌪 炽炎扩散 ×1.5', mult: 1.5, color: '#68ffba' },
    'nature+lightning': { name: '🌪 雷霆扩散 ×1.5', mult: 1.5, color: '#68ffba' },
    'nature+ice':       { name: '🌪 冰霜扩散 ×1.5', mult: 1.5, color: '#68ffba' },
  };

  function createArenaSkyMat(topHex, midHex, horHex) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(topHex) },
        uMid: { value: new THREE.Color(midHex) },
        uHor: { value: new THREE.Color(horHex) },
      },
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor;
        varying vec3 vDir;
        float hash31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
        void main() {
          float y = clamp(vDir.y, 0.0, 1.0);
          vec3 col = mix(mix(uHor, uMid, smoothstep(0.0, 0.35, y)), uTop, smoothstep(0.25, 0.9, y));
          if (y > 0.03) {
            float s = hash31(floor(vDir * 210.0));
            if (s > 0.992) col += vec3(0.88, 0.94, 1.0) * smoothstep(0.992, 1.0, s) * 1.15 * smoothstep(0.03, 0.25, y);
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  // Doctor Strange Eye of Agamotto 3D Holographic Time Dial (Attached right over the player's right fist!)
  function createDoctorStrangeTimeDial() {
    const group = new THREE.Group();
    const uniforms = {
      uTime:     { value: 0 },
      uSpin:     { value: 0 },
      uProgress: { value: 0 },
      uAlpha:    { value: 0 },
    };

    // Main concentric runes + 12-hour sacred clock + live 0..1 glowing progress arc!
    const dialMat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uSpin;
        uniform float uProgress;
        uniform float uAlpha;
        varying vec2 vUv;

        float ring(float r, float rad, float w) { return smoothstep(w, 0.0, abs(r - rad)); }

        void main() {
          if (uAlpha < 0.01) discard;
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;

          // Clockwise angle from top (0..1) for live Time Rewind progress arc!
          float aRaw = atan(p.x, p.y);
          float aNorm = mod(aRaw / 6.2831853 + 1.0, 1.0);
          float a1 = aRaw + uSpin + uTime * 0.45;
          float a2 = aRaw - uSpin * 1.4 - uTime * 0.65;

          // 1) Outer Eye of Agamotto concentric rings + 12 major / 36 minor clock ticks
          float outerR = ring(r, 0.94, 0.022) + ring(r, 0.80, 0.015) + ring(r, 0.54, 0.016);
          float majorTicks = ring(r, 0.87, 0.055) * smoothstep(0.86, 0.96, cos(a1 * 12.0));
          float runes = ring(r, 0.67, 0.045) * smoothstep(0.15, 0.78, sin(a2 * 24.0) * sin(a1 * 6.0));

          // 2) Dual counter-rotating sacred squares (iconic Doctor Strange Time Stone Mandala!)
          float sq1 = ring(max(abs(p.x * cos(a1 * 0.0 + uSpin) - p.y * sin(uSpin)), abs(p.x * sin(uSpin) + p.y * cos(uSpin))), 0.44, 0.018);
          float cs2 = cos(-uSpin * 1.3 + 0.7854), sn2 = sin(-uSpin * 1.3 + 0.7854);
          float sq2 = ring(max(abs(p.x * cs2 - p.y * sn2), abs(p.x * sn2 + p.y * cs2)), 0.44, 0.018);

          // 3) Live 0..100% glowing emerald-gold progress arc around the outer rim!
          float progMask = step(aNorm, max(0.015, uProgress));
          float progArc = ring(r, 0.87, 0.044) * progMask;
          // Bright leading bead at the progress tip
          float tipAng = uProgress * 6.2831853;
          vec2 tipPos = vec2(sin(tipAng), cos(tipAng)) * 0.87;
          float tipBead = exp(-length(p - tipPos) * 14.0) * 1.6;

          // 4) Blazing Emerald Time Stone Core
          float core = exp(-r * 6.2) * (0.85 + 0.35 * sin(uTime * 8.0));

          float baseMask = clamp(outerR + majorTicks * 0.9 + runes * 0.85 + (sq1 + sq2) * 0.85 + core, 0.0, 1.6);
          vec3 emerald = vec3(0.18, 1.0, 0.64);
          vec3 gold    = vec3(1.0, 0.88, 0.42);
          vec3 col = mix(emerald, gold, clamp(progArc * 0.7 + runes * 0.45, 0.0, 1.0));
          col += vec3(1.0, 0.98, 0.86) * clamp(core * 0.9 + tipBead, 0.0, 1.4);

          float totalA = clamp((baseMask * 0.88 + progArc * 1.25 + tipBead) * uAlpha, 0.0, 1.0);
          if (totalA < 0.01) discard;
          gl_FragColor = vec4(col * (1.35 + progArc * 0.6), totalA);
        }
      `,
    });

    const frontRing = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), dialMat);
    const backRing = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), dialMat);
    backRing.position.z = -0.05;
    backRing.rotation.z = 0.52;
    group.add(frontRing, backRing);
    group.visible = false;
    return { group, uniforms, frontRing, backRing };
  }

  class MagicSanctumWorld {
    constructor(renderer, audio, callbacks = {}) {
      this.renderer = renderer;
      this.audio = audio;
      this.cb = callbacks;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x0b1224, 0.0052);

      this.elapsed = 0;
      this.timeFrozen = false;
      this.shakeMag = 0;
      this.moodIdx = 0;
      this.cityReady = false;
      this.cityCenter = new THREE.Vector3(0, 4, -18);

      // Photorealistic Multi-Act GPU Particle & Shader VFX Engine
      this.vfx = new window.CinematicVFXEngine(this.scene);
      this.fct = new window.MagicVFXAtlas.FloatingCombatText();
      this.magicTex = new THREE.TextureLoader().load('assets/vfx/magic_05.png');
      this.glowTexGold = new THREE.TextureLoader().load('assets/vfx/spark_06.png');

      // Scrubbable Time-Rewind Engine (0.0 = shattered rubble, 1.0 = 100% reconstructed intact!)
      this.timeScrub = {
        active: false,      // true while debris is controlled by scrub progress
        dialActive: false,  // true ONLY while actively holding Wind fist / E with broken objects
        progress: 0.0,
        targetProgress: 0.0,
        lastTickAt: 0,
        dialAlpha: 0,
      };
      // Iconic 3D Doctor Strange Eye of Agamotto Time Dial mounted over the player's right fist!
      this.timeDial = createDoctorStrangeTimeDial();

      // Destructible & Time-Restorable Trial Arena Objects + Physics Debris Pool
      this.destructibles = []; // All 28 multi-part objects
      this.targets = this.destructibles; // Alias for HUD & target-lock compatibility
      this.grabbedTarget = null;
      this.trial = { active: false, wave: 1, maxWaves: 3, score: 0, combo: 0, maxCombo: 0, reactions: 0, comboTimer: 0 };

      this._setupLighting();
      this._buildGrandTrialArena();
      this._spawnDestructibleProps();
      this.applyMood(0, true);

      this.cityReady = true;
      setTimeout(() => this.cb.onWorldProgress?.(4, 4, '古神试炼场已就绪'), 180);
    }

    _setupLighting() {
      this.hemiLight = new THREE.HemisphereLight(0x5c88cc, 0x1a1e2e, 0.78);
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight(0x9ec8ff, 1.25);
      this.sunLight.position.set(32, 48, 22);
      this.scene.add(this.sunLight);

      this.rimLight = new THREE.DirectionalLight(0xffaa66, 0.45);
      this.rimLight.position.set(-38, 20, -34);
      this.scene.add(this.rimLight);

      // Build crisp PMREM studio reflections for stone, metal & crystals!
      if (window.PBRKit?.buildSceneEnvMap) {
        try {
          this.scene.environment = window.PBRKit.buildSceneEnvMap(this.renderer, {
            zenith: '#182b52', horizon: '#5a6e98', ground: '#141822',
          });
        } catch (_) {}
      }
    }

    // ==================== BUILD SINGLE GRAND ARCANE TRIAL ARENA ====================
    _buildGrandTrialArena() {
      // 1) Crisp Starry Arena Sky Dome
      this.skyMat = createArenaSkyMat(0x040714, 0x0d1b38, 0x1a2c4e);
      this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(420, 28, 18), this.skyMat));

      // 2) Carved Obsidian-Stone Circular Colosseum Floor (120m diameter!)
      const flagTex = window.PBRKit?.createFlagstoneTextures?.(20, 20);
      const floorMat = new THREE.MeshStandardMaterial({
        color: 0x383e4e,
        map: flagTex?.map || null,
        bumpMap: flagTex?.bumpMap || null,
        bumpScale: 0.25,
        roughnessMap: flagTex?.roughnessMap || null,
        metalness: 0.22,
        roughness: 0.68,
      });
      const floor = new THREE.Mesh(new THREE.CircleGeometry(66, 72), floorMat);
      floor.rotation.x = -Math.PI * 0.5;
      floor.position.set(0, 0, -14);
      this.scene.add(floor);

      // Outer dark void stone plain extending to horizon
      const outer = new THREE.Mesh(
        new THREE.RingGeometry(65.5, 220, 64),
        new THREE.MeshStandardMaterial({ color: 0x121622, roughness: 0.92, metalness: 0.1 })
      );
      outer.rotation.x = -Math.PI * 0.5;
      outer.position.set(0, -0.08, -14);
      this.scene.add(outer);

      // Engraved Glowing Golden Concentric Range Rings (gives crisp spatial scale to every spell blast!)
      [12, 24, 38, 54].forEach((rad, i) => {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(rad - 0.16, rad + 0.16, 80),
          new THREE.MeshBasicMaterial({
            color: i === 0 ? 0xffd078 : 0x62b8ff,
            transparent: true,
            opacity: i === 0 ? 0.55 : 0.28,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
          })
        );
        ring.rotation.x = -Math.PI * 0.5;
        ring.position.set(0, 0.03, -18);
        this.scene.add(ring);
      });

      // Outer Colosseum Ruined Perimeter Wall Columns (scenic backdrop framing the arena!)
      const colMat = new THREE.MeshStandardMaterial({ color: 0x262c3c, metalness: 0.25, roughness: 0.72 });
      const capMat = new THREE.MeshStandardMaterial({ color: 0x444c62, metalness: 0.4, roughness: 0.5 });
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const x = Math.cos(a) * 62;
        const z = -14 + Math.sin(a) * 62;
        const h = 14 + (i % 3) * 4;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.85, h, 8), colMat);
        col.position.set(x, h * 0.5, z);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.2, 4.2), capMat);
        cap.position.set(x, h + 0.5, z);
        this.scene.add(col, cap);
      }

      // Subtle floating golden dust motes across the trial arena (600 particles)
      const count = 600;
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 95;
        pos[i * 3 + 1] = 0.8 + Math.random() * 26;
        pos[i * 3 + 2] = -16 + (Math.random() - 0.5) * 95;
      }
      const dGeo = new THREE.BufferGeometry();
      dGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const dMat = new THREE.PointsMaterial({ color: 0x9cc8ff, size: 0.32, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false });
      this.arenaDust = new THREE.Points(dGeo, dMat);
      this.scene.add(this.arenaDust);
    }

    // ==================== 28 MULTI-PART DESTRUCTIBLE & TIME-RESTORABLE STRUCTURES! ====================
    _spawnDestructibleProps() {
      // Clean previous props & debris
      this.destructibles.forEach((d) => {
        if (d.intactGroup) this.scene.remove(d.intactGroup);
        d.chunks.forEach((c) => this.scene.remove(c.mesh));
      });
      this.destructibles.length = 0;
      this.grabbedTarget = null;

      const stoneMat  = new THREE.MeshStandardMaterial({ color: 0x626b7e, metalness: 0.18, roughness: 0.72 });
      const darkStone = new THREE.MeshStandardMaterial({ color: 0x3c4354, metalness: 0.25, roughness: 0.65 });
      const goldTrim  = new THREE.MeshStandardMaterial({ color: 0xdca84a, metalness: 0.82, roughness: 0.28, emissive: 0x4a2a08, emissiveIntensity: 0.35 });
      const woodMat   = new THREE.MeshStandardMaterial({ color: 0x7a5032, metalness: 0.08, roughness: 0.82 });
      const ironMat   = new THREE.MeshStandardMaterial({ color: 0x3b4250, metalness: 0.78, roughness: 0.34 });
      const obsidMat  = new THREE.MeshStandardMaterial({ color: 0x1e2230, metalness: 0.72, roughness: 0.26, emissive: 0x261248, emissiveIntensity: 0.45 });

      const crystalMats = [
        new THREE.MeshStandardMaterial({ color: 0x52d8ff, metalness: 0.65, roughness: 0.12, emissive: 0x1866aa, emissiveIntensity: 0.65 }),
        new THREE.MeshStandardMaterial({ color: 0xc272ff, metalness: 0.65, roughness: 0.12, emissive: 0x5c18a8, emissiveIntensity: 0.65 }),
        new THREE.MeshStandardMaterial({ color: 0xffa642, metalness: 0.65, roughness: 0.12, emissive: 0x993a08, emissiveIntensity: 0.65 }),
        new THREE.MeshStandardMaterial({ color: 0x4effb4, metalness: 0.65, roughness: 0.12, emissive: 0x107a52, emissiveIntensity: 0.65 }),
      ];

      // Helper: creates a destructible structure where EVERY sub-part becomes a real 3D physics debris chunk upon shattering!
      const registerStructure = (id, name, pos, hp, radius, chunkSpecs, tintHex) => {
        const intactGroup = new THREE.Group();
        intactGroup.position.copy(pos);
        const chunks = [];

        chunkSpecs.forEach((sp, idx) => {
          const mIntact = new THREE.Mesh(sp.geo, sp.mat);
          mIntact.position.set(sp.x, sp.y, sp.z);
          if (sp.rot) mIntact.rotation.set(sp.rot[0], sp.rot[1], sp.rot[2]);
          intactGroup.add(mIntact);

          // Matching real physics debris chunk (hidden while intact, launches & tumbles on shatter, flies home on Time Rewind!)
          const mDebris = new THREE.Mesh(sp.geo, sp.mat.clone());
          mDebris.visible = false;
          this.scene.add(mDebris);

          const homeWorld = new THREE.Vector3(pos.x + sp.x, pos.y + sp.y, pos.z + sp.z);
          const homeQuat = new THREE.Quaternion().setFromEuler(
            sp.rot ? new THREE.Euler(sp.rot[0], sp.rot[1], sp.rot[2]) : new THREE.Euler(0, 0, 0)
          );
          chunks.push({
            mesh: mDebris,
            homePos: homeWorld,
            homeQuat,
            pos: homeWorld.clone(),
            quat: homeQuat.clone(),
            brokenPos: homeWorld.clone(),
            brokenQuat: homeQuat.clone(),
            vel: new THREE.Vector3(),
            angVel: new THREE.Vector3(),
            halfH: sp.halfH || 0.7,
            stagger: (idx / Math.max(1, chunkSpecs.length)) * 0.22,
          });
        });

        this.scene.add(intactGroup);
        this.destructibles.push({
          id, name, tint: tintHex,
          pos: pos.clone().add(new THREE.Vector3(0, radius * 0.75, 0)),
          basePos: pos.clone(),
          homePos: pos.clone().add(new THREE.Vector3(0, radius * 0.75, 0)),
          vel: new THREE.Vector3(),
          radius,
          hp, maxHp: hp,
          alive: true,
          shattered: false,
          settled: false,
          shatterAge: 0,
          aura: null, auraTimer: 0,
          intactGroup,
          chunks,
        });
      };

      // --- A) 8 Tall Ancient Rune Pillars (inner & mid arc, HP 110) ---
      const pillarAngles = [-2.4, -1.9, -1.35, -0.8, 0.8, 1.35, 1.9, 2.4];
      pillarAngles.forEach((ang, i) => {
        const rad = i % 2 === 0 ? 15.5 : 23.5;
        const p = new THREE.Vector3(Math.sin(ang) * rad, 0, -18 - Math.cos(ang) * rad * 0.78);
        const specs = [
          { geo: new THREE.BoxGeometry(2.6, 1.1, 2.6), mat: darkStone, x: 0, y: 0.55, z: 0, halfH: 0.55 },
          { geo: new THREE.CylinderGeometry(0.95, 1.05, 2.2, 8), mat: stoneMat, x: 0, y: 2.2, z: 0, halfH: 0.9 },
          { geo: new THREE.CylinderGeometry(0.9, 0.95, 2.2, 8), mat: stoneMat, x: 0, y: 4.4, z: 0, halfH: 0.9 },
          { geo: new THREE.CylinderGeometry(0.86, 0.9, 2.2, 8), mat: stoneMat, x: 0, y: 6.6, z: 0, halfH: 0.9 },
          { geo: new THREE.CylinderGeometry(1.15, 0.92, 0.8, 8), mat: goldTrim, x: 0, y: 8.1, z: 0, halfH: 0.5 },
          { geo: new THREE.BoxGeometry(2.4, 0.8, 2.4), mat: darkStone, x: 0, y: 8.9, z: 0, halfH: 0.45 },
          { geo: new THREE.OctahedronGeometry(0.85, 0), mat: crystalMats[i % 4], x: 0, y: 10.3, z: 0, halfH: 0.75 },
        ];
        registerStructure(`pillar_${i}`, '古代符文石柱', p, 110, 3.8, specs, 0xffd278);
      });

      // --- B) 4 Grand Stone Archway Gates (massive 3-part gates, HP 180) ---
      const gatePositions = [
        new THREE.Vector3(-13, 0, -14),
        new THREE.Vector3(13, 0, -14),
        new THREE.Vector3(0, 0, -29),
        new THREE.Vector3(0, 0, -6),
      ];
      gatePositions.forEach((p, i) => {
        const specs = [
          { geo: new THREE.BoxGeometry(1.9, 3.0, 1.9), mat: darkStone, x: -3.0, y: 1.5, z: 0, halfH: 1.0 },
          { geo: new THREE.BoxGeometry(1.7, 3.0, 1.7), mat: stoneMat,  x: -3.0, y: 4.5, z: 0, halfH: 1.0 },
          { geo: new THREE.BoxGeometry(1.7, 2.4, 1.7), mat: stoneMat,  x: -3.0, y: 7.2, z: 0, halfH: 0.9 },
          { geo: new THREE.BoxGeometry(1.9, 3.0, 1.9), mat: darkStone, x: 3.0,  y: 1.5, z: 0, halfH: 1.0 },
          { geo: new THREE.BoxGeometry(1.7, 3.0, 1.7), mat: stoneMat,  x: 3.0,  y: 4.5, z: 0, halfH: 1.0 },
          { geo: new THREE.BoxGeometry(1.7, 2.4, 1.7), mat: stoneMat,  x: 3.0,  y: 7.2, z: 0, halfH: 0.9 },
          { geo: new THREE.BoxGeometry(4.4, 1.5, 2.2), mat: darkStone, x: -2.0, y: 9.1, z: 0, halfH: 0.75 },
          { geo: new THREE.BoxGeometry(4.4, 1.5, 2.2), mat: darkStone, x: 2.0,  y: 9.1, z: 0, halfH: 0.75 },
          { geo: new THREE.BoxGeometry(9.6, 0.65, 2.5), mat: goldTrim, x: 0,    y: 10.1, z: 0, halfH: 0.4 },
        ];
        registerStructure(`gate_${i}`, '试炼石门牌坊', p, 180, 5.2, specs, 0x98b4d8);
      });

      // --- C) 6 Glowing Arcane Crystal Obelisks (HP 95, shatter into sparkling shards!) ---
      const crystalSpots = [
        [-7.5, -19], [7.5, -19], [-21, -24], [21, -24], [-10, -33], [10, -33],
      ];
      crystalSpots.forEach(([cx, cz], i) => {
        const cm = crystalMats[i % 4];
        const colHex = cm.color.getHex();
        const specs = [
          { geo: new THREE.CylinderGeometry(1.6, 2.0, 1.0, 6), mat: darkStone, x: 0, y: 0.5, z: 0, halfH: 0.5 },
          { geo: new THREE.OctahedronGeometry(1.35, 0), mat: cm, x: 0, y: 2.3, z: 0, halfH: 0.9 },
          { geo: new THREE.OctahedronGeometry(1.25, 0), mat: cm, x: 0, y: 4.3, z: 0, halfH: 0.9 },
          { geo: new THREE.ConeGeometry(1.1, 3.2, 6),   mat: cm, x: 0, y: 6.6, z: 0, halfH: 1.0 },
          { geo: new THREE.ConeGeometry(0.65, 2.6, 5),  mat: cm, x: -1.3, y: 2.0, z: 0.5, rot: [0.1, 0, 0.32], halfH: 0.7 },
          { geo: new THREE.ConeGeometry(0.65, 2.6, 5),  mat: cm, x: 1.3,  y: 2.0, z: -0.4, rot: [-0.1, 0, -0.32], halfH: 0.7 },
          { geo: new THREE.ConeGeometry(0.6, 2.2, 5),   mat: cm, x: 0.2,  y: 1.8, z: 1.3, rot: [0.35, 0, 0], halfH: 0.65 },
        ];
        registerStructure(`crystal_${i}`, '元素水晶方尖碑', new THREE.Vector3(cx, 0, cz), 95, 3.5, specs, colHex);
      });

      // --- D) 6 Wooden-Iron Watchtowers & Flame Braziers (HP 75, super crunchy destruction!) ---
      const towerSpots = [
        [-6.5, -10.5], [6.5, -10.5], [-18, -8], [18, -8], [-15, -27], [15, -27],
      ];
      towerSpots.forEach(([tx, tz], i) => {
        const specs = [
          { geo: new THREE.BoxGeometry(0.45, 4.4, 0.45), mat: woodMat, x: -1.1, y: 2.2, z: -1.1, halfH: 0.4 },
          { geo: new THREE.BoxGeometry(0.45, 4.4, 0.45), mat: woodMat, x: 1.1,  y: 2.2, z: -1.1, halfH: 0.4 },
          { geo: new THREE.BoxGeometry(0.45, 4.4, 0.45), mat: woodMat, x: -1.1, y: 2.2, z: 1.1,  halfH: 0.4 },
          { geo: new THREE.BoxGeometry(0.45, 4.4, 0.45), mat: woodMat, x: 1.1,  y: 2.2, z: 1.1,  halfH: 0.4 },
          { geo: new THREE.BoxGeometry(3.0, 0.4, 3.0),   mat: woodMat, x: 0,    y: 4.5, z: 0,    halfH: 0.3 },
          { geo: new THREE.BoxGeometry(2.8, 1.0, 0.35),  mat: ironMat, x: 0,    y: 5.2, z: 1.25, halfH: 0.4 },
          { geo: new THREE.CylinderGeometry(1.1, 0.65, 1.0, 8), mat: ironMat, x: 0, y: 5.2, z: 0, halfH: 0.5 },
          { geo: new THREE.OctahedronGeometry(0.75, 0),  mat: goldTrim, x: 0,   y: 6.1, z: 0,    halfH: 0.5 },
        ];
        registerStructure(`tower_${i}`, '试炼箭塔火盆', new THREE.Vector3(tx, 0, tz), 75, 3.2, specs, 0xff9a44);
      });

      // --- E) 4 Heavy Armored Obsidian Monoliths (HP 280 — S-tier tough boss monuments!) ---
      const monoSpots = [
        [-24, -15], [24, -15], [-9, -39], [9, -39],
      ];
      monoSpots.forEach(([mx, mz], i) => {
        const specs = [
          { geo: new THREE.BoxGeometry(4.4, 1.6, 2.8), mat: darkStone, x: 0, y: 0.8, z: 0, halfH: 0.8 },
          { geo: new THREE.BoxGeometry(1.8, 3.4, 1.8), mat: obsidMat, x: -1.0, y: 3.3, z: 0, halfH: 1.0 },
          { geo: new THREE.BoxGeometry(1.8, 3.4, 1.8), mat: obsidMat, x: 1.0,  y: 3.3, z: 0, halfH: 1.0 },
          { geo: new THREE.BoxGeometry(1.7, 3.4, 1.7), mat: obsidMat, x: -0.9, y: 6.7, z: 0, halfH: 1.0 },
          { geo: new THREE.BoxGeometry(1.7, 3.4, 1.7), mat: obsidMat, x: 0.9,  y: 6.7, z: 0, halfH: 1.0 },
          { geo: new THREE.BoxGeometry(3.2, 2.6, 1.6), mat: obsidMat, x: 0,    y: 9.7, z: 0, halfH: 1.0 },
          { geo: new THREE.BoxGeometry(3.8, 0.7, 2.1), mat: goldTrim, x: 0,    y: 11.3, z: 0, halfH: 0.4 },
          { geo: new THREE.ConeGeometry(1.5, 2.8, 4),  mat: obsidMat, x: 0,    y: 13.0, z: 0, halfH: 0.9 },
        ];
        registerStructure(`mono_${i}`, '黑曜石巨碑', new THREE.Vector3(mx, 0, mz), 280, 4.8, specs, 0xb872ff);
      });

      this._emitTrialHud();
      this._emitTimeScrub(false, 0);
    }

    applyMood(idx, silent = false) {
      this.moodIdx = ((idx % ARENA_MOODS.length) + ARENA_MOODS.length) % ARENA_MOODS.length;
      const m = ARENA_MOODS[this.moodIdx];
      this.skyMat.uniforms.uTop.value.setHex(m.top);
      this.skyMat.uniforms.uMid.value.setHex(m.mid);
      this.skyMat.uniforms.uHor.value.setHex(m.hor);
      this.scene.fog.color.setHex(m.fog);
      this.sunLight.color.setHex(m.sunCol);
      this.sunLight.intensity = m.sunInt;
      this.hemiLight.color.setHex(m.hemiSky);
      this.hemiLight.groundColor.setHex(m.hemiGnd);
      this.hemiLight.intensity = m.hemiInt;
      if (!silent) {
        this.audio?.playWeatherShift?.();
        this.cb.onWeatherChange?.(m);
      }
      return m;
    }

    cycleWeather() { return this.applyMood(this.moodIdx + 1, false); }

    // Fast analytical aiming at arena structures or the carved stone floor!
    raycastAim(camera, ndc) {
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
      const ray = raycaster.ray;

      let hitObj = null;
      let bestDist = Infinity;
      for (let i = 0; i < this.destructibles.length; i++) {
        const d = this.destructibles[i];
        if (!d.alive) continue;
        if (ray.distanceToPoint(d.pos) < d.radius * 1.15) {
          const dist = ray.origin.distanceTo(d.pos);
          if (dist < bestDist) { bestDist = dist; hitObj = d; }
        }
      }
      if (hitObj) return { point: hitObj.pos.clone(), entity: hitObj };

      const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.2);
      const hit = new THREE.Vector3();
      if (ray.intersectPlane(floorPlane, hit) && hit.distanceTo(camera.position) < 110) {
        const off = hit.clone().sub(new THREE.Vector3(0, 0, -18));
        if (off.length() > 52) hit.set(0, 0.2, -18).add(off.setLength(52));
        return { point: hit, entity: null };
      }
      return { point: ray.origin.clone().addScaledVector(ray.direction, 30), entity: null };
    }

    // ==================== SHATTERING & DAMAGE ENGINE ====================
    _shatterStructure(d, blastOrigin, force = 22) {
      d.alive = false;
      d.shattered = true;
      d.settled = false;
      d.shatterAge = 0;
      d.intactGroup.visible = false;

      // Reset rewind slider to 0% whenever fresh destruction happens
      this.timeScrub.progress = 0;
      this.timeScrub.targetProgress = 0;

      d.chunks.forEach((c) => {
        c.pos.copy(c.homePos);
        c.quat.copy(c.homeQuat);
        const out = c.pos.clone().sub(blastOrigin);
        if (out.lengthSq() < 0.2) out.set(Math.random() - 0.5, 1, Math.random() - 0.5);
        out.normalize();
        const spd = force * (0.55 + Math.random() * 0.75);
        c.vel.set(
          out.x * spd + (Math.random() - 0.5) * 9,
          Math.max(5.5, out.y * spd + 7 + Math.random() * 9),
          out.z * spd + (Math.random() - 0.5) * 9
        );
        c.angVel.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
        c.mesh.position.copy(c.pos);
        c.mesh.quaternion.copy(c.quat);
        c.mesh.visible = true;
      });

      this.vfx.emitSparks(d.pos, 110, { color: d.tint, color2: 0xffe498, speed: 22, size: 2.2, life: 1.1 });
      this.vfx.emitSmoke(d.pos, 14, { color: 0x5c5864, color2: 0x1a1c24, speed: 10, spread: 3.5, size: 8.5, life: 1.8, alpha: 0.42 });
      this.audio?.playShatter?.(d.name.includes('水晶'));
      this._emitTimeScrub(this.timeScrub.active, 0);
    }

    _applySpellDamage(origin, radius, baseDamage, elementId, knockback = 20) {
      let hits = 0;
      const elMeta = MAGIC_ELEMENTS.find((e) => e.id === elementId) || MAGIC_ELEMENTS[0];

      // Also blast already-loose physics debris chunks so explosions send rubble flying!
      for (let i = 0; i < this.destructibles.length; i++) {
        const d = this.destructibles[i];
        if (d.shattered && !this.timeScrub.active) {
          d.chunks.forEach((c) => {
            const dist = c.pos.distanceTo(origin);
            if (dist < radius * 1.15) {
              const dir = c.pos.clone().sub(origin).normalize();
              const impulse = Math.max(4, (1 - dist / (radius * 1.15)) * Math.abs(knockback));
              c.vel.addScaledVector(dir, knockback >= 0 ? impulse : -impulse * 0.8);
              c.vel.y += 5 + Math.random() * 6;
              d.settled = false;
            }
          });
        }
        if (!d.alive) continue;
        const dist = d.pos.distanceTo(origin);
        if (dist > radius + d.radius) continue;

        hits++;
        let dmg = Math.round(baseDamage * (1 - (dist / (radius + d.radius + 1)) * 0.3));
        let reaction = null;
        if (d.aura && d.aura !== elementId && REACTIONS[`${d.aura}+${elementId}`]) {
          reaction = REACTIONS[`${d.aura}+${elementId}`];
          dmg = Math.round(dmg * reaction.mult);
          d.aura = null; d.auraTimer = 0;
          this.trial.reactions++;
        }
        if (!reaction) { d.aura = elementId; d.auraTimer = 6.0; }

        d.hp = Math.max(0, d.hp - dmg);
        this.fct.spawn(d.pos, `-${dmg}`, elMeta.cssColor, dmg >= 100);
        if (reaction) {
          this.fct.spawn(d.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), reaction.name, reaction.color, true);
          this.vfx.emitSparks(d.pos, 80, { color: elMeta.colorHex, color2: 0xffffff, speed: 24, size: 2.4, life: 0.9 });
        }

        // Shake intact building slightly when damaged!
        if (d.hp > 0) {
          d.intactGroup.position.x = d.basePos.x + (Math.random() - 0.5) * 0.45;
          d.intactGroup.position.z = d.basePos.z + (Math.random() - 0.5) * 0.45;
          setTimeout(() => { if (d.intactGroup) d.intactGroup.position.copy(d.basePos); }, 90);
        } else {
          this._shatterStructure(d, origin, Math.max(16, Math.abs(knockback)));
          this.trial.score += 220;
        }

        this.trial.combo++;
        this.trial.maxCombo = Math.max(this.trial.maxCombo, this.trial.combo);
        this.trial.comboTimer = 4.5;
        this.trial.score += dmg;
      }

      if (hits > 0) this._emitTrialHud();
      return hits;
    }

    // ==================== 15 COMPLETELY DISTINCT PARTICLEFX & PIXELFX SKILLS! ====================
    castSkill(elementId, actionType, targetPos, cameraPos) {
      const p = targetPos.clone();
      const handOrigin = cameraPos
        ? cameraPos.clone().add(new THREE.Vector3(0, -1.2, 0)).addScaledVector(p.clone().sub(cameraPos).normalize(), 3.2)
        : p.clone().add(new THREE.Vector3(0, 6, 18));

      // ---- 🔥 FIRE: 1) Bouncing Bomb Toss | 2) Colossal Falling Meteor | 3) Sweeping Crescent Flame Slash ----
      if (elementId === 'fire') {
        if (actionType === 'point') {
          this.audio?.playFireball?.();
          this.vfx.spawnBouncingBomb(handOrigin, p, {
            onBounce: (bp) => {
              this.audio?.playFireball?.();
              this.vfx.flashLight(bp, 0xff8828, 10, 0.3);
              this.vfx.spawnShockwaveRing(bp, { color: 0xffaa44, rStart: 0.8, rEnd: 7.5, duration: 0.45 });
            },
            onDetonate: (dp) => {
              this.audio?.playMeteorStrike?.();
              this.shakeMag = Math.max(this.shakeMag, 0.72);
              this.cb.onImpactFrame?.('rgba(255, 118, 32, 0.22)', 160);
              this.vfx.flashLight(dp.clone().add(new THREE.Vector3(0, 4, 0)), 0xff7018, 14, 1.0);
              this.vfx.spawnVolumetricSphere(dp, { inner: 0xfff6d2, mid: 0xff7014, outer: 0x991202, rStart: 2.0, rEnd: 17.5, duration: 1.35 });
              this.vfx.spawnShockwaveRing(dp, { color: 0xff9830, rStart: 2.0, rEnd: 28.0, duration: 0.95 });
              this.vfx.spawnScorchDecal(dp, { color: 0xff5a12, size: 16, duration: 9.0 });
              this.vfx.emitSparks(dp, 680, { color: 0xffe488, color2: 0xff2c00, speed: 34, spread: 3.5, size: 2.6, life: 1.5, gravity: -12 });
              this.vfx.emitSmoke(dp, 55, { color: 0x5c3624, color2: 0x141014, speed: 12, spread: 5.0, size: 11, life: 2.3, alpha: 0.46 });
              this._applySpellDamage(dp, 15.0, 125, 'fire', 24);
            },
          });
          return '💣 炽焰弹跳爆弹';
        }
        if (actionType === 'palm') {
          this.audio?.playMeteorWhoosh?.();
          const startSky = p.clone().add(new THREE.Vector3(-22, 68, -14));
          this.vfx.spawnSacredMandala(new THREE.Vector3(p.x, 0.15, p.z), { color: 0xff7b28, scale: 34, horizontal: true, duration: 1.6 });
          this.vfx.spawnMeteor(startSky, new THREE.Vector3(p.x, 1.0, p.z), {
            radius: 4.8, duration: 0.85,
            onImpact: (ep) => {
              this.audio?.playMeteorStrike?.();
              this.shakeMag = Math.max(this.shakeMag, 1.15);
              this.cb.onImpactFrame?.('rgba(255, 118, 32, 0.26)', 200);
              this.vfx.flashLight(ep.clone().add(new THREE.Vector3(0, 6, 0)), 0xff6e18, 16, 1.4);
              this.vfx.spawnVolumetricSphere(ep, { inner: 0xfff4c8, mid: 0xff6a10, outer: 0x8a0c02, rStart: 4.0, rEnd: 29.0, duration: 1.9, riseSpeed: 4.2 });
              this.vfx.spawnShockwaveRing(ep, { color: 0xffa438, rStart: 4.0, rEnd: 48.0, duration: 1.35 });
              this.vfx.spawnShockwaveRing(ep, { color: 0xff5212, rStart: 3.0, rEnd: 36.0, duration: 1.05, horizontal: false });
              this.vfx.spawnScorchDecal(ep, { color: 0xff4c0c, size: 32, duration: 12.0 });
              this.vfx.emitSparks(ep, 1200, { color: 0xffea94, color2: 0xff2800, speed: 46, spread: 6.0, size: 3.0, life: 2.1, gravity: -12, upBias: 0.55 });
              this.vfx.emitSmoke(ep.clone().add(new THREE.Vector3(0, 3, 0)), 110, { color: 0x623620, color2: 0x141014, speed: 17, spread: 9.0, size: 15, life: 3.0, alpha: 0.48 });
              this._applySpellDamage(ep, 26.0, 295, 'fire', 32);
            },
          });
          return '☄️ 天外陨星 · 焚天';
        }
        if (actionType === 'fist') {
          this.audio?.playFireball?.();
          this.shakeMag = Math.max(this.shakeMag, 0.45);
          const dir = p.clone().sub(handOrigin); dir.y = 0;
          if (dir.lengthSq() < 0.01) dir.set(0, 0, -1);
          const start = handOrigin.clone(); start.y = 3.2;
          this.vfx.flashLight(start, 0xff7820, 12, 0.7);
          this.vfx.spawnCrescentSlash(start, dir, {
            color: 0xff6e18, width: 26, speed: 52, duration: 0.92,
            onSweep: (sp) => {
              this.vfx.spawnScorchDecal(sp, { color: 0xff6a18, size: 9, duration: 5.0 });
              this._applySpellDamage(sp, 11.0, 95, 'fire', 22);
            },
          });
          return '🔥 炽炎月斩';
        }
      }

      // ---- ⚡ LIGHTNING: 1) Chain-Lightning Spear (5 Jumps!) | 2) 7-Bolt Sky Storm | 3) 32m EMP Pulse Wave ----
      if (elementId === 'lightning') {
        if (actionType === 'point') {
          this.audio?.playLightning?.();
          this.shakeMag = Math.max(this.shakeMag, 0.55);
          // Build chain-jump path starting from hand -> first target -> 4 nearest intact structures!
          const visited = new Set();
          const hops = [handOrigin.clone(), p.clone()];
          let cur = p.clone();
          for (let h = 0; h < 4; h++) {
            let best = null, bestD = 24;
            for (let i = 0; i < this.destructibles.length; i++) {
              const d = this.destructibles[i];
              if (!d.alive || visited.has(d.id)) continue;
              const dist = d.pos.distanceTo(cur);
              if (dist > 1.5 && dist < bestD) { bestD = dist; best = d; }
            }
            if (!best) break;
            visited.add(best.id);
            hops.push(best.pos.clone());
            cur = best.pos.clone();
          }
          hops.forEach((pt, idx) => {
            if (idx === 0) return;
            setTimeout(() => {
              this.audio?.playLightning?.();
              this.vfx.flashLight(pt, 0x4cc8ff, 12, 0.45);
              this.vfx.spawnLightningBolt(hops[idx - 1], pt, { coreColor: 0xeefaff, glowColor: 0x229eff, branches: 4, jitter: 3.5, radius: 0.22, duration: 0.45 });
              this.vfx.spawnShockwaveRing(pt, { color: 0x62e0ff, rStart: 1.0, rEnd: 12.0, duration: 0.55, horizontal: false });
              this.vfx.emitSparks(pt, 220, { color: 0xe6fbff, color2: 0x2288ff, speed: 28, size: 2.2, life: 0.95, gravity: -12, kind: 2.0 });
              this._applySpellDamage(pt, 8.5, 115, 'lightning', 18);
            }, (idx - 1) * 110);
          });
          return '⚡ 链式雷枪';
        }
        if (actionType === 'palm') {
          this.audio?.playLightning?.();
          this.shakeMag = Math.max(this.shakeMag, 0.95);
          this.cb.onImpactFrame?.('rgba(96, 214, 255, 0.22)', 180);
          for (let i = 0; i < 7; i++) {
            const ang = (i / 6) * Math.PI * 2;
            const rad = i === 0 ? 0 : (11 + (i % 2) * 8);
            const ep = new THREE.Vector3(p.x + Math.cos(ang) * rad, 0.4, p.z + Math.sin(ang) * rad * 0.75);
            setTimeout(() => {
              this.audio?.playLightning?.();
              this.shakeMag = Math.max(this.shakeMag, 0.55);
              const sky = ep.clone().add(new THREE.Vector3((Math.random() - 0.5) * 16, 70, (Math.random() - 0.5) * 12));
              this.vfx.flashLight(ep.clone().add(new THREE.Vector3(0, 8, 0)), 0x4cc8ff, 14, 0.55);
              this.vfx.spawnLightningBolt(sky, ep, { coreColor: 0xeefaff, glowColor: 0x229eff, branches: 8, jitter: 9.0, radius: 0.26, duration: 0.52 });
              this.vfx.spawnShockwaveRing(ep, { color: 0x70e8ff, rStart: 2.0, rEnd: 26.0, duration: 0.85 });
              this.vfx.spawnScorchDecal(ep, { color: 0x38b4ff, size: 12, duration: 8.0 });
              this.vfx.emitSparks(ep, 280, { color: 0xffffff, color2: 0x2688ff, speed: 34, spread: 4, size: 2.3, life: 1.2, gravity: -13, kind: 2.0 });
              this._applySpellDamage(ep, 13.0, 145, 'lightning', 22);
            }, i * 165);
          }
          return '🌩 苍穹雷罚阵';
        }
        if (actionType === 'fist') {
          this.audio?.playLightning?.();
          this.shakeMag = Math.max(this.shakeMag, 0.50);
          const center = new THREE.Vector3(p.x, 1.5, p.z);
          this.vfx.flashLight(center, 0x58d8ff, 14, 0.85);
          this.vfx.spawnShockwaveRing(center, { color: 0x58e0ff, rStart: 2.0, rEnd: 36.0, duration: 0.85 });
          this.vfx.spawnShockwaveRing(center, { color: 0x9c68ff, rStart: 1.5, rEnd: 30.0, duration: 0.72, horizontal: false });
          this.vfx.emitSparks(center, 620, { color: 0xe6fbff, color2: 0x4c88ff, speed: 42, ringRadius: 4, size: 2.3, life: 1.15, gravity: -6, kind: 2.0 });
          this._applySpellDamage(center, 22.0, 88, 'lightning', 32);
          return '⚡ 电磁脉冲环';
        }
      }

      // ---- ❄️ ICE: 1) Frost Arrow -> 9-Spike Crystal Cluster | 2) 18-Spear Glacial Rain Volley | 3) Glacial Frost Barrier ----
      if (elementId === 'ice') {
        if (actionType === 'point') {
          this.audio?.playIceFreeze?.();
          this.vfx.spawnFrostArrow(handOrigin, new THREE.Vector3(p.x, 0.4, p.z), {
            onImpact: (ip) => {
              this.audio?.playShatter?.(true);
              this.shakeMag = Math.max(this.shakeMag, 0.45);
              this.vfx.flashLight(ip.clone().add(new THREE.Vector3(0, 4, 0)), 0x86f0ff, 13, 0.9);
              this.vfx.spawnShockwaveRing(ip, { color: 0xa2f6ff, rStart: 1.5, rEnd: 24.0, duration: 1.0 });
              this.vfx.spawnScorchDecal(ip, { color: 0x70e8ff, size: 18, icy: true, duration: 9.0 });
              this.vfx.emitSparks(ip, 520, { color: 0xf4feff, color2: 0x3eb8ff, speed: 28, spread: 4.0, size: 2.3, life: 1.6, gravity: -7 });
              this.vfx.emitSmoke(ip, 45, { color: 0x9ad8f4, color2: 0x2e587e, speed: 12, spread: 6.0, size: 11, life: 2.1, alpha: 0.30, gravity: 0.6 });
              this._applySpellDamage(ip, 14.0, 120, 'ice', 18);
            },
          });
          return '🏹 霜冻破冰箭';
        }
        if (actionType === 'palm') {
          this.audio?.playIceFreeze?.();
          this.shakeMag = Math.max(this.shakeMag, 0.68);
          this.cb.onImpactFrame?.('rgba(130, 234, 255, 0.22)', 180);
          const center = new THREE.Vector3(p.x, 0.4, p.z);
          this.vfx.spawnSacredMandala(center, { color: 0x8ef2ff, scale: 36, horizontal: true, duration: 2.6 });
          this.vfx.spawnArrowVolley(center, {
            count: 18, radius: 19, color: 0x92f4ff,
            onArrowLand: (lp) => {
              this._applySpellDamage(lp, 7.0, 52, 'ice', 12);
            },
            onFinalShatter: () => {
              this.audio?.playShatter?.(true);
              this.vfx.flashLight(center.clone().add(new THREE.Vector3(0, 6, 0)), 0x9cf6ff, 14, 0.8);
              this.vfx.spawnShockwaveRing(center, { color: 0xb2f8ff, rStart: 3, rEnd: 38, duration: 1.1 });
              this.vfx.spawnScorchDecal(center, { color: 0x72e6ff, size: 28, icy: true, duration: 10.0 });
              this._applySpellDamage(center, 22.0, 120, 'ice', 22);
            },
          });
          return '❄️ 万箭冰雨';
        }
        if (actionType === 'fist') {
          this.audio?.playIceFreeze?.();
          this.shakeMag = Math.max(this.shakeMag, 0.42);
          const dir = p.clone().sub(handOrigin); dir.y = 0;
          if (dir.lengthSq() < 0.01) dir.set(0, 0, -1);
          const start = handOrigin.clone(); start.y = 2.8;
          this.vfx.spawnCrescentSlash(start, dir, {
            color: 0x72ecff, width: 24, speed: 44, duration: 0.88,
            onSweep: (sp) => {
              this.vfx.spawnScorchDecal(sp, { color: 0x72e8ff, size: 10, icy: true, duration: 7.0 });
              this.vfx.emitSparks(sp, 90, { color: 0xf0feff, color2: 0x3cb8ff, speed: 18, size: 2.1, life: 1.0, gravity: -6 });
              this._applySpellDamage(sp, 10.5, 92, 'ice', 16);
            },
          });
          return '🧊 极寒霜壁';
        }
      }

      // ---- 🌌 COSMOS: 1) Mid-Air 1->5 Splitting Star Arrow | 2) 28m Relativistic Black Hole | 3) Chrono Bullet-Time Freeze ----
      if (elementId === 'cosmos') {
        if (actionType === 'point') {
          this.audio?.playGravityWave?.(true);
          this.vfx.spawnSplittingArrow(handOrigin, new THREE.Vector3(p.x, 1.0, p.z), {
            onSubHit: (hp) => {
              this.audio?.playShatter?.(false);
              this.vfx.flashLight(hp, 0xc872ff, 11, 0.5);
              this.vfx.spawnShockwaveRing(hp, { color: 0xd88cff, rStart: 1.0, rEnd: 13.0, duration: 0.65 });
              this.vfx.spawnScorchDecal(hp, { color: 0xb458ff, size: 10, duration: 7.0 });
              this.vfx.emitSparks(hp, 180, { color: 0xffe6a4, color2: 0x9a38ff, speed: 24, size: 2.2, life: 1.1, gravity: -8 });
              this._applySpellDamage(hp, 10.5, 118, 'cosmos', 18);
            },
          });
          return '✨ 分裂星矢 (1→5)';
        }
        if (actionType === 'palm') {
          this.audio?.playGravityWave?.(true);
          this.shakeMag = Math.max(this.shakeMag, 0.60);
          const bhPos = new THREE.Vector3(p.x, 8.5, p.z);
          this.vfx.flashLight(bhPos, 0xb868ff, 14, 2.6);
          this.vfx.emitSparks(bhPos, 650, { color: 0xdc94ff, color2: 0xffd068, speed: 14, ringRadius: 24, spread: 10, size: 2.3, life: 2.4, gravity: 0, drag: 0.97 });
          this.vfx.spawnBlackHole(bhPos, {
            size: 28.0, duration: 2.75,
            onCollapse: (cp) => {
              this.audio?.playMeteorStrike?.();
              this.shakeMag = Math.max(this.shakeMag, 1.15);
              this.cb.onImpactFrame?.('rgba(204, 118, 255, 0.25)', 200);
              this.vfx.flashLight(cp, 0xd888ff, 16, 1.4);
              this.vfx.spawnVolumetricSphere(cp, { inner: 0xffffff, mid: 0xd072ff, outer: 0x4810aa, rStart: 3.0, rEnd: 32.0, duration: 1.65, riseSpeed: 0 });
              this.vfx.spawnShockwaveRing(cp, { color: 0xe298ff, rStart: 4.0, rEnd: 52.0, duration: 1.35, horizontal: false });
              this.vfx.spawnScorchDecal(cp, { color: 0xb858ff, size: 30, duration: 11.0 });
              this.vfx.emitSparks(cp, 1250, { color: 0xffe6a8, color2: 0x9b42ff, speed: 48, spread: 5.0, size: 2.9, life: 2.0, gravity: -3.5 });
              this._applySpellDamage(cp, 28.0, 310, 'cosmos', 32);
            },
          });
          return '🌌 视界黑洞';
        }
        if (actionType === 'fist') {
          this.timeFrozen = !this.timeFrozen;
          this.audio?.playTimeStop?.(this.timeFrozen);
          this.cb.onImpactFrame?.(this.timeFrozen ? 'rgba(138, 92, 255, 0.28)' : 'rgba(82, 248, 200, 0.20)', 220);
          this.vfx.spawnSacredMandala(new THREE.Vector3(p.x, 6, p.z), { color: this.timeFrozen ? 0xb878ff : 0x58ffbe, scale: 34, horizontal: false, duration: 1.6 });
          return this.timeFrozen ? '⏳ 时间静止 · 碎石定格' : '▶️ 时空恢复流动';
        }
      }

      // ---- 🌪 WIND / TIME: 1) Curved Returning Chakram | 2) 38m Debris-Lifting Cyclone | 3) Continuous Scrubbable Time Rewind! ----
      if (elementId === 'nature') {
        if (actionType === 'point') {
          this.audio?.playTornado?.();
          this.vfx.spawnReturningChakram(handOrigin, p, {
            color: 0x52ffbc, size: 9.5,
            onHitSweep: (cp) => {
              this.vfx.flashLight(cp, 0x52ffbc, 8, 0.25);
              this._applySpellDamage(cp, 9.5, 92, 'nature', 22);
            },
          });
          return '🌀 回旋光轮';
        }
        if (actionType === 'palm') {
          this.audio?.playTornado?.();
          this.shakeMag = Math.max(this.shakeMag, 0.52);
          const cp = new THREE.Vector3(p.x, 1.0, p.z);
          this.vfx.flashLight(cp, 0x52ffbc, 14, 1.4);
          this.vfx.spawnSacredMandala(cp, { color: 0x52ffbc, scale: 34, horizontal: true, duration: 3.1 });
          this.vfx.spawnVortexEmitter(cp, { color1: 0x9cffd8, color2: 0xffe478, smokeColor: 0x3a6e64, radius: 24, height: 38, rate: 540, duration: 3.2, swirl: 54, lift: 24, particleSize: 2.4 });
          this._applySpellDamage(cp, 22.0, 155, 'nature', 28);
          return '🌪 苍翠龙卷';
        }
      }
      return '';
    }

    // ==================== TRUE CONTINUOUS SCRUBBABLE TIME REWIND (0% <-> 100%)! ====================
    getBrokenCount() {
      let n = 0;
      for (let i = 0; i < this.destructibles.length; i++) if (this.destructibles[i].shattered) n++;
      return n;
    }

    // Capture current settled debris positions as the 0% "broken anchor" right before scrubbing starts!
    _snapshotBrokenAnchors() {
      for (let i = 0; i < this.destructibles.length; i++) {
        const d = this.destructibles[i];
        if (!d.shattered) continue;
        d.chunks.forEach((c) => {
          c.brokenPos.copy(c.pos);
          c.brokenQuat.copy(c.quat);
          c.vel.set(0, 0, 0);
          c.angVel.set(0, 0, 0);
        });
      }
    }

    beginTimeScrub() {
      if (this.getBrokenCount() === 0) {
        this.timeScrub.dialActive = false;
        this.timeScrub.active = false;
        return;
      }
      if (!this.timeScrub.active) {
        this._snapshotBrokenAnchors();
      }
      this.timeScrub.active = true;
      this.timeScrub.dialActive = true;
      this.audio?.playTimeDialOpen?.();
      this._emitTimeScrub(true, 0);
    }

    // Direct 0..1 control (auto-commits and fades away the Time Dial immediately upon reaching 100%!)
    setTimeRewindProgress(val01, commitOnFull = true) {
      const broken = this.getBrokenCount();
      if (broken === 0) {
        this.timeScrub.dialActive = false;
        this.timeScrub.active = false;
        return;
      }
      if (!this.timeScrub.active) {
        this._snapshotBrokenAnchors();
        this.timeScrub.active = true;
      }
      this.timeScrub.dialActive = true;
      const prev = this.timeScrub.targetProgress;
      this.timeScrub.targetProgress = THREE.MathUtils.clamp(val01, 0, 1);
      const dir = this.timeScrub.targetProgress - prev;

      const now = performance.now();
      if (Math.abs(dir) > 0.008 && now - this.timeScrub.lastTickAt > 85) {
        this.timeScrub.lastTickAt = now;
        this.audio?.playTimeScrubTick?.(this.timeScrub.targetProgress, dir >= 0);
      }

      if (commitOnFull && this.timeScrub.targetProgress >= 0.985) {
        this.commitFullRestoration();
      } else {
        this._emitTimeScrub(true, dir);
      }
    }

    scrubTimeHorizontal(deltaX) {
      const broken = this.getBrokenCount();
      if (broken === 0) {
        this.timeScrub.dialActive = false;
        this.timeScrub.active = false;
        return;
      }
      // Short, effortless travel (~28% webcam width sweeps 0% -> 100% smoothly!)
      const step = deltaX * 3.4;
      this.setTimeRewindProgress(this.timeScrub.targetProgress + step, true);
    }

    endTimeScrub() {
      this.timeScrub.dialActive = false;
      if (!this.timeScrub.active) return;
      if (this.timeScrub.targetProgress >= 0.92) {
        this.commitFullRestoration();
      } else if (this.timeScrub.targetProgress <= 0.04) {
        this.timeScrub.active = false;
        this.timeScrub.progress = 0;
        this.timeScrub.targetProgress = 0;
        this._emitTimeScrub(false, 0);
      } else {
        // Debris stays suspended at current progress while the hand Time Dial fades cleanly away!
        this._emitTimeScrub(true, 0);
      }
    }

    commitFullRestoration() {
      this.timeScrub.active = false;
      this.timeScrub.dialActive = false;
      this.timeScrub.progress = 0;
      this.timeScrub.targetProgress = 0;
      this.timeFrozen = false;
      this.audio?.playTimeRewind?.();
      this.destructibles.forEach((d) => {
        if (d.shattered) {
          d.shattered = false;
          d.alive = true;
          d.hp = d.maxHp;
          d.aura = null;
          d.intactGroup.visible = true;
          d.intactGroup.position.copy(d.basePos);
          d.chunks.forEach((c) => { c.mesh.visible = false; });
          this.vfx.emitSparks(d.pos, 55, { color: 0x58ffba, color2: 0xffe884, speed: 14, size: 1.9, life: 0.9, gravity: 2 });
        } else {
          d.hp = d.maxHp;
        }
      });
      this._emitTrialHud();
      this._emitTimeScrub(false, 0);
    }

    rewindAll() { this.commitFullRestoration(); }

    _emitTimeScrub(active, dir) {
      const broken = this.getBrokenCount();
      this.cb.onTimeScrubUpdate?.({
        active,
        hasBroken: broken > 0,
        progress: this.timeScrub.targetProgress,
        dir,
        broken,
        alive: this.destructibles.length - broken,
        total: this.destructibles.length,
      });
    }

    // ---- Telekinesis Grab & Trial Mode ----
    tryGrabTarget(entity) {
      if (!entity || !entity.alive) return false;
      this.grabbedTarget = entity;
      this.audio?.playTelekinesisGrab?.();
      return true;
    }
    holdGrabbedTarget(aimPoint) {
      if (!this.grabbedTarget || !this.grabbedTarget.alive) return;
      this.grabbedTarget.basePos.lerp(new THREE.Vector3(aimPoint.x, Math.max(0, aimPoint.y - 2), aimPoint.z), 0.2);
      this.grabbedTarget.intactGroup.position.copy(this.grabbedTarget.basePos);
      this.grabbedTarget.pos.copy(this.grabbedTarget.basePos).add(new THREE.Vector3(0, this.grabbedTarget.radius * 0.75, 0));
    }
    releaseGrabbedTarget(isThrow) {
      const t = this.grabbedTarget;
      this.grabbedTarget = null;
      if (!t || !t.alive) return;
      if (isThrow) {
        this._shatterStructure(t, t.pos.clone().add(new THREE.Vector3(0, -1, 3)), 28);
      } else {
        t.basePos.y = 0;
        t.intactGroup.position.copy(t.basePos);
        t.pos.copy(t.basePos).add(new THREE.Vector3(0, t.radius * 0.75, 0));
      }
    }

    startTrial() {
      this.commitFullRestoration();
      this.trial = { active: true, wave: 1, maxWaves: 1, score: 0, combo: 0, maxCombo: 0, reactions: 0, comboTimer: 0 };
      this.cb.onWaveBanner?.('⚔️ 古神试炼开始', '尽情摧毁 28 座试炼建筑 · 滑动时光复原！', '#ffcf68');
      this._emitTrialHud();
    }
    stopTrial() { this.trial.active = false; this._emitTrialHud(); }

    _emitTrialHud() {
      const broken = this.getBrokenCount();
      this.cb.onTrialHud?.({
        active: this.trial.active,
        wave: 1, maxWaves: 1,
        alive: this.destructibles.length - broken,
        total: this.destructibles.length,
        score: Math.round(this.trial.score),
        combo: this.trial.combo,
      });
    }

    // ==================== MAIN 60 FPS FRAME UPDATE ====================
    update(dt, camera) {
      const clampedDt = Math.min(dt, 0.05);
      this.elapsed += clampedDt;
      this.shakeMag = Math.max(0, this.shakeMag - clampedDt * 1.9);

      if (this.trial.comboTimer > 0) {
        this.trial.comboTimer -= clampedDt;
        if (this.trial.comboTimer <= 0) { this.trial.combo = 0; this._emitTrialHud(); }
      }

      if (this.arenaDust && !this.timeFrozen) {
        this.arenaDust.rotation.y += clampedDt * 0.015;
      }

      // 0) Animate 3D Doctor Strange Eye of Agamotto Time Dial over the right hand!
      // Automatically fades out completely once restoration finishes (100%) or when hand opens!
      if (this.timeDial) {
        const wantDial = (this.timeScrub.dialActive && this.getBrokenCount() > 0) ? 1.0 : 0.0;
        this.timeScrub.dialAlpha += (wantDial - this.timeScrub.dialAlpha) * Math.min(1, clampedDt * 14);
        if (wantDial === 0 && this.timeScrub.dialAlpha < 0.025) this.timeScrub.dialAlpha = 0;
        this.timeDial.group.visible = this.timeScrub.dialAlpha > 0.01;
        if (this.timeDial.group.visible) {
          this.timeDial.uniforms.uTime.value = this.elapsed;
          this.timeDial.uniforms.uProgress.value = this.timeScrub.progress;
          this.timeDial.uniforms.uSpin.value = this.timeScrub.progress * Math.PI * 4.0;
          this.timeDial.uniforms.uAlpha.value = this.timeScrub.dialAlpha;
          const s = 0.65 + this.timeScrub.dialAlpha * 0.35;
          this.timeDial.group.scale.setScalar(s);
          this.timeDial.backRing.rotation.z = -this.timeScrub.progress * Math.PI * 5.0;
        }
      }

      // 1) Update Scrubbable Time-Rewind Interpolation OR Real 3D Debris Physics!
      if (this.timeScrub.active) {
        this.timeScrub.progress += (this.timeScrub.targetProgress - this.timeScrub.progress) * Math.min(1, clampedDt * 10);
        const prog = this.timeScrub.progress;
        const arcLift = Math.sin(prog * Math.PI);

        for (let i = 0; i < this.destructibles.length; i++) {
          const d = this.destructibles[i];
          if (!d.shattered) continue;
          d.chunks.forEach((c) => {
            const localP = THREE.MathUtils.clamp((prog - c.stagger * 0.45) / (1 - c.stagger * 0.45), 0, 1);
            const ease = localP * localP * (3 - 2 * localP);
            c.pos.lerpVectors(c.brokenPos, c.homePos, ease);
            // Graceful golden-emerald helical lift during mid-reconstruction!
            const swirl = Math.sin(localP * Math.PI);
            c.pos.y += swirl * (3.2 + c.stagger * 6.0);
            c.pos.x += Math.cos(localP * Math.PI * 2 + c.stagger * 10) * swirl * 1.2;
            c.pos.z += Math.sin(localP * Math.PI * 2 + c.stagger * 10) * swirl * 1.2;
            c.quat.slerpQuaternions(c.brokenQuat, c.homeQuat, ease);
            c.mesh.position.copy(c.pos);
            c.mesh.quaternion.copy(c.quat);
            if (arcLift > 0.15 && Math.random() < 0.04) {
              this.vfx.emitSparks(c.pos, 1, { color: 0x58ffba, color2: 0xffe880, speed: 3, size: 1.5, life: 0.55, gravity: 1.5 });
            }
          });
        }
      } else if (!this.timeFrozen) {
        // Real 3D physics step for shattered rubble (gravity + floor bounce + friction + BlackHole/Cyclone force fields!)
        for (let i = 0; i < this.destructibles.length; i++) {
          const d = this.destructibles[i];
          if (!d.shattered) continue;
          d.shatterAge += clampedDt;

          for (let j = 0; j < d.chunks.length; j++) {
            const c = d.chunks[j];
            // Apply live Black Hole / Wind Cyclone force fields to loose debris chunks!
            for (let f = 0; f < this.vfx.fields.length; f++) {
              const fld = this.vfx.fields[f];
              const dx = fld.pos.x - c.pos.x, dy = fld.pos.y - c.pos.y, dz = fld.pos.z - c.pos.z;
              const d2 = dx * dx + dy * dy + dz * dz + 4.0;
              if (d2 < fld.radius * fld.radius) {
                const dist = Math.sqrt(d2);
                const fo = 1.0 - dist / fld.radius;
                c.vel.x += ((dx / dist) * fld.pull - (dz / dist) * fld.swirl) * fo * clampedDt * 0.9;
                c.vel.y += ((dy / dist) * fld.pull + fld.lift) * fo * clampedDt * 0.9;
                c.vel.z += ((dz / dist) * fld.pull + (dx / dist) * fld.swirl) * fo * clampedDt * 0.9;
                d.settled = false;
              }
            }
            if (d.settled) continue;

            c.vel.y -= 32 * clampedDt;
            c.pos.addScaledVector(c.vel, clampedDt);
            if (c.pos.y <= c.halfH) {
              c.pos.y = c.halfH;
              if (Math.abs(c.vel.y) > 2.2) c.vel.y = -c.vel.y * 0.34;
              else c.vel.y = 0;
              c.vel.x *= 0.80;
              c.vel.z *= 0.80;
              c.angVel.multiplyScalar(0.75);
            }
            const dq = new THREE.Quaternion().setFromEuler(
              new THREE.Euler(c.angVel.x * clampedDt, c.angVel.y * clampedDt, c.angVel.z * clampedDt)
            );
            c.quat.premultiply(dq);
            c.mesh.position.copy(c.pos);
            c.mesh.quaternion.copy(c.quat);
          }
        }
      }

      // 2) Step Particle & Multi-Act VFX Engine + Floating Damage Numbers
      const simDt = this.timeFrozen ? 0 : clampedDt;
      this.vfx.update(simDt, camera);
      this.fct.update(clampedDt, camera);
    }
  }

  window.MAGIC_ELEMENTS = MAGIC_ELEMENTS;
  window.MAGIC_WEATHERS = ARENA_MOODS;
  window.MagicSanctumWorld = MagicSanctumWorld;
})();
