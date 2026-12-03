// Genshin Impact / Zelda BotW Stylized Open-World Landscape Engine
// Sculpted FBM Highland Terrain (Poly Haven 1K PBR Splatting) + 18,000 GPU Wind-Swaying Grass + Voronoi Lake/Waterfall + Ghibli Trees + Zelda Zonai Shrine Aura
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
    let v = 0;
    let amp = 0.52;
    let freq = 1.0;
    for (let i = 0; i < 4; i++) {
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

  // Deterministic open-world highland terrain heightmap shared by terrain, grass, models & player
  function getTerrainHeight(x, z) {
    // 1. Sacred Sanctuary Plaza & Central Causeway (flat elevated marble terrace)
    const inRoad = smoothstep(10.5, 5.2, Math.abs(x)) * smoothstep(-34, -26, z) * smoothstep(26, 18, z);
    const inPlaza = 1 - smoothstep(11.5, 19.5, Math.hypot(x, z - 2));
    const flatMask = Math.min(1, Math.max(inRoad, inPlaza));

    // 2. Rolling Mondstadt / Hyrule alpine hills surrounding the valley
    const r = Math.hypot(x, z + 4);
    const hillFactor = smoothstep(15, 62, r);
    const broadHills = (fbm(x * 0.022 + 3.1, z * 0.022 - 1.7) * 0.5 + 0.5) * 15.5 * hillFactor;
    const midRoll = fbm(x * 0.055 - 2.3, z * 0.055 + 4.2) * 2.4 * smoothstep(14, 34, r);
    const outerRim = Math.pow(smoothstep(52, 118, r), 1.65) * (24 + (fbm(x * 0.032, z * 0.032) * 0.5 + 0.5) * 22);

    let y = broadHills + midRoll + outerRim;

    // 3. Scenic Western Zelda Shrine Plateau (elevated overlook at x=-24, z=-10)
    const dShrine = Math.hypot((x + 24) * 0.88, (z + 10) * 0.92);
    const shrinePlateau = 1 - smoothstep(6.2, 14.5, dShrine);
    y = y * (1 - shrinePlateau) + 3.8 * shrinePlateau;

    // 4. North-East Waterfall Cliff Massif (x=36, z=-30)
    const dWfCliff = Math.hypot((x - 36) * 0.72, (z + 32) * 0.85);
    const wfCliff = 1 - smoothstep(6, 19, dWfCliff);
    y += wfCliff * 16.5;

    // 5. Flatten central sanctuary avenue & plaza smoothly
    y *= 1 - flatMask * 0.96;

    // 6. Sculpt Eastern Turquoise Highland Lake basin (x=30, z=-2)
    const dLake = Math.hypot((x - 31) * 0.86, (z + 2) * 0.62);
    if (dLake < 19.5) {
      const lakeDip = 1 - smoothstep(9.5, 19.5, dLake);
      y = y * (1 - lakeDip) - 2.85 * lakeDip;
    }

    return y;
  }

  function getTerrainSlope(x, z) {
    const e = 0.75;
    const hx = (getTerrainHeight(x + e, z) - getTerrainHeight(x - e, z)) / (2 * e);
    const hz = (getTerrainHeight(x, z + e) - getTerrainHeight(x, z - e)) / (2 * e);
    return Math.min(1, Math.hypot(hx, hz));
  }

  function loadRepeatTex(url, rx, ry, isColor = true) {
    const tex = new THREE.TextureLoader().load(url);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    if (isColor) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // 1. Sculpted Highland Terrain with Real Poly Haven 1K PBR Grass / Cliff / Cobblestone Splatting Shader
  function buildTerrain(scene, sunDir) {
    const geo = new THREE.PlaneGeometry(250, 250, 148, 148);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, getTerrainHeight(x, z));
    }
    geo.computeVertexNormals();

    const grassDiff = loadRepeatTex('assets/pbr/textures/grass_diff.jpg', 28, 28, true);
    const grassNor  = loadRepeatTex('assets/pbr/textures/grass_nor.jpg', 28, 28, false);
    const cliffDiff = loadRepeatTex('assets/pbr/textures/cliff_diff.jpg', 22, 22, true);
    const cliffNor  = loadRepeatTex('assets/pbr/textures/cliff_nor.jpg', 22, 22, false);
    const cobbleDiff = loadRepeatTex('assets/pbr/textures/cobble_diff.jpg', 36, 36, true);
    const cobbleNor  = loadRepeatTex('assets/pbr/textures/cobble_nor.jpg', 36, 36, false);

    const uniforms = {
      uGrassDiff: { value: grassDiff },
      uGrassNor:  { value: grassNor },
      uCliffDiff: { value: cliffDiff },
      uCliffNor:  { value: cliffNor },
      uCobbleDiff: { value: cobbleDiff },
      uCobbleNor:  { value: cobbleNor },
      uSunDir:    { value: sunDir.clone().normalize() },
      uSunCol:    { value: new THREE.Color(0xfff1d2) },
      uSkyCol:    { value: new THREE.Color(0x7cc8ff) },
      uFogCol:    { value: new THREE.Color(0x9ed4f0) },
      uFogDensity: { value: 0.0042 },
      uGrassTint: { value: new THREE.Color(0x7ac852) },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying vec2 vUv;
        void main() {
          vUv = uv;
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
        varying vec2 vUv;

        float hash21(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
                     mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
        }

        void main() {
          vec3 N = normalize(vWorldNormal);
          float slope = 1.0 - clamp(N.y, 0.0, 1.0);
          vec2 uvGrass = vWorldPos.xz * 0.095;
          vec2 uvCliff = vWorldPos.xz * 0.07 + vec2(0.0, vWorldPos.y * 0.09);
          vec2 uvCobble = vWorldPos.xz * 0.16;

          // Sample real 512px Poly Haven PBR diffuse + detail normal with safe procedural fallback (NEVER black!)
          vec3 gRaw = texture2D(uGrassDiff, uvGrass).rgb;
          vec3 cRaw = texture2D(uCliffDiff, uvCliff).rgb;
          vec3 pRaw = texture2D(uCobbleDiff, uvCobble).rgb;

          float gLoaded = step(0.01, dot(gRaw, vec3(1.0)));
          float cLoaded = step(0.01, dot(cRaw, vec3(1.0)));
          float pLoaded = step(0.01, dot(pRaw, vec3(1.0)));

          float stonePattern = 0.78 + 0.22 * vnoise(vWorldPos.xz * 1.45);
          vec3 gTex = mix(vec3(0.32, 0.56, 0.24) * (0.88 + 0.22 * vnoise(vWorldPos.xz * 0.8)), gRaw, gLoaded);
          vec3 cTex = mix(vec3(0.46, 0.44, 0.40) * (0.85 + 0.25 * vnoise(vWorldPos.xz * 0.6)), cRaw, cLoaded);
          vec3 pTex = mix(vec3(0.44, 0.41, 0.37) * stonePattern, pRaw, pLoaded);

          vec3 gNor = texture2D(uGrassNor, uvGrass).rgb * 2.0 - 1.0;
          vec3 cNor = texture2D(uCliffNor, uvCliff).rgb * 2.0 - 1.0;
          vec3 pNor = texture2D(uCobbleNor, uvCobble).rgb * 2.0 - 1.0;

          // Genshin/BotW painterly sunlit emerald meadow variation
          float macroVar = vnoise(vWorldPos.xz * 0.045);
          vec3 lushGrass = mix(gTex * uGrassTint * 1.62, vec3(0.36, 0.70, 0.28) * (0.88 + 0.30 * gTex.g), 0.42);
          lushGrass *= mix(0.90, 1.16, macroVar);

          // Sunlit Hyrule/Liyue weathered limestone cliffs on steep slopes & high elevation
          float cliffMask = smoothstep(0.14, 0.36, slope + smoothstep(18.0, 34.0, vWorldPos.y) * 0.18);
          vec3 cliffCol = cTex * vec3(1.24, 1.20, 1.12) + vec3(0.14, 0.15, 0.14);

          // Ancient Sanctuary Plaza & Causeway Cobblestone Splatting + Golden Ley-Line Inlay!
          float plazaR = length(vWorldPos.xz - vec2(0.0, 2.0));
          float plazaMask = 1.0 - smoothstep(10.8, 13.6, plazaR);
          float roadMask = (1.0 - smoothstep(3.8, 5.4, abs(vWorldPos.x)))
                         * smoothstep(-34.0, -28.0, vWorldPos.z)
                         * smoothstep(24.0, 19.0, vWorldPos.z);
          float stoneMask = clamp(max(plazaMask, roadMask) * (1.0 - cliffMask), 0.0, 1.0);
          vec3 stoneCol = pTex * vec3(1.22, 1.17, 1.08);
          float leyRing = smoothstep(0.22, 0.0, abs(plazaR - 10.2)) + smoothstep(0.18, 0.0, abs(abs(vWorldPos.x) - 3.9)) * roadMask;
          stoneCol += vec3(0.45, 0.34, 0.12) * leyRing * 0.65;

          // Sandy-pebble wet lakebed & shoreline around eastern lake
          float shoreMask = 1.0 - smoothstep(-0.3, 0.85, vWorldPos.y);
          vec3 sandCol = mix(vec3(0.54, 0.50, 0.38), vec3(0.20, 0.42, 0.48), smoothstep(0.2, -1.8, vWorldPos.y));

          vec3 albedo = mix(lushGrass, cliffCol, cliffMask);
          albedo = mix(albedo, sandCol, shoreMask * 0.86);
          albedo = mix(albedo, stoneCol, stoneMask);

          // Blend surface detail normal for crisp PBR micro-relief
          vec3 detailN = mix(gNor, cNor, cliffMask);
          detailN = mix(detailN, pNor, stoneMask);
          vec3 perturbedN = normalize(N + vec3(detailN.x, 0.0, detailN.y) * 0.32);

          // Genshin/Zelda Stylized Sun + Luminous Sky Hemisphere Lighting
          float ndl = dot(perturbedN, normalize(uSunDir));
          float wrappedDiff = smoothstep(-0.28, 0.75, ndl);
          float toonLift = mix(wrappedDiff, smoothstep(0.08, 0.40, ndl), 0.25);

          vec3 hemiAmb = mix(vec3(0.28, 0.38, 0.46), uSkyCol * 0.72, clamp(N.y * 0.5 + 0.5, 0.0, 1.0));
          vec3 lit = albedo * (hemiAmb + uSunCol * toonLift * 1.15);

          // Aerial blue-azure atmospheric perspective on distant hills
          float dist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 1.75));
          vec3 finalCol = mix(lit, uFogCol, clamp(fogFactor, 0.0, 0.92));

          gl_FragColor = vec4(finalCol, 1.0);
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return { mesh, uniforms };
  }

  // 2. 18,000 GPU-Instanced Wind-Swaying Genshin/Zelda Anime Grass Blades + 900 Blooming Wildflowers
  function buildStylizedGrassField(scene, sunDir) {
    // 3-segment curved tapered blade geometry
    const bladeGeo = new THREE.BufferGeometry();
    const w0 = 0.075, w1 = 0.056, w2 = 0.028;
    const h1 = 0.28, h2 = 0.58, h3 = 0.92;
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
    bladeGeo.computeVertexNormals();

    const COUNT = 18000;
    const offsets = new Float32Array(COUNT * 3);
    const scales = new Float32Array(COUNT);
    const angles = new Float32Array(COUNT);
    const tints = new Float32Array(COUNT);

    let placed = 0;
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    let guard = 0;
    while (placed < COUNT && guard < COUNT * 4) {
      guard++;
      // Concentrate lush dense grass within 65m around the valley & hills
      const ang = rand() * Math.PI * 2;
      const rad = 11.5 + Math.pow(rand(), 0.72) * 58;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad - 2;

      // Keep marble plaza, central causeway, lake, and sheer cliffs clean
      if (Math.hypot(x, z - 2) < 12.6) continue;
      if (Math.abs(x) < 5.0 && z > -31 && z < 23) continue;
      const y = getTerrainHeight(x, z);
      if (y < 0.12 || y > 16.5) continue;
      if (getTerrainSlope(x, z) > 0.42) continue;

      offsets[placed * 3] = x;
      offsets[placed * 3 + 1] = y - 0.04;
      offsets[placed * 3 + 2] = z;
      scales[placed] = 0.62 + rand() * 0.78;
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
      uBaseCol: { value: new THREE.Color(0x1f5c34) },
      uMidCol:  { value: new THREE.Color(0x4ea83a) },
      uTipCol:  { value: new THREE.Color(0xbce654) },
      uFogCol:  { value: new THREE.Color(0x9ed4f0) },
      uFogDensity: { value: 0.0042 },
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

          float c = cos(aAngle);
          float s = sin(aAngle);
          vec3 p = position * aScale;
          vec3 rotP = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);

          // Rolling Genshin / BotW meadow wind wave sweeping diagonally across the valley!
          float wave = sin(aOffset.x * 0.14 + aOffset.z * 0.11 - uTime * 2.25)
                     + 0.45 * sin(aOffset.x * 0.31 - aOffset.z * 0.22 - uTime * 3.8 + aTint * 6.28);
          vWave = wave * 0.5 + 0.5;
          float bend = (vH * vH) * (0.28 + 0.22 * wave) * uWindStrength * aScale;
          rotP.x += bend * 0.85;
          rotP.z += bend * 0.52;
          rotP.y -= abs(bend) * 0.22;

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

          // Golden-green translucent sunlight shimmer on wind-swept waves
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float backlit = pow(max(0.0, dot(-viewDir, normalize(uSunDir))), 2.5);
          col += vec3(0.32, 0.36, 0.08) * (backlit * 0.55 + vWave * 0.24) * vH;
          col *= 0.88 + 0.26 * vTint;

          float dist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 1.85));
          col = mix(col, uFogCol, clamp(fogFactor, 0.0, 0.94));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    const grassMesh = new THREE.Mesh(instGeo, grassMat);
    grassMesh.frustumCulled = false;
    scene.add(grassMesh);

    // Scatter 850 colorful Mondstadt Wildflowers (Sweet Flowers, Windwheel Asters, Cecilias)
    const flowerGeo = new THREE.CircleGeometry(0.14, 5);
    const flowerMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const FLOWER_COUNT = 850;
    const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, FLOWER_COUNT);
    const dummy = new THREE.Object3D();
    const palette = [new THREE.Color(0xffe45e), new THREE.Color(0xffffff), new THREE.Color(0x7cd4ff), new THREE.Color(0xff94b8)];
    let fIdx = 0;
    for (let i = 0; i < FLOWER_COUNT * 2 && fIdx < FLOWER_COUNT; i++) {
      const ang = rand() * Math.PI * 2;
      const rad = 13.5 + rand() * 44;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad - 2;
      if (Math.abs(x) < 5.2 && z > -30 && z < 22) continue;
      const y = getTerrainHeight(x, z);
      if (y < 0.2 || y > 13.5 || getTerrainSlope(x, z) > 0.34) continue;
      dummy.position.set(x, y + 0.22 + rand() * 0.16, z);
      dummy.rotation.set(-Math.PI * 0.35 + (rand() - 0.5) * 0.4, rand() * Math.PI * 2, 0);
      dummy.scale.setScalar(0.75 + rand() * 0.7);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(fIdx, dummy.matrix);
      flowerInst.setColorAt(fIdx, palette[fIdx % palette.length]);
      fIdx++;
    }
    flowerInst.count = fIdx;
    flowerInst.instanceMatrix.needsUpdate = true;
    if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
    scene.add(flowerInst);

    return { grassMesh, grassUniforms, flowerInst };
  }

  // 3. Zelda BotW / Genshin Voronoi Turquoise Mountain Lake + Cascading Cliff Waterfall
  function buildAnimeWaterAndWaterfall(scene, sunDir) {
    const waterUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: sunDir.clone().normalize() },
      uDeepCol: { value: new THREE.Color(0x0b5d8a) },
      uShallowCol: { value: new THREE.Color(0x28c8d8) },
      uFoamCol: { value: new THREE.Color(0xeefcff) },
      uFogCol: { value: new THREE.Color(0x9ed4f0) },
      uFogDensity: { value: 0.0042 },
    };

    const waterMat = new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: true,
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.z += sin(p.x * 0.65 + uTime * 1.9) * 0.06 + cos(p.y * 0.55 - uTime * 1.4) * 0.05;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uDeepCol;
        uniform vec3 uShallowCol;
        uniform vec3 uFoamCol;
        uniform vec3 uFogCol;
        uniform float uFogDensity;

        varying vec3 vWorldPos;
        varying vec2 vUv;

        vec2 hash22(vec2 p) {
          p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
          return fract(sin(p) * 43758.5453);
        }

        // Voronoi cell caustics (Zelda Wind Waker / BotW / Genshin signature water!)
        float voronoi(vec2 x) {
          vec2 n = floor(x);
          vec2 f = fract(x);
          float md = 8.0;
          for (int j = -1; j <= 1; j++) {
            for (int i = -1; i <= 1; i++) {
              vec2 g = vec2(float(i), float(j));
              vec2 o = hash22(n + g);
              o = 0.5 + 0.45 * sin(uTime * 1.35 + 6.2831 * o);
              vec2 r = g + o - f;
              md = min(md, dot(r, r));
            }
          }
          return sqrt(md);
        }

        void main() {
          vec2 uvW = vWorldPos.xz * 0.34;
          float v1 = voronoi(uvW + vec2(uTime * 0.14, -uTime * 0.09));
          float v2 = voronoi(uvW * 1.65 - vec2(uTime * 0.11, uTime * 0.13));
          float caustic = smoothstep(0.42, 0.72, v1) * 0.55 + smoothstep(0.46, 0.76, v2) * 0.45;

          float radial = length((vUv - 0.5) * 2.0);
          vec3 col = mix(uDeepCol, uShallowCol, smoothstep(0.25, 0.92, radial));
          col = mix(col, uFoamCol, caustic * 0.42);

          // Crisp anime shoreline foam ripple rings
          float edgeBand = smoothstep(0.76, 0.96, radial);
          float ripple = smoothstep(0.55, 0.85, sin(radial * 26.0 - uTime * 3.2) * 0.5 + 0.5);
          col = mix(col, uFoamCol, edgeBand * ripple * 0.78);

          // Sun specular sparkle on ripples
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 N = normalize(vec3(sin(uvW.x * 5.0 + uTime * 2.4) * 0.07, 1.0, cos(uvW.y * 5.0 - uTime * 2.1) * 0.07));
          float spec = pow(max(0.0, dot(reflect(-normalize(uSunDir), N), V)), 64.0);
          col += vec3(1.0, 0.96, 0.84) * spec * 1.25;

          float dist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 1.85));
          col = mix(col, uFogCol, clamp(fogFactor, 0.0, 0.94));

          gl_FragColor = vec4(col, 0.88);
        }
      `,
    });

    const lakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(36, 48, 36, 36), waterMat);
    lakeMesh.rotation.x = -Math.PI / 2;
    lakeMesh.position.set(31, -0.32, -2);
    scene.add(lakeMesh);

    // Cascading Anime Cliff Waterfall pouring down the NE massif into the lake!
    const wfUniforms = { uTime: { value: 0 } };
    const wfMat = new THREE.ShaderMaterial({
      uniforms: wfUniforms,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float streak1 = sin(vUv.x * 24.0 + sin(vUv.y * 10.0 + uTime * 4.5)) * 0.5 + 0.5;
          float streak2 = sin(vUv.x * 46.0 - uTime * 2.0 + vUv.y * 18.0 + uTime * 7.0) * 0.5 + 0.5;
          float flow = smoothstep(0.28, 0.88, streak1 * 0.6 + streak2 * 0.4);
          float edgeFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
          float splashBot = smoothstep(0.22, 0.0, vUv.y);
          float crestTop  = smoothstep(0.86, 1.0, vUv.y);
          vec3 col = mix(vec3(0.24, 0.82, 0.96), vec3(0.94, 0.99, 1.0), clamp(flow * 0.72 + splashBot * 0.85 + crestTop * 0.7, 0.0, 1.0));
          float alpha = edgeFade * (0.58 + 0.36 * flow + splashBot * 0.25);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `,
    });
    const waterfallMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 17.5, 8, 16), wfMat);
    waterfallMesh.position.set(34.5, 7.6, -22.5);
    waterfallMesh.rotation.y = -0.32;
    waterfallMesh.rotation.x = 0.14;
    scene.add(waterfallMesh);

    return { lakeMesh, uniforms: waterUniforms, wfUniforms };
  }

  // 4. Painterly Makoto Shinkai / Genshin Cumulus Clouds + Smooth Atmospheric Alpine Silhouette Ring
  function createPainterlyCloudTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    const puffs = [
      [140, 168, 72, 48], [210, 138, 92, 68], [285, 130, 88, 66],
      [355, 160, 74, 52], [250, 165, 128, 54], [185, 118, 62, 52],
      [318, 122, 66, 52], [252, 102, 74, 58],
    ];
    // Soft sky-blue cloud shadow base
    puffs.forEach(([x, y, rx, ry]) => {
      const g = ctx.createRadialGradient(x, y + 10, rx * 0.1, x, y + 10, rx);
      g.addColorStop(0, 'rgba(186, 214, 240, 0.72)');
      g.addColorStop(0.65, 'rgba(164, 198, 232, 0.34)');
      g.addColorStop(1, 'rgba(164, 198, 232, 0)');
      ctx.fillStyle = g;
      ctx.save();
      ctx.translate(x, y + 10);
      ctx.scale(1, ry / rx);
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    // Creamy sunlit anime cumulus crown puffs
    puffs.forEach(([x, y, rx, ry]) => {
      const g = ctx.createRadialGradient(x - rx * 0.12, y - ry * 0.25, rx * 0.08, x, y, rx * 0.92);
      g.addColorStop(0, 'rgba(255, 253, 246, 0.95)');
      g.addColorStop(0.55, 'rgba(244, 249, 255, 0.75)');
      g.addColorStop(1, 'rgba(240, 246, 255, 0)');
      ctx.fillStyle = g;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      ctx.beginPath();
      ctx.arc(0, 0, rx * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function buildSkyAtmosphereAndIslands(scene) {
    const cloudTex = createPainterlyCloudTexture();
    const clouds = [];
    const cloudGroup = new THREE.Group();
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + (i % 2) * 0.14;
      const dist = 108 + (i % 3) * 24;
      const h = 30 + (i % 4) * 9;
      const mat = new THREE.SpriteMaterial({
        map: cloudTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(Math.cos(ang) * dist, h, Math.sin(ang) * dist);
      const w = 52 + (i % 3) * 20;
      sp.scale.set(w, w * 0.48, 1);
      cloudGroup.add(sp);
      clouds.push({ sp, ang, dist, h, speed: 0.007 + (i % 3) * 0.003 });
    }
    scene.add(cloudGroup);

    // Smooth Layered Distant Alpine Mountain Silhouette Ring (NO geometric cones!)
    const ringGeo = new THREE.CylinderGeometry(138, 146, 56, 96, 6, true);
    const rPos = ringGeo.attributes.position;
    for (let i = 0; i < rPos.count; i++) {
      const vx = rPos.getX(i);
      const vy = rPos.getY(i);
      const vz = rPos.getZ(i);
      if (vy > -20) {
        const ang = Math.atan2(vz, vx);
        const ridge =
          Math.sin(ang * 5.0 + 0.8) * 11 +
          Math.sin(ang * 11.0 - 1.4) * 6.5 +
          Math.cos(ang * 19.0 + 2.2) * 3.8 +
          Math.sin(ang * 31.0) * 1.8;
        const hNorm = (vy + 28) / 56;
        rPos.setY(i, vy + ridge * hNorm);
      }
    }
    ringGeo.computeVertexNormals();
    const mountainRingMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTopCol: { value: new THREE.Color(0x6d98c4) },
        uBotCol: { value: new THREE.Color(0xb2dcf2) },
      },
      vertexShader: `
        varying float vH;
        void main() {
          vH = clamp((position.y + 18.0) / 54.0, 0.0, 1.0);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopCol;
        uniform vec3 uBotCol;
        varying float vH;
        void main() {
          vec3 col = mix(uBotCol, uTopCol, smoothstep(0.08, 0.85, vH));
          float alpha = smoothstep(0.0, 0.14, vH) * 0.84;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const mountainRing = new THREE.Mesh(ringGeo, mountainRingMat);
    mountainRing.position.y = 14;
    scene.add(mountainRing);

    return { clouds, celestia: null, mountainRingMat };
  }

  // 5. Luminous 4-Band Ghibli / BotW / Genshin Stylized Foliage Shader + Organic Gnarled Tree Trunk
  const GHIBLI_PALETTES = {
    emerald: [0x9cf05a, 0x56be4c, 0x328a58, 0x24624c],
    golden:  [0xffe872, 0xf2b03e, 0xc8742c, 0x8a4822],
    sakura:  [0xffe0ee, 0xffa6ca, 0xdc78a4, 0x9c527a],
  };

  function createGhibliFoliageMaterial(paletteKey, sunDir, sharedTimeUniform) {
    const pal = GHIBLI_PALETTES[paletteKey] || GHIBLI_PALETTES.emerald;
    return new THREE.ShaderMaterial({
      uniforms: {
        uColorMap: { value: pal.map((h) => new THREE.Color(h)) },
        uSunDir: { value: sunDir.clone().normalize() },
        uTime: sharedTimeUniform,
        uFogCol: { value: new THREE.Color(0x9ed4f0) },
        uFogDensity: { value: 0.0042 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec3 p = position;
          vec4 wp0 = modelMatrix * vec4(p, 1.0);
          float sway = sin(uTime * 1.85 + wp0.x * 0.35 + wp0.z * 0.28) * 0.065;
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
          // Painterly sunlit leaf-dapple brushstroke texture (soft Ghibli / Genshin look!)
          float dapple = vnoise(vWorldPos.xz * 2.1 + vWorldPos.y * 1.4) * 0.34 - 0.14;
          float b = dot(N, normalize(uSunDir)) + dapple;

          vec3 col = uColorMap[3];
          col = mix(col, uColorMap[2], smoothstep(-0.34, -0.02, b));
          col = mix(col, uColorMap[1], smoothstep(0.04, 0.36, b));
          col = mix(col, uColorMap[0], smoothstep(0.42, 0.72, b));

          // Soft luminous sunlight translucency & sky bounce fill
          vec3 V = normalize(cameraPosition - vWorldPos);
          float rim = pow(1.0 - max(0.0, dot(N, V)), 2.6) * smoothstep(-0.2, 0.55, b);
          float backlit = pow(max(0.0, dot(-V, normalize(uSunDir))), 2.2) * 0.22;
          col += uColorMap[0] * (rim * 0.42 + backlit);
          col += vec3(0.06, 0.11, 0.16) * (1.0 - smoothstep(-0.2, 0.4, N.y));

          float dist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 1.75));
          col = mix(col, uFogCol, clamp(fogFactor, 0.0, 0.92));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }

  function createOrganicBarkMaterial() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#4e3929';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
      const x = (i * 29) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(32,20,12,0.45)' : 'rgba(112,86,62,0.32)';
      ctx.fillRect(x, 0, 3 + (i % 5), 256);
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
      new THREE.Vector3(0.18, trunkHeight * 0.34, 0.1),
      new THREE.Vector3(-0.12, trunkHeight * 0.72, -0.08),
      new THREE.Vector3(0.04, trunkHeight, 0.02),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.42, 8, false), sharedBarkMat);
    // Taper trunk smoothly from flared base to crown
    const tp = trunk.geometry.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const y = tp.getY(i);
      const t = Math.max(0, Math.min(1, y / trunkHeight));
      const scaleXZ = 1.48 - t * 0.88;
      tp.setX(i, tp.getX(i) * scaleXZ);
      tp.setZ(i, tp.getZ(i) * scaleXZ);
    }
    trunk.geometry.computeVertexNormals();
    g.add(trunk);

    // 3 spreading upper boughs supporting the Ghibli foliage clusters
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, trunkHeight * 0.68, 0),
        new THREE.Vector3(Math.cos(a) * 1.15, trunkHeight * 0.9, Math.sin(a) * 1.15),
        new THREE.Vector3(Math.cos(a) * 2.05, trunkHeight * 1.06, Math.sin(a) * 2.05),
      ]);
      const bough = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 6, 0.16, 6, false), sharedBarkMat);
      g.add(bough);
    }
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
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float spiral1 = sin(vUv.x * 18.85 - vUv.y * 16.0 - uTime * 3.8);
          float spiral2 = sin(vUv.x * 12.56 + vUv.y * 12.0 - uTime * 2.6);
          float band = smoothstep(0.55, 0.95, spiral1) + smoothstep(0.68, 0.96, spiral2) * 0.65;
          float vFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          vec3 col = mix(vec3(0.08, 0.96, 0.68), vec3(0.55, 1.0, 0.92), vUv.y);
          gl_FragColor = vec4(col * 1.5, clamp(band * vFade * 0.85, 0.0, 0.92));
        }
      `,
    });
    const spiralCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 2.1, 14.5, 24, 1, true), helixMat);
    spiralCyl.position.y = 7.4;
    auraGroup.add(spiralCyl);

    const sealRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.3, 36),
      new THREE.MeshBasicMaterial({
        color: 0x3effbe,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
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
    getTerrainSlope,
    buildTerrain,
    buildStylizedGrassField,
    buildAnimeWaterAndWaterfall,
    buildSkyAtmosphereAndIslands,
    createGhibliFoliageMaterial,
    buildOrganicTreeTrunk,
    attachZonaiShrineAura,
  };
})();
