// 《神明指尖 · 浮空秘境》 — 100% Real Site-Sourced Scene & VFX World Engine
// Scene: Three.js Official LittlestTokyo.glb (Draco + Animated Tram & Wind Turbine) + Official Sky.js + Official Water.js
// VFX: 100% OpenGameArt.org CC0 Flipbooks + Kenney.nl CC0 Particle Atlas + Shadertoy GLSL Shaders (ZERO fake procedural spell meshes!)
(function () {
  const MAGIC_ELEMENTS = [
    {
      id: 'fire',
      name: '炎',
      title: '炽焰',
      icon: '🔥',
      colorHex: 0xff6e28,
      cssColor: '#ff7d38',
      finger: '弯大拇指',
      key: '1',
      pointSpell: { name: '炎印爆裂', cd: 2.6, tier: 'B' },
      palmSpell:  { name: '烈焰核爆', cd: 8.5, tier: 'S' },
      fistSpell:  { name: '炽焰掌控', cd: 1.5, tier: 'U' },
    },
    {
      id: 'lightning',
      name: '雷',
      title: '雷霆',
      icon: '⚡',
      colorHex: 0x52c8ff,
      cssColor: '#56d2ff',
      finger: '拇指+食指',
      key: '2',
      pointSpell: { name: '天罚落雷', cd: 2.8, tier: 'B' },
      palmSpell:  { name: '雷球天阵', cd: 7.5, tier: 'A' },
      fistSpell:  { name: '雷电掌控', cd: 1.5, tier: 'U' },
    },
    {
      id: 'ice',
      name: '冰',
      title: '霜华',
      icon: '❄️',
      colorHex: 0x7ae6ff,
      cssColor: '#82ebff',
      finger: '拇指+中指',
      key: '3',
      pointSpell: { name: '极寒光柱', cd: 2.6, tier: 'C' },
      palmSpell:  { name: '冰河天瀑', cd: 7.5, tier: 'A' },
      fistSpell:  { name: '寒霜掌控', cd: 1.5, tier: 'U' },
    },
    {
      id: 'cosmos',
      name: '空',
      title: '虚界',
      icon: '🌌',
      colorHex: 0xb66eff,
      cssColor: '#c484ff',
      finger: '拇指+无名指',
      key: '4',
      pointSpell: { name: '虚式黑洞', cd: 9.0, tier: 'S' },
      palmSpell:  { name: '深渊暗雷', cd: 7.5, tier: 'A' },
      fistSpell:  { name: '时间静止', cd: 3.5, tier: 'U' },
    },
    {
      id: 'nature',
      name: '风',
      title: '时光',
      icon: '🌪',
      colorHex: 0x45f0a8,
      cssColor: '#50f5b2',
      finger: '拇指+小指',
      key: '5',
      pointSpell: { name: '双炎风旋', cd: 2.8, tier: 'C' },
      palmSpell:  { name: '万象天域', cd: 2.5, tier: 'U' },
      fistSpell:  { name: '时光平移', cd: 0,   tier: 'U' },
    },
  ];

  const MAGIC_WEATHERS = [
    {
      id: 'sunny', name: '晴空海城', icon: '☀️',
      elev: 28, azim: 142, turbidity: 3.2, rayleigh: 1.55, mie: 0.005, mieG: 0.80,
      sunCol: 0xfff3dc, sunInt: 1.45, hemiSky: 0x8cc8ff, hemiGnd: 0x50625a, hemiInt: 0.85,
      fogCol: 0xaad2ef, fogDensity: 0.0038, waterCol: 0x165e84, waterSun: 0xffeed0, exposure: 0.98,
    },
    {
      id: 'sunset', name: '夕阳黄金', icon: '🌅',
      elev: 6.5, azim: 168, turbidity: 8.5, rayleigh: 2.8, mie: 0.012, mieG: 0.86,
      sunCol: 0xff9b52, sunInt: 1.55, hemiSky: 0xffa874, hemiGnd: 0x3b2c44, hemiInt: 0.78,
      fogCol: 0xbd7764, fogDensity: 0.0046, waterCol: 0x2a3b5c, waterSun: 0xffa860, exposure: 0.94,
    },
    {
      id: 'night', name: '星夜霓虹', icon: '🌌',
      elev: -1.5, azim: 195, turbidity: 1.5, rayleigh: 0.35, mie: 0.003, mieG: 0.72,
      sunCol: 0x7aa4ff, sunInt: 0.72, hemiSky: 0x2b3e78, hemiGnd: 0x161a2e, hemiInt: 0.68,
      fogCol: 0x121933, fogDensity: 0.0052, waterCol: 0x0a1c36, waterSun: 0x7eb4ff, exposure: 0.92,
    },
    {
      id: 'storm', name: '雷暴狂风', icon: '⛈',
      elev: 12, azim: 125, turbidity: 14.0, rayleigh: 0.75, mie: 0.02, mieG: 0.65,
      sunCol: 0x99b8d8, sunInt: 0.82, hemiSky: 0x455a72, hemiGnd: 0x1c2530, hemiInt: 0.72,
      fogCol: 0x2d3b4d, fogDensity: 0.0068, waterCol: 0x112b3d, waterSun: 0x8bb6dd, exposure: 0.90,
    },
    {
      id: 'snow', name: '凛冬雪夜', icon: '❄️',
      elev: 16, azim: 155, turbidity: 2.0, rayleigh: 0.95, mie: 0.006, mieG: 0.75,
      sunCol: 0xd4ecff, sunInt: 1.15, hemiSky: 0x94c6ea, hemiGnd: 0x384e68, hemiInt: 0.88,
      fogCol: 0x769ec4, fogDensity: 0.0055, waterCol: 0x143e60, waterSun: 0xcbe8ff, exposure: 0.96,
    },
  ];

  // Elemental Reactions Table (Genshin-inspired high-impact combos!)
  const REACTIONS = {
    'fire+ice':       { name: '🔥 融化 ×2.0', mult: 2.0, color: '#ff944d' },
    'ice+fire':       { name: '🔥 融化 ×2.0', mult: 2.0, color: '#ff944d' },
    'fire+lightning': { name: '💥 超载 ×1.8', mult: 1.8, color: '#ff66aa' },
    'lightning+fire': { name: '💥 超载 ×1.8', mult: 1.8, color: '#ff66aa' },
    'ice+lightning':  { name: '⚡ 超导 ×1.6', mult: 1.6, color: '#8ee6ff' },
    'lightning+ice':  { name: '⚡ 超导 ×1.6', mult: 1.6, color: '#8ee6ff' },
    'cosmos+fire':    { name: '🌌 虚空坍缩 ×2.2', mult: 2.2, color: '#d48cff' },
    'cosmos+lightning': { name: '🌌 虚空坍缩 ×2.2', mult: 2.2, color: '#d48cff' },
    'cosmos+ice':     { name: '🌌 虚空坍缩 ×2.2', mult: 2.2, color: '#d48cff' },
    'nature+fire':    { name: '🌪 炽炎扩散 ×1.5', mult: 1.5, color: '#68ffba' },
    'nature+lightning': { name: '🌪 雷霆扩散 ×1.5', mult: 1.5, color: '#68ffba' },
    'nature+ice':     { name: '🌪 冰霜扩散 ×1.5', mult: 1.5, color: '#68ffba' },
  };

  class MagicSanctumWorld {
    constructor(renderer, audio, callbacks = {}) {
      this.renderer = renderer;
      this.audio = audio;
      this.cb = callbacks;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0xaad2ef, 0.0038);

      this.elapsed = 0;
      this.timeFrozen = false;
      this.shakeMag = 0;
      this.weatherIdx = 0;
      this.cityMixer = null;
      this.cityAction = null;
      this.cityClipDur = 4.0;
      this.cityAnimTime = 0;
      this.cityGroup = null;
      this.cityCenter = new THREE.Vector3(0, 7.5, -14);
      this.cityReady = false;

      // Real-Asset VFX Engines
      this.particles = new window.MagicVFXAtlas.PooledParticleEngine(this.scene);
      this.flipbooks = new window.FlipbookVFXEngine(this.scene, 56);
      this.fct = new window.MagicVFXAtlas.FloatingCombatText();

      // Active Shadertoy FX (Black Holes & Fire Slashes)
      this.shaderFx = [];

      // Shared Kenney textures for HUD/Beacon/Sigils
      this.magicTex = new THREE.TextureLoader().load('assets/vfx/magic_05.png');
      this.glowTexGold = new THREE.TextureLoader().load('assets/vfx/spark_06.png');

      // Time-Scrub state (damped horizontal slide controls BOTH Littlest Tokyo tram/turbine AND Spirit Targets!)
      this.timeScrub = {
        active: false,
        progress: 1.0,
        targetProgress: 1.0,
        lastTickAt: 0,
      };

      // Interactive Floating Arcane Spirit Targets around Littlest Tokyo
      this.targets = [];
      this.grabbedTarget = null;
      this.trial = {
        active: false,
        wave: 1,
        maxWaves: 3,
        score: 0,
        combo: 0,
        maxCombo: 0,
        reactions: 0,
        comboTimer: 0,
      };

      this._setupLightingAndEnvironment();
      this._setupSkyAndOcean();
      this._loadLittlestTokyo();
      this._spawnArcaneTargets(false);
    }

    _setupLightingAndEnvironment() {
      this.hemiLight = new THREE.HemisphereLight(0x8cc8ff, 0x50625a, 0.85);
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight(0xfff3dc, 1.45);
      this.sunLight.position.set(36, 48, 28);
      this.scene.add(this.sunLight);

      // Soft cool rim light so Littlest Tokyo's anime facades always have studio depth
      this.rimLight = new THREE.DirectionalLight(0x84b8ff, 0.55);
      this.rimLight.position.set(-34, 22, -32);
      this.scene.add(this.rimLight);

      // Build crisp PMREM studio environment map for LittlestTokyo PBR materials
      if (window.PBRKit && window.PBRKit.buildSceneEnvMap) {
        try {
          this.scene.environment = window.PBRKit.buildSceneEnvMap(this.renderer, {
            zenith: '#4c94e8',
            horizon: '#e8d8c2',
            ground: '#2b3e52',
          });
        } catch (_) {}
      }
    }

    _setupSkyAndOcean() {
      // 1) Three.js Official Preetham Physical Sky (Sky.js)
      this.sunVec = new THREE.Vector3();
      if (THREE.Sky) {
        this.sky = new THREE.Sky();
        this.sky.scale.setScalar(1000);
        this.scene.add(this.sky);
      }

      // 2) Three.js Official Real-Time Mirror Reflective Ocean (Water.js + waternormals.jpg)
      const waterNormals = new THREE.TextureLoader().load('assets/env/waternormals.jpg', (t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
      });
      if (THREE.Water) {
        this.water = new THREE.Water(new THREE.PlaneGeometry(680, 680), {
          textureWidth: 256,
          textureHeight: 256,
          waterNormals,
          sunDirection: new THREE.Vector3(0.5, 0.6, 0.5),
          sunColor: 0xffeed0,
          waterColor: 0x165e84,
          distortionScale: 2.2,
          fog: true,
        });
        this.water.rotation.x = -Math.PI * 0.5;
        this.water.position.y = -0.2;
        this.scene.add(this.water);
      }

      this.applyWeather(0, true);
    }

    _loadLittlestTokyo() {
      this.cb.onWorldProgress?.(1, 4, '正在加载 Three.js 精品场景 LittlestTokyo...');
      const loader = window.PBRKit?.getGLTFLoader?.();
      if (!loader) {
        this.cb.onWorldProgress?.(4, 4, '场景就绪');
        return;
      }

      loader.load(
        'assets/scenes/LittlestTokyo.glb',
        (gltf) => {
          const model = gltf.scene;
          // Measure raw bounding box & normalize cleanly to ~42m wide hero diorama above the ocean!
          model.updateMatrixWorld(true);
          const rawBox = new THREE.Box3().setFromObject(model);
          const rawSize = new THREE.Vector3();
          const rawCenter = new THREE.Vector3();
          rawBox.getSize(rawSize);
          rawBox.getCenter(rawCenter);

          const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
          const targetSpan = 36.0;
          const sc = targetSpan / maxDim;

          const holder = new THREE.Group();
          model.scale.setScalar(sc);
          model.position.set(
            -rawCenter.x * sc,
            -rawBox.min.y * sc,
            -rawCenter.z * sc
          );

          // Enhance materials lightly for crisp ACES daylight / twilight readability
          model.traverse((obj) => {
            if (obj.isMesh && obj.material) {
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              mats.forEach((m) => {
                if (m.envMapIntensity !== undefined) m.envMapIntensity = 0.72;
                m.needsUpdate = true;
              });
            }
          });

          holder.add(model);
          holder.position.set(0, 0.3, -14);
          holder.rotation.y = -0.32; // Iconic 3/4 streetcar & shop-sign showcase angle!
          this.scene.add(holder);
          this.cityGroup = holder;

          // Measure final world center for targeting & framing
          holder.updateMatrixWorld(true);
          const worldBox = new THREE.Box3().setFromObject(holder);
          worldBox.getCenter(this.cityCenter);
          this.cityRadius = worldBox.getSize(new THREE.Vector3()).length() * 0.42;

          // Activate Littlest Tokyo's built-in tram & wind turbine animation!
          if (gltf.animations && gltf.animations.length > 0) {
            this.cityMixer = new THREE.AnimationMixer(model);
            this.cityAction = this.cityMixer.clipAction(gltf.animations[0]);
            this.cityClipDur = gltf.animations[0].duration || 4.0;
            this.cityAction.play();
          }

          this.cityReady = true;
          this.cb.onWorldProgress?.(4, 4, '浮空秘境加载完成');
        },
        (xhr) => {
          if (xhr && xhr.total > 0) {
            const p = Math.min(3.8, 1 + (xhr.loaded / xhr.total) * 2.8);
            this.cb.onWorldProgress?.(p, 4, `正在加载实景建筑 ${Math.round((xhr.loaded / xhr.total) * 100)}%`);
          }
        },
        (err) => {
          console.error('Failed to load LittlestTokyo.glb:', err);
          this.cb.onWorldProgress?.(4, 4, '场景加载异常，已降级启动');
        }
      );
    }

    _spawnArcaneTargets(isTrialWave = false) {
      // Clear previous targets cleanly
      this.targets.forEach((t) => {
        if (t.flipSlot) this.flipbooks.kill(t.flipSlot);
      });
      this.targets = [];
      this.grabbedTarget = null;

      // Place sleek floating Arcane Spirit Targets around Littlest Tokyo's skyline, balconies & bay
      // Rendered 100% by real OpenGameArt Flipbooks (wind_aura / lightning_orb / fire_seal)!
      const count = isTrialWave ? (5 + this.trial.wave * 2) : 8;
      const presets = [
        { name: '炽炎灵核', flip: 'fire_seal',     tint: 0xff8a3c, aura: 'fire',      hp: 100 },
        { name: '雷霆灵核', flip: 'lightning_orb', tint: 0x62d6ff, aura: 'lightning', hp: 110 },
        { name: '霜华灵核', flip: 'wind_aura',     tint: 0x7eeeff, aura: 'ice',       hp: 100 },
        { name: '虚界灵核', flip: 'void_collapse', tint: 0xc878ff, aura: 'cosmos',    hp: 130 },
        { name: '风岚灵核', flip: 'wind_aura',     tint: 0x52ffb8, aura: 'nature',    hp: 95  },
      ];

      for (let i = 0; i < count; i++) {
        const pre = presets[i % presets.length];
        // Position floating Spirit Targets in a panoramic arc in front of & above Littlest Tokyo so ZERO are hidden behind walls!
        const frac = count > 1 ? (i / (count - 1)) : 0.5;
        const ang = -0.35 + frac * (Math.PI + 0.7);
        const rad = 18.5 + (i % 3) * 3.8;
        const baseY = 8.5 + (i % 3) * 5.2;
        const pos = new THREE.Vector3(
          Math.cos(ang) * rad,
          baseY,
          -12 + Math.sin(ang) * rad * 0.78
        );
        const maxHp = Math.round(pre.hp * (isTrialWave ? (0.9 + this.trial.wave * 0.25) : 1.0));
        const slot = this.flipbooks.spawn(pre.flip, pos, {
          scale: 4.6,
          loops: 0,
          fps: 18,
          tint: pre.tint,
          gain: 1.48,
          persistentId: `target_${i}`,
        });

        this.targets.push({
          id: `target_${i}`,
          name: pre.name,
          flipKey: pre.flip,
          tint: pre.tint,
          pos: pos.clone(),
          homePos: pos.clone(),
          vel: new THREE.Vector3(),
          radius: 3.2,
          hp: maxHp,
          maxHp,
          alive: true,
          aura: null, // Applied elemental status for Reactions!
          auraTimer: 0,
          bobPhase: i * 1.17,
          orbitAng: ang,
          orbitRad: rad,
          orbitSpd: (i % 2 === 0 ? 1 : -1) * (isTrialWave ? 0.26 : 0.12),
          flipSlot: slot,
          defeatedAt: 0,
        });
      }
      this._emitTrialHud();
    }

    applyWeather(idx, silent = false) {
      this.weatherIdx = ((idx % MAGIC_WEATHERS.length) + MAGIC_WEATHERS.length) % MAGIC_WEATHERS.length;
      const w = MAGIC_WEATHERS[this.weatherIdx];

      const phi = THREE.MathUtils.degToRad(90 - w.elev);
      const theta = THREE.MathUtils.degToRad(w.azim);
      this.sunVec.setFromSphericalCoords(1, phi, theta);

      if (this.sky) {
        const u = this.sky.material.uniforms;
        u.turbidity.value = w.turbidity;
        u.rayleigh.value = w.rayleigh;
        u.mieCoefficient.value = w.mie;
        u.mieDirectionalG.value = w.mieG;
        u.sunPosition.value.copy(this.sunVec);
      }

      if (this.water) {
        const wu = this.water.material.uniforms;
        wu.sunDirection.value.copy(this.sunVec).normalize();
        wu.sunColor.value.setHex(w.waterSun);
        wu.waterColor.value.setHex(w.waterCol);
      }

      this.sunLight.position.copy(this.sunVec).multiplyScalar(65);
      this.sunLight.color.setHex(w.sunCol);
      this.sunLight.intensity = w.sunInt;
      this.hemiLight.color.setHex(w.hemiSky);
      this.hemiLight.groundColor.setHex(w.hemiGnd);
      this.hemiLight.intensity = w.hemiInt;
      this.scene.fog.color.setHex(w.fogCol);
      this.scene.fog.density = w.fogDensity;
      if (this.renderer) this.renderer.toneMappingExposure = w.exposure;

      if (!silent) {
        this.audio?.playWeatherShift?.();
        this.cb.onWeatherChange?.(w);
      }
      return w;
    }

    cycleWeather() {
      return this.applyWeather(this.weatherIdx + 1, false);
    }

    // Ultra-Fast Analytical Aiming (< 0.02ms! Zero heavy GLB triangle raycasting!)
    raycastAim(camera, ndc) {
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
      const ray = raycaster.ray;

      // 1) Check alive floating Spirit Targets first
      let hitTarget = null;
      let bestDist = Infinity;
      const tmp = new THREE.Vector3();
      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        if (!t.alive) continue;
        const distToRay = ray.distanceToPoint(t.pos);
        if (distToRay < t.radius * 1.25) {
          const d = ray.origin.distanceTo(t.pos);
          if (d < bestDist) {
            bestDist = d;
            hitTarget = t;
          }
        }
      }
      if (hitTarget) {
        return { point: hitTarget.pos.clone(), entity: hitTarget };
      }

      // 2) Intersect with open-air hero stage plane IN FRONT of Littlest Tokyo's facade (never buried inside alleys!)
      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      const toCam = new THREE.Vector3().subVectors(camera.position, this.cityCenter);
      toCam.y = 0;
      if (toCam.lengthSq() > 0.01) toCam.normalize();
      else toCam.set(0, 0, 1);

      // Anchor the spell focal stage 14m in front of cityCenter (right over the front plaza, tram street & skyline!)
      const stageAnchor = this.cityCenter.clone().addScaledVector(toCam, 14.5);
      const focalPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(camDir.clone().negate(), stageAnchor);
      const planeHit = new THREE.Vector3();
      const gotFocal = ray.intersectPlane(focalPlane, planeHit);

      const oceanPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4);
      const oceanHit = new THREE.Vector3();
      const gotOcean = ray.intersectPlane(oceanPlane, oceanHit);

      // Prefer ocean hit only when aiming sharply downward at nearby foreground water
      if (gotOcean && oceanHit.distanceTo(camera.position) < 42 && (!gotFocal || oceanHit.distanceTo(camera.position) < planeHit.distanceTo(camera.position) - 4)) {
        return { point: oceanHit, entity: null };
      }
      if (gotFocal) {
        planeHit.y = Math.max(2.2, Math.min(28, planeHit.y));
        const toA = tmp.subVectors(planeHit, stageAnchor);
        if (toA.length() > 30) {
          toA.setLength(30);
          planeHit.copy(stageAnchor).add(toA);
        }
        return { point: planeHit, entity: null };
      }
      return { point: ray.origin.clone().addScaledVector(ray.direction, 26), entity: null };
    }

    // Apply Elemental Damage + Reactions to targets within radius!
    _applySpellDamage(origin, radius, baseDamage, elementId, knockback = 12) {
      let hits = 0;
      const elMeta = MAGIC_ELEMENTS.find((e) => e.id === elementId) || MAGIC_ELEMENTS[0];

      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        if (!t.alive) continue;
        const d = t.pos.distanceTo(origin);
        if (d > radius + t.radius) continue;

        hits++;
        let dmg = Math.round(baseDamage * (1 - (d / (radius + t.radius + 1)) * 0.35));
        let reaction = null;

        if (t.aura && t.aura !== elementId) {
          const rKey = `${t.aura}+${elementId}`;
          if (REACTIONS[rKey]) {
            reaction = REACTIONS[rKey];
            dmg = Math.round(dmg * reaction.mult);
            t.aura = null;
            t.auraTimer = 0;
            this.trial.reactions++;
          }
        }
        if (!reaction) {
          t.aura = elementId;
          t.auraTimer = 6.0;
        }

        t.hp = Math.max(0, t.hp - dmg);
        const pushDir = t.pos.clone().sub(origin).normalize();
        if (pushDir.lengthSq() < 0.01) pushDir.set(0, 1, 0);
        t.vel.addScaledVector(pushDir, knockback);

        // Floating Damage & Reaction Popups!
        this.fct.spawn(t.pos, `-${dmg}`, elMeta.cssColor, dmg >= 90);
        if (reaction) {
          this.fct.spawn(t.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), reaction.name, reaction.color, true);
          this.particles.burst(t.pos, 26, { color: elMeta.colorHex, color2: 0xffffff, speed: 16, size: 2.2, tile: window.MagicVFXAtlas.TILES.STAR, life: 0.7 });
        }

        // Update Combo & Score
        this.trial.combo++;
        this.trial.maxCombo = Math.max(this.trial.maxCombo, this.trial.combo);
        this.trial.comboTimer = 4.2;
        this.trial.score += dmg * (1 + Math.min(2.0, this.trial.combo * 0.1));

        if (t.hp <= 0) {
          t.alive = false;
          t.defeatedAt = this.elapsed;
          if (t.flipSlot) {
            this.flipbooks.kill(t.flipSlot);
            t.flipSlot = null;
          }
          // Real OpenGameArt burst on defeat!
          this.flipbooks.spawn('smoke_burst', t.pos, { scale: 6.5, fps: 20 });
          this.particles.burst(t.pos, 32, { color: t.tint, color2: 0xffffff, speed: 15, size: 2.1, tile: window.MagicVFXAtlas.TILES.FLARE, smoke: true });
          this.audio?.playShatter?.(elementId === 'ice');
          this.trial.score += 180;
        }
      }

      if (hits > 0) {
        this._emitTrialHud();
        this._checkWaveAdvance();
      }
      return hits;
    }

    _checkWaveAdvance() {
      const aliveCount = this.targets.filter((t) => t.alive).length;
      if (aliveCount > 0) return;

      if (this.trial.active) {
        if (this.trial.wave < this.trial.maxWaves) {
          this.trial.wave++;
          this.cb.onWaveBanner?.(`⚔️ 第 ${this.trial.wave}/${this.trial.maxWaves} 波灵核降临`, '切换元素触发高额反应连携！', '#ffe682');
          setTimeout(() => this._spawnArcaneTargets(true), 1200);
        } else {
          this.trial.active = false;
          const rank = this.trial.score >= 3800 ? 'S' : (this.trial.score >= 2200 ? 'A' : 'B');
          this.cb.onTrialComplete?.({
            rank,
            title: '浮空秘境试炼通关！',
            score: Math.round(this.trial.score),
            maxCombo: this.trial.maxCombo,
            reactions: this.trial.reactions,
            shrinePct: 100,
          });
        }
      } else {
        // Free sandbox: gracefully respawn targets after 2.2s
        setTimeout(() => {
          if (!this.trial.active && this.targets.every((t) => !t.alive)) {
            this._spawnArcaneTargets(false);
          }
        }, 2200);
      }
    }

    startTrial() {
      this.trial.active = true;
      this.trial.wave = 1;
      this.trial.score = 0;
      this.trial.combo = 0;
      this.trial.maxCombo = 0;
      this.trial.reactions = 0;
      this._spawnArcaneTargets(true);
      this.cb.onWaveBanner?.('⚔️ 秘境试炼 · 第 1/3 波', '击破浮空灵核 · 触发元素反应！', '#ffcf68');
      this._emitTrialHud();
    }

    stopTrial() {
      this.trial.active = false;
      this._spawnArcaneTargets(false);
      this._emitTrialHud();
    }

    _emitTrialHud() {
      const alive = this.targets.filter((t) => t.alive).length;
      this.cb.onTrialHud?.({
        active: this.trial.active,
        wave: this.trial.wave,
        maxWaves: this.trial.maxWaves,
        alive,
        total: this.targets.length,
        score: Math.round(this.trial.score),
        combo: this.trial.combo,
      });
    }

    // ==================== 100% REAL SITE-SOURCED SKILL CASTING ====================
    castSkill(elementId, actionType, targetPos, cameraPos) {
      const TILES = window.MagicVFXAtlas.TILES;
      const p = targetPos.clone();

      // ---- 🔥 FIRE (OpenGameArt fire_seal + fire_inferno + fire_bomb + smoke_burst + Shadertoy Fire Slash) ----
      if (elementId === 'fire') {
        if (actionType === 'point') {
          this.audio?.playFireball?.();
          this.shakeMag = Math.max(this.shakeMag, 0.35);
          this.flipbooks.spawn('fire_seal', new THREE.Vector3(p.x, Math.max(0.8, p.y - 2.0), p.z), { scale: 14.5, ground: true, spin: 1.8 });
          this.flipbooks.spawn('fire_inferno', p, { scale: 17.5, scaleEnd: 21.0, fps: 22 });
          this.flipbooks.spawn('smoke_burst', p.clone().add(new THREE.Vector3(0, 2.2, 0)), { scale: 14.0, delay: 0.14 });
          this.particles.burst(p, 48, { color: 0xffaa33, color2: 0xff2800, speed: 17, size: 2.8, tile: [TILES.FIRE1, TILES.FIRE2, TILES.FLAME], smoke: true });
          this._applySpellDamage(p, 11.0, 65, 'fire', 14);
          return '🔥 炎印爆裂';
        }
        if (actionType === 'palm') {
          this.audio?.playMeteorStrike?.();
          this.shakeMag = Math.max(this.shakeMag, 0.85);
          this.cb.onImpactFrame?.('rgba(255, 118, 36, 0.38)', 210);
          // Triple Gothicvania anime Fire Bomb dome chain + Shadertoy Fire Slash + Fire Inferno!
          const offsets = [
            new THREE.Vector3(0, 1.5, 0),
            new THREE.Vector3(-8.5, 3.2, -1.5),
            new THREE.Vector3(8.5, 3.5, 1.0),
          ];
          offsets.forEach((off, idx) => {
            const ep = p.clone().add(off);
            const dly = idx * 0.22;
            this.flipbooks.spawn('fire_seal', new THREE.Vector3(ep.x, Math.max(0.8, ep.y - 2.5), ep.z), { scale: 18.0, ground: true, spin: 2.2, delay: dly });
            this.flipbooks.spawn('fire_bomb', ep, { scale: 21.0, scaleEnd: 25.0, fps: 16, delay: dly });
            this.flipbooks.spawn('fire_inferno', ep, { scale: 22.0, scaleEnd: 26.0, fps: 20, delay: dly + 0.1 });
            this.flipbooks.spawn('smoke_burst', ep.clone().add(new THREE.Vector3(0, 3.2, 0)), { scale: 18.0, delay: dly + 0.24 });
            setTimeout(() => {
              this.particles.burst(ep, 50, { color: 0xffcc44, color2: 0xff2200, speed: 22, size: 3.2, tile: [TILES.FIRE1, TILES.FIRE2, TILES.FLAME], smoke: true });
              this._applySpellDamage(ep, 14.5, 115, 'fire', 22);
            }, dly * 1000);
          });
          this._spawnShadertoyFireSlash(p.clone().add(new THREE.Vector3(0, 3.2, 1.5)));
          return '☄️ 烈焰核爆';
        }
      }

      // ---- ⚡ LIGHTNING (OpenGameArt lightning_strike + lightning_orb + smoke_burst + Kenney sparks) ----
      if (elementId === 'lightning') {
        if (actionType === 'point') {
          this.audio?.playLightning?.();
          this.shakeMag = Math.max(this.shakeMag, 0.50);
          this.cb.onImpactFrame?.('rgba(110, 224, 255, 0.34)', 140);
          this.flipbooks.spawn('lightning_strike', p.clone().add(new THREE.Vector3(0, 9.5, 0)), { scale: 25.0, aspect: 0.72, upright: true, fps: 18 });
          this.flipbooks.spawn('lightning_orb', p, { scale: 11.5, scaleEnd: 14.5, fps: 24 });
          this.flipbooks.spawn('smoke_burst', p, { scale: 11.0, delay: 0.12, tint: 0x88b4cc });
          this.particles.burst(p, 48, { color: 0x8ce8ff, color2: 0x2277ff, speed: 20, size: 2.8, tile: [TILES.BOLT1, TILES.BOLT2, TILES.BOLT3] });
          this._applySpellDamage(p, 11.0, 72, 'lightning', 14);
          return '⚡ 天罚落雷';
        }
        if (actionType === 'palm') {
          this.audio?.playLightning?.();
          this.shakeMag = Math.max(this.shakeMag, 0.70);
          this.cb.onImpactFrame?.('rgba(92, 212, 255, 0.36)', 190);
          const alive = this.targets.filter((t) => t.alive);
          const launchFrom = cameraPos ? cameraPos.clone().add(new THREE.Vector3(0, -1.0, -5)) : p.clone().add(new THREE.Vector3(0, 8, 8));
          for (let i = 0; i < 5; i++) {
            const tgt = alive.length > 0 ? alive[i % alive.length] : null;
            const dest = tgt ? tgt.pos.clone() : p.clone().add(new THREE.Vector3((i - 2) * 6.5, (i % 2) * 4.5, (i - 2) * 2.0));
            const start = launchFrom.clone().add(new THREE.Vector3((i - 2) * 2.2, 0.6 + (i % 2) * 1.0, 0));
            const vel = dest.clone().sub(start).normalize().multiplyScalar(28);
            this.flipbooks.spawn('lightning_orb', start, {
              scale: 6.5,
              loops: 2,
              fps: 26,
              delay: i * 0.11,
              velocity: vel,
              homing: tgt,
              homingSpeed: 32,
              onDone: (hitPos) => {
                this.audio?.playLightning?.();
                this.flipbooks.spawn('lightning_strike', hitPos.clone().add(new THREE.Vector3(0, 9.0, 0)), { scale: 23.0, aspect: 0.72, upright: true, fps: 18 });
                this.particles.burst(hitPos, 32, { color: 0xa2f2ff, color2: 0x3388ff, speed: 18, size: 2.6, tile: [TILES.BOLT1, TILES.BOLT2] });
                this._applySpellDamage(hitPos, 10.0, 64, 'lightning', 16);
              },
            });
          }
          return '🌩 雷球天阵';
        }
      }

      // ---- ❄️ ICE (OpenGameArt ice_pillar + wind_aura frost + Kenney stars) ----
      if (elementId === 'ice') {
        if (actionType === 'point') {
          this.audio?.playIceFreeze?.();
          this.shakeMag = Math.max(this.shakeMag, 0.30);
          this.flipbooks.spawn('ice_pillar', p.clone().add(new THREE.Vector3(0, 8.5, 0)), { scale: 23.0, aspect: 0.82, upright: true, fps: 20, tint: 0xa8f0ff });
          this.flipbooks.spawn('wind_aura', new THREE.Vector3(p.x, Math.max(0.8, p.y - 1.5), p.z), { scale: 13.5, ground: true, spin: -1.4, tint: 0x7ce8ff });
          this.particles.burst(p, 44, { color: 0xd8fbff, color2: 0x4cc4ff, speed: 16, size: 2.6, tile: [TILES.STAR, TILES.FLARE] });
          this._applySpellDamage(p, 11.0, 62, 'ice', 10);
          return '❄️ 极寒光柱';
        }
        if (actionType === 'palm') {
          this.audio?.playIceFreeze?.();
          this.shakeMag = Math.max(this.shakeMag, 0.65);
          this.cb.onImpactFrame?.('rgba(130, 232, 255, 0.35)', 200);
          this.applyWeather(4, true);
          this.cb.onWeatherChange?.(MAGIC_WEATHERS[4]);
          this.flipbooks.spawn('ice_pillar', p.clone().add(new THREE.Vector3(0, 10.0, 0)), { scale: 27.0, aspect: 0.85, upright: true, fps: 18, tint: 0xc2f6ff });
          for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2;
            const ep = p.clone().add(new THREE.Vector3(Math.cos(ang) * 10.0, 8.0, Math.sin(ang) * 7.0));
            this.flipbooks.spawn('ice_pillar', ep, { scale: 21.0, aspect: 0.82, upright: true, fps: 20, delay: 0.1 + i * 0.08, tint: 0x90e8ff });
          }
          this.flipbooks.spawn('wind_aura', new THREE.Vector3(p.x, Math.max(0.8, p.y - 2.0), p.z), { scale: 24.0, ground: true, spin: -1.2, tint: 0x80ecff });
          this.particles.burst(p, 64, { color: 0xe6fdff, color2: 0x40b8ff, speed: 20, size: 3.0, tile: [TILES.STAR, TILES.MAGIC2] });
          this._applySpellDamage(p, 16.0, 105, 'ice', 14);
          return '🧊 冰河天瀑';
        }
      }

      // ---- 🌌 COSMOS / VOID (Shadertoy Relativistic Black Hole + OpenGameArt void_bolt + void_collapse) ----
      if (elementId === 'cosmos') {
        if (actionType === 'point') {
          this.audio?.playGravityWave?.(true);
          this.shakeMag = Math.max(this.shakeMag, 0.55);
          this._spawnShadertoyBlackHole(p.clone().add(new THREE.Vector3(0, 3.0, 0)));
          return '🌌 虚式黑洞';
        }
        if (actionType === 'palm') {
          this.audio?.playLightning?.();
          this.shakeMag = Math.max(this.shakeMag, 0.78);
          this.cb.onImpactFrame?.('rgba(182, 92, 255, 0.38)', 220);
          for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2;
            const r = i === 0 ? 0 : 9.5;
            const ep = p.clone().add(new THREE.Vector3(Math.cos(ang) * r, 0, Math.sin(ang) * r * 0.6));
            const dly = i * 0.12;
            this.flipbooks.spawn('void_bolt', ep.clone().add(new THREE.Vector3(0, 8.5, 0)), { scale: 22.0, aspect: 0.78, upright: true, fps: 18, delay: dly });
            setTimeout(() => {
              this.particles.burst(ep, 26, { color: 0xd888ff, color2: 0x5511cc, speed: 17, size: 2.6, tile: [TILES.MAGIC1, TILES.FLARE] });
            }, dly * 1000);
          }
          this.flipbooks.spawn('void_collapse', p.clone().add(new THREE.Vector3(0, 2.5, 0)), { scale: 24.0, scaleEnd: 29.0, fps: 18, delay: 0.25 });
          this._applySpellDamage(p, 16.5, 118, 'cosmos', -18);
          return '🌠 深渊暗雷';
        }
        if (actionType === 'fist') {
          this.timeFrozen = !this.timeFrozen;
          this.audio?.playTimeStop?.(this.timeFrozen);
          this.cb.onImpactFrame?.(this.timeFrozen ? 'rgba(138, 92, 255, 0.42)' : 'rgba(92, 240, 210, 0.28)', 260);
          this.flipbooks.spawn('wind_aura', this.cityCenter.clone(), { scale: 26, tint: this.timeFrozen ? 0xb47aff : 0x62ffd4, fps: 24 });
          return this.timeFrozen ? '⏳ 时间静止 · 万物冻结' : '▶️ 时空恢复流动';
        }
      }

      // ---- 🌪 WIND / TIME (OpenGameArt wind_vortex + wind_aura + Sky.js Weather Shift) ----
      if (elementId === 'nature') {
        if (actionType === 'point') {
          this.audio?.playTornado?.();
          this.shakeMag = Math.max(this.shakeMag, 0.28);
          this.flipbooks.spawn('wind_vortex', p, { scale: 12.5, scaleEnd: 15.5, fps: 20, tint: 0x7effc8 });
          this.flipbooks.spawn('wind_aura', new THREE.Vector3(p.x, Math.max(0.5, p.y - 1.2), p.z), { scale: 11.0, ground: true, spin: 2.4, tint: 0x58ffb8 });
          this.particles.burst(p, 42, { color: 0x80ffd4, color2: 0x22cc88, speed: 16, size: 2.4, tile: [TILES.TWIRL1, TILES.TWIRL2] });
          this._applySpellDamage(p, 10.5, 58, 'nature', 18);
          return '🌪 双炎风旋';
        }
        if (actionType === 'palm') {
          const w = this.cycleWeather();
          this.flipbooks.spawn('wind_aura', this.cityCenter.clone(), { scale: 24, tint: 0x78ffd0, fps: 24 });
          this.particles.burst(p, 48, { color: 0x8cffd8, color2: 0xffe888, speed: 18, size: 2.6, tile: [TILES.TWIRL1, TILES.MAGIC2] });
          return `${w.icon} 天象切换 · ${w.name}`;
        }
      }

      // Default Telekinesis / Energy Pulse for Fist when not Wind/Cosmos
      if (actionType === 'fist') {
        this.audio?.playTelekinesisGrab?.();
        this.flipbooks.spawn('wind_aura', p, { scale: 8.5, tint: MAGIC_ELEMENTS.find((e) => e.id === elementId)?.colorHex || 0xffffff });
        this._applySpellDamage(p, 7.5, 38, elementId, 16);
        return '✊ 念力冲击';
      }
      return '';
    }

    // ---- Shadertoy #1: Relativistic Gravitational Black Hole -> Implodes into OpenGameArt void_collapse! ----
    _spawnShadertoyBlackHole(pos) {
      const mat = window.MagicVFXAtlas.createShadertoyBlackHoleMat();
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(18.5, 18.5), mat);
      mesh.position.copy(pos);
      mesh.renderOrder = 16;
      this.scene.add(mesh);

      this.shaderFx.push({
        type: 'blackhole',
        mesh,
        mat,
        pos: pos.clone(),
        age: 0,
        duration: 2.65,
      });
    }

    // ---- Shadertoy #2: Domain-Warped FBM Turbulent Fire Slash ----
    _spawnShadertoyFireSlash(pos) {
      const mat = window.MagicVFXAtlas.createShadertoyFireSlashMat();
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(25.0, 25.0), mat);
      mesh.position.copy(pos);
      mesh.rotation.z = -0.55;
      mesh.renderOrder = 17;
      this.scene.add(mesh);

      this.shaderFx.push({
        type: 'fireslash',
        mesh,
        mat,
        pos: pos.clone(),
        age: 0,
        duration: 0.72,
      });
    }

    // ---- Telekinesis Grab / Hold / Gentle Place / High-Speed Throw ----
    tryGrabTarget(entity) {
      if (!entity || !entity.alive) return false;
      this.grabbedTarget = entity;
      this.audio?.playTelekinesisGrab?.();
      this.flipbooks.spawn('wind_aura', entity.pos, { scale: 6.2, tint: entity.tint, fps: 24 });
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
        t.vel.copy(dir).multiplyScalar(32);
        this.audio?.playTelekinesisThrow?.();
        this.flipbooks.spawn('fire_inferno', t.pos, { scale: 7.5, fps: 24, tint: t.tint });
        this._applySpellDamage(t.pos, 6.0, 48, 'cosmos', 16);
      } else {
        t.homePos.copy(t.pos);
        t.vel.set(0, 0, 0);
      }
    }

    // ---- Wind Horizontal Time-Slide: Smoothly Scrubs Littlest Tokyo Tram/Turbine & Restores Targets! ----
    beginTimeScrub() {
      this.timeScrub.active = true;
      this.timeScrub.progress = 0.5;
      this.timeScrub.targetProgress = 0.5;
      this.audio?.playTimeDialOpen?.();
      this._emitTimeScrub(true, 0);
    }

    scrubTimeHorizontal(deltaX) {
      if (!this.timeScrub.active) return;
      // Weighted damped horizontal sensitivity (1.45) for steady, controlled feel!
      const step = deltaX * 1.45;
      this.timeScrub.targetProgress = THREE.MathUtils.clamp(this.timeScrub.targetProgress + step, 0, 1);

      // Directly scrub Littlest Tokyo's built-in tram & wind turbine animation backward/forward!
      if (this.cityMixer && this.cityAction) {
        this.cityAnimTime = (this.cityAnimTime + step * this.cityClipDur * 1.6 + this.cityClipDur * 10) % this.cityClipDur;
        this.cityAction.time = this.cityAnimTime;
        this.cityMixer.update(0);
      }

      // If sliding right past 65%, revive defeated Spirit Targets with emerald wind_aura!
      if (step > 0.008 && this.timeScrub.targetProgress > 0.62) {
        const dead = this.targets.find((t) => !t.alive);
        if (dead) {
          dead.alive = true;
          dead.hp = dead.maxHp;
          dead.pos.copy(dead.homePos);
          dead.vel.set(0, 0, 0);
          dead.flipSlot = this.flipbooks.spawn(dead.flipKey, dead.pos, {
            scale: 3.4, loops: 0, fps: 18, tint: dead.tint, gain: 1.35, persistentId: dead.id,
          });
          this.flipbooks.spawn('wind_aura', dead.pos, { scale: 8.0, tint: 0x56ffba, fps: 24 });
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
      this._spawnArcaneTargets(this.trial.active);
      this.flipbooks.spawn('wind_aura', this.cityCenter.clone(), { scale: 26, tint: 0x58ffba, fps: 22 });
      this.particles.burst(this.cityCenter, 55, { color: 0x62ffba, color2: 0xffee88, speed: 18, size: 2.5, tile: window.MagicVFXAtlas.TILES.STAR });
    }

    _emitTimeScrub(active, dir) {
      const alive = this.targets.filter((t) => t.alive).length;
      this.cb.onTimeScrubUpdate?.({
        active,
        progress: this.timeScrub.progress,
        dir,
        alive,
        total: this.targets.length,
      });
    }

    // ==================== MAIN 60 FPS FRAME UPDATE ====================
    update(dt, camera) {
      const clampedDt = Math.min(dt, 0.05);
      this.elapsed += clampedDt;
      this.shakeMag = Math.max(0, this.shakeMag - clampedDt * 1.9);

      // Smooth damped Time Scrub interpolation
      if (this.timeScrub.active) {
        this.timeScrub.progress += (this.timeScrub.targetProgress - this.timeScrub.progress) * Math.min(1, clampedDt * 9);
      }

      // Combo decay
      if (this.trial.comboTimer > 0) {
        this.trial.comboTimer -= clampedDt;
        if (this.trial.comboTimer <= 0) {
          this.trial.combo = 0;
          this._emitTrialHud();
        }
      }

      // World simulation step (paused when Time Freeze or Time Scrub is active!)
      const simDt = (this.timeFrozen || this.timeScrub.active) ? 0 : clampedDt;

      // 1) Littlest Tokyo built-in tram & rooftop wind turbine animation!
      if (this.cityMixer && simDt > 0) {
        this.cityMixer.update(simDt);
        if (this.cityAction) this.cityAnimTime = this.cityAction.time;
      }

      // 2) Three.js Official Water.js ocean wave scroll
      if (this.water && simDt > 0) {
        this.water.material.uniforms.time.value += simDt * 0.62;
      }

      // 3) Subtle ambient weather particles (Snowflakes in Snow mode!)
      if (this.weatherIdx === 4 && simDt > 0 && Math.random() < 0.45) {
        const sp = new THREE.Vector3(
          (Math.random() - 0.5) * 44,
          18 + Math.random() * 10,
          -14 + (Math.random() - 0.5) * 40
        );
        this.particles.burst(sp, 1, {
          color: 0xeaf8ff, color2: 0x99d8ff, speed: 1.5, size: 1.0,
          life: 3.4, tile: window.MagicVFXAtlas.TILES.STAR, gravity: -1.8, drag: 0.99, alpha: 0.72,
        });
      }

      // 4) Update floating Arcane Spirit Targets
      for (let i = 0; i < this.targets.length; i++) {
        const t = this.targets[i];
        if (!t.alive) continue;
        if (t.auraTimer > 0) {
          t.auraTimer -= simDt;
          if (t.auraTimer <= 0) t.aura = null;
        }
        if (t !== this.grabbedTarget && simDt > 0) {
          t.orbitAng += t.orbitSpd * simDt;
          const desired = new THREE.Vector3(
            Math.cos(t.orbitAng) * t.orbitRad,
            t.homePos.y + Math.sin(this.elapsed * 1.6 + t.bobPhase) * 1.1,
            -14 + Math.sin(t.orbitAng) * t.orbitRad * 0.85
          );
          t.pos.addScaledVector(t.vel, simDt);
          t.vel.multiplyScalar(Math.pow(0.88, simDt * 60));
          t.pos.lerp(desired, Math.min(1, simDt * 1.4));
        }
        if (t.flipSlot && t.flipSlot.active) {
          t.flipSlot.mesh.position.copy(t.pos);
        }
      }

      // 5) Update Shadertoy FX (Relativistic Black Holes & Fire Slashes)
      for (let i = this.shaderFx.length - 1; i >= 0; i--) {
        const fx = this.shaderFx[i];
        fx.age += clampedDt;
        fx.mat.uniforms.uTime.value = fx.age;
        if (camera) fx.mesh.quaternion.copy(camera.quaternion);

        if (fx.type === 'blackhole') {
          const p = fx.age / fx.duration;
          const sc = p < 0.18 ? (p / 0.18) : (p > 0.85 ? (1 - p) / 0.15 : 1.0);
          fx.mesh.scale.setScalar(Math.max(0.05, sc));
          fx.mat.uniforms.uAlpha.value = Math.min(1, sc * 1.2);

          // Gravitational pull on nearby targets!
          for (let j = 0; j < this.targets.length; j++) {
            const t = this.targets[j];
            if (!t.alive) continue;
            const d = t.pos.distanceTo(fx.pos);
            if (d < 22 && d > 1.2) {
              const pull = fx.pos.clone().sub(t.pos).normalize().multiplyScalar(18 * clampedDt);
              t.vel.add(pull);
            }
          }

          if (fx.age >= fx.duration) {
            // Supernova collapse using real OpenGameArt void_collapse + smoke_burst!
            this.scene.remove(fx.mesh);
            fx.mesh.geometry.dispose();
            fx.mat.dispose();
            this.shaderFx.splice(i, 1);

            this.audio?.playMeteorStrike?.();
            this.shakeMag = Math.max(this.shakeMag, 0.85);
            this.cb.onImpactFrame?.('rgba(202, 118, 255, 0.42)', 220);
            this.flipbooks.spawn('void_collapse', fx.pos, { scale: 18.0, scaleEnd: 22.0, fps: 20 });
            this.flipbooks.spawn('smoke_burst', fx.pos, { scale: 13.0, delay: 0.12 });
            this.particles.burst(fx.pos, 55, { color: 0xe299ff, color2: 0xffaa44, speed: 22, size: 2.6, tile: window.MagicVFXAtlas.TILES.STAR, smoke: true });
            this._applySpellDamage(fx.pos, 15.0, 140, 'cosmos', 22);
          }
        } else if (fx.type === 'fireslash') {
          const p = fx.age / fx.duration;
          fx.mesh.scale.setScalar(0.75 + p * 0.65);
          fx.mat.uniforms.uAlpha.value = Math.max(0, 1 - p * p);
          if (fx.age >= fx.duration) {
            this.scene.remove(fx.mesh);
            fx.mesh.geometry.dispose();
            fx.mat.dispose();
            this.shaderFx.splice(i, 1);
          }
        }
      }

      // 6) Update Real OpenGameArt Flipbooks, Kenney Pooled Particles & Floating Combat Text
      this.flipbooks.update(simDt > 0 ? simDt : clampedDt * 0.05, camera);
      this.particles.update(simDt > 0 ? simDt : clampedDt * 0.05);
      this.fct.update(clampedDt, camera);
    }
  }

  window.MAGIC_ELEMENTS = MAGIC_ELEMENTS;
  window.MAGIC_WEATHERS = MAGIC_WEATHERS;
  window.MagicSanctumWorld = MagicSanctumWorld;
})();
