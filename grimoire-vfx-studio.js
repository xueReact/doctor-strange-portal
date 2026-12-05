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
      const flare = 1.0 + Math.pow(hn, 1.7) * 0.52 + Math.sin(hn * Math.PI) * 0.16;
      const twist = hn * 1.25;
      const cs = Math.cos(twist), sn = Math.sin(twist);
      pos.setXYZ(i, (x * cs - z * sn) * flare, y + height * 0.5, (x * sn + z * cs) * flare);
    }
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }

  // 2b) Sculpted Faceted Glacial Crystal Obelisk Geometry (chiseled hexagonal prism + sharp crystalline crown!)
  function createCrystalObeliskGeo(radius, height) {
    const geo = new THREE.CylinderGeometry(radius * 0.72, radius * 1.08, height, 6, 4, false);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const hn = Math.max(0, Math.min(1, (y + height * 0.5) / height));
      // Chiseled waist swell at 35% height tapering cleanly to a razor-sharp crystal spire above 70%!
      const profile = hn > 0.70 ? Math.max(0.02, 1.0 - ((hn - 0.70) / 0.30) * 0.98) : (0.95 + Math.sin(hn * Math.PI) * 0.25);
      pos.setXYZ(i, x * profile, y + height * 0.5, z * profile);
    }
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }

  // 2c) Fresnel Translucent Glacial Crystal Shader (deep sapphire interior + blazing cyan-white faceted rim!)
  function createGlacialCrystalMat(tex) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTex:   { value: tex },
        uTime:  { value: 0 },
        uAlpha: { value: 0.94 },
        uDeep:  { value: new THREE.Color(0x09366e) },
        uMid:   { value: new THREE.Color(0x28b8f0) },
        uRim:   { value: new THREE.Color(0xd8fcff) },
      },
      transparent: true,
      depthTest: true,
      depthWrite: true,
      side: THREE.FrontSide,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uTex;
        uniform float uTime;
        uniform float uAlpha;
        uniform vec3 uDeep;
        uniform vec3 uMid;
        uniform vec3 uRim;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          float fres = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewDir))), 2.1);
          vec4 ts = texture2D(uTex, vec2(vUv.x * 1.5, fract(vUv.y - uTime * 0.15)));
          float vein = max(ts.r, max(ts.g, ts.b)) * ts.a;
          float tipGlow = smoothstep(0.55, 0.98, vUv.y);
          vec3 col = mix(uDeep, uMid, clamp(0.28 + vein * 0.55 + tipGlow * 0.45, 0.0, 1.0));
          col = mix(col, uRim, clamp(fres * 1.15 + tipGlow * 0.38, 0.0, 1.0));
          gl_FragColor = vec4(col * (1.05 + fres * 0.55), uAlpha);
        }
      `,
    });
  }

  // 2d) Multi-Chromatic Volumetric Northern Lights Aurora Curtain Shader (Emerald -> Cyan -> Violet -> Magenta, ZERO hard box edges!)
  function createVolumetricAuroraMat(auroraTex) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTex:   { value: auroraTex },
        uTime:  { value: 0 },
        uAlpha: { value: 1.0 },
      },
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float wave = sin(uv.x * 7.5 + uTime * 1.4) * 3.8 + cos(uv.x * 13.0 - uTime * 0.9) * 1.8;
          p.z += wave;
          p.y += sin(uv.x * 5.0 - uTime * 1.1) * 1.6;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTex;
        uniform float uTime;
        uniform float uAlpha;
        varying vec2 vUv;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                     mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }

        void main() {
          // Shimmering vertical magnetic curtain rays
          float xShift = vUv.x * 16.0 + uTime * 0.65;
          float ray1 = sin(xShift * 2.1 + noise(vec2(vUv.x * 6.0, uTime * 0.4)) * 3.5) * 0.5 + 0.5;
          float ray2 = sin(xShift * 4.7 - uTime * 1.4) * 0.5 + 0.5;
          vec4 ts = texture2D(uTex, vec2(fract(vUv.x * 2.4 + uTime * 0.08), vUv.y));
          float texVal = max(ts.r, max(ts.g, ts.b)) * ts.a;

          float curtain = pow(ray1 * 0.6 + ray2 * 0.4, 1.35) * (0.65 + texVal * 0.65);
          // Smooth bottom luminous edge -> tall ethereal fade upward -> zero horizontal hard edges!
          float vFade = smoothstep(0.0, 0.22, vUv.y) * pow(1.0 - smoothstep(0.28, 1.0, vUv.y), 1.35);
          float hFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);

          // True multi-chromatic Northern Lights palette (Emerald -> Electric Cyan -> Royal Violet -> Rose Magenta!)
          vec3 cGreen   = vec3(0.12, 1.00, 0.56);
          vec3 cCyan    = vec3(0.16, 0.86, 1.00);
          vec3 cViolet  = vec3(0.58, 0.24, 1.00);
          vec3 cMagenta = vec3(1.00, 0.26, 0.74);

          vec3 col = mix(cGreen, cCyan, smoothstep(0.10, 0.44, vUv.y));
          col = mix(col, cViolet, smoothstep(0.40, 0.76, vUv.y));
          col = mix(col, cMagenta, smoothstep(0.72, 0.96, vUv.y) * (0.5 + 0.5 * ray1));

          float alpha = clamp((0.26 + curtain * 0.72) * vFade * hFade * uAlpha, 0.0, 0.78);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * (1.02 + curtain * 0.36), alpha);
        }
      `,
    });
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

    // ==================== I · 苍穹剑舞 (COLOSSAL ANIME/EFFEKSEER FULL-FACING TRIPLE DIMENSION SLASHES!) ====================
    castCaelumSlash(start, dest, ctx) {
      ctx.audio?.playTornado?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const center = dest.clone();
      center.y = Math.max(3.6, center.y + 1.2);
      const ground = new THREE.Vector3(dest.x, 0.36, dest.z);

      // Stage 1: Crisp Glowing Effekseer MagicCircle1 Sword-Seal locking onto the target!
      const sealMat = createStudioMat(getStudioTex('eff_MagicCircle1.png'), {
        edgeColor: 0x0e44cc, midColor: 0x38d8ff, coreColor: 0xeaffff, spin: 2.8, gain: 1.25,
      });
      const seal = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), sealMat);
      seal.rotation.x = -Math.PI * 0.5;
      seal.position.copy(ground);
      root.add(seal);

      // Stage 2: 3 COLOSSAL Camera-Facing Sculpted Bowed Crescent Slashes (12m -> 17m wide! NEVER edge-on!)
      const slashDefs = [
        { delay: 0.06, rotZ:  0.64, size: 12.8, tex: 'k_slash_02.png',      inkEdge: 0x081a5c, mid: 0x26d4ff, core: 0xeaffff, riftLen: 11.5 },
        { delay: 0.26, rotZ: -0.64, size: 14.2, tex: 'k_slash_01.png',      inkEdge: 0x380c72, mid: 0xffa030, core: 0xfff8d8, riftLen: 12.5 },
        { delay: 0.48, rotZ:  0.04, size: 17.5, tex: 'eff_SwordLine01.png', inkEdge: 0x083882, mid: 0x48f0ff, core: 0xffffff, riftLen: 15.5 },
      ];
      const slashes = slashDefs.map((d) => {
        const g = new THREE.Group();
        g.position.copy(center);

        // Bowed 3D crescent plane (curves subtly in Z so it feels volumetric!)
        const geo = new THREE.PlaneGeometry(d.size, d.size, 12, 4);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          pos.setZ(i, -Math.pow(x / (d.size * 0.5), 2) * 1.8);
        }
        geo.computeBoundingSphere();

        // Layer A: Dark-ink NormalBlending backdrop shell (RealTimeVFX contrast secret so bright core pops!)
        const darkMat = createStudioMat(getStudioTex(d.tex), {
          edgeColor: 0x060c24, midColor: d.inkEdge, coreColor: d.inkEdge,
          warp: 0.03, gain: 1.0, additive: false, darkMode: true,
        });
        const darkMesh = new THREE.Mesh(geo, darkMat);
        darkMesh.scale.setScalar(1.08);
        darkMesh.position.z = -0.15;
        darkMesh.renderOrder = 13;

        // Layer B: Blazing UV-eroding crescent core!
        const coreMat = createStudioMat(getStudioTex(d.tex), {
          edgeColor: d.inkEdge, midColor: d.mid, coreColor: d.core,
          warp: 0.04, gain: 1.48,
        });
        const coreMesh = new THREE.Mesh(geo, coreMat);
        coreMesh.userData.sharedGeo = true;
        coreMesh.renderOrder = 15;

        // Layer C: Razor-sharp Dimensional Cut Scar hovering along the slice axis!
        const scarGeo = new THREE.PlaneGeometry(d.riftLen, 0.55);
        const scarMat = createStudioMat(getStudioTex('eff_LazerMain01.png', true), {
          edgeColor: d.inkEdge, midColor: d.mid, coreColor: 0xffffff, scrollX: -3.2, gain: 1.45,
        });
        const scarMesh = new THREE.Mesh(scarGeo, scarMat);
        scarMesh.renderOrder = 16;

        g.add(darkMesh, coreMesh, scarMesh);
        g.visible = false;
        root.add(g);
        return { g, darkMat, coreMat, scarMat, scarMesh, def: d, started: false };
      });

      // Stage 3: Towering Vertical Judgment Cleave Pillar + 2 Concentric Effekseer Shockwave Rings!
      const pillarGeo = createVortexFunnelGeo(1.0, 3.2, 14.5, 22, 8);
      const pillarMat = createStudioMat(getStudioTex('eff_LazerMain02.png', true), {
        edgeColor: 0x0a44c8, midColor: 0x48e4ff, coreColor: 0xfff8de,
        scrollY: -3.6, repeatX: 2.0, repeatY: 1.5, gain: 1.25,
      });
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.copy(ground);
      pillar.visible = false;
      pillar.renderOrder = 14;
      root.add(pillar);

      const ringMat = createStudioMat(getStudioTex('eff_Shock_wave_ring001.png'), {
        edgeColor: 0x1054d8, midColor: 0x52e4ff, coreColor: 0xfff6dc, gain: 1.38,
      });
      const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ringMat);
      ring.rotation.x = -Math.PI * 0.5;
      ring.position.set(ground.x, 0.40, ground.z);
      ring.visible = false;
      root.add(ring);

      const light = new THREE.PointLight(0x4ee8ff, 3.6, 18);
      light.position.copy(center);
      root.add(light);

      let finaleDone = false;
      this._pushEffect({
        age: 0, dur: 1.55,
        update: (dt, age, p, camera) => {
          sealMat.uniforms.uTime.value = age;
          const sealFade = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : Math.min(1, age / 0.18);
          sealMat.uniforms.uAlpha.value = sealFade * 0.85;
          seal.scale.setScalar(0.4 + Math.min(1, age / 0.25) * 0.75);

          slashes.forEach((sl, idx) => {
            const loc = age - sl.def.delay;
            if (loc < 0 || loc > 0.85) { sl.g.visible = false; return; }
            if (!sl.started) {
              sl.started = true;
              ctx.audio?._noise?.(0.20, 'bandpass', 1700 + idx * 380, 480, 0.26, 0);
              ctx.onShake?.(0.18 + idx * 0.05);
              if (idx === 2) {
                finaleDone = true;
                pillar.visible = true;
                ring.visible = true;
                ctx.onImpact?.(ground, 9.0, 0x4ee8ff);
                ctx.vfx?.spawnScorchDecal?.(ground, { color: 0x38ccff, size: 8.8, icy: true, duration: 4.5 });
              }
            }
            sl.g.visible = true;
            if (camera) sl.g.quaternion.copy(camera.quaternion);
            sl.g.rotateZ(sl.def.rotZ);
            const k = loc / 0.85;
            // Snappy anime whip-sweep expansion across target!
            const sweep = Math.min(1, loc / 0.14);
            const ease = 1 - Math.pow(1 - sweep, 3);
            sl.g.scale.set(0.25 + ease * 0.92, 0.45 + ease * 0.65, 1.0);
            const fade = k > 0.35 ? Math.max(0, 1 - (k - 0.35) / 0.65) : 1.0;

            sl.darkMat.uniforms.uTime.value = loc;
            sl.darkMat.uniforms.uAlpha.value = fade * 0.72;
            sl.darkMat.uniforms.uDissolve.value = (1 - fade) * 0.85;
            sl.coreMat.uniforms.uTime.value = loc;
            sl.coreMat.uniforms.uAlpha.value = fade * 0.96;
            sl.coreMat.uniforms.uDissolve.value = (1 - fade) * 0.85;
            sl.scarMat.uniforms.uTime.value = loc;
            sl.scarMat.uniforms.uAlpha.value = fade * 0.92;
            sl.scarMesh.scale.set(ease, Math.max(0.08, fade), 1);
          });

          if (finaleDone) {
            const fp = Math.min(1, (age - 0.48) / 0.95);
            const rise = Math.min(1, fp * 5.0);
            const fade = Math.max(0, 1 - Math.pow(fp, 1.35));
            pillarMat.uniforms.uTime.value = age;
            pillarMat.uniforms.uAlpha.value = fade * 0.86;
            pillarMat.uniforms.uDissolve.value = fp * 0.85;
            pillar.scale.set(0.6 + rise * 0.55, Math.max(0.05, rise), 0.6 + rise * 0.55);
            pillar.rotation.y = age * 3.2;

            ring.scale.setScalar(2.5 + Math.pow(fp, 0.5) * 16.5);
            ringMat.uniforms.uAlpha.value = fade * 0.92;
            ringMat.uniforms.uDissolve.value = fp * 0.8;
            light.intensity = 4.2 * fade;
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

    // ==================== VI · 霜月冰狱 (SCULPTED FRESNEL GLACIAL CRYSTAL CATHEDRAL + FROZEN NOVA DOME!) ====================
    castGlacialCathedral(start, dest, ctx) {
      ctx.audio?.playIceFreeze?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const isLow = this.cfg.quality === 'low';
      const ground = new THREE.Vector3(dest.x, 0.36, dest.z);

      // Stage 1: Colossal 20m Counter-Rotating Frost Mandala (Effekseer MagicCircle5 + Kenney twirl_01)
      const sealMat = createStudioMat(getStudioTex('eff_MagicCircle5.png'), {
        edgeColor: 0x0a54a8, midColor: 0x52dcff, coreColor: 0xe6feff, spin: 0.9, gain: 1.35,
      });
      const seal = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), sealMat);
      seal.rotation.x = -Math.PI * 0.5;
      seal.position.copy(ground);
      root.add(seal);

      const haloMat = createStudioMat(getStudioTex('eff_AuroraRing.png'), {
        edgeColor: 0x1668d8, midColor: 0x72f0ff, coreColor: 0xffffff, spin: -1.6, gain: 1.28,
      });
      const crownHalo = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), haloMat);
      crownHalo.rotation.x = -Math.PI * 0.5;
      crownHalo.position.set(ground.x, 9.2, ground.z);
      root.add(crownHalo);

      // Stage 2: 15 Sculpted Beveled Glacial Crystal Obelisks with Fresnel Rim Shader (ZERO plain cones!)
      const crystalMat = createGlacialCrystalMat(getStudioTex('eff_Crystal001.png', true));
      const spireCount = isLow ? 9 : 15;
      const spires = [];
      for (let i = 0; i < spireCount; i++) {
        const isCenter = i === 0;
        const isInner = i >= 1 && i <= 6;
        const ringN = isInner ? 6 : Math.max(1, spireCount - 7);
        const idxInRing = isInner ? (i - 1) : (i - 7);
        const ang = (idxInRing / ringN) * Math.PI * 2 + (isInner ? 0.25 : 0.65);
        const rad = isCenter ? 0 : (isInner ? 3.4 : 6.4);
        const h = isCenter ? 11.8 : (isInner ? (7.4 + (i % 2) * 1.4) : (4.8 + (i % 3) * 0.9));
        const r = isCenter ? 1.55 : (isInner ? 0.95 : 0.72);

        const geo = createCrystalObeliskGeo(r, h);
        const mesh = new THREE.Mesh(geo, crystalMat);
        mesh.userData.sharedMat = true;
        mesh.position.set(ground.x + Math.cos(ang) * rad, 0.22, ground.z + Math.sin(ang) * rad);
        if (!isCenter) {
          mesh.rotation.z = -Math.cos(ang) * (isInner ? 0.24 : 0.42);
          mesh.rotation.x = Math.sin(ang) * (isInner ? 0.24 : 0.42);
        }
        mesh.scale.set(1, 0.01, 1);
        mesh.renderOrder = 11;
        root.add(mesh);
        spires.push({ mesh, delay: isCenter ? 0.12 : (isInner ? 0.18 + idxInRing * 0.03 : 0.30 + idxInRing * 0.025) });
      }

      // Stage 3: Expanding Translucent Frozen Nova Hemisphere Dome + Shatter Shockwave Ring!
      const domeGeo = new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52);
      const domeMat = createStudioMat(getStudioTex('k_twirl_02.png', true), {
        edgeColor: 0x0a56b8, midColor: 0x5ae4ff, coreColor: 0xe6feff,
        scrollX: 0.8, scrollY: -0.6, repeatX: 2.0, gain: 1.15,
      });
      const dome = new THREE.Mesh(domeGeo, domeMat);
      dome.position.copy(ground);
      dome.visible = false;
      dome.renderOrder = 13;
      root.add(dome);

      const shatterRingMat = createStudioMat(getStudioTex('eff_Shock_wave001.png'), {
        edgeColor: 0x1874e8, midColor: 0x7ef4ff, coreColor: 0xffffff, gain: 1.4,
      });
      const shatterRing = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shatterRingMat);
      shatterRing.rotation.x = -Math.PI * 0.5;
      shatterRing.position.set(ground.x, 0.42, ground.z);
      shatterRing.visible = false;
      root.add(shatterRing);

      const light = new THREE.PointLight(0x70e8ff, 3.6, 20);
      light.position.set(ground.x, 4.2, ground.z);
      root.add(light);

      let erupted = false, shattered = false;
      this._pushEffect({
        age: 0, dur: 2.35,
        update: (dt, age) => {
          sealMat.uniforms.uTime.value = age;
          haloMat.uniforms.uTime.value = age;
          crystalMat.uniforms.uTime.value = age;
          domeMat.uniforms.uTime.value = age;

          const sp = Math.min(1, age / 0.24);
          const endFade = age > 1.70 ? Math.max(0, 1 - (age - 1.70) / 0.65) : 1.0;
          seal.scale.setScalar(0.25 + Math.pow(sp, 0.55) * 0.85);
          sealMat.uniforms.uAlpha.value = sp * endFade * 0.92;
          sealMat.uniforms.uDissolve.value = (1 - endFade) * 0.85;

          crownHalo.scale.setScalar(0.35 + Math.pow(sp, 0.6) * 0.78);
          haloMat.uniforms.uAlpha.value = sp * endFade * 0.82;

          if (!erupted && age >= 0.20) {
            erupted = true;
            dome.visible = true;
            ctx.audio?.playShatter?.(true);
            ctx.onShake?.(0.26);
            ctx.onImpact?.(ground, 9.2, 0x7ef2ff);
            ctx.vfx?.emitSmoke?.(ground, isLow ? 4 : 8, { color: 0x72cff2, color2: 0x163858, speed: 5.5, size: 5.5, life: 1.5, alpha: 0.24 });
          }

          if (dome.visible) {
            const dp = Math.min(1, (age - 0.20) / 0.65);
            dome.scale.setScalar(2.0 + Math.pow(dp, 0.5) * 9.5);
            domeMat.uniforms.uAlpha.value = Math.sin(Math.min(1, dp * 3) * Math.PI * 0.5) * (1 - dp) * 0.75;
            domeMat.uniforms.uDissolve.value = dp * 0.8;
          }

          spires.forEach((s) => {
            const loc = age - s.delay;
            if (loc < 0) return;
            const grow = Math.min(1, loc / 0.16);
            const ease = 1 - Math.pow(1 - grow, 3);
            s.mesh.scale.set(1, Math.max(0.01, ease), 1);
          });
          crystalMat.uniforms.uAlpha.value = 0.94 * endFade;

          if (!shattered && age >= 1.68) {
            shattered = true;
            shatterRing.visible = true;
            ctx.audio?.playShatter?.(true);
          }
          if (shattered) {
            const shp = Math.min(1, (age - 1.68) / 0.62);
            shatterRing.scale.setScalar(3.0 + Math.pow(shp, 0.5) * 16.5);
            shatterRingMat.uniforms.uAlpha.value = (1 - shp) * 0.92;
            shatterRingMat.uniforms.uDissolve.value = shp * 0.8;
          }
          light.intensity = 3.6 * sp * endFade;
        },
        dispose: () => {
          crystalMat.dispose();
          disposeTree(this.scene, root);
        },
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

    // ==================== VIII · 绯樱梦域 (COLOSSAL 16m THOUSAND-BLOSSOM SAKURA DOMAIN & GIANT BLOOMING LOTUS!) ====================
    castSakuraVortex(start, dest, ctx) {
      ctx.audio?.playTornado?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const isLow = this.cfg.quality === 'low';
      const ground = new THREE.Vector3(dest.x, 0.36, dest.z);

      // 1) Colossal 22m Illuminated Sacred Blossom Domain (Effekseer MagicCircle3 + AuroraRing!)
      const domainMat = createStudioMat(getStudioTex('eff_MagicCircle3.png'), {
        edgeColor: 0x8e124e, midColor: 0xff62b4, coreColor: 0xffe2f2, spin: 0.75, gain: 1.32,
      });
      const domain = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), domainMat);
      domain.rotation.x = -Math.PI * 0.5;
      domain.position.copy(ground);
      root.add(domain);

      const floorRingMat = createStudioMat(getStudioTex('eff_AuroraRing.png'), {
        edgeColor: 0xb82474, midColor: 0xff8ec8, coreColor: 0xfff0cc, spin: -1.4, gain: 1.38,
      });
      const floorRing = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), floorRingMat);
      floorRing.rotation.x = -Math.PI * 0.5;
      floorRing.position.set(ground.x, 0.40, ground.z);
      root.add(floorRing);

      // 2) Giant 10m Sculpted 3D Blooming 5-Petal Sakura Crest Unfurling in the Center!
      const lotusGroup = new THREE.Group();
      lotusGroup.position.set(ground.x, 0.55, ground.z);
      const lotusPetalMat = createStudioMat(getStudioTex('eff_Aurora.png', true), {
        edgeColor: 0x9c1658, midColor: 0xff66b8, coreColor: 0xffe8b8, scrollY: -0.6, gain: 1.25, additive: false,
      });
      const lotusPetals = [];
      for (let i = 0; i < 5; i++) {
        const pivot = new THREE.Group();
        pivot.rotation.y = (i / 5) * Math.PI * 2;
        const pGeo = new THREE.PlaneGeometry(3.2, 6.2, 6, 8);
        const pPos = pGeo.attributes.position;
        for (let k = 0; k < pPos.count; k++) {
          const x = pPos.getX(k), y = pPos.getY(k);
          const yn = (y + 3.1) / 6.2;
          const taper = Math.sin(Math.min(1, Math.max(0, yn)) * Math.PI);
          pPos.setXYZ(k, x * (0.25 + taper * 0.95), y + 3.1, Math.pow(yn, 1.8) * 1.4);
        }
        pGeo.computeBoundingSphere();
        const pm = new THREE.Mesh(pGeo, lotusPetalMat);
        pm.userData.sharedMat = true;
        pm.renderOrder = 12;
        pivot.add(pm);
        lotusGroup.add(pivot);
        lotusPetals.push(pivot);
      }
      root.add(lotusGroup);

      // 3) Towering 16m Triple-Shell Sculpted Rose-Gold Silk Vortex (NormalBlending dark outer + blazing mid + gold core!)
      const outerGeo = createVortexFunnelGeo(2.8, 7.6, 16.0, isLow ? 18 : 28, 10);
      const outerMat = createStudioMat(getStudioTex('k_twirl_02.png', true), {
        edgeColor: 0x480828, midColor: 0xc82478, coreColor: 0xff82c8,
        scrollX: 1.2, scrollY: -1.6, repeatX: 2.0, repeatY: 1.5, warp: 0.04, gain: 1.15, additive: false,
      });
      const outerFunnel = new THREE.Mesh(outerGeo, outerMat);
      outerFunnel.position.copy(ground);
      outerFunnel.renderOrder = 12;

      const midGeo = createVortexFunnelGeo(1.7, 5.4, 15.0, isLow ? 16 : 24, 10);
      const midMat = createStudioMat(getStudioTex('eff_Aurora.png', true), {
        edgeColor: 0xb82474, midColor: 0xff86cc, coreColor: 0xffeab8,
        scrollX: -1.6, scrollY: -2.2, repeatX: 2.0, repeatY: 1.8, warp: 0.04, gain: 1.32,
      });
      const midFunnel = new THREE.Mesh(midGeo, midMat);
      midFunnel.position.copy(ground);
      midFunnel.renderOrder = 13;

      const coreGeo = createVortexFunnelGeo(0.7, 2.2, 16.5, 16, 8);
      const coreMat = createStudioMat(getStudioTex('eff_LazerMain01.png', true), {
        edgeColor: 0xd84292, midColor: 0xffb6dc, coreColor: 0xfff8dc,
        scrollY: -3.2, repeatY: 2.0, gain: 1.25,
      });
      const corePillar = new THREE.Mesh(coreGeo, coreMat);
      corePillar.position.copy(ground);
      corePillar.renderOrder = 14;
      root.add(outerFunnel, midFunnel, corePillar);

      // 4) 4 Broad Sweeping Rose-Gold Continuous Silk Ribbons + 32 Large Crisp Textured Effekseer FlowerShot Blossoms!
      const ribCount = isLow ? 2 : 4;
      const ribbons = [];
      for (let i = 0; i < ribCount; i++) {
        ribbons.push({
          rib: new StudioRibbon(this.scene, isLow ? 20 : 38, 0.44, createStudioMat(getStudioTex('eff_Line01.png', true), {
            edgeColor: 0xb82274, midColor: 0xff8cd0, coreColor: 0xfff2c4, scrollX: -3.4, gain: 1.35,
          }), 15),
          a0: (i / ribCount) * Math.PI * 2,
          dir: i % 2 === 0 ? 1 : -1,
        });
      }

      const pCount = isLow ? 16 : 32;
      const petalGeo = new THREE.PlaneGeometry(1.15, 1.15);
      const petalMat = createStudioMat(getStudioTex('eff_FlowerShot.png'), {
        edgeColor: 0xc82272, midColor: 0xff7cc2, coreColor: 0xffdce8, gain: 1.08, additive: false,
      });
      const petals = [];
      for (let i = 0; i < pCount; i++) {
        const m = new THREE.Mesh(petalGeo, petalMat);
        m.userData.sharedGeo = true;
        m.userData.sharedMat = true;
        m.renderOrder = 15;
        root.add(m);
        petals.push({
          m, ang0: (i / pCount) * Math.PI * 2, spd: 2.2 + (i % 4) * 0.45,
          hOff: Math.random(), rMul: 0.8 + (i % 3) * 0.25,
        });
      }

      const light = new THREE.PointLight(0xff7ec8, 3.8, 22);
      light.position.set(ground.x, 5.5, ground.z);
      root.add(light);

      let hitDone = false;
      this._pushEffect({
        age: 0, dur: 2.45,
        update: (dt, age, p, camera) => {
          const rise = Math.min(1, age / 0.34);
          const ease = 1 - Math.pow(1 - rise, 3);
          const fade = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1.0;

          domainMat.uniforms.uTime.value = age;
          domainMat.uniforms.uAlpha.value = ease * fade * 0.90;
          domain.scale.setScalar(0.3 + ease * 0.75);

          floorRingMat.uniforms.uTime.value = age;
          floorRingMat.uniforms.uAlpha.value = ease * fade * 0.92;
          floorRing.scale.setScalar(0.35 + ease * 0.72);

          // Unfurl Giant 3D Blooming Sakura Lotus!
          lotusPetalMat.uniforms.uTime.value = age;
          lotusPetalMat.uniforms.uAlpha.value = ease * fade * 0.84;
          lotusGroup.rotation.y = age * 0.65;
          lotusPetals.forEach((pv) => {
            pv.rotation.x = 0.25 + ease * 0.88; // Opens gracefully outward!
          });

          outerMat.uniforms.uTime.value = age; outerMat.uniforms.uAlpha.value = ease * fade * 0.72; outerMat.uniforms.uDissolve.value = (1 - fade) * 0.85;
          midMat.uniforms.uTime.value = age;   midMat.uniforms.uAlpha.value = ease * fade * 0.85;   midMat.uniforms.uDissolve.value = (1 - fade) * 0.85;
          coreMat.uniforms.uTime.value = age;  coreMat.uniforms.uAlpha.value = ease * fade * 0.88;  coreMat.uniforms.uDissolve.value = (1 - fade) * 0.85;

          outerFunnel.scale.set(0.5 + ease * 0.55, Math.max(0.05, ease), 0.5 + ease * 0.55);
          outerFunnel.rotation.y = age * 1.8;
          midFunnel.scale.set(0.5 + ease * 0.55, Math.max(0.05, ease), 0.5 + ease * 0.55);
          midFunnel.rotation.y = -age * 2.6;
          corePillar.scale.set(0.5 + ease * 0.55, Math.max(0.05, ease), 0.5 + ease * 0.55);

          petalMat.uniforms.uAlpha.value = ease * fade * 0.95;
          petals.forEach((pt) => {
            const hFrac = (pt.hOff + age * 0.38) % 1.0;
            const r = (2.6 + hFrac * 6.8) * pt.rMul * ease;
            const a = pt.ang0 + age * pt.spd;
            pt.m.position.set(ground.x + Math.cos(a) * r, ground.y + 0.8 + hFrac * 14.5, ground.z + Math.sin(a) * r);
            if (camera) pt.m.quaternion.copy(camera.quaternion);
            pt.m.rotateZ(age * 3.5 + pt.ang0);
          });

          ribbons.forEach((rb) => {
            const hFrac = Math.min(1, age / 1.55);
            const r = 2.4 + hFrac * 6.8;
            const a = rb.a0 + age * 4.8 * rb.dir;
            _v0.set(ground.x + Math.cos(a) * r, ground.y + 0.6 + hFrac * 15.0, ground.z + Math.sin(a) * r);
            rb.rib.push(_v0, dt, 0.008);
            rb.rib.rebuild(camera, age, ease * fade * 0.94, 1.0);
          });

          if (!hitDone && age > 0.36) {
            hitDone = true;
            ctx.onShake?.(0.24);
            ctx.onImpact?.(ground, 10.5, 0xff8ec8);
          }
          light.intensity = 3.8 * ease * fade;
        },
        dispose: () => {
          petalGeo.dispose();
          petalMat.dispose();
          lotusPetalMat.dispose();
          ribbons.forEach((rb) => rb.rib.dispose());
          disposeTree(this.scene, root);
        },
      });
    }

    // ==================== IX · 龙卷星璇 (COLOSSAL 19m EMERALD SUPERNOVA MAELSTROM + WIND-BLADE RINGS!) ====================
    castEmeraldNovaVortex(start, dest, ctx) {
      ctx.audio?.playFireball?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const isLow = this.cfg.quality === 'low';
      const ground = new THREE.Vector3(dest.x, 0.38, dest.z);
      const dir = dest.clone().sub(start).normalize();
      const dist = Math.max(8, start.distanceTo(dest));
      const right = new THREE.Vector3().crossVectors(dir, _up);
      if (right.lengthSq() < 1e-4) right.set(1, 0, 0); else right.normalize();
      const upDir = new THREE.Vector3().crossVectors(right, dir).normalize();

      // Stage 1: Twin Thick Jade & Gold Intertwined Ribbons screaming into the arena!
      const helixRibs = [
        { phase: 0,       edge: 0x0a7852, mid: 0x38ffaa, core: 0xe6fff4 },
        { phase: Math.PI, edge: 0xc8740c, mid: 0xffd858, core: 0xffffff },
      ].map((h) => ({
        phase: h.phase,
        rib: new StudioRibbon(this.scene, isLow ? 22 : 42, 0.42, createStudioMat(getStudioTex('eff_Line01.png', true), {
          edgeColor: h.edge, midColor: h.mid, coreColor: h.core, scrollX: -4.2, gain: 1.45,
        }), 14),
      }));

      // Stage 2: COLOSSAL 19m Triple-Shell Sculpted Emerald Maelstrom Tornado!
      const stormGroup = new THREE.Group();
      stormGroup.position.copy(ground);
      stormGroup.visible = false;
      root.add(stormGroup);

      // Shell A: Dark Jade NormalBlending Outer Wind Shroud (gives huge 3D solidity & contrast!)
      const shroudGeo = createVortexFunnelGeo(2.8, 7.8, 18.5, isLow ? 18 : 28, 12);
      const shroudMat = createStudioMat(getStudioTex('k_twirl_02.png', true), {
        edgeColor: 0x041e18, midColor: 0x0c5e46, coreColor: 0x26d89c,
        scrollX: 1.6, scrollY: -2.0, repeatX: 2.0, repeatY: 1.8, warp: 0.05, gain: 1.12, additive: false,
      });
      const shroud = new THREE.Mesh(shroudGeo, shroudMat);
      shroud.renderOrder = 12;

      // Shell B: Blazing Turquoise-Emerald Effekseer FlameRadiation Storm Wall!
      const wallGeo = createVortexFunnelGeo(1.8, 5.6, 18.0, isLow ? 18 : 26, 10);
      const wallMat = createStudioMat(getStudioTex('eff_FlameRadiation.png', true), {
        edgeColor: 0x0a7852, midColor: 0x38ffba, coreColor: 0xffe882,
        scrollX: -2.2, scrollY: -2.8, repeatX: 2.4, repeatY: 1.8, warp: 0.05, gain: 1.38,
      });
      const wall = new THREE.Mesh(wallGeo, wallMat);
      wall.renderOrder = 13;

      // Shell C: Roaring Molten-Gold Inner Plasma Column!
      const coreGeo = createVortexFunnelGeo(0.75, 2.2, 19.0, 16, 8);
      const coreMat = createStudioMat(getStudioTex('eff_LazerMain01.png', true), {
        edgeColor: 0xd88814, midColor: 0xffe268, coreColor: 0xffffff,
        scrollY: -4.2, repeatY: 2.4, gain: 1.35,
      });
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.renderOrder = 14;

      // 4 Massive Sweeping Curved Emerald Wind-Blade Crescents orbiting the tornado body!
      const windBlades = [];
      for (let i = 0; i < 4; i++) {
        const bGeo = createCurvedSlashGeo(4.8 + i * 1.4, Math.PI * 1.25, 2.2 + i * 0.35, 28);
        const bMat = createStudioMat(getStudioTex('eff_SwordLine01.png', true), {
          edgeColor: 0x0c7450, midColor: i % 2 === 0 ? 0x42ffb8 : 0xffe068, coreColor: 0xffffff,
          scrollX: -2.8, gain: 1.38,
        });
        const bm = new THREE.Mesh(bGeo, bMat);
        bm.position.y = 2.6 + i * 3.6;
        bm.rotation.x = (i % 2 === 0 ? 0.22 : -0.22);
        bm.renderOrder = 15;
        stormGroup.add(bm);
        windBlades.push({ bm, bMat, spd: (i % 2 === 0 ? 1 : -1) * (4.2 + i * 0.6) });
      }

      // Colossal Ground Pressure Ring + Overhead Celestial Crown Seal!
      const groundRingMat = createStudioMat(getStudioTex('eff_Shock_wave_ring001.png'), {
        edgeColor: 0x0a7852, midColor: 0x4effbc, coreColor: 0xfff4b0, gain: 1.4,
      });
      const groundRing = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), groundRingMat);
      groundRing.rotation.x = -Math.PI * 0.5;
      groundRing.position.y = 0.06;
      groundRing.renderOrder = 14;

      const crownMat = createStudioMat(getStudioTex('eff_MagicCircle1.png'), {
        edgeColor: 0x108860, midColor: 0x52ffbc, coreColor: 0xffe88c, spin: 2.2, gain: 1.35,
      });
      const crown = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), crownMat);
      crown.rotation.x = -Math.PI * 0.5;
      crown.position.y = 16.5;
      crown.renderOrder = 13;

      stormGroup.add(shroud, wall, core, groundRing, crown);

      const light = new THREE.PointLight(0x42ffb2, 2.8, 22);
      light.position.copy(start);
      root.add(light);

      let impacted = false;
      this._pushEffect({
        age: 0, dur: 2.15,
        update: (dt, age, p, camera) => {
          const flyEnd = 0.44;
          if (age <= flyEnd) {
            const k = age / flyEnd;
            const along = start.clone().addScaledVector(dir, k * dist);
            const r = 0.6 + Math.sin(k * Math.PI) * 1.65;
            helixRibs.forEach((hr) => {
              const a = k * Math.PI * 6.0 + hr.phase;
              _v0.copy(along).addScaledVector(right, Math.cos(a) * r).addScaledVector(upDir, Math.sin(a) * r);
              hr.rib.push(_v0, dt, 0.007);
              hr.rib.rebuild(camera, age, 0.96, 1.0);
            });
            light.position.copy(along);
          } else {
            if (!impacted) {
              impacted = true;
              stormGroup.visible = true;
              ctx.audio?.playMeteorStrike?.();
              ctx.onShake?.(0.32);
              ctx.onImpact?.(ground, 10.5, 0x42ffb2);
              ctx.vfx?.emitSmoke?.(ground, isLow ? 4 : 8, { color: 0x12382c, color2: 0x081412, speed: 6, size: 5.8, life: 1.4, alpha: 0.30 });
              ctx.vfx?.spawnScorchDecal?.(ground, { color: 0x2cff9c, size: 9.5, icy: true, duration: 4.5 });
            }
            const cp = (age - flyEnd) / (2.15 - flyEnd);
            const rise = Math.min(1, cp * 5.0);
            const fade = cp > 0.68 ? Math.max(0, 1 - (cp - 0.68) / 0.32) : 1.0;

            helixRibs.forEach((hr) => hr.rib.rebuild(camera, age, Math.max(0, 1 - cp * 2.6), 0.7));

            shroudMat.uniforms.uTime.value = age; shroudMat.uniforms.uAlpha.value = fade * 0.78; shroudMat.uniforms.uDissolve.value = (1 - fade) * 0.85;
            wallMat.uniforms.uTime.value = age;   wallMat.uniforms.uAlpha.value = fade * 0.92;   wallMat.uniforms.uDissolve.value = (1 - fade) * 0.85;
            coreMat.uniforms.uTime.value = age;   coreMat.uniforms.uAlpha.value = fade * 0.92;   coreMat.uniforms.uDissolve.value = (1 - fade) * 0.85;
            crownMat.uniforms.uTime.value = age;  crownMat.uniforms.uAlpha.value = fade * 0.88;

            stormGroup.scale.set(0.65 + rise * 0.45, Math.max(0.05, rise), 0.65 + rise * 0.45);
            shroud.rotation.y = age * 2.4;
            wall.rotation.y = -age * 3.8;
            core.rotation.y = age * 5.2;

            windBlades.forEach((wb) => {
              wb.bm.rotation.y = age * wb.spd;
              wb.bMat.uniforms.uTime.value = age;
              wb.bMat.uniforms.uAlpha.value = fade * 0.92;
              wb.bMat.uniforms.uDissolve.value = (1 - fade) * 0.8;
            });

            const rp = Math.min(1, cp * 1.4);
            groundRing.scale.setScalar(3.0 + Math.pow(rp, 0.5) * 17.5);
            groundRingMat.uniforms.uAlpha.value = (1 - rp) * 0.92;
            groundRingMat.uniforms.uDissolve.value = rp * 0.8;

            light.position.copy(ground).add(new THREE.Vector3(0, 5.0, 0));
            light.intensity = 4.6 * fade;
          }
        },
        dispose: () => {
          helixRibs.forEach((hr) => hr.rib.dispose());
          disposeTree(this.scene, root);
        },
      });
    }

    // ==================== X · 极光星陨 (TRUE MULTI-CHROMATIC VOLUMETRIC AURORA DOME + ASTRAL COMET PILLARS!) ====================
    castAstralisAurora(start, dest, ctx) {
      ctx.audio?.playTimeRewind?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const isLow = this.cfg.quality === 'low';

      // 1) 4 Sweeping Volumetric Multi-Chromatic Northern Lights Curtains (Emerald -> Cyan -> Violet -> Magenta!)
      const auroraTex = getStudioTex('eff_Aurora.png', true);
      const curtainDefs = [
        { x: 0,  y: 13.5, z: -22, w: 62, h: 19, ry:  0.08 },
        { x: -6, y: 15.5, z: -15, w: 54, h: 17, ry:  0.34 },
        { x:  6, y: 16.0, z: -14, w: 54, h: 17, ry: -0.32 },
        { x:  0, y: 19.5, z: -10, w: 46, h: 15, ry:  0.00 },
      ].slice(0, isLow ? 2 : 4);

      const curtains = curtainDefs.map((c) => {
        const geo = new THREE.PlaneGeometry(c.w, c.h, 40, 6);
        const mat = createVolumetricAuroraMat(auroraTex);
        const m = new THREE.Mesh(geo, mat);
        m.position.set(c.x, c.y, c.z);
        m.rotation.y = c.ry;
        m.renderOrder = 11;
        root.add(m);
        return { m, mat };
      });

      // 2) Colossal 26m Overhead Astral Galaxy Portal (Effekseer MagicCircle5 + AuroraRing!)
      const gateMat = createStudioMat(getStudioTex('eff_MagicCircle5.png'), {
        edgeColor: 0x5c22e8, midColor: 0x38f0ff, coreColor: 0xe6fff8, spin: 0.7, gain: 1.32,
      });
      const gate = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), gateMat);
      gate.rotation.x = -Math.PI * 0.5;
      gate.position.set(dest.x, 19.5, dest.z - 2);
      root.add(gate);

      const ringPortalMat = createStudioMat(getStudioTex('eff_AuroraRing.png'), {
        edgeColor: 0x8e28e8, midColor: 0x48ffd8, coreColor: 0xffffff, spin: -1.2, gain: 1.35,
      });
      const ringPortal = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), ringPortalMat);
      ringPortal.rotation.x = -Math.PI * 0.5;
      ringPortal.position.set(dest.x, 19.2, dest.z - 2);
      root.add(ringPortal);

      // 3) 6 Colossal Sculpted Astral Comet Lances + Prismatic Aurora Ribbons + Towering 11m Impact Light Pillars!
      const lanceCount = isLow ? 4 : 6;
      const lineTex = getStudioTex('eff_LazerMain01.png', true);
      const beamTex = getStudioTex('eff_LazerMain02.png', true);
      const shockTex = getStudioTex('eff_Shock_wave_ring001.png');
      const lances = [];

      for (let i = 0; i < lanceCount; i++) {
        const ang = (i / lanceCount) * Math.PI * 2;
        const rad = i === 0 ? 0 : (4.2 + (i % 2) * 3.2);
        const sEnd = new THREE.Vector3(dest.x + Math.cos(ang) * rad, 0.38, dest.z + Math.sin(ang) * rad);
        const sStart = sEnd.clone().add(new THREE.Vector3(-8 + (i % 3) * 4, 21, -7));

        const lanceGeo = new THREE.CylinderGeometry(0.06, 0.36, 5.2, 8, 1, true);
        lanceGeo.rotateX(Math.PI * 0.5);
        const lanceMat = createStudioMat(beamTex, {
          edgeColor: i % 2 === 0 ? 0x6224f0 : 0x10a888,
          midColor: i % 2 === 0 ? 0x42f0ff : 0x58ffd2,
          coreColor: 0xffffff, scrollY: -4.0, gain: 1.45,
        });
        const lanceMesh = new THREE.Mesh(lanceGeo, lanceMat);
        lanceMesh.visible = false;
        lanceMesh.renderOrder = 15;
        root.add(lanceMesh);

        const rib = new StudioRibbon(this.scene, isLow ? 16 : 28, 0.34, createStudioMat(lineTex, {
          edgeColor: 0x7228f0, midColor: 0x48ffe2, coreColor: 0xffffff, scrollX: -3.6, gain: 1.38,
        }), 14);

        // Towering 11m Vertical Aurora Impact Light Pillar!
        const pilGeo = createVortexFunnelGeo(0.85, 2.4, 11.5, 16, 6);
        const pilMat = createStudioMat(auroraTex, {
          edgeColor: 0x5e22e8, midColor: 0x38f0ff, coreColor: 0x86ffe8, scrollY: -2.2, repeatY: 1.5, gain: 1.35,
        });
        const pilMesh = new THREE.Mesh(pilGeo, pilMat);
        pilMesh.position.copy(sEnd);
        pilMesh.visible = false;
        pilMesh.renderOrder = 14;
        root.add(pilMesh);

        const rMat = createStudioMat(shockTex, {
          edgeColor: 0x6828f0, midColor: 0x54ffe4, coreColor: 0xffffff, gain: 1.38,
        });
        const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), rMat);
        rMesh.rotation.x = -Math.PI * 0.5;
        rMesh.position.set(sEnd.x, 0.42, sEnd.z);
        rMesh.visible = false;
        root.add(rMesh);

        lances.push({ lanceMesh, lanceMat, rib, pilMesh, pilMat, rMesh, rMat, sStart, sEnd, delay: 0.22 + i * 0.18, hit: false, hitAt: 0 });
      }

      const light = new THREE.PointLight(0x48ffe2, 3.2, 24);
      light.position.set(dest.x, 6.0, dest.z);
      root.add(light);

      this._pushEffect({
        age: 0, dur: 3.1,
        update: (dt, age, p, camera) => {
          const env = Math.sin(Math.min(1, p) * Math.PI);
          curtains.forEach((c) => {
            c.mat.uniforms.uTime.value = age;
            c.mat.uniforms.uAlpha.value = env * 0.64;
          });
          gateMat.uniforms.uTime.value = age;
          gateMat.uniforms.uAlpha.value = env * 0.90;
          ringPortalMat.uniforms.uTime.value = age;
          ringPortalMat.uniforms.uAlpha.value = env * 0.92;
          const gp = 0.4 + Math.min(1, age / 0.35) * 0.65;
          gate.scale.setScalar(gp);
          ringPortal.scale.setScalar(gp);

          lances.forEach((l, idx) => {
            const loc = age - l.delay;
            if (loc < 0) return;
            const k = Math.min(1, loc / 0.38);
            if (k < 1) {
              l.lanceMesh.visible = true;
              l.lanceMesh.position.lerpVectors(l.sStart, l.sEnd, k);
              l.lanceMesh.lookAt(l.sEnd);
              l.lanceMat.uniforms.uTime.value = age;
              l.rib.push(l.lanceMesh.position, dt, 0.008);
              l.rib.rebuild(camera, age, 0.95, 1.0);
            } else {
              l.lanceMesh.visible = false;
              const post = loc - 0.38;
              l.rib.rebuild(camera, age, Math.max(0, 1 - post * 2.2), 0.7);
              if (!l.hit) {
                l.hit = true;
                l.hitAt = age;
                l.pilMesh.visible = true;
                l.rMesh.visible = true;
                if (idx === 0) ctx.onShake?.(0.24);
                ctx.onImpact?.(l.sEnd, 5.5, 0x58ffe0);
              }
              const pp = Math.min(1, (age - l.hitAt) / 0.95);
              const rise = Math.min(1, pp * 5.0);
              const pf = Math.max(0, 1 - Math.pow(pp, 1.3));
              l.pilMat.uniforms.uTime.value = age;
              l.pilMat.uniforms.uAlpha.value = pf * 0.88;
              l.pilMat.uniforms.uDissolve.value = pp * 0.82;
              l.pilMesh.scale.set(0.55 + rise * 0.55, Math.max(0.05, rise), 0.55 + rise * 0.55);
              l.pilMesh.rotation.y = age * 2.5 + idx;

              l.rMesh.scale.setScalar(1.8 + Math.pow(pp, 0.5) * 9.5);
              l.rMat.uniforms.uAlpha.value = pf * 0.90;
              l.rMat.uniforms.uDissolve.value = pp * 0.8;
            }
          });
          light.intensity = 3.4 * env;
        },
        dispose: () => {
          lances.forEach((l) => l.rib.dispose());
          disposeTree(this.scene, root);
        },
      });
    }
  }

  window.STUDIO_VFX_CONFIG = STUDIO_VFX_CONFIG;
  window.StudioVFXManager = StudioVFXManager;
})();
