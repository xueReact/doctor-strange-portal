// AAA RealTimeVFX + Effekseer + Kenney CC0 Multi-Stage Shader VFX Engine
// Assets Used (all stored locally in assets/vfx/studio/ for GitHub Pages compatibility):
//   - Effekseer Official Sample Textures (01_NextSoft01/Texture — MIT/CC0):
//     eff_MagicCircle1..5, eff_SwordLine01, eff_LazerMain01/02, eff_ShadowEye, eff_Aurora, eff_AuroraRing,
//     eff_Thunder01/10, eff_ElectricBall, eff_FlowerShot, eff_SaintArrow, eff_Crystal001, eff_Icicle001,
//     eff_Shock_wave001, eff_Shock_wave_ring001, eff_Sonic_wave_ring005, eff_Burst01, eff_FlameRadiation,
//     eff_Fog001, eff_Line01, eff_Spark001, eff_kirakira
//   - Kenney Particle Pack (CC0):
//     k_slash_01/02, k_twirl_01/02, k_magic_04/05, k_smoke_04, k_scorch_01, k_star_08, k_flare_01
(function () {
  const STUDIO_VFX_CONFIG = {
    quality: (typeof window !== 'undefined' && /[?&]quality=low/i.test(window.location.search)) ? 'low' : 'high',
    maxConcurrent: 5,
    basePath: 'assets/vfx/studio/',
  };

  // Scratch objects for zero per-frame allocation
  const _v0 = new THREE.Vector3();
  const _v1 = new THREE.Vector3();
  const _v2 = new THREE.Vector3();
  const _tangent = new THREE.Vector3();
  const _toCam = new THREE.Vector3();
  const _side = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);

  // ==================== SHARED TEXTURE CACHE (NEVER DISPOSED PER CAST) ====================
  const _texCache = new Map();
  const _texLoader = new THREE.TextureLoader();

  function getStudioTex(filename, wrapRepeat = false) {
    const key = filename + (wrapRepeat ? '|rep' : '|clp');
    if (_texCache.has(key)) return _texCache.get(key);
    const tex = _texLoader.load(STUDIO_VFX_CONFIG.basePath + filename);
    tex.encoding = THREE.sRGBEncoding;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (wrapRepeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    _texCache.set(key, tex);
    return tex;
  }

  // ==================== REALTIMEVFX / EFFEKSEER UNIVERSAL EROSION SHADER ====================
  // Seamlessly extracts luminance * alpha so BOTH RGB black-bg Effekseer PNGs & RGBA Kenney PNGs render edge-free!
  function createStudioMat(tex, opts = {}) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTex:      { value: tex },
        uTime:     { value: 0 },
        uAlpha:    { value: opts.alpha !== undefined ? opts.alpha : 1.0 },
        uDissolve: { value: 0.0 },
        uEdge:     { value: new THREE.Color(opts.edgeColor !== undefined ? opts.edgeColor : 0x1a5cff) },
        uMid:      { value: new THREE.Color(opts.midColor !== undefined ? opts.midColor : 0x56d8ff) },
        uCore:     { value: new THREE.Color(opts.coreColor !== undefined ? opts.coreColor : 0xfff8e6) },
        uScroll:   { value: new THREE.Vector2(opts.scrollX || 0, opts.scrollY || 0) },
        uRepeat:   { value: new THREE.Vector2(opts.repeatX || 1, opts.repeatY || 1) },
        uSpin:     { value: opts.spin || 0 },
        uWarp:     { value: opts.warp || 0 },
        uGain:     { value: opts.gain !== undefined ? opts.gain : 1.35 },
        uDarkMode: { value: opts.darkMode ? 1.0 : 0.0 },
      },
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: opts.additive === false ? THREE.NormalBlending : THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTex;
        uniform float uTime;
        uniform float uAlpha;
        uniform float uDissolve;
        uniform vec3 uEdge;
        uniform vec3 uMid;
        uniform vec3 uCore;
        uniform vec2 uScroll;
        uniform vec2 uRepeat;
        uniform float uSpin;
        uniform float uWarp;
        uniform float uGain;
        uniform float uDarkMode;
        varying vec2 vUv;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                     mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }

        void main() {
          vec2 uv = vUv;
          if (abs(uSpin) > 0.001) {
            vec2 p = uv - 0.5;
            float a = uTime * uSpin;
            float cs = cos(a), sn = sin(a);
            uv = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs) + 0.5;
          }
          if (uWarp > 0.001) {
            float n1 = noise(uv * 5.0 + vec2(uTime * 1.8, -uTime * 2.2)) - 0.5;
            float n2 = noise(uv * 9.0 - vec2(uTime * 2.4, uTime * 1.4)) - 0.5;
            uv += vec2(n1, n2) * uWarp;
          }
          vec2 sampleUv = uv * uRepeat + uScroll * uTime;
          if (uRepeat.x <= 1.01 && abs(uScroll.x) < 0.001 && (sampleUv.x < 0.01 || sampleUv.x > 0.99)) discard;
          if (uRepeat.y <= 1.01 && abs(uScroll.y) < 0.001 && (sampleUv.y < 0.01 || sampleUv.y > 0.99)) discard;

          vec4 s = texture2D(uTex, sampleUv);
          float luma = max(s.r, max(s.g, s.b));
          float mask = luma * s.a;

          // RealTimeVFX noise-eroded alpha dissolve!
          if (uDissolve > 0.001) {
            float en = noise(vUv * 6.5 + vec2(0.0, -uTime * 2.2));
            mask *= smoothstep(uDissolve, uDissolve + 0.28, mask * 0.6 + en * 0.65);
          }
          if (mask < 0.015) discard;

          vec3 col = mix(uEdge, uMid, smoothstep(0.08, 0.56, mask));
          col = mix(col, uCore, smoothstep(0.58, 0.96, mask) * (1.0 - uDarkMode * 0.7));
          float outA = clamp(mask * uAlpha, 0.0, 0.96);
          gl_FragColor = vec4(col * uGain, outA);
        }
      `,
    });
  }

  // ==================== CUSTOM PROCEDURAL VFX MESH BUILDERS ====================
  // 1) Curved 3D Crescent Slash Mesh (Effekseer / RealTimeVFX sword arc geometry!)
  function createCurvedSlashGeo(radius, arcAngle, width, segs = 28) {
    const positions = [];
    const uvs = [];
    const indices = [];
    const halfArc = arcAngle * 0.5;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const a = -halfArc + t * arcAngle;
      // Taper blade width smoothly at leading and trailing horns of the crescent!
      const taper = Math.sin(t * Math.PI);
      const rOuter = radius + width * 0.5 * taper;
      const rInner = radius - width * 0.5 * taper;
      const ca = Math.cos(a), sa = Math.sin(a);
      positions.push(ca * rInner, 0, sa * rInner);
      positions.push(ca * rOuter, 0, sa * rOuter);
      uvs.push(t, 0, t, 1);
      if (i < segs) {
        const k = i * 2;
        indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // 2) Sculpted Tapered Open Vortex Funnel Mesh (for Polar-UV scrolling Sakura & Emerald cyclones!)
  function createVortexFunnelGeo(rBot, rTop, height, radialSegs = 28, heightSegs = 12) {
    const geo = new THREE.CylinderGeometry(rTop, rBot, height, radialSegs, heightSegs, true);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const hn = Math.max(0, Math.min(1, (y + height * 0.5) / height)); // Clamp [0,1] so Math.pow never produces NaN!
      const flare = 1.0 + Math.pow(hn, 1.8) * 0.45 + Math.sin(hn * Math.PI) * 0.14;
      const twist = hn * 1.15;
      const cs = Math.cos(twist), sn = Math.sin(twist);
      pos.setXYZ(i, (x * cs - z * sn) * flare, y + height * 0.5, (x * sn + z * cs) * flare);
    }
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }

  // 3) Smooth Camera-Facing History Ribbon Mesh (Effekseer Track / RealTimeVFX Ribbon!)
  class StudioRibbon {
    constructor(scene, maxSamples, halfWidth, mat, renderOrder = 13) {
      this.scene = scene;
      this.maxSamples = maxSamples;
      this.halfWidth = halfWidth;
      this.mat = mat;
      this.points = Array.from({ length: maxSamples }, () => new THREE.Vector3());
      this.count = 0;
      this.accum = 0;

      const positions = new Float32Array(maxSamples * 2 * 3);
      const uvs = new Float32Array(maxSamples * 2 * 2);
      const indices = [];
      for (let i = 0; i < maxSamples - 1; i++) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
      this.geo = new THREE.BufferGeometry();
      this.posAttr = new THREE.BufferAttribute(positions, 3);
      this.uvAttr = new THREE.BufferAttribute(uvs, 2);
      this.posAttr.setUsage(THREE.DynamicDrawUsage);
      this.uvAttr.setUsage(THREE.DynamicDrawUsage);
      this.geo.setAttribute('position', this.posAttr);
      this.geo.setAttribute('uv', this.uvAttr);
      this.geo.setIndex(indices);
      this.geo.setDrawRange(0, 0);

      this.mesh = new THREE.Mesh(this.geo, this.mat);
      this.mesh.frustumCulled = false;
      this.mesh.renderOrder = renderOrder;
      this.scene.add(this.mesh);
    }

    push(pos, dt, interval = 0.008) {
      if (this.count === 0) {
        this.points[0].copy(pos);
        this.count = 1;
        this.accum = 0;
        return;
      }
      this.accum += dt;
      const refIdx = this.count === 1 ? 0 : 1;
      if (this.accum >= interval && this.points[refIdx].distanceToSquared(pos) > 0.0004) {
        this.accum = 0;
        const limit = Math.min(this.count, this.maxSamples - 1);
        for (let i = limit; i >= 1; i--) this.points[i].copy(this.points[i - 1]);
        this.points[0].copy(pos);
        if (this.count < this.maxSamples) this.count++;
      } else {
        this.points[0].copy(pos);
      }
    }

    rebuild(camera, time, alpha = 1.0, widthScale = 1.0) {
      if (this.mat.uniforms?.uTime) this.mat.uniforms.uTime.value = time;
      if (this.mat.uniforms?.uAlpha) this.mat.uniforms.uAlpha.value = alpha;
      if (this.count < 2 || alpha <= 0.01) {
        this.geo.setDrawRange(0, 0);
        return;
      }
      const n = this.count;
      // 1-pass Laplacian relaxation keeps ribbons silky-smooth
      for (let i = 1; i < n - 1; i++) {
        this.points[i].x = this.points[i].x * 0.76 + (this.points[i - 1].x + this.points[i + 1].x) * 0.12;
        this.points[i].y = this.points[i].y * 0.76 + (this.points[i - 1].y + this.points[i + 1].y) * 0.12;
        this.points[i].z = this.points[i].z * 0.76 + (this.points[i - 1].z + this.points[i + 1].z) * 0.12;
      }
      const camPos = camera ? camera.position : _v2.set(0, 3.3, 15.2);
      const posArr = this.posAttr.array;
      const uvArr = this.uvAttr.array;

      for (let i = 0; i < n; i++) {
        const cur = this.points[i];
        if (i === 0) _tangent.subVectors(cur, this.points[1]);
        else if (i === n - 1) _tangent.subVectors(this.points[i - 1], cur);
        else _tangent.subVectors(this.points[i - 1], this.points[i + 1]);
        if (_tangent.lengthSq() < 1e-6) _tangent.set(0, 0, 1); else _tangent.normalize();

        _toCam.subVectors(camPos, cur);
        if (_toCam.lengthSq() < 1e-6) _toCam.set(0, 1, 0); else _toCam.normalize();

        _side.crossVectors(_tangent, _toCam);
        if (_side.lengthSq() < 1e-6) _side.set(1, 0, 0); else _side.normalize();

        const frac = i / (n - 1);
        const taper = Math.sin(Math.min(1, frac * 5.0) * Math.PI * 0.5) * (1.0 - frac * 0.88) + 0.05;
        const hw = this.halfWidth * widthScale * taper;
        const vi = i * 6;
        posArr[vi]     = cur.x + _side.x * hw;
        posArr[vi + 1] = cur.y + _side.y * hw;
        posArr[vi + 2] = cur.z + _side.z * hw;
        posArr[vi + 3] = cur.x - _side.x * hw;
        posArr[vi + 4] = cur.y - _side.y * hw;
        posArr[vi + 5] = cur.z - _side.z * hw;
        const ui = i * 4;
        uvArr[ui] = frac; uvArr[ui + 1] = 0;
        uvArr[ui + 2] = frac; uvArr[ui + 3] = 1;
      }
      this.posAttr.needsUpdate = true;
      this.uvAttr.needsUpdate = true;
      this.geo.setDrawRange(0, (n - 1) * 6);
    }

    dispose() {
      this.scene.remove(this.mesh);
      this.geo.dispose();
      this.mat.dispose();
    }
  }

  // Helper: safely dispose a group's per-instance geometries/materials (excluding shared textures!)
  function disposeTree(scene, root, extraDisposables = []) {
    scene.remove(root);
    const geos = new Set();
    const mats = new Set();
    root.traverse((o) => {
      if (o.isMesh) {
        if (o.geometry && !o.userData?.sharedGeo) geos.add(o.geometry);
        const ml = Array.isArray(o.material) ? o.material : [o.material];
        ml.forEach((m) => { if (m && !m.userData?.sharedMat) mats.add(m); });
      }
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    extraDisposables.forEach((d) => d?.dispose?.());
  }

  // ==================== STUDIO VFX MANAGER (ALL 9 NON-PHOENIX AAA SPELLS) ====================
  class StudioVFXManager {
    constructor(scene) {
      this.scene = scene;
      this.cfg = STUDIO_VFX_CONFIG;
      this.effects = [];
    }

    setQuality(q) {
      this.cfg.quality = q === 'low' ? 'low' : 'high';
    }

    _pushEffect(ef) {
      while (this.effects.length >= this.cfg.maxConcurrent) {
        const old = this.effects.shift();
        old.dispose();
      }
      this.effects.push(ef);
    }

    update(dt, camera) {
      for (let i = this.effects.length - 1; i >= 0; i--) {
        const ef = this.effects[i];
        ef.age += dt;
        const p = Math.min(1, ef.age / ef.dur);
        ef.update(dt, ef.age, p, camera);
        if (ef.age >= ef.dur) {
          ef.dispose();
          this.effects.splice(i, 1);
        }
      }
    }

    // ==================== I · 苍穹剑舞 (EFFEKSEER + REALTIMEVFX CRESCENT SWORD-SLASH COMBO) ====================
    castCaelumSlash(start, dest, ctx) {
      ctx.audio?.playTornado?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const dir = dest.clone().sub(start).normalize();
      const dist = Math.min(28, Math.max(10, start.distanceTo(dest)));

      // Stage 1: Expanding Effekseer MagicCircle1 Casting Seal at wand tip!
      const sealMat = createStudioMat(getStudioTex('eff_MagicCircle1.png'), {
        edgeColor: 0x0e44cc, midColor: 0x38d8ff, coreColor: 0xfff8dc, spin: 3.2, gain: 1.4,
      });
      const seal = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), sealMat);
      seal.position.copy(start).addScaledVector(dir, 1.2);
      seal.lookAt(dest);
      root.add(seal);

      // Stage 2: 3 Staggered Curved 3D Sword-Slash Arc Meshes (Effekseer SwordLine01 + Kenney slash_02!)
      const slashDefs = [
        { delay: 0.14, roll: 0.65,  pitch: 0.34, radius: 3.4, width: 2.0, arc: Math.PI * 0.96, tex: 'eff_SwordLine01.png', edge: 0x0a38b8, mid: 0x38dcff, core: 0xeaffff, spd: 30 },
        { delay: 0.30, roll: -0.62, pitch: 0.34, radius: 3.8, width: 2.2, arc: Math.PI * 0.98, tex: 'k_slash_02.png',      edge: 0x6a1cc8, mid: 0xffa838, core: 0xfff6d2, spd: 32 },
        { delay: 0.48, roll: 0.16,  pitch: 0.42, radius: 5.0, width: 2.6, arc: Math.PI * 1.12, tex: 'eff_SwordLine01.png', edge: 0x0a66c8, mid: 0x52f2ff, core: 0xffffff, spd: 34 },
      ];
      const slashes = slashDefs.map((d) => {
        const g = new THREE.Group();
        const geo = createCurvedSlashGeo(d.radius, d.arc, d.width, 32);
        const mat = createStudioMat(getStudioTex(d.tex, true), {
          edgeColor: d.edge, midColor: d.mid, coreColor: d.core,
          scrollX: -2.2, warp: 0.04, gain: 1.42,
        });
        const mesh = new THREE.Mesh(geo, mat);
        // Align curved arc forward along +Z and pitch gracefully so crescent face reads clearly in first-person!
        mesh.rotation.order = 'YXZ';
        mesh.rotation.y = -Math.PI * 0.5;
        mesh.rotation.x = d.pitch;
        mesh.renderOrder = 14;
        g.add(mesh);
        g.position.copy(start).addScaledVector(dir, 1.5);
        g.lookAt(dest);
        g.rotateZ(d.roll);
        g.visible = false;
        root.add(g);
        return { g, mat, def: d, hitDone: false, started: false };
      });

      // Stage 3: Impact Effekseer Shockwave Ring at target
      const ringMat = createStudioMat(getStudioTex('eff_Shock_wave_ring001.png'), {
        edgeColor: 0x1656d8, midColor: 0x56e4ff, coreColor: 0xfff4d4, gain: 1.4,
      });
      const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ringMat);
      ring.rotation.x = -Math.PI * 0.5;
      ring.position.set(dest.x, 0.38, dest.z);
      ring.visible = false;
      root.add(ring);

      const light = new THREE.PointLight(0x4ee8ff, 1.6, 15);
      light.position.copy(seal.position);
      root.add(light);

      let ringAge = -1;
      this._pushEffect({
        age: 0, dur: 1.45,
        update: (dt, age, p) => {
          sealMat.uniforms.uTime.value = age;
          const sp = Math.min(1, age / 0.42);
          seal.scale.setScalar(0.35 + Math.sin(sp * Math.PI * 0.65) * 1.15);
          sealMat.uniforms.uAlpha.value = sp < 0.7 ? 0.92 : (1 - (sp - 0.7) / 0.3) * 0.92;
          sealMat.uniforms.uDissolve.value = sp > 0.6 ? (sp - 0.6) * 2.0 : 0;

          slashes.forEach((sl, idx) => {
            const loc = age - sl.def.delay;
            if (loc < 0 || loc > 0.72) { sl.g.visible = false; return; }
            if (!sl.started) {
              sl.started = true;
              ctx.audio?._noise?.(0.18, 'bandpass', 1800 + idx * 350, 520, 0.22, 0);
            }
            sl.g.visible = true;
            const k = loc / 0.72;
            const travel = Math.min(dist, loc * sl.def.spd);
            sl.g.position.copy(start).addScaledVector(dir, 1.4 + travel);
            sl.g.scale.setScalar(0.65 + k * 0.75);
            sl.mat.uniforms.uTime.value = loc;
            sl.mat.uniforms.uAlpha.value = Math.sin(Math.min(1, k * 4.5) * Math.PI * 0.5) * (1 - k * 0.85);
            sl.mat.uniforms.uDissolve.value = k > 0.48 ? (k - 0.48) * 1.6 : 0;
            light.position.copy(sl.g.position);
            light.intensity = 2.8 * (1 - k);

            if (!sl.hitDone && travel >= dist * 0.86) {
              sl.hitDone = true;
              if (idx === 2) {
                ring.visible = true;
                ringAge = 0;
                ctx.onShake?.(0.26);
                ctx.onImpact?.(dest, 7.5, 0x4ee8ff);
                ctx.vfx?.emitSmoke?.(dest, 8, { color: 0x1a2844, color2: 0x0c101a, speed: 4.5, size: 4.4, life: 1.2, alpha: 0.28 });
                ctx.vfx?.spawnScorchDecal?.(new THREE.Vector3(dest.x, 0.36, dest.z), { color: 0x38ccff, size: 7.5, icy: true, duration: 4.2 });
              }
              ctx.vfx?.emitSparks?.(dest, 26, { color: sl.def.mid, color2: sl.def.core, speed: 12, size: 0.9, life: 0.75 });
            }
          });

          if (ringAge >= 0) {
            ringAge += dt;
            const rp = Math.min(1, ringAge / 0.55);
            ring.scale.setScalar(2.0 + Math.pow(rp, 0.55) * 13.0);
            ringMat.uniforms.uAlpha.value = (1 - rp) * 0.92;
            ringMat.uniforms.uDissolve.value = rp * 0.7;
          }
        },
        dispose: () => disposeTree(this.scene, root),
      });
    }

    // ==================== III · 圣耀天枪 (EFFEKSEER TRIPLE MAGIC-CIRCLE HYPERBEAM) ====================
    castSolarHyperbeam(start, dest, ctx) {
      ctx.audio?.playTimeRewind?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const dir = dest.clone().sub(start).normalize();
      const beamLen = Math.max(8, start.distanceTo(dest));

      // Stage 1: 3 Concentric Counter-Rotating Effekseer Holy Magic Circles staged in crisp 3D depth along the firing axis!
      const circles = [
        { d: 3.2, sz: 2.5, tex: 'eff_MagicCircle2.png', spin: 2.4, edge: 0xc86a08, mid: 0xffd24c, core: 0xfff8dc },
        { d: 6.2, sz: 3.4, tex: 'eff_MagicCircle5.png', spin: -1.9, edge: 0x1a78d8, mid: 0x74e8ff, core: 0xeaffff },
        { d: 9.2, sz: 2.8, tex: 'k_twirl_01.png',       spin: 3.4, edge: 0xd88814, mid: 0xffe072, core: 0xfff8dc },
      ].map((c) => {
        const mat = createStudioMat(getStudioTex(c.tex), {
          edgeColor: c.edge, midColor: c.mid, coreColor: c.core, spin: c.spin, gain: 1.15,
        });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(c.sz, c.sz), mat);
        m.position.copy(start).addScaledVector(dir, c.d);
        m.lookAt(dest);
        m.renderOrder = 13;
        root.add(m);
        return { m, mat };
      });

      // Stage 2: Effekseer Dual-Layer Scrolling Hyper-Laser Mesh (controlled saturation, zero white rectangle!)
      const beamGroup = new THREE.Group();
      beamGroup.position.copy(start).addScaledVector(dir, 2.2 + (beamLen - 2.0) * 0.5);
      beamGroup.lookAt(dest);

      const effLen = Math.max(6, beamLen - 2.0);
      const innerGeo = new THREE.CylinderGeometry(0.34, 0.14, effLen, 16, 1, true);
      innerGeo.rotateX(Math.PI * 0.5);
      const innerMat = createStudioMat(getStudioTex('eff_LazerMain01.png', true), {
        edgeColor: 0xe87810, midColor: 0xffd458, coreColor: 0xfff6d2,
        scrollY: -5.2, repeatY: 3.0, gain: 1.12,
      });
      const outerGeo = new THREE.CylinderGeometry(0.76, 0.34, effLen, 16, 1, true);
      outerGeo.rotateX(Math.PI * 0.5);
      const outerMat = createStudioMat(getStudioTex('eff_LazerMain02.png', true), {
        edgeColor: 0x1858d0, midColor: 0xffa828, coreColor: 0xffe694,
        scrollY: -3.6, repeatY: 2.5, warp: 0.03, gain: 0.92,
      });
      const innerBeam = new THREE.Mesh(innerGeo, innerMat);
      const outerBeam = new THREE.Mesh(outerGeo, outerMat);
      innerBeam.renderOrder = 15;
      outerBeam.renderOrder = 14;
      beamGroup.add(outerBeam, innerBeam);
      beamGroup.visible = false;
      root.add(beamGroup);

      // 4 Expanding Effekseer Sonic Wave Mach Rings pulsing along beam shaft!
      const machRings = [];
      for (let i = 0; i < 4; i++) {
        const rm = createStudioMat(getStudioTex('eff_Sonic_wave_ring005.png'), {
          edgeColor: 0xd87c12, midColor: 0xffe074, coreColor: 0xfff4cc, gain: 1.05,
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), rm);
        mesh.lookAt(dest);
        mesh.visible = false;
        mesh.renderOrder = 14;
        root.add(mesh);
        machRings.push({ mesh, mat: rm, phase: i * 0.25 });
      }

      const light = new THREE.PointLight(0xffd466, 0, 18);
      light.position.copy(dest).add(new THREE.Vector3(0, 1.5, 0));
      root.add(light);

      let fired = false;
      this._pushEffect({
        age: 0, dur: 1.65,
        update: (dt, age) => {
          const chargeT = 0.28, fireEnd = 0.96;
          // Animate 3 Holy Circles across entire cast
          circles.forEach((c, idx) => {
            c.mat.uniforms.uTime.value = age;
            const pop = Math.min(1, (age - idx * 0.05) / 0.22);
            const fade = age > fireEnd ? Math.max(0, 1 - (age - fireEnd) / 0.55) : 1.0;
            c.m.scale.setScalar(Math.max(0.01, pop * (0.85 + (age > chargeT ? 0.25 : 0))));
            c.mat.uniforms.uAlpha.value = Math.max(0, pop * fade * 0.92);
            c.mat.uniforms.uDissolve.value = age > fireEnd ? (1 - fade) * 0.85 : 0;
          });

          if (age >= chargeT) {
            if (!fired) {
              fired = true;
              ctx.audio?.playLightning?.();
              ctx.onShake?.(0.28);
              ctx.onImpact?.(dest, 7.8, 0xffd864);
              ctx.vfx?.emitSparks?.(dest, 48, { color: 0xffe484, color2: 0xff6e18, speed: 14, size: 1.0, life: 0.9 });
              ctx.vfx?.emitSmoke?.(dest, 10, { color: 0x423020, color2: 0x161214, speed: 5, size: 4.6, life: 1.3, alpha: 0.26 });
              ctx.vfx?.spawnScorchDecal?.(new THREE.Vector3(dest.x, 0.36, dest.z), { color: 0xff9828, size: 8.2, duration: 4.6 });
            }
            beamGroup.visible = true;
            const bt = age - chargeT;
            const inFade = Math.min(1, bt / 0.09);
            const outFade = age > fireEnd ? Math.max(0, 1 - (age - fireEnd) / 0.58) : 1.0;
            const widthPulse = inFade * Math.pow(outFade, 0.7) * (1.0 + Math.sin(age * 36) * 0.08);
            beamGroup.scale.set(Math.max(0.02, widthPulse), Math.max(0.02, widthPulse), 1.0);
            outerBeam.rotation.z = age * 4.5;
            innerMat.uniforms.uTime.value = age;
            outerMat.uniforms.uTime.value = age;
            innerMat.uniforms.uAlpha.value = outFade * 0.96;
            outerMat.uniforms.uAlpha.value = outFade * 0.82;
            outerMat.uniforms.uDissolve.value = (1 - outFade) * 0.8;
            light.intensity = 4.2 * inFade * outFade;

            machRings.forEach((mr) => {
              const mp = ((bt * 1.45 + mr.phase) % 1.0);
              if (age > fireEnd + 0.15) { mr.mesh.visible = false; return; }
              mr.mesh.visible = true;
              mr.mesh.position.copy(start).addScaledVector(dir, 1.5 + mp * (beamLen - 1.5));
              mr.mesh.scale.setScalar(0.55 + mp * 1.45);
              mr.mat.uniforms.uAlpha.value = Math.sin(mp * Math.PI) * outFade * 0.88;
            });
          }
        },
        dispose: () => disposeTree(this.scene, root),
      });
    }

    // ==================== IV · 深渊魔眼 (REALTIMEVFX VOID PORTAL + EFFEKSEER SHADOWEYE COLLAPSE) ====================
    castAbyssalEye(start, dest, ctx) {
      ctx.audio?.playGravityWave?.(true);
      const root = new THREE.Group();
      this.scene.add(root);
      const center = dest.clone();
      center.y = Math.max(3.6, center.y + 1.4);
      const isLow = this.cfg.quality === 'low';

      // Dark NormalBlending Abyssal Fog Backdrop (grounds the purple-crimson glow with dramatic contrast!)
      const darkMat = createStudioMat(getStudioTex('eff_Fog001.png'), {
        edgeColor: 0x0b0314, midColor: 0x24073d, coreColor: 0x420b68,
        spin: -0.9, warp: 0.06, gain: 1.0, additive: false, darkMode: true,
      });
      const darkDisc = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 8.5), darkMat);
      darkDisc.position.copy(center);
      darkDisc.renderOrder = 11;

      // Swirling Polar Vortex Layer (Kenney twirl_02 + Effekseer MagicCircle3!)
      const swirlMat = createStudioMat(getStudioTex('k_twirl_02.png'), {
        edgeColor: 0x5c0ca8, midColor: 0xd03cff, coreColor: 0xff92e0, spin: 3.4, gain: 1.38,
      });
      const swirl = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.8), swirlMat);
      swirl.position.copy(center);
      swirl.renderOrder = 12;

      const sealMat = createStudioMat(getStudioTex('eff_MagicCircle3.png'), {
        edgeColor: 0x8218d8, midColor: 0xe256ff, coreColor: 0xffd2f4, spin: -1.6, gain: 1.25,
      });
      const seal = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6), sealMat);
      seal.position.copy(center);
      seal.renderOrder = 13;

      // Iconic Staring Effekseer ShadowEye Core!
      const eyeMat = createStudioMat(getStudioTex('eff_ShadowEye.png'), {
        edgeColor: 0x9c1068, midColor: 0xff3494, coreColor: 0xffd8f0, warp: 0.02, gain: 1.55,
      });
      const eye = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), eyeMat);
      eye.position.copy(center);
      eye.renderOrder = 15;

      // Collapse Shockwave (Effekseer Shock_wave001)
      const blastMat = createStudioMat(getStudioTex('eff_Shock_wave001.png'), {
        edgeColor: 0x6214cc, midColor: 0xd858ff, coreColor: 0xffe2ff, gain: 1.5,
      });
      const blast = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blastMat);
      blast.position.copy(center);
      blast.visible = false;
      blast.renderOrder = 16;

      root.add(darkDisc, swirl, seal, eye, blast);

      // 4 Inward-Spiralling Void Energy Ribbons pulled into the Abyssal Eye!
      const ribCount = isLow ? 2 : 4;
      const ribbons = [];
      for (let i = 0; i < ribCount; i++) {
        const rm = createStudioMat(getStudioTex('eff_Line01.png', true), {
          edgeColor: 0x6814c8, midColor: 0xe048ff, coreColor: 0xffc6f4, scrollX: -3.5, gain: 1.35,
        });
        ribbons.push({
          rib: new StudioRibbon(this.scene, isLow ? 16 : 28, 0.22, rm, 14),
          ang0: (i / ribCount) * Math.PI * 2,
          elev: (i % 2 === 0 ? 1 : -1) * 1.4,
        });
      }

      const light = new THREE.PointLight(0xc842ff, 2.2, 16);
      light.position.copy(center);
      root.add(light);

      let collapsed = false;
      this._pushEffect({
        age: 0, dur: 1.65,
        update: (dt, age, p, camera) => {
          const openEnd = 0.30, pullEnd = 1.05;
          if (camera) {
            darkDisc.quaternion.copy(camera.quaternion);
            swirl.quaternion.copy(camera.quaternion);
            seal.quaternion.copy(camera.quaternion);
            eye.quaternion.copy(camera.quaternion);
            blast.quaternion.copy(camera.quaternion);
          }

          darkMat.uniforms.uTime.value = age;
          swirlMat.uniforms.uTime.value = age;
          sealMat.uniforms.uTime.value = age;
          eyeMat.uniforms.uTime.value = age;

          if (age < pullEnd) {
            const grow = Math.min(1, age / openEnd);
            const ease = 1 - Math.pow(1 - grow, 3);
            const pulse = 1.0 + Math.sin(age * 12) * 0.04;
            darkDisc.scale.setScalar(ease * pulse);
            swirl.scale.setScalar(ease * (1.05 - Math.max(0, (age - openEnd) / 0.75) * 0.22));
            seal.scale.setScalar(ease * 1.02);
            eye.scale.set(ease * pulse, ease * (0.2 + 0.8 * ease) * pulse, 1);
            darkMat.uniforms.uAlpha.value = ease * 0.86;
            swirlMat.uniforms.uAlpha.value = ease * 0.92;
            sealMat.uniforms.uAlpha.value = ease * 0.78;
            eyeMat.uniforms.uAlpha.value = ease * 0.96;

            // Spiral ribbons pulled smoothly from outer orbit into the eye!
            const pullP = Math.max(0, (age - 0.12) / (pullEnd - 0.12));
            ribbons.forEach((rb) => {
              const r = 6.2 * (1 - pullP * 0.86);
              const a = rb.ang0 + age * 4.8;
              _v0.set(center.x + Math.cos(a) * r, center.y + Math.sin(a * 1.4) * rb.elev * (1 - pullP * 0.7), center.z + Math.sin(a) * r);
              rb.rib.push(_v0, dt, 0.01);
              rb.rib.rebuild(camera, age, ease * 0.9, 1.0);
            });
          } else {
            if (!collapsed) {
              collapsed = true;
              blast.visible = true;
              ctx.audio?.playMeteorStrike?.();
              ctx.onShake?.(0.32);
              ctx.onImpact?.(dest, 9.2, 0xc848ff);
              ctx.vfx?.emitSparks?.(center, isLow ? 22 : 48, { color: 0xf088ff, color2: 0x4810a8, speed: 16, size: 1.0, life: 0.95, gravity: -2 });
              ctx.vfx?.emitSmoke?.(center, isLow ? 5 : 12, { color: 0x260c3a, color2: 0x0b0512, speed: 6, size: 5.0, life: 1.35, alpha: 0.34 });
            }
            const cp = (age - pullEnd) / (1.65 - pullEnd);
            const shrink = Math.max(0, 1 - cp * 2.4);
            darkDisc.scale.setScalar(shrink);
            swirl.scale.setScalar(shrink);
            seal.scale.setScalar(shrink);
            eye.scale.setScalar(shrink * 1.3);
            blast.scale.setScalar(2.5 + Math.pow(cp, 0.5) * 14.5);
            blastMat.uniforms.uAlpha.value = Math.pow(1 - cp, 1.4) * 0.95;
            blastMat.uniforms.uDissolve.value = cp * 0.85;
            light.intensity = 4.6 * Math.pow(1 - cp, 2.0);
            ribbons.forEach((rb) => rb.rib.rebuild(camera, age, Math.max(0, 1 - cp * 2.2), 0.7));
          }
        },
        dispose: () => {
          ribbons.forEach((rb) => rb.rib.dispose());
          disposeTree(this.scene, root);
        },
      });
    }

    // ==================== V · 雷神裁决 (EFFEKSEER MULTI-BOLT PLASMA THUNDERSTORM) ====================
    castMjolnirTempest(start, dest, ctx) {
      ctx.audio?.playLightning?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const isLow = this.cfg.quality === 'low';
      const ground = new THREE.Vector3(dest.x, 0.38, dest.z);

      // Sky MagicCircle1 Storm Seal overhead + ElectricBall charge at wand tip!
      const skySealMat = createStudioMat(getStudioTex('eff_MagicCircle1.png'), {
        edgeColor: 0x1048d8, midColor: 0x52c8ff, coreColor: 0xf4fcff, spin: 2.6, gain: 1.35,
      });
      const skySeal = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), skySealMat);
      skySeal.rotation.x = -Math.PI * 0.5;
      skySeal.position.set(ground.x, 16.5, ground.z);
      root.add(skySeal);

      const orbMat = createStudioMat(getStudioTex('eff_ElectricBall.png'), {
        edgeColor: 0x1866f0, midColor: 0x6ce2ff, coreColor: 0xffffff, spin: 5.0, gain: 1.45,
      });
      const orb = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), orbMat);
      orb.position.copy(start);
      root.add(orb);

      // 5 Cross-Billboard Effekseer Thunder01 / Thunder10 Plasma Bolts slamming down sequentially!
      const boltCount = isLow ? 3 : 5;
      const bolts = [];
      for (let i = 0; i < boltCount; i++) {
        const ang = (i / boltCount) * Math.PI * 2;
        const rad = i === 0 ? 0 : (2.4 + (i % 2) * 1.6);
        const bx = ground.x + Math.cos(ang) * rad;
        const bz = ground.z + Math.sin(ang) * rad;
        const bg = new THREE.Group();
        bg.position.set(bx, 8.4, bz);
        const mat = createStudioMat(getStudioTex(i % 2 === 0 ? 'eff_Thunder01.png' : 'eff_Thunder10.png', true), {
          edgeColor: 0x1852e8, midColor: 0x58d4ff, coreColor: 0xffffff,
          scrollY: -4.2, repeatY: 1.4, warp: 0.03, gain: 1.52,
        });
        // Crossed twin vertical planes so lightning pillar looks crisp 3D from every angle!
        const p1 = new THREE.Mesh(new THREE.PlaneGeometry(i === 0 ? 3.2 : 2.2, 16.5), mat);
        const p2 = new THREE.Mesh(new THREE.PlaneGeometry(i === 0 ? 3.2 : 2.2, 16.5), mat);
        p2.rotation.y = Math.PI * 0.5;
        bg.add(p1, p2);
        bg.visible = false;
        bg.renderOrder = 15;
        root.add(bg);

        const ringMat = createStudioMat(getStudioTex('eff_Shock_wave_ring001.png'), {
          edgeColor: 0x1860e8, midColor: 0x72e4ff, coreColor: 0xffffff, gain: 1.4,
        });
        const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ringMat);
        ring.rotation.x = -Math.PI * 0.5;
        ring.position.set(bx, 0.38, bz);
        ring.visible = false;
        root.add(ring);

        bolts.push({ bg, mat, ring, ringMat, pos: new THREE.Vector3(bx, 0.5, bz), delay: 0.18 + i * 0.11, hit: false });
      }

      const light = new THREE.PointLight(0x64d4ff, 0, 20);
      light.position.set(ground.x, 3.0, ground.z);
      root.add(light);

      this._pushEffect({
        age: 0, dur: 1.45,
        update: (dt, age, p, camera) => {
          skySealMat.uniforms.uTime.value = age;
          orbMat.uniforms.uTime.value = age;
          if (camera) orb.quaternion.copy(camera.quaternion);
          const sealA = age < 0.2 ? age / 0.2 : Math.max(0, 1 - (age - 0.8) / 0.6);
          skySealMat.uniforms.uAlpha.value = sealA * 0.85;
          skySeal.scale.setScalar(0.5 + Math.min(1, age / 0.25) * 0.65);
          orbMat.uniforms.uAlpha.value = Math.max(0, 1 - age / 0.35);

          let peakLight = 0;
          bolts.forEach((b, idx) => {
            const loc = age - b.delay;
            if (loc < 0 || loc > 0.45) { b.bg.visible = false; }
            else {
              b.bg.visible = true;
              if (!b.hit) {
                b.hit = true;
                b.ring.visible = true;
                if (idx === 0) {
                  ctx.onShake?.(0.28);
                  ctx.onImpact?.(ground, 8.2, 0x5cc4ff);
                  ctx.vfx?.spawnScorchDecal?.(ground, { color: 0x4ad4ff, size: 8.0, icy: true, duration: 4.5 });
                }
                ctx.vfx?.emitSparks?.(b.pos, 18, { color: 0xe6fbff, color2: 0x2688ff, speed: 14, size: 0.9, life: 0.65, kind: 2.0 });
                ctx.vfx?.emitSmoke?.(b.pos, 3, { color: 0x1c2a44, color2: 0x0c1018, speed: 4, size: 3.6, life: 1.0, alpha: 0.22 });
              }
              const k = loc / 0.45;
              // Crisp stepped strobe flicker like authentic Effekseer lightning!
              const strobe = k < 0.3 ? 1.0 : (Math.sin(loc * 55) > -0.2 ? (1 - k) * 1.2 : 0.25);
              b.mat.uniforms.uTime.value = Math.floor(loc * 24) * 0.08;
              b.mat.uniforms.uAlpha.value = Math.min(1, strobe);
              b.bg.rotation.y = idx * 0.9 + Math.floor(loc * 18) * 0.6;
              peakLight = Math.max(peakLight, 4.4 * (1 - k));
            }
            if (b.hit) {
              const rp = Math.min(1, Math.max(0, age - b.delay) / 0.55);
              b.ring.scale.setScalar(1.4 + Math.pow(rp, 0.55) * (idx === 0 ? 11.5 : 6.2));
              b.ringMat.uniforms.uAlpha.value = (1 - rp) * 0.88;
              b.ringMat.uniforms.uDissolve.value = rp * 0.7;
            }
          });
          light.intensity = peakLight;
        },
        dispose: () => disposeTree(this.scene, root),
      });
    }

    // ==================== VI · 霜月冰狱 (EFFEKSEER GLACIAL SPIRE CATHEDRAL + FROST MIST) ====================
    castGlacialCathedral(start, dest, ctx) {
      ctx.audio?.playIceFreeze?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const isLow = this.cfg.quality === 'low';
      const ground = new THREE.Vector3(dest.x, 0.36, dest.z);

      // Stage 1: Spreading Effekseer MagicCircle5 + Kenney twirl_01 Frost Floor Seal!
      const sealMat = createStudioMat(getStudioTex('eff_MagicCircle5.png'), {
        edgeColor: 0x0e66a8, midColor: 0x62e2ff, coreColor: 0xf0feff, spin: 0.9, gain: 1.35,
      });
      const seal = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5), sealMat);
      seal.rotation.x = -Math.PI * 0.5;
      seal.position.copy(ground);
      root.add(seal);

      // Stage 2: 11 Sculpted Translucent Ice Crystal Spires textured with real Effekseer Crystal001 / Icicle001!
      const spireCount = isLow ? 6 : 11;
      const spires = [];
      const crystalTex = getStudioTex('eff_Crystal001.png');
      const icicleTex = getStudioTex('eff_Icicle001.png');

      for (let i = 0; i < spireCount; i++) {
        const isCenter = i === 0;
        const ang = (i / Math.max(1, spireCount - 1)) * Math.PI * 2;
        const rad = isCenter ? 0 : (2.6 + (i % 2) * 1.9);
        const h = isCenter ? 7.8 : (4.2 + (i % 3) * 1.3);
        const r = isCenter ? 1.15 : (0.58 + (i % 2) * 0.25);

        const mat = new THREE.MeshStandardMaterial({
          color: 0x76e8ff,
          map: i % 2 === 0 ? crystalTex : icicleTex,
          emissive: 0x1c84c8,
          emissiveIntensity: 0.72,
          roughness: 0.12,
          metalness: 0.35,
          transparent: true,
          opacity: 0.90,
        });
        const geo = new THREE.ConeGeometry(r, h, 6);
        geo.translate(0, h * 0.46, 0);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(ground.x + Math.cos(ang) * rad, 0.25, ground.z + Math.sin(ang) * rad);
        if (!isCenter) {
          mesh.rotation.z = -Math.cos(ang) * 0.26;
          mesh.rotation.x = Math.sin(ang) * 0.26;
        }
        mesh.scale.set(1, 0.01, 1);
        root.add(mesh);
        spires.push({ mesh, mat, delay: isCenter ? 0.14 : (0.20 + (i % 4) * 0.05) });
      }

      const light = new THREE.PointLight(0x7ef2ff, 2.8, 16);
      light.position.set(ground.x, 3.2, ground.z);
      root.add(light);

      let erupted = false, shattered = false;
      this._pushEffect({
        age: 0, dur: 2.15,
        update: (dt, age) => {
          sealMat.uniforms.uTime.value = age;
          const sp = Math.min(1, age / 0.26);
          const endFade = age > 1.55 ? Math.max(0, 1 - (age - 1.55) / 0.6) : 1.0;
          seal.scale.setScalar(0.2 + Math.pow(sp, 0.6) * 0.9);
          sealMat.uniforms.uAlpha.value = sp * endFade * 0.88;
          sealMat.uniforms.uDissolve.value = (1 - endFade) * 0.85;

          if (!erupted && age >= 0.22) {
            erupted = true;
            ctx.audio?.playShatter?.(true);
            ctx.onShake?.(0.24);
            ctx.onImpact?.(ground, 7.8, 0x7ef2ff);
            ctx.vfx?.emitSmoke?.(ground, isLow ? 5 : 10, { color: 0x8cdcf8, color2: 0x1e4466, speed: 5.5, size: 4.8, life: 1.4, alpha: 0.24 });
          }

          spires.forEach((s) => {
            const loc = age - s.delay;
            if (loc < 0) return;
            const grow = Math.min(1, loc / 0.16);
            const ease = 1 - Math.pow(1 - grow, 3);
            s.mesh.scale.set(1, Math.max(0.01, ease), 1);
            s.mat.opacity = 0.90 * endFade;
          });

          if (!shattered && age >= 1.58) {
            shattered = true;
            ctx.audio?.playShatter?.(true);
            ctx.vfx?.emitSparks?.(ground.clone().add(new THREE.Vector3(0, 2.5, 0)), isLow ? 22 : 46, {
              color: 0xe6fdff, color2: 0x38b8ff, speed: 12, spread: 3.5, size: 1.0, life: 0.95, gravity: -6,
            });
          }
          light.intensity = 2.8 * sp * endFade;
        },
        dispose: () => disposeTree(this.scene, root),
      });
    }

    // ==================== VII · 万剑星河 (EFFEKSEER MAGIC-CIRCLE GATES + REAL 3D SWORDS + RIBBON TRAILS) ====================
    castAstralSwordDomain(start, dest, ctx) {
      ctx.audio?.playTimeRewind?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const isLow = this.cfg.quality === 'low';
      const cam = ctx.camera;
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
      const fanCenter = cam.position.clone().addScaledVector(fwd, 6.2).addScaledVector(up, 1.3);

      const count = isLow ? 6 : 10;
      const swords = [];
      const gateTex = getStudioTex('eff_MagicCircle2.png');
      const trailTex = getStudioTex('eff_Line01.png', true);

      for (let i = 0; i < count; i++) {
        const a = ((i / Math.max(1, count - 1)) - 0.5) * Math.PI * 1.1;
        const r = 3.1 + (i % 2) * 0.95;
        const gatePos = fanCenter.clone()
          .addScaledVector(right, Math.sin(a) * r)
          .addScaledVector(up, Math.cos(a) * r * 0.68);
        const landPos = dest.clone().add(new THREE.Vector3((Math.random() - 0.5) * 6.8, 0.4, (Math.random() - 0.5) * 6.8));

        // Glowing Effekseer Golden-Cyan Portal Gate behind each sword!
        const gateMat = createStudioMat(gateTex, {
          edgeColor: 0xc8740c, midColor: 0xffe26c, coreColor: 0xffffff, spin: (i % 2 === 0 ? 2.4 : -2.4), gain: 1.38,
        });
        const gate = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), gateMat);
        gate.position.copy(gatePos);
        gate.lookAt(landPos);
        gate.scale.setScalar(0.01);
        root.add(gate);

        const sw = new THREE.Group();
        if (ctx.swordPrototype) {
          const clone = ctx.swordPrototype.clone(true);
          clone.rotation.x = Math.PI * 0.5;
          clone.traverse((o) => {
            if (o.isMesh && o.material) {
              o.userData.sharedGeo = true; // Never dispose shared prototype geometry!
              o.material = o.material.clone();
              o.material.emissive = new THREE.Color(i % 2 === 0 ? 0xffc842 : 0x4ce2ff);
              o.material.emissiveIntensity = 0.85;
            }
          });
          sw.add(clone);
        } else {
          const blade = new THREE.Mesh(
            new THREE.ConeGeometry(0.16, 2.8, 4),
            new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffe47c : 0x72ecff })
          );
          blade.rotation.x = Math.PI * 0.5;
          sw.add(blade);
        }
        sw.position.copy(gatePos);
        sw.lookAt(landPos);
        sw.scale.setScalar(0.01);
        root.add(sw);

        const ribMat = createStudioMat(trailTex, {
          edgeColor: i % 2 === 0 ? 0xd87c10 : 0x1688e8,
          midColor: i % 2 === 0 ? 0xffe47c : 0x62ecff,
          coreColor: 0xffffff, scrollX: -4.0, gain: 1.4,
        });
        const ribbon = new StudioRibbon(this.scene, isLow ? 12 : 20, 0.14, ribMat, 13);

        swords.push({ gate, gateMat, sw, ribbon, gatePos, landPos, launchAt: 0.34 + i * 0.065, hit: false });
      }

      this._pushEffect({
        age: 0, dur: 2.25,
        update: (dt, age, p, camera) => {
          swords.forEach((s, idx) => {
            s.gateMat.uniforms.uTime.value = age;
            const gPop = Math.min(1, age / 0.22);
            const gFade = age > s.launchAt + 0.18 ? Math.max(0, 1 - (age - s.launchAt - 0.18) / 0.32) : 1.0;
            s.gate.scale.setScalar(Math.max(0.01, gPop * gFade));
            s.gateMat.uniforms.uAlpha.value = gPop * gFade * 0.92;

            if (age < s.launchAt) {
              const emerge = Math.min(1, age / 0.28);
              s.sw.scale.setScalar(Math.max(0.01, emerge * 0.95));
              s.sw.position.copy(s.gatePos).addScaledVector(s.landPos.clone().sub(s.gatePos).normalize(), emerge * 0.9);
              s.sw.lookAt(s.landPos);
            } else {
              const flyT = Math.min(1, (age - s.launchAt) / 0.24);
              s.sw.position.lerpVectors(s.gatePos, s.landPos, flyT * flyT);
              if (flyT < 1) {
                s.ribbon.push(s.sw.position, dt, 0.008);
                s.ribbon.rebuild(camera, age, 0.95, 1.0);
              } else {
                const post = (age - s.launchAt - 0.24);
                s.ribbon.rebuild(camera, age, Math.max(0, 1 - post * 2.4), 0.7);
                if (!s.hit) {
                  s.hit = true;
                  if (idx % 2 === 0) ctx.audio?.playShatter?.(true);
                  if (idx === 0) ctx.onShake?.(0.22);
                  ctx.onImpact?.(s.landPos, 4.4, 0xffe274);
                  ctx.vfx?.emitSparks?.(s.landPos, 16, { color: 0xfff0a0, color2: 0x48d8ff, speed: 10, size: 0.85, life: 0.65 });
                }
                if (p > 0.82) s.sw.scale.setScalar(Math.max(0.01, (1 - p) / 0.18));
              }
            }
          });
        },
        dispose: () => {
          swords.forEach((s) => s.ribbon.dispose());
          disposeTree(this.scene, root);
        },
      });
    }

    // ==================== VIII · 绯樱梦域 (REALTIMEVFX POLAR CYCLONE + EFFEKSEER FLOWERSHOT) ====================
    castSakuraVortex(start, dest, ctx) {
      ctx.audio?.playTornado?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const isLow = this.cfg.quality === 'low';
      const ground = new THREE.Vector3(dest.x, 0.36, dest.z);

      // Floor Effekseer AuroraRing + Rotating Tapered Funnel Mesh (k_twirl_02 + eff_Aurora!)
      const floorMat = createStudioMat(getStudioTex('eff_AuroraRing.png'), {
        edgeColor: 0xb82474, midColor: 0xff8ec8, coreColor: 0xfff0f8, spin: 1.5, gain: 1.35,
      });
      const floorRing = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 10.5), floorMat);
      floorRing.rotation.x = -Math.PI * 0.5;
      floorRing.position.copy(ground);
      root.add(floorRing);

      const funnelGeo = createVortexFunnelGeo(1.4, 4.6, 10.5, isLow ? 18 : 28, 10);
      const funnelMat = createStudioMat(getStudioTex('k_twirl_02.png', true), {
        edgeColor: 0xa61e64, midColor: 0xff82c4, coreColor: 0xffe6f4,
        scrollX: 1.4, scrollY: -1.6, repeatX: 2.0, repeatY: 1.5, warp: 0.04, gain: 1.25,
      });
      const funnel = new THREE.Mesh(funnelGeo, funnelMat);
      funnel.position.copy(ground);
      funnel.renderOrder = 13;
      root.add(funnel);

      // 80 Textured Effekseer FlowerShot.png Petals spiralling gracefully up the vortex!
      const pCount = isLow ? 36 : 84;
      const flowerTex = getStudioTex('eff_FlowerShot.png');
      const petalGeo = new THREE.PlaneGeometry(0.52, 0.52);
      const petalMat = createStudioMat(flowerTex, {
        edgeColor: 0xc82674, midColor: 0xff7cc0, coreColor: 0xffdce8, gain: 1.05, additive: false,
      });
      const petals = [];
      for (let i = 0; i < pCount; i++) {
        const m = new THREE.Mesh(petalGeo, petalMat);
        m.userData.sharedGeo = true;
        m.userData.sharedMat = true;
        m.renderOrder = 14;
        root.add(m);
        petals.push({
          m,
          ang0: Math.random() * Math.PI * 2,
          spd: 2.6 + Math.random() * 2.2,
          hOff: Math.random(),
          rMul: 0.75 + Math.random() * 0.65,
        });
      }

      // Twin Rose-Gold Ribbon Streams wrapping upward around the cyclone!
      const ribbons = [0, Math.PI].map((a0) => ({
        rib: new StudioRibbon(this.scene, isLow ? 18 : 34, 0.24, createStudioMat(getStudioTex('eff_Line01.png', true), {
          edgeColor: 0xd43688, midColor: 0xffa6d8, coreColor: 0xfff2c8, scrollX: -3.2, gain: 1.4,
        }), 14),
        a0,
      }));

      const light = new THREE.PointLight(0xff8ec8, 2.4, 16);
      light.position.set(ground.x, 4.0, ground.z);
      root.add(light);

      let hitDone = false;
      this._pushEffect({
        age: 0, dur: 2.25,
        update: (dt, age, p, camera) => {
          const rise = Math.min(1, age / 0.35);
          const fade = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1.0;
          floorMat.uniforms.uTime.value = age;
          floorMat.uniforms.uAlpha.value = rise * fade * 0.88;
          floorRing.scale.setScalar(0.3 + rise * 0.85);

          funnelMat.uniforms.uTime.value = age;
          funnelMat.uniforms.uAlpha.value = rise * fade * 0.72;
          funnelMat.uniforms.uDissolve.value = (1 - fade) * 0.85;
          funnel.scale.set(0.5 + rise * 0.6, Math.max(0.05, rise), 0.5 + rise * 0.6);
          funnel.rotation.y = age * 2.2;

          petalMat.uniforms.uAlpha.value = rise * fade * 0.94;
          petals.forEach((pt) => {
            const hFrac = (pt.hOff + age * 0.42) % 1.0;
            const r = (1.3 + hFrac * 4.4) * pt.rMul * rise;
            const a = pt.ang0 + age * pt.spd;
            pt.m.position.set(ground.x + Math.cos(a) * r, ground.y + hFrac * 10.2, ground.z + Math.sin(a) * r);
            if (camera) pt.m.quaternion.copy(camera.quaternion);
            pt.m.rotateZ(age * 4 + pt.ang0);
          });

          ribbons.forEach((rb) => {
            const hFrac = Math.min(1, age / 1.45);
            const r = 1.6 + hFrac * 4.2;
            const a = rb.a0 + age * 5.2;
            _v0.set(ground.x + Math.cos(a) * r, ground.y + hFrac * 10.2, ground.z + Math.sin(a) * r);
            rb.rib.push(_v0, dt, 0.01);
            rb.rib.rebuild(camera, age, rise * fade * 0.92, 1.0);
          });

          if (!hitDone && age > 0.42) {
            hitDone = true;
            ctx.onImpact?.(ground, 8.6, 0xff8ec8);
            ctx.vfx?.emitSparks?.(ground.clone().add(new THREE.Vector3(0, 3, 0)), isLow ? 16 : 36, {
              color: 0xffd2ec, color2: 0xff58a8, speed: 9, spread: 3.0, size: 0.85, life: 1.1, gravity: -1.0,
            });
          }
          light.intensity = 2.4 * rise * fade;
        },
        dispose: () => {
          petalGeo.dispose();
          petalMat.dispose();
          ribbons.forEach((rb) => rb.rib.dispose());
          disposeTree(this.scene, root);
        },
      });
    }

    // ==================== IX · 龙卷星璇 (EFFEKSEER TWIN-HELIX EMERALD PLASMA CYCLONE) ====================
    castEmeraldNovaVortex(start, dest, ctx) {
      ctx.audio?.playFireball?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const isLow = this.cfg.quality === 'low';
      const dir = dest.clone().sub(start).normalize();
      const dist = Math.max(8, start.distanceTo(dest));
      const right = new THREE.Vector3().crossVectors(dir, _up).normalize();
      const upDir = new THREE.Vector3().crossVectors(right, dir).normalize();

      // 2 Intertwined Twin-Helix Emerald & Gold Continuous Ribbons corkscrewing straight to target!
      const helixRibs = [
        { phase: 0,       edge: 0x0a7852, mid: 0x38ffaa, core: 0xe6fff4 },
        { phase: Math.PI, edge: 0xc8740c, mid: 0xffd858, core: 0xffffff },
      ].map((h) => ({
        phase: h.phase,
        rib: new StudioRibbon(this.scene, isLow ? 20 : 38, 0.30, createStudioMat(getStudioTex('eff_Line01.png', true), {
          edgeColor: h.edge, midColor: h.mid, coreColor: h.core, scrollX: -4.2, gain: 1.45,
        }), 14),
      }));

      // Impact Effekseer FlameRadiation + Burst01 Emerald Cyclone Core!
      const ground = new THREE.Vector3(dest.x, 0.38, dest.z);
      const funnelGeo = createVortexFunnelGeo(1.1, 4.2, 8.8, isLow ? 18 : 26, 8);
      const funnelMat = createStudioMat(getStudioTex('eff_FlameRadiation.png', true), {
        edgeColor: 0x0c724c, midColor: 0x3cffb4, coreColor: 0xffe884,
        scrollX: 1.8, scrollY: -2.4, repeatX: 2.0, repeatY: 1.6, warp: 0.05, gain: 1.38,
      });
      const funnel = new THREE.Mesh(funnelGeo, funnelMat);
      funnel.position.copy(ground);
      funnel.visible = false;
      root.add(funnel);

      const burstMat = createStudioMat(getStudioTex('eff_Burst01.png'), {
        edgeColor: 0x108c5c, midColor: 0x52ffbc, coreColor: 0xfff4a8, gain: 1.45,
      });
      const burst = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), burstMat);
      burst.rotation.x = -Math.PI * 0.5;
      burst.position.copy(ground);
      burst.visible = false;
      root.add(burst);

      const light = new THREE.PointLight(0x42ffb2, 2.2, 16);
      light.position.copy(start);
      root.add(light);

      let impacted = false;
      this._pushEffect({
        age: 0, dur: 1.75,
        update: (dt, age, p, camera) => {
          const flyEnd = 0.56;
          if (age <= flyEnd) {
            const k = age / flyEnd;
            const along = start.clone().addScaledVector(dir, k * dist);
            const r = 0.5 + Math.sin(k * Math.PI) * 1.35;
            helixRibs.forEach((hr) => {
              const a = k * Math.PI * 6.5 + hr.phase;
              _v0.copy(along).addScaledVector(right, Math.cos(a) * r).addScaledVector(upDir, Math.sin(a) * r);
              hr.rib.push(_v0, dt, 0.008);
              hr.rib.rebuild(camera, age, 0.95, 1.0);
            });
            light.position.copy(along);
          } else {
            if (!impacted) {
              impacted = true;
              funnel.visible = true;
              burst.visible = true;
              ctx.audio?.playMeteorStrike?.();
              ctx.onShake?.(0.26);
              ctx.onImpact?.(ground, 8.4, 0x42ffb2);
              ctx.vfx?.emitSparks?.(ground.clone().add(new THREE.Vector3(0, 2, 0)), isLow ? 20 : 42, {
                color: 0x5effc0, color2: 0xffe26c, speed: 14, size: 0.95, life: 0.9,
              });
              ctx.vfx?.emitSmoke?.(ground, isLow ? 4 : 9, { color: 0x16382c, color2: 0x0c1412, speed: 5, size: 4.5, life: 1.2, alpha: 0.28 });
            }
            const cp = (age - flyEnd) / (1.75 - flyEnd);
            const fade = Math.max(0, 1 - Math.pow(cp, 1.4));
            helixRibs.forEach((hr) => hr.rib.rebuild(camera, age, Math.max(0, 1 - cp * 2.5), 0.7));
            funnelMat.uniforms.uTime.value = age;
            funnelMat.uniforms.uAlpha.value = fade * 0.88;
            funnelMat.uniforms.uDissolve.value = cp * 0.85;
            funnel.scale.set(0.6 + cp * 0.75, Math.min(1, cp * 4) * (1 - cp * 0.2), 0.6 + cp * 0.75);
            funnel.rotation.y = age * 4.2;

            burst.scale.setScalar(2.5 + Math.pow(cp, 0.5) * 12.5);
            burstMat.uniforms.uAlpha.value = fade * 0.9;
            burstMat.uniforms.uDissolve.value = cp * 0.8;
            light.position.copy(ground).add(new THREE.Vector3(0, 2.5, 0));
            light.intensity = 4.2 * fade;
          }
        },
        dispose: () => {
          helixRibs.forEach((hr) => hr.rib.dispose());
          disposeTree(this.scene, root);
        },
      });
    }

    // ==================== X · 极光星陨 (EFFEKSEER AURORA CURTAINS + SAINTARROW STARFALL) ====================
    castAstralisAurora(start, dest, ctx) {
      ctx.audio?.playTimeRewind?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const isLow = this.cfg.quality === 'low';

      // 3 Layered Curved 3D Effekseer Aurora.png Sky Curtains!
      const auroraTex = getStudioTex('eff_Aurora.png', true);
      const curtains = [
        { y: 15.0, z: -18, w: 50, h: 13, ry: 0.14,  edge: 0x3818b8, mid: 0x22d8ff, core: 0x58ffd2 },
        { y: 17.5, z: -13, w: 42, h: 11, ry: -0.20, edge: 0x6c22d8, mid: 0x48ffe0, core: 0xd8fff8 },
      ].map((c, idx) => {
        const geo = new THREE.PlaneGeometry(c.w, c.h, 32, 4);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          pos.setZ(i, Math.sin(x * 0.14 + idx * 1.5) * 3.2);
        }
        const mat = createStudioMat(auroraTex, {
          edgeColor: c.edge, midColor: c.mid, coreColor: c.core,
          scrollX: idx === 0 ? 0.28 : -0.22, repeatX: 2.2, warp: 0.03, gain: 1.32,
        });
        const m = new THREE.Mesh(geo, mat);
        m.position.set(0, c.y, c.z);
        m.rotation.y = c.ry;
        m.renderOrder = 11;
        root.add(m);
        return { m, mat };
      });

      // Overhead Rotating Effekseer AuroraRing + MagicCircle5 Astral Gate!
      const gateMat = createStudioMat(getStudioTex('eff_AuroraRing.png'), {
        edgeColor: 0x4622d8, midColor: 0x44f0ff, coreColor: 0xd8fff6, spin: 0.85, gain: 1.38,
      });
      const gate = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), gateMat);
      gate.rotation.x = -Math.PI * 0.5;
      gate.position.set(dest.x, 18.5, dest.z - 2);
      root.add(gate);

      // 10 Luminous Effekseer SaintArrow.png Shooting Stars with Continuous Ribbons!
      const starCount = isLow ? 5 : 10;
      const arrowTex = getStudioTex('eff_SaintArrow.png');
      const lineTex = getStudioTex('eff_Line01.png', true);
      const stars = [];
      for (let i = 0; i < starCount; i++) {
        const sStart = new THREE.Vector3(dest.x + (Math.random() - 0.5) * 18, 20 + Math.random() * 6, dest.z - 6 + (Math.random() - 0.5) * 10);
        const sEnd = dest.clone().add(new THREE.Vector3((Math.random() - 0.5) * 14, 0.4, (Math.random() - 0.5) * 12));
        const mat = createStudioMat(arrowTex, {
          edgeColor: 0x4c36e8, midColor: 0x58ffe0, coreColor: 0xffffff, gain: 1.5,
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3.2), mat);
        mesh.visible = false;
        mesh.renderOrder = 15;
        root.add(mesh);

        const rib = new StudioRibbon(this.scene, isLow ? 12 : 20, 0.16, createStudioMat(lineTex, {
          edgeColor: 0x6a38f0, midColor: 0x52ffe4, coreColor: 0xffffff, scrollX: -3.5, gain: 1.38,
        }), 14);
        stars.push({ mesh, mat, rib, sStart, sEnd, delay: 0.25 + i * 0.14, hit: false });
      }

      this._pushEffect({
        age: 0, dur: 2.85,
        update: (dt, age, p, camera) => {
          const env = Math.sin(Math.min(1, p) * Math.PI);
          curtains.forEach((c) => {
            c.mat.uniforms.uTime.value = age;
            c.mat.uniforms.uAlpha.value = env * 0.85;
          });
          gateMat.uniforms.uTime.value = age;
          gateMat.uniforms.uAlpha.value = env * 0.88;
          gate.scale.setScalar(0.5 + Math.min(1, age / 0.4) * 0.65);

          stars.forEach((s) => {
            const loc = age - s.delay;
            if (loc < 0) return;
            const k = Math.min(1, loc / 0.44);
            if (k < 1) {
              s.mesh.visible = true;
              s.mesh.position.lerpVectors(s.sStart, s.sEnd, k);
              if (camera) s.mesh.quaternion.copy(camera.quaternion);
              s.rib.push(s.mesh.position, dt, 0.009);
              s.rib.rebuild(camera, age, 0.92, 1.0);
            } else {
              s.mesh.visible = false;
              s.rib.rebuild(camera, age, Math.max(0, 1 - (loc - 0.44) * 2.5), 0.7);
              if (!s.hit) {
                s.hit = true;
                ctx.onImpact?.(s.sEnd, 4.8, 0x58ffe0);
                ctx.vfx?.emitSparks?.(s.sEnd, 18, { color: 0x86ffee, color2: 0xb884ff, speed: 11, size: 0.95, life: 0.78 });
              }
            }
          });
        },
        dispose: () => {
          stars.forEach((s) => s.rib.dispose());
          disposeTree(this.scene, root);
        },
      });
    }
  }

  window.STUDIO_VFX_CONFIG = STUDIO_VFX_CONFIG;
  window.StudioVFXManager = StudioVFXManager;
})();
