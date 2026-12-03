// 《神明指尖 · 万界星穹》 — Photorealistic Particle Cinema & 5 Dreamy Realms Engine
// 5 Switchable Photorealistic Dreamy Realms (Poly Haven 360° HDRIs + Shadertoy Aurora/CloudSea/Nebula + Studio GLBs + 2,000 Ambient Particles)
// 15 Colossal Photorealistic GPU Particle & Volumetric Shader Skills (5,000 HDR Sparks + 700 Volumetric Smoke + Dynamic Lights)
(function () {
  const MAGIC_ELEMENTS = [
    {
      id: 'fire',
      name: '炎',
      title: '陨星',
      icon: '🔥',
      colorHex: 0xff7828,
      cssColor: '#ff8538',
      finger: '弯大拇指',
      key: '1',
      pointSpell: { name: '炽炎流星', cd: 2.5, tier: 'B' },
      palmSpell:  { name: '天外陨星', cd: 8.0, tier: 'S' },
      fistSpell:  { name: '炎息掌控', cd: 1.5, tier: 'U' },
    },
    {
      id: 'lightning',
      name: '雷',
      title: '苍穹',
      icon: '⚡',
      colorHex: 0x52d0ff,
      cssColor: '#5cd8ff',
      finger: '拇指+食指',
      key: '2',
      pointSpell: { name: '九霄神雷', cd: 2.8, tier: 'B' },
      palmSpell:  { name: '雷暴天域', cd: 7.5, tier: 'A' },
      fistSpell:  { name: '雷弧掌控', cd: 1.5, tier: 'U' },
    },
    {
      id: 'ice',
      name: '冰',
      title: '极光',
      icon: '❄️',
      colorHex: 0x82ebff,
      cssColor: '#8ef0ff',
      finger: '拇指+中指',
      key: '3',
      pointSpell: { name: '霜星爆裂', cd: 2.6, tier: 'C' },
      palmSpell:  { name: '绝对零度', cd: 7.5, tier: 'A' },
      fistSpell:  { name: '冰晶掌控', cd: 1.5, tier: 'U' },
    },
    {
      id: 'cosmos',
      name: '空',
      title: '奇点',
      icon: '🌌',
      colorHex: 0xc278ff,
      cssColor: '#cf8aff',
      finger: '拇指+无名指',
      key: '4',
      pointSpell: { name: '视界黑洞', cd: 8.5, tier: 'S' },
      palmSpell:  { name: '星河坍缩', cd: 8.0, tier: 'A' },
      fistSpell:  { name: '时间静止', cd: 3.0, tier: 'U' },
    },
    {
      id: 'nature',
      name: '风',
      title: '时光',
      icon: '🌪',
      colorHex: 0x4ef5b0,
      cssColor: '#58ffbc',
      finger: '拇指+小指',
      key: '5',
      pointSpell: { name: '苍翠飓风', cd: 2.8, tier: 'C' },
      palmSpell:  { name: '万界穿行', cd: 2.0, tier: 'U' },
      fistSpell:  { name: '时光平移', cd: 0,   tier: 'U' },
    },
  ];

  // 5 Breathtaking Photorealistic Dreamy Realms (each with its own Poly Haven 360° HDRI, volumetric sky/floor, monument & 2,000 drifting ambient particles!)
  const MAGIC_REALMS = [
    {
      id: 'aurora_sanctum',
      name: '极光星渊',
      sub: '银河镜湖 · 古龙神坛',
      icon: '🌌',
      hdr: 'assets/env/moonless_golf_1k.hdr',
      fogCol: 0x091326, fogDensity: 0.0042,
      hemiSky: 0x4ca8d8, hemiGnd: 0x10182b, hemiInt: 0.85,
      sunCol: 0x82ffe0, sunInt: 1.35, sunPos: [28, 42, -35],
      exposure: 1.02,
      ambientC1: 0x52ffca, ambientC2: 0x9c72ff, ambientRise: 0.9, ambientSwirl: 0.35,
    },
    {
      id: 'crimson_clouds',
      name: '绯红云海',
      sub: '黄金天穹 · 星环圣殿',
      icon: '🌅',
      hdr: 'assets/env/venice_sunset_1k.hdr',
      fogCol: 0x3b1f2e, fogDensity: 0.0046,
      hemiSky: 0xffa870, hemiGnd: 0x30192b, hemiInt: 0.95,
      sunCol: 0xffb266, sunInt: 1.75, sunPos: [-12, 18, -65],
      exposure: 0.96,
      ambientC1: 0xffd278, ambientC2: 0xff5a6e, ambientRise: 1.35, ambientSwirl: 0.28,
    },
    {
      id: 'blossom_valley',
      name: '晨曦花境',
      sub: '琉璃幻镜 · 落樱灵台',
      icon: '🌸',
      hdr: 'assets/env/blouberg_sunrise_2_1k.hdr',
      fogCol: 0x2c203c, fogDensity: 0.0040,
      hemiSky: 0xffb8dc, hemiGnd: 0x282c4d, hemiInt: 1.0,
      sunCol: 0xffe2c8, sunInt: 1.55, sunPos: [38, 28, -42],
      exposure: 0.95,
      ambientC1: 0xff9ed6, ambientC2: 0x82e8ff, ambientRise: -0.6, ambientSwirl: 0.45,
    },
    {
      id: 'ion_citadel',
      name: '星港穹顶',
      sub: '未来离子核 · 霓虹雨夜',
      icon: '⚡',
      hdr: 'assets/env/pedestrian_overpass_1k.hdr',
      fogCol: 0x0b1224, fogDensity: 0.0048,
      hemiSky: 0x4ab8ff, hemiGnd: 0x16122c, hemiInt: 0.82,
      sunCol: 0x62d4ff, sunInt: 1.45, sunPos: [-32, 36, -24],
      exposure: 0.98,
      ambientC1: 0x4ce2ff, ambientC2: 0xff56c8, ambientRise: -2.2, ambientSwirl: 0.18,
    },
    {
      id: 'glacial_nebula',
      name: '极夜冰原',
      sub: '星云雪峰 · 苍穹水晶',
      icon: '❄️',
      hdr: 'assets/env/quarry_01_1k.hdr',
      fogCol: 0x0f1c36, fogDensity: 0.0044,
      hemiSky: 0x90d8ff, hemiGnd: 0x1e2c48, hemiInt: 0.92,
      sunCol: 0xc2ecff, sunInt: 1.42, sunPos: [25, 40, -35],
      exposure: 0.92,
      ambientC1: 0xd8f8ff, ambientC2: 0x6ab4ff, ambientRise: -1.45, ambientSwirl: 0.32,
    },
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

  // ==================== SHADERTOY DREAMY SKY & CLOUD SEA SHADERS ====================
  // 1) Flowing Volumetric Northern Lights Aurora Curtain (for Aurora Sanctum & Glacial Nebula!)
  function createAuroraCurtainMat(colA, colB) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColA: { value: new THREE.Color(colA) },
        uColB: { value: new THREE.Color(colB) },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColA;
        uniform vec3 uColB;
        varying vec2 vUv;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
        }
        void main() {
          float wave = sin(vUv.x * 12.0 + uTime * 0.45) * 0.12 + sin(vUv.x * 23.0 - uTime * 0.3) * 0.06;
          float n1 = noise(vec2(vUv.x * 9.0 + uTime * 0.16, vUv.y * 2.5 - uTime * 0.25));
          float n2 = noise(vec2(vUv.x * 22.0 - uTime * 0.24, vUv.y * 4.0));
          float rays = pow(clamp(n1 * 0.65 + n2 * 0.55, 0.0, 1.0), 1.8);
          float vertFade = smoothstep(0.0, 0.28, vUv.y + wave) * smoothstep(1.0, 0.32, vUv.y);
          float sideFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
          vec3 col = mix(uColA, uColB, clamp(vUv.y * 1.15 + n2 * 0.35, 0.0, 1.0));
          float a = rays * vertFade * sideFade * 0.72;
          if (a < 0.01) discard;
          gl_FragColor = vec4(col * 1.35, a);
        }
      `,
    });
  }

  // 2) Rolling Volumetric Sunset Cloud Sea Floor (for Crimson Cloud Sanctum!)
  function createCloudSeaMat() {
    return new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.05; a *= 0.5; }
          return v;
        }
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float c1 = fbm(vUv * 8.5 + vec2(uTime * 0.03, -uTime * 0.02));
          float c2 = fbm(vUv * 17.0 - vec2(uTime * 0.05, uTime * 0.03));
          float dens = clamp(c1 * 0.72 + c2 * 0.42, 0.0, 1.0);
          vec3 shadow = vec3(0.24, 0.12, 0.24);
          vec3 mid = vec3(0.86, 0.36, 0.34);
          vec3 lit = vec3(1.15, 0.78, 0.48);
          vec3 col = mix(shadow, mid, smoothstep(0.25, 0.65, dens));
          col = mix(col, lit, smoothstep(0.58, 0.92, dens));
          float edge = smoothstep(1.0, 0.35, r);
          gl_FragColor = vec4(col, smoothstep(0.18, 0.65, dens) * edge * 0.92);
        }
      `,
    });
  }

  // 3) Deep Razor-Sharp 4K Procedural Starfield & Dreamy Atmospheric Sky Dome (ZERO blurry 1K HDRI pixels, ZERO white blowout!)
  function createDreamySkyDomeMat(topCol, midCol, horCol, botCol, starIntensity = 1.0) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uTop: { value: new THREE.Color(topCol) },
        uMid: { value: new THREE.Color(midCol) },
        uHor: { value: new THREE.Color(horCol) },
        uBot: { value: new THREE.Color(botCol) },
        uStars: { value: starIntensity },
      },
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vDir;
        void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHor;
        uniform vec3 uBot;
        uniform float uStars;
        varying vec3 vDir;

        float hash31(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }
        float noise2(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
          float b = fract(sin(dot(i + vec2(1,0), vec2(127.1, 311.7))) * 43758.5453);
          float c = fract(sin(dot(i + vec2(0,1), vec2(127.1, 311.7))) * 43758.5453);
          float d = fract(sin(dot(i + vec2(1,1), vec2(127.1, 311.7))) * 43758.5453);
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          float y = vDir.y;
          vec3 col;
          if (y >= 0.0) {
            vec3 low = mix(uHor, uMid, smoothstep(0.0, 0.34, y));
            col = mix(low, uTop, smoothstep(0.24, 0.88, y));
          } else {
            col = mix(uHor, uBot, pow(clamp(-y, 0.0, 1.0), 0.55));
          }

          // Subtle luminous Milky Way / Dream Nebula band + crisp twinkling stars in upper hemisphere!
          if (uStars > 0.05 && y > 0.02) {
            vec2 skyUv = vec2(atan(vDir.z, vDir.x) * 2.2, y * 5.0);
            float neb = noise2(skyUv * 2.1) * noise2(skyUv * 4.3 + 1.7);
            float band = exp(-abs(vDir.x * 0.55 + vDir.y * 0.85 - 0.32) * 5.2);
            col += mix(uMid, vec3(0.45, 0.65, 1.0), 0.5) * neb * band * 0.45 * uStars;

            // Crisp razor-sharp stars (2 layers)
            vec3 cell1 = floor(vDir * 220.0);
            float s1 = hash31(cell1);
            if (s1 > 0.992) {
              float tw = 0.6 + 0.4 * sin(uTime * 2.5 + s1 * 100.0);
              col += vec3(0.88, 0.94, 1.0) * smoothstep(0.992, 1.0, s1) * 1.35 * tw * smoothstep(0.02, 0.22, y) * uStars;
            }
            vec3 cell2 = floor(vDir * 115.0);
            float s2 = hash31(cell2);
            if (s2 > 0.995) {
              float tw2 = 0.65 + 0.35 * cos(uTime * 1.8 + s2 * 70.0);
              col += vec3(1.0, 0.92, 0.82) * smoothstep(0.995, 1.0, s2) * 1.65 * tw2 * smoothstep(0.04, 0.28, y) * uStars;
            }
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  class MagicSanctumWorld {
    constructor(renderer, audio, callbacks = {}) {
      this.renderer = renderer;
      this.audio = audio;
      this.cb = callbacks;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x091326, 0.0042);

      this.elapsed = 0;
      this.timeFrozen = false;
      this.shakeMag = 0;
      this.realmIdx = 0;
      this.realmTime = 0;
      this.cityReady = false;
      this.cityCenter = new THREE.Vector3(0, 10, -24);

      // Photorealistic Cinema GPU Particle & Shader VFX Engine (ZERO pixel art!)
      this.vfx = new window.CinematicVFXEngine(this.scene);
      this.fct = new window.MagicVFXAtlas.FloatingCombatText();
      this.magicTex = new THREE.TextureLoader().load('assets/vfx/magic_05.png');
      this.glowTexGold = new THREE.TextureLoader().load('assets/vfx/spark_06.png');

      // Shared HDRI & GLB Caches so switching between all 5 Realms is INSTANT after first load!
      this._hdrCache = {};
      this._glbCache = {};
      this._pmrem = new THREE.PMREMGenerator(this.renderer);
      this._pmrem.compileEquirectangularShader();
      this._rgbe = THREE.RGBELoader ? new THREE.RGBELoader() : null;
      if (this._rgbe) this._rgbe.setDataType(THREE.HalfFloatType);

      // Time-Scrub state
      this.timeScrub = { active: false, progress: 1.0, targetProgress: 1.0, lastTickAt: 0 };

      // Interactive Floating Iridescent Crystal Energy Targets
      this.targets = [];
      this.grabbedTarget = null;
      this.trial = { active: false, wave: 1, maxWaves: 3, score: 0, combo: 0, maxCombo: 0, reactions: 0, comboTimer: 0 };

      this._setupLights();
      this._setupAmbientDreamParticles();
      this._setupSharedWater();

      // Container for currently active Realm's unique 3D setpieces (monuments, aurora curtains, cloud sea, floating rings, crystal spires)
      this.realmGroup = new THREE.Group();
      this.scene.add(this.realmGroup);
      this.realmAnimated = [];

      // Load Realm 0 immediately!
      this.loadRealm(0, true);
      this._spawnCrystalTargets(false);
    }

    _setupLights() {
      this.hemiLight = new THREE.HemisphereLight(0x4ca8d8, 0x10182b, 0.85);
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight(0x82ffe0, 1.35);
      this.sunLight.position.set(28, 42, -35);
      this.scene.add(this.sunLight);

      this.rimLight = new THREE.DirectionalLight(0xa47cff, 0.65);
      this.rimLight.position.set(-34, 24, 24);
      this.scene.add(this.rimLight);
    }

    // 2,000 Ultra-Fine Drifting Dreamy Ambient Particles (Fireflies / Golden Embers / Sakura Light / Cyber Rain / Snowflakes)
    _setupAmbientDreamParticles() {
      const count = 2000;
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const sz  = new Float32Array(count);
      const ph  = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        pos[i * 3]     = (Math.random() - 0.5) * 140;
        pos[i * 3 + 1] = 0.5 + Math.random() * 52;
        pos[i * 3 + 2] = -20 + (Math.random() - 0.5) * 140;
        sz[i] = 0.6 + Math.random() * 1.9;
        ph[i] = Math.random() * Math.PI * 2;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('aColor',   new THREE.BufferAttribute(col, 3));
      geo.setAttribute('aSize',    new THREE.BufferAttribute(sz, 1));
      geo.setAttribute('aPhase',   new THREE.BufferAttribute(ph, 1));

      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.4) },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexShader: `
          attribute vec3 aColor;
          attribute float aSize;
          attribute float aPhase;
          uniform float uTime;
          uniform float uPixelRatio;
          varying vec3 vColor;
          varying float vTwinkle;
          void main() {
            vColor = aColor;
            vTwinkle = 0.45 + 0.55 * sin(uTime * 2.1 + aPhase);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = clamp(aSize * uPixelRatio * (260.0 / max(2.0, -mv.z)), 0.0, 28.0);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying vec3 vColor;
          varying float vTwinkle;
          void main() {
            vec2 p = (gl_PointCoord - 0.5) * 2.0;
            float r = length(p);
            if (r > 1.0) discard;
            float g = exp(-r * r * 6.5) * vTwinkle;
            vec3 c = mix(vColor, vec3(1.0), g * 0.45);
            gl_FragColor = vec4(c * 1.25 * g, g);
          }
        `,
      });
      this.ambientPoints = new THREE.Points(geo, mat);
      this.ambientPoints.frustumCulled = false;
      this.scene.add(this.ambientPoints);
      this.ambientData = { count, pos, col, ph, geo, mat };
    }

    _tintAmbientParticles(c1Hex, c2Hex) {
      const c1 = new THREE.Color(c1Hex);
      const c2 = new THREE.Color(c2Hex);
      const tmp = new THREE.Color();
      const { count, col, geo } = this.ambientData;
      for (let i = 0; i < count; i++) {
        tmp.copy(c1).lerp(c2, Math.random());
        col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
      }
      geo.attributes.aColor.needsUpdate = true;
    }

    _setupSharedWater() {
      const normals = new THREE.TextureLoader().load('assets/env/waternormals.jpg', (t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
      });
      if (THREE.Water) {
        this.water = new THREE.Water(new THREE.PlaneGeometry(520, 520), {
          textureWidth: 256,
          textureHeight: 256,
          waterNormals: normals,
          sunDirection: new THREE.Vector3(0.4, 0.5, -0.7),
          sunColor: 0x82ffe0,
          waterColor: 0x061428,
          distortionScale: 1.4,
          fog: true,
        });
        this.water.rotation.x = -Math.PI * 0.5;
        this.water.position.y = -0.2;
        this.scene.add(this.water);
      }
    }

    _loadCachedGLB(url, onLoad) {
      if (this._glbCache[url]) {
        onLoad(this._glbCache[url].clone());
        return;
      }
      const loader = window.PBRKit?.getGLTFLoader?.();
      if (!loader) return;
      loader.load(url, (gltf) => {
        this._glbCache[url] = gltf.scene;
        onLoad(gltf.scene.clone());
      }, undefined, () => {});
    }

    _applyRealmHDRI(realm, onDone) {
      // Use real Poly Haven 360° HDRIs strictly for physically-based IBL reflections (`scene.environment`)
      // while our razor-sharp 4K Starfield / Nebula / Aurora sky dome renders the backdrop with ZERO pixelation and ZERO white blowout!
      if (this._hdrCache[realm.hdr]) {
        this.scene.environment = this._hdrCache[realm.hdr].env;
        if (onDone) onDone();
        return;
      }
      if (!this._rgbe) { if (onDone) onDone(); return; }
      this._rgbe.load(realm.hdr, (tex) => {
        tex.mapping = THREE.EquirectangularReflectionMapping;
        const envRT = this._pmrem.fromEquirectangular(tex);
        tex.dispose();
        this._hdrCache[realm.hdr] = { env: envRT.texture };
        if (MAGIC_REALMS[this.realmIdx].id === realm.id) {
          this.scene.environment = envRT.texture;
        }
        if (onDone) onDone();
      }, undefined, () => { if (onDone) onDone(); });
    }

    _clearRealmGroup() {
      while (this.realmGroup.children.length > 0) {
        const ch = this.realmGroup.children[0];
        this.realmGroup.remove(ch);
      }
      this.realmAnimated = [];
    }

    // ==================== BUILD EACH OF THE 5 DREAMY PHOTOREALISTIC REALMS ====================
    loadRealm(idx, silent = false) {
      this.realmIdx = ((idx % MAGIC_REALMS.length) + MAGIC_REALMS.length) % MAGIC_REALMS.length;
      const r = MAGIC_REALMS[this.realmIdx];
      this._clearRealmGroup();

      // Lighting, fog & ambient particle palette
      this.scene.fog.color.setHex(r.fogCol);
      this.scene.fog.density = r.fogDensity;
      this.hemiLight.color.setHex(r.hemiSky);
      this.hemiLight.groundColor.setHex(r.hemiGnd);
      this.hemiLight.intensity = r.hemiInt;
      this.sunLight.color.setHex(r.sunCol);
      this.sunLight.intensity = r.sunInt;
      this.sunLight.position.set(r.sunPos[0], r.sunPos[1], r.sunPos[2]);
      if (this.renderer) this.renderer.toneMappingExposure = r.exposure;
      this._tintAmbientParticles(r.ambientC1, r.ambientC2);

      // Crisp 4K Dreamy Starfield & Atmospheric Sky Dome tuned per Realm!
      const skyPalettes = {
        aurora_sanctum: [0x030716, 0x0b1f3e, 0x163858, 0x030812, 1.35],
        crimson_clouds: [0x120b24, 0x521d3c, 0xc85a3a, 0x22101e, 0.55],
        blossom_valley: [0x141538, 0x4e2d68, 0xc97ca8, 0x181430, 0.85],
        ion_citadel:    [0x040818, 0x0d1b42, 0x1e2c5c, 0x050814, 1.10],
        glacial_nebula: [0x040b22, 0x102858, 0x2e5c94, 0x081428, 1.45],
      };
      const pal = skyPalettes[r.id] || skyPalettes.aurora_sanctum;
      const skyMat = createDreamySkyDomeMat(pal[0], pal[1], pal[2], pal[3], pal[4]);
      const skyDome = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 20), skyMat);
      this.realmGroup.add(skyDome);
      this.realmAnimated.push((dt, t) => { skyMat.uniforms.uTime.value = t; });

      if (this.renderer) this.renderer.toneMappingExposure = 0.84;

      if (!this.cityReady) {
        this.cb.onWorldProgress?.(1, 4, `正在进入梦幻秘境 · ${r.name}...`);
      }

      this._applyRealmHDRI(r, () => {
        if (!this.cityReady) {
          this.cityReady = true;
          this.cb.onWorldProgress?.(4, 4, '万界星穹已就绪');
        }
      });

      // Build each Realm's unique photorealistic dream architecture & natural wonders!
      if (r.id === 'aurora_sanctum') {
        // REALM 1: 🌌 极光星渊 · 银河镜湖 + 巨龙神坛 + 实时极光幕布!
        if (this.water) {
          this.water.visible = true;
          this.water.material.uniforms.waterColor.value.setHex(0x051428);
          this.water.material.uniforms.sunColor.value.setHex(0x70ffd8);
          this.water.material.uniforms.distortionScale.value = 1.25;
        }
        // Flowing Volumetric Northern Lights Aurora Curtains across the starry horizon!
        const aurMat1 = createAuroraCurtainMat(0x28ffaa, 0x7c48ff);
        const aur1 = new THREE.Mesh(new THREE.CylinderGeometry(135, 135, 78, 48, 1, true, Math.PI * 0.65, Math.PI * 0.72), aurMat1);
        aur1.position.set(0, 48, -10);
        this.realmGroup.add(aur1);
        const aurMat2 = createAuroraCurtainMat(0x38e2ff, 0xaa48ff);
        const aur2 = new THREE.Mesh(new THREE.CylinderGeometry(115, 115, 64, 48, 1, true, Math.PI * 0.72, Math.PI * 0.62), aurMat2);
        aur2.position.set(8, 42, -16);
        this.realmGroup.add(aur2);
        this.realmAnimated.push((dt, t) => { aurMat1.uniforms.uTime.value = t; aurMat2.uniforms.uTime.value = t * 1.15 + 3.0; });

        // Obsidian & Gold Sacred Dais floating above the starlight lake
        const daisMat = new THREE.MeshStandardMaterial({ color: 0x161b2a, metalness: 0.78, roughness: 0.22 });
        const dais = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 14.5, 1.4, 48), daisMat);
        dais.position.set(0, 0.3, -24);
        this.realmGroup.add(dais);

        // Glowing Emerald Runic Ring encircling the shrine dais
        const runicRing = new THREE.Mesh(
          new THREE.RingGeometry(12.8, 14.0, 64),
          new THREE.MeshBasicMaterial({ color: 0x4cffc2, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
        );
        runicRing.rotation.x = -Math.PI * 0.5;
        runicRing.position.set(0, 1.05, -24);
        this.realmGroup.add(runicRing);

        // High-res Studio Dragon Monument (DragonSculpt.glb — strip flat studio backdrop cloth so ONLY the dragon stands on the dais!)
        const expectedId = r.id;
        this._loadCachedGLB('assets/models/DragonSculpt.glb', (dragon) => {
          if (MAGIC_REALMS[this.realmIdx].id !== expectedId) return;
          // Remove studio backdrop / floor / cloth meshes included in the Khronos sample GLB
          const toHide = [];
          dragon.traverse((o) => {
            if (o.isMesh) {
              const nm = (o.name || '').toLowerCase();
              o.geometry.computeBoundingBox();
              const bb = o.geometry.boundingBox;
              const dims = bb ? bb.getSize(new THREE.Vector3()) : new THREE.Vector3(1, 1, 1);
              const isCloth = nm.includes('cloth') || nm.includes('backdrop') || nm.includes('plane') || nm.includes('floor') || Math.min(dims.x, dims.y, dims.z) < Math.max(dims.x, dims.y, dims.z) * 0.08;
              if (isCloth) toHide.push(o);
            }
          });
          toHide.forEach((o) => { o.visible = false; if (o.parent) o.parent.remove(o); });

          dragon.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(dragon);
          const sz = box.getSize(new THREE.Vector3());
          const sc = 15.5 / (Math.max(sz.x, sz.y, sz.z) || 1);
          dragon.scale.setScalar(sc);
          const c = box.getCenter(new THREE.Vector3());
          dragon.position.set(-c.x * sc, 1.0 - box.min.y * sc, -24 - c.z * sc);
          dragon.rotation.y = 0.25;
          const statueMat = new THREE.MeshStandardMaterial({
            color: 0x24344d, metalness: 0.90, roughness: 0.18, emissive: 0x0a2e38, emissiveIntensity: 0.45,
          });
          dragon.traverse((o) => { if (o.isMesh) o.material = statueMat; });
          this.realmGroup.add(dragon);
        });
      } else if (r.id === 'crimson_clouds') {
        // REALM 2: 🌅 绯红云海 · 黄金天穹圣殿 (NO OCEAN — Rolling Volumetric Sunset Cloud Sea!)
        if (this.water) this.water.visible = false;
        const cloudMat = createCloudSeaMat();
        const cloudSea = new THREE.Mesh(new THREE.PlaneGeometry(460, 460), cloudMat);
        cloudSea.rotation.x = -Math.PI * 0.5;
        cloudSea.position.y = -2.0;
        this.realmGroup.add(cloudSea);
        const cloudSea2 = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), cloudMat);
        cloudSea2.rotation.x = -Math.PI * 0.5;
        cloudSea2.position.y = -5.5;
        cloudSea2.rotation.z = 1.4;
        this.realmGroup.add(cloudSea2);

        // Grand Obsidian-Gold Floating Sanctum Floor & Rotating Celestial Astrolabe Rings!
        const platMat = new THREE.MeshStandardMaterial({ color: 0x221826, metalness: 0.72, roughness: 0.25 });
        const plat = new THREE.Mesh(new THREE.CylinderGeometry(16, 12, 1.8, 48), platMat);
        plat.position.set(0, 0.2, -24);
        this.realmGroup.add(plat);

        const goldMat = new THREE.MeshStandardMaterial({
          color: 0xffc864, metalness: 0.94, roughness: 0.16, emissive: 0x6b2c0a, emissiveIntensity: 0.65,
        });
        const ring1 = new THREE.Mesh(new THREE.TorusGeometry(19.5, 0.35, 16, 96), goldMat);
        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(15.0, 0.28, 16, 80), goldMat);
        const ring3 = new THREE.Mesh(new THREE.TorusGeometry(10.5, 0.22, 16, 64), goldMat);
        ring1.position.set(0, 14, -24);
        ring2.position.set(0, 14, -24);
        ring3.position.set(0, 14, -24);
        this.realmGroup.add(ring1, ring2, ring3);

        // Floating golden sun-core inside the astrolabe
        const core = new THREE.Mesh(
          new THREE.OctahedronGeometry(2.4, 2),
          new THREE.MeshBasicMaterial({ color: 0xffe4a0 })
        );
        core.position.set(0, 14, -24);
        this.realmGroup.add(core);

        this.realmAnimated.push((dt, t) => {
          cloudMat.uniforms.uTime.value = t;
          ring1.rotation.set(0.55 + t * 0.16, t * 0.22, 0.2);
          ring2.rotation.set(-0.4 - t * 0.24, t * 0.18, 0.8);
          ring3.rotation.set(t * 0.35, -t * 0.28, 0.4);
          core.rotation.y = t * 0.6;
          core.position.y = 14 + Math.sin(t * 1.4) * 0.7;
        });
      } else if (r.id === 'blossom_valley') {
        // REALM 3: 🌸 晨曦花境 · 琉璃幻镜浮台 (Mirror Crystal Sanctuary + Iridescent Spires + Pink Aurora Mist)
        if (this.water) {
          this.water.visible = true;
          this.water.material.uniforms.waterColor.value.setHex(0x281c3e);
          this.water.material.uniforms.sunColor.value.setHex(0xffc6e4);
          this.water.material.uniforms.distortionScale.value = 0.65; // ultra-calm glass mirror!
        }
        const aurMat = createAuroraCurtainMat(0xff84cc, 0x7ce8ff);
        const veil = new THREE.Mesh(new THREE.CylinderGeometry(125, 125, 62, 48, 1, true, Math.PI * 0.6, Math.PI * 0.8), aurMat);
        veil.position.set(0, 38, -10);
        this.realmGroup.add(veil);

        // Floating Iridescent Crystal Sanctuary Monoliths arranged in a sacred circle!
        const spireMat = new THREE.MeshStandardMaterial({
          color: 0xffd6f2, metalness: 0.68, roughness: 0.12, emissive: 0x4c1d54, emissiveIntensity: 0.45,
        });
        const spires = [];
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + 0.3;
          const h = 11 + (i % 3) * 5;
          const sp = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 0), spireMat);
          sp.scale.set(0.85, h * 0.35, 0.85);
          sp.position.set(Math.cos(ang) * 20, 6 + (i % 2) * 3.5, -24 + Math.sin(ang) * 16);
          this.realmGroup.add(sp);
          spires.push({ mesh: sp, baseY: sp.position.y, ph: i * 1.1 });
        }
        this.realmAnimated.push((dt, t) => {
          aurMat.uniforms.uTime.value = t;
          spires.forEach((s) => {
            s.mesh.position.y = s.baseY + Math.sin(t * 1.1 + s.ph) * 1.1;
            s.mesh.rotation.y = t * 0.25 + s.ph;
          });
        });
      } else if (r.id === 'ion_citadel') {
        // REALM 4: ⚡ 星港穹顶 · 未来离子核 + 湿滑赛博镜面甲板 (NO OCEAN!)
        if (this.water) this.water.visible = false;
        const wetTex = window.PBRKit?.createWetAsphaltTextures?.(16, 16);
        const deckMat = new THREE.MeshStandardMaterial({
          color: 0x161c2c,
          map: wetTex?.map || null,
          roughnessMap: wetTex?.roughnessMap || null,
          metalness: 0.82,
          roughness: 0.22,
        });
        const deck = new THREE.Mesh(new THREE.CircleGeometry(150, 64), deckMat);
        deck.rotation.x = -Math.PI * 0.5;
        deck.position.y = -0.1;
        this.realmGroup.add(deck);

        // Glowing Neon Cyber-Grid Concentric Rings on the wet deck
        [14, 24, 38].forEach((rad, i) => {
          const gr = new THREE.Mesh(
            new THREE.RingGeometry(rad, rad + 0.28, 72),
            new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x3ee4ff : 0xff4ec8, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
          );
          gr.rotation.x = -Math.PI * 0.5;
          gr.position.set(0, 0.04, -24);
          this.realmGroup.add(gr);
        });

        // Studio Sci-Fi Hero Monument: Three.js Official PrimaryIonDrive.glb hovering in the plaza!
        const expectedId = r.id;
        this._loadCachedGLB('assets/models/PrimaryIonDrive.glb', (ion) => {
          if (MAGIC_REALMS[this.realmIdx].id !== expectedId) return;
          ion.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(ion);
          const sz = box.getSize(new THREE.Vector3());
          const sc = 17.0 / (Math.max(sz.x, sz.y, sz.z) || 1);
          ion.scale.setScalar(sc);
          const c = box.getCenter(new THREE.Vector3());
          ion.position.set(-c.x * sc, 11.0 - c.y * sc, -24 - c.z * sc);
          this.realmGroup.add(ion);
          this.realmAnimated.push((dt, t) => {
            ion.rotation.y = t * 0.28;
            ion.position.y = (11.0 - c.y * sc) + Math.sin(t * 1.3) * 0.65;
          });
        });
      } else if (r.id === 'glacial_nebula') {
        // REALM 5: ❄️ 极夜冰原 · 冰晶神域 + 蓝紫星云幕布 (NO OCEAN — Shimmering Crystal Snow & Ice Floor!)
        if (this.water) this.water.visible = false;
        const snowTex = window.PBRKit?.createSnowTextures?.(14, 14);
        const iceFloorMat = new THREE.MeshStandardMaterial({
          color: 0x42648c,
          map: snowTex?.map || null,
          bumpMap: snowTex?.bumpMap || null,
          bumpScale: 0.35,
          metalness: 0.58,
          roughness: 0.16,
        });
        const floor = new THREE.Mesh(new THREE.CircleGeometry(180, 64), iceFloorMat);
        floor.rotation.x = -Math.PI * 0.5;
        floor.position.y = -0.1;
        this.realmGroup.add(floor);

        // Polar Sapphire-Violet Aurora Nebula Curtain
        const nebMat = createAuroraCurtainMat(0x52c8ff, 0xa868ff);
        const neb = new THREE.Mesh(new THREE.CylinderGeometry(130, 130, 74, 48, 1, true, Math.PI * 0.58, Math.PI * 0.84), nebMat);
        neb.position.set(0, 44, -10);
        this.realmGroup.add(neb);

        // Towering Glacial Diamond Crystal Spires framing the ice valley!
        const crystalMat = new THREE.MeshStandardMaterial({
          color: 0x9ce8ff, metalness: 0.72, roughness: 0.08, emissive: 0x164a78, emissiveIntensity: 0.55,
        });
        const crystals = [];
        for (let i = 0; i < 9; i++) {
          const ang = -Math.PI * 0.85 + (i / 8) * Math.PI * 0.7;
          const dist = 24 + (i % 3) * 9;
          const h = 14 + (i % 4) * 5;
          const cr = new THREE.Mesh(new THREE.ConeGeometry(2.6 + (i % 2) * 1.1, h, 6), crystalMat);
          cr.position.set(Math.cos(ang) * dist, h * 0.42, -14 + Math.sin(ang) * dist);
          cr.rotation.z = (Math.random() - 0.5) * 0.25;
          cr.rotation.x = (Math.random() - 0.5) * 0.2;
          this.realmGroup.add(cr);
          crystals.push(cr);
        }
        this.realmAnimated.push((dt, t) => { nebMat.uniforms.uTime.value = t * 0.85; });
      }

      if (!silent) {
        this.audio?.playWeatherShift?.();
        this.cb.onWeatherChange?.(r);
      }
      return r;
    }

    cycleWeather() {
      return this.loadRealm(this.realmIdx + 1, false);
    }

    // ==================== INTERACTIVE IRIDESCENT CRYSTAL TARGETS ====================
    _spawnCrystalTargets(isTrialWave = false) {
      this.targets.forEach((t) => {
        if (t.group) this.scene.remove(t.group);
      });
      this.targets = [];
      this.grabbedTarget = null;

      const count = isTrialWave ? (6 + this.trial.wave * 2) : 8;
      const presets = [
        { name: '炽炎星核', col: 0xff8838, hp: 110 },
        { name: '雷霆星核', col: 0x56d8ff, hp: 120 },
        { name: '霜华星核', col: 0x92f4ff, hp: 110 },
        { name: '虚界星核', col: 0xc87eff, hp: 140 },
        { name: '苍翠星核', col: 0x52ffbc, hp: 105 },
      ];
      const coreGeo = new THREE.OctahedronGeometry(1.55, 0);
      const ringGeo = new THREE.TorusGeometry(2.4, 0.08, 10, 48);

      for (let i = 0; i < count; i++) {
        const pre = presets[i % presets.length];
        const frac = count > 1 ? i / (count - 1) : 0.5;
        const ang = -0.35 + frac * (Math.PI + 0.7);
        const rad = 18 + (i % 3) * 5.5;
        const baseY = 7.5 + (i % 3) * 5.0;
        const pos = new THREE.Vector3(Math.cos(ang) * rad, baseY, -18 + Math.sin(ang) * rad * 0.65);

        const group = new THREE.Group();
        group.position.copy(pos);

        const crystal = new THREE.Mesh(
          coreGeo,
          new THREE.MeshStandardMaterial({
            color: pre.col, metalness: 0.85, roughness: 0.1, emissive: pre.col, emissiveIntensity: 0.85,
          })
        );
        const ring = new THREE.Mesh(
          ringGeo,
          new THREE.MeshBasicMaterial({ color: pre.col, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending })
        );
        const halo = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.glowTexGold, color: pre.col, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false,
          })
        );
        halo.scale.set(6.5, 6.5, 1);
        group.add(crystal, ring, halo);
        this.scene.add(group);

        const maxHp = Math.round(pre.hp * (isTrialWave ? (0.9 + this.trial.wave * 0.25) : 1.0));
        this.targets.push({
          id: `star_${i}`,
          name: pre.name,
          tint: pre.col,
          group, crystal, ring,
          pos: pos.clone(),
          homePos: pos.clone(),
          vel: new THREE.Vector3(),
          radius: 3.2,
          hp: maxHp, maxHp,
          alive: true,
          aura: null, auraTimer: 0,
          bobPhase: i * 1.13,
          orbitAng: ang, orbitRad: rad,
          orbitSpd: (i % 2 === 0 ? 1 : -1) * (isTrialWave ? 0.25 : 0.12),
        });
      }
      this._emitTrialHud();
    }

    // Fast Analytical Aiming right into the open panoramic arena!
    raycastAim(camera, ndc) {
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
      const ray = raycaster.ray;

      let hitTarget = null;
      let bestDist = Infinity;
      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        if (!t.alive) continue;
        if (ray.distanceToPoint(t.pos) < t.radius * 1.25) {
          const d = ray.origin.distanceTo(t.pos);
          if (d < bestDist) { bestDist = d; hitTarget = t; }
        }
      }
      if (hitTarget) return { point: hitTarget.pos.clone(), entity: hitTarget };

      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      const stageAnchor = new THREE.Vector3(0, 9.0, -18);
      const focalPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(camDir.clone().negate(), stageAnchor);
      const hit = new THREE.Vector3();
      if (ray.intersectPlane(focalPlane, hit)) {
        hit.y = Math.max(1.2, Math.min(34, hit.y));
        const off = hit.clone().sub(stageAnchor);
        if (off.length() > 36) hit.copy(stageAnchor).add(off.setLength(36));
        return { point: hit, entity: null };
      }
      return { point: ray.origin.clone().addScaledVector(ray.direction, 32), entity: null };
    }

    _applySpellDamage(origin, radius, baseDamage, elementId, knockback = 14) {
      let hits = 0;
      const elMeta = MAGIC_ELEMENTS.find((e) => e.id === elementId) || MAGIC_ELEMENTS[0];

      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        if (!t.alive) continue;
        const d = t.pos.distanceTo(origin);
        if (d > radius + t.radius) continue;

        hits++;
        let dmg = Math.round(baseDamage * (1 - (d / (radius + t.radius + 1)) * 0.3));
        let reaction = null;
        if (t.aura && t.aura !== elementId && REACTIONS[`${t.aura}+${elementId}`]) {
          reaction = REACTIONS[`${t.aura}+${elementId}`];
          dmg = Math.round(dmg * reaction.mult);
          t.aura = null; t.auraTimer = 0;
          this.trial.reactions++;
        }
        if (!reaction) { t.aura = elementId; t.auraTimer = 6.0; }

        t.hp = Math.max(0, t.hp - dmg);
        const dir = t.pos.clone().sub(origin).normalize();
        if (dir.lengthSq() < 0.01) dir.set(0, 1, 0);
        t.vel.addScaledVector(dir, knockback);

        this.fct.spawn(t.pos, `-${dmg}`, elMeta.cssColor, dmg >= 95);
        if (reaction) {
          this.fct.spawn(t.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), reaction.name, reaction.color, true);
          this.vfx.emitSparks(t.pos, 90, { color: elMeta.colorHex, color2: 0xffffff, speed: 24, size: 2.6, life: 0.9 });
        }

        this.trial.combo++;
        this.trial.maxCombo = Math.max(this.trial.maxCombo, this.trial.combo);
        this.trial.comboTimer = 4.2;
        this.trial.score += dmg * (1 + Math.min(2.0, this.trial.combo * 0.1));

        if (t.hp <= 0) {
          t.alive = false;
          t.group.visible = false;
          this.vfx.emitSparks(t.pos, 180, { color: t.tint, color2: 0xffffff, speed: 26, size: 2.5, life: 1.2 });
          this.vfx.spawnShockwaveRing(t.pos, { color: t.tint, rStart: 1.5, rEnd: 12, duration: 0.65, horizontal: false });
          this.audio?.playShatter?.(elementId === 'ice');
          this.trial.score += 200;
        }
      }

      if (hits > 0) {
        this._emitTrialHud();
        this._checkWaveAdvance();
      }
      return hits;
    }

    _checkWaveAdvance() {
      if (this.targets.some((t) => t.alive)) return;
      if (this.trial.active) {
        if (this.trial.wave < this.trial.maxWaves) {
          this.trial.wave++;
          this.cb.onWaveBanner?.(`⚔️ 第 ${this.trial.wave}/${this.trial.maxWaves} 波星核降临`, '释放粒子终结技触发元素反应！', '#ffe682');
          setTimeout(() => this._spawnCrystalTargets(true), 1200);
        } else {
          this.trial.active = false;
          const rank = this.trial.score >= 4200 ? 'S' : (this.trial.score >= 2400 ? 'A' : 'B');
          this.cb.onTrialComplete?.({
            rank, title: '万界星穹试炼通关！', score: Math.round(this.trial.score),
            maxCombo: this.trial.maxCombo, reactions: this.trial.reactions, shrinePct: 100,
          });
        }
      } else {
        setTimeout(() => {
          if (!this.trial.active && this.targets.every((t) => !t.alive)) this._spawnCrystalTargets(false);
        }, 2400);
      }
    }

    startTrial() {
      this.trial = { active: true, wave: 1, maxWaves: 3, score: 0, combo: 0, maxCombo: 0, reactions: 0, comboTimer: 0 };
      this._spawnCrystalTargets(true);
      this.cb.onWaveBanner?.('⚔️ 万界试炼 · 第 1/3 波', '粉碎浮空星核 · 触发元素反应！', '#ffcf68');
      this._emitTrialHud();
    }

    stopTrial() {
      this.trial.active = false;
      this._spawnCrystalTargets(false);
      this._emitTrialHud();
    }

    _emitTrialHud() {
      this.cb.onTrialHud?.({
        active: this.trial.active, wave: this.trial.wave, maxWaves: this.trial.maxWaves,
        alive: this.targets.filter((t) => t.alive).length, total: this.targets.length,
        score: Math.round(this.trial.score), combo: this.trial.combo,
      });
    }

    // ==================== 15 COLOSSAL PHOTOREALISTIC GPU PARTICLE & SHADER SKILLS ====================
    castSkill(elementId, actionType, targetPos, cameraPos) {
      const p = targetPos.clone();

      // ---- 🔥 FIRE: Photorealistic Meteor & Colossal Plasma Fireball + Ember Rain ----
      if (elementId === 'fire') {
        if (actionType === 'point') {
          this.audio?.playFireball?.();
          this.shakeMag = Math.max(this.shakeMag, 0.45);
          this.vfx.flashLight(p, 0xff7722, 18, 0.95);
          this.vfx.spawnVolumetricSphere(p, { inner: 0xffffea, mid: 0xff7e18, outer: 0xbb1a04, rStart: 2.0, rEnd: 18.0, duration: 1.25 });
          this.vfx.spawnShockwaveRing(new THREE.Vector3(p.x, Math.max(0.4, p.y - 2.0), p.z), { color: 0xff8830, rStart: 2.5, rEnd: 30.0, duration: 0.95 });
          this.vfx.emitSparks(p, 650, { color: 0xffe488, color2: 0xff3200, speed: 32, spread: 3.5, size: 2.6, life: 1.55, gravity: -11 });
          this.vfx.emitSmoke(p, 55, { color: 0x5c3624, color2: 0x161214, speed: 12, spread: 5.5, size: 11, life: 2.3, alpha: 0.44 });
          this._applySpellDamage(p, 15.0, 75, 'fire', 18);
          return '🔥 炽炎流星';
        }
        if (actionType === 'palm') {
          this.audio?.playMeteorWhoosh?.();
          const startSky = p.clone().add(new THREE.Vector3(-24, 68, -16));
          this.vfx.spawnSacredMandala(new THREE.Vector3(p.x, Math.max(0.4, p.y - 1.5), p.z), { color: 0xff7b28, scale: 34, horizontal: true, duration: 1.6 });
          this.vfx.spawnMeteor(startSky, p, {
            radius: 4.8,
            duration: 0.85,
            onImpact: (ep) => {
              this.audio?.playMeteorStrike?.();
              this.shakeMag = Math.max(this.shakeMag, 1.05);
              this.cb.onImpactFrame?.('rgba(255, 118, 32, 0.22)', 180);
              this.vfx.flashLight(ep.clone().add(new THREE.Vector3(0, 6, 0)), 0xff6e18, 12, 1.3);
              // Colossal 46m Volumetric Fireball Dome + Dual Shockwaves + 1,400 Fiery Ember Cascade + Mushroom Smoke!
              this.vfx.spawnVolumetricSphere(ep, { inner: 0xfff2c2, mid: 0xff6810, outer: 0x8a0e02, rStart: 4.0, rEnd: 27.0, duration: 1.85, riseSpeed: 4.0 });
              this.vfx.spawnShockwaveRing(new THREE.Vector3(ep.x, Math.max(0.4, ep.y - 1.5), ep.z), { color: 0xff9830, rStart: 4.0, rEnd: 46.0, duration: 1.3 });
              this.vfx.spawnShockwaveRing(ep, { color: 0xff4e14, rStart: 3.0, rEnd: 36.0, duration: 1.05, horizontal: false });
              this.vfx.emitSparks(ep, 1150, { color: 0xffe484, color2: 0xff2800, speed: 46, spread: 6.0, size: 2.9, life: 2.1, gravity: -12, upBias: 0.55 });
              this.vfx.emitSparks(ep, 320, { color: 0xfff6d2, color2: 0xff8820, speed: 38, ringRadius: 6, size: 2.2, life: 1.5, gravity: -5 });
              this.vfx.emitSmoke(ep.clone().add(new THREE.Vector3(0, 3, 0)), 110, { color: 0x5c3420, color2: 0x141014, speed: 17, spread: 9.0, size: 15, life: 3.0, alpha: 0.48 });
              this._applySpellDamage(ep, 26.0, 150, 'fire', 28);
            },
          });
          return '☄️ 天外陨星 · 焚天灭世';
        }
      }

      // ---- ⚡ LIGHTNING: 65m Multi-Branch High-Voltage 3D Thunderbolts + Rolling Storm! ----
      if (elementId === 'lightning') {
        if (actionType === 'point') {
          this.audio?.playLightning?.();
          this.shakeMag = Math.max(this.shakeMag, 0.65);
          this.cb.onImpactFrame?.('rgba(92, 210, 255, 0.20)', 130);
          const sky = p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 14, 68, (Math.random() - 0.5) * 10));
          this.vfx.flashLight(p.clone().add(new THREE.Vector3(0, 8, 0)), 0x4cc8ff, 12, 0.65);
          this.vfx.spawnLightningBolt(sky, p, { coreColor: 0xeafaff, glowColor: 0x229eff, branches: 9, jitter: 9.5, radius: 0.24, duration: 0.55 });
          this.vfx.spawnShockwaveRing(new THREE.Vector3(p.x, Math.max(0.4, p.y - 1.0), p.z), { color: 0x4cd4ff, rStart: 2.0, rEnd: 32.0, duration: 0.9 });
          this.vfx.emitSparks(p, 750, { color: 0xdaf8ff, color2: 0x1c7cff, speed: 38, spread: 3.5, size: 2.3, life: 1.35, gravity: -14, kind: 2.0 });
          this.vfx.emitSmoke(p, 40, { color: 0x3a5268, color2: 0x121824, speed: 11, spread: 4.5, size: 10, life: 1.9, alpha: 0.34 });
          this._applySpellDamage(p, 16.0, 82, 'lightning', 18);
          return '⚡ 九霄神雷';
        }
        if (actionType === 'palm') {
          this.audio?.playLightning?.();
          this.shakeMag = Math.max(this.shakeMag, 0.95);
          this.cb.onImpactFrame?.('rgba(96, 214, 255, 0.40)', 220);
          // 7 Rolling Sky-Splitting Thunderbolts sweeping across a 46m wide horizon!
          for (let i = 0; i < 7; i++) {
            const ang = (i / 6) * Math.PI * 2;
            const rad = i === 0 ? 0 : (11 + (i % 2) * 8);
            const ep = p.clone().add(new THREE.Vector3(Math.cos(ang) * rad, 0, Math.sin(ang) * rad * 0.65));
            setTimeout(() => {
              this.audio?.playLightning?.();
              this.shakeMag = Math.max(this.shakeMag, 0.55);
              const sky = ep.clone().add(new THREE.Vector3((Math.random() - 0.5) * 16, 72, (Math.random() - 0.5) * 12));
              this.vfx.flashLight(ep.clone().add(new THREE.Vector3(0, 10, 0)), 0x58d4ff, 22, 0.65);
              this.vfx.spawnLightningBolt(sky, ep, { coreColor: 0xffffff, glowColor: 0x4cc8ff, branches: 7, jitter: 9.0, radius: 0.44, duration: 0.55 });
              this.vfx.spawnShockwaveRing(new THREE.Vector3(ep.x, Math.max(0.4, ep.y - 1.0), ep.z), { color: 0x70e8ff, rStart: 2.5, rEnd: 28.0, duration: 0.85 });
              this.vfx.emitSparks(ep, 260, { color: 0xffffff, color2: 0x2688ff, speed: 34, spread: 4, size: 2.3, life: 1.25, gravity: -13, kind: 2.0 });
              this._applySpellDamage(ep, 14.0, 62, 'lightning', 16);
            }, i * 170);
          }
          return '🌩 雷暴天域 · 万钧雷罚';
        }
      }

      // ---- ❄️ ICE: Colossal Diamond-Dust Crystal Nova & 42m Swirling Blizzard Cyclone! ----
      if (elementId === 'ice') {
        if (actionType === 'point') {
          this.audio?.playIceFreeze?.();
          this.shakeMag = Math.max(this.shakeMag, 0.38);
          this.vfx.flashLight(p, 0x86efff, 16, 0.9);
          this.vfx.spawnVolumetricSphere(p, { inner: 0xffffff, mid: 0x86f0ff, outer: 0x1e6eff, rStart: 2.0, rEnd: 19.0, duration: 1.35, riseSpeed: 1.0 });
          this.vfx.spawnShockwaveRing(new THREE.Vector3(p.x, Math.max(0.4, p.y - 1.0), p.z), { color: 0x9cf4ff, rStart: 2.5, rEnd: 32.0, duration: 1.15 });
          this.vfx.emitSparks(p, 800, { color: 0xf0feff, color2: 0x3eb8ff, speed: 30, spread: 4.5, size: 2.5, life: 1.85, gravity: -4.5, kind: 1.0 });
          this.vfx.emitSmoke(p, 50, { color: 0x9ad8f4, color2: 0x2e587e, speed: 12, spread: 6.0, size: 12, life: 2.2, alpha: 0.30, gravity: 0.6 });
          this._applySpellDamage(p, 16.0, 74, 'ice', 14);
          return '❄️ 霜星爆裂';
        }
        if (actionType === 'palm') {
          this.audio?.playIceFreeze?.();
          this.shakeMag = Math.max(this.shakeMag, 0.72);
          this.cb.onImpactFrame?.('rgba(140, 236, 255, 0.38)', 220);
          this.vfx.flashLight(p.clone().add(new THREE.Vector3(0, 12, 0)), 0x92f2ff, 22, 1.5);
          // Colossal 42m Towering Glacial Blizzard Cyclone + Triple Expanding Frost Shockwaves!
          this.vfx.spawnSacredMandala(new THREE.Vector3(p.x, Math.max(0.4, p.y - 1.5), p.z), { color: 0x8ef2ff, scale: 38, horizontal: true, duration: 3.0 });
          this.vfx.spawnVortexEmitter(p, { color1: 0xf2feff, color2: 0x38b4ff, smokeColor: 0x88c8ea, radius: 26, height: 42, rate: 580, duration: 3.2, swirl: 48, lift: 16, particleSize: 2.5 });
          for (let k = 0; k < 3; k++) {
            setTimeout(() => {
              this.vfx.spawnShockwaveRing(new THREE.Vector3(p.x, Math.max(0.5, p.y + k * 4.5), p.z), { color: 0xa4f6ff, rStart: 3.5, rEnd: 44.0, duration: 1.3 });
            }, k * 240);
          }
          this._applySpellDamage(p, 24.0, 130, 'ice', 18);
          return '🧊 绝对零度 · 极寒星暴';
        }
      }

      // ---- 🌌 COSMOS: 28m Relativistic Black Hole + 52m Supernova & Cosmic Rift Meteor Shower! ----
      if (elementId === 'cosmos') {
        if (actionType === 'point') {
          this.audio?.playGravityWave?.(true);
          this.shakeMag = Math.max(this.shakeMag, 0.60);
          const bhPos = p.clone().add(new THREE.Vector3(0, 4.5, 0));
          this.vfx.flashLight(bhPos, 0xb868ff, 18, 2.6);
          this.vfx.emitSparks(bhPos, 650, { color: 0xdc94ff, color2: 0xffd068, speed: 14, ringRadius: 24, spread: 10, size: 2.3, life: 2.4, gravity: 0, drag: 0.97 });
          this.vfx.spawnBlackHole(bhPos, {
            size: 28.0,
            duration: 2.75,
            onCollapse: (cp) => {
              this.audio?.playMeteorStrike?.();
              this.shakeMag = Math.max(this.shakeMag, 1.15);
              this.cb.onImpactFrame?.('rgba(204, 118, 255, 0.44)', 240);
              this.vfx.flashLight(cp, 0xd888ff, 28, 1.5);
              this.vfx.spawnVolumetricSphere(cp, { inner: 0xffffff, mid: 0xd072ff, outer: 0x4810aa, rStart: 3.0, rEnd: 32.0, duration: 1.65, riseSpeed: 0 });
              this.vfx.spawnShockwaveRing(cp, { color: 0xe298ff, rStart: 4.0, rEnd: 52.0, duration: 1.35, horizontal: false });
              this.vfx.spawnShockwaveRing(new THREE.Vector3(cp.x, Math.max(0.5, cp.y - 4), cp.z), { color: 0xffcc68, rStart: 4.0, rEnd: 46.0, duration: 1.3 });
              this.vfx.emitSparks(cp, 1250, { color: 0xffe6a8, color2: 0x9b42ff, speed: 48, spread: 5.0, size: 2.9, life: 2.0, gravity: -3.5, kind: 1.0 });
              this._applySpellDamage(cp, 26.0, 165, 'cosmos', 26);
            },
          });
          return '🌌 视界黑洞';
        }
        if (actionType === 'palm') {
          this.audio?.playLightning?.();
          this.shakeMag = Math.max(this.shakeMag, 0.92);
          this.cb.onImpactFrame?.('rgba(186, 98, 255, 0.40)', 230);
          // Tear open a Colossal Cosmic Rift + 5 Cascading Violet Lightning & Supernova Strikes!
          const riftCenter = p.clone().add(new THREE.Vector3(0, 18, 0));
          this.vfx.spawnSacredMandala(riftCenter, { color: 0xd288ff, scale: 36, horizontal: false, duration: 2.4 });
          this.vfx.emitSparks(riftCenter, 700, { color: 0xffe69c, color2: 0xaa52ff, speed: 32, spread: 18, size: 2.6, life: 1.9, gravity: -14 });
          for (let i = 0; i < 5; i++) {
            const ep = p.clone().add(new THREE.Vector3((i - 2) * 10.0, (i % 2) * 3.0, (i % 2 - 0.5) * 8.0));
            setTimeout(() => {
              this.audio?.playLightning?.();
              this.vfx.flashLight(ep, 0xc872ff, 22, 0.8);
              this.vfx.spawnLightningBolt(riftCenter, ep, { coreColor: 0xfff0ff, glowColor: 0xb652ff, branches: 6, jitter: 7.5, radius: 0.42, duration: 0.55 });
              this.vfx.spawnVolumetricSphere(ep, { inner: 0xffffff, mid: 0xc268ff, outer: 0x3b0c99, rStart: 2.0, rEnd: 18.0, duration: 1.2, riseSpeed: 1 });
              this.vfx.emitSparks(ep, 260, { color: 0xf4dcff, color2: 0x8432ff, speed: 34, size: 2.5, life: 1.4, gravity: -6 });
              this._applySpellDamage(ep, 16.0, 72, 'cosmos', -18);
            }, i * 190);
          }
          return '🌠 星河坍缩 · 维度裂隙';
        }
        if (actionType === 'fist') {
          this.timeFrozen = !this.timeFrozen;
          this.audio?.playTimeStop?.(this.timeFrozen);
          this.cb.onImpactFrame?.(this.timeFrozen ? 'rgba(138, 92, 255, 0.44)' : 'rgba(82, 248, 200, 0.30)', 260);
          this.vfx.spawnSacredMandala(p, { color: this.timeFrozen ? 0xb878ff : 0x58ffbe, scale: 34, horizontal: false, duration: 1.8 });
          return this.timeFrozen ? '⏳ 时间静止 · 粒子定格' : '▶️ 时空恢复流动';
        }
      }

      // ---- 🌪 WIND / TIME: 38m Emerald-Gold Hurricane + Instant Dreamy Realm Travel! ----
      if (elementId === 'nature') {
        if (actionType === 'point') {
          this.audio?.playTornado?.();
          this.shakeMag = Math.max(this.shakeMag, 0.42);
          this.vfx.flashLight(p, 0x52ffbc, 16, 1.4);
          this.vfx.spawnSacredMandala(new THREE.Vector3(p.x, Math.max(0.4, p.y - 1.0), p.z), { color: 0x52ffbc, scale: 32, horizontal: true, duration: 3.0 });
          this.vfx.spawnVortexEmitter(p, { color1: 0x9cffd8, color2: 0xffe478, smokeColor: 0x3a6e64, radius: 22, height: 38, rate: 520, duration: 3.1, swirl: 52, lift: 22, particleSize: 2.4 });
          this._applySpellDamage(p, 19.0, 80, 'nature', 22);
          return '🌪 苍翠飓风';
        }
        if (actionType === 'palm') {
          const nextRealm = this.cycleWeather();
          this.vfx.flashLight(this.cityCenter, 0x72ffd0, 22, 1.3);
          this.vfx.spawnSacredMandala(this.cityCenter.clone(), { color: 0x62ffc4, scale: 42, horizontal: false, duration: 2.0 });
          this.vfx.emitSparks(this.cityCenter, 900, { color: 0xa6ffde, color2: 0xffe888, speed: 40, spread: 14, size: 2.6, life: 1.8, gravity: 0, drag: 0.96 });
          return `${nextRealm.icon} 万界穿行 · ${nextRealm.name}`;
        }
      }

      // Default Telekinesis / Radial Particle Impulse
      if (actionType === 'fist') {
        this.audio?.playTelekinesisGrab?.();
        const col = MAGIC_ELEMENTS.find((e) => e.id === elementId)?.colorHex || 0xffffff;
        this.vfx.spawnShockwaveRing(p, { color: col, rStart: 2, rEnd: 22, duration: 0.8, horizontal: false });
        this.vfx.emitSparks(p, 260, { color: col, color2: 0xffffff, speed: 24, size: 2.2, life: 1.1 });
        this._applySpellDamage(p, 12.0, 48, elementId, 18);
        return '✊ 念力震荡';
      }
      return '';
    }

    // ---- Telekinesis & Damped Horizontal Time-Slide ----
    tryGrabTarget(entity) {
      if (!entity || !entity.alive) return false;
      this.grabbedTarget = entity;
      this.audio?.playTelekinesisGrab?.();
      this.vfx.spawnShockwaveRing(entity.pos, { color: entity.tint, rStart: 1.5, rEnd: 10, duration: 0.65, horizontal: false });
      return true;
    }

    holdGrabbedTarget(aimPoint) {
      if (!this.grabbedTarget || !this.grabbedTarget.alive) return;
      this.grabbedTarget.pos.lerp(aimPoint, 0.22);
      this.grabbedTarget.vel.set(0, 0, 0);
    }

    releaseGrabbedTarget(isThrow, camera) {
      const t = this.grabbedTarget;
      this.grabbedTarget = null;
      if (!t || !t.alive) return;
      if (isThrow && camera) {
        const dir = new THREE.Vector3();
        camera.getWorldDirection(dir);
        t.vel.copy(dir).multiplyScalar(36);
        this.audio?.playTelekinesisThrow?.();
        this.vfx.emitSparks(t.pos, 220, { color: t.tint, color2: 0xffffff, speed: 28, size: 2.4, life: 1.0 });
        this._applySpellDamage(t.pos, 10.0, 62, 'cosmos', 18);
      } else {
        t.homePos.copy(t.pos);
        t.vel.set(0, 0, 0);
      }
    }

    beginTimeScrub() {
      this.timeScrub.active = true;
      this.timeScrub.progress = 0.5;
      this.timeScrub.targetProgress = 0.5;
      this.audio?.playTimeDialOpen?.();
      this.vfx.spawnSacredMandala(new THREE.Vector3(0, 12, -16), { color: 0x52ffbc, scale: 32, horizontal: false, duration: 2.4 });
      this._emitTimeScrub(true, 0);
    }

    scrubTimeHorizontal(deltaX) {
      if (!this.timeScrub.active) return;
      const step = deltaX * 1.45;
      this.timeScrub.targetProgress = THREE.MathUtils.clamp(this.timeScrub.targetProgress + step, 0, 1);
      this.realmTime += step * 4.5;

      // Revive shattered Crystal Star-Cores when sliding right!
      if (step > 0.008 && this.timeScrub.targetProgress > 0.6) {
        const dead = this.targets.find((t) => !t.alive);
        if (dead) {
          dead.alive = true; dead.hp = dead.maxHp;
          dead.pos.copy(dead.homePos); dead.vel.set(0, 0, 0);
          dead.group.visible = true;
          this.vfx.emitSparks(dead.pos, 200, { color: 0x58ffba, color2: 0xffe884, speed: 20, ringRadius: 6, size: 2.2, life: 1.2 });
          this.fct.spawn(dead.pos, '↺ 时光复原', '#58ffba', true);
        }
      }
      const now = performance.now();
      if (now - this.timeScrub.lastTickAt > 95) {
        this.timeScrub.lastTickAt = now;
        this.audio?.playTimeScrubTick?.(this.timeScrub.targetProgress, step >= 0);
      }
      this._emitTimeScrub(true, step);
    }

    endTimeScrub() {
      if (!this.timeScrub.active) return;
      this.timeScrub.active = false;
      this._emitTimeScrub(false, 0);
    }

    rewindAll() {
      this.audio?.playTimeRewind?.();
      this.timeFrozen = false;
      this._spawnCrystalTargets(this.trial.active);
      this.vfx.spawnSacredMandala(this.cityCenter.clone(), { color: 0x58ffba, scale: 38, horizontal: false, duration: 2.0 });
      this.vfx.emitSparks(this.cityCenter, 650, { color: 0x62ffba, color2: 0xffee88, speed: 30, spread: 12, size: 2.5, life: 1.6 });
    }

    _emitTimeScrub(active, dir) {
      this.cb.onTimeScrubUpdate?.({
        active, progress: this.timeScrub.progress, dir,
        alive: this.targets.filter((t) => t.alive).length, total: this.targets.length,
      });
    }

    // ==================== MAIN 60 FPS FRAME UPDATE ====================
    update(dt, camera) {
      const clampedDt = Math.min(dt, 0.05);
      this.elapsed += clampedDt;
      this.shakeMag = Math.max(0, this.shakeMag - clampedDt * 1.9);

      if (this.timeScrub.active) {
        this.timeScrub.progress += (this.timeScrub.targetProgress - this.timeScrub.progress) * Math.min(1, clampedDt * 9);
      }
      if (this.trial.comboTimer > 0) {
        this.trial.comboTimer -= clampedDt;
        if (this.trial.comboTimer <= 0) { this.trial.combo = 0; this._emitTrialHud(); }
      }

      const simDt = (this.timeFrozen || this.timeScrub.active) ? 0 : clampedDt;
      this.realmTime += simDt;

      // 1) Animate active Dream Realm setpieces (Aurora, Cloud Sea, Astrolabe Rings, Ion Drive, Crystal Spires)
      for (let i = 0; i < this.realmAnimated.length; i++) {
        this.realmAnimated[i](simDt, this.realmTime);
      }

      // 2) Mirror lake wave scroll (if active in current realm)
      if (this.water && this.water.visible && simDt > 0) {
        this.water.material.uniforms.time.value += simDt * 0.45;
      }

      // 3) Drift 2,000 dreamy ambient particles gracefully through the realm
      const r = MAGIC_REALMS[this.realmIdx];
      this.ambientData.mat.uniforms.uTime.value = this.realmTime;
      if (simDt > 0) {
        const { count, pos, ph, geo } = this.ambientData;
        for (let i = 0; i < count; i++) {
          let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
          x += Math.sin(this.realmTime * 0.4 + ph[i]) * r.ambientSwirl * simDt * 3.0;
          y += r.ambientRise * simDt;
          z += Math.cos(this.realmTime * 0.35 + ph[i]) * r.ambientSwirl * simDt * 3.0;
          if (y > 54) y = 0.6;
          if (y < 0.4) y = 52;
          pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
        }
        geo.attributes.position.needsUpdate = true;
      }

      // 4) Update floating Iridescent Crystal Star-Cores
      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        if (!t.alive) continue;
        if (t.auraTimer > 0) { t.auraTimer -= simDt; if (t.auraTimer <= 0) t.aura = null; }
        if (t !== this.grabbedTarget && simDt > 0) {
          t.orbitAng += t.orbitSpd * simDt;
          const desired = new THREE.Vector3(
            Math.cos(t.orbitAng) * t.orbitRad,
            t.homePos.y + Math.sin(this.realmTime * 1.5 + t.bobPhase) * 1.2,
            -18 + Math.sin(t.orbitAng) * t.orbitRad * 0.65
          );
          t.pos.addScaledVector(t.vel, simDt);
          t.vel.multiplyScalar(Math.pow(0.88, simDt * 60));
          t.pos.lerp(desired, Math.min(1, simDt * 1.4));
        }
        t.group.position.copy(t.pos);
        t.crystal.rotation.y = this.realmTime * 1.1 + t.bobPhase;
        t.crystal.rotation.x = Math.sin(this.realmTime * 0.8 + t.bobPhase) * 0.35;
        t.ring.rotation.set(this.realmTime * 0.9, this.realmTime * 1.3, t.bobPhase);
      }

      // 5) Step Colossal Photorealistic GPU Particle & Shader VFX + Floating Combat Text!
      this.vfx.update(simDt, camera);
      this.fct.update(clampedDt, camera);
    }
  }

  window.MAGIC_ELEMENTS = MAGIC_ELEMENTS;
  window.MAGIC_WEATHERS = MAGIC_REALMS;
  window.MAGIC_REALMS = MAGIC_REALMS;
  window.MagicSanctumWorld = MagicSanctumWorld;
})();
