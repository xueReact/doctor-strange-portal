// 《神明指尖 · 魔法秘境》 Open-World Fantasy Village, Destructible Physics, 5-Mode Weather & 10 Cinematic Spells Engine
(function () {
  const WEATHERS = [
    {
      id: 'dawn',
      name: '晴空破晓',
      icon: '☀️',
      sub: 'GOLDEN DAWN · 晨曦圣谷',
      zenith: 0x1e4c9c,
      horizon: 0xffb36c,
      ground: 0x3b3528,
      sunColor: 0xfff0cc,
      cloudColor: 0xffe4c4,
      cloudOpacity: 0.34,
      starsOpacity: 0.04,
      fogColor: 0x9aa8b8,
      fogDensity: 0.0046,
      hemiSky: 0xffe8c6,
      hemiGround: 0x364a2e,
      hemiInt: 1.05,
      dirColor: 0xffe6b8,
      dirInt: 2.15,
      aurora: 0.0,
      rain: 0.0,
      snow: 0.0,
      embers: 0.0,
      pollen: 0.85,
    },
    {
      id: 'storm',
      name: '雷暴狂澜',
      icon: '⛈',
      sub: 'THOR STORM · 乌云裂空',
      zenith: 0x0a1020,
      horizon: 0x2a3b52,
      ground: 0x10161e,
      sunColor: 0x7cb8ff,
      cloudColor: 0x263448,
      cloudOpacity: 0.72,
      starsOpacity: 0.02,
      fogColor: 0x1c2838,
      fogDensity: 0.0085,
      hemiSky: 0x6c88aa,
      hemiGround: 0x182026,
      hemiInt: 0.65,
      dirColor: 0x98c2ff,
      dirInt: 1.15,
      aurora: 0.0,
      rain: 1.0,
      snow: 0.0,
      embers: 0.0,
      pollen: 0.0,
    },
    {
      id: 'blizzard',
      name: '凛冬暴雪',
      icon: '❄️',
      sub: 'FROZEN BLIZZARD · 极寒霜界',
      zenith: 0x0b1f3a,
      horizon: 0x7cc8e8,
      ground: 0x2b455e,
      sunColor: 0xd4f4ff,
      cloudColor: 0xbce6ff,
      cloudOpacity: 0.56,
      starsOpacity: 0.22,
      fogColor: 0x7eb8d6,
      fogDensity: 0.0082,
      hemiSky: 0xb8ebff,
      hemiGround: 0x3a586e,
      hemiInt: 0.95,
      dirColor: 0xd8f6ff,
      dirInt: 1.65,
      aurora: 0.55,
      rain: 0.0,
      snow: 1.0,
      embers: 0.0,
      pollen: 0.0,
    },
    {
      id: 'bloodmoon',
      name: '赤月陨星',
      icon: '☄️',
      sub: 'BLOOD MOON · 末日降临',
      zenith: 0x16040a,
      horizon: 0xc92c14,
      ground: 0x240a08,
      sunColor: 0xff4628,
      cloudColor: 0x9e2416,
      cloudOpacity: 0.58,
      starsOpacity: 0.35,
      fogColor: 0x3d1210,
      fogDensity: 0.0074,
      hemiSky: 0xff7b54,
      hemiGround: 0x2b0e0c,
      hemiInt: 0.78,
      dirColor: 0xff6238,
      dirInt: 1.95,
      aurora: 0.0,
      rain: 0.0,
      snow: 0.0,
      embers: 1.0,
      pollen: 0.0,
    },
    {
      id: 'aurora',
      name: '星海极光',
      icon: '🌌',
      sub: 'ASTRAL AURORA · 秘境极夜',
      zenith: 0x050718,
      horizon: 0x183c5c,
      ground: 0x0b1422,
      sunColor: 0x6cffdb,
      cloudColor: 0x2b4870,
      cloudOpacity: 0.25,
      starsOpacity: 0.92,
      fogColor: 0x11243a,
      fogDensity: 0.0052,
      hemiSky: 0x78d8ff,
      hemiGround: 0x1a2638,
      hemiInt: 0.76,
      dirColor: 0x9cf4ff,
      dirInt: 1.35,
      aurora: 1.0,
      rain: 0.0,
      snow: 0.0,
      embers: 0.0,
      pollen: 0.75,
    },
  ];

  // Utility: soft radial glow texture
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

  // Utility: Doctor Strange Arcane / Time Stone Mandala texture
  function createMandalaTexture(strokeColor, glowColor) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    const m = 256;
    ctx.strokeStyle = strokeColor;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 18;
    [228, 206, 152, 114, 62].forEach((r, i) => {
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
      ctx.strokeRect(-142, -142, 284, 284);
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
      ctx.translate(m + Math.cos(a) * 180, m + Math.sin(a) * 180);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(runes[i % runes.length], 0, 0);
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Build rolling grass-and-stone fantasy terrain texture
  function createValleyGrassTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#3c5e31';
    ctx.fillRect(0, 0, 512, 512);
    const rand = window.PBRKit.seededRandom(909);
    for (let i = 0; i < 5500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const g = 75 + Math.floor(rand() * 48);
      ctx.fillStyle = rand() > 0.35 ? `rgba(${g - 24}, ${g + 16}, ${g - 32}, 0.5)` : `rgba(88, 76, 48, 0.25)`;
      ctx.fillRect(x, y, 3 + rand() * 6, 3 + rand() * 6);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(26, 26);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  class MagicSanctumWorld {
    constructor(renderer, audio, callbacks = {}) {
      this.renderer = renderer;
      this.audio = audio;
      this.cb = callbacks;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x9aa8b8, 0.0046);

      this.weatherIdx = 0;
      this.targetWeather = WEATHERS[0];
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
      };

      // Global Magic States
      this.antiGravity = false;
      this.timeFrozen = false;
      this.rewinding = false;
      this.rewindTimer = 0;
      this.shakeIntensity = 0;
      this.ambientLightningTimer = 2.8;
      this.ambientMeteorTimer = 2.2;

      // Interactive Destructible Entities & Dynamic Objects
      this.entities = [];
      this.entityMeshes = []; // flat array for fast raycasting
      this.wildlife = [];
      this.debrisPool = [];
      this.activeBolts = [];
      this.activeMeteors = [];
      this.activeFireballs = [];
      this.activeTornadoes = [];
      this.activeIceSpikes = [];
      this.activeEarthPillars = [];
      this.activeShockwaves = [];
      this.activeCraters = [];
      this.activeFires = [];

      // Telekinesis live state
      this.grabbedEntity = null;
      this.grabTargetPos = new THREE.Vector3();
      this.grabPrevPos = new THREE.Vector3();
      this.grabVelocity = new THREE.Vector3();

      this.glowTexGold = createGlowTexture('#ffffff', 'rgba(255,175,45,0.65)');
      this.glowTexFire = createGlowTexture('#fff8c4', 'rgba(255,82,18,0.75)');
      this.glowTexCyan = createGlowTexture('#ffffff', 'rgba(65,235,255,0.72)');
      this.mandalaGoldTex = createMandalaTexture('#ffd666', '#ff8000');
      this.mandalaTimeTex = createMandalaTexture('#52ffaa', '#00d978');

      this._buildSkyAndLights();
      this._buildTerrainAndPlaza();
      this._buildWeatherParticles();
      this._buildMagicFxHelpers();
      this._buildDebrisPool();
      this._loadAllOpenSourceWorldModels();
    }

    _buildSkyAndLights() {
      const kit = window.PBRKit;
      const sunDir = new THREE.Vector3(0.32, 0.42, -0.85).normalize();
      this.sky = kit.createAtmosphericSky({
        zenith: WEATHERS[0].zenith,
        horizon: WEATHERS[0].horizon,
        ground: WEATHERS[0].ground,
        sunColor: WEATHERS[0].sunColor,
        sunDir,
        sunSize: 0.04,
        cloudColor: WEATHERS[0].cloudColor,
        cloudOpacity: WEATHERS[0].cloudOpacity,
        starsOpacity: WEATHERS[0].starsOpacity,
      });
      this.scene.add(this.sky.mesh);
      this.scene.environment = kit.buildSceneEnvMap(this.renderer, 0x264b8c, 0xffbe7a, 0x3b482e);

      // Aurora curtain ribbons overhead (visible during Blizzard & Aurora Night!)
      this.auroraMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0 },
        },
        vertexShader: `
          varying vec2 vUv;
          uniform float uTime;
          void main() {
            vUv = uv;
            vec3 p = position;
            p.z += sin(p.x * 0.09 + uTime * 0.85) * 4.5 + cos(p.x * 0.04 - uTime * 0.5) * 3.0;
            p.y += sin(p.x * 0.06 + uTime * 0.6) * 2.2;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform float uTime;
          uniform float uOpacity;
          void main() {
            float wave = 0.5 + 0.5 * sin(vUv.x * 22.0 + uTime * 1.4 + sin(vUv.x * 6.0 - uTime) * 2.0);
            float vert = smoothstep(0.0, 0.25, vUv.y) * pow(1.0 - vUv.y, 1.5);
            vec3 col = mix(vec3(0.12, 1.0, 0.68), vec3(0.62, 0.28, 1.0), vUv.y * 0.85 + 0.15 * sin(vUv.x * 9.0 + uTime));
            float a = vert * (0.4 + 0.6 * wave) * uOpacity * 0.65;
            gl_FragColor = vec4(col, a);
          }
        `,
        transparent: true,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.auroraRibbon = new THREE.Mesh(new THREE.PlaneGeometry(180, 32, 48, 6), this.auroraMat);
      this.auroraRibbon.position.set(0, 48, -58);
      this.scene.add(this.auroraRibbon);

      this.hemiLight = new THREE.HemisphereLight(WEATHERS[0].hemiSky, WEATHERS[0].hemiGround, WEATHERS[0].hemiInt);
      this.scene.add(this.hemiLight);

      this.dirLight = new THREE.DirectionalLight(WEATHERS[0].dirColor, WEATHERS[0].dirInt);
      this.dirLight.position.copy(sunDir).multiplyScalar(65);
      this.scene.add(this.dirLight);

      // Dynamic Magic Flash / Spell Light (illuminates entire town on lightning, meteors, fireballs!)
      this.magicLight = new THREE.PointLight(0x66dcff, 0, 75);
      this.magicLight.position.set(0, 12, -10);
      this.scene.add(this.magicLight);

      // Fingertip / Wand Glow Light
      this.fingerLight = new THREE.PointLight(0xffb442, 1.2, 14);
      this.scene.add(this.fingerLight);
    }

    _buildTerrainAndPlaza() {
      const kit = window.PBRKit;
      const rand = kit.seededRandom(2026);

      // Rolling Fantasy Valley Floor (flat around village center r<42, gently rising foothills r>42!)
      const terrainGeo = new THREE.PlaneGeometry(240, 240, 72, 72);
      terrainGeo.rotateX(-Math.PI / 2);
      const pos = terrainGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const r = Math.hypot(x, z);
        let y = 0;
        if (r > 42) {
          const t = Math.min(1, (r - 42) / 56);
          const ridge = Math.sin(x * 0.08) * Math.cos(z * 0.08) * 6.5 + Math.sin((x + z) * 0.045) * 8.0;
          y = t * t * (16 + Math.abs(ridge));
        } else if (x > 16 && z > -24 && z < 24) {
          // Gentle river basin on east side of the village!
          const dLake = Math.hypot((x - 30) * 0.9, z * 0.65);
          if (dLake < 14) y = -1.1 * (1 - dLake / 14);
        }
        pos.setY(i, y);
      }
      terrainGeo.computeVertexNormals();

      this.terrainMat = new THREE.MeshStandardMaterial({
        map: createValleyGrassTexture(),
        roughness: 0.92,
        metalness: 0.02,
      });
      this.terrainMesh = new THREE.Mesh(terrainGeo, this.terrainMat);
      this.scene.add(this.terrainMesh);

      // Central Arcane Stone Flagstone Plaza + Glowing Runic Conduit Circle
      const stoneMaps = kit.createFlagstoneTextures(6, 6);
      const plaza = new THREE.Mesh(
        new THREE.CircleGeometry(15.5, 48),
        new THREE.MeshStandardMaterial({
          map: stoneMaps.map,
          bumpMap: stoneMaps.bumpMap,
          bumpScale: 0.08,
          roughnessMap: stoneMaps.roughnessMap,
          roughness: 0.78,
          metalness: 0.08,
        })
      );
      plaza.rotation.x = -Math.PI / 2;
      plaza.position.y = 0.03;
      this.scene.add(plaza);

      // Cobblestone road rays leading out to village quarters
      for (let i = 0; i < 4; i++) {
        const road = new THREE.Mesh(
          new THREE.PlaneGeometry(4.4, 24),
          new THREE.MeshStandardMaterial({ map: stoneMaps.map, roughness: 0.85 })
        );
        road.rotation.x = -Math.PI / 2;
        const a = (i * Math.PI) / 2;
        road.rotation.z = a;
        road.position.set(Math.sin(a) * 24, 0.02, Math.cos(a) * 24);
        this.scene.add(road);
      }

      // Glowing Arcane Rune Circle inlaid in the central square!
      this.plazaRuneMat = new THREE.MeshBasicMaterial({
        map: this.mandalaGoldTex,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.plazaRune = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 13.5), this.plazaRuneMat);
      this.plazaRune.rotation.x = -Math.PI / 2;
      this.plazaRune.position.y = 0.06;
      this.scene.add(this.plazaRune);

      // Shimmering Reflective Crystal Lake on the East Glade!
      const lakeSunDir = new THREE.Vector3(0.32, 0.42, -0.85).normalize();
      this.lake = kit.createWaterSurface(26, 36, 0x166480, 0x7ae8ff, lakeSunDir);
      this.lake.mesh.position.set(30, -0.22, 0);
      this.scene.add(this.lake.mesh);

      // Subtle atmospheric ground mist
      this.mist = kit.createGroundMistLayer(0xb8d8ff, 120, 0.16);
      this.scene.add(this.mist.mesh);

      // Distant jagged mountain silhouettes around horizon
      const mtnMat = new THREE.MeshStandardMaterial({ color: 0x3a4254, roughness: 0.96, flatShading: true });
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const dist = 94 + rand() * 18;
        const h = 24 + rand() * 34;
        const r = 14 + rand() * 16;
        const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mtnMat);
        m.position.set(Math.cos(a) * dist, h * 0.45, Math.sin(a) * dist);
        m.rotation.y = rand() * 3;
        this.scene.add(m);
      }
    }

    _buildWeatherParticles() {
      const makeField = (count, color, size, spread, maxH) => {
        const geo = new THREE.BufferGeometry();
        const pos = new Float32Array(count * 3);
        const vel = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          pos[i * 3] = (Math.random() - 0.5) * spread;
          pos[i * 3 + 1] = Math.random() * maxH;
          pos[i * 3 + 2] = (Math.random() - 0.5) * spread;
          vel[i * 3] = (Math.random() - 0.5) * 1.4;
          vel[i * 3 + 1] = 0.6 + Math.random() * 0.8;
          vel[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
        }
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.userData = { vel, spread, maxH };
        const mat = new THREE.PointsMaterial({
          color,
          size,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const pts = new THREE.Points(geo, mat);
        this.scene.add(pts);
        return pts;
      };

      this.rainField = makeField(950, 0xa8d8ff, 0.24, 90, 38);
      this.snowField = makeField(850, 0xf2fbff, 0.28, 95, 36);
      this.emberField = makeField(600, 0xff6a22, 0.26, 95, 34);
      this.pollenField = makeField(420, 0xffe494, 0.22, 85, 22);
    }

    _buildMagicFxHelpers() {
      // Telekinesis curved glowing tractor tether + target halo ring
      const curvePts = [];
      for (let i = 0; i <= 20; i++) curvePts.push(new THREE.Vector3(0, 0, -i * 0.2));
      this.tkLineGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
      this.tkLineMat = new THREE.LineBasicMaterial({ color: 0x58f4ff, transparent: true, opacity: 0.9 });
      this.tkLine = new THREE.Line(this.tkLineGeo, this.tkLineMat);
      this.tkLine.visible = false;
      this.scene.add(this.tkLine);

      this.tkHaloMat = new THREE.MeshBasicMaterial({
        map: this.mandalaGoldTex,
        color: 0x58f4ff,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.tkHalo = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), this.tkHaloMat);
      this.tkHalo.rotation.x = -Math.PI / 2;
      this.tkHalo.visible = false;
      this.scene.add(this.tkHalo);

      // Hover target ring showing which building/prop your magic finger is aimed at!
      this.aimRingMat = new THREE.MeshBasicMaterial({
        color: 0xffd25c,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.aimRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 32), this.aimRingMat);
      this.aimRing.rotation.x = -Math.PI / 2;
      this.aimRing.visible = false;
      this.scene.add(this.aimRing);

      // Time-Stone Giant Emerald Mandala (flashes in front of camera on Time Freeze / Rewind!)
      this.timeMandalaMat = new THREE.MeshBasicMaterial({
        map: this.mandalaTimeTex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.timeMandala = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), this.timeMandalaMat);
      this.timeMandala.visible = false;
      this.scene.add(this.timeMandala);
    }

    _buildDebrisPool() {
      // 180 pooled physics debris chunks (wood, stone, crystal ice, glowing magma) for ultra-smooth 60fps shattering!
      const geos = [
        new THREE.DodecahedronGeometry(0.45, 0),
        new THREE.BoxGeometry(0.7, 0.35, 0.45),
        new THREE.TetrahedronGeometry(0.5, 0),
      ];
      for (let i = 0; i < 180; i++) {
        const mat = new THREE.MeshStandardMaterial({
          color: 0x9b7a54,
          roughness: 0.78,
          metalness: 0.1,
          flatShading: true,
        });
        const mesh = new THREE.Mesh(geos[i % geos.length], mat);
        mesh.visible = false;
        this.scene.add(mesh);
        this.debrisPool.push({
          mesh,
          mat,
          active: false,
          life: 0,
          maxLife: 7.0,
          vel: new THREE.Vector3(),
          angVel: new THREE.Vector3(),
          homePos: new THREE.Vector3(),
          entityRef: null,
        });
      }
    }

    _loadAllOpenSourceWorldModels() {
      const loader = window.PBRKit.getGLTFLoader();
      if (!loader) return;

      // Curated Open-World Medieval Fantasy Village Layout (~85 interactive studio 3D models!)
      const catalog = [
        { key: 'bell_tower', file: 'assets/world/Bell_Tower.glb', h: 14.5, label: '古老钟楼', mass: 10, hp: 2, color: 0xb8a894 },
        { key: 'inn',        file: 'assets/world/Inn.glb',        h: 8.6,  label: '奇幻酒馆', mass: 8,  hp: 2, color: 0xb87e52 },
        { key: 'blacksmith', file: 'assets/world/Blacksmith.glb', h: 7.4,  label: '铁匠工坊', mass: 8,  hp: 2, color: 0x8e7c6c },
        { key: 'mill',       file: 'assets/world/Mill.glb',       h: 11.8, label: '风车磨坊', mass: 9,  hp: 2, color: 0xc29e6e },
        { key: 'house1',     file: 'assets/world/House_1.glb',    h: 6.6,  label: '尖顶木屋', mass: 6,  hp: 1, color: 0xc28a58 },
        { key: 'house2',     file: 'assets/world/House_2.glb',    h: 7.2,  label: '石砌农舍', mass: 6,  hp: 1, color: 0xb69c7e },
        { key: 'house3',     file: 'assets/world/House_3.glb',    h: 6.4,  label: '尖檐小屋', mass: 6,  hp: 1, color: 0xb8764c },
        { key: 'gazebo',     file: 'assets/world/Gazebo.glb',     h: 5.5,  label: '秘法凉亭', mass: 5,  hp: 1, color: 0xd6c4a4 },
        { key: 'market',     file: 'assets/world/MarketStand_1.glb', h: 3.4, label: '集市摊位', mass: 2.5, hp: 1, color: 0xc95a42 },
        { key: 'cart',       file: 'assets/world/Cart.glb',       h: 1.9,  label: '商队马车', mass: 2.0, hp: 1, color: 0x9b6b3e },
        { key: 'barrel',     file: 'assets/world/Barrel.glb',     h: 1.25, label: '橡木酒桶', mass: 1.0, hp: 1, color: 0x8c5b32 },
        { key: 'crate',      file: 'assets/world/Crate.glb',      h: 1.15, label: '物资木箱', mass: 1.0, hp: 1, color: 0xa67c46 },
        { key: 'bonfire',    file: 'assets/world/Bonfire_Lit.glb',h: 1.4,  label: '魔力篝火', mass: 1.5, hp: 1, color: 0xff7b28 },
        { key: 'rock',       file: 'assets/world/Rock_1.glb',     h: 2.2,  label: '山谷巨石', mass: 3.2, hp: 1, color: 0x7b7e84 },
        { key: 'tree_green', file: 'assets/world/BirchTree_1.glb',h: 9.2,  label: '翡翠白桦树', mass: 3.0, hp: 1, color: 0x4f8a42 },
        { key: 'tree_gold',  file: 'assets/world/BirchTree_Autumn_1.glb', h: 9.8, label: '金秋古树', mass: 3.0, hp: 1, color: 0xd98a2b },
        { key: 'bush',       file: 'assets/world/BushBerries_1.glb', h: 1.45, label: '浆果灌木', mass: 0.9, hp: 1, color: 0x427a38 },
      ];

      // Hand-designed picturesque open-world placements around player spawn (0, 1.72, 16) looking North (-Z)!
      const placements = [
        // Landmark Medieval Town Ring
        { key: 'bell_tower', x: 0,    z: -24, rot: 0, s: 1.05 },
        { key: 'inn',        x: -18,  z: -14, rot: 0.55, s: 1.0 },
        { key: 'blacksmith', x: 18,   z: -16, rot: -0.62, s: 1.0 },
        { key: 'mill',       x: -26,  z: 4,   rot: 1.1, s: 1.08 },
        { key: 'house1',     x: -19,  z: 14,  rot: 1.45, s: 1.0 },
        { key: 'house2',     x: 16,   z: 12,  rot: -1.35, s: 1.0 },
        { key: 'house3',     x: -11,  z: -24, rot: 0.25, s: 0.96 },
        { key: 'house1',     x: 12,   z: -25, rot: -0.35, s: 0.98 },
        { key: 'house2',     x: -28,  z: -22, rot: 0.85, s: 1.04 },
        { key: 'house3',     x: 26,   z: -26, rot: -0.95, s: 1.02 },

        // Arcane Central Square
        { key: 'gazebo',     x: 0,    z: -6,  rot: 0, s: 1.0 },
        { key: 'market',     x: -9.5, z: -2,  rot: 0.6, s: 1.0 },
        { key: 'market',     x: 9.5,  z: -3,  rot: -0.55, s: 1.0 },
        { key: 'market',     x: -8.5, z: 7,   rot: 1.1, s: 0.95 },
        { key: 'cart',       x: 7.5,  z: 5.5, rot: -0.8, s: 1.05 },
        { key: 'cart',       x: -13,  z: -8,  rot: 0.4, s: 1.0 },
        { key: 'cart',       x: 12,   z: -11, rot: 2.2, s: 1.0 },
        { key: 'bonfire',    x: -5.2, z: 3.5, rot: 0, s: 1.05 },
        { key: 'bonfire',    x: 5.2,  z: 3.5, rot: 1.2, s: 1.05 },
        { key: 'bonfire',    x: 0,    z: -15, rot: 0.5, s: 1.15 },

        // Interactive Barrels & Crates ready to fling with Telekinesis!
        { key: 'barrel', x: -6.2, z: 0.8,  rot: 0.2, s: 1.1 },
        { key: 'barrel', x: -5.4, z: 1.5,  rot: 1.1, s: 1.05 },
        { key: 'barrel', x: 6.4,  z: -0.4, rot: 0.8, s: 1.1 },
        { key: 'barrel', x: 7.1,  z: 0.5,  rot: 2.0, s: 1.0 },
        { key: 'barrel', x: -11,  z: 10,   rot: 0.5, s: 1.1 },
        { key: 'barrel', x: 10.5, z: 9.5,  rot: 1.5, s: 1.05 },
        { key: 'crate',  x: -4.2, z: 7.2,  rot: 0.3, s: 1.15 },
        { key: 'crate',  x: -3.1, z: 7.6,  rot: 0.9, s: 1.0 },
        { key: 'crate',  x: 4.5,  z: 7.4,  rot: -0.4, s: 1.15 },
        { key: 'crate',  x: 11.2, z: -6.5, rot: 0.6, s: 1.1 },
        { key: 'crate',  x: -11.5,z: -13,  rot: 1.2, s: 1.1 },
        { key: 'crate',  x: 3.2,  z: -13.5,rot: 0.4, s: 1.15 },

        // Boulders
        { key: 'rock', x: -16, z: 22,  rot: 0.4, s: 1.4 },
        { key: 'rock', x: 18,  z: 20,  rot: 1.8, s: 1.55 },
        { key: 'rock', x: 22,  z: 2,   rot: 0.9, s: 1.25 },
        { key: 'rock', x: -24, z: -6,  rot: 2.3, s: 1.5 },
        { key: 'rock', x: 5,   z: -32, rot: 1.1, s: 1.8 },
        { key: 'rock', x: -7,  z: -33, rot: 2.7, s: 1.6 },
        { key: 'rock', x: 24,  z: -10, rot: 0.2, s: 1.3 },
      ];

      // Add a lush surrounding ring of 32 Green & Golden Autumn Birch Trees + 12 Berry Bushes!
      const rand = window.PBRKit.seededRandom(4096);
      for (let i = 0; i < 32; i++) {
        const ang = (i / 32) * Math.PI * 2 + (rand() - 0.5) * 0.14;
        const rad = 25 + rand() * 20;
        const x = Math.cos(ang) * rad;
        const z = Math.sin(ang) * rad - 4;
        // Keep lake & front arrival sightline open
        if (x > 20 && Math.abs(z) < 15) continue;
        if (Math.abs(x) < 6 && z > 10) continue;
        placements.push({
          key: i % 3 === 0 ? 'tree_gold' : 'tree_green',
          x,
          z,
          rot: rand() * Math.PI * 2,
          s: 0.85 + rand() * 0.42,
        });
      }
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + 0.2;
        const rad = 17 + rand() * 14;
        const x = Math.cos(ang) * rad;
        const z = Math.sin(ang) * rad - 2;
        if (x > 20 && Math.abs(z) < 14) continue;
        placements.push({ key: 'bush', x, z, rot: rand() * Math.PI * 2, s: 0.9 + rand() * 0.4 });
      }

      const byKey = {};
      placements.forEach((p) => {
        if (!byKey[p.key]) byKey[p.key] = [];
        byKey[p.key].push(p);
      });

      let loadedTemplates = 0;
      catalog.forEach((spec) => {
        const list = byKey[spec.key];
        if (!list || list.length === 0) return;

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
              const clone = template.clone(true);
              const sc = baseScale * p.s;
              clone.scale.setScalar(sc);
              clone.position.set(-center.x * sc, -box.min.y * sc, -center.z * sc);

              const wrapper = new THREE.Group();
              wrapper.position.set(p.x, 0, p.z);
              wrapper.rotation.y = p.rot;
              wrapper.add(clone);

              // Clone materials per entity so each building can freeze / char / glow independently!
              const entityMats = [];
              const origColors = [];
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
                  o.userData.magicEntity = null; // assigned right below
                }
              });

              const entity = {
                id: this.entities.length,
                key: spec.key,
                label: spec.label,
                group: wrapper,
                mats: entityMats,
                origColors,
                debrisColor: spec.color,
                radius: Math.max(0.85, Math.max(size.x, size.z) * sc * 0.48),
                height: size.y * sc,
                mass: spec.mass * p.s,
                maxHp: spec.hp,
                hp: spec.hp,
                homePos: new THREE.Vector3(p.x, 0, p.z),
                homeRot: new THREE.Euler(0, p.rot, 0),
                vel: new THREE.Vector3(),
                angVel: new THREE.Vector3(),
                state: 'intact', // 'intact' | 'dynamic' | 'shattered'
                frozen: false,
                burning: false,
                burnTimer: 0,
                floatSeed: Math.random() * Math.PI * 2,
              };

              clone.traverse((o) => {
                if (o.isMesh) {
                  o.userData.magicEntity = entity;
                  this.entityMeshes.push(o);
                }
              });

              this.scene.add(wrapper);
              this.entities.push(entity);
            });

            loadedTemplates++;
            this.cb.onWorldProgress?.(loadedTemplates, catalog.length, this.entities.length);
          },
          undefined,
          () => {
            loadedTemplates++;
          }
        );
      });

      // Load Animated Wildlife (Stags & Foxes roaming the sunlit glade!) + Overhead Soaring Birds!
      this._loadAnimatedWildlife(loader);
    }

    _loadAnimatedWildlife(loader) {
      const spawnAnimal = (file, targetH, coords) => {
        loader.load(
          file,
          (gltf) => {
            coords.forEach((cfg, idx) => {
              const m = idx === 0 ? gltf.scene : gltf.scene.clone(true);
              m.updateMatrixWorld(true);
              const box = new THREE.Box3().setFromObject(m);
              const size = new THREE.Vector3();
              box.getSize(size);
              const sc = size.y > 0.001 ? targetH / size.y : 0.45;
              m.scale.setScalar(sc);
              m.position.y = -box.min.y * sc;
              m.traverse((o) => {
                if (o.isMesh) o.frustumCulled = false;
              });

              const wrap = new THREE.Group();
              wrap.position.set(cfg.cx, 0, cfg.cz);
              wrap.add(m);
              this.scene.add(wrap);

              const mixer = new THREE.AnimationMixer(m);
              const walkClip =
                (gltf.animations || []).find((c) => /walk/i.test(c.name)) ||
                (gltf.animations || [])[0];
              if (walkClip) {
                const act = mixer.clipAction(walkClip);
                act.time = idx * 0.7;
                act.play();
              }

              this.wildlife.push({
                wrap,
                mixer,
                cx: cfg.cx,
                cz: cfg.cz,
                rad: cfg.rad,
                speed: cfg.speed,
                phase: cfg.phase,
              });
            });
          },
          undefined,
          () => {}
        );
      };

      spawnAnimal('assets/world/Stag.glb', 2.05, [
        { cx: 18, cz: 18, rad: 6.5, speed: 0.24, phase: 0.4 },
        { cx: -22, cz: -18, rad: 7.5, speed: 0.21, phase: 2.7 },
      ]);
      spawnAnimal('assets/world/Fox.glb', 0.95, [
        { cx: 14, cz: -4, rad: 5.2, speed: 0.36, phase: 1.2 },
        { cx: -16, cz: 18, rad: 5.5, speed: 0.34, phase: 4.1 },
      ]);

      // Soaring Birds circling high above the Bell Tower!
      loader.load(
        'assets/models/Flamingo.glb',
        (gltf) => {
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
            this.wildlife.push({
              wrap,
              mixer,
              isBird: true,
              cx: 0,
              cz: -10,
              rad: 18 + i * 5.5,
              y: 19 + i * 3.0,
              speed: 0.32 + i * 0.06,
              phase: i * 1.6,
            });
          }
        },
        undefined,
        () => {}
      );
    }

    // ==================== WEATHER CONTROL ====================
    setWeather(indexOrId) {
      let idx = typeof indexOrId === 'number'
        ? ((indexOrId % WEATHERS.length) + WEATHERS.length) % WEATHERS.length
        : WEATHERS.findIndex((w) => w.id === indexOrId);
      if (idx < 0) idx = 0;
      this.weatherIdx = idx;
      this.targetWeather = WEATHERS[idx];
      this.audio?.playWeatherShift?.();
      this.cb.onWeatherChange?.(this.targetWeather);
      return this.targetWeather;
    }

    cycleWeather(dir = 1) {
      return this.setWeather(this.weatherIdx + dir);
    }

    // ==================== RAYCAST AIMING ====================
    raycastAim(camera, ndcX = 0, ndcY = 0) {
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);

      const hits = raycaster.intersectObjects(this.entityMeshes, false);
      for (const h of hits) {
        const ent = h.object.userData?.magicEntity;
        if (ent && ent.state !== 'shattered' && ent.group.visible) {
          return { point: h.point.clone(), entity: ent, distance: h.distance };
        }
      }
      const gHits = raycaster.intersectObject(this.terrainMesh, false);
      if (gHits.length > 0 && gHits[0].distance < 95) {
        return { point: gHits[0].point.clone(), entity: null, distance: gHits[0].distance };
      }
      const fallback = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, 26);
      fallback.y = Math.max(0.2, fallback.y);
      return { point: fallback, entity: null, distance: 26 };
    }

    // ==================== DESTRUCTION & SHATTER HELPERS ====================
    _spawnShockwave(pos, colorHex, maxRadius = 16, duration = 0.72) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.35, 36), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(pos.x, Math.max(0.14, pos.y + 0.12), pos.z);
      this.scene.add(mesh);
      this.activeShockwaves.push({ mesh, mat, life: 0, maxLife: duration, maxRadius });
    }

    _spawnCrater(pos, colorHex = 0xff5a18, radius = 4.2) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.glowTexFire,
        color: colorHex,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(pos.x, 0.09, pos.z);
      this.scene.add(mesh);
      this.activeCraters.push({ mesh, mat, life: 0, maxLife: 12.0 });
    }

    _spawnDebrisBurst(origin, count, colorHex, speed = 14, entityRef = null, icy = false) {
      let spawned = 0;
      for (let i = 0; i < this.debrisPool.length && spawned < count; i++) {
        const d = this.debrisPool[i];
        if (d.active) continue;
        d.active = true;
        d.life = 0;
        d.maxLife = 6.5 + Math.random() * 4.5;
        d.entityRef = entityRef;
        d.homePos.copy(origin);
        d.mesh.visible = true;
        d.mesh.position.set(
          origin.x + (Math.random() - 0.5) * 2.2,
          origin.y + 0.5 + Math.random() * 2.5,
          origin.z + (Math.random() - 0.5) * 2.2
        );
        d.mesh.scale.setScalar(0.55 + Math.random() * 1.15);
        d.mat.color.setHex(icy ? 0x9cf0ff : colorHex);
        d.mat.emissive.setHex(icy ? 0x1a78a8 : 0x000000);
        d.mat.emissiveIntensity = icy ? 0.45 : 0;
        d.mat.roughness = icy ? 0.15 : 0.78;

        const a = Math.random() * Math.PI * 2;
        const spd = speed * (0.45 + Math.random() * 0.85);
        d.vel.set(Math.cos(a) * spd, speed * (0.45 + Math.random() * 0.75), Math.sin(a) * spd);
        d.angVel.set((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
        spawned++;
      }
    }

    shatterEntity(ent, impulseDir = null, power = 16) {
      if (!ent || ent.state === 'shattered') return;
      ent.state = 'shattered';
      ent.group.visible = false;
      if (this.grabbedEntity === ent) this.grabbedEntity = null;

      const center = ent.group.position.clone().add(new THREE.Vector3(0, ent.height * 0.35, 0));
      const count = Math.min(20, Math.max(8, Math.round(ent.mass * 2.2)));
      this._spawnDebrisBurst(center, count, ent.debrisColor, power, ent, ent.frozen);
      this.audio?.playShatter?.(ent.frozen);
      this._notifyDestructionCount();
    }

    damageArea(center, radius, force = 18, shatterRadius = radius * 0.65, ignite = false) {
      this.entities.forEach((ent) => {
        if (ent.state === 'shattered') return;
        const pos = ent.group.position;
        const dist = pos.distanceTo(center);
        if (dist > radius + ent.radius) return;

        if (dist < shatterRadius + ent.radius * 0.5 || ent.frozen) {
          this.shatterEntity(ent, null, force);
        } else {
          // Launch entire building/tree/prop dynamically through the air!
          ent.state = 'dynamic';
          const dir = pos.clone().sub(center);
          dir.y = 0;
          if (dir.lengthSq() < 0.01) dir.set(Math.random() - 0.5, 0, Math.random() - 0.5);
          dir.normalize();
          const falloff = 1 - dist / (radius + ent.radius + 1);
          const spd = (force * (0.65 + falloff * 0.85)) / Math.sqrt(Math.max(1, ent.mass * 0.45));
          ent.vel.set(dir.x * spd, spd * 0.68 + 4.5, dir.z * spd);
          ent.angVel.set((Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 3.5);
          if (ignite) this.igniteEntity(ent);
          this._notifyDestructionCount();
        }
      });
    }

    freezeEntity(ent) {
      if (!ent || ent.state === 'shattered') return;
      ent.frozen = true;
      ent.burning = false;
      ent.mats.forEach((m) => {
        if (m.color) m.color.lerp(new THREE.Color(0x9ceeff), 0.72);
        if (m.emissive) {
          m.emissive.setHex(0x1e88c8);
          m.emissiveIntensity = 0.42;
        }
        if (m.roughness !== undefined) m.roughness = 0.14;
      });
    }

    igniteEntity(ent) {
      if (!ent || ent.state === 'shattered' || ent.burning) return;
      ent.burning = true;
      ent.frozen = false;
      ent.burnTimer = 0;
      ent.mats.forEach((m) => {
        if (m.emissive) {
          m.emissive.setHex(0xff3c08);
          m.emissiveIntensity = 0.35;
        }
      });

      // Attach flickering 3D fire sprites directly to the burning structure!
      const fireGroup = new THREE.Group();
      const flames = [];
      const flameCount = ent.mass > 4 ? 5 : 3;
      for (let i = 0; i < flameCount; i++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.glowTexFire,
            color: i % 2 === 0 ? 0xff7b1c : 0xffd242,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        const s = (ent.mass > 4 ? 3.2 : 1.7) * (0.75 + Math.random() * 0.5);
        sp.scale.set(s, s * 1.45, 1);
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

    // ==================== 10 MOVIE-GRADE MAGIC SPELLS ====================

    // 1) ⚡ 雷神天罚 · 指尖落雷 (Multi-Branching 3D Sky Lightning Bolt!)
    castLightning(targetPoint, hitEntity = null) {
      this.audio?.playLightning?.();
      this.shakeIntensity = Math.max(this.shakeIntensity, 1.35);
      this.cb.onFlash?.('#d6f2ff', 0.82);

      const start = new THREE.Vector3(
        targetPoint.x + (Math.random() - 0.5) * 9,
        52,
        targetPoint.z + (Math.random() - 0.5) * 9
      );

      const makeBoltMesh = (p0, p1, segs, jitter, radius, colorHex) => {
        const pts = [];
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const p = new THREE.Vector3().lerpVectors(p0, p1, t);
          if (i > 0 && i < segs) {
            const j = jitter * Math.sin(t * Math.PI);
            p.x += (Math.random() - 0.5) * j;
            p.z += (Math.random() - 0.5) * j;
          }
          pts.push(p);
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const geo = new THREE.TubeGeometry(curve, segs * 2, radius, 5, false);
        const mat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(geo, mat);
        this.scene.add(mesh);
        return { mesh, geo, mat, pts };
      };

      const groupMeshes = [];
      const mainCore = makeBoltMesh(start, targetPoint, 16, 4.8, 0.22, 0xffffff);
      const mainHalo = makeBoltMesh(start, targetPoint, 16, 4.8, 0.65, 0x4cd4ff);
      groupMeshes.push(mainCore, mainHalo);

      // 4 Jagged Branch Forks splitting off the main thunderbolt!
      for (let b = 0; b < 4; b++) {
        const idx = 3 + Math.floor(Math.random() * 10);
        const bStart = mainCore.pts[idx].clone();
        const bEnd = bStart.clone().add(
          new THREE.Vector3((Math.random() - 0.5) * 14, -8 - Math.random() * 14, (Math.random() - 0.5) * 14)
        );
        bEnd.y = Math.max(0.5, bEnd.y);
        groupMeshes.push(makeBoltMesh(bStart, bEnd, 7, 2.2, 0.1, 0x8beeff));
      }

      this.activeBolts.push({ parts: groupMeshes, life: 0, maxLife: 0.42 });

      this.magicLight.color.setHex(0x88e8ff);
      this.magicLight.position.set(targetPoint.x, targetPoint.y + 6, targetPoint.z);
      this.magicLight.intensity = 14;

      this._spawnShockwave(targetPoint, 0x6ce8ff, 14, 0.55);
      this._spawnCrater(targetPoint, 0x4cd4ff, 3.2);

      if (hitEntity) this.shatterEntity(hitEntity, null, 18);
      this.damageArea(targetPoint, 10.5, 16, 5.5, false);
    }

    // 2) 🌀 万象天引 · 念力抓取与抛掷 (Force / Doctor Strange Telekinesis!)
    startTelekinesis(entity, aimPoint) {
      if (!entity || entity.state === 'shattered') return false;
      this.grabbedEntity = entity;
      entity.state = 'dynamic';
      entity.vel.set(0, 0, 0);
      this.grabTargetPos.copy(aimPoint || entity.group.position).add(new THREE.Vector3(0, 2.5, 0));
      this.grabPrevPos.copy(entity.group.position);
      this.grabVelocity.set(0, 0, 0);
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
      ent.group.rotation.y += dt * 1.4;
      ent.group.rotation.x += (Math.sin(performance.now() * 0.004) * 0.14 - ent.group.rotation.x) * k;

      if (dt > 0.001) {
        this.grabVelocity.copy(ent.group.position).sub(this.grabPrevPos).divideScalar(dt).clampLength(0, 42);
      }

      // Update glowing curved arcane tractor tether between fingertip & grabbed object!
      const entCenter = ent.group.position.clone().add(new THREE.Vector3(0, ent.height * 0.35, 0));
      const mid = fingerWorldPos.clone().lerp(entCenter, 0.5);
      mid.y += 1.4;
      const curve = new THREE.QuadraticBezierCurve3(fingerWorldPos, mid, entCenter);
      this.tkLineGeo.setFromPoints(curve.getPoints(20));

      this.tkHalo.position.set(ent.group.position.x, ent.group.position.y + 0.2, ent.group.position.z);
      this.tkHalo.scale.setScalar(Math.max(0.7, ent.radius * 0.55));
      this.tkHalo.rotation.z += dt * 2.2;
    }

    releaseTelekinesis(cameraForward) {
      if (!this.grabbedEntity) return;
      const ent = this.grabbedEntity;
      this.grabbedEntity = null;
      this.tkLine.visible = false;
      this.tkHalo.visible = false;

      // Hurl violently forward + hand flick velocity!
      const launch = this.grabVelocity.clone().multiplyScalar(0.95);
      if (cameraForward) launch.addScaledVector(cameraForward, 26);
      launch.y = Math.max(launch.y, 7.5);
      ent.vel.copy(launch);
      ent.angVel.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
      this.audio?.playTelekinesisThrow?.();
      this._notifyDestructionCount();
    }

    // 3) ☄️ 天碍震星 · 陨石天降 (Blazing Magma Asteroid Strike!)
    castMeteor(targetPoint) {
      this.audio?.playMeteorWhoosh?.();
      const start = new THREE.Vector3(
        targetPoint.x + (Math.random() > 0.5 ? 24 : -24),
        52,
        targetPoint.z - 28
      );

      const group = new THREE.Group();
      group.position.copy(start);

      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(2.45, 1),
        new THREE.MeshStandardMaterial({
          color: 0x3b1c14,
          emissive: new THREE.Color(0xff4208),
          emissiveIntensity: 1.5,
          roughness: 0.8,
          flatShading: true,
        })
      );
      group.add(rock);

      const corona = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTexFire,
          color: 0xff9428,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      corona.scale.set(11.5, 11.5, 1);
      group.add(corona);

      this.scene.add(group);
      this.activeMeteors.push({
        group,
        rock,
        start: start.clone(),
        target: targetPoint.clone(),
        progress: 0,
        duration: 1.08,
      });
    }

    // 4) 🌪 风暴漩涡 · 28 米龙卷风召唤 (Roaring Custom-GLSL Tornado Funnel!)
    castTornado(targetPoint) {
      this.audio?.playTornado?.();
      const group = new THREE.Group();
      group.position.set(targetPoint.x, 0, targetPoint.z);

      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uAlpha: { value: 0.85 },
        },
        vertexShader: `
          varying vec2 vUv;
          uniform float uTime;
          void main() {
            vUv = uv;
            vec3 p = position;
            float sway = sin(uTime * 2.4 + vUv.y * 4.5) * 1.4 * vUv.y;
            p.x += sway;
            p.z += cos(uTime * 2.1 + vUv.y * 4.0) * 1.4 * vUv.y;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform float uTime;
          uniform float uAlpha;
          void main() {
            float spiral = sin(vUv.x * 26.0 - uTime * 11.0 + vUv.y * 18.0);
            float spiral2 = cos(vUv.x * 16.0 - uTime * 8.5 - vUv.y * 10.0);
            float streak = smoothstep(-0.2, 0.9, spiral * 0.65 + spiral2 * 0.35);
            float fade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
            vec3 col = mix(vec3(0.45, 0.75, 0.92), vec3(0.92, 0.98, 1.0), streak);
            gl_FragColor = vec4(col, fade * (0.28 + 0.52 * streak) * uAlpha);
          }
        `,
        transparent: true,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const funnelGeo = new THREE.CylinderGeometry(7.6, 1.4, 28, 28, 22, true);
      const funnel = new THREE.Mesh(funnelGeo, mat);
      funnel.position.y = 14;
      group.add(funnel);

      const innerFunnel = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 0.75, 26, 20, 14, true), mat);
      innerFunnel.position.y = 13;
      group.add(innerFunnel);

      this.scene.add(group);
      this.activeTornadoes.push({
        group,
        mat,
        life: 0,
        maxLife: 11.5,
        wanderAng: Math.random() * Math.PI * 2,
      });
    }

    // 5) ❄️ 冰封千里 · 绝对零度 (Chain of 14 Translucent Crystal Ice Spires + Deep Freeze!)
    castIceStorm(origin, dir) {
      this.audio?.playIceFreeze?.();
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.75);
      this.cb.onFlash?.('#b8f4ff', 0.45);

      const flatDir = new THREE.Vector3(dir.x, 0, dir.z).normalize();
      const right = new THREE.Vector3(-flatDir.z, 0, flatDir.x);

      const iceMat = new THREE.MeshStandardMaterial({
        color: 0xaef4ff,
        emissive: new THREE.Color(0x1e8ec8),
        emissiveIntensity: 0.55,
        roughness: 0.12,
        metalness: 0.22,
        transparent: true,
        opacity: 0.88,
        flatShading: true,
      });

      for (let i = 0; i < 14; i++) {
        const dist = 3.5 + i * 2.15;
        const side = (Math.random() - 0.5) * (1.8 + i * 0.28);
        const h = 2.4 + Math.random() * 4.8 + i * 0.14;
        const r = 0.45 + Math.random() * 0.65;
        const mesh = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), iceMat.clone());
        mesh.position.set(
          origin.x + flatDir.x * dist + right.x * side,
          -h * 0.5,
          origin.z + flatDir.z * dist + right.z * side
        );
        mesh.rotation.set((Math.random() - 0.5) * 0.32, Math.random() * Math.PI, (Math.random() - 0.5) * 0.32);
        this.scene.add(mesh);
        this.activeIceSpikes.push({
          mesh,
          targetY: h * 0.44,
          delay: i * 0.04,
          life: 0,
          maxLife: 11.0,
        });
      }

      // Freeze every building & tree along the frost wave!
      const center = origin.clone().addScaledVector(flatDir, 16);
      this._spawnShockwave(center, 0x8ef2ff, 22, 0.85);
      this.entities.forEach((ent) => {
        if (ent.state === 'shattered') return;
        if (ent.group.position.distanceTo(center) < 19) {
          this.freezeEntity(ent);
        }
      });
      this._notifyDestructionCount();

      if (this.targetWeather.id !== 'blizzard') {
        this.setWeather('blizzard');
      }
    }

    // 6) 🔥 龙息烈焰 · 熔岩火球 (Blazing Fireball Barrage + Persistent Building Ignition!)
    castFireball(origin, dir) {
      this.audio?.playFireball?.();
      const group = new THREE.Group();
      group.position.copy(origin).addScaledVector(dir, 1.3);

      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xfff4c2 })
      );
      group.add(core);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTexFire,
          color: 0xff6214,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.scale.set(2.8, 2.8, 1);
      group.add(halo);

      this.scene.add(group);
      this.activeFireballs.push({
        group,
        vel: dir.clone().normalize().multiplyScalar(36),
        life: 0,
        maxLife: 2.8,
      });
    }

    // 7) 🌌 反重力神域 · 万物浮空 / 轰然坠落!
    toggleAntiGravity(playerPos) {
      this.antiGravity = !this.antiGravity;
      this.audio?.playGravityWave?.(this.antiGravity);
      this.shakeIntensity = Math.max(this.shakeIntensity, this.antiGravity ? 0.7 : 1.55);
      this._spawnShockwave(playerPos, this.antiGravity ? 0xb56cff : 0xff7b28, 48, 1.15);
      this.cb.onFlash?.(this.antiGravity ? '#c88cff' : '#ffaa48', 0.45);

      this.entities.forEach((ent) => {
        if (ent.state === 'shattered') return;
        ent.state = 'dynamic';
        if (this.antiGravity) {
          ent.vel.y = 2.4 + Math.random() * 3.8;
          ent.angVel.set((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.7);
        } else {
          // Slam EVERYTHING straight back down to earth!
          ent.vel.y = -24 - Math.random() * 10;
        }
      });
      this._notifyDestructionCount();
      return this.antiGravity;
    }

    // 8) ⏳ 时间宝石 · 时间静止 (Doctor Strange Eye of Agamotto Time Freeze!)
    toggleTimeFreeze(camera) {
      this.timeFrozen = !this.timeFrozen;
      this.audio?.playTimeStop?.(this.timeFrozen);
      this.cb.onFlash?.('#42ffaa', 0.52);

      // Flash giant emerald Time Mandala right in front of the player!
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      this.timeMandala.position.copy(camera.position).addScaledVector(fwd, 3.6);
      this.timeMandala.quaternion.copy(camera.quaternion);
      this.timeMandala.visible = true;
      this.timeMandalaMat.opacity = 1.0;
      this.timeMandala.scale.setScalar(0.35);

      return this.timeFrozen;
    }

    // 9) 🔄 时间倒流 · 万物复原 (Rewind Every Ruined Building & Tree Back to Pristine Glory!)
    castTimeRewind(playerPos) {
      this.timeFrozen = false;
      this.antiGravity = false;
      this.rewinding = true;
      this.rewindTimer = 2.2;
      this.audio?.playTimeRewind?.();
      this.cb.onFlash?.('#52ffba', 0.55);
      this._spawnShockwave(playerPos, 0x3effa6, 52, 1.25);

      // Clear fires & restore shattered entities smoothly!
      this.activeFires.forEach((f) => f.ent.group.remove(f.group));
      this.activeFires = [];

      this.entities.forEach((ent) => {
        ent.hp = ent.maxHp;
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
          if (m.emissive) {
            m.emissive.setHex(0x1aff88);
            m.emissiveIntensity = 0.45;
          }
          if (m.roughness !== undefined) m.roughness = 0.72;
        });
      });
      this._notifyDestructionCount();
    }

    // 0) 🌍 地裂神柱 · 大地隆起 (Tectonic Basalt-Crystal Pillars Erupting from Earth!)
    castEarthPillars(origin, dir) {
      this.audio?.playEarthQuake?.();
      this.shakeIntensity = Math.max(this.shakeIntensity, 1.25);

      const flatDir = new THREE.Vector3(dir.x, 0, dir.z).normalize();
      for (let i = 0; i < 7; i++) {
        const dist = 5.0 + i * 3.8;
        const px = origin.x + flatDir.x * dist + (Math.random() - 0.5) * 1.4;
        const pz = origin.z + flatDir.z * dist + (Math.random() - 0.5) * 1.4;
        const h = 5.2 + i * 0.95 + Math.random() * 2.2;
        const r = 1.25 + Math.random() * 0.55;

        const mat = new THREE.MeshStandardMaterial({
          color: 0x3b3532,
          emissive: new THREE.Color(0xff6b1c),
          emissiveIntensity: 0.42,
          roughness: 0.85,
          flatShading: true,
        });
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r * 1.15, h, 6), mat);
        mesh.position.set(px, -h * 0.55, pz);
        mesh.rotation.y = Math.random() * Math.PI;
        this.scene.add(mesh);

        this.activeEarthPillars.push({
          mesh,
          targetY: h * 0.46,
          delay: i * 0.065,
          life: 0,
          maxLife: 13.0,
          launched: false,
          center: new THREE.Vector3(px, 0, pz),
        });
      }
    }

    // ==================== MAIN SIMULATION TICK ====================
    update(dt, elapsed, playerPos) {
      const cdt = Math.min(dt, 0.05);

      // Decay camera trauma & flash light
      this.shakeIntensity = Math.max(0, this.shakeIntensity - cdt * 1.85);
      if (this.magicLight.intensity > 0.02) {
        this.magicLight.intensity *= Math.exp(-cdt * 6.5);
      }

      // Animate giant emerald Time Mandala fade-out (always animates even during Time Freeze!)
      if (this.timeMandala.visible) {
        this.timeMandala.rotation.z += cdt * 2.4;
        this.timeMandala.scale.addScalar(cdt * 1.6);
        this.timeMandalaMat.opacity = Math.max(0, this.timeMandalaMat.opacity - cdt * 1.25);
        if (this.timeMandalaMat.opacity <= 0.01) this.timeMandala.visible = false;
      }

      // Smooth Weather Interpolation (sky shader, fog, lighting, aurora)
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

      const u = this.sky.uniforms;
      u.uZenith.value.copy(this.curWeatherColors.zenith);
      u.uHorizon.value.copy(this.curWeatherColors.horizon);
      u.uGround.value.copy(this.curWeatherColors.ground);
      u.uSunCol.value.copy(this.curWeatherColors.sunColor);
      u.uCloudCol.value.copy(this.curWeatherColors.cloudColor);
      u.uCloudOpacity.value += (w.cloudOpacity - u.uCloudOpacity.value) * wk;
      u.uStars.value += (w.starsOpacity - u.uStars.value) * wk;

      this.scene.fog.color.copy(this.curWeatherColors.fogColor);
      this.scene.fog.density += (w.fogDensity - this.scene.fog.density) * wk;
      this.hemiLight.color.copy(this.curWeatherColors.hemiSky);
      this.hemiLight.groundColor.copy(this.curWeatherColors.hemiGround);
      this.hemiLight.intensity += (w.hemiInt - this.hemiLight.intensity) * wk;
      this.dirLight.color.copy(this.curWeatherColors.dirColor);
      this.dirLight.intensity += (w.dirInt - this.dirLight.intensity) * wk;
      this.auroraMat.uniforms.uOpacity.value += (w.aurora - this.auroraMat.uniforms.uOpacity.value) * wk;

      this.rainField.material.opacity += (w.rain * 0.72 - this.rainField.material.opacity) * wk;
      this.snowField.material.opacity += (w.snow * 0.85 - this.snowField.material.opacity) * wk;
      this.emberField.material.opacity += (w.embers * 0.9 - this.emberField.material.opacity) * wk;
      this.pollenField.material.opacity += (w.pollen * 0.65 - this.pollenField.material.opacity) * wk;

      // IF TIME IS FROZEN: freeze ALL world motion, physics, meteors, rain, snow, flames & wildlife!
      if (this.timeFrozen) return;

      u.uTime.value = elapsed;
      this.auroraMat.uniforms.uTime.value = elapsed;
      this.lake.uniforms.uTime.value = elapsed;
      this.mist.uniforms.uTime.value = elapsed;
      this.plazaRune.rotation.z = elapsed * 0.16;

      // Ambient storm lightning & blood-moon meteors!
      if (w.id === 'storm') {
        this.ambientLightningTimer -= cdt;
        if (this.ambientLightningTimer <= 0) {
          this.ambientLightningTimer = 3.2 + Math.random() * 4.5;
          const ang = Math.random() * Math.PI * 2;
          const r = 34 + Math.random() * 24;
          const pt = new THREE.Vector3(Math.cos(ang) * r, 0, Math.sin(ang) * r);
          this.castLightning(pt, null);
        }
      } else if (w.id === 'bloodmoon') {
        this.ambientMeteorTimer -= cdt;
        if (this.ambientMeteorTimer <= 0) {
          this.ambientMeteorTimer = 3.8 + Math.random() * 4.0;
          const ang = Math.random() * Math.PI * 2;
          const r = 28 + Math.random() * 22;
          this.castMeteor(new THREE.Vector3(Math.cos(ang) * r, 0, Math.sin(ang) * r));
        }
      }

      // Step weather particle fields
      this._stepField(this.rainField, cdt, 4.2, -32, 0);
      this._stepField(this.snowField, cdt, 2.2, -4.5, Math.sin(elapsed) * 1.4);
      this._stepField(this.emberField, cdt, 1.5, 4.8, 0.8);
      this._stepField(this.pollenField, cdt, 0.4, 0.55, Math.cos(elapsed * 0.8) * 0.4);

      // Update animated wildlife & birds
      this.wildlife.forEach((a) => {
        a.mixer.update(cdt);
        const t = elapsed * a.speed + a.phase;
        const nx = a.cx + Math.cos(t) * a.rad;
        const nz = a.cz + Math.sin(t) * a.rad;
        const dx = nx - a.wrap.position.x;
        const dz = nz - a.wrap.position.z;
        a.wrap.position.set(nx, a.isBird ? a.y + Math.sin(elapsed * 1.8 + a.phase) * 1.4 : 0, nz);
        if (dx * dx + dz * dz > 1e-6) {
          a.wrap.rotation.y = Math.atan2(dx, dz);
        }
      });

      // Update Time Rewind reconstruction!
      if (this.rewinding) {
        this.rewindTimer -= cdt;
        const rk = 1 - Math.exp(-cdt * 4.2);
        this.entities.forEach((ent) => {
          ent.group.position.lerp(ent.homePos, rk);
          ent.group.rotation.x += (ent.homeRot.x - ent.group.rotation.x) * rk;
          ent.group.rotation.y += (ent.homeRot.y - ent.group.rotation.y) * rk;
          ent.group.rotation.z += (ent.homeRot.z - ent.group.rotation.z) * rk;
          const sc = ent.group.scale.x + (1 - ent.group.scale.x) * rk;
          ent.group.scale.setScalar(sc);
        });
        if (this.rewindTimer <= 0) {
          this.rewinding = false;
          this.entities.forEach((ent) => {
            ent.state = 'intact';
            ent.group.position.copy(ent.homePos);
            ent.group.rotation.copy(ent.homeRot);
            ent.group.scale.setScalar(1);
            ent.mats.forEach((m) => {
              if (m.emissive) m.emissiveIntensity = 0;
            });
          });
          this._notifyDestructionCount();
        }
      } else {
        // Step Dynamic Physics Entities (Telekinesis thrown buildings, Anti-Gravity floating town, Tornado suction!)
        this.entities.forEach((ent) => {
          if (ent === this.grabbedEntity || ent.state !== 'dynamic') return;
          if (this.antiGravity) {
            const targetY = 5.5 + Math.sin(elapsed * 0.9 + ent.floatSeed) * 3.8 + (ent.id % 5) * 1.4;
            ent.vel.y += (targetY - ent.group.position.y) * cdt * 1.6;
            ent.vel.multiplyScalar(Math.exp(-cdt * 1.1));
          } else {
            ent.vel.y -= 26.0 * cdt;
          }
          ent.group.position.addScaledVector(ent.vel, cdt);
          ent.group.rotation.x += ent.angVel.x * cdt;
          ent.group.rotation.y += ent.angVel.y * cdt;
          ent.group.rotation.z += ent.angVel.z * cdt;

          // Ground collision + high-speed slam shatter!
          if (!this.antiGravity && ent.group.position.y <= 0) {
            ent.group.position.y = 0;
            const impactSpeed = Math.abs(ent.vel.y) + Math.hypot(ent.vel.x, ent.vel.z) * 0.5;
            if (impactSpeed > 18) {
              this.shatterEntity(ent, null, Math.min(22, impactSpeed * 0.85));
              this._spawnShockwave(ent.group.position, 0xffaa38, 9, 0.45);
              this.shakeIntensity = Math.max(this.shakeIntensity, 0.55);
            } else {
              ent.vel.y = -ent.vel.y * 0.28;
              ent.vel.x *= 0.65;
              ent.vel.z *= 0.65;
              ent.angVel.multiplyScalar(0.6);
              if (ent.vel.lengthSq() < 0.15) {
                ent.vel.set(0, 0, 0);
                ent.angVel.set(0, 0, 0);
              }
            }
          }

          // Chain-reaction mid-air collision when a flung object slams into another intact building!
          if (ent.vel.lengthSq() > 64) {
            for (const other of this.entities) {
              if (other === ent || other.state === 'shattered') continue;
              if (ent.group.position.distanceTo(other.group.position) < ent.radius + other.radius) {
                this.shatterEntity(other, null, 16);
                this._spawnShockwave(other.group.position, 0xff9830, 10, 0.5);
                this.shakeIntensity = Math.max(this.shakeIntensity, 0.7);
                break;
              }
            }
          }
        });
      }

      // Update Lightning Bolts
      for (let i = this.activeBolts.length - 1; i >= 0; i--) {
        const b = this.activeBolts[i];
        b.life += cdt;
        const alpha = Math.max(0, 1 - b.life / b.maxLife);
        b.parts.forEach((p) => (p.mat.opacity = alpha * (0.7 + Math.random() * 0.3)));
        if (b.life >= b.maxLife) {
          b.parts.forEach((p) => {
            this.scene.remove(p.mesh);
            p.geo.dispose();
            p.mat.dispose();
          });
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
        if (Math.random() < 0.65) {
          this._spawnDebrisBurst(m.group.position, 1, 0xff5a18, 4.5);
        }
        if (t >= 1) {
          // APOCALYPTIC METEOR DETONATION!!
          this.audio?.playMeteorStrike?.();
          this.shakeIntensity = Math.max(this.shakeIntensity, 1.9);
          this.cb.onFlash?.('#ffaa44', 0.88);
          this.magicLight.color.setHex(0xff6b1c);
          this.magicLight.position.set(m.target.x, m.target.y + 8, m.target.z);
          this.magicLight.intensity = 18;
          this._spawnShockwave(m.target, 0xff6218, 30, 1.05);
          this._spawnShockwave(m.target, 0xffe484, 18, 0.65);
          this._spawnCrater(m.target, 0xff4210, 7.2);
          this._spawnDebrisBurst(m.target, 28, 0xff6824, 24);
          this.damageArea(m.target, 22, 26, 12.5, true);

          this.scene.remove(m.group);
          this.activeMeteors.splice(i, 1);
        }
      }

      // Update Fireballs
      for (let i = this.activeFireballs.length - 1; i >= 0; i--) {
        const fb = this.activeFireballs[i];
        fb.life += cdt;
        fb.group.position.addScaledVector(fb.vel, cdt);

        let hit = fb.group.position.y <= 0.35;
        let hitEnt = null;
        if (!hit) {
          for (const ent of this.entities) {
            if (ent.state === 'shattered') continue;
            const c = ent.group.position.clone().add(new THREE.Vector3(0, ent.height * 0.4, 0));
            if (fb.group.position.distanceTo(c) < ent.radius + 1.1) {
              hit = true;
              hitEnt = ent;
              break;
            }
          }
        }
        if (hit || fb.life >= fb.maxLife) {
          if (hit) {
            this.magicLight.color.setHex(0xff5e18);
            this.magicLight.position.copy(fb.group.position);
            this.magicLight.intensity = 10;
            this._spawnShockwave(fb.group.position, 0xff6b18, 10, 0.52);
            this._spawnDebrisBurst(fb.group.position, 10, 0xff7224, 13);
            if (hitEnt) this.igniteEntity(hitEnt);
            this.damageArea(fb.group.position, 8.5, 13, 3.8, true);
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.65);
          }
          this.scene.remove(fb.group);
          this.activeFireballs.splice(i, 1);
        }
      }

      // Update Tornadoes (sucking nearby trees, barrels, carts & debris into spinning aerial vortex!)
      for (let i = this.activeTornadoes.length - 1; i >= 0; i--) {
        const tn = this.activeTornadoes[i];
        tn.life += cdt;
        tn.mat.uniforms.uTime.value = elapsed;
        tn.mat.uniforms.uAlpha.value = tn.life > tn.maxLife - 1.5 ? Math.max(0, (tn.maxLife - tn.life) / 1.5) : 0.88;
        tn.wanderAng += Math.sin(elapsed * 0.7 + i) * cdt * 0.6;
        tn.group.position.x += Math.cos(tn.wanderAng) * 4.5 * cdt;
        tn.group.position.z += Math.sin(tn.wanderAng) * 4.5 * cdt;

        // Pull nearby entities into swirling upward vortex!
        const tPos = tn.group.position;
        this.entities.forEach((ent) => {
          if (ent === this.grabbedEntity || ent.state === 'shattered') return;
          const dx = tPos.x - ent.group.position.x;
          const dz = tPos.z - ent.group.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 17) {
            ent.state = 'dynamic';
            const pull = (1 - dist / 17) * 28 / Math.sqrt(Math.max(1, ent.mass * 0.35));
            const invD = 1 / (dist + 0.5);
            // Tangential swirl + inward pull + upward lift!
            ent.vel.x += (dx * invD * 0.55 - dz * invD * 1.15) * pull * cdt;
            ent.vel.z += (dz * invD * 0.55 + dx * invD * 1.15) * pull * cdt;
            ent.vel.y += (18 - ent.group.position.y * 0.7) * cdt * 1.5;
            ent.angVel.y = 4.2;
          }
        });

        if (tn.life >= tn.maxLife) {
          this.scene.remove(tn.group);
          this.activeTornadoes.splice(i, 1);
        }
      }

      // Update Erupting Ice Spikes
      for (let i = this.activeIceSpikes.length - 1; i >= 0; i--) {
        const sp = this.activeIceSpikes[i];
        sp.life += cdt;
        if (sp.life > sp.delay) {
          if (sp.life < sp.maxLife - 1.2) {
            sp.mesh.position.y += (sp.targetY - sp.mesh.position.y) * Math.min(1, cdt * 14);
          } else {
            sp.mesh.position.y -= cdt * 6.5;
          }
        }
        if (sp.life >= sp.maxLife) {
          this.scene.remove(sp.mesh);
          sp.mesh.geometry.dispose();
          sp.mesh.material.dispose();
          this.activeIceSpikes.splice(i, 1);
        }
      }

      // Update Erupting Earth Pillars
      for (let i = this.activeEarthPillars.length - 1; i >= 0; i--) {
        const ep = this.activeEarthPillars[i];
        ep.life += cdt;
        if (ep.life > ep.delay) {
          if (!ep.launched) {
            ep.launched = true;
            this._spawnShockwave(ep.center, 0xff8c28, 7.5, 0.45);
            this.damageArea(ep.center, 6.2, 20, 2.2, false);
          }
          if (ep.life < ep.maxLife - 1.5) {
            ep.mesh.position.y += (ep.targetY - ep.mesh.position.y) * Math.min(1, cdt * 12);
          } else {
            ep.mesh.position.y -= cdt * 5.0;
          }
        }
        if (ep.life >= ep.maxLife) {
          this.scene.remove(ep.mesh);
          ep.mesh.geometry.dispose();
          ep.mesh.material.dispose();
          this.activeEarthPillars.splice(i, 1);
        }
      }

      // Update Persistent Flames on Burning Structures
      for (let i = this.activeFires.length - 1; i >= 0; i--) {
        const f = this.activeFires[i];
        if (f.ent.state === 'shattered' || !f.ent.burning) {
          f.ent.group.remove(f.group);
          this.activeFires.splice(i, 1);
          continue;
        }
        f.ent.burnTimer += cdt;
        f.flames.forEach((fl) => {
          fl.sp.position.y = fl.baseY + Math.sin(elapsed * 10 + fl.phase) * 0.25;
          fl.sp.material.opacity = 0.7 + Math.sin(elapsed * 14 + fl.phase) * 0.22;
        });
        if (f.ent.burnTimer > 9.5) {
          // Burned down completely -> collapses into ash & glowing debris!
          this.shatterEntity(f.ent, null, 11);
        }
      }

      // Update Shockwaves & Craters
      for (let i = this.activeShockwaves.length - 1; i >= 0; i--) {
        const sw = this.activeShockwaves[i];
        sw.life += cdt;
        const p = Math.min(1, sw.life / sw.maxLife);
        sw.mesh.scale.setScalar(1 + p * sw.maxRadius);
        sw.mat.opacity = (1 - p) * (1 - p) * 0.9;
        if (p >= 1) {
          this.scene.remove(sw.mesh);
          sw.mesh.geometry.dispose();
          sw.mat.dispose();
          this.activeShockwaves.splice(i, 1);
        }
      }
      for (let i = this.activeCraters.length - 1; i >= 0; i--) {
        const cr = this.activeCraters[i];
        cr.life += cdt;
        if (cr.life > cr.maxLife - 2.5) {
          cr.mat.opacity = Math.max(0, ((cr.maxLife - cr.life) / 2.5) * 0.85);
        }
        if (cr.life >= cr.maxLife) {
          this.scene.remove(cr.mesh);
          cr.mesh.geometry.dispose();
          cr.mat.dispose();
          this.activeCraters.splice(i, 1);
        }
      }

      // Update Pooled Physics Debris Chunks (also reacts to Anti-Gravity & Time Rewind!)
      for (let i = 0; i < this.debrisPool.length; i++) {
        const d = this.debrisPool[i];
        if (!d.active) continue;
        d.life += cdt;
        if (this.rewinding) {
          d.mesh.position.lerp(d.homePos, Math.min(1, cdt * 6.5));
          d.mesh.scale.multiplyScalar(Math.exp(-cdt * 3.0));
        } else {
          if (this.antiGravity) {
            d.vel.y += (8 - d.mesh.position.y) * cdt * 1.4;
          } else {
            d.vel.y -= 28 * cdt;
          }
          d.mesh.position.addScaledVector(d.vel, cdt);
          d.mesh.rotation.x += d.angVel.x * cdt;
          d.mesh.rotation.y += d.angVel.y * cdt;
          d.mesh.rotation.z += d.angVel.z * cdt;
          if (!this.antiGravity && d.mesh.position.y < 0.25) {
            d.mesh.position.y = 0.25;
            d.vel.y = -d.vel.y * 0.35;
            d.vel.x *= 0.72;
            d.vel.z *= 0.72;
          }
        }
        if (d.life >= d.maxLife || (this.rewinding && d.mesh.scale.x < 0.08)) {
          d.active = false;
          d.mesh.visible = false;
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
        if (y < 0) y = maxH;
        if (y > maxH) y = 0;
        if (x < -half) x = half;
        if (x > half) x = -half;
        if (z < -half) z = half;
        if (z > half) z = -half;
        pos.setXYZ(i, x, y, z);
      }
      pos.needsUpdate = true;
    }
  }

  window.MAGIC_WEATHERS = WEATHERS;
  window.MagicSanctumWorld = MagicSanctumWorld;
})();
