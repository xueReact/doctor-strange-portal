// Cohesive AAA Coastal Island Sanctuary Engine (60 FPS Architecture!)
// Powered by Official Three.js Sky.js (Physical Atmospheric Scattering) + Water.js (Real-Time Mirror-Reflective Ocean)
// + Real Poly Haven 512px PBR Splatting + 2,800 Lush Near-Field GPU Grass + Unified Painterly Foliage
(function () {
  function hash2(x, z) {
    const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function valueNoise(x, z) {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz);
    const b = hash2(ix + 1, iz);
    const c = hash2(ix, iz + 1);
    const d = hash2(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }

  function fbm(x, z) {
    let v = 0, amp = 0.52, freq = 1.0;
    for (let i = 0; i < 3; i++) {
      v += (valueNoise(x * freq, z * freq) * 2 - 1) * amp;
      freq *= 2.04;
      amp *= 0.48;
    }
    return v;
  }

  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  // Sculpted Coastal Island Sanctuary Heightmap (rises smoothly out of the reflective Three.js Ocean!)
  function getTerrainHeight(x, z) {
    // 1. Flat Sacred Marble Sanctuary Courtyard & Causeway (z: -32..22, |x| < 11)
    const inRoad = smoothstep(10.5, 5.2, Math.abs(x)) * smoothstep(-34, -26, z) * smoothstep(25, 18, z);
    const inPlaza = 1 - smoothstep(11.5, 19.0, Math.hypot(x, z - 2));
    const flatMask = Math.min(1, Math.max(inRoad, inPlaza));

    // 2. Island radial envelope: scenic coastal cliffs on West/North, open sparkling sea bay on East/South!
    const r = Math.hypot(x * 0.95, (z + 6) * 0.88);
    const hillArc = smoothstep(16, 46, r) * (1 - smoothstep(54, 78, r));
    const northWestRidge = smoothstep(12, -16, x) * 0.45 + smoothstep(14, -26, z) * 0.55;
    const rolling = (fbm(x * 0.032 + 2.1, z * 0.032 - 1.4) * 0.5 + 0.5) * 11.5 * hillArc * (0.45 + northWestRidge);

    let y = 0.35 + rolling;

    // 3. Flatten central sanctuary plaza smoothly to y = 0.25 (elevated cleanly above sea level y = -0.75)
    y = y * (1 - flatMask * 0.96) + 0.22 * (flatMask * 0.96);

    // 4. Eastern Sparkling Sea Bay (opens gracefully to the real-time reflective Three.js Water.js ocean!)
    const dBay = Math.hypot((x - 32) * 0.82, (z + 2) * 0.64);
    if (dBay < 22) {
      const bayDip = 1 - smoothstep(9.5, 22, dBay);
      y = y * (1 - bayDip) - 3.2 * bayDip;
    }

    // 5. Outer island coastline dips cleanly below sea level (r > 56 -> ocean floor y = -4.2)
    const coastFall = smoothstep(50, 74, r);
    y = y * (1 - coastFall) - 4.2 * coastFall;

    return y;
  }

  function loadRepeatTex(url, rx, ry, isColor = true) {
    const tex = new THREE.TextureLoader().load(url);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    if (isColor) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // 1. Official Three.js Preetham Physical Atmospheric Sky (`Sky.js`)!
  function buildOfficialPhysicalSky(scene, sunDir) {
    if (typeof THREE.Sky !== 'function') return null;
    const sky = new THREE.Sky();
    sky.scale.setScalar(4500);
    const u = sky.material.uniforms;
    u.turbidity.value = 6.5;
    u.rayleigh.value = 1.8;
    u.mieCoefficient.value = 0.0045;
    u.mieDirectionalG.value = 0.82;
    u.sunPosition.value.copy(sunDir).multiplyScalar(400);
    scene.add(sky);
    return { mesh: sky, uniforms: u };
  }

  // 2. Official Three.js Real-Time Mirror-Reflective Ocean (`Water.js` + `waternormals.jpg`, 256px RT for locked 60 FPS!)
  function buildOfficialReflectiveWater(scene, sunDir) {
    if (typeof THREE.Water !== 'function') return null;
    const waterGeo = new THREE.PlaneGeometry(520, 520);
    const waterNormals = new THREE.TextureLoader().load('assets/env/waternormals.jpg', (t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
    });
    const water = new THREE.Water(waterGeo, {
      textureWidth: 256,
      textureHeight: 256,
      waterNormals,
      sunDirection: sunDir.clone().normalize(),
      sunColor: 0xfff0cc,
      waterColor: 0x0b4b6b,
      distortionScale: 2.6,
      fog: scene.fog !== undefined,
    });
    water.rotation.x = -Math.PI / 2;
    water.position.y = -0.75;
    scene.add(water);
    return { mesh: water, uniforms: water.material.uniforms };
  }

  // 3. Sculpted Coastal Island Terrain (76x76 vertices + 512px Poly Haven PBR Splatting + Safe Fallback!)
  function buildTerrain(scene, sunDir) {
    const geo = new THREE.PlaneGeometry(176, 176, 76, 76);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, getTerrainHeight(x, z));
    }
    geo.computeVertexNormals();

    const grassDiff = loadRepeatTex('assets/pbr/textures/grass_diff.jpg', 20, 20, true);
    const grassNor  = loadRepeatTex('assets/pbr/textures/grass_nor.jpg', 20, 20, false);
    const cliffDiff = loadRepeatTex('assets/pbr/textures/cliff_diff.jpg', 16, 16, true);
    const cliffNor  = loadRepeatTex('assets/pbr/textures/cliff_nor.jpg', 16, 16, false);
    const cobbleDiff = loadRepeatTex('assets/pbr/textures/cobble_diff.jpg', 26, 26, true);
    const cobbleNor  = loadRepeatTex('assets/pbr/textures/cobble_nor.jpg', 26, 26, false);

    const uniforms = {
      uGrassDiff: { value: grassDiff },
      uGrassNor:  { value: grassNor },
      uCliffDiff: { value: cliffDiff },
      uCliffNor:  { value: cliffNor },
      uCobbleDiff: { value: cobbleDiff },
      uCobbleNor:  { value: cobbleNor },
      uSunDir:    { value: sunDir.clone().normalize() },
      uSunCol:    { value: new THREE.Color(0xfff1d2) },
      uSkyCol:    { value: new THREE.Color(0x88c8f5) },
      uFogCol:    { value: new THREE.Color(0xbadcf2) },
      uFogDensity: { value: 0.0036 },
      uGrassTint: { value: new THREE.Color(0x629e44) },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform sampler2D uGrassDiff;
        uniform sampler2D uGrassNor;
        uniform sampler2D uCliffDiff;
        uniform sampler2D uCliffNor;
        uniform sampler2D uCobbleDiff;
        uniform sampler2D uCobbleNor;
        uniform vec3 uSunDir;
        uniform vec3 uSunCol;
        uniform vec3 uSkyCol;
        uniform vec3 uFogCol;
        uniform float uFogDensity;
        uniform vec3 uGrassTint;

        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;

        float hash21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vnoise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
                     mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
        }

        void main() {
          vec3 N = normalize(vWorldNormal);
          float slope = 1.0 - clamp(N.y, 0.0, 1.0);
          vec2 uvGrass = vWorldPos.xz * 0.09;
          vec2 uvCliff = vWorldPos.xz * 0.075 + vec2(0.0, vWorldPos.y * 0.09);
          vec2 uvCobble = vWorldPos.xz * 0.16;

          vec3 gRaw = texture2D(uGrassDiff, uvGrass).rgb;
          vec3 cRaw = texture2D(uCliffDiff, uvCliff).rgb;
          vec3 pRaw = texture2D(uCobbleDiff, uvCobble).rgb;

          vec3 gTex = mix(vec3(0.32, 0.50, 0.24), gRaw, step(0.01, dot(gRaw, vec3(1.0))));
          vec3 cTex = mix(vec3(0.48, 0.45, 0.40), cRaw, step(0.01, dot(cRaw, vec3(1.0))));
          vec3 pTex = mix(vec3(0.44, 0.41, 0.36), pRaw, step(0.01, dot(pRaw, vec3(1.0))));

          vec3 gNor = texture2D(uGrassNor, uvGrass).rgb * 2.0 - 1.0;
          vec3 cNor = texture2D(uCliffNor, uvCliff).rgb * 2.0 - 1.0;
          vec3 pNor = texture2D(uCobbleNor, uvCobble).rgb * 2.0 - 1.0;

          float macroVar = vnoise(vWorldPos.xz * 0.05);
          vec3 lushGrass = gTex * uGrassTint * 1.48 * mix(0.88, 1.14, macroVar);
          float cliffMask = smoothstep(0.14, 0.34, slope);
          vec3 cliffCol = cTex * vec3(1.16, 1.12, 1.04) + vec3(0.08, 0.08, 0.07);

          // Sanctuary Flagstone Plaza & Golden Ley-Line Inlay
          float plazaR = length(vWorldPos.xz - vec2(0.0, 2.0));
          float plazaMask = 1.0 - smoothstep(10.8, 13.6, plazaR);
          float roadMask = (1.0 - smoothstep(3.8, 5.4, abs(vWorldPos.x)))
                         * smoothstep(-34.0, -28.0, vWorldPos.z)
                         * smoothstep(24.0, 19.0, vWorldPos.z);
          float stoneMask = clamp(max(plazaMask, roadMask) * (1.0 - cliffMask), 0.0, 1.0);
          vec3 stoneCol = pTex * vec3(1.18, 1.13, 1.05);
          float leyRing = smoothstep(0.22, 0.0, abs(plazaR - 10.2)) + smoothstep(0.18, 0.0, abs(abs(vWorldPos.x) - 3.9)) * roadMask;
          stoneCol += vec3(0.42, 0.32, 0.11) * leyRing * 0.65;

          // Warm golden coastal beach sand transitioning into the sea
          float beachMask = 1.0 - smoothstep(-0.6, 0.65, vWorldPos.y);
          vec3 sandCol = mix(vec3(0.66, 0.60, 0.46), vec3(0.22, 0.36, 0.42), smoothstep(-0.5, -2.4, vWorldPos.y));

          vec3 albedo = mix(lushGrass, cliffCol, cliffMask);
          albedo = mix(albedo, sandCol, beachMask * 0.9);
          albedo = mix(albedo, stoneCol, stoneMask);

          vec3 detailN = mix(mix(gNor, cNor, cliffMask), pNor, stoneMask);
          vec3 pN = normalize(N + vec3(detailN.x, 0.0, detailN.y) * 0.34);

          float ndl = max(0.0, dot(pN, normalize(uSunDir)));
          vec3 hemiAmb = mix(vec3(0.24, 0.30, 0.36), uSkyCol * 0.64, clamp(N.y * 0.5 + 0.5, 0.0, 1.0));
          vec3 lit = albedo * (hemiAmb + uSunCol * ndl * 1.18);

          float dist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 1.75));
          gl_FragColor = vec4(mix(lit, uFogCol, clamp(fogFactor, 0.0, 0.92)), 1.0);
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);
    return { mesh, uniforms };
  }

  // 4. 2,800 Lush Near-Field GPU Wind-Swaying Grass Blades (1 Draw Call, Ultra-Fast 60 FPS!)
  function buildStylizedGrassField(scene, sunDir) {
    const bladeGeo = new THREE.BufferGeometry();
    const w0 = 0.14, w1 = 0.095, w2 = 0.04;
    const h1 = 0.32, h2 = 0.66, h3 = 1.02;
    const verts = new Float32Array([
      -w0, 0, 0,    w0, 0, 0,    -w1, h1, 0.02,
       w0, 0, 0,    w1, h1, 0.02, -w1, h1, 0.02,
      -w1, h1, 0.02, w1, h1, 0.02, -w2, h2, 0.08,
       w1, h1, 0.02, w2, h2, 0.08, -w2, h2, 0.08,
      -w2, h2, 0.08, w2, h2, 0.08,  0,  h3, 0.18,
    ]);
    const uvs = new Float32Array([
      0, 0,  1, 0,  0, 0.33,
      1, 0,  1, 0.33, 0, 0.33,
      0, 0.33, 1, 0.33, 0, 0.67,
      1, 0.33, 1, 0.67, 0, 0.67,
      0, 0.67, 1, 0.67, 0.5, 1.0,
    ]);
    bladeGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    bladeGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

    const COUNT = 2800;
    const offsets = new Float32Array(COUNT * 3);
    const scales = new Float32Array(COUNT);
    const angles = new Float32Array(COUNT);
    const tints = new Float32Array(COUNT);

    let placed = 0, seed = 1337, guard = 0;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    while (placed < COUNT && guard < COUNT * 3) {
      guard++;
      const ang = rand() * Math.PI * 2;
      const rad = 12.2 + Math.pow(rand(), 0.78) * 34;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad - 4;
      if (Math.hypot(x, z - 2) < 12.8) continue;
      if (Math.abs(x) < 5.2 && z > -32 && z < 22) continue;
      const y = getTerrainHeight(x, z);
      if (y < 0.25 || y > 11.5) continue;

      offsets[placed * 3] = x;
      offsets[placed * 3 + 1] = y - 0.04;
      offsets[placed * 3 + 2] = z;
      scales[placed] = 0.78 + rand() * 0.72;
      angles[placed] = rand() * Math.PI * 2;
      tints[placed] = rand();
      placed++;
    }

    const instGeo = new THREE.InstancedBufferGeometry();
    instGeo.attributes.position = bladeGeo.attributes.position;
    instGeo.attributes.uv = bladeGeo.attributes.uv;
    instGeo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
    instGeo.setAttribute('aScale', new THREE.InstancedBufferAttribute(scales, 1));
    instGeo.setAttribute('aAngle', new THREE.InstancedBufferAttribute(angles, 1));
    instGeo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 1));
    instGeo.instanceCount = placed;

    const grassUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: sunDir.clone().normalize() },
      uBaseCol: { value: new THREE.Color(0x224a2c) },
      uMidCol:  { value: new THREE.Color(0x4c883c) },
      uTipCol:  { value: new THREE.Color(0xa6cc54) },
      uFogCol:  { value: new THREE.Color(0xbadcf2) },
      uFogDensity: { value: 0.0036 },
      uWindStrength: { value: 1.0 },
    };

    const grassMat = new THREE.ShaderMaterial({
      uniforms: grassUniforms,
      side: THREE.DoubleSide,
      vertexShader: `
        attribute vec3 aOffset;
        attribute float aScale;
        attribute float aAngle;
        attribute float aTint;
        uniform float uTime;
        uniform float uWindStrength;
        varying float vH;
        varying float vTint;
        varying float vWave;
        varying vec3 vWorldPos;
        void main() {
          vH = uv.y;
          vTint = aTint;
          float c = cos(aAngle), s = sin(aAngle);
          vec3 p = position * aScale;
          vec3 rotP = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);
          float wave = sin(aOffset.x * 0.14 + aOffset.z * 0.11 - uTime * 2.1)
                     + 0.4 * sin(aOffset.x * 0.28 - aOffset.z * 0.22 - uTime * 3.5 + aTint * 6.28);
          vWave = wave * 0.5 + 0.5;
          float bend = (vH * vH) * (0.26 + 0.20 * wave) * uWindStrength * aScale;
          rotP.x += bend * 0.85;
          rotP.z += bend * 0.52;
          rotP.y -= abs(bend) * 0.20;
          vec3 wp = aOffset + rotP;
          vWorldPos = wp;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uBaseCol;
        uniform vec3 uMidCol;
        uniform vec3 uTipCol;
        uniform vec3 uSunDir;
        uniform vec3 uFogCol;
        uniform float uFogDensity;
        varying float vH;
        varying float vTint;
        varying float vWave;
        varying vec3 vWorldPos;
        void main() {
          vec3 col = mix(uBaseCol, uMidCol, smoothstep(0.0, 0.55, vH));
          col = mix(col, uTipCol, smoothstep(0.52, 1.0, vH));
          vec3 V = normalize(cameraPosition - vWorldPos);
          float backlit = pow(max(0.0, dot(-V, normalize(uSunDir))), 2.5);
          col += vec3(0.28, 0.30, 0.08) * (backlit * 0.5 + vWave * 0.2) * vH;
          col *= 0.88 + 0.24 * vTint;
          float dist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 1.75));
          gl_FragColor = vec4(mix(col, uFogCol, clamp(fogFactor, 0.0, 0.92)), 1.0);
        }
      `,
    });

    const grassMesh = new THREE.Mesh(instGeo, grassMat);
    grassMesh.frustumCulled = false;
    scene.add(grassMesh);
    return { grassMesh, grassUniforms };
  }

  // 5. Unified Natural Painterly Foliage Shader (cohesive sunlit olive-emerald, golden cypress & muted pale blossom!)
  const NATURAL_PALETTES = {
    emerald: [0x8ec458, 0x4f8d44, 0x2d5c3a, 0x1a382c],
    golden:  [0xf2c864, 0xc98c36, 0x8e5624, 0x4e2d18],
    sakura:  [0xf4dbd6, 0xd49ea4, 0x9c6876, 0x5c3c4c],
  };

  function createGhibliFoliageMaterial(paletteKey, sunDir, sharedTimeUniform) {
    const pal = NATURAL_PALETTES[paletteKey] || NATURAL_PALETTES.emerald;
    return new THREE.ShaderMaterial({
      uniforms: {
        uColorMap: { value: pal.map((h) => new THREE.Color(h)) },
        uSunDir: { value: sunDir.clone().normalize() },
        uTime: sharedTimeUniform,
        uFogCol: { value: new THREE.Color(0xbadcf2) },
        uFogDensity: { value: 0.0036 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec3 p = position;
          vec4 wp0 = modelMatrix * vec4(p, 1.0);
          float sway = sin(uTime * 1.7 + wp0.x * 0.35 + wp0.z * 0.28) * 0.055;
          p.x += sway;
          p.z += sway * 0.6;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uColorMap[4];
        uniform vec3 uSunDir;
        uniform vec3 uFogCol;
        uniform float uFogDensity;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        float hash21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vnoise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
                     mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        void main() {
          vec3 N = normalize(vWorldNormal);
          float dapple = vnoise(vWorldPos.xz * 2.2 + vWorldPos.y * 1.5) * 0.34 - 0.14;
          float b = dot(N, normalize(uSunDir)) + dapple;
          vec3 col = uColorMap[3];
          col = mix(col, uColorMap[2], smoothstep(-0.35, -0.02, b));
          col = mix(col, uColorMap[1], smoothstep(0.04, 0.38, b));
          col = mix(col, uColorMap[0], smoothstep(0.44, 0.74, b));
          vec3 V = normalize(cameraPosition - vWorldPos);
          float rim = pow(1.0 - max(0.0, dot(N, V)), 2.8) * smoothstep(-0.2, 0.55, b);
          col += uColorMap[0] * rim * 0.35;
          float dist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 1.75));
          gl_FragColor = vec4(mix(col, uFogCol, clamp(fogFactor, 0.0, 0.92)), 1.0);
        }
      `,
    });
  }

  function createOrganicBarkMaterial() {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#4c3828';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 48; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(28,18,10,0.45)' : 'rgba(104,80,58,0.32)';
      ctx.fillRect((i * 19) % 128, 0, 2 + (i % 4), 128);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.encoding = THREE.sRGBEncoding;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0.02 });
  }
  const sharedBarkMat = createOrganicBarkMaterial();

  function buildOrganicTreeTrunk(trunkHeight) {
    const g = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.16, trunkHeight * 0.35, 0.08),
      new THREE.Vector3(-0.10, trunkHeight * 0.72, -0.06),
      new THREE.Vector3(0.03, trunkHeight, 0.02),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.4, 7, false), sharedBarkMat);
    const tp = trunk.geometry.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const t = Math.max(0, Math.min(1, tp.getY(i) / trunkHeight));
      const s = 1.45 - t * 0.85;
      tp.setX(i, tp.getX(i) * s);
      tp.setZ(i, tp.getZ(i) * s);
    }
    trunk.geometry.computeVertexNormals();
    g.add(trunk);
    return g;
  }

  // 6. Zelda: Tears of the Kingdom Swirling Emerald-Cyan Zonai Shrine Energy Halo!
  function attachZonaiShrineAura(shrineGroup) {
    const auraGroup = new THREE.Group();
    const helixMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float s1 = sin(vUv.x * 18.85 - vUv.y * 16.0 - uTime * 3.5);
          float s2 = sin(vUv.x * 12.56 + vUv.y * 12.0 - uTime * 2.4);
          float band = smoothstep(0.58, 0.95, s1) + smoothstep(0.70, 0.96, s2) * 0.6;
          float vFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          vec3 col = mix(vec3(0.10, 0.94, 0.68), vec3(0.55, 1.0, 0.94), vUv.y);
          gl_FragColor = vec4(col * 1.4, clamp(band * vFade * 0.82, 0.0, 0.90));
        }
      `,
    });
    const spiralCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 2.0, 14.0, 20, 1, true), helixMat);
    spiralCyl.position.y = 7.2;
    auraGroup.add(spiralCyl);

    const sealRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.25, 32),
      new THREE.MeshBasicMaterial({
        color: 0x3effbe, transparent: true, opacity: 0.58,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    sealRing.rotation.x = -Math.PI / 2;
    sealRing.position.y = 0.15;
    auraGroup.add(sealRing);
    shrineGroup.add(auraGroup);
    return { auraGroup, helixMat, sealRing };
  }

  window.MagicLandscape = {
    getTerrainHeight,
    buildOfficialPhysicalSky,
    buildOfficialReflectiveWater,
    buildTerrain,
    buildStylizedGrassField,
    createGhibliFoliageMaterial,
    buildOrganicTreeTrunk,
    attachZonaiShrineAura,
  };
})();
