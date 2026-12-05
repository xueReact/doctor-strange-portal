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

  // 2b) Sculpted Faceted Irregular Glacial Crystal Geometry (flat-shaded diamond facets, NEVER smooth plastic cones!)
  function createCrystalObeliskGeo(radius, height, seed = 1) {
    const raw = new THREE.CylinderGeometry(radius * 0.58, radius * 1.02, height, 6, 4, false);
    const geo = raw.toNonIndexed(); // Hard flat-shaded crystal facets!
    raw.dispose();
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const hn = Math.max(0, Math.min(1, (y + height * 0.5) / height));
      const ang = Math.atan2(z, x);
      const asym = 0.85 + 0.25 * Math.sin(ang * 2.0 + seed * 1.7);
      const profile = hn > 0.68
        ? Math.max(0.015, 1.0 - ((hn - 0.68) / 0.32) * 0.985)
        : (0.92 + Math.sin(hn * Math.PI) * 0.22);
      pos.setXYZ(i, x * profile * asym, y + height * 0.5, z * profile * asym);
    }
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }

  // 2c) True Glassy Refractive Glacial Ice Shader (Pierre Glass.png + FractalNoise_1 + Transparent Core + Diamond Specular!)
  function createGlacialCrystalMat(glassTex, noiseTex) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uGlass: { value: glassTex },
        uNoise: { value: noiseTex },
        uTime:  { value: 0 },
        uAlpha: { value: 1.0 },
      },
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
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
        uniform sampler2D uGlass;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uAlpha;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          vec3 N = normalize(vNormalV);
          vec3 V = normalize(vViewDir);
          float ndotv = abs(dot(N, V));
          float fres = pow(1.0 - ndotv, 2.4);

          // Crisp crystalline diamond specular glints from twin moon/arcane light directions
          vec3 H1 = normalize(normalize(vec3(0.4, 0.8, 0.5)) + V);
          vec3 H2 = normalize(normalize(vec3(-0.6, 0.5, 0.6)) + V);
          float spec = pow(max(dot(N, H1), 0.0), 72.0) * 1.4 + pow(max(dot(N, H2), 0.0), 48.0) * 0.9;

          // Internal frozen fracture veins (Pierre Glass + FractalNoise)
          vec4 g = texture2D(uGlass, vUv * 1.8);
          vec4 n = texture2D(uNoise, vec2(vUv.x * 2.2, fract(vUv.y * 1.6 - uTime * 0.08)));
          float crack = pow(max(g.r, g.g) * n.r, 0.85);
          float tipFrost = smoothstep(0.62, 0.98, vUv.y);

          vec3 colDeep  = vec3(0.05, 0.24, 0.56);
          vec3 colFrost = vec3(0.32, 0.84, 1.00);
          vec3 colEdge  = vec3(0.92, 0.99, 1.00);

          vec3 col = mix(colDeep, colFrost, clamp(0.22 + crack * 0.72 + tipFrost * 0.45, 0.0, 1.0));
          col = mix(col, colEdge, clamp(fres * 1.1 + spec * 0.85, 0.0, 1.0));
          // True translucent glass ice: see-through interior (0.30) + opaque bright crystal facet edges (0.94)!
          float alpha = clamp((0.26 + fres * 0.72 + crack * 0.28 + spec * 0.45) * uAlpha, 0.0, 0.95);
          gl_FragColor = vec4(col * (1.05 + spec * 0.65), alpha);
        }
      `,
    });
  }

  // 2d) Custom High-Craft GLSL Staring Abyssal Demon Eye Shader (Dilating Slit Pupil + Swirling Crimson-Violet Iris!)
  function createAbyssalEyeCoreMat(noiseTex) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uNoise: { value: noiseTex },
        uTime:  { value: 0 },
        uAlpha: { value: 1.0 },
        uOpen:  { value: 1.0 },
        uFlare: { value: 0.0 },
      },
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uAlpha;
        uniform float uOpen;
        uniform float uFlare;
        varying vec2 vUv;

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          // Almond demon-eye silhouette controlled smoothly by uOpen (opens wide -> snaps shut before implosion!)
          float arch = (1.0 - p.x * p.x) * max(0.03, uOpen * 0.76);
          float eyelid = abs(p.y) - arch;
          if (eyelid > 0.14 || abs(p.x) > 0.98) discard;

          float r = length(p * vec2(1.0, 1.15));
          float ang = atan(p.y, p.x);
          float n1 = texture2D(uNoise, vec2(fract(ang / 6.283 + uTime * 0.12), fract(r * 1.4 - uTime * 0.35))).r;
          float n2 = texture2D(uNoise, vec2(fract(p.x * 1.2 + uTime * 0.2), fract(p.y * 1.2 - uTime * 0.18))).r;

          // Pitch-black vertical cat/demon slit pupil that subtly breathes & scans!
          float scanX = sin(uTime * 3.2) * 0.07;
          vec2 pp = p - vec2(scanX, 0.0);
          float slitW = 0.065 + 0.025 * sin(uTime * 6.0) + uFlare * 0.08;
          float slit = smoothstep(slitW, slitW + 0.04, abs(pp.x) / max(0.05, 1.0 - pp.y * pp.y * 3.8));
          float pupilMask = (abs(pp.y) < 0.44) ? slit : 1.0;

          // Swirling crimson-magenta burning iris fibres + dark abyssal sclera
          float irisRing = smoothstep(0.56, 0.36, r) * smoothstep(0.10, 0.22, r);
          float irisRim  = exp(-abs(r - 0.46) * 18.0);
          vec3 sclera = mix(vec3(0.04, 0.01, 0.09), vec3(0.28, 0.04, 0.46), n2);
          vec3 iris   = mix(vec3(0.75, 0.04, 0.38), vec3(1.55, 0.32, 0.92), n1);
          iris = mix(iris, vec3(1.8, 0.92, 0.55), clamp(irisRim * 0.9 + uFlare * 0.8, 0.0, 1.0));

          vec3 col = mix(sclera, iris, irisRing);
          // Pitch black demon slit pupil!
          col = mix(vec3(0.01, 0.0, 0.02), col, pupilMask);
          // Burning violet-crimson eyelid edge rim
          float lidGlow = exp(-abs(eyelid) * 18.0);
          col += vec3(1.35, 0.22, 0.95) * lidGlow * (1.0 + uFlare);

          float mask = smoothstep(0.12, -0.02, eyelid) * smoothstep(0.98, 0.78, abs(p.x));
          float outA = clamp((mask * 0.95 + lidGlow * 0.85) * uAlpha, 0.0, 0.98);
          if (outA < 0.02) discard;
          gl_FragColor = vec4(col, outA);
        }
      `,
    });
  }

  // 2e) Forged Divine Metallic Celestial Greatsword Builder (ZERO cartoon plastic! Real beveled steel + energy fuller!)
  function createForgedCelestialSword(bladeTex, isGoldAccent) {
    const g = new THREE.Group();

    // Sculpted 4-facet beveled diamond-profile tapered sword blade (pointing forward along +Z!)
    const bladeLen = 3.4;
    const wBase = 0.16, wMid = 0.19, thick = 0.048;
    const verts = new Float32Array([
      // 4 diamond cross-section triangles from guard (z=0) -> mid (z=2.4) -> razor needle tip (z=3.4)
      -wBase,0,0,   0,thick,0,    -wMid,0,2.4,   0,thick,0,    0,thick*0.85,2.4,  -wMid,0,2.4,
       0,thick,0,   wBase,0,0,     wMid,0,2.4,   0,thick,0,    wMid,0,2.4,        0,thick*0.85,2.4,
      -wBase,0,0,  -wMid,0,2.4,    0,-thick,0,   0,-thick,0,  -wMid,0,2.4,        0,-thick*0.85,2.4,
       wBase,0,0,   0,-thick,0,    wMid,0,2.4,   0,-thick,0,   0,-thick*0.85,2.4, wMid,0,2.4,
      // Razor tip pyramid
      -wMid,0,2.4,  0,thick*0.85,2.4,   0,0,bladeLen,
       0,thick*0.85,2.4, wMid,0,2.4,    0,0,bladeLen,
       wMid,0,2.4,  0,-thick*0.85,2.4,  0,0,bladeLen,
       0,-thick*0.85,2.4,-wMid,0,2.4,   0,0,bladeLen,
    ]);
    const bladeGeo = new THREE.BufferGeometry();
    bladeGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    bladeGeo.computeVertexNormals();
    const steelMat = new THREE.MeshStandardMaterial({
      color: isGoldAccent ? 0xffe4a8 : 0xdaf2ff,
      metalness: 0.96,
      roughness: 0.12,
      emissive: isGoldAccent ? 0xd88814 : 0x1e88e8,
      emissiveIntensity: 0.45,
      flatShading: true,
    });
    const blade = new THREE.Mesh(bladeGeo, steelMat);

    // Ornate swept winged golden crossguard & crystal pommel
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf2c864, metalness: 0.94, roughness: 0.16, emissive: 0x7c4808, emissiveIntensity: 0.35,
    });
    const guardL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.12), goldMat);
    guardL.position.set(-0.22, 0, -0.02); guardL.rotation.y = 0.28;
    const guardR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.12), goldMat);
    guardR.position.set(0.22, 0, -0.02);  guardR.rotation.y = -0.28;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.65, 8), goldMat);
    hilt.rotation.x = Math.PI * 0.5; hilt.position.z = -0.36;
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), goldMat);
    pommel.position.z = -0.72;

    // Luminous translucent energy fuller & blade aura sheath (Effekseer SwordLine glow!)
    const auraMat = createStudioMat(bladeTex, {
      edgeColor: isGoldAccent ? 0xd87408 : 0x0e64e8,
      midColor: isGoldAccent ? 0xffe068 : 0x52e8ff,
      coreColor: 0xffffff, scrollY: -3.2, gain: 1.35,
    });
    const auraGeo = new THREE.PlaneGeometry(0.54, 3.6);
    auraGeo.rotateX(Math.PI * 0.5);
    auraGeo.translate(0, 0, 1.75);
    const aura1 = new THREE.Mesh(auraGeo, auraMat);
    const aura2 = new THREE.Mesh(auraGeo, auraMat);
    aura2.userData.sharedGeo = true;
    aura2.userData.sharedMat = true;
    aura2.rotation.z = Math.PI * 0.5;
    aura1.renderOrder = 14; aura2.renderOrder = 14;

    g.add(blade, guardL, guardR, hilt, pommel, aura1, aura2);
    return { group: g, auraMat };
  }

  // 2f) Elegantly Framed Multi-Chromatic Volumetric Aurora Curtain Shader (Emerald -> Cyan -> Royal Violet -> Magenta!)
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
          p.z += sin(uv.x * 6.5 + uTime * 1.3) * 2.4 + cos(uv.x * 11.0 - uTime * 0.9) * 1.0;
          p.y += sin(uv.x * 4.5 - uTime * 1.0) * 0.9;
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
          float xShift = vUv.x * 14.0 + uTime * 0.55;
          float ray1 = sin(xShift * 2.2 + noise(vec2(vUv.x * 5.0, uTime * 0.4)) * 3.2) * 0.5 + 0.5;
          float ray2 = sin(xShift * 4.8 - uTime * 1.3) * 0.5 + 0.5;
          vec4 ts = texture2D(uTex, vec2(fract(vUv.x * 2.0 + uTime * 0.07), vUv.y));
          float texVal = max(ts.r, max(ts.g, ts.b)) * ts.a;

          float curtain = pow(ray1 * 0.62 + ray2 * 0.38, 1.45) * (0.6 + texVal * 0.65);
          float vFade = smoothstep(0.0, 0.24, vUv.y) * pow(1.0 - smoothstep(0.28, 1.0, vUv.y), 1.45);
          float hFade = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);

          vec3 cGreen   = vec3(0.08, 0.96, 0.52);
          vec3 cCyan    = vec3(0.14, 0.78, 1.00);
          vec3 cViolet  = vec3(0.56, 0.18, 0.98);
          vec3 cMagenta = vec3(0.96, 0.22, 0.68);

          vec3 col = mix(cGreen, cCyan, smoothstep(0.12, 0.44, vUv.y));
          col = mix(col, cViolet, smoothstep(0.42, 0.74, vUv.y));
          col = mix(col, cMagenta, smoothstep(0.70, 0.95, vUv.y) * (0.45 + 0.55 * ray1));

          float alpha = clamp((0.24 + curtain * 0.78) * vFade * hFade * uAlpha, 0.0, 0.82);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * (1.05 + curtain * 0.35), alpha);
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
      this.swordProtos = [];
      this._preloadCelestialSwords();
    }

    _preloadCelestialSwords() {
      if (typeof THREE.GLTFLoader !== 'function') return;
      const loader = new THREE.GLTFLoader();
      const specs = [
        { file: 'assets/models/celestial_claymore.glb',   targetLen: 5.2, accent: 0xffe066, bladeCol: 0xdceeff, bladeEmissive: 0x3a8cff },
        { file: 'assets/models/celestial_sword_gold.glb', targetLen: 4.8, accent: 0xffd248, bladeCol: 0xfff0c2, bladeEmissive: 0xd88818 },
        { file: 'assets/models/celestial_greatsword.glb', targetLen: 5.6, accent: 0xffe87a, bladeCol: 0xffe49c, bladeEmissive: 0xe69a1c },
      ];
      specs.forEach((sp, idx) => {
        loader.load(sp.file, (gltf) => {
          const raw = gltf.scene;
          const wrap = new THREE.Group();
          // Quaternius weapon GLBs stand upright (+Y = tip, -Y = pommel); Rx(+90°) aims blade TIP strictly along +Z!
          raw.rotation.x = Math.PI * 0.5;
          raw.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(raw);
          const sz = box.getSize(new THREE.Vector3());
          const ctr = box.getCenter(new THREE.Vector3());
          const maxSpan = Math.max(sz.x, sz.y, sz.z, 0.001);
          const scale = sp.targetLen / maxSpan;
          raw.scale.multiplyScalar(scale);
          raw.position.set(-ctr.x * scale, -ctr.y * scale, -ctr.z * scale);

          // Upgrade CC0 Quaternius materials to gleaming forged astral steel & molten imperial gold
          raw.traverse((obj) => {
            if (!obj.isMesh || !obj.material) return;
            const matName = (obj.material.name || '').toLowerCase();
            const isGold = matName.includes('gold') || matName.includes('red');
            const isWood = matName.includes('wood') || matName.includes('brown') || matName.includes('black');
            const cloned = obj.material.clone();
            if (isGold) {
              cloned.color.setHex(sp.accent);
              cloned.metalness = 0.90;
              cloned.roughness = 0.18;
              cloned.emissive = new THREE.Color(0xd98412);
              cloned.emissiveIntensity = 0.42;
            } else if (isWood) {
              cloned.color.setHex(0x2a1814);
              cloned.metalness = 0.35;
              cloned.roughness = 0.48;
              cloned.emissive = new THREE.Color(0x522808);
              cloned.emissiveIntensity = 0.16;
            } else {
              // Mirror-forged Damascus / Astral blade steel
              cloned.color.setHex(sp.bladeCol);
              cloned.metalness = 0.94;
              cloned.roughness = 0.14;
              cloned.emissive = new THREE.Color(sp.bladeEmissive);
              cloned.emissiveIntensity = 0.36;
            }
            obj.material = cloned;
            obj.userData.sharedGeo = true;
            obj.userData.sharedMat = true;
          });
          wrap.add(raw);
          this.swordProtos[idx] = wrap;
        }, undefined, () => {});
      });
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

    // ==================== I · 苍穹剑舞 (EFFEKSEER PIERRE SWORD-MOONLIGHT 3-COMBO SWEEPING CRESCENT ARCS!) ====================
    castCaelumSlash(start, dest, ctx) {
      ctx.audio?.playTornado?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const center = dest.clone();
      center.y = Math.max(3.6, center.y + 1.1);
      const ground = new THREE.Vector3(dest.x, 0.36, dest.z);

      // 3 Razor-Sharp Physically Sweeping 180° Curved Crescent Sword Arcs (Pierre Line4 + Kenney slash_02!)
      // Tilted ~52° facing the camera so the sweeping crescent moon silhouette is 100% razor-clear!
      const slashDefs = [
        { delay: 0.04, tiltX: 0.88, tiltZ:  0.48, r: 5.2, w: 2.4, sweepStart: -1.6, sweepEnd:  1.4, tex: 'ef2_01_Pi_Line4.png', edge: 0x062478, mid: 0x18c4ff, core: 0xd8faff },
        { delay: 0.24, tiltX: 0.88, tiltZ: -0.48, r: 6.0, w: 2.7, sweepStart:  1.6, sweepEnd: -1.4, tex: 'ef2_01_Pi_Line3.png', edge: 0x480e88, mid: 0xffa628, core: 0xfff6d2 },
        { delay: 0.46, tiltX: 0.72, tiltZ:  0.00, r: 7.4, w: 3.3, sweepStart: -1.9, sweepEnd:  1.7, tex: 'k_slash_02.png',      edge: 0x06389c, mid: 0x38ecff, core: 0xffffff },
      ];
      const slashes = slashDefs.map((d) => {
        const pivot = new THREE.Group();
        pivot.position.copy(center);

        const swing = new THREE.Group();
        const geo = createCurvedSlashGeo(d.r, Math.PI * 1.05, d.w, 36);
        // Dark-Ink Outer Shadow Blade (NormalBlending -> razor-sharp anime silhouette contrast!)
        const inkMat = createStudioMat(getStudioTex(d.tex, true), {
          edgeColor: 0x040818, midColor: d.edge, coreColor: d.edge,
          scrollX: -2.0, gain: 0.95, additive: false, darkMode: true,
        });
        const inkMesh = new THREE.Mesh(geo, inkMat);
        inkMesh.scale.setScalar(1.07);
        inkMesh.position.y = -0.08;
        inkMesh.renderOrder = 13;

        // Blazing Electric-Cyan / Gold Core Crescent Blade!
        const coreMat = createStudioMat(getStudioTex(d.tex, true), {
          edgeColor: d.edge, midColor: d.mid, coreColor: d.core,
          scrollX: -2.8, warp: 0.025, gain: 1.32,
        });
        const coreMesh = new THREE.Mesh(geo, coreMat);
        coreMesh.userData.sharedGeo = true;
        coreMesh.renderOrder = 15;

        swing.add(inkMesh, coreMesh);
        pivot.add(swing);
        pivot.visible = false;
        root.add(pivot);
        return { pivot, swing, inkMat, coreMat, def: d, started: false };
      });

      // Effekseer AndrewFM Double-Shockwave Ground Cleave Ring on Finale!
      const ringMat = createStudioMat(getStudioTex('ef2_01_An_double-shockwave.png'), {
        edgeColor: 0x0c44cc, midColor: 0x42e4ff, coreColor: 0xfff4d4, gain: 1.35,
      });
      const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ringMat);
      ring.rotation.x = -Math.PI * 0.5;
      ring.position.set(ground.x, 0.40, ground.z);
      ring.visible = false;
      root.add(ring);

      const light = new THREE.PointLight(0x46e0ff, 3.2, 18);
      light.position.copy(center);
      root.add(light);

      let finaleAt = -1;
      this._pushEffect({
        age: 0, dur: 1.45,
        update: (dt, age, p, camera) => {
          slashes.forEach((sl, idx) => {
            const loc = age - sl.def.delay;
            if (loc < 0 || loc > 0.72) { sl.pivot.visible = false; return; }
            if (!sl.started) {
              sl.started = true;
              ctx.audio?._noise?.(0.18, 'bandpass', 1800 + idx * 360, 460, 0.24, 0);
              ctx.onShake?.(0.16 + idx * 0.04);
              if (idx === 2) {
                finaleAt = age;
                ring.visible = true;
                ctx.onImpact?.(ground, 9.0, 0x4ee8ff);
                ctx.vfx?.spawnScorchDecal?.(ground, { color: 0x32ccff, size: 9.0, icy: true, duration: 4.5 });
              }
            }
            sl.pivot.visible = true;
            if (camera) {
              sl.pivot.lookAt(camera.position.x, center.y, camera.position.z);
              sl.pivot.rotateX(sl.def.tiltX);
              sl.pivot.rotateZ(sl.def.tiltZ);
            }
            const k = loc / 0.72;
            const swingEase = 1 - Math.pow(1 - Math.min(1, k * 2.4), 3);
            sl.swing.rotation.y = THREE.MathUtils.lerp(sl.def.sweepStart, sl.def.sweepEnd, swingEase);
            const fade = k > 0.40 ? Math.max(0, 1 - (k - 0.40) / 0.60) : Math.min(1, k * 6.0);

            sl.inkMat.uniforms.uTime.value = loc;
            sl.inkMat.uniforms.uAlpha.value = fade * 0.76;
            sl.inkMat.uniforms.uDissolve.value = k > 0.45 ? (k - 0.45) * 1.6 : 0;
            sl.coreMat.uniforms.uTime.value = loc;
            sl.coreMat.uniforms.uAlpha.value = fade * 0.94;
            sl.coreMat.uniforms.uDissolve.value = k > 0.45 ? (k - 0.45) * 1.6 : 0;
          });

          if (finaleAt >= 0) {
            const fp = Math.min(1, (age - finaleAt) / 0.72);
            ring.scale.setScalar(2.5 + Math.pow(fp, 0.5) * 16.5);
            ringMat.uniforms.uAlpha.value = (1 - fp) * 0.92;
            ringMat.uniforms.uDissolve.value = fp * 0.75;
            light.intensity = 3.8 * (1 - fp);
          }
        },
        dispose: () => disposeTree(this.scene, root),
      });
    }

    // ==================== III · 圣耀天枪 (6-CANNON ORBITAL CONVERGING HYPERBEAM JUDGMENT!) ====================
    castSolarHyperbeam(start, dest, ctx) {
      ctx.audio?.playTimeRewind?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const isLow = this.cfg.quality === 'low';
      const focus = dest.clone();
      focus.y = Math.max(2.2, focus.y + 0.6);
      const ground = new THREE.Vector3(dest.x, 0.38, dest.z);

      // 6 Angled Orbital Effekseer Magic-Circle Cannons positioned HIGH & WIDE around target (100% side-angle visibility!)
      const gateOffsets = [
        new THREE.Vector3(-12, 11,  3),
        new THREE.Vector3( 12, 11,  3),
        new THREE.Vector3( -9, 15, -5),
        new THREE.Vector3(  9, 15, -5),
        new THREE.Vector3(-14,  6, -2),
        new THREE.Vector3( 14,  6, -2),
      ].slice(0, isLow ? 4 : 6);

      const cTex1 = getStudioTex('eff_MagicCircle2.png');
      const cTex2 = getStudioTex('eff_MagicCircle5.png');
      const lTex1 = getStudioTex('eff_LazerMain01.png', true);
      const lTex2 = getStudioTex('eff_LazerMain02.png', true);

      const cannons = gateOffsets.map((off, idx) => {
        const gPos = focus.clone().add(off);
        const dir = focus.clone().sub(gPos);
        const len = dir.length();
        const isGold = idx % 2 === 0;

        // Rotating Effekseer Artillery Magic Circle facing directly at the focal target!
        const gateMat = createStudioMat(isGold ? cTex1 : cTex2, {
          edgeColor: isGold ? 0xc86408 : 0x1058d8,
          midColor: isGold ? 0xffd24c : 0x5ce4ff,
          coreColor: 0xfffce4, spin: isGold ? 2.4 : -2.2, gain: 1.25,
        });
        const gate = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), gateMat);
        gate.position.copy(gPos);
        gate.lookAt(focus);
        gate.renderOrder = 13;
        root.add(gate);

        // Converging Dual-Layer Effekseer Laser Beam shooting diagonally from Gate -> Focus!
        const beamGroup = new THREE.Group();
        beamGroup.position.copy(gPos).addScaledVector(dir, 0.5);
        beamGroup.lookAt(focus);

        const inGeo = new THREE.CylinderGeometry(0.24, 0.34, len, 12, 1, true);
        inGeo.rotateX(Math.PI * 0.5);
        const inMat = createStudioMat(lTex1, {
          edgeColor: isGold ? 0xe0780c : 0x1470e8,
          midColor: isGold ? 0xffe068 : 0x62ecff,
          coreColor: 0xffffff, scrollY: -5.5, repeatY: 3.0, gain: 1.28,
        });
        const outGeo = new THREE.CylinderGeometry(0.56, 0.72, len, 12, 1, true);
        outGeo.rotateX(Math.PI * 0.5);
        const outMat = createStudioMat(lTex2, {
          edgeColor: isGold ? 0xb84c08 : 0x0e44b8,
          midColor: isGold ? 0xffae30 : 0x48c8ff,
          coreColor: 0xfff4d0, scrollY: -3.6, repeatY: 2.2, gain: 0.92,
        });
        const inMesh = new THREE.Mesh(inGeo, inMat);
        const outMesh = new THREE.Mesh(outGeo, outMat);
        inMesh.renderOrder = 15; outMesh.renderOrder = 14;
        beamGroup.add(outMesh, inMesh);
        beamGroup.visible = false;
        root.add(beamGroup);

        return { gate, gateMat, beamGroup, inMat, outMat, outMesh };
      });

      // Focal Convergence Supernova (Pierre Burst_2 + AndrewFM Double-Shockwave + Halo!)
      const coreMat = createStudioMat(getStudioTex('ef2_01_Pi_Burst_2.png'), {
        edgeColor: 0xc84808, midColor: 0xffc844, coreColor: 0xfffce4, spin: 2.6, gain: 1.38,
      });
      const coreBurst = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), coreMat);
      coreBurst.position.copy(focus);
      coreBurst.visible = false;
      coreBurst.renderOrder = 16;

      const shockMat = createStudioMat(getStudioTex('ef2_01_An_double-shockwave.png'), {
        edgeColor: 0xd86c0c, midColor: 0xffe26c, coreColor: 0xffffff, gain: 1.35,
      });
      const shockRing = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shockMat);
      shockRing.rotation.x = -Math.PI * 0.5;
      shockRing.position.copy(ground);
      shockRing.visible = false;
      root.add(coreBurst, shockRing);

      const light = new THREE.PointLight(0xffd264, 0, 22);
      light.position.copy(focus);
      root.add(light);

      let fired = false;
      this._pushEffect({
        age: 0, dur: 1.75,
        update: (dt, age, p, camera) => {
          const chargeT = 0.28, fireEnd = 1.05;
          if (camera) coreBurst.quaternion.copy(camera.quaternion);

          cannons.forEach((cn, idx) => {
            cn.gateMat.uniforms.uTime.value = age;
            const pop = Math.min(1, (age - idx * 0.03) / 0.22);
            const fade = age > fireEnd ? Math.max(0, 1 - (age - fireEnd) / 0.58) : 1.0;
            cn.gate.scale.setScalar(Math.max(0.01, pop * (0.9 + (age > chargeT ? 0.2 : 0))));
            cn.gateMat.uniforms.uAlpha.value = Math.max(0, pop * fade * 0.92);
            cn.gateMat.uniforms.uDissolve.value = (1 - fade) * 0.85;

            if (age >= chargeT) {
              cn.beamGroup.visible = true;
              const bt = age - chargeT;
              const inF = Math.min(1, bt / 0.08);
              const wScale = inF * Math.pow(fade, 0.7) * (1.0 + Math.sin(age * 32 + idx) * 0.08);
              cn.beamGroup.scale.set(Math.max(0.02, wScale), Math.max(0.02, wScale), 1.0);
              cn.outMesh.rotation.z = age * 4.0 * (idx % 2 === 0 ? 1 : -1);
              cn.inMat.uniforms.uTime.value = age;
              cn.outMat.uniforms.uTime.value = age;
              cn.inMat.uniforms.uAlpha.value = fade * 0.95;
              cn.outMat.uniforms.uAlpha.value = fade * 0.80;
              cn.outMat.uniforms.uDissolve.value = (1 - fade) * 0.8;
            }
          });

          if (age >= chargeT) {
            if (!fired) {
              fired = true;
              coreBurst.visible = true;
              shockRing.visible = true;
              ctx.audio?.playLightning?.();
              ctx.onShake?.(0.30);
              ctx.onImpact?.(ground, 9.2, 0xffd864);
              ctx.vfx?.spawnScorchDecal?.(ground, { color: 0xff9828, size: 9.0, duration: 4.8 });
            }
            const fp = Math.min(1, (age - chargeT) / (1.75 - chargeT));
            const outF = Math.max(0, 1 - Math.pow(fp, 1.35));
            coreMat.uniforms.uTime.value = age;
            coreMat.uniforms.uAlpha.value = outF * 0.94;
            coreMat.uniforms.uDissolve.value = fp * 0.82;
            coreBurst.scale.setScalar(2.4 + Math.pow(fp, 0.45) * 7.8);

            const rp = Math.min(1, (age - chargeT) / 0.72);
            shockRing.scale.setScalar(2.5 + Math.pow(rp, 0.5) * 16.5);
            shockMat.uniforms.uAlpha.value = (1 - rp) * 0.92;
            shockMat.uniforms.uDissolve.value = rp * 0.8;
            light.intensity = 4.6 * outF;
          }
        },
        dispose: () => disposeTree(this.scene, root),
      });
    }

    // ==================== IV · 深渊魔眼 (TERRIFYING GLSL DEMON SLIT EYE + PIERRE TENTACLES + 3D RUNE GYRO + VOID IMPLOSION!) ====================
    castAbyssalEye(start, dest, ctx) {
      ctx.audio?.playGravityWave?.(true);
      const root = new THREE.Group();
      this.scene.add(root);
      const center = dest.clone();
      center.y = Math.max(4.6, center.y + 2.2);
      const isLow = this.cfg.quality === 'low';

      // 1) Deep Pitch-Violet Abyssal Void Shroud (NormalBlending dark grounding so the Eye looks terrifying!)
      const darkMat = createStudioMat(getStudioTex('eff_Fog001.png'), {
        edgeColor: 0x06010c, midColor: 0x1a042e, coreColor: 0x360858,
        spin: -0.7, warp: 0.06, gain: 1.0, additive: false, darkMode: true,
      });
      const darkDisc = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 13.5), darkMat);
      darkDisc.position.copy(center);
      darkDisc.renderOrder = 11;

      // 2) 3 Tilted 3D Gyroscopic Effekseer Runic Seals orbiting the Giant Demon Eye!
      const sealMat1 = createStudioMat(getStudioTex('eff_MagicCircle3.png'), {
        edgeColor: 0x7210c8, midColor: 0xe048ff, coreColor: 0xffd2f4, spin: 1.5, gain: 1.28,
      });
      const seal1 = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5), sealMat1);
      seal1.position.copy(center);
      seal1.renderOrder = 12;

      const sealMat2 = createStudioMat(getStudioTex('eff_AuroraRing.png'), {
        edgeColor: 0x9c1058, midColor: 0xff3694, coreColor: 0xffd6ec, spin: -2.2, gain: 1.32,
      });
      const seal2 = new THREE.Mesh(new THREE.PlaneGeometry(10.0, 10.0), sealMat2);
      seal2.position.copy(center);
      seal2.rotation.x = 0.68;
      seal2.renderOrder = 12;

      // 3) 6 Writhing Pierre Tentacle.png Shadow Tendrils radiating out around the Abyssal Eye!
      const tendrilMat = createStudioMat(getStudioTex('ef2_01_Pi_Tentacle.png'), {
        edgeColor: 0x38065e, midColor: 0xc228f0, coreColor: 0xff6ac8, warp: 0.06, gain: 1.25,
      });
      const tendrils = [];
      const tCount = isLow ? 4 : 6;
      for (let i = 0; i < tCount; i++) {
        const tm = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 7.2), tendrilMat);
        tm.userData.sharedMat = true;
        tm.position.copy(center);
        tm.renderOrder = 13;
        root.add(tm);
        tendrils.push({ tm, baseAng: (i / tCount) * Math.PI * 2 });
      }

      // 4) COLOSSAL 9.2m Custom GLSL Staring Abyssal Demon Eye (Animated Dilating Slit Pupil + Swirling Crimson Iris!)
      const eyeCoreMat = createAbyssalEyeCoreMat(getStudioTex('ef2_01_Pi_FractalNoise_2.png', true));
      const eyeMesh = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 6.8), eyeCoreMat);
      eyeMesh.position.copy(center);
      eyeMesh.renderOrder = 15;

      // 5) Apocalyptic Collapse Shockwave (Pierre Shockwave + Burst_3!)
      const blastMat = createStudioMat(getStudioTex('ef2_01_Pi_Shockwave.png'), {
        edgeColor: 0x620ec8, midColor: 0xe048ff, coreColor: 0xffe4ff, gain: 1.48,
      });
      const blast = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blastMat);
      blast.position.copy(center);
      blast.visible = false;
      blast.renderOrder = 16;

      root.add(darkDisc, seal1, seal2, eyeMesh, blast);

      // 4 Thick Inward-Pulling Abyssal Energy Ribbons!
      const ribCount = isLow ? 2 : 4;
      const ribbons = [];
      for (let i = 0; i < ribCount; i++) {
        ribbons.push({
          rib: new StudioRibbon(this.scene, isLow ? 16 : 30, 0.30, createStudioMat(getStudioTex('ef2_01_Pi_Line4.png', true), {
            edgeColor: 0x6810c8, midColor: 0xe840ff, coreColor: 0xffc6f4, scrollX: -3.8, gain: 1.38,
          }), 14),
          ang0: (i / ribCount) * Math.PI * 2,
          elev: (i % 2 === 0 ? 1 : -1) * 2.2,
        });
      }

      const light = new THREE.PointLight(0xd238ff, 3.4, 22);
      light.position.copy(center);
      root.add(light);

      let collapsed = false;
      this._pushEffect({
        age: 0, dur: 1.95,
        update: (dt, age, p, camera) => {
          const openEnd = 0.32, blinkStart = 1.12, collapseAt = 1.24;
          if (camera) {
            darkDisc.quaternion.copy(camera.quaternion);
            seal1.quaternion.copy(camera.quaternion);
            eyeMesh.quaternion.copy(camera.quaternion);
            blast.quaternion.copy(camera.quaternion);
          }
          seal2.rotation.y = age * 1.8;
          seal2.rotation.z = age * 1.3;

          darkMat.uniforms.uTime.value = age;
          sealMat1.uniforms.uTime.value = age;
          sealMat2.uniforms.uTime.value = age;
          tendrilMat.uniforms.uTime.value = age;
          eyeCoreMat.uniforms.uTime.value = age;

          if (age < collapseAt) {
            const grow = Math.min(1, age / openEnd);
            const ease = 1 - Math.pow(1 - grow, 3);
            const blinkP = age > blinkStart ? (age - blinkStart) / (collapseAt - blinkStart) : 0;

            darkDisc.scale.setScalar(ease * (1.0 - blinkP * 0.3));
            seal1.scale.setScalar(ease * (1.04 - blinkP * 0.35));
            seal2.scale.setScalar(ease);
            eyeCoreMat.uniforms.uOpen.value = ease * (1.0 - blinkP * 0.96);
            eyeCoreMat.uniforms.uFlare.value = blinkP;
            eyeCoreMat.uniforms.uAlpha.value = ease;
            darkMat.uniforms.uAlpha.value = ease * 0.88;
            sealMat1.uniforms.uAlpha.value = ease * 0.86;
            sealMat2.uniforms.uAlpha.value = ease * 0.80;
            tendrilMat.uniforms.uAlpha.value = ease * 0.82 * (1 - blinkP * 0.6);

            tendrils.forEach((td, i) => {
              if (camera) td.tm.quaternion.copy(camera.quaternion);
              const a = td.baseAng + age * 0.65 + Math.sin(age * 4 + i) * 0.14;
              td.tm.rotateZ(a);
              td.tm.scale.setScalar(ease * (0.95 + Math.sin(age * 6 + i) * 0.1));
            });

            const pullP = Math.max(0, (age - 0.12) / (collapseAt - 0.12));
            ribbons.forEach((rb) => {
              const r = 8.4 * (1 - pullP * 0.88);
              const a = rb.ang0 + age * 4.8;
              _v0.set(center.x + Math.cos(a) * r, center.y + Math.sin(a * 1.4) * rb.elev * (1 - pullP * 0.7), center.z + Math.sin(a) * r);
              rb.rib.push(_v0, dt, 0.009);
              rb.rib.rebuild(camera, age, ease * 0.92, 1.0);
            });
          } else {
            if (!collapsed) {
              collapsed = true;
              blast.visible = true;
              ctx.audio?.playMeteorStrike?.();
              ctx.onShake?.(0.36);
              ctx.onImpact?.(dest, 10.5, 0xc848ff);
              ctx.vfx?.emitSmoke?.(center, isLow ? 5 : 10, { color: 0x240a3a, color2: 0x0a0412, speed: 6, size: 6.0, life: 1.4, alpha: 0.36 });
            }
            const cp = (age - collapseAt) / (1.95 - collapseAt);
            const shrink = Math.max(0, 1 - cp * 2.8);
            darkDisc.scale.setScalar(shrink);
            seal1.scale.setScalar(shrink);
            seal2.scale.setScalar(shrink);
            eyeMesh.scale.setScalar(shrink);
            tendrilMat.uniforms.uAlpha.value = shrink * 0.7;
            blast.scale.setScalar(3.5 + Math.pow(cp, 0.45) * 18.5);
            blastMat.uniforms.uAlpha.value = Math.pow(1 - cp, 1.35) * 0.96;
            blastMat.uniforms.uDissolve.value = cp * 0.85;
            light.intensity = 5.2 * Math.pow(1 - cp, 2.0);
            ribbons.forEach((rb) => rb.rib.rebuild(camera, age, Math.max(0, 1 - cp * 2.5), 0.7));
          }
        },
        dispose: () => {
          ribbons.forEach((rb) => rb.rib.dispose());
          tendrilMat.dispose();
          disposeTree(this.scene, root);
        },
      });
    }

    // ==================== V · 雷神裁决 (OVERWHELMING 14-BOLT PIERRE THUNDERSTORM + 3D BRANCHING ARCS!) ====================
    castMjolnirTempest(start, dest, ctx) {
      ctx.audio?.playLightning?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const isLow = this.cfg.quality === 'low';
      const ground = new THREE.Vector3(dest.x, 0.38, dest.z);

      // 1) Brooding Dark Stormcloud Vortex Canopy + 3 Flashing Electric MagicCircle1 Seals Overhead!
      const cloudMat = createStudioMat(getStudioTex('ef2_01_Pi_Smoke_Lighting.png'), {
        edgeColor: 0x081028, midColor: 0x162c5e, coreColor: 0x4aa8ff, spin: 0.65, gain: 1.05, additive: false,
      });
      const cloud = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), cloudMat);
      cloud.rotation.x = -Math.PI * 0.5;
      cloud.position.set(ground.x, 16.8, ground.z);
      root.add(cloud);

      const skySealMat = createStudioMat(getStudioTex('eff_MagicCircle1.png'), {
        edgeColor: 0x1048d8, midColor: 0x56d0ff, coreColor: 0xf4fcff, spin: 2.8, gain: 1.35,
      });
      const skySeal = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), skySealMat);
      skySeal.rotation.x = -Math.PI * 0.5;
      skySeal.position.set(ground.x, 16.4, ground.z);
      root.add(skySeal);

      // 2) 14 Staggered Multi-Layered Effekseer Lightning Pillars (Pierre Thunder_Bold + Thunder_Thin + NextSoft Thunder01/10!)
      const boltTexList = ['ef2_01_Pi_Thunder_Bold.png', 'eff_Thunder01.png', 'ef2_01_Pi_Thunder_Thin.png', 'eff_Thunder10.png'];
      const boltCount = isLow ? 8 : 14;
      const bolts = [];
      for (let i = 0; i < boltCount; i++) {
        const isFinale = i === boltCount - 1;
        const ang = (i / Math.max(1, boltCount - 1)) * Math.PI * 2 + (i % 3) * 0.4;
        const rad = (i === 0 || isFinale) ? 0 : (2.2 + (i % 4) * 2.1);
        const bx = ground.x + Math.cos(ang) * rad;
        const bz = ground.z + Math.sin(ang) * rad;
        const bg = new THREE.Group();
        bg.position.set(bx, 8.6, bz);
        const isGoldAccent = isFinale || i % 5 === 0;
        const mat = createStudioMat(getStudioTex(boltTexList[i % boltTexList.length], true), {
          edgeColor: isGoldAccent ? 0xc8740c : 0x1048e8,
          midColor: isGoldAccent ? 0xffe066 : 0x52d4ff,
          coreColor: 0xffffff,
          scrollY: -5.2, repeatY: 1.5, warp: 0.03, gain: 1.55,
        });
        const w = isFinale ? 4.8 : (i === 0 ? 3.4 : 2.1);
        const p1 = new THREE.Mesh(new THREE.PlaneGeometry(w, 17.0), mat);
        const p2 = new THREE.Mesh(new THREE.PlaneGeometry(w, 17.0), mat);
        p2.rotation.y = Math.PI * 0.5;
        bg.add(p1, p2);
        bg.visible = false;
        bg.renderOrder = 15;
        root.add(bg);

        let ring = null, ringMat = null;
        if (i % 3 === 0 || isFinale) {
          ringMat = createStudioMat(getStudioTex(isFinale ? 'ef2_01_An_double-shockwave.png' : 'eff_Shock_wave_ring001.png'), {
            edgeColor: 0x1656e8, midColor: isGoldAccent ? 0xffe078 : 0x6ce4ff, coreColor: 0xffffff, gain: 1.38,
          });
          ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ringMat);
          ring.rotation.x = -Math.PI * 0.5;
          ring.position.set(bx, 0.40, bz);
          ring.visible = false;
          root.add(ring);
        }

        bolts.push({
          bg, mat, ring, ringMat, isFinale,
          pos: new THREE.Vector3(bx, 0.5, bz),
          delay: isFinale ? 0.88 : (0.10 + i * 0.062),
          hit: false,
        });
      }

      const light = new THREE.PointLight(0x64d4ff, 0, 24);
      light.position.set(ground.x, 4.0, ground.z);
      root.add(light);

      this._pushEffect({
        age: 0, dur: 1.75,
        update: (dt, age) => {
          cloudMat.uniforms.uTime.value = age;
          skySealMat.uniforms.uTime.value = age;
          const sealA = age < 0.16 ? age / 0.16 : Math.max(0, 1 - (age - 1.15) / 0.55);
          cloudMat.uniforms.uAlpha.value = sealA * 0.82;
          skySealMat.uniforms.uAlpha.value = sealA * 0.88;
          skySeal.scale.setScalar(0.5 + Math.min(1, age / 0.22) * 0.65);

          let peakLight = 0;
          bolts.forEach((b, idx) => {
            const loc = age - b.delay;
            const life = b.isFinale ? 0.56 : 0.36;
            if (loc < 0 || loc > life) { b.bg.visible = false; }
            else {
              b.bg.visible = true;
              if (!b.hit) {
                b.hit = true;
                if (b.ring) b.ring.visible = true;
                // Spawn real 3D jagged branching sky arcs on every 2nd bolt + finale!
                if (idx % 2 === 0 || b.isFinale) {
                  ctx.vfx?.spawnLightningBolt?.(
                    b.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 16.5, (Math.random() - 0.5) * 4)),
                    b.pos,
                    { coreColor: 0xeefaff, glowColor: 0x2698ff, branches: b.isFinale ? 5 : 2, jitter: 3.4, radius: b.isFinale ? 0.18 : 0.10, duration: 0.32 }
                  );
                }
                if (idx === 0 || b.isFinale) {
                  ctx.audio?.playLightning?.();
                  ctx.onShake?.(b.isFinale ? 0.34 : 0.20);
                  ctx.onImpact?.(ground, b.isFinale ? 10.5 : 8.0, 0x5cc4ff);
                  ctx.vfx?.spawnScorchDecal?.(ground, { color: 0x4ad4ff, size: 9.2, icy: true, duration: 4.5 });
                }
              }
              const k = loc / life;
              const strobe = k < 0.3 ? 1.0 : (Math.sin(loc * 62) > -0.2 ? (1 - k) * 1.25 : 0.22);
              b.mat.uniforms.uTime.value = Math.floor(loc * 26) * 0.08;
              b.mat.uniforms.uAlpha.value = Math.min(1, strobe);
              b.bg.rotation.y = idx * 0.9 + Math.floor(loc * 20) * 0.65;
              peakLight = Math.max(peakLight, (b.isFinale ? 5.2 : 3.6) * (1 - k));
            }
            if (b.hit && b.ring) {
              const rp = Math.min(1, Math.max(0, age - b.delay) / 0.58);
              b.ring.scale.setScalar(1.6 + Math.pow(rp, 0.5) * (b.isFinale ? 16.5 : 7.2));
              b.ringMat.uniforms.uAlpha.value = (1 - rp) * 0.90;
              b.ringMat.uniforms.uDissolve.value = rp * 0.75;
            }
          });
          light.intensity = peakLight;
        },
        dispose: () => disposeTree(this.scene, root),
      });
    }

    // ==================== VI · 霜月冰狱 (GLASSY REFRACTIVE CHISELED CRYSTAL CATHEDRAL — ZERO PLASTIC!) ====================
    castGlacialCathedral(start, dest, ctx) {
      ctx.audio?.playIceFreeze?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const isLow = this.cfg.quality === 'low';
      const ground = new THREE.Vector3(dest.x, 0.36, dest.z);

      // Stage 1: Crisp 19m Effekseer Frost Mandala + Cold Mist Layer
      const sealMat = createStudioMat(getStudioTex('eff_MagicCircle5.png'), {
        edgeColor: 0x0a54a8, midColor: 0x52dcff, coreColor: 0xe6feff, spin: 0.9, gain: 1.32,
      });
      const seal = new THREE.Mesh(new THREE.PlaneGeometry(19, 19), sealMat);
      seal.rotation.x = -Math.PI * 0.5;
      seal.position.copy(ground);
      root.add(seal);

      const haloMat = createStudioMat(getStudioTex('ef2_01_Pi_Halo.png'), {
        edgeColor: 0x1668d8, midColor: 0x7ef2ff, coreColor: 0xffffff, spin: -1.6, gain: 1.25,
      });
      const crownHalo = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), haloMat);
      crownHalo.rotation.x = -Math.PI * 0.5;
      crownHalo.position.set(ground.x, 8.8, ground.z);
      root.add(crownHalo);

      // Stage 2: 15 Chiseled Flat-Shaded Translucent Glass-Ice Crystals (Pierre Glass.png + FractalNoise_1!)
      const crystalMat = createGlacialCrystalMat(
        getStudioTex('ef2_01_Pi_Glass.png', true),
        getStudioTex('ef2_01_Pi_FractalNoise_1.png', true)
      );
      const spireCount = isLow ? 9 : 15;
      const spires = [];
      for (let i = 0; i < spireCount; i++) {
        const isCenter = i === 0;
        const isInner = i >= 1 && i <= 6;
        const ringN = isInner ? 6 : Math.max(1, spireCount - 7);
        const idxInRing = isInner ? (i - 1) : (i - 7);
        const ang = (idxInRing / ringN) * Math.PI * 2 + (isInner ? 0.25 : 0.65);
        const rad = isCenter ? 0 : (isInner ? 3.2 : 6.0);
        const h = isCenter ? 10.6 : (isInner ? (6.8 + (i % 2) * 1.4) : (4.5 + (i % 3) * 0.9));
        const r = isCenter ? 1.45 : (isInner ? 0.88 : 0.66);

        const geo = createCrystalObeliskGeo(r, h, i + 1);
        const mesh = new THREE.Mesh(geo, crystalMat);
        mesh.userData.sharedMat = true;
        mesh.position.set(ground.x + Math.cos(ang) * rad, 0.22, ground.z + Math.sin(ang) * rad);
        if (!isCenter) {
          mesh.rotation.z = -Math.cos(ang) * (isInner ? 0.26 : 0.44);
          mesh.rotation.x = Math.sin(ang) * (isInner ? 0.26 : 0.44);
        }
        mesh.scale.set(1, 0.01, 1);
        mesh.renderOrder = 12;
        root.add(mesh);
        spires.push({ mesh, delay: isCenter ? 0.12 : (isInner ? 0.18 + idxInRing * 0.03 : 0.28 + idxInRing * 0.025) });
      }

      // Stage 3: Crystalline Shatter Shockwave Ring (Pierre Shockwave)
      const shatterRingMat = createStudioMat(getStudioTex('ef2_01_Pi_Shockwave.png'), {
        edgeColor: 0x1470e8, midColor: 0x86f6ff, coreColor: 0xffffff, gain: 1.38,
      });
      const shatterRing = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shatterRingMat);
      shatterRing.rotation.x = -Math.PI * 0.5;
      shatterRing.position.set(ground.x, 0.42, ground.z);
      shatterRing.visible = false;
      root.add(shatterRing);

      const light = new THREE.PointLight(0x78ecff, 3.4, 20);
      light.position.set(ground.x, 4.0, ground.z);
      root.add(light);

      let erupted = false, shattered = false;
      this._pushEffect({
        age: 0, dur: 2.35,
        update: (dt, age) => {
          sealMat.uniforms.uTime.value = age;
          haloMat.uniforms.uTime.value = age;
          crystalMat.uniforms.uTime.value = age;

          const sp = Math.min(1, age / 0.24);
          const endFade = age > 1.70 ? Math.max(0, 1 - (age - 1.70) / 0.65) : 1.0;
          seal.scale.setScalar(0.25 + Math.pow(sp, 0.55) * 0.85);
          sealMat.uniforms.uAlpha.value = sp * endFade * 0.90;
          sealMat.uniforms.uDissolve.value = (1 - endFade) * 0.85;

          crownHalo.scale.setScalar(0.35 + Math.pow(sp, 0.6) * 0.78);
          haloMat.uniforms.uAlpha.value = sp * endFade * 0.85;

          if (!erupted && age >= 0.20) {
            erupted = true;
            ctx.audio?.playShatter?.(true);
            ctx.onShake?.(0.24);
            ctx.onImpact?.(ground, 9.2, 0x7ef2ff);
            ctx.vfx?.emitSmoke?.(ground, isLow ? 4 : 8, { color: 0x72cff2, color2: 0x163858, speed: 5.5, size: 5.5, life: 1.5, alpha: 0.26 });
          }

          spires.forEach((s) => {
            const loc = age - s.delay;
            if (loc < 0) return;
            const grow = Math.min(1, loc / 0.16);
            const ease = 1 - Math.pow(1 - grow, 3);
            s.mesh.scale.set(1, Math.max(0.01, ease), 1);
          });
          crystalMat.uniforms.uAlpha.value = endFade;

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
          light.intensity = 3.4 * sp * endFade;
        },
        dispose: () => {
          crystalMat.dispose();
          disposeTree(this.scene, root);
        },
      });
    }

    // ==================== VIII · 万剑星河 (REALTIMEVFX GATE OF BABYLON — SCULPTED CC0 CLAYMORES + EFFEKSEER STANBLADE + EMBEDDED BLADE FIELD!) ====================
    castAstralSwordDomain(start, dest, ctx) {
      ctx.audio?.playTimeRewind?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const isLow = this.cfg.quality === 'low';
      const ground = new THREE.Vector3(dest.x, 0.36, dest.z);
      const count = isLow ? 8 : 12;

      // Official Effekseer textures (NextSoft01 StanBlade, MagicCircle2/5, Pierre Line5/IntensiveLine/Shockwave, AndrewFM double-shockwave, Suzuki Burst01_2/Splash01)
      const gateTex      = getStudioTex('eff_MagicCircle2.png');
      const outerGateTex = getStudioTex('eff_MagicCircle5.png');
      const stanBladeTex = getStudioTex('ef2_NS_StanBlade.png', true);
      const trailTex     = getStudioTex('ef2_01_Pi_Line5.png', true);
      const boomTex      = getStudioTex('ef2_01_An_Shock_wave_ring001.png');
      const impactTex    = getStudioTex('ef2_01_An_double-shockwave.png');
      const burstTex     = getStudioTex('ef2_SZ_Burst01_2.png');
      const shockTex     = getStudioTex('ef2_01_Pi_Shockwave.png');
      const beamTex      = getStudioTex('eff_LazerMain02.png', true);

      // Helper: Build a hero sculpted 3D sword (CC0 Quaternius Claymore / Golden Sword / Royal Greatsword) wrapped in Effekseer StanBlade aura!
      const buildHeroSword = (variantIdx, scaleMul, isGoldTone) => {
        const sw = new THREE.Group();
        const available = this.swordProtos.filter(Boolean);
        let auraMat;
        if (available.length > 0) {
          const proto = this.swordProtos[variantIdx % this.swordProtos.length] || available[variantIdx % available.length];
          const model = proto.clone(true);
          model.scale.setScalar(scaleMul);
          model.traverse((o) => {
            if (o.isMesh) {
              o.userData.sharedGeo = true;
              o.userData.sharedMat = true;
            }
          });
          sw.add(model);
        } else {
          // Fallback only if GLBs haven't finished loading yet
          const fallback = createForgedCelestialSword(trailTex, isGoldTone);
          fallback.group.scale.setScalar(scaleMul * 1.35);
          sw.add(fallback.group);
        }

        // Crossed Effekseer NextSoft01 StanBlade lightning-veined astral energy blade sheath!
        auraMat = createStudioMat(stanBladeTex, {
          edgeColor: isGoldTone ? 0xc86408 : 0x0e62d8,
          midColor:  isGoldTone ? 0xffd858 : 0x56e4ff,
          coreColor: 0xffffff,
          scrollX: -3.2, warp: 0.025, gain: 1.25,
        });
        const bladeAuraGeo = new THREE.PlaneGeometry(0.92 * scaleMul, 3.8 * scaleMul);
        const a1 = new THREE.Mesh(bladeAuraGeo, auraMat);
        a1.rotation.x = Math.PI * 0.5;
        a1.position.z = 0.65 * scaleMul;
        a1.renderOrder = 13;
        const a2 = new THREE.Mesh(bladeAuraGeo, auraMat);
        a2.userData.sharedGeo = true;
        a2.userData.sharedMat = true;
        a2.rotation.order = 'ZYX';
        a2.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.5);
        a2.position.z = 0.65 * scaleMul;
        a2.renderOrder = 13;
        sw.add(a1, a2);
        return { sw, auraMat };
      };

      // 1) Illuminated Sovereign Sword Domain Ground Array (MagicCircle5)
      const floorSealMat = createStudioMat(outerGateTex, {
        edgeColor: 0x9c5608, midColor: 0xffd654, coreColor: 0xfff8dc, spin: 0.55, gain: 1.22,
      });
      const floorSeal = new THREE.Mesh(new THREE.PlaneGeometry(16.5, 16.5), floorSealMat);
      floorSeal.rotation.x = -Math.PI * 0.5;
      floorSeal.position.copy(ground);
      floorSeal.renderOrder = 10;
      root.add(floorSeal);

      // 2) 12 Royal Treasury Portals arranged in a grand 3/4 side-angle celestial halo above & flanking the courtyard!
      // Every blade slices diagonally across the frame so its sculpted silhouette & golden hilt are 100% crisp!
      const swords = [];
      for (let i = 0; i < count; i++) {
        const frac = i / Math.max(1, count - 1);
        const arcAng = (frac - 0.5) * Math.PI * 1.08; // wide left-to-right imperial fan
        const row = i % 2;
        const gatePos = new THREE.Vector3(
          ground.x + Math.sin(arcAng) * (9.2 + row * 2.8),
          7.4 + Math.cos(arcAng * 0.9) * 4.4 + row * 1.4,
          ground.z + 1.8 - Math.abs(Math.sin(arcAng)) * 4.2
        );
        // Aim diagonally into a stately staggered ring around dest so embedded blades form an epic sword circle!
        const landAng = arcAng + (row === 0 ? 0.25 : -0.25);
        const landRad = 2.4 + (i % 3) * 1.65;
        const landPos = new THREE.Vector3(
          ground.x + Math.sin(landAng) * landRad,
          0.55,
          ground.z + Math.cos(landAng) * landRad * 0.72
        );

        const isGold = i % 3 !== 2;
        const gateMat = createStudioMat(gateTex, {
          edgeColor: 0xb86208, midColor: 0xffdc64, coreColor: 0xffffff,
          spin: (i % 2 === 0 ? 2.4 : -2.4), gain: 1.32,
        });
        const gate = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), gateMat);
        gate.position.copy(gatePos);
        gate.lookAt(landPos);
        gate.scale.setScalar(0.01);
        gate.renderOrder = 12;
        root.add(gate);

        // Portal Mouth Sonic Boom Ring (AndrewFM Shock_wave_ring001)
        const boomMat = createStudioMat(boomTex, {
          edgeColor: 0xd47c10, midColor: 0xffe478, coreColor: 0xffffff, gain: 1.35,
        });
        const boom = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), boomMat);
        boom.position.copy(gatePos);
        boom.lookAt(landPos);
        boom.visible = false;
        boom.renderOrder = 14;
        root.add(boom);

        // Ground Impact Double Shockwave Disc (AndrewFM double-shockwave)
        const impMat = createStudioMat(impactTex, {
          edgeColor: isGold ? 0xc86c08 : 0x1674e8,
          midColor:  isGold ? 0xffe068 : 0x5cecff,
          coreColor: 0xffffff, gain: 1.38,
        });
        const impDisc = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), impMat);
        impDisc.rotation.x = -Math.PI * 0.5;
        impDisc.position.set(landPos.x, 0.42, landPos.z);
        impDisc.visible = false;
        impDisc.renderOrder = 14;
        root.add(impDisc);

        const built = buildHeroSword(i, 0.96 + (i % 3) * 0.12, isGold);
        const sw = built.sw;
        sw.position.copy(gatePos);
        sw.lookAt(landPos);
        sw.scale.setScalar(0.01);
        root.add(sw);

        const ribMat = createStudioMat(trailTex, {
          edgeColor: isGold ? 0xd0740a : 0x1470e6,
          midColor:  isGold ? 0xffe474 : 0x5ceeff,
          coreColor: 0xffffff, scrollX: -4.5, gain: 1.35,
        });
        const ribbon = new StudioRibbon(this.scene, isLow ? 14 : 24, 0.28, ribMat, 13);

        const dir = landPos.clone().sub(gatePos).normalize();
        // Embed target stops 0.9m above floor along reverse flight axis so hilt & half-blade protrude heroically!
        const embedPos = landPos.clone().addScaledVector(dir, -1.15);

        swords.push({
          gate, gateMat, boom, boomMat, impDisc, impMat,
          sw, auraMat: built.auraMat, ribbon,
          gatePos, dir, embedPos, landPos,
          launchAt: 0.42 + i * 0.068,
          launched: false, hit: false, hitAge: 0,
        });
      }

      // 3) Grand Finale: Colossal 9.6m Sovereign Royal Greatsword dropping straight into the center from an 11m Celestial Gate!
      const kingGatePos = new THREE.Vector3(ground.x, 14.2, ground.z);
      const kingLandPos = new THREE.Vector3(ground.x, 2.8, ground.z);
      const kingGateMat = createStudioMat(outerGateTex, {
        edgeColor: 0xc46808, midColor: 0xffe678, coreColor: 0xffffff, spin: -1.8, gain: 1.42,
      });
      const kingGate = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6), kingGateMat);
      kingGate.rotation.x = Math.PI * 0.5;
      kingGate.position.copy(kingGatePos);
      kingGate.scale.setScalar(0.01);
      kingGate.renderOrder = 12;
      root.add(kingGate);

      const kingBuilt = buildHeroSword(2, 1.85, true);
      const kingSw = kingBuilt.sw;
      kingSw.position.copy(kingGatePos);
      kingSw.rotation.set(Math.PI * 0.5, 0, 0); // Point blade tip (+Z) straight downward (-Y) with zero lookAt singularity!
      kingSw.scale.setScalar(0.01);
      root.add(kingSw);

      const kingBeamMat = createStudioMat(beamTex, {
        edgeColor: 0xc86e08, midColor: 0xffe26c, coreColor: 0xffffff, scrollY: -4.0, repeatY: 1.6, gain: 1.38,
      });
      const kingBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.85, 15.5, 20, 1, true), kingBeamMat);
      kingBeam.position.set(ground.x, 7.8, ground.z);
      kingBeam.visible = false;
      kingBeam.renderOrder = 14;
      root.add(kingBeam);

      const kingShockMat = createStudioMat(shockTex, {
        edgeColor: 0xd4760a, midColor: 0xffe67a, coreColor: 0xffffff, gain: 1.48,
      });
      const kingShock = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), kingShockMat);
      kingShock.rotation.x = -Math.PI * 0.5;
      kingShock.position.set(ground.x, 0.46, ground.z);
      kingShock.visible = false;
      kingShock.renderOrder = 15;
      root.add(kingShock);

      const kingBurstMat = createStudioMat(burstTex, {
        edgeColor: 0xd87c0c, midColor: 0xffe888, coreColor: 0xffffff, gain: 1.42,
      });
      const kingBurst = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), kingBurstMat);
      kingBurst.position.set(ground.x, 2.2, ground.z);
      kingBurst.visible = false;
      kingBurst.renderOrder = 15;
      root.add(kingBurst);

      const light = new THREE.PointLight(0xffd862, 3.8, 24);
      light.position.set(ground.x, 4.5, ground.z);
      root.add(light);

      let kingHit = false;
      const kingLaunchAt = 1.24;
      const kingFlyDur = 0.22;

      this._pushEffect({
        age: 0, dur: 3.15,
        update: (dt, age, p, camera) => {
          const endFade = p > 0.80 ? Math.max(0, 1 - (p - 0.80) / 0.20) : 1.0;

          // Sovereign Floor Seal
          const fRise = Math.min(1, age / 0.35);
          floorSealMat.uniforms.uTime.value = age;
          floorSealMat.uniforms.uAlpha.value = fRise * endFade * 0.86;
          floorSeal.scale.setScalar(0.35 + fRise * 0.65);

          // 12 Sculpted Royal Swords: Bloom -> Unsheathe -> Supersonic Volley -> Embedded Blade Circle!
          swords.forEach((s, idx) => {
            s.gateMat.uniforms.uTime.value = age;
            s.auraMat.uniforms.uTime.value = age;

            const gPop = Math.min(1, age / 0.24);
            const gFade = age > s.launchAt + 0.16 ? Math.max(0, 1 - (age - s.launchAt - 0.16) / 0.34) : 1.0;
            s.gate.scale.setScalar(Math.max(0.01, gPop * gFade));
            s.gateMat.uniforms.uAlpha.value = gPop * gFade * 0.92;

            if (age < s.launchAt) {
              // Unsheathe heroically out of the golden ripple portal so player admires the sculpted blade & hilt!
              const emerge = 1 - Math.pow(1 - Math.min(1, age / 0.32), 3);
              s.sw.scale.setScalar(Math.max(0.01, emerge));
              s.sw.position.copy(s.gatePos).addScaledVector(s.dir, -1.6 + emerge * 2.8);
              s.sw.lookAt(s.landPos);
              s.auraMat.uniforms.uAlpha.value = emerge * 0.72;
            } else {
              if (!s.launched) {
                s.launched = true;
                s.boom.visible = true;
              }
              const bAge = age - s.launchAt;
              if (bAge < 0.34) {
                const bp = bAge / 0.34;
                s.boom.scale.setScalar(1.2 + Math.pow(bp, 0.5) * 4.4);
                s.boomMat.uniforms.uAlpha.value = (1 - bp) * 0.92;
              } else {
                s.boom.visible = false;
              }

              const flyT = Math.min(1, bAge / 0.22);
              const startPos = _v0.copy(s.gatePos).addScaledVector(s.dir, 1.2);
              if (flyT < 1) {
                s.sw.position.lerpVectors(startPos, s.embedPos, flyT * flyT);
                s.sw.lookAt(s.landPos);
                s.ribbon.push(s.sw.position, dt, 0.006);
                s.ribbon.rebuild(camera, age, 0.95, 1.0);
                s.auraMat.uniforms.uAlpha.value = 0.92;
              } else {
                if (!s.hit) {
                  s.hit = true;
                  s.hitAge = age;
                  s.impDisc.visible = true;
                  if (idx % 2 === 0) ctx.audio?.playShatter?.(true);
                  if (idx === 0 || idx === 6) ctx.onShake?.(0.20);
                  ctx.onImpact?.(s.landPos, 4.5, 0xffe066);
                  ctx.vfx?.emitSparks?.(s.landPos, isLow ? 12 : 24, {
                    color: 0xffffff, color2: 0xffd048, speed: 9.5, spread: 0.7, size: 1.15, life: 0.55, gravity: 7.5,
                  });
                }
                const post = age - s.hitAge;
                // Vibrate briefly on impact, then remain heroically embedded in the rune floor until grand dissolve!
                const vib = post < 0.25 ? Math.sin(post * 58) * (1 - post / 0.25) * 0.08 : 0;
                s.sw.position.copy(s.embedPos);
                s.sw.position.x += vib;
                s.sw.position.y += (1 - endFade) * 1.4; // dissolve upward gracefully at the end
                s.sw.scale.setScalar(Math.max(0.01, endFade));
                s.auraMat.uniforms.uAlpha.value = (0.45 + 0.35 * Math.max(0, 1 - post * 1.6)) * endFade;

                s.ribbon.rebuild(camera, age, Math.max(0, 1 - post * 3.0), 0.7);
                if (post < 0.55) {
                  const ip = post / 0.55;
                  s.impDisc.scale.setScalar(1.2 + Math.pow(ip, 0.5) * 5.2);
                  s.impMat.uniforms.uAlpha.value = (1 - ip) * 0.92;
                  s.impMat.uniforms.uDissolve.value = ip * 0.7;
                } else {
                  s.impDisc.visible = false;
                }
              }
            }
          });

          // Grand Finale: 9.6m Sovereign Greatsword Drop!
          kingGateMat.uniforms.uTime.value = age;
          kingBuilt.auraMat.uniforms.uTime.value = age;
          kingBeamMat.uniforms.uTime.value = age;
          if (age > 0.72) {
            const kgPop = Math.min(1, (age - 0.72) / 0.28);
            const kgFade = age > kingLaunchAt + 0.35 ? Math.max(0, 1 - (age - kingLaunchAt - 0.35) / 0.45) : 1.0;
            kingGate.scale.setScalar(Math.max(0.01, kgPop * kgFade));
            kingGateMat.uniforms.uAlpha.value = kgPop * kgFade * 0.96;

            if (age < kingLaunchAt) {
              const ke = 1 - Math.pow(1 - Math.min(1, (age - 0.78) / 0.36), 3);
              kingSw.scale.setScalar(Math.max(0.01, ke));
              kingSw.position.set(ground.x, 15.8 - ke * 3.2, ground.z);
              kingSw.rotation.set(Math.PI * 0.5, 0, 0);
              kingBuilt.auraMat.uniforms.uAlpha.value = ke * 0.85;
            } else {
              const kf = Math.min(1, (age - kingLaunchAt) / kingFlyDur);
              if (kf < 1) {
                kingSw.position.set(ground.x, THREE.MathUtils.lerp(12.6, kingLandPos.y, kf * kf), ground.z);
                kingSw.scale.setScalar(1.0);
                kingBuilt.auraMat.uniforms.uAlpha.value = 1.0;
              } else {
                if (!kingHit) {
                  kingHit = true;
                  kingBeam.visible = true;
                  kingShock.visible = true;
                  kingBurst.visible = true;
                  ctx.audio?.playMeteorStrike?.();
                  ctx.onShake?.(0.38);
                  ctx.onImpact?.(ground, 11.5, 0xffe474);
                  ctx.vfx?.emitSparks?.(ground, isLow ? 35 : 75, {
                    color: 0xffffff, color2: 0xffd248, speed: 15, spread: 1.6, size: 1.6, life: 0.85, gravity: 6.5,
                  });
                }
                const kp = Math.min(1, (age - kingLaunchAt - kingFlyDur) / 0.95);
                kingSw.position.set(ground.x, kingLandPos.y + (1 - endFade) * 2.2, ground.z);
                kingSw.scale.setScalar(Math.max(0.01, endFade));
                kingBuilt.auraMat.uniforms.uAlpha.value = (0.62 + 0.38 * (1 - kp)) * endFade;

                kingBeam.scale.set(1.0 + kp * 0.8, 1.0, 1.0 + kp * 0.8);
                kingBeamMat.uniforms.uAlpha.value = Math.pow(1 - kp, 1.5) * 0.90;
                kingShock.scale.setScalar(3.2 + Math.pow(kp, 0.45) * 19.5);
                kingShockMat.uniforms.uAlpha.value = Math.pow(1 - kp, 1.3) * 0.96;
                kingShockMat.uniforms.uDissolve.value = kp * 0.8;

                if (camera) kingBurst.quaternion.copy(camera.quaternion);
                kingBurst.scale.setScalar(3.0 + Math.pow(kp, 0.4) * 13.0);
                kingBurstMat.uniforms.uAlpha.value = Math.pow(1 - kp, 1.6) * 0.95;
                light.intensity = 6.2 * Math.pow(1 - kp, 1.4) + 2.4 * endFade;
              }
            }
          } else {
            light.intensity = 3.2 * fRise;
          }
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

    // ==================== X · 极光星陨 (ELEGANTLY FRAMED MULTI-CHROMATIC AURORA RIBBONS + ASTRAL COMET PILLARS!) ====================
    castAstralisAurora(start, dest, ctx) {
      ctx.audio?.playTimeRewind?.();
      const root = new THREE.Group();
      this.scene.add(root);
      const isLow = this.cfg.quality === 'low';

      // 1) 3 Elegantly Framed S-Curved Multi-Chromatic Northern Lights Ribbons (100% visible inside viewport, ZERO washout!)
      const auroraTex = getStudioTex('ef2_01_An_aurora01.png', true);
      const curtainDefs = [
        { x:  0, y: 10.6, z: -20, w: 26, h: 7.4, ry:  0.10 },
        { x: -5, y: 12.2, z: -17, w: 22, h: 6.4, ry:  0.26 },
        { x:  5, y: 12.6, z: -16, w: 22, h: 6.4, ry: -0.24 },
      ].slice(0, isLow ? 2 : 3);

      const curtains = curtainDefs.map((c) => {
        const geo = new THREE.PlaneGeometry(c.w, c.h, 36, 5);
        const mat = createVolumetricAuroraMat(auroraTex);
        const m = new THREE.Mesh(geo, mat);
        m.position.set(c.x, c.y, c.z);
        m.rotation.y = c.ry;
        m.renderOrder = 11;
        root.add(m);
        return { m, mat };
      });

      // 2) Crisp 11m Overhead Astral Galaxy Portal cleanly framed beneath the Aurora!
      const gateMat = createStudioMat(getStudioTex('eff_MagicCircle5.png'), {
        edgeColor: 0x5c22e8, midColor: 0x38f0ff, coreColor: 0xe6fff8, spin: 0.75, gain: 1.25,
      });
      const gate = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5), gateMat);
      gate.rotation.x = -Math.PI * 0.5;
      gate.position.set(dest.x, 12.8, Math.min(-10, dest.z));
      root.add(gate);

      const ringPortalMat = createStudioMat(getStudioTex('eff_AuroraRing.png'), {
        edgeColor: 0x8e28e8, midColor: 0x48ffd8, coreColor: 0xffffff, spin: -1.3, gain: 1.28,
      });
      const ringPortal = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 9.2), ringPortalMat);
      ringPortal.rotation.x = -Math.PI * 0.5;
      ringPortal.position.set(dest.x, 12.6, Math.min(-10, dest.z));
      root.add(ringPortal);

      // 3) 6 Sleek Sculpted Astral Comet Lances + Prismatic Aurora Ribbons + Tidy 6.8m Impact Pillars!
      const lanceCount = isLow ? 4 : 6;
      const lineTex = getStudioTex('ef2_01_Pi_Line4.png', true);
      const beamTex = getStudioTex('eff_LazerMain02.png', true);
      const shockTex = getStudioTex('eff_Shock_wave_ring001.png');
      const lances = [];

      for (let i = 0; i < lanceCount; i++) {
        const ang = (i / lanceCount) * Math.PI * 2;
        const rad = i === 0 ? 0 : (3.4 + (i % 2) * 2.4);
        const sEnd = new THREE.Vector3(dest.x + Math.cos(ang) * rad, 0.38, dest.z + Math.sin(ang) * rad);
        const sStart = new THREE.Vector3(dest.x + Math.cos(ang) * 3.5, 13.0, Math.min(-10, dest.z) + Math.sin(ang) * 2.5);

        const lanceGeo = new THREE.CylinderGeometry(0.05, 0.24, 3.6, 8, 1, true);
        lanceGeo.rotateX(Math.PI * 0.5);
        const lanceMat = createStudioMat(beamTex, {
          edgeColor: i % 2 === 0 ? 0x6224f0 : 0x10a888,
          midColor: i % 2 === 0 ? 0x42f0ff : 0x58ffd2,
          coreColor: 0xffffff, scrollY: -4.0, gain: 1.38,
        });
        const lanceMesh = new THREE.Mesh(lanceGeo, lanceMat);
        lanceMesh.visible = false;
        lanceMesh.renderOrder = 15;
        root.add(lanceMesh);

        const rib = new StudioRibbon(this.scene, isLow ? 14 : 24, 0.22, createStudioMat(lineTex, {
          edgeColor: 0x7228f0, midColor: 0x48ffe2, coreColor: 0xffffff, scrollX: -3.6, gain: 1.32,
        }), 14);

        const pilGeo = createVortexFunnelGeo(0.65, 1.8, 6.8, 16, 6);
        const pilMat = createStudioMat(auroraTex, {
          edgeColor: 0x5e22e8, midColor: 0x38f0ff, coreColor: 0x86ffe8, scrollY: -2.0, repeatY: 1.4, gain: 1.25,
        });
        const pilMesh = new THREE.Mesh(pilGeo, pilMat);
        pilMesh.position.copy(sEnd);
        pilMesh.visible = false;
        pilMesh.renderOrder = 14;
        root.add(pilMesh);

        const rMat = createStudioMat(shockTex, {
          edgeColor: 0x6828f0, midColor: 0x54ffe4, coreColor: 0xffffff, gain: 1.32,
        });
        const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), rMat);
        rMesh.rotation.x = -Math.PI * 0.5;
        rMesh.position.set(sEnd.x, 0.42, sEnd.z);
        rMesh.visible = false;
        root.add(rMesh);

        lances.push({ lanceMesh, lanceMat, rib, pilMesh, pilMat, rMesh, rMat, sStart, sEnd, delay: 0.22 + i * 0.16, hit: false, hitAt: 0 });
      }

      const light = new THREE.PointLight(0x48ffe2, 2.8, 22);
      light.position.set(dest.x, 5.5, dest.z);
      root.add(light);

      this._pushEffect({
        age: 0, dur: 2.9,
        update: (dt, age, p, camera) => {
          const env = Math.sin(Math.min(1, p) * Math.PI);
          curtains.forEach((c) => {
            c.mat.uniforms.uTime.value = age;
            c.mat.uniforms.uAlpha.value = env * 0.62;
          });
          gateMat.uniforms.uTime.value = age;
          gateMat.uniforms.uAlpha.value = env * 0.86;
          ringPortalMat.uniforms.uTime.value = age;
          ringPortalMat.uniforms.uAlpha.value = env * 0.90;
          const gp = 0.4 + Math.min(1, age / 0.32) * 0.65;
          gate.scale.setScalar(gp);
          ringPortal.scale.setScalar(gp);

          lances.forEach((l, idx) => {
            const loc = age - l.delay;
            if (loc < 0) return;
            const k = Math.min(1, loc / 0.36);
            if (k < 1) {
              l.lanceMesh.visible = true;
              l.lanceMesh.position.lerpVectors(l.sStart, l.sEnd, k);
              l.lanceMesh.lookAt(l.sEnd);
              l.lanceMat.uniforms.uTime.value = age;
              l.rib.push(l.lanceMesh.position, dt, 0.008);
              l.rib.rebuild(camera, age, 0.92, 1.0);
            } else {
              l.lanceMesh.visible = false;
              const post = loc - 0.36;
              l.rib.rebuild(camera, age, Math.max(0, 1 - post * 2.2), 0.7);
              if (!l.hit) {
                l.hit = true;
                l.hitAt = age;
                l.pilMesh.visible = true;
                l.rMesh.visible = true;
                if (idx === 0) ctx.onShake?.(0.22);
                ctx.onImpact?.(l.sEnd, 5.2, 0x58ffe0);
              }
              const pp = Math.min(1, (age - l.hitAt) / 0.92);
              const rise = Math.min(1, pp * 5.0);
              const pf = Math.max(0, 1 - Math.pow(pp, 1.3));
              l.pilMat.uniforms.uTime.value = age;
              l.pilMat.uniforms.uAlpha.value = pf * 0.84;
              l.pilMat.uniforms.uDissolve.value = pp * 0.82;
              l.pilMesh.scale.set(0.55 + rise * 0.52, Math.max(0.05, rise), 0.55 + rise * 0.52);
              l.pilMesh.rotation.y = age * 2.4 + idx;

              l.rMesh.scale.setScalar(1.6 + Math.pow(pp, 0.5) * 7.8);
              l.rMat.uniforms.uAlpha.value = pf * 0.88;
              l.rMat.uniforms.uDissolve.value = pp * 0.8;
            }
          });
          light.intensity = 2.8 * env;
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
