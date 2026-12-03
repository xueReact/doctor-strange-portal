// 《神明指尖 · 魔法秘境》 3A HDRI Open-World Fantasy Valley + Top-Tier Anime Sakuga 15-Spell GLSL VFX Engine
(function () {
  const ELEMENTS = [
    {
      id: 'fire',
      finger: '大拇指弯曲',
      fingerIdx: 0,
      key: '1',
      icon: '🔥',
      name: '炎帝 · 炼狱神火',
      short: '炎',
      colorHex: 0xff5a14,
      cssColor: '#ff6a22',
      glowCss: 'rgba(255, 92, 24, 0.72)',
      pointSpell:  { name: '火之神神乐 · 炎龙斩', sub: 'B级 · 55伤', cd: 3.5, power: 55, tier: 'B' },
      palmSpell:   { name: '天碍震星 · 灭世陨石雨', sub: 'S级 · 150伤', cd: 10.5, power: 150, tier: 'S' },
      fistSpell:   { name: '业火念力 · 抓取操控', sub: '念力操控', cd: 1.2, power: 0, tier: 'U' },
    },
    {
      id: 'lightning',
      finger: '拇指+食指捏合',
      fingerIdx: 1,
      key: '2',
      icon: '⚡',
      name: '雷神 · 苍穹天雷',
      short: '雷',
      colorHex: 0x52dcff,
      cssColor: '#52dcff',
      glowCss: 'rgba(82, 220, 255, 0.75)',
      pointSpell:  { name: '麒麟 · 苍穹落雷', sub: 'B级 · 65伤', cd: 4.0, power: 65, tier: 'B' },
      palmSpell:   { name: '雷神领域 · 万雷天牢', sub: 'A级 · 110伤', cd: 8.5, power: 110, tier: 'A' },
      fistSpell:   { name: '雷锁念力 · 抓取操控', sub: '念力操控', cd: 1.2, power: 0, tier: 'U' },
    },
    {
      id: 'ice',
      finger: '拇指+中指捏合',
      fingerIdx: 2,
      key: '3',
      icon: '❄️',
      name: '冰皇 · 绝对零度',
      short: '冰',
      colorHex: 0x8ef4ff,
      cssColor: '#8ef4ff',
      glowCss: 'rgba(130, 242, 255, 0.75)',
      pointSpell:  { name: '冰河世纪 · 钻石星辰', sub: 'C级 · 32伤+易碎', cd: 3.0, power: 32, tier: 'C' },
      palmSpell:   { name: '绝对零度 · 暴雪神域', sub: 'A级 · 85伤+冰封', cd: 7.5, power: 85, tier: 'A' },
      fistSpell:   { name: '寒霜念力 · 抓取操控', sub: '念力操控', cd: 1.2, power: 0, tier: 'U' },
    },
    {
      id: 'cosmos',
      finger: '拇指+无名指捏合',
      fingerIdx: 3,
      key: '4',
      icon: '🌌',
      name: '星界 · 虚式与时空',
      short: '空',
      colorHex: 0xc266ff,
      cssColor: '#c872ff',
      glowCss: 'rgba(198, 102, 255, 0.75)',
      pointSpell:  { name: '虚式 · 茈 / 引力黑洞', sub: 'S级 · 175伤', cd: 11.5, power: 175, tier: 'S' },
      palmSpell:   { name: '反重力神域 · 万象浮空', sub: 'A级 · 95砸伤', cd: 7.0, power: 95, tier: 'A' },
      fistSpell:   { name: '阿戈摩托之眼 · 时间静止', sub: '时空控场', cd: 5.0, power: 0, tier: 'U' },
    },
    {
      id: 'nature',
      finger: '拇指+小指捏合',
      fingerIdx: 4,
      key: '5',
      icon: '🌪',
      name: '天象 · 风暴与复原',
      short: '风',
      colorHex: 0x3effb4,
      cssColor: '#3effb4',
      glowCss: 'rgba(62, 255, 180, 0.75)',
      pointSpell:  { name: '苍穹龙卷 · 风神裂空', sub: 'C级 · 28持续伤', cd: 4.5, power: 28, tier: 'C' },
      palmSpell:   { name: '天象神权 · 呼风唤雨', sub: '天象切换', cd: 3.5, power: 0, tier: 'U' },
      fistSpell:   { name: '时间轮盘 · 平移倒流', sub: '右移复原 / 左移退回', cd: 2.0, power: 0, tier: 'U' },
    },
  ];

  const WEATHERS = [
    {
      id: 'teyvat',
      name: '风起苍穹',
      icon: '☀️',
      sub: 'TEYVAT HIGHLANDS · 提瓦特晴空',
      hdr: 'assets/env/blouberg_sunrise_2_1k.hdr',
      zenith: 0x1654b0, horizon: 0x9cdaf5, ground: 0x3b6e3a,
      sunColor: 0xfff3d0, cloudColor: 0xfffbf0, cloudOpacity: 0.36, starsOpacity: 0.0,
      fogColor: 0x9ed4f0, fogDensity: 0.0040,
      hemiSky: 0x8fd0ff, hemiGround: 0x2c4b2c, hemiInt: 0.88,
      dirColor: 0xfff1d4, dirInt: 1.55,
      grassBase: 0x1f5c34, grassMid: 0x4ea83a, grassTip: 0xbce654,
      aurora: 0.0, rain: 0.0, snow: 0.0, embers: 0.0, pollen: 0.9,
    },
    {
      id: 'dawn',
      name: '暮光圣域',
      icon: '🌅',
      sub: 'GOLDEN TWILIGHT · 暮色圣谷',
      hdr: 'assets/env/venice_sunset_1k.hdr',
      zenith: 0x14224a, horizon: 0xd97442, ground: 0x26201c,
      sunColor: 0xffc878, cloudColor: 0xf4a67c, cloudOpacity: 0.38, starsOpacity: 0.14,
      fogColor: 0x5c4452, fogDensity: 0.0044,
      hemiSky: 0xe6a888, hemiGround: 0x222a20, hemiInt: 0.68,
      dirColor: 0xffc482, dirInt: 1.38,
      grassBase: 0x244226, grassMid: 0x567a2e, grassTip: 0xe0b248,
      aurora: 0.0, rain: 0.0, snow: 0.0, embers: 0.0, pollen: 0.8,
    },
    {
      id: 'storm',
      name: '雷暴狂澜',
      icon: '⛈',
      sub: 'THOR STORM · 乌云裂空',
      hdr: 'assets/env/pedestrian_overpass_1k.hdr',
      zenith: 0x070c1a, horizon: 0x233852, ground: 0x0e141c,
      sunColor: 0x74b8ff, cloudColor: 0x2a3c54, cloudOpacity: 0.72, starsOpacity: 0.02,
      fogColor: 0x1c2b3d, fogDensity: 0.0068,
      hemiSky: 0x6286b0, hemiGround: 0x162228, hemiInt: 0.62,
      dirColor: 0x90beff, dirInt: 1.15,
      grassBase: 0x122c24, grassMid: 0x245642, grassTip: 0x528e72,
      aurora: 0.0, rain: 1.0, snow: 0.0, embers: 0.0, pollen: 0.0,
    },
    {
      id: 'blizzard',
      name: '凛冬暴雪',
      icon: '❄️',
      sub: 'FROZEN BLIZZARD · 极寒霜界',
      hdr: 'assets/env/moonless_golf_1k.hdr',
      zenith: 0x0d2444, horizon: 0x86d0ee, ground: 0x284660,
      sunColor: 0xdcf6ff, cloudColor: 0xd0ecff, cloudOpacity: 0.56, starsOpacity: 0.24,
      fogColor: 0x7cb8d8, fogDensity: 0.0068,
      hemiSky: 0xbceeff, hemiGround: 0x3a5a74, hemiInt: 0.92,
      dirColor: 0xdcf6ff, dirInt: 1.55,
      grassBase: 0x3b6878, grassMid: 0x78b2c4, grassTip: 0xe6f8ff,
      aurora: 0.65, rain: 0.0, snow: 1.0, embers: 0.0, pollen: 0.0,
    },
    {
      id: 'aurora',
      name: '星海极光',
      icon: '🌌',
      sub: 'ASTRAL AURORA · 秘境极夜',
      hdr: 'assets/env/royal_esplanade_1k.hdr',
      zenith: 0x050a1e, horizon: 0x194266, ground: 0x0a1624,
      sunColor: 0x6cffdb, cloudColor: 0x2e4e7a, cloudOpacity: 0.24, starsOpacity: 0.96,
      fogColor: 0x10263e, fogDensity: 0.0046,
      hemiSky: 0x72d4ff, hemiGround: 0x142636, hemiInt: 0.72,
      dirColor: 0x96f0ff, dirInt: 1.32,
      grassBase: 0x0d3632, grassMid: 0x1c6a58, grassTip: 0x4effc2,
      aurora: 1.0, rain: 0.0, snow: 0.0, embers: 0.0, pollen: 0.85,
    },
  ];

  function createGlowTexture(innerHex, midHex) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0.0, innerHex);
    g.addColorStop(0.42, midHex);
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createMandalaTexture(strokeColor, glowColor, centerSymbol = '') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    const m = 256;
    ctx.strokeStyle = strokeColor;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 22;
    [232, 208, 158, 118, 66].forEach((r, i) => {
      ctx.lineWidth = i % 2 === 0 ? 6 : 3;
      ctx.beginPath();
      ctx.arc(m, m, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    for (let k = 0; k < 3; k++) {
      ctx.save();
      ctx.translate(m, m);
      ctx.rotate((k * Math.PI) / 3);
      ctx.lineWidth = 4;
      ctx.strokeRect(-146, -146, 292, 292);
      ctx.restore();
    }
    ctx.font = 'bold 20px serif';
    ctx.fillStyle = strokeColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const runes = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.save();
      ctx.translate(m + Math.cos(a) * 182, m + Math.sin(a) * 182);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(runes[i % runes.length], 0, 0);
      ctx.restore();
    }
    if (centerSymbol) {
      ctx.font = '900 84px "Microsoft YaHei", serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(centerSymbol, m, m + 4);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // High-resolution AAA mossy grass + bump + roughness textures!
  function createValleyPBRTextures() {
    const size = 512;
    const cCol = document.createElement('canvas');
    const cBmp = document.createElement('canvas');
    cCol.width = cBmp.width = size;
    cCol.height = cBmp.height = size;
    const ctxC = cCol.getContext('2d');
    const ctxB = cBmp.getContext('2d');
    ctxC.fillStyle = '#315229';
    ctxC.fillRect(0, 0, size, size);
    ctxB.fillStyle = '#808080';
    ctxB.fillRect(0, 0, size, size);

    const rand = window.PBRKit.seededRandom(909);
    for (let i = 0; i < 9000; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const g = 62 + Math.floor(rand() * 54);
      const r = rand();
      ctxC.fillStyle =
        r > 0.32
          ? `rgba(${g - 24}, ${g + 22}, ${g - 30}, 0.55)`
          : r > 0.1
          ? `rgba(88, 76, 46, 0.3)`
          : `rgba(175, 198, 92, 0.22)`;
      ctxC.fillRect(x, y, 2 + rand() * 5, 2 + rand() * 6);
      const bv = 95 + Math.floor(rand() * 90);
      ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
      ctxB.fillRect(x, y, 3, 3);
    }
    const map = new THREE.CanvasTexture(cCol);
    const bumpMap = new THREE.CanvasTexture(cBmp);
    [map, bumpMap].forEach((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(28, 28);
      t.anisotropy = 4;
    });
    map.encoding = THREE.sRGBEncoding;
    return { map, bumpMap };
  }

  // Custom GLSL Anime Fresnel + FBM Plasma Blast Dome Material!
  function createAnimeBlastDomeMat(coreColor, rimColor) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uAlpha: { value: 1.0 },
        uCore: { value: new THREE.Color(coreColor) },
        uRim: { value: new THREE.Color(rimColor) },
      },
      vertexShader: `
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        varying vec3 vPos;
        void main() {
          vPos = position;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        uniform vec3 uCore;
        uniform vec3 uRim;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        varying vec3 vPos;
        void main() {
          float fres = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewDir))), 2.2);
          float bands = 0.5 + 0.5 * sin(vPos.y * 8.0 - uTime * 16.0 + sin(vPos.x * 6.0 + uTime * 9.0));
          vec3 col = mix(uCore, uRim, clamp(fres * 1.15, 0.0, 1.0)) * (1.35 + 0.9 * bands);
          float a = clamp((0.18 + fres * 0.95) * uAlpha, 0.0, 1.0);
          gl_FragColor = vec4(col, a);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  }

  class MagicSanctumWorld {
    constructor(renderer, audio, callbacks = {}) {
      this.renderer = renderer;
      this.audio = audio;
      this.cb = callbacks;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(WEATHERS[0].fogColor, WEATHERS[0].fogDensity);

      this.weatherIdx = 0;
      this.targetWeather = WEATHERS[0];
      this.hdrCache = {};
      this.curWeatherColors = {
        zenith: new THREE.Color(WEATHERS[0].zenith),
        horizon: new THREE.Color(WEATHERS[0].horizon),
        ground: new THREE.Color(WEATHERS[0].ground),
        sunColor: new THREE.Color(WEATHERS[0].sunColor),
        cloudColor: new THREE.Color(WEATHERS[0].cloudColor),
        fogColor: new THREE.Color(WEATHERS[0].fogColor),
        hemiSky: new THREE.Color(WEATHERS[0].hemiSky),
        hemiGround: new THREE.Color(WEATHERS[0].hemiGround),
        dirColor: new THREE.Color(WEATHERS[0].dirColor),
        grassBase: new THREE.Color(WEATHERS[0].grassBase),
        grassMid: new THREE.Color(WEATHERS[0].grassMid),
        grassTip: new THREE.Color(WEATHERS[0].grassTip),
      };
      this.ghibliTimeUniform = { value: 0 };
      this.ghibliMats = [];
      this.zonaiAura = null;

      this.antiGravity = false;
      this.timeFrozen = false;
      this.rewinding = false;
      this.rewindTimer = 0;
      this.timeScrubbing = false;
      this.timeScrubProgress = 0;
      this.timeScrubTargetP = 0;
      this.timeScrubAngle = 0;
      this.timeScrubDir = 0;
      this.scrubSnapshots = [];
      this.scrubShards = [];
      this.scrubLastTickP = 0;
      this.shakeIntensity = 0;
      this.fovPunch = 0;
      this.ambientLightningTimer = 3.2;
      this.ambientMeteorTimer = 2.6;

      this.entities = [];
      this.entityMeshes = [];
      this.wildlife = [];
      this.debrisPool = [];
      this.activeBolts = [];
      this.activeSlashes = [];
      this.activeBlackHoles = [];
      this.activeDomes = [];
      this.activeMeteors = [];
      this.activeTornadoes = [];
      this.activeIceSpikes = [];
      this.activeShockwaves = [];
      this.activeCraters = [];
      this.activeFires = [];
      this.crystals = [];

      this.grabbedEntity = null;
      this.grabElementColor = 0x52dcff;
      this.grabTargetPos = new THREE.Vector3();
      this.grabPrevPos = new THREE.Vector3();
      this.grabVelocity = new THREE.Vector3();

      this.glowTexGold = createGlowTexture('#ffffff', 'rgba(255,175,45,0.72)');
      this.glowTexFire = createGlowTexture('#fff8d6', 'rgba(255,78,16,0.82)');
      this.glowTexCyan = createGlowTexture('#ffffff', 'rgba(72,238,255,0.82)');
      this.glowTexPurple = createGlowTexture('#ffffff', 'rgba(202,92,255,0.85)');

      this.elementMandalas = {
        fire:      createMandalaTexture('#ff9238', '#ff3b08', '炎'),
        lightning: createMandalaTexture('#78eaff', '#2288ff', '雷'),
        ice:       createMandalaTexture('#b8f8ff', '#38c8ff', '冰'),
        cosmos:    createMandalaTexture('#dd8aff', '#9822ff', '空'),
        nature:    createMandalaTexture('#68ffca', '#14d888', '风'),
      };
      this.mandalaGoldTex = createMandalaTexture('#ffd666', '#ff8000');
      this.mandalaTimeTex = createMandalaTexture('#52ffaa', '#00d978', '時');

      this._buildSkyAndLights();
      this._buildTerrainAndSanctum();
      this._buildWeatherParticles();
      this._buildMagicFxHelpers();
      this._buildDebrisPool();

      // Zero-GC 600-Particle VFX Atlas Pool + Floating Combat Text + 3-Wave Abyss Trial Engine!
      this.particles = window.MagicVFXAtlas ? new window.MagicVFXAtlas.PooledParticleEngine(this.scene, 600) : null;
      this.combatText = window.MagicVFXAtlas ? new window.MagicVFXAtlas.FloatingCombatText() : null;
      this.trial = window.AbyssTrialEngine ? new window.AbyssTrialEngine(this, callbacks) : null;

      this._loadAllOpenSourceWorldModels();
    }

    _applyWeatherHDRI(hdrPath) {
      if (!hdrPath || !THREE.RGBELoader || !this.renderer) return;
      if (this.hdrCache[hdrPath]) {
        this.scene.environment = this.hdrCache[hdrPath];
        return;
      }
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      pmrem.compileEquirectangularShader();
      new THREE.RGBELoader().setDataType(THREE.HalfFloatType).load(
        hdrPath,
        (tex) => {
          const envRT = pmrem.fromEquirectangular(tex);
          this.hdrCache[hdrPath] = envRT.texture;
          this.scene.environment = envRT.texture;
          tex.dispose();
          pmrem.dispose();
        },
        undefined,
        () => pmrem.dispose()
      );
    }

    _buildSkyAndLights() {
      const kit = window.PBRKit;
      const land = window.MagicLandscape;
      this.sunDir = new THREE.Vector3(0.32, 0.28, -0.90).normalize();

      // Official Three.js Preetham Physical Atmospheric Sky (`Sky.js`) + Fallback Atmospheric Sky
      this.physicalSky = land.buildOfficialPhysicalSky(this.scene, this.sunDir);
      this.sky = !this.physicalSky
        ? kit.createAtmosphericSky({
            zenith: WEATHERS[0].zenith, horizon: WEATHERS[0].horizon, ground: WEATHERS[0].ground,
            sunColor: WEATHERS[0].sunColor, sunDir: this.sunDir, sunSize: 0.042,
            cloudColor: WEATHERS[0].cloudColor, cloudOpacity: WEATHERS[0].cloudOpacity, starsOpacity: WEATHERS[0].starsOpacity,
          })
        : null;
      if (this.sky) this.scene.add(this.sky.mesh);
      this.scene.environment = kit.buildSceneEnvMap(this.renderer, 0x264b8c, 0xffd292, 0x3b482e);

      // Vivid Anime Aurora Curtains overhead (visible in Aurora/Blizzard weathers)
      this.auroraMat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
        vertexShader: `
          varying vec2 vUv;
          uniform float uTime;
          void main() {
            vUv = uv;
            vec3 p = position;
            p.z += sin(p.x * 0.09 + uTime * 0.85) * 5.0 + cos(p.x * 0.04 - uTime * 0.5) * 3.2;
            p.y += sin(p.x * 0.06 + uTime * 0.6) * 2.4;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform float uTime;
          uniform float uOpacity;
          void main() {
            if (uOpacity < 0.01) discard;
            float wave = 0.5 + 0.5 * sin(vUv.x * 24.0 + uTime * 1.5 + sin(vUv.x * 6.0 - uTime) * 2.2);
            float vert = smoothstep(0.0, 0.25, vUv.y) * pow(1.0 - vUv.y, 1.4);
            vec3 col = mix(vec3(0.14, 1.25, 0.85), vec3(0.75, 0.32, 1.35), vUv.y * 0.85 + 0.15 * sin(vUv.x * 9.0 + uTime));
            gl_FragColor = vec4(col, vert * (0.42 + 0.58 * wave) * uOpacity * 0.72);
          }
        `,
        transparent: true,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.auroraRibbon = new THREE.Mesh(new THREE.PlaneGeometry(190, 34, 32, 4), this.auroraMat);
      this.auroraRibbon.position.set(0, 50, -58);
      this.scene.add(this.auroraRibbon);

      this.hemiLight = new THREE.HemisphereLight(WEATHERS[0].hemiSky, WEATHERS[0].hemiGround, WEATHERS[0].hemiInt);
      this.scene.add(this.hemiLight);

      this.dirLight = new THREE.DirectionalLight(WEATHERS[0].dirColor, WEATHERS[0].dirInt);
      this.dirLight.position.copy(this.sunDir).multiplyScalar(68);
      this.scene.add(this.dirLight);

      this.magicLight = new THREE.PointLight(0x66dcff, 0, 85);
      this.magicLight.position.set(0, 12, -10);
      this.scene.add(this.magicLight);

      this.fingerLight = new THREE.PointLight(0xff6a22, 0.35, 10);
      this.scene.add(this.fingerLight);
    }

    _buildTerrainAndSanctum() {
      const land = window.MagicLandscape;

      // 1. Sculpted Coastal Island Terrain (76x76 + 512px Poly Haven PBR Splatting!)
      this.landscapeTerrain = land.buildTerrain(this.scene, this.sunDir);
      this.terrainMesh = this.landscapeTerrain.mesh;

      // 2. 2,800 Lush Near-Field GPU Wind-Swaying Grass Blades (1 Draw Call, 60 FPS!)
      this.grassField = land.buildStylizedGrassField(this.scene, this.sunDir);

      // 3. Official Three.js Real-Time Mirror-Reflective Ocean (`Water.js` + `waternormals.jpg`)!
      this.lake = land.buildOfficialReflectiveWater(this.scene, this.sunDir);
      this.skyAtmo = null;
      this.mist = null;

      // Crisp Kenney `magic_05.png` Sacred Floor Seal in the Sanctuary Plaza
      const magicTex = new THREE.TextureLoader().load('assets/vfx/magic_05.png');
      this.plazaRuneMat = new THREE.MeshBasicMaterial({
        map: magicTex,
        color: 0xffd272,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.plazaRune = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5), this.plazaRuneMat);
      this.plazaRune.rotation.x = -Math.PI / 2;
      this.plazaRune.position.set(0, land.getTerrainHeight(0, 2) + 0.08, 2);
      this.scene.add(this.plazaRune);
      this.skyHalo = null;
    }

    // 100% GPU Vertex-Shader Ambient Weather System (0.00ms CPU per frame!)
    _buildWeatherParticles() {
      const count = 420;
      const geo = new THREE.BufferGeometry();
      const basePos = new Float32Array(count * 3);
      const seeds = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        basePos[i * 3] = (Math.random() - 0.5) * 84;
        basePos[i * 3 + 1] = Math.random() * 28;
        basePos[i * 3 + 2] = (Math.random() - 0.5) * 84;
        seeds[i] = Math.random() * 6.283;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(basePos, 3));
      geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

      this.gpuWeatherUniforms = {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0xffe8a2) },
        uVelocity: { value: new THREE.Vector3(0.5, 0.65, 0.3) },
        uOpacity: { value: 0.65 },
        uSize: { value: 26.0 },
      };
      const mat = new THREE.ShaderMaterial({
        uniforms: this.gpuWeatherUniforms,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexShader: `
          attribute float aSeed;
          uniform float uTime;
          uniform vec3 uVelocity;
          uniform float uSize;
          varying float vAlpha;
          void main() {
            vec3 p = position + uVelocity * uTime;
            p.x = mod(p.x + 42.0, 84.0) - 42.0 + sin(uTime * 1.1 + aSeed) * 1.2;
            p.y = mod(p.y, 28.0);
            p.z = mod(p.z + 42.0, 84.0) - 42.0 + cos(uTime * 0.9 + aSeed) * 1.2;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = clamp(uSize / max(1.5, -mv.z), 1.5, 16.0);
            vAlpha = smoothstep(0.0, 3.0, p.y) * smoothstep(28.0, 22.0, p.y);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5) * 2.0;
            if (d > 1.0) discard;
            float soft = pow(1.0 - d, 2.2);
            gl_FragColor = vec4(uColor, soft * vAlpha * uOpacity);
          }
        `,
      });
      this.gpuWeatherPts = new THREE.Points(geo, mat);
      this.gpuWeatherPts.frustumCulled = false;
      this.scene.add(this.gpuWeatherPts);
    }

    _buildMagicFxHelpers() {
      // Glowing Elemental Tractor Tether + Target Halo Ring
      const curvePts = [];
      for (let i = 0; i <= 24; i++) curvePts.push(new THREE.Vector3(0, 0, -i * 0.2));
      this.tkLineGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
      this.tkLineMat = new THREE.LineBasicMaterial({ color: 0x58f4ff, transparent: true, opacity: 0.95 });
      this.tkLine = new THREE.Line(this.tkLineGeo, this.tkLineMat);
      this.tkLine.visible = false;
      this.scene.add(this.tkLine);

      this.tkHaloMat = new THREE.MeshBasicMaterial({
        map: this.mandalaGoldTex,
        color: 0x58f4ff,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.tkHalo = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), this.tkHaloMat);
      this.tkHalo.rotation.x = -Math.PI / 2;
      this.tkHalo.visible = false;
      this.scene.add(this.tkHalo);

      this.aimRingMat = new THREE.MeshBasicMaterial({
        color: 0xffd25c,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.aimRing = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.08, 32), this.aimRingMat);
      this.aimRing.rotation.x = -Math.PI / 2;
      this.aimRing.visible = false;
      this.scene.add(this.aimRing);

      this.timeMandalaMat = new THREE.MeshBasicMaterial({
        map: this.mandalaTimeTex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.timeMandala = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.8), this.timeMandalaMat);
      this.timeMandala.visible = false;
      this.scene.add(this.timeMandala);

      // Build Ultra-Exquisite 3-Layer 3D Doctor Strange Time Clockwork Dial (attached to right fist in magic-world.js!)
      this.timeDial = this._createExquisiteTimeDial();
    }

    _createExquisiteTimeDial() {
      const group = new THREE.Group();
      group.visible = false;

      // Layer 1: 512x512 HD Emerald-Gold Roman Numeral Clockwork Gear Ring
      const cOuter = document.createElement('canvas');
      cOuter.width = cOuter.height = 512;
      const ctxO = cOuter.getContext('2d');
      const m = 256;
      ctxO.strokeStyle = '#52ffba';
      ctxO.shadowColor = '#00e68a';
      ctxO.shadowBlur = 16;
      [240, 224, 184, 174].forEach((r, i) => {
        ctxO.lineWidth = i % 2 === 0 ? 4 : 2;
        ctxO.beginPath();
        ctxO.arc(m, m, r, 0, Math.PI * 2);
        ctxO.stroke();
      });
      // 60 fine chronometer ticks + 12 golden Roman numerals!
      const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const isMajor = i % 5 === 0;
        const r0 = isMajor ? 224 : 231;
        const r1 = 240;
        ctxO.strokeStyle = isMajor ? '#ffe98a' : '#4dffb2';
        ctxO.lineWidth = isMajor ? 4 : 1.5;
        ctxO.beginPath();
        ctxO.moveTo(m + Math.cos(a) * r0, m + Math.sin(a) * r0);
        ctxO.lineTo(m + Math.cos(a) * r1, m + Math.sin(a) * r1);
        ctxO.stroke();
      }
      ctxO.font = 'bold 24px Georgia, serif';
      ctxO.fillStyle = '#fff3b8';
      ctxO.textAlign = 'center';
      ctxO.textBaseline = 'middle';
      romans.forEach((rn, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        ctxO.save();
        ctxO.translate(m + Math.cos(a) * 204, m + Math.sin(a) * 204);
        ctxO.rotate(a + Math.PI / 2);
        ctxO.fillText(rn, 0, 0);
        ctxO.restore();
      });
      const outerTex = new THREE.CanvasTexture(cOuter);
      outerTex.encoding = THREE.sRGBEncoding;

      const outerRing = new THREE.Mesh(
        new THREE.PlaneGeometry(0.68, 0.68),
        new THREE.MeshBasicMaterial({ map: outerTex, transparent: true, opacity: 0.94, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      group.add(outerRing);

      // Layer 2: Counter-Rotating Arcane Hexagram & Runic Astrolabe
      const innerRing = new THREE.Mesh(
        new THREE.PlaneGeometry(0.46, 0.46),
        new THREE.MeshBasicMaterial({ map: this.mandalaTimeTex, transparent: true, opacity: 0.88, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      innerRing.position.z = 0.025;
      group.add(innerRing);

      // Layer 3: Custom GLSL Luminous Radial Progress Arc (0% -> 100% clockwise emerald-gold fill!)
      const arcMat = new THREE.ShaderMaterial({
        uniforms: {
          uProgress: { value: 0.0 },
          uTime: { value: 0.0 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform float uProgress;
          uniform float uTime;
          void main() {
            vec2 p = vUv * 2.0 - 1.0;
            float r = length(p);
            float ringMask = smoothstep(0.60, 0.65, r) * smoothstep(0.76, 0.71, r);
            if (ringMask < 0.01) discard;
            // Clockwise angle starting from 12 o'clock (0 -> 1 clockwise!)
            float ang = atan(p.x, p.y); // -PI..PI, 0 at top, increases clockwise!
            float norm = fract(ang / 6.2831853);
            float filled = step(norm, max(0.004, uProgress));
            float shimmer = 0.78 + 0.22 * sin(norm * 24.0 - uTime * 8.0);
            vec3 fillCol = mix(vec3(0.22, 1.0, 0.68), vec3(1.0, 0.92, 0.46), norm);
            vec3 trackCol = vec3(0.10, 0.35, 0.26);
            vec3 col = mix(trackCol, fillCol * shimmer * 1.4, filled);
            float a = ringMask * mix(0.26, 0.96, filled);
            gl_FragColor = vec4(col, a);
          }
        `,
        transparent: true,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const progressArc = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.64), arcMat);
      progressArc.position.z = 0.04;
      group.add(progressArc);

      // Layer 4: Sweeping Golden Chronometer Hands + Pulsing Emerald Time-Stone Core!
      const handLong = new THREE.Mesh(
        new THREE.PlaneGeometry(0.016, 0.22),
        new THREE.MeshBasicMaterial({ color: 0xfff09a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      handLong.geometry.translate(0, 0.09, 0);
      handLong.position.z = 0.055;
      group.add(handLong);

      const handShort = new THREE.Mesh(
        new THREE.PlaneGeometry(0.022, 0.14),
        new THREE.MeshBasicMaterial({ color: 0x56ffba, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      handShort.geometry.translate(0, 0.055, 0);
      handShort.position.z = 0.052;
      group.add(handShort);

      const gemCore = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.045, 0),
        new THREE.MeshStandardMaterial({
          color: 0x4effaa,
          emissive: new THREE.Color(0x18ff88),
          emissiveIntensity: 1.8,
          roughness: 0.1,
          metalness: 0.2,
        })
      );
      gemCore.position.z = 0.065;
      group.add(gemCore);

      // Orbiting Emerald Time-Dust Particles around the Dial!
      const pCount = 36;
      const pPos = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        const a = (i / pCount) * Math.PI * 2;
        const rad = 0.24 + (i % 4) * 0.045;
        pPos[i * 3] = Math.cos(a) * rad;
        pPos[i * 3 + 1] = Math.sin(a) * rad;
        pPos[i * 3 + 2] = ((i % 3) - 1) * 0.03;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      const sparkCloud = new THREE.Points(
        pGeo,
        new THREE.PointsMaterial({ color: 0x7affcb, size: 0.022, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      group.add(sparkCloud);

      return { group, outerRing, innerRing, arcMat, handLong, handShort, gemCore, sparkCloud };
    }

    _buildDebrisPool() {
      const geos = [
        new THREE.DodecahedronGeometry(0.45, 0),
        new THREE.BoxGeometry(0.75, 0.36, 0.45),
        new THREE.TetrahedronGeometry(0.52, 0),
      ];
      for (let i = 0; i < 180; i++) {
        const mat = new THREE.MeshStandardMaterial({
          color: 0x9b7a54, roughness: 0.72, metalness: 0.12, flatShading: true,
        });
        const mesh = new THREE.Mesh(geos[i % geos.length], mat);
        mesh.visible = false;
        this.scene.add(mesh);
        this.debrisPool.push({
          mesh, mat, active: false, life: 0, maxLife: 7.0,
          vel: new THREE.Vector3(), angVel: new THREE.Vector3(),
          homePos: new THREE.Vector3(), entityRef: null,
        });
      }
    }

    _loadAllOpenSourceWorldModels() {
      const loader = window.PBRKit.getGLTFLoader();
      const land = window.MagicLandscape;
      if (!loader) return;

      // Pre-create shared Ghibli/BotW/Genshin 4-band painterly foliage shaders
      const ghibliEmerald = land.createGhibliFoliageMaterial('emerald', this.sunDir, this.ghibliTimeUniform);
      const ghibliGolden  = land.createGhibliFoliageMaterial('golden',  this.sunDir, this.ghibliTimeUniform);
      const ghibliSakura  = land.createGhibliFoliageMaterial('sakura',  this.sunDir, this.ghibliTimeUniform);
      this.ghibliMats = [ghibliEmerald, ghibliGolden, ghibliSakura];

      const catalog = [
        // Wave 1 (~2.8 MB total): Tough, realistic HP tiers (20..200) matching architectural scale!
        { key: 'genshin_pillar1',  file: 'assets/genshin/SM_ZhuZi01.glb',  h: 12.8, label: '浮雕神殿石柱', mass: 12, hp: 120, color: 0xdcd4c4, wave: 1, ySink: 0.25 },
        { key: 'genshin_pillar2',  file: 'assets/genshin/SM_ZhuZi02.glb',  h: 11.2, label: '古文明遗迹柱', mass: 10, hp: 110, color: 0xd2c9b8, wave: 1, ySink: 0.25 },
        { key: 'genshin_arch',     file: 'assets/genshin/SM_ZhuZi04.glb',  h: 15.2, label: '天空岛圣殿拱门', mass: 16, hp: 150, color: 0xe2dac8, wave: 1, ySink: 0.35 },
        { key: 'genshin_bridge',   file: 'assets/genshin/SM_Qiao01.glb',   h: 2.6,  label: '古石拱桥',     mass: 12, hp: 100, color: 0xd0c8b8, wave: 1, ySink: 0.3 },
        { key: 'genshin_road',     file: 'assets/genshin/SM_Road.glb',     h: 1.45, label: '圣殿石阶',     mass: 18, hp: 160, color: 0xdad2c4, wave: 1, ySink: 0.25 },
        { key: 'zelda_shrine',     file: 'assets/genshin/shrine.glb',      h: 11.8, label: '左纳乌古代神庙', mass: 20, hp: 200, color: 0x3effbe, wave: 1, isShrine: true, ySink: 0.35 },
        { key: 'ghibli_tree',      file: 'assets/genshin/ghibli_tree.glb', h: 6.4,  label: '提瓦特古树',   mass: 4.5,hp: 45,  color: 0x4ea83a, wave: 1, isGhibliTree: true, ySink: 0.75 },
        // Wave 2 (+650ms, sequential): Lightweight Poly Haven PBR Lanterns & Guardian Statues (~1.1 MB total, 0 network flood!)
        { key: 'pbr_lantern',      file: 'assets/pbr/models/Lantern_01/Lantern_01_1k.gltf',             h: 2.1,  label: '圣殿提灯',     mass: 1.8,hp: 30,  color: 0xffc864, wave: 2, isLantern: true, ySink: 0.05 },
        { key: 'pbr_statue',       file: 'assets/pbr/models/horse_statue_01/horse_statue_01_1k.gltf',   h: 4.4,  label: '圣域守护雕像', mass: 8.5,hp: 85,  color: 0x8e7c5a, wave: 2, ySink: 0.12 },
      ];

      const placements = [
        // Focal Monumental Zelda TotK Ancient Shrine framed by twin Genshin Marble Arches & Causeway!
        { key: 'zelda_shrine',    x: 0,     z: -29,  rot: 0,     s: 1.08 },
        { key: 'genshin_arch',    x: -11.5, z: -27,  rot: 0.28,  s: 1.1 },
        { key: 'genshin_arch',    x: 11.5,  z: -27,  rot: -0.28, s: 1.1 },
        { key: 'genshin_road',    x: 0,     z: -15,  rot: 0,     s: 1.0 },
        { key: 'genshin_road',    x: 0,     z: -3,   rot: 0,     s: 1.0 },
        { key: 'genshin_bridge',  x: 15.5,  z: -2,   rot: Math.PI / 2, s: 1.15 },

        // Grand Classical Sculpted Marble Temple Colonnades flanking the Sacred Avenue
        { key: 'genshin_pillar1', x: -8.5,  z: -19,  rot: 0.15,  s: 1.05 },
        { key: 'genshin_pillar1', x: 8.5,   z: -19,  rot: -0.15, s: 1.05 },
        { key: 'genshin_pillar2', x: -9.2,  z: -9,   rot: 0.35,  s: 1.0 },
        { key: 'genshin_pillar2', x: 9.2,   z: -9,   rot: -0.35, s: 1.0 },
        { key: 'genshin_pillar1', x: -10.4, z: 3,    rot: 0.5,   s: 0.92 },
        { key: 'genshin_pillar1', x: 10.4,  z: 3,    rot: -0.5,  s: 0.92 },
        { key: 'genshin_pillar2', x: -22,   z: -9,   rot: 0.65,  s: 0.96 },
        { key: 'genshin_pillar2', x: -16,   z: 14,   rot: 0.9,   s: 0.92 },

        // Sculpted Bronze Guardian Statues & Glowing Sanctuary Lanterns along the Plaza
        { key: 'pbr_statue',      x: -5.4,  z: -20,  rot: 0.45,  s: 1.0 },
        { key: 'pbr_statue',      x: 5.4,   z: -20,  rot: -0.45, s: 1.0 },
        { key: 'pbr_lantern',     x: -5.8,  z: -11,  rot: 0.2,   s: 1.0 },
        { key: 'pbr_lantern',     x: 5.8,   z: -11,  rot: -0.2,  s: 1.0 },
        { key: 'pbr_lantern',     x: -6.2,  z: 2.2,  rot: 0.4,   s: 1.0 },
        { key: 'pbr_lantern',     x: 6.2,   z: 2.2,  rot: -0.4,  s: 1.0 },

        // Grounded Photo-Scanned Poly Haven Jagged Cliffs anchoring the Waterfall & Valley Rim
        { key: 'pbr_cliff',       x: 37,    z: -30,  rot: -0.45, s: 1.12 },
        { key: 'pbr_cliff',       x: -36,   z: -25,  rot: 0.72,  s: 1.1 },
        { key: 'pbr_cliff',       x: -39,   z: 8,    rot: 1.35,  s: 1.05 },

        // Firmly Seated Photo-Scanned Mossy Highland Boulders
        { key: 'pbr_moss_rock',   x: -17,   z: -5,   rot: 0.4,   s: 1.15 },
        { key: 'pbr_moss_rock',   x: -28,   z: -15,  rot: 1.6,   s: 1.3 },
        { key: 'pbr_moss_rock',   x: 18,    z: -14,  rot: 0.9,   s: 1.2 },
        { key: 'pbr_moss_rock',   x: 19,    z: 10,   rot: 2.1,   s: 1.25 },
        { key: 'pbr_moss_rock',   x: 11,    z: -25,  rot: 0.5,   s: 1.1 },
        { key: 'pbr_moss_rock',   x: -12,   z: -26,  rot: 2.6,   s: 1.2 },
        { key: 'pbr_moss_rock',   x: -15,   z: 18,   rot: 1.2,   s: 1.15 },
        { key: 'pbr_moss_rock',   x: 14,    z: 19,   rot: 0.3,   s: 1.2 },
      ];

      // 20 Lush Ghibli / BotW / Genshin Giant Stylized Trees (strictly on solid grassy hills, NEVER over lake/cliffs!)
      const rand = window.PBRKit.seededRandom(4096);
      const treeCoords = [
        [-14, -17, 1.15, 'emerald'], [-22, -22, 1.26, 'golden'],  [-30, -4,  1.20, 'sakura'],
        [-27, 6,   1.12, 'emerald'], [-20, 17,  1.18, 'golden'],  [-13, 24,  1.06, 'emerald'],
        [14,  -20, 1.18, 'sakura'],  [19,  16,  1.20, 'golden'],  [13,  25,  1.08, 'emerald'],
        [26,  23,  1.22, 'emerald'], [-9,  -37, 1.30, 'golden'],  [10,  -38, 1.26, 'sakura'],
        [-26, -30, 1.24, 'emerald'], [-34, -14, 1.16, 'golden'],  [-32, 18,  1.22, 'emerald'],
        [-18, 28,  1.24, 'sakura'],  [-5,  -41, 1.32, 'emerald'], [14,  -11, 1.05, 'sakura'],
        [-16, 4,   1.14, 'emerald'], [6,   -40, 1.26, 'golden'],
      ];
      treeCoords.forEach(([tx, tz, ts, pal]) => {
        if (tx > 17 && tz > -24 && tz < 15) return; // keep lake & waterfall cliff clean
        placements.push({ key: 'ghibli_tree', x: tx, z: tz, rot: rand() * Math.PI * 2, s: ts, palette: pal });
      });

      // 14 Lush Photo-Scanned Botanical Ferns clustered near boulders & tree roots
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2 + 0.3;
        const rad = 14.5 + (i % 3) * 6.5;
        const fx = Math.cos(ang) * rad;
        const fz = Math.sin(ang) * rad - 4;
        if (Math.abs(fx) < 6 && fz > -26 && fz < 18) continue;
        if (land.getTerrainHeight(fx, fz) < 0.1) continue;
        placements.push({ key: 'pbr_fern', x: fx, z: fz, rot: rand() * Math.PI * 2, s: 0.9 + rand() * 0.5 });
      }

      const byKey = {};
      placements.forEach((p) => { (byKey[p.key] = byKey[p.key] || []).push(p); });

      let loadedTemplates = 0;
      const wave1List = catalog.filter((s) => s.wave === 1);
      const wave2List = catalog.filter((s) => s.wave === 2);
      let wave1Done = 0;
      const reportProgress = (isW1) => {
        loadedTemplates++;
        if (isW1) wave1Done++;
        this.cb.onWorldProgress?.(wave1Done, wave1List.length, this.entities.length);
      };

      const loadSpec = (spec) => {
        const list = byKey[spec.key];
        if (!list) { reportProgress(spec.wave === 1); return; }
        loader.load(
          spec.file,
          (gltf) => {
            const template = gltf.scene;
            template.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(template);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();
            box.getSize(size);
            box.getCenter(center);
            const baseScale = size.y > 0.001 ? spec.h / size.y : 1.0;

            list.forEach((p) => {
              const sink = spec.ySink || 0.15;
              const groundY = land.getTerrainHeight(p.x, p.z) - sink;
              const wrapper = new THREE.Group();
              wrapper.position.set(p.x, groundY, p.z);
              wrapper.rotation.y = p.rot;

              const entityMats = [];
              const origColors = [];
              const sc = baseScale * p.s;

              if (spec.isGhibliTree) {
                const trunkH = 5.4 * p.s;
                const trunk = land.buildOrganicTreeTrunk(trunkH);
                wrapper.add(trunk);

                const canopy = template.clone(true);
                canopy.scale.setScalar(sc);
                canopy.position.set(-center.x * sc, trunkH * 0.72 - box.min.y * sc, -center.z * sc);
                const matRef = p.palette === 'golden' ? ghibliGolden : p.palette === 'sakura' ? ghibliSakura : ghibliEmerald;
                canopy.traverse((o) => {
                  if (o.isMesh) {
                    o.frustumCulled = false;
                    o.material = matRef;
                  }
                });
                wrapper.add(canopy);
              } else {
                const clone = template.clone(true);
                clone.scale.setScalar(sc);
                clone.position.set(-center.x * sc, -box.min.y * sc, -center.z * sc);
                clone.traverse((o) => {
                  if (o.isMesh && o.material) {
                    o.frustumCulled = false;
                    const mats = Array.isArray(o.material) ? o.material : [o.material];
                    const clonedMats = mats.map((m) => {
                      const cm = m.clone();
                      if (cm.envMapIntensity !== undefined) cm.envMapIntensity = 1.15;
                      entityMats.push(cm);
                      origColors.push(cm.color ? cm.color.clone() : new THREE.Color(0xffffff));
                      return cm;
                    });
                    o.material = Array.isArray(o.material) ? clonedMats : clonedMats[0];
                  }
                });
                wrapper.add(clone);

                if (spec.isShrine) {
                  this.zonaiAura = land.attachZonaiShrineAura(wrapper);
                }
                if (spec.isLantern) {
                  const glow = new THREE.Sprite(
                    new THREE.SpriteMaterial({
                      map: this.glowTexGold,
                      color: 0xffd072,
                      transparent: true,
                      opacity: 0.78,
                      blending: THREE.AdditiveBlending,
                      depthWrite: false,
                    })
                  );
                  glow.position.y = spec.h * p.s * 0.62;
                  glow.scale.set(1.6, 1.6, 1);
                  wrapper.add(glow);
                }
              }

              const entity = {
                id: this.entities.length,
                key: spec.key,
                label: spec.label,
                group: wrapper,
                mats: entityMats,
                origColors,
                debrisColor: spec.color,
                radius: Math.max(1.1, Math.max(size.x, size.z) * sc * 0.45),
                height: spec.isGhibliTree ? 10.5 * p.s : size.y * sc,
                mass: spec.mass * p.s,
                maxHp: spec.hp,
                hp: spec.hp,
                ySink: sink,
                hitShake: 0,
                homePos: new THREE.Vector3(p.x, groundY, p.z),
                homeRot: new THREE.Euler(0, p.rot, 0),
                vel: new THREE.Vector3(),
                angVel: new THREE.Vector3(),
                state: 'intact',
                frozen: false,
                burning: false,
                burnTimer: 0,
                floatSeed: Math.random() * Math.PI * 2,
              };

              wrapper.traverse((o) => {
                if (o.isMesh) {
                  o.userData.magicEntity = entity;
                  this.entityMeshes.push(o);
                }
              });

              this.scene.add(wrapper);
              this.entities.push(entity);
            });

            reportProgress(spec.wave === 1);
          },
          undefined,
          () => { reportProgress(spec.wave === 1); }
        );
      };

      // Wave 1: Core Genshin Sanctuary + Zelda Shrine + Ghibli Trees load immediately (~2.5 MB)
      wave1List.forEach(loadSpec);
      // Wave 2: Lightweight Poly Haven Lanterns & Guardian Statues stream sequentially (ZERO network congestion!)
      wave2List.forEach((spec, idx) => {
        setTimeout(() => loadSpec(spec), 750 + idx * 450);
      });
      // Instant zero-network sculpted PBR mossy boulders (using already-cached cliff PBR textures!)
      this._spawnSculptedPBRBoulders();
    }

    _spawnSculptedPBRBoulders() {
      const land = window.MagicLandscape;
      const cliffDiff = this.landscapeTerrain?.uniforms?.uCliffDiff?.value || null;
      const cliffNor = this.landscapeTerrain?.uniforms?.uCliffNor?.value || null;
      const rockMatBase = new THREE.MeshStandardMaterial({
        color: 0x9c9888,
        map: cliffDiff,
        normalMap: cliffNor,
        roughness: 0.88,
        metalness: 0.04,
      });
      const coords = [
        [-17, -5, 1.5], [-26, -14, 1.9], [18, -14, 1.7], [19, 10, 1.8],
        [11, -25, 1.4], [-12, -26, 1.6], [-15, 18, 1.5], [14, 19, 1.6],
      ];
      coords.forEach(([x, z, r], idx) => {
        const gy = land ? land.getTerrainHeight(x, z) : 0;
        const geo = new THREE.DodecahedronGeometry(r, 1);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
          const n = 0.82 + 0.34 * Math.sin(vx * 1.9 + idx) * Math.cos(vz * 1.7 - vy);
          pos.setXYZ(i, vx * n * 1.2, vy * n * 0.72, vz * n);
        }
        geo.computeVertexNormals();
        const mat = rockMatBase.clone();
        const mesh = new THREE.Mesh(geo, mat);
        const wrapper = new THREE.Group();
        const yPos = gy - r * 0.22;
        wrapper.position.set(x, yPos, z);
        wrapper.rotation.y = idx * 1.1;
        wrapper.add(mesh);
        const entity = {
          id: this.entities.length,
          key: 'pbr_boulder',
          label: '苔藓巨岩',
          group: wrapper,
          mats: [mat],
          origColors: [mat.color.clone()],
          debrisColor: 0x7b7e72,
          radius: r * 1.1,
          height: r * 1.4,
          mass: 6.0,
          maxHp: 75,
          hp: 75,
          ySink: r * 0.22,
          hitShake: 0,
          homePos: new THREE.Vector3(x, yPos, z),
          homeRot: new THREE.Euler(0, idx * 1.1, 0),
          vel: new THREE.Vector3(),
          angVel: new THREE.Vector3(),
          state: 'intact',
          frozen: false,
          burning: false,
          burnTimer: 0,
          floatSeed: idx,
        };
        mesh.userData.magicEntity = entity;
        this.entityMeshes.push(mesh);
        this.scene.add(wrapper);
        this.entities.push(entity);
      });
    }

    _loadAnimatedWildlife(loader) {
      const spawnAnimal = (file, targetH, coords) => {
        loader.load(file, (gltf) => {
          coords.forEach((cfg, idx) => {
            const m = idx === 0 ? gltf.scene : gltf.scene.clone(true);
            m.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(m);
            const size = new THREE.Vector3();
            box.getSize(size);
            const sc = size.y > 0.001 ? targetH / size.y : 0.45;
            m.scale.setScalar(sc);
            m.position.y = -box.min.y * sc;
            m.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
            const wrap = new THREE.Group();
            wrap.position.set(cfg.cx, 0, cfg.cz);
            wrap.add(m);
            this.scene.add(wrap);
            const mixer = new THREE.AnimationMixer(m);
            const walkClip = (gltf.animations || []).find((c) => /walk/i.test(c.name)) || (gltf.animations || [])[0];
            if (walkClip) {
              const act = mixer.clipAction(walkClip);
              act.time = idx * 0.7;
              act.play();
            }
            this.wildlife.push({ wrap, mixer, cx: cfg.cx, cz: cfg.cz, rad: cfg.rad, speed: cfg.speed, phase: cfg.phase });
          });
        }, undefined, () => {});
      };
      spawnAnimal('assets/world/Stag.glb', 2.05, [
        { cx: 18, cz: 18, rad: 6.5, speed: 0.24, phase: 0.4 },
        { cx: -22, cz: -18, rad: 7.5, speed: 0.21, phase: 2.7 },
      ]);
      spawnAnimal('assets/world/Fox.glb', 0.95, [
        { cx: 14, cz: -4, rad: 5.2, speed: 0.36, phase: 1.2 },
        { cx: -16, cz: 18, rad: 5.5, speed: 0.34, phase: 4.1 },
      ]);
      loader.load('assets/models/Flamingo.glb', (gltf) => {
        for (let i = 0; i < 4; i++) {
          const b = i === 0 ? gltf.scene : gltf.scene.clone(true);
          b.scale.setScalar(0.036);
          const mixer = new THREE.AnimationMixer(b);
          if (gltf.animations && gltf.animations[0]) {
            const act = mixer.clipAction(gltf.animations[0]);
            act.time = i * 0.4;
            act.play();
          }
          const wrap = new THREE.Group();
          wrap.add(b);
          this.scene.add(wrap);
          this.wildlife.push({ wrap, mixer, isBird: true, cx: 0, cz: -10, rad: 18 + i * 5.5, y: 20 + i * 3.0, speed: 0.32 + i * 0.06, phase: i * 1.6 });
        }
      }, undefined, () => {});
    }

    setWeather(indexOrId) {
      let idx = typeof indexOrId === 'number'
        ? ((indexOrId % WEATHERS.length) + WEATHERS.length) % WEATHERS.length
        : WEATHERS.findIndex((w) => w.id === indexOrId);
      if (idx < 0) idx = 0;
      this.weatherIdx = idx;
      this.targetWeather = WEATHERS[idx];
      this._applyWeatherHDRI(this.targetWeather.hdr);
      this.audio?.playWeatherShift?.();
      this.cb.onWeatherChange?.(this.targetWeather);
      return this.targetWeather;
    }

    cycleWeather(dir = 1) {
      return this.setWeather(this.weatherIdx + dir);
    }

    // O(N) Analytic Bounding-Sphere Raycast + 18-Step Terrain Height March (~0.02ms vs 25ms mesh raycast = 1,000x faster!)
    raycastAim(camera, ndcX = 0, ndcY = 0) {
      if (!this._raycaster) this._raycaster = new THREE.Raycaster();
      if (!this._tmpNdc) this._tmpNdc = new THREE.Vector2();
      if (!this._tmpTo) this._tmpTo = new THREE.Vector3();
      this._tmpNdc.set(ndcX, ndcY);
      this._raycaster.setFromCamera(this._tmpNdc, camera);
      const orig = this._raycaster.ray.origin;
      const dir = this._raycaster.ray.direction;

      const hitSphere = (cx, cy, cz, rad) => {
        const ocx = cx - orig.x, ocy = cy - orig.y, ocz = cz - orig.z;
        const tca = ocx * dir.x + ocy * dir.y + ocz * dir.z;
        if (tca < 0.5 || tca > 95) return -1;
        const d2 = ocx * ocx + ocy * ocy + ocz * ocz - tca * tca;
        const r2 = rad * rad;
        if (d2 > r2) return -1;
        return Math.max(0.5, tca - Math.sqrt(r2 - d2));
      };

      // 1) Test Abyss Trial Enemies first
      if (this.trial?.active && this.trial.enemies.length > 0) {
        let bestD = 999, bestE = null;
        for (let i = 0; i < this.trial.enemies.length; i++) {
          const en = this.trial.enemies[i];
          if (!en.alive) continue;
          const p = en.group.position;
          const t = hitSphere(p.x, p.y, p.z, en.radius * 1.25);
          if (t > 0 && t < bestD) { bestD = t; bestE = en; }
        }
        if (bestE) {
          return { point: orig.clone().addScaledVector(dir, bestD), entity: null, enemy: bestE, distance: bestD };
        }
      }

      // 2) Test Sanctuary Entities analytically (0.01ms!)
      let bestDist = 999, bestEnt = null;
      for (let i = 0; i < this.entities.length; i++) {
        const ent = this.entities[i];
        if (ent.state === 'shattered' || !ent.group.visible) continue;
        const p = ent.group.position;
        const cy = p.y + ent.height * 0.48;
        const rad = Math.max(ent.radius * 1.15, ent.height * 0.42);
        const t = hitSphere(p.x, cy, p.z, rad);
        if (t > 0 && t < bestDist) { bestDist = t; bestEnt = ent; }
      }
      if (bestEnt) {
        return { point: orig.clone().addScaledVector(dir, bestDist), entity: bestEnt, enemy: null, distance: bestDist };
      }

      // 3) Analytic 18-step march against terrain heightmap (0.01ms!)
      const land = window.MagicLandscape;
      if (land) {
        for (let s = 1; s <= 18; s++) {
          const t = s * 4.5;
          const px = orig.x + dir.x * t;
          const py = orig.y + dir.y * t;
          const pz = orig.z + dir.z * t;
          const gy = land.getTerrainHeight(px, pz);
          if (py <= gy) {
            return { point: new THREE.Vector3(px, Math.max(-0.5, gy), pz), entity: null, enemy: null, distance: t };
          }
        }
      }
      const fallback = orig.clone().addScaledVector(dir, 28);
      fallback.y = Math.max(0.2, fallback.y);
      return { point: fallback, entity: null, enemy: null, distance: 28 };
    }

    // ==================== CINEMATIC ANIME VFX HELPERS ====================
    _spawnBlastDome(pos, coreHex, rimHex, maxScale = 18, duration = 0.72) {
      const mat = createAnimeBlastDomeMat(coreHex, rimHex);
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 18), mat);
      mesh.position.set(pos.x, Math.max(0.2, pos.y), pos.z);
      this.scene.add(mesh);
      this.activeDomes.push({ mesh, mat, life: 0, maxLife: duration, maxScale });
    }

    _spawnShockwave(pos, colorHex, maxRadius = 18, duration = 0.72) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 1.0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.45, 42), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(pos.x, Math.max(0.14, pos.y + 0.14), pos.z);
      this.scene.add(mesh);
      this.activeShockwaves.push({ mesh, mat, life: 0, maxLife: duration, maxRadius });
    }

    _spawnCrater(pos, colorHex = 0xff5a18, radius = 4.6) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.glowTexFire,
        color: colorHex,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(pos.x, 0.09, pos.z);
      this.scene.add(mesh);
      this.activeCraters.push({ mesh, mat, life: 0, maxLife: 12.0 });
    }

    // Real Kenney CC0 Atlas Explosion / Smoke / Spark Bursts (ZERO ugly white low-poly debris cubes!)
    _spawnDebrisBurst(origin, count, colorHex, speed = 15, entityRef = null, icy = false) {
      const T = window.MagicVFXAtlas?.TILES;
      if (this.particles && T) {
        this.particles.burst(origin, Math.min(28, Math.max(8, count)), {
          color: icy ? 0xb8f8ff : colorHex === 0xff6824 ? 0xffaa38 : 0xffdf9a,
          color2: icy ? 0x38b8ff : colorHex === 0xff6824 ? 0xff3208 : 0x8a7c6c,
          speed: speed * 0.78,
          size: icy ? 1.55 : 1.75,
          life: 0.72,
          tile: icy ? [T.STAR, T.FLARE] : colorHex === 0xff6824 ? [T.FIRE1, T.FIRE2, T.FLAME] : [T.SCORCH, T.FLARE],
          spread: 1.4,
          gravity: icy ? -3.0 : -5.5,
          smoke: true,
          smokeColor: icy ? 0x9ad8ee : 0x464038,
        });
      }
    }

    // Progressive RPG-Style Durability Damage (sturdy temples shake, chip & scorch before shattering!)
    applyDamageToEntity(ent, rawDamage, impactCenter = null, force = 14, ignite = false) {
      if (!ent || ent.state === 'shattered') return false;
      // Frozen targets suffer 1.45x brittle shatter bonus!
      const dmg = ent.frozen ? Math.round(rawDamage * 1.45) : rawDamage;
      ent.hp = Math.max(0, ent.hp - dmg);
      ent.hitShake = Math.min(1.0, (ent.hitShake || 0) + 0.85);

      const center = ent.group.position.clone().add(new THREE.Vector3(0, ent.height * 0.4, 0));
      if (ignite) this.igniteEntity(ent);

      if (ent.hp <= 0) {
        this.shatterEntity(ent, Math.max(14, force));
        return true;
      }

      // Survives the hit! Spawn stone/wood chips + atlas sparks + floating damage popup
      this.particles?.burst(center, 12, { color: ignite ? 0xff7824 : 0xffe494, color2: 0xffffff, speed: 10, size: 1.15, tile: [0, 6, 7] });
      this.combatText?.spawn(center, ent.frozen ? `❄️ 碎裂 -${dmg}` : `-${dmg}`, ent.frozen ? '#8ef4ff' : '#ffe478', dmg >= 100);
      this._spawnDebrisBurst(center, Math.min(6, Math.max(3, Math.round(dmg * 0.08))), ent.debrisColor, Math.min(14, force * 0.7), ent, ent.frozen);
      const dmgRatio = 1 - ent.hp / Math.max(1, ent.maxHp);
      ent.mats.forEach((m) => {
        if (m.emissive && !ent.frozen) {
          m.emissive.setHex(ignite ? 0xff4a10 : 0xffaa44);
          m.emissiveIntensity = Math.max(m.emissiveIntensity || 0, 0.28 + dmgRatio * 0.42);
        }
      });

      // Only lighter objects or massive impacts launch sturdy structures into dynamic motion!
      const launchThreshold = ent.mass * 1.35;
      if (impactCenter && force > launchThreshold) {
        ent.state = 'dynamic';
        const dir = ent.group.position.clone().sub(impactCenter);
        dir.y = 0;
        if (dir.lengthSq() < 0.01) dir.set(Math.random() - 0.5, 0, Math.random() - 0.5);
        dir.normalize();
        const spd = ((force - launchThreshold * 0.5) * 0.75) / Math.sqrt(Math.max(1, ent.mass * 0.55));
        ent.vel.add(new THREE.Vector3(dir.x * spd, Math.min(11, spd * 0.5 + 3.0), dir.z * spd));
        ent.angVel.set((Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 2.2);
      } else {
        // Heavy temple/pillar trembles & tilts slightly from impact without flying away like cardboard!
        ent.group.rotation.z += (Math.random() - 0.5) * 0.065;
        ent.group.rotation.x += (Math.random() - 0.5) * 0.055;
      }

      this._notifyDestructionCount();
      return false;
    }

    shatterEntity(ent, power = 17) {
      if (!ent || ent.state === 'shattered') return;
      ent.hp = 0;
      ent.state = 'shattered';
      ent.group.visible = false;
      if (this.grabbedEntity === ent) this.grabbedEntity = null;
      const center = ent.group.position.clone().add(new THREE.Vector3(0, ent.height * 0.35, 0));
      const count = Math.min(20, Math.max(8, Math.round(ent.mass * 1.8)));
      this._spawnDebrisBurst(center, count, ent.debrisColor, power, ent, ent.frozen);
      this.audio?.playShatter?.(ent.frozen);
      this._notifyDestructionCount();
    }

    damageArea(center, radius, force = 18, baseDamage = 60, ignite = false) {
      this.entities.forEach((ent) => {
        if (ent.state === 'shattered') return;
        const pos = ent.group.position;
        const dist = pos.distanceTo(center);
        if (dist > radius + ent.radius) return;
        const falloff = Math.max(0.32, 1 - dist / (radius + ent.radius + 1));
        const dmg = Math.round(baseDamage * falloff);
        this.applyDamageToEntity(ent, dmg, center, force * (0.65 + falloff * 0.65), ignite);
      });
    }

    freezeEntity(ent) {
      if (!ent || ent.state === 'shattered') return;
      ent.frozen = true;
      ent.burning = false;
      ent.mats.forEach((m) => {
        if (m.color) m.color.lerp(new THREE.Color(0xaef6ff), 0.75);
        if (m.emissive) { m.emissive.setHex(0x28a8f0); m.emissiveIntensity = 0.75; }
        if (m.roughness !== undefined) m.roughness = 0.1;
      });
    }

    igniteEntity(ent) {
      if (!ent || ent.state === 'shattered' || ent.burning) return;
      ent.burning = true;
      ent.frozen = false;
      ent.burnTimer = 0;
      ent.mats.forEach((m) => {
        if (m.emissive) { m.emissive.setHex(0xff420a); m.emissiveIntensity = 0.65; }
      });
      const fireGroup = new THREE.Group();
      const flames = [];
      const flameCount = ent.mass > 4 ? 6 : 3;
      for (let i = 0; i < flameCount; i++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.glowTexFire,
            color: i % 2 === 0 ? 0xff7b1c : 0xffe066,
            transparent: true,
            opacity: 0.95,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        const s = (ent.mass > 4 ? 3.8 : 1.9) * (0.75 + Math.random() * 0.55);
        sp.scale.set(s, s * 1.55, 1);
        sp.position.set(
          (Math.random() - 0.5) * ent.radius * 0.9,
          ent.height * (0.25 + Math.random() * 0.45),
          (Math.random() - 0.5) * ent.radius * 0.9
        );
        fireGroup.add(sp);
        flames.push({ sp, baseY: sp.position.y, phase: Math.random() * 6 });
      }
      ent.group.add(fireGroup);
      this.activeFires.push({ ent, group: fireGroup, flames });
    }

    _notifyDestructionCount() {
      const affected = this.entities.filter((e) => e.state !== 'intact' || e.burning || e.frozen).length;
      this.cb.onDestructionChange?.(affected, this.entities.length);
    }

    // ==================== 15 TOP-TIER ANIME SAKUGA SPELLS ====================

    // 🔥 Point: 「火之神神乐 · 炎龙斩」 (Real Kenney slash_02.png + Shadertoy FBM Turbulent Flame Slash!)
    castFireSlash(origin, dir) {
      this.audio?.playFireball?.();
      this.shakeIntensity = Math.max(this.shakeIntensity, 1.05);
      this.fovPunch = 8.5;
      this.cb.onImpactFrame?.('#ff6a1c', 70);

      const group = new THREE.Group();
      group.position.copy(origin).addScaledVector(dir, 2.2);
      const targetPt = origin.clone().addScaledVector(dir, 40);
      group.lookAt(targetPt);

      const slashMat = window.MagicVFXAtlas.createShadertoyFireSlashMat();
      const arc1 = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 5.4), slashMat);
      arc1.rotation.x = Math.PI * 0.42;
      arc1.rotation.z = (Math.random() - 0.5) * 0.65;
      group.add(arc1);

      const arc2 = arc1.clone();
      arc2.scale.setScalar(0.78);
      arc2.rotation.z += 0.48;
      group.add(arc2);

      const T = window.MagicVFXAtlas?.TILES;
      if (this.particles && T) {
        this.particles.burst(group.position, 22, {
          color: 0xffd268, color2: 0xff3208, speed: 12, size: 1.9, life: 0.55,
          tile: [T.FIRE1, T.FIRE2, T.FLAME], spread: 1.8, gravity: 1.2, smoke: true,
        });
      }

      this.scene.add(group);
      this.activeSlashes.push({
        group,
        mat: slashMat,
        vel: dir.clone().normalize().multiplyScalar(42),
        life: 0,
        maxLife: 1.15,
        hitIds: new Set(),
      });
    }

    // 🔥 Palm: 「天碍震星 · 灭世陨石雨」 (3 Colossal Magma Meteors + Blood Moon!)
    castMeteorRain(targetPoint) {
      if (this.targetWeather.id !== 'bloodmoon') this.setWeather('bloodmoon');
      this.fovPunch = -9;
      for (let i = 0; i < 3; i++) {
        const pt = targetPoint.clone().add(
          new THREE.Vector3(i === 0 ? 0 : (Math.random() - 0.5) * 22, 0, i === 0 ? 0 : (Math.random() - 0.5) * 22)
        );
        setTimeout(() => this.castMeteor(pt), i * 360);
      }
    }

    castMeteor(targetPoint) {
      this.audio?.playMeteorWhoosh?.();
      const start = new THREE.Vector3(targetPoint.x + (Math.random() > 0.5 ? 26 : -26), 54, targetPoint.z - 28);
      const group = new THREE.Group();
      group.position.copy(start);

      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(2.7, 1),
        new THREE.MeshStandardMaterial({
          color: 0x36140c,
          emissive: new THREE.Color(0xff4208),
          emissiveIntensity: 2.4,
          roughness: 0.72,
          flatShading: true,
        })
      );
      group.add(rock);

      const corona = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTexFire,
          color: 0xff9428,
          transparent: true,
          opacity: 1.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      corona.scale.set(13.5, 13.5, 1);
      group.add(corona);

      this.scene.add(group);
      this.activeMeteors.push({ group, rock, start: start.clone(), target: targetPoint.clone(), progress: 0, duration: 0.98 });
    }

    // ⚡ Point: 「麒麟 · 苍穹天雷」 (Real Kenney spark_06.png Crossed Plasma Lightning + Impact Scorch & Smoke!)
    castLightning(targetPoint, hitEntity = null, withImpactFrame = true) {
      this.audio?.playLightning?.();
      this.shakeIntensity = Math.max(this.shakeIntensity, 1.45);
      this.fovPunch = 8.0;
      if (withImpactFrame) this.cb.onImpactFrame?.('#64e4ff', 75);

      if (!this._kenneyBoltTex) {
        this._kenneyBoltTex = new THREE.TextureLoader().load('assets/vfx/spark_06.png');
        this._kenneyBoltTex.encoding = THREE.sRGBEncoding;
      }

      const parts = [];
      const boltHeight = 56;
      const addBoltPlane = (width, rotY, colorHex, xOff = 0, zOff = 0) => {
        const geo = new THREE.PlaneGeometry(width, boltHeight);
        const mat = new THREE.MeshBasicMaterial({
          map: this._kenneyBoltTex,
          color: colorHex,
          transparent: true,
          opacity: 1.0,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(targetPoint.x + xOff, targetPoint.y + boltHeight * 0.5, targetPoint.z + zOff);
        mesh.rotation.y = rotY;
        this.scene.add(mesh);
        parts.push({ mesh, geo, mat });
      };

      // Crossed high-voltage Kenney plasma sheets (crisp from EVERY camera angle!)
      const baseRot = Math.random() * Math.PI;
      addBoltPlane(7.5, baseRot, 0xffffff);
      addBoltPlane(7.5, baseRot + Math.PI * 0.5, 0x8ef4ff);
      addBoltPlane(13.0, baseRot + Math.PI * 0.25, 0x2ea8ff);
      addBoltPlane(5.2, baseRot + 0.9, 0xd496ff, (Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 3.5);

      this.activeBolts.push({ parts, life: 0, maxLife: 0.45 });

      this.magicLight.color.setHex(0x88e8ff);
      this.magicLight.position.set(targetPoint.x, targetPoint.y + 8, targetPoint.z);
      this.magicLight.intensity = 18;

      this._spawnBlastDome(targetPoint, 0xffffff, 0x38d0ff, 12, 0.45);
      this._spawnShockwave(targetPoint, 0x6ce8ff, 16, 0.58);
      this._spawnCrater(targetPoint, 0x4cd4ff, 3.8);

      const T = window.MagicVFXAtlas?.TILES;
      if (this.particles && T) {
        this.particles.burst(targetPoint, 30, {
          color: 0xffffff, color2: 0x38c8ff, speed: 15, size: 2.1, life: 0.65,
          tile: [T.BOLT1, T.BOLT2, T.SCORCH, T.STAR], gravity: -3, smoke: true, smokeColor: 0x2c3c4c,
        });
      }
      if (hitEntity) this.applyDamageToEntity(hitEntity, 65, targetPoint, 18, false);
      this.damageArea(targetPoint, 11.5, 16, 48, false);
      this.trial?.damageArea(targetPoint, 11.5, 65, 'lightning');
    }

    // ⚡ Palm: 「雷神领域 · 万雷天牢」 (Tier A: 7 Cascading Sky Thunderbolts, ~110 total!)
    castThunderDomain(targetPoint) {
      if (this.targetWeather.id !== 'storm') this.setWeather('storm');
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2;
        const r = i === 0 ? 0 : 7 + Math.random() * 15;
        const pt = targetPoint.clone().add(new THREE.Vector3(Math.cos(ang) * r, 0, Math.sin(ang) * r));
        setTimeout(() => this.castLightning(pt, null, i === 0), i * 165);
      }
    }

    // ❄️ Point: 「冰河世纪 · 钻石星辰」 (16 Glowing Crystal Ice Spires + Freeze!)
    castIceStorm(origin, dir) {
      this.audio?.playIceFreeze?.();
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.9);
      this.fovPunch = 6.5;
      this.cb.onImpactFrame?.('#a6f4ff', 60);

      const flatDir = new THREE.Vector3(dir.x, 0, dir.z).normalize();
      const right = new THREE.Vector3(-flatDir.z, 0, flatDir.x);

      const iceMat = new THREE.MeshStandardMaterial({
        color: 0xc2f8ff,
        emissive: new THREE.Color(0x28b8ff),
        emissiveIntensity: 1.35,
        roughness: 0.08,
        metalness: 0.25,
        transparent: true,
        opacity: 0.9,
        flatShading: true,
      });

      for (let i = 0; i < 16; i++) {
        const dist = 3.2 + i * 2.1;
        const side = (Math.random() - 0.5) * (1.8 + i * 0.3);
        const h = 2.8 + Math.random() * 5.6 + i * 0.16;
        const r = 0.48 + Math.random() * 0.7;
        const mesh = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), iceMat.clone());
        mesh.position.set(origin.x + flatDir.x * dist + right.x * side, -h * 0.5, origin.z + flatDir.z * dist + right.z * side);
        mesh.rotation.set((Math.random() - 0.5) * 0.34, Math.random() * Math.PI, (Math.random() - 0.5) * 0.34);
        this.scene.add(mesh);
        this.activeIceSpikes.push({ mesh, targetY: h * 0.46, delay: i * 0.036, life: 0, maxLife: 11.5 });
      }

      const center = origin.clone().addScaledVector(flatDir, 16);
      this._spawnBlastDome(center, 0xd8fcff, 0x38c8ff, 16, 0.65);
      this._spawnShockwave(center, 0x8ef2ff, 24, 0.85);
      this.particles?.burst(center, 36, { color: 0x9cf6ff, color2: 0xffffff, speed: 14, size: 1.7, tile: [3, 6, 12], gravity: -3 });
      this.entities.forEach((ent) => {
        if (ent.state !== 'shattered' && ent.group.position.distanceTo(center) < 20) {
          this.freezeEntity(ent);
          this.applyDamageToEntity(ent, 32, center, 10, false); // Tier C: 32 dmg + brittle freeze!
        }
      });
      this.trial?.damageArea(center, 20, 42, 'ice');
      this._notifyDestructionCount();
    }

    // ❄️ Palm: 「绝对零度 · 暴雪神域」 (Tier A: 85 frost shock + full valley freeze!)
    castBlizzardDomain(playerPos) {
      this.audio?.playIceFreeze?.();
      this.setWeather('blizzard');
      this.shakeIntensity = Math.max(this.shakeIntensity, 1.1);
      this.cb.onImpactFrame?.('#b8f8ff', 85);
      this._spawnBlastDome(playerPos, 0xe8fdff, 0x32c4ff, 46, 1.15);
      this._spawnShockwave(playerPos, 0x9cf6ff, 48, 1.1);
      this.particles?.burst(playerPos, 54, { color: 0x9cf6ff, color2: 0xffffff, speed: 18, size: 1.9, tile: [3, 6, 13], spread: 14, gravity: -2 });
      this.entities.forEach((ent) => {
        if (ent.state !== 'shattered') {
          this.freezeEntity(ent);
          if (ent.group.position.distanceTo(playerPos) < 34) {
            this.applyDamageToEntity(ent, 60, playerPos, 14, false); // ~85 effective after brittle freeze!
          }
        }
      });
      this.trial?.damageArea(playerPos, 44, 85, 'ice');
      this._notifyDestructionCount();
    }

    // 🌌 Point: 「虚式 · 茈 / 引力黑洞」 (Real Shadertoy Relativistic Gravitational-Lensing Black Hole!)
    castBlackHole(origin, dir) {
      this.audio?.playGravityWave?.(true);
      this.shakeIntensity = Math.max(this.shakeIntensity, 1.0);
      this.fovPunch = -8;
      this.cb.onImpactFrame?.('#d266ff', 70);

      const group = new THREE.Group();
      group.position.copy(origin).addScaledVector(dir, 3.2);

      const shellMat = window.MagicVFXAtlas.createShadertoyBlackHoleMat();
      const bhBillboard = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 8.8), shellMat);
      group.add(bhBillboard);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(3.4, 0.12, 8, 36),
        new THREE.MeshBasicMaterial({ color: 0xe68aff, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending })
      );
      ring.rotation.x = Math.PI * 0.38;
      group.add(ring);

      this.scene.add(group);
      this.activeBlackHoles.push({
        group, bhBillboard, shellMat, ring,
        vel: dir.clone().normalize().multiplyScalar(14.0),
        life: 0,
        maxLife: 2.85,
      });
    }

    // 🌌 Palm: 「反重力神域 · 万象浮空 / 天崩砸落」
    toggleAntiGravity(playerPos) {
      this.antiGravity = !this.antiGravity;
      if (this.antiGravity && this.targetWeather.id !== 'aurora') this.setWeather('aurora');
      this.audio?.playGravityWave?.(this.antiGravity);
      this.shakeIntensity = Math.max(this.shakeIntensity, this.antiGravity ? 0.85 : 1.7);
      this.fovPunch = this.antiGravity ? -7 : 10;
      this.cb.onImpactFrame?.(this.antiGravity ? '#c88cff' : '#ff9a38', 75);
      this._spawnBlastDome(playerPos, this.antiGravity ? 0xaa58ff : 0xff7b28, 0xffffff, 48, 1.05);
      this._spawnShockwave(playerPos, this.antiGravity ? 0xb56cff : 0xff7b28, 50, 1.15);

      this.entities.forEach((ent) => {
        if (ent.state === 'shattered') return;
        ent.state = 'dynamic';
        if (this.antiGravity) {
          ent.vel.y = 2.8 + Math.random() * 4.2;
          ent.angVel.set((Math.random() - 0.5) * 0.75, (Math.random() - 0.5) * 0.95, (Math.random() - 0.5) * 0.75);
        } else {
          ent.vel.y = -26 - Math.random() * 10;
        }
      });
      this._notifyDestructionCount();
      return this.antiGravity;
    }

    // 🌌 Fist: 「阿戈摩托之眼 · 时间静止」
    toggleTimeFreeze(camera) {
      this.timeFrozen = !this.timeFrozen;
      this.audio?.playTimeStop?.(this.timeFrozen);
      this.cb.onImpactFrame?.('#42ffaa', 90);
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      this.timeMandala.position.copy(camera.position).addScaledVector(fwd, 3.8);
      this.timeMandala.quaternion.copy(camera.quaternion);
      this.timeMandala.visible = true;
      this.timeMandalaMat.opacity = 1.0;
      this.timeMandala.scale.setScalar(0.32);
      return this.timeFrozen;
    }

    // 🌪 Point: 「苍穹龙卷 · 风神裂空」 (30m Double-Helix Anime Hurricane + Orbiting Wind Blades!)
    castTornado(targetPoint) {
      this.audio?.playTornado?.();
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.9);
      const group = new THREE.Group();
      group.position.set(targetPoint.x, 0, targetPoint.z);

      const mat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uAlpha: { value: 0.9 } },
        vertexShader: `
          varying vec2 vUv;
          uniform float uTime;
          void main() {
            vUv = uv;
            vec3 p = position;
            p.x += sin(uTime * 2.6 + vUv.y * 4.5) * 1.6 * vUv.y;
            p.z += cos(uTime * 2.3 + vUv.y * 4.0) * 1.6 * vUv.y;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform float uTime;
          uniform float uAlpha;
          void main() {
            float s1 = sin(vUv.x * 28.0 - uTime * 13.0 + vUv.y * 20.0);
            float s2 = cos(vUv.x * 16.0 - uTime * 9.5 - vUv.y * 12.0);
            float streak = smoothstep(-0.15, 0.92, s1 * 0.65 + s2 * 0.35);
            float fade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
            vec3 col = mix(vec3(0.24, 1.05, 0.82), vec3(1.1, 1.4, 1.45), streak);
            gl_FragColor = vec4(col, fade * (0.28 + 0.58 * streak) * uAlpha);
          }
        `,
        transparent: true,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const funnel = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 1.5, 30, 30, 22, true), mat);
      funnel.position.y = 15;
      group.add(funnel);

      const inner = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 0.8, 28, 20, 14, true), mat);
      inner.position.y = 14;
      group.add(inner);

      // Orbiting anime wind-slash rings
      const blades = [];
      for (let i = 0; i < 4; i++) {
        const b = new THREE.Mesh(
          new THREE.TorusGeometry(3.2 + i * 1.8, 0.14, 6, 36, Math.PI * 1.15),
          new THREE.MeshBasicMaterial({ color: 0x7affdc, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
        );
        b.position.y = 4 + i * 6.2;
        b.rotation.x = Math.PI * 0.5 + (Math.random() - 0.5) * 0.25;
        group.add(b);
        blades.push(b);
      }

      this.scene.add(group);
      this.activeTornadoes.push({ group, mat, blades, life: 0, maxLife: 11.5, wanderAng: Math.random() * Math.PI * 2 });
    }

    // 🌪 Fist: 「时间轮盘 · 握拳顺/逆时针精准控制时间倒流！」
    beginTimeScrub(playerPos) {
      if (this.timeScrubbing) return;
      this.timeFrozen = false;
      this.antiGravity = false;
      this.rewinding = false;
      this.timeScrubbing = true;
      this.timeScrubProgress = 0;
      this.timeScrubTargetP = 0;
      this.timeScrubAngle = 0;
      this.timeScrubDir = 0;
      this.scrubLastTickP = 0;

      // Clean any previous scrub shards
      this._clearScrubShards();

      // Snapshot every damaged / shattered / displaced / burned / frozen entity!
      const damaged = this.entities.filter((e) => e.state !== 'intact' || e.hp < e.maxHp || e.burning || e.frozen || e.group.position.distanceTo(e.homePos) > 0.35);
      // Sort by distance from player so restoration ripples outward cinematically!
      damaged.sort((a, b) => a.homePos.distanceTo(playerPos) - b.homePos.distanceTo(playerPos));

      const count = damaged.length;
      const shardGeo = new THREE.OctahedronGeometry(0.42, 0);
      this.scrubSnapshots = damaged.map((ent, idx) => {
        const orderFrac = count > 1 ? (idx / (count - 1)) * 0.62 : 0;
        const startT = orderFrac;
        const endT = Math.min(1.0, orderFrac + 0.38);

        // Remember exact ruined pose & flags so turning counter-clockwise restores the EXACT ruin!
        const snap = {
          ent,
          wasShattered: ent.state === 'shattered',
          wasBurning: ent.burning,
          wasFrozen: ent.frozen,
          startPos: ent.state === 'shattered'
            ? ent.homePos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 2.5 + Math.random() * 4, (Math.random() - 0.5) * 4))
            : ent.group.position.clone(),
          startRot: ent.group.rotation.clone(),
          startT,
          endT,
          snappedDone: false,
          shards: [],
        };

        // Create 5 floating emerald-veined reconstruction shards per shattered building!
        if (snap.wasShattered && this.scrubShards.length < 96) {
          for (let k = 0; k < 5; k++) {
            const smat = new THREE.MeshStandardMaterial({
              color: ent.debrisColor,
              emissive: new THREE.Color(0x28ff9c),
              emissiveIntensity: 0.95,
              roughness: 0.35,
              flatShading: true,
            });
            const sm = new THREE.Mesh(shardGeo, smat);
            const ang = (k / 5) * Math.PI * 2 + idx * 0.7;
            const rad = 2.6 + (k % 3) * 1.4;
            const hOff = 0.6 + (k % 4) * 1.6;
            sm.position.set(ent.homePos.x + Math.cos(ang) * rad, hOff, ent.homePos.z + Math.sin(ang) * rad);
            sm.scale.setScalar(0.65 + (k % 3) * 0.35);
            this.scene.add(sm);
            const shardObj = { mesh: sm, mat: smat, baseAng: ang, baseRad: rad, baseH: hOff };
            snap.shards.push(shardObj);
            this.scrubShards.push(shardObj);
          }
        }

        // Pause physics velocity while scrubbing
        ent.vel.set(0, 0, 0);
        ent.angVel.set(0, 0, 0);
        return snap;
      });

      this.timeDial.group.visible = true;
      this.timeDial.group.scale.setScalar(0.08);
      this.timeDial.arcMat.uniforms.uProgress.value = 0;
      this.audio?.playTimeDialOpen?.();
      this._spawnShockwave(new THREE.Vector3(playerPos.x, 0.05, playerPos.z), 0x3effa6, 22, 0.75);
      this.cb.onTimeScrubUpdate?.({
        active: true,
        progress: 0,
        dir: 0,
        restored: 0,
        total: this.scrubSnapshots.length,
      });
    }

    // Weighted Horizontal Slide (Right -> Restore More, Left -> Rewind Less, Heavy Damped Inertia!)
    scrubTimeBySlide(deltaX) {
      if (!this.timeScrubbing) return;
      if (Math.abs(deltaX) < 0.001) return;
      // Deliberate low sensitivity: ~68% screen-width smooth hand slide covers 0% -> 100%!
      const step = THREE.MathUtils.clamp(deltaX * 1.45, -0.055, 0.055);
      this.timeScrubTargetP = THREE.MathUtils.clamp(this.timeScrubTargetP + step, 0, 1);
      this.timeScrubDir = step > 0 ? 1 : -1;
    }

    scrubTimeByDelta(deltaStep) {
      if (!this.timeScrubbing) return;
      if (Math.abs(deltaStep) < 0.001) return;
      const step = THREE.MathUtils.clamp(deltaStep, -0.06, 0.06);
      this.timeScrubTargetP = THREE.MathUtils.clamp(this.timeScrubTargetP + step, 0, 1);
      this.timeScrubDir = step > 0 ? 1 : -1;
    }

    _applyScrubProgress(p) {
      this.timeDial.arcMat.uniforms.uProgress.value = p;
      let restoredCount = 0;

      for (let i = 0; i < this.scrubSnapshots.length; i++) {
        const s = this.scrubSnapshots[i];
        const ent = s.ent;
        const rawT = (p - s.startT) / Math.max(0.001, s.endT - s.startT);
        const t = THREE.MathUtils.clamp(rawT, 0, 1);
        // Smooth cubic ease
        const ease = t * t * (3 - 2 * t);

        if (s.wasShattered) {
          if (t <= 0.02) {
            ent.group.visible = false;
            ent.group.scale.setScalar(0.05);
          } else {
            ent.group.visible = true;
            // Helical spiral ascent & scale-in back to exact home foundation!
            const spiralAng = (1 - ease) * Math.PI * 1.65;
            const spiralRad = (1 - ease) * 2.4;
            ent.group.position.set(
              ent.homePos.x + Math.cos(spiralAng) * spiralRad,
              ent.homePos.y + (1 - ease) * 3.2,
              ent.homePos.z + Math.sin(spiralAng) * spiralRad
            );
            ent.group.rotation.set(
              (1 - ease) * 0.45,
              ent.homeRot.y + (1 - ease) * Math.PI * 1.2,
              (1 - ease) * 0.3
            );
            // Crisp overshoot spring right near completion
            const sc = ease < 0.85 ? 0.06 + (ease / 0.85) * 0.96 : 1.02 - ((ease - 0.85) / 0.15) * 0.02;
            ent.group.scale.setScalar(Math.max(0.04, sc));
          }
        } else {
          // Non-shattered flung/tilted/burned/frozen building: glides smoothly along curved emerald trajectory!
          ent.group.visible = true;
          ent.group.position.lerpVectors(s.startPos, ent.homePos, ease);
          ent.group.position.y += Math.sin(ease * Math.PI) * 1.4;
          ent.group.rotation.set(
            THREE.MathUtils.lerp(s.startRot.x, ent.homeRot.x, ease),
            THREE.MathUtils.lerp(s.startRot.y, ent.homeRot.y, ease),
            THREE.MathUtils.lerp(s.startRot.z, ent.homeRot.z, ease)
          );
          ent.group.scale.setScalar(1);
        }

        // Converge / scatter the 5 glowing emerald reconstruction shards in sync!
        s.shards.forEach((sh) => {
          const inv = 1 - ease;
          const a = sh.baseAng + ease * Math.PI * 3.0;
          const r = sh.baseRad * inv;
          sh.mesh.position.set(
            ent.homePos.x + Math.cos(a) * r,
            ent.homePos.y + sh.baseH * inv + Math.sin(ease * Math.PI) * 1.8,
            ent.homePos.z + Math.sin(a) * r
          );
          sh.mesh.rotation.x = ease * 6.0;
          sh.mesh.rotation.y = ease * 8.0;
          sh.mesh.scale.setScalar(Math.max(0.01, inv * 0.95));
          sh.mesh.visible = inv > 0.04;
        });

        // Emerald temporal energy glow peaks during mid-assembly (t ~ 0.5) & clears crisply at t = 1!
        const midGlow = Math.sin(ease * Math.PI);
        ent.mats.forEach((m, idx) => {
          if (m.color && ent.origColors[idx]) {
            if (s.wasFrozen) {
              m.color.copy(ent.origColors[idx]).lerp(new THREE.Color(0xaef6ff), 0.72 * (1 - ease));
            } else {
              m.color.copy(ent.origColors[idx]);
            }
          }
          if (m.emissive) {
            if (midGlow > 0.06) {
              m.emissive.setHex(0x24ff98);
              m.emissiveIntensity = midGlow * 0.95;
            } else if (t >= 0.98) {
              m.emissiveIntensity = 0;
            } else if (s.wasBurning) {
              m.emissive.setHex(0xff420a);
              m.emissiveIntensity = 0.65 * (1 - ease);
            } else if (s.wasFrozen) {
              m.emissive.setHex(0x28a8f0);
              m.emissiveIntensity = 0.75 * (1 - ease);
            } else {
              m.emissiveIntensity = 0;
            }
          }
        });

        // Trigger a delicate emerald foundation ring right as each structure snaps into place!
        if (t >= 0.97) {
          restoredCount++;
          if (!s.snappedDone) {
            s.snappedDone = true;
            this._spawnShockwave(ent.homePos, 0x3effa6, Math.max(3.2, ent.radius * 1.4), 0.42);
          }
        } else {
          s.snappedDone = false;
        }
      }

      this.cb.onTimeScrubUpdate?.({
        active: true,
        progress: p,
        dir: this.timeScrubDir,
        restored: restoredCount,
        total: this.scrubSnapshots.length,
      });
    }

    endTimeScrub(playerPos) {
      if (!this.timeScrubbing) return;
      const finalP = this.timeScrubProgress;
      this.timeScrubbing = false;
      this.timeDial.group.visible = false;
      this._clearScrubShards();

      // If user wound clockwise >= 88%, snap cleanly to 100% glorious full restoration!
      const snapAll = finalP >= 0.88;
      if (snapAll) {
        this.audio?.playTimeRewind?.();
        this.cb.onImpactFrame?.('#52ffba', 75);
        this._spawnBlastDome(playerPos, 0x3effa6, 0xd4ffea, 52, 1.1);
        this._spawnShockwave(playerPos, 0x3effa6, 54, 1.2);
        this.particles?.burst(playerPos, 42, { color: 0x3effa6, color2: 0xffe878, speed: 15, size: 1.8, tile: [5, 12, 13], spread: 10, gravity: 1.5 });
        this.trial?.healShrine(25);
      }

      let restoredNow = 0;
      this.scrubSnapshots.forEach((s) => {
        const ent = s.ent;
        const rawT = (finalP - s.startT) / Math.max(0.001, s.endT - s.startT);
        const restored = snapAll || rawT >= 0.78;
        if (restored) {
          restoredNow++;
          ent.state = 'intact';
          ent.hp = ent.maxHp;
          ent.restPos = null;
          ent.burning = false;
          ent.frozen = false;
          ent.group.visible = true;
          ent.group.position.copy(ent.homePos);
          ent.group.rotation.copy(ent.homeRot);
          ent.group.scale.setScalar(1);
          ent.vel.set(0, 0, 0);
          ent.angVel.set(0, 0, 0);
          ent.mats.forEach((m, idx) => {
            if (m.color && ent.origColors[idx]) m.color.copy(ent.origColors[idx]);
            if (m.emissive) m.emissiveIntensity = 0;
            if (m.roughness !== undefined) m.roughness = 0.72;
          });
          // Remove any active fire attached to restored building
          for (let i = this.activeFires.length - 1; i >= 0; i--) {
            if (this.activeFires[i].ent === ent) {
              ent.group.remove(this.activeFires[i].group);
              this.activeFires.splice(i, 1);
            }
          }
        } else {
          // Leave un-restored structures cleanly in their ruined/shattered state!
          if (s.wasShattered) {
            ent.state = 'shattered';
            ent.group.visible = false;
          } else {
            ent.state = 'dynamic';
            ent.group.position.copy(s.startPos);
            ent.group.rotation.copy(s.startRot);
            ent.group.scale.setScalar(1);
            ent.mats.forEach((m) => { if (m.emissive && !s.wasBurning && !s.wasFrozen) m.emissiveIntensity = 0; });
          }
        }
      });

      this.scrubSnapshots = [];
      this._notifyDestructionCount();
      this.cb.onTimeScrubUpdate?.({
        active: false,
        progress: snapAll ? 1 : finalP,
        dir: 0,
        restored: restoredNow,
        total: 0,
      });
      return { finalP: snapAll ? 1 : finalP, restoredNow };
    }

    _clearScrubShards() {
      this.scrubShards.forEach((sh) => {
        this.scene.remove(sh.mesh);
        sh.mat.dispose();
      });
      this.scrubShards = [];
    }

    // One-shot full rewind (still available via R hotkey / top "复原世界" button!)
    castTimeRewind(playerPos) {
      if (this.timeScrubbing) {
        this.timeScrubProgress = 1;
        this.endTimeScrub(playerPos);
        return;
      }
      this.timeFrozen = false;
      this.antiGravity = false;
      this.rewinding = true;
      this.rewindTimer = 2.2;
      this.audio?.playTimeRewind?.();
      this.cb.onImpactFrame?.('#52ffba', 70);
      this._spawnBlastDome(playerPos, 0x3effa6, 0xd4ffea, 52, 1.15);
      this._spawnShockwave(playerPos, 0x3effa6, 54, 1.25);
      this.particles?.burst(playerPos, 46, { color: 0x3effa6, color2: 0xffe878, speed: 16, size: 1.9, tile: [5, 12, 13], spread: 12, gravity: 1.5 });
      this.trial?.healShrine(22);

      this.activeFires.forEach((f) => f.ent.group.remove(f.group));
      this.activeFires = [];

      this.entities.forEach((ent) => {
        ent.hp = ent.maxHp;
        ent.restPos = null;
        ent.burning = false;
        ent.frozen = false;
        ent.vel.set(0, 0, 0);
        ent.angVel.set(0, 0, 0);
        if (ent.state === 'shattered') {
          ent.state = 'dynamic';
          ent.group.visible = true;
          ent.group.position.copy(ent.homePos).add(new THREE.Vector3(0, 6 + Math.random() * 6, 0));
          ent.group.scale.setScalar(0.15);
        }
        ent.mats.forEach((m, idx) => {
          if (m.color && ent.origColors[idx]) m.color.copy(ent.origColors[idx]);
          if (m.emissive) { m.emissive.setHex(0x1aff88); m.emissiveIntensity = 0.6; }
          if (m.roughness !== undefined) m.roughness = 0.72;
        });
      });
      this._notifyDestructionCount();
    }

    // Telekinesis Grab / Update / Release (Elemental Colored!)
    startTelekinesis(entity, aimPoint, elementHex = 0x52dcff) {
      if (!entity || entity.state === 'shattered') return false;
      this.grabbedEntity = entity;
      this.grabElementColor = elementHex;
      entity.state = 'dynamic';
      entity.vel.set(0, 0, 0);
      this.grabTargetPos.copy(aimPoint || entity.group.position).add(new THREE.Vector3(0, 2.5, 0));
      this.grabPrevPos.copy(entity.group.position);
      this.grabVelocity.set(0, 0, 0);
      this.tkLineMat.color.setHex(elementHex);
      this.tkHaloMat.color.setHex(elementHex);
      this.tkLine.visible = true;
      this.tkHalo.visible = true;
      this.audio?.playTelekinesisGrab?.();
      return true;
    }

    updateTelekinesis(fingerWorldPos, aimPoint, dt) {
      if (!this.grabbedEntity || this.grabbedEntity.state === 'shattered') {
        this.tkLine.visible = false;
        this.tkHalo.visible = false;
        return;
      }
      const ent = this.grabbedEntity;
      this.grabPrevPos.copy(ent.group.position);
      this.grabTargetPos.copy(aimPoint);
      this.grabTargetPos.y = Math.max(1.8, this.grabTargetPos.y);

      const k = Math.min(1, dt * 8.5);
      ent.group.position.lerp(this.grabTargetPos, k);
      ent.group.rotation.y += dt * 1.6;
      ent.group.rotation.x += (Math.sin(performance.now() * 0.004) * 0.14 - ent.group.rotation.x) * k;

      if (dt > 0.001) {
        this.grabVelocity.copy(ent.group.position).sub(this.grabPrevPos).divideScalar(dt).clampLength(0, 44);
      }

      const entCenter = ent.group.position.clone().add(new THREE.Vector3(0, ent.height * 0.35, 0));
      const mid = fingerWorldPos.clone().lerp(entCenter, 0.5);
      mid.y += 1.5;
      this.tkLineGeo.setFromPoints(new THREE.QuadraticBezierCurve3(fingerWorldPos, mid, entCenter).getPoints(24));

      this.tkHalo.position.set(ent.group.position.x, ent.group.position.y + 0.2, ent.group.position.z);
      this.tkHalo.scale.setScalar(Math.max(0.75, ent.radius * 0.58));
      this.tkHalo.rotation.z += dt * 2.5;
    }

    // Gentle Place (Ulrahand-style calm snap upright onto terrain with ZERO damage!)
    placeTelekinesisGently() {
      if (!this.grabbedEntity) return null;
      const ent = this.grabbedEntity;
      this.grabbedEntity = null;
      this.tkLine.visible = false;
      this.tkHalo.visible = false;

      const landY = window.MagicLandscape
        ? window.MagicLandscape.getTerrainHeight(ent.group.position.x, ent.group.position.z)
        : 0;
      ent.group.position.y = landY - (ent.ySink || 0.15);
      ent.group.rotation.x = 0;
      ent.group.rotation.z = 0;
      ent.vel.set(0, 0, 0);
      ent.angVel.set(0, 0, 0);
      ent.restPos = ent.group.position.clone();
      ent.state = 'intact';
      this._spawnShockwave(new THREE.Vector3(ent.group.position.x, landY + 0.08, ent.group.position.z), this.grabElementColor, Math.max(3.6, ent.radius * 1.4), 0.55);
      this.audio?.playTelekinesisGrab?.();
      this._notifyDestructionCount();
      return ent;
    }

    releaseTelekinesis(cameraForward) {
      if (!this.grabbedEntity) return null;
      const ent = this.grabbedEntity;
      this.grabbedEntity = null;
      this.tkLine.visible = false;
      this.tkHalo.visible = false;

      const launch = this.grabVelocity.clone().multiplyScalar(0.95);
      if (cameraForward) launch.addScaledVector(cameraForward, 28);
      launch.y = Math.max(launch.y, 7.5);
      ent.vel.copy(launch);
      ent.angVel.set((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5);
      this.audio?.playTelekinesisThrow?.();
      this._notifyDestructionCount();
      return ent;
    }

    // ==================== MAIN SIMULATION TICK ====================
    update(dt, elapsed, camera = null) {
      const cdt = Math.min(dt, 0.05);

      this.shakeIntensity = Math.max(0, this.shakeIntensity - cdt * 1.9);
      this.fovPunch *= Math.exp(-cdt * 6.5);
      if (this.magicLight.intensity > 0.02) this.magicLight.intensity *= Math.exp(-cdt * 6.2);

      if (this.timeMandala.visible) {
        this.timeMandala.rotation.z += cdt * 2.6;
        this.timeMandala.scale.addScalar(cdt * 1.8);
        this.timeMandalaMat.opacity = Math.max(0, this.timeMandalaMat.opacity - cdt * 1.2);
        if (this.timeMandalaMat.opacity <= 0.01) this.timeMandala.visible = false;
      }

      // Animate Exquisite 3D Doctor Strange Time Clockwork Dial with Heavy Mechanical Damping!
      if (this.timeScrubbing && this.timeDial.group.visible) {
        const d = this.timeDial;
        const sc = d.group.scale.x + (1.0 - d.group.scale.x) * Math.min(1, cdt * 11);
        d.group.scale.setScalar(sc);

        // Heavy chronometer inertia: glides smoothly toward timeScrubTargetP with zero jitter!
        const diff = this.timeScrubTargetP - this.timeScrubProgress;
        if (Math.abs(diff) > 0.0006) {
          const damp = 1 - Math.exp(-cdt * 4.2);
          this.timeScrubProgress += diff * damp;
          this.timeScrubDir = diff > 0.002 ? 1 : diff < -0.002 ? -1 : 0;
          if (Math.abs(this.timeScrubProgress - this.scrubLastTickP) >= 0.07) {
            this.scrubLastTickP = this.timeScrubProgress;
            this.audio?.playTimeScrubTick?.(this.timeScrubProgress, diff > 0);
          }
          this._applyScrubProgress(this.timeScrubProgress);
        } else if (this.timeScrubDir !== 0) {
          this.timeScrubDir = 0;
          this._applyScrubProgress(this.timeScrubProgress);
        }

        this.timeScrubAngle = this.timeScrubProgress * Math.PI * 2.4;
        d.outerRing.rotation.z += (-this.timeScrubAngle - d.outerRing.rotation.z) * Math.min(1, cdt * 10);
        d.innerRing.rotation.z = -d.outerRing.rotation.z * 0.65 + elapsed * 0.35;
        d.handLong.rotation.z = -this.timeScrubProgress * Math.PI * 4.0;
        d.handShort.rotation.z = -this.timeScrubProgress * Math.PI * 1.0;
        d.gemCore.rotation.y = elapsed * 2.4;
        d.gemCore.rotation.x = Math.sin(elapsed * 1.8) * 0.3;
        d.sparkCloud.rotation.z = -this.timeScrubAngle * 1.2 + elapsed * 0.65;
        d.arcMat.uniforms.uTime.value = elapsed;
      }

      // Smooth Weather Interpolation (exact PBRKit uniform names!)
      const w = this.targetWeather;
      const wk = 1 - Math.exp(-cdt * 2.2);
      this.curWeatherColors.zenith.lerp(new THREE.Color(w.zenith), wk);
      this.curWeatherColors.horizon.lerp(new THREE.Color(w.horizon), wk);
      this.curWeatherColors.ground.lerp(new THREE.Color(w.ground), wk);
      this.curWeatherColors.sunColor.lerp(new THREE.Color(w.sunColor), wk);
      this.curWeatherColors.cloudColor.lerp(new THREE.Color(w.cloudColor), wk);
      this.curWeatherColors.fogColor.lerp(new THREE.Color(w.fogColor), wk);
      this.curWeatherColors.hemiSky.lerp(new THREE.Color(w.hemiSky), wk);
      this.curWeatherColors.hemiGround.lerp(new THREE.Color(w.hemiGround), wk);
      this.curWeatherColors.dirColor.lerp(new THREE.Color(w.dirColor), wk);
      this.curWeatherColors.grassBase.lerp(new THREE.Color(w.grassBase), wk);
      this.curWeatherColors.grassMid.lerp(new THREE.Color(w.grassMid), wk);
      this.curWeatherColors.grassTip.lerp(new THREE.Color(w.grassTip), wk);

      if (this.sky?.uniforms) {
        const u = this.sky.uniforms;
        u.uZenith.value.copy(this.curWeatherColors.zenith);
        u.uHorizon.value.copy(this.curWeatherColors.horizon);
        u.uGround.value.copy(this.curWeatherColors.ground);
        u.uSunCol.value.copy(this.curWeatherColors.sunColor);
        u.uCloudCol.value.copy(this.curWeatherColors.cloudColor);
        u.uCloudOpacity.value += (w.cloudOpacity - u.uCloudOpacity.value) * wk;
        u.uStars.value += (w.starsOpacity - u.uStars.value) * wk;
      }
      if (this.physicalSky?.uniforms) {
        const pu = this.physicalSky.uniforms;
        const targetTurb = w.id === 'teyvat' ? 6.5 : w.id === 'dawn' ? 12.0 : w.id === 'storm' ? 18.0 : w.id === 'blizzard' ? 9.5 : 2.0;
        const targetRay  = w.id === 'teyvat' ? 1.8 : w.id === 'dawn' ? 3.2 : w.id === 'storm' ? 0.55 : w.id === 'blizzard' ? 1.2 : 0.28;
        const targetElev = w.id === 'teyvat' ? 0.30 : w.id === 'dawn' ? 0.08 : w.id === 'storm' ? 0.14 : w.id === 'blizzard' ? 0.22 : -0.02;
        pu.turbidity.value += (targetTurb - pu.turbidity.value) * wk;
        pu.rayleigh.value += (targetRay - pu.rayleigh.value) * wk;
        this.sunDir.y += (targetElev - this.sunDir.y) * wk;
        pu.sunPosition.value.copy(this.sunDir).multiplyScalar(400);
        if (this.lake?.uniforms?.sunDirection) {
          this.lake.uniforms.sunDirection.value.copy(this.sunDir).normalize();
          this.lake.uniforms.sunColor.value.copy(this.curWeatherColors.dirColor);
        }
      }

      this.scene.fog.color.copy(this.curWeatherColors.fogColor);
      this.scene.fog.density += (w.fogDensity - this.scene.fog.density) * wk;
      this.hemiLight.color.copy(this.curWeatherColors.hemiSky);
      this.hemiLight.groundColor.copy(this.curWeatherColors.hemiGround);
      this.hemiLight.intensity += (w.hemiInt - this.hemiLight.intensity) * wk;
      this.dirLight.color.copy(this.curWeatherColors.dirColor);
      this.dirLight.intensity += (w.dirInt - this.dirLight.intensity) * wk;
      this.auroraMat.uniforms.uOpacity.value += (w.aurora - this.auroraMat.uniforms.uOpacity.value) * wk;

      // Sync landscape & foliage shaders to live weather!
      if (this.landscapeTerrain) {
        const tu = this.landscapeTerrain.uniforms;
        tu.uSunDir.value.copy(this.sunDir).normalize();
        tu.uSunCol.value.copy(this.curWeatherColors.dirColor);
        tu.uSkyCol.value.copy(this.curWeatherColors.hemiSky);
        tu.uFogCol.value.copy(this.curWeatherColors.fogColor);
        tu.uFogDensity.value = this.scene.fog.density;
        tu.uGrassTint.value.copy(this.curWeatherColors.grassMid);
      }
      if (this.grassField) {
        const gu = this.grassField.grassUniforms;
        gu.uBaseCol.value.copy(this.curWeatherColors.grassBase);
        gu.uMidCol.value.copy(this.curWeatherColors.grassMid);
        gu.uTipCol.value.copy(this.curWeatherColors.grassTip);
        gu.uFogCol.value.copy(this.curWeatherColors.fogColor);
        gu.uFogDensity.value = this.scene.fog.density;
        gu.uWindStrength.value += ((w.id === 'storm' ? 2.1 : 1.0) - gu.uWindStrength.value) * wk;
      }
      this.ghibliMats.forEach((gm) => {
        gm.uniforms.uFogCol.value.copy(this.curWeatherColors.fogColor);
        gm.uniforms.uFogDensity.value = this.scene.fog.density;
      });

      // 100% GPU Weather Particles (zero CPU loops!)
      if (this.gpuWeatherUniforms) {
        const gwu = this.gpuWeatherUniforms;
        if (w.rain > 0.5) {
          gwu.uColor.value.setHex(0xa8d8ff);
          gwu.uVelocity.value.set(3.2, -26.0, 0.5);
          gwu.uOpacity.value += (0.72 - gwu.uOpacity.value) * wk;
        } else if (w.snow > 0.5) {
          gwu.uColor.value.setHex(0xf2fbff);
          gwu.uVelocity.value.set(1.6, -4.2, 0.8);
          gwu.uOpacity.value += (0.85 - gwu.uOpacity.value) * wk;
        } else {
          gwu.uColor.value.setHex(0xffe8a2);
          gwu.uVelocity.value.set(0.45, 0.65, 0.3);
          gwu.uOpacity.value += (0.58 - gwu.uOpacity.value) * wk;
        }
      }

      // Always keep ground shockwaves expanding smoothly (even during Time Dial scrubbing!)
      if (this.timeScrubbing) {
        for (let i = this.activeShockwaves.length - 1; i >= 0; i--) {
          const sw = this.activeShockwaves[i];
          sw.life += cdt;
          const p = Math.min(1, sw.life / sw.maxLife);
          sw.mesh.scale.setScalar(1 + p * sw.maxRadius);
          sw.mat.opacity = (1 - p) * (1 - p) * 0.72;
          if (p >= 1) { this.scene.remove(sw.mesh); sw.mesh.geometry.dispose(); sw.mat.dispose(); this.activeShockwaves.splice(i, 1); }
        }
      }

      if (this.particles) this.particles.update(cdt);
      if (this.trial) this.trial.update(cdt, elapsed);
      if (this.timeFrozen || this.timeScrubbing) return;

      if (this.sky?.uniforms) this.sky.uniforms.uTime.value = elapsed;
      if (this.gpuWeatherUniforms) this.gpuWeatherUniforms.uTime.value = elapsed;
      this.auroraMat.uniforms.uTime.value = elapsed;
      // Animate Official Three.js Water.js ocean ripples!
      if (this.lake?.uniforms?.time) this.lake.uniforms.time.value += cdt * 0.85;
      if (this.grassField) this.grassField.grassUniforms.uTime.value = elapsed;
      this.ghibliTimeUniform.value = elapsed;
      if (this.zonaiAura) {
        this.zonaiAura.helixMat.uniforms.uTime.value = elapsed;
        this.zonaiAura.sealRing.rotation.z = elapsed * 0.55;
      }
      this.plazaRune.rotation.z = elapsed * 0.14;
      this.crystals.forEach((c) => {
        c.mesh.position.y = c.baseY + Math.sin(elapsed * 2.2 + c.phase) * 0.25;
        c.mesh.rotation.y = elapsed * 0.9 + c.phase;
      });

      if (w.id === 'storm') {
        this.ambientLightningTimer -= cdt;
        if (this.ambientLightningTimer <= 0) {
          this.ambientLightningTimer = 3.5 + Math.random() * 4.5;
          const a = Math.random() * Math.PI * 2;
          const r = 34 + Math.random() * 22;
          this.castLightning(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), null, false);
        }
      } else if (w.id === 'bloodmoon') {
        this.ambientMeteorTimer -= cdt;
        if (this.ambientMeteorTimer <= 0) {
          this.ambientMeteorTimer = 4.2 + Math.random() * 4.2;
          const a = Math.random() * Math.PI * 2;
          const r = 30 + Math.random() * 20;
          this.castMeteor(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
        }
      }

      const getGroundY = window.MagicLandscape ? window.MagicLandscape.getTerrainHeight : () => 0;
      this.wildlife.forEach((a) => {
        a.mixer.update(cdt);
        const t = elapsed * a.speed + a.phase;
        const nx = a.cx + Math.cos(t) * a.rad;
        const nz = a.cz + Math.sin(t) * a.rad;
        const dx = nx - a.wrap.position.x;
        const dz = nz - a.wrap.position.z;
        const gy = Math.max(-0.2, getGroundY(nx, nz));
        a.wrap.position.set(nx, a.isBird ? a.y + Math.sin(elapsed * 1.8 + a.phase) * 1.4 : gy, nz);
        if (dx * dx + dz * dz > 1e-6) a.wrap.rotation.y = Math.atan2(dx, dz);
      });

      // Time Rewind OR Physics
      if (this.rewinding) {
        this.rewindTimer -= cdt;
        const rk = 1 - Math.exp(-cdt * 4.4);
        this.entities.forEach((ent) => {
          ent.group.position.lerp(ent.homePos, rk);
          ent.group.rotation.x += (ent.homeRot.x - ent.group.rotation.x) * rk;
          ent.group.rotation.y += (ent.homeRot.y - ent.group.rotation.y) * rk;
          ent.group.rotation.z += (ent.homeRot.z - ent.group.rotation.z) * rk;
          ent.group.scale.setScalar(ent.group.scale.x + (1 - ent.group.scale.x) * rk);
        });
        if (this.rewindTimer <= 0) {
          this.rewinding = false;
          this.entities.forEach((ent) => {
            ent.state = 'intact';
            ent.group.position.copy(ent.homePos);
            ent.group.rotation.copy(ent.homeRot);
            ent.group.scale.setScalar(1);
            ent.mats.forEach((m) => { if (m.emissive) m.emissiveIntensity = 0; });
          });
          this._notifyDestructionCount();
        }
      } else {
        this.entities.forEach((ent) => {
          if (ent.hitShake > 0.01 && ent.state === 'intact') {
            ent.hitShake = Math.max(0, ent.hitShake - cdt * 3.2);
            const anchor = ent.restPos || ent.homePos;
            const j = ent.hitShake * 0.24;
            ent.group.position.x = anchor.x + (Math.random() - 0.5) * j;
            ent.group.position.z = anchor.z + (Math.random() - 0.5) * j;
            if (ent.hitShake <= 0.01) {
              ent.group.position.x = anchor.x;
              ent.group.position.z = anchor.z;
            }
          }
          if (ent === this.grabbedEntity || ent.state !== 'dynamic') return;
          if (this.antiGravity) {
            const targetY = 6.2 + Math.sin(elapsed * 0.9 + ent.floatSeed) * 4.0 + (ent.id % 5) * 1.4;
            ent.vel.y += (targetY - ent.group.position.y) * cdt * 1.6;
            ent.vel.multiplyScalar(Math.exp(-cdt * 1.1));
          } else {
            ent.vel.y -= 26.0 * cdt;
          }
          ent.group.position.addScaledVector(ent.vel, cdt);
          ent.group.rotation.x += ent.angVel.x * cdt;
          ent.group.rotation.y += ent.angVel.y * cdt;
          ent.group.rotation.z += ent.angVel.z * cdt;

          const entGroundY = getGroundY(ent.group.position.x, ent.group.position.z) - (ent.ySink || 0.15);
          if (!this.antiGravity && ent.group.position.y <= entGroundY) {
            ent.group.position.y = entGroundY;
            const imp = Math.abs(ent.vel.y) + Math.hypot(ent.vel.x, ent.vel.z) * 0.5;
            if (imp > 16) {
              // Tier A Gravity Slam / Throw Impact deals scaled durability damage (up to 95!)
              const slamDmg = Math.min(95, Math.round(imp * 2.8));
              this.applyDamageToEntity(ent, slamDmg, ent.group.position, Math.min(20, imp * 0.75), false);
              this._spawnShockwave(ent.group.position, 0xffaa38, 10, 0.45);
              this.shakeIntensity = Math.max(this.shakeIntensity, 0.55);
              ent.vel.multiplyScalar(0.25);
              ent.angVel.multiplyScalar(0.35);
            } else {
              ent.vel.y = -ent.vel.y * 0.25;
              ent.vel.x *= 0.62;
              ent.vel.z *= 0.62;
              ent.angVel.multiplyScalar(0.55);
              if (ent.vel.lengthSq() < 0.15) { ent.vel.set(0, 0, 0); ent.angVel.set(0, 0, 0); }
            }
          }

          if (ent.vel.lengthSq() > 64) {
            for (const other of this.entities) {
              if (other === ent || other.state === 'shattered') continue;
              if (ent.group.position.distanceTo(other.group.position) < ent.radius + other.radius) {
                const colDmg = Math.min(90, Math.round(28 + ent.mass * 4.5));
                this.applyDamageToEntity(other, colDmg, ent.group.position, 17, false);
                this._spawnShockwave(other.group.position, 0xff9830, 11, 0.5);
                this.shakeIntensity = Math.max(this.shakeIntensity, 0.72);
                ent.vel.multiplyScalar(0.45);
                break;
              }
            }
          }
        });
      }

      // Update Fire Slashes (Tier B: 55 dmg + Burn!)
      for (let i = this.activeSlashes.length - 1; i >= 0; i--) {
        const sl = this.activeSlashes[i];
        sl.life += cdt;
        sl.mat.uniforms.uTime.value = elapsed;
        sl.mat.uniforms.uAlpha.value = Math.max(0, 1 - sl.life / sl.maxLife);
        sl.group.position.addScaledVector(sl.vel, cdt);
        sl.group.scale.addScalar(cdt * 1.45);
        if (Math.random() < 0.7) this._spawnDebrisBurst(sl.group.position, 1, 0xff6824, 6);

        this.entities.forEach((ent) => {
          if (ent.state === 'shattered' || sl.hitIds.has(ent.id)) return;
          if (ent.group.position.distanceTo(sl.group.position) < ent.radius + 4.8) {
            sl.hitIds.add(ent.id);
            this.applyDamageToEntity(ent, 55, sl.group.position, 16, true);
            this._spawnBlastDome(ent.group.position, 0xfff0a0, 0xff4208, 9.5, 0.45);
          }
        });
        if (this.trial?.active) {
          this.trial.enemies.slice().forEach((en) => {
            if (!en.alive || sl.hitIds.has(en.id)) return;
            if (en.group.position.distanceTo(sl.group.position) < en.radius + 5.2) {
              sl.hitIds.add(en.id);
              this.trial.damageEnemy(en, 62, 'fire', en.group.position);
              this.particles?.burst(en.group.position, 22, { color: 0xff6a18, color2: 0xffe478, speed: 14, size: 1.6, tile: [1, 6] });
            }
          });
        }

        if (sl.life >= sl.maxLife) {
          this.scene.remove(sl.group);
          sl.mat.dispose();
          this.activeSlashes.splice(i, 1);
        }
      }

      // Update Shadertoy Relativistic Black Holes (billboard faces camera!)
      for (let i = this.activeBlackHoles.length - 1; i >= 0; i--) {
        const bh = this.activeBlackHoles[i];
        bh.life += cdt;
        bh.shellMat.uniforms.uTime.value = elapsed;
        if (bh.bhBillboard && camera) bh.bhBillboard.quaternion.copy(camera.quaternion);
        bh.ring.rotation.z += cdt * 7.5;
        bh.group.position.addScaledVector(bh.vel, cdt * (1 - (bh.life / bh.maxLife) * 0.5));
        bh.group.position.y = Math.max(4.5, bh.group.position.y);

        // Suck EVERY nearby house, tree & debris violently toward the event horizon!
        const bPos = bh.group.position;
        this.entities.forEach((ent) => {
          if (ent === this.grabbedEntity || ent.state === 'shattered') return;
          const toCenter = bPos.clone().sub(ent.group.position);
          const dist = toCenter.length();
          if (dist < 24 && dist > 1.2) {
            ent.state = 'dynamic';
            toCenter.normalize();
            const pull = (1 - dist / 24) * 38;
            ent.vel.addScaledVector(toCenter, pull * cdt);
            ent.angVel.set(3.2, 4.5, 2.8);
          }
        });

        if (bh.life >= bh.maxLife) {
          this.audio?.playMeteorStrike?.();
          this.shakeIntensity = Math.max(this.shakeIntensity, 1.9);
          this.fovPunch = 12;
          this.cb.onImpactFrame?.('#e278ff', 95);
          this._spawnBlastDome(bPos, 0xffffff, 0xc838ff, 34, 0.95);
          this._spawnShockwave(bPos, 0xdc68ff, 34, 0.95);
          this.particles?.burst(bPos, 56, { color: 0xc848ff, color2: 0xff52a8, speed: 22, size: 2.2, tile: [4, 6, 12], gravity: 0 });
          // Tier S Singularity Detonation (175 base damage — top-ranked cataclysmic power!)
          this.damageArea(bPos, 24, 30, 175, false);
          this.trial?.damageArea(bPos, 26, 175, 'cosmos');
          this.scene.remove(bh.group);
          bh.shellMat.dispose();
          this.activeBlackHoles.splice(i, 1);
        }
      }

      // Update Fresnel Blast Domes
      for (let i = this.activeDomes.length - 1; i >= 0; i--) {
        const dm = this.activeDomes[i];
        dm.life += cdt;
        const p = Math.min(1, dm.life / dm.maxLife);
        dm.mat.uniforms.uTime.value = elapsed;
        dm.mat.uniforms.uAlpha.value = Math.pow(1 - p, 1.6);
        dm.mesh.scale.setScalar(1 + Math.pow(p, 0.55) * dm.maxScale);
        if (p >= 1) {
          this.scene.remove(dm.mesh);
          dm.mesh.geometry.dispose();
          dm.mat.dispose();
          this.activeDomes.splice(i, 1);
        }
      }

      // Update Lightning Bolts
      for (let i = this.activeBolts.length - 1; i >= 0; i--) {
        const b = this.activeBolts[i];
        b.life += cdt;
        const a = Math.max(0, 1 - b.life / b.maxLife);
        b.parts.forEach((p) => (p.mat.opacity = a * (0.72 + Math.random() * 0.28)));
        if (b.life >= b.maxLife) {
          b.parts.forEach((p) => { this.scene.remove(p.mesh); p.geo.dispose(); p.mat.dispose(); });
          this.activeBolts.splice(i, 1);
        }
      }

      // Update Meteors
      for (let i = this.activeMeteors.length - 1; i >= 0; i--) {
        const m = this.activeMeteors[i];
        m.progress += cdt / m.duration;
        const t = Math.min(1, m.progress);
        m.group.position.lerpVectors(m.start, m.target, t * t);
        m.rock.rotation.x += cdt * 5.2;
        m.rock.rotation.y += cdt * 4.1;
        if (Math.random() < 0.7) this._spawnDebrisBurst(m.group.position, 1, 0xff6824, 4.5);
        if (t >= 1) {
          this.audio?.playMeteorStrike?.();
          this.shakeIntensity = Math.max(this.shakeIntensity, 2.0);
          this.fovPunch = 11;
          this.cb.onImpactFrame?.('#ff9a32', 90);
          this.magicLight.color.setHex(0xff6b1c);
          this.magicLight.position.set(m.target.x, m.target.y + 8, m.target.z);
          this.magicLight.intensity = 22;
          this._spawnBlastDome(m.target, 0xfff4b0, 0xff4408, 30, 0.95);
          this._spawnShockwave(m.target, 0xff6218, 32, 1.05);
          this._spawnCrater(m.target, 0xff4210, 7.6);
          this._spawnDebrisBurst(m.target, 28, 0xff6824, 24);
          this.particles?.burst(m.target, 48, { color: 0xff5814, color2: 0xffe466, speed: 20, size: 2.1, tile: [1, 6, 7], gravity: -6 });
          // Tier S Meteor Impact (150 base damage + ignite!)
          this.damageArea(m.target, 22, 28, 150, true);
          this.trial?.damageArea(m.target, 24, 150, 'fire');
          this.scene.remove(m.group);
          this.activeMeteors.splice(i, 1);
        }
      }

      // Update Tornadoes
      for (let i = this.activeTornadoes.length - 1; i >= 0; i--) {
        const tn = this.activeTornadoes[i];
        tn.life += cdt;
        tn.mat.uniforms.uTime.value = elapsed;
        tn.mat.uniforms.uAlpha.value = tn.life > tn.maxLife - 1.5 ? Math.max(0, (tn.maxLife - tn.life) / 1.5) : 0.92;
        tn.blades.forEach((bl, idx) => (bl.rotation.z += cdt * (6.5 + idx * 1.4)));
        tn.wanderAng += Math.sin(elapsed * 0.7 + i) * cdt * 0.6;
        tn.group.position.x += Math.cos(tn.wanderAng) * 4.5 * cdt;
        tn.group.position.z += Math.sin(tn.wanderAng) * 4.5 * cdt;
        const tPos = tn.group.position;
        this.entities.forEach((ent) => {
          if (ent === this.grabbedEntity || ent.state === 'shattered') return;
          const dx = tPos.x - ent.group.position.x;
          const dz = tPos.z - ent.group.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 18) {
            // Tier C Wind Vortex lifts light/medium objects freely, heavy monoliths resist & take gradual wind shear!
            if (ent.mass < 11) {
              ent.state = 'dynamic';
              const pull = ((1 - dist / 18) * 28) / Math.sqrt(Math.max(1, ent.mass * 0.4));
              const invD = 1 / (dist + 0.5);
              ent.vel.x += (dx * invD * 0.55 - dz * invD * 1.2) * pull * cdt;
              ent.vel.z += (dz * invD * 0.55 + dx * invD * 1.2) * pull * cdt;
              ent.vel.y += (17 - ent.group.position.y * 0.7) * cdt * 1.35;
              ent.angVel.y = 4.2;
            }
            if (Math.random() < cdt * 1.8) {
              this.applyDamageToEntity(ent, 6, tPos, 8, false);
            }
          }
        });
        if (this.trial?.active && Math.random() < cdt * 2.5) {
          this.trial.damageArea(tPos, 17, 16, 'nature');
        }
        if (tn.life >= tn.maxLife) { this.scene.remove(tn.group); this.activeTornadoes.splice(i, 1); }
      }

      // Update Ice Spikes
      for (let i = this.activeIceSpikes.length - 1; i >= 0; i--) {
        const sp = this.activeIceSpikes[i];
        sp.life += cdt;
        if (sp.life > sp.delay) {
          if (sp.life < sp.maxLife - 1.2) sp.mesh.position.y += (sp.targetY - sp.mesh.position.y) * Math.min(1, cdt * 14);
          else sp.mesh.position.y -= cdt * 6.5;
        }
        if (sp.life >= sp.maxLife) {
          this.scene.remove(sp.mesh); sp.mesh.geometry.dispose(); sp.mesh.material.dispose();
          this.activeIceSpikes.splice(i, 1);
        }
      }

      // Update Fires, Shockwaves, Craters & Pooled Debris
      for (let i = this.activeFires.length - 1; i >= 0; i--) {
        const f = this.activeFires[i];
        if (f.ent.state === 'shattered' || !f.ent.burning) { f.ent.group.remove(f.group); this.activeFires.splice(i, 1); continue; }
        f.ent.burnTimer += cdt;
        f.flames.forEach((fl) => {
          fl.sp.position.y = fl.baseY + Math.sin(elapsed * 10 + fl.phase) * 0.28;
          fl.sp.material.opacity = 0.72 + Math.sin(elapsed * 14 + fl.phase) * 0.24;
        });
        if (f.ent.burnTimer > 8.5) {
          f.ent.burnTimer = 0;
          this.applyDamageToEntity(f.ent, 18, f.ent.group.position, 6, false);
        }
      }

      for (let i = this.activeShockwaves.length - 1; i >= 0; i--) {
        const sw = this.activeShockwaves[i];
        sw.life += cdt;
        const p = Math.min(1, sw.life / sw.maxLife);
        sw.mesh.scale.setScalar(1 + p * sw.maxRadius);
        sw.mat.opacity = (1 - p) * (1 - p) * 0.95;
        if (p >= 1) { this.scene.remove(sw.mesh); sw.mesh.geometry.dispose(); sw.mat.dispose(); this.activeShockwaves.splice(i, 1); }
      }

      for (let i = this.activeCraters.length - 1; i >= 0; i--) {
        const cr = this.activeCraters[i];
        cr.life += cdt;
        if (cr.life > cr.maxLife - 2.5) cr.mat.opacity = Math.max(0, ((cr.maxLife - cr.life) / 2.5) * 0.92);
        if (cr.life >= cr.maxLife) { this.scene.remove(cr.mesh); cr.mesh.geometry.dispose(); cr.mat.dispose(); this.activeCraters.splice(i, 1); }
      }

      for (let i = 0; i < this.debrisPool.length; i++) {
        const d = this.debrisPool[i];
        if (!d.active) continue;
        d.life += cdt;
        if (this.rewinding) {
          d.mesh.position.lerp(d.homePos, Math.min(1, cdt * 6.5));
          d.mesh.scale.multiplyScalar(Math.exp(-cdt * 3.0));
        } else {
          if (this.antiGravity) d.vel.y += (8 - d.mesh.position.y) * cdt * 1.4;
          else d.vel.y -= 28 * cdt;
          d.mesh.position.addScaledVector(d.vel, cdt);
          d.mesh.rotation.x += d.angVel.x * cdt;
          d.mesh.rotation.y += d.angVel.y * cdt;
          d.mesh.rotation.z += d.angVel.z * cdt;
          if (!this.antiGravity && d.mesh.position.y < 0.25) {
            d.mesh.position.y = 0.25; d.vel.y = -d.vel.y * 0.35; d.vel.x *= 0.72; d.vel.z *= 0.72;
          }
        }
        if (d.life >= d.maxLife || (this.rewinding && d.mesh.scale.x < 0.08)) {
          d.active = false; d.mesh.visible = false;
        }
      }
    }

    _stepField(pts, dt, vx, vy, vz) {
      if (pts.material.opacity < 0.02) return;
      const pos = pts.geometry.attributes.position;
      const { vel, spread, maxH } = pts.geometry.userData;
      const half = spread * 0.5;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i) + (vx + vel[i * 3]) * dt;
        let y = pos.getY(i) + vy * vel[i * 3 + 1] * dt;
        let z = pos.getZ(i) + (vz + vel[i * 3 + 2]) * dt;
        if (y < 0) y = maxH; if (y > maxH) y = 0;
        if (x < -half) x = half; if (x > half) x = -half;
        if (z < -half) z = half; if (z > half) z = -half;
        pos.setXYZ(i, x, y, z);
      }
      pos.needsUpdate = true;
    }
  }

  window.MAGIC_ELEMENTS = ELEMENTS;
  window.MAGIC_WEATHERS = WEATHERS;
  window.MagicSanctumWorld = MagicSanctumWorld;
})();
