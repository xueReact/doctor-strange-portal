// Procedural AAA PBR Texture, Volumetric Sky, Animated Water & Lighting Kit
(function () {
  function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function makeRepeatTex(canvas, rx = 1, ry = 1, isColor = true) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.anisotropy = 4;
    if (isColor) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // 1) Procedural Carved Stone Flagstone Tiles (Albedo + Bump + Roughness)
  function createFlagstoneTextures(rx = 10, ry = 10) {
    const size = 512;
    const rand = seededRandom(701);
    const cCol = document.createElement('canvas');
    const cBmp = document.createElement('canvas');
    const cRgh = document.createElement('canvas');
    cCol.width = cBmp.width = cRgh.width = size;
    cCol.height = cBmp.height = cRgh.height = size;
    const ctxC = cCol.getContext('2d');
    const ctxB = cBmp.getContext('2d');
    const ctxR = cRgh.getContext('2d');

    // Deep mortar base
    ctxC.fillStyle = '#1b171b';
    ctxC.fillRect(0, 0, size, size);
    ctxB.fillStyle = '#181818';
    ctxB.fillRect(0, 0, size, size);
    ctxR.fillStyle = '#e5e5e5';
    ctxR.fillRect(0, 0, size, size);

    const rows = 8;
    const rowH = size / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 4;
      const offset = (r % 2) * (size / (cols * 2));
      for (let c = -1; c <= cols; c++) {
        const w = size / cols;
        const x = c * w + offset;
        const y = r * rowH;
        const shade = 48 + Math.floor(rand() * 28);
        const warm = Math.floor(rand() * 14);
        ctxC.fillStyle = `rgb(${shade + warm}, ${shade + 4}, ${shade + 8})`;
        ctxC.fillRect(x + 3, y + 3, w - 6, rowH - 6);

        // Subtle stone weathering speckles
        for (let k = 0; k < 24; k++) {
          const sx = x + 4 + rand() * (w - 8);
          const sy = y + 4 + rand() * (rowH - 8);
          ctxC.fillStyle = rand() > 0.5 ? 'rgba(255,235,210,0.06)' : 'rgba(0,0,0,0.14)';
          ctxC.fillRect(sx, sy, 3 + rand() * 8, 2 + rand() * 5);
        }

        const bVal = 175 + Math.floor(rand() * 50);
        ctxB.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
        ctxB.fillRect(x + 4, y + 4, w - 8, rowH - 8);

        // Slight damp rain sheen variation on stones
        const rVal = 110 + Math.floor(rand() * 95);
        ctxR.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
        ctxR.fillRect(x + 4, y + 4, w - 8, rowH - 8);
      }
    }

    return {
      map: makeRepeatTex(cCol, rx, ry, true),
      bumpMap: makeRepeatTex(cBmp, rx, ry, false),
      roughnessMap: makeRepeatTex(cRgh, rx, ry, false),
    };
  }

  // 2) Procedural Wet Rain-Slicked Cyberpunk Asphalt (Puddle Roughness + Dark Road Albedo)
  function createWetAsphaltTextures(rx = 14, ry = 14) {
    const size = 512;
    const rand = seededRandom(2099);
    const cCol = document.createElement('canvas');
    const cRgh = document.createElement('canvas');
    cCol.width = cRgh.width = size;
    cCol.height = cRgh.height = size;
    const ctxC = cCol.getContext('2d');
    const ctxR = cRgh.getContext('2d');

    ctxC.fillStyle = '#0d0f18';
    ctxC.fillRect(0, 0, size, size);
    ctxR.fillStyle = '#c8c8c8'; // rough dry asphalt base
    ctxR.fillRect(0, 0, size, size);

    // Asphalt grain
    for (let i = 0; i < 4500; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const g = 12 + Math.floor(rand() * 24);
      ctxC.fillStyle = `rgb(${g},${g + 2},${g + 8})`;
      ctxC.fillRect(x, y, 2, 2);
    }

    // Mirror-smooth rain puddles (very low roughness = dark pixels in roughnessMap!)
    for (let p = 0; p < 18; p++) {
      const px = rand() * size;
      const py = rand() * size;
      const pr = 28 + rand() * 75;
      const grad = ctxR.createRadialGradient(px, py, pr * 0.15, px, py, pr);
      grad.addColorStop(0, 'rgba(18,18,18,0.95)');
      grad.addColorStop(0.7, 'rgba(42,42,42,0.75)');
      grad.addColorStop(1, 'rgba(200,200,200,0)');
      ctxR.fillStyle = grad;
      ctxR.beginPath();
      ctxR.arc(px, py, pr, 0, Math.PI * 2);
      ctxR.fill();
    }

    return {
      map: makeRepeatTex(cCol, rx, ry, true),
      roughnessMap: makeRepeatTex(cRgh, rx, ry, false),
    };
  }

  // 3) Procedural Skyscraper Lit-Window Facade (Albedo + Emissive Window Grid!)
  function createSkyscraperWindowTextures(seed = 10, accentHue = '#00f0ff') {
    const w = 256, h = 512;
    const rand = seededRandom(seed);
    const cCol = document.createElement('canvas');
    const cEmi = document.createElement('canvas');
    cCol.width = cEmi.width = w;
    cCol.height = cEmi.height = h;
    const ctxC = cCol.getContext('2d');
    const ctxE = cEmi.getContext('2d');

    ctxC.fillStyle = '#0e111d';
    ctxC.fillRect(0, 0, w, h);
    ctxE.fillStyle = '#000000';
    ctxE.fillRect(0, 0, w, h);

    // Structural metallic mullions
    ctxC.fillStyle = '#181e30';
    for (let x = 0; x < w; x += 32) ctxC.fillRect(x, 0, 4, h);
    for (let y = 0; y < h; y += 24) ctxC.fillRect(0, y, w, 4);

    const palette = [accentHue, '#ff3ca8', '#ffd27d', '#8ef4ff', '#d8f9ff'];
    for (let y = 6; y < h - 8; y += 16) {
      const floorLit = rand() > 0.25;
      for (let x = 6; x < w - 8; x += 16) {
        if (floorLit && rand() > 0.42) {
          const col = palette[Math.floor(rand() * palette.length)];
          const alpha = 0.45 + rand() * 0.55;
          ctxC.fillStyle = col;
          ctxC.globalAlpha = alpha;
          ctxC.fillRect(x, y, 10, 9);

          ctxE.fillStyle = col;
          ctxE.globalAlpha = alpha;
          ctxE.fillRect(x, y, 10, 9);
        } else {
          ctxC.globalAlpha = 1;
          ctxC.fillStyle = '#14192b';
          ctxC.fillRect(x, y, 10, 9);
        }
      }
    }
    ctxC.globalAlpha = 1;
    ctxE.globalAlpha = 1;

    return {
      map: makeRepeatTex(cCol, 1, 2, true),
      emissiveMap: makeRepeatTex(cEmi, 1, 2, true),
    };
  }

  // 4) Procedural Stratified Martian Red Canyon Rock + Rippled Sand
  function createMarsRockTextures(rx = 8, ry = 8) {
    const size = 512;
    const rand = seededRandom(4040);
    const cCol = document.createElement('canvas');
    const cBmp = document.createElement('canvas');
    cCol.width = cBmp.width = size;
    cCol.height = cBmp.height = size;
    const ctxC = cCol.getContext('2d');
    const ctxB = cBmp.getContext('2d');

    for (let y = 0; y < size; y++) {
      const wave = Math.sin(y * 0.08) * 14 + Math.sin(y * 0.23) * 8;
      const r = Math.min(255, Math.max(85, Math.round(158 + wave + (rand() - 0.5) * 10)));
      const g = Math.min(200, Math.max(35, Math.round(68 + wave * 0.55)));
      const b = Math.min(140, Math.max(20, Math.round(38 + wave * 0.3)));
      ctxC.fillStyle = `rgb(${r},${g},${b})`;
      ctxC.fillRect(0, y, size, 1);

      const bv = Math.min(255, Math.max(0, Math.round(128 + wave * 3.5)));
      ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
      ctxB.fillRect(0, y, size, 1);
    }

    // Wind-blown sand speckles & craters
    for (let i = 0; i < 1800; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctxC.fillStyle = rand() > 0.5 ? 'rgba(255,175,120,0.08)' : 'rgba(60,15,5,0.12)';
      ctxC.fillRect(x, y, 4 + rand() * 14, 1 + rand() * 2);
    }

    return {
      map: makeRepeatTex(cCol, rx, ry, true),
      bumpMap: makeRepeatTex(cBmp, rx, ry, false),
    };
  }

  // 5) Procedural Sculpted Snowdrift Sparkle Bump & Albedo
  function createSnowTextures(rx = 14, ry = 14) {
    const size = 512;
    const rand = seededRandom(3030);
    const cCol = document.createElement('canvas');
    const cBmp = document.createElement('canvas');
    cCol.width = cBmp.width = size;
    cCol.height = cBmp.height = size;
    const ctxC = cCol.getContext('2d');
    const ctxB = cBmp.getContext('2d');

    ctxC.fillStyle = '#ddeeff';
    ctxC.fillRect(0, 0, size, size);
    ctxB.fillStyle = '#808080';
    ctxB.fillRect(0, 0, size, size);

    // Wind-carved snowdrift waves
    for (let y = 0; y < size; y += 2) {
      const v = Math.sin(y * 0.045) * 18 + Math.cos(y * 0.12) * 8;
      const c = Math.round(225 + v * 0.45);
      ctxC.fillStyle = `rgb(${c - 8},${c},${Math.min(255, c + 12)})`;
      ctxC.fillRect(0, y, size, 2);

      const bv = Math.round(128 + v * 2.5);
      ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
      ctxB.fillRect(0, y, size, 2);
    }

    // Fine crystalline ice sparkles
    for (let i = 0; i < 2400; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctxB.fillStyle = rand() > 0.5 ? '#ffffff' : '#555555';
      ctxB.fillRect(x, y, 2, 2);
    }

    return {
      map: makeRepeatTex(cCol, rx, ry, true),
      bumpMap: makeRepeatTex(cBmp, rx, ry, false),
    };
  }

  // 6) Procedural AAA Atmospheric Scattering + Sun/Moon + Animated Volumetric Clouds/Nebula Sky Dome!
  function createAtmosphericSky(opts) {
    const {
      zenith = 0x0d1530,
      horizon = 0x5c3645,
      ground = 0x160e18,
      sunColor = 0xffb36b,
      sunDir = new THREE.Vector3(0.3, 0.22, -0.92).normalize(),
      sunSize = 0.035,
      cloudColor = 0xffcfa3,
      cloudOpacity = 0.35,
      nebulaMode = 0.0,
      starsOpacity = 0.5,
    } = opts;

    const uniforms = {
      uTime: { value: 0 },
      uZenith: { value: new THREE.Color(zenith) },
      uHorizon: { value: new THREE.Color(horizon) },
      uGround: { value: new THREE.Color(ground) },
      uSunCol: { value: new THREE.Color(sunColor) },
      uSunDir: { value: sunDir.clone().normalize() },
      uSunSize: { value: sunSize },
      uCloudCol: { value: new THREE.Color(cloudColor) },
      uCloudOpacity: { value: cloudOpacity },
      uNebula: { value: nebulaMode },
      uStars: { value: starsOpacity },
    };

    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        uniform vec3 uSunCol;
        uniform vec3 uSunDir;
        uniform float uSunSize;
        uniform vec3 uCloudCol;
        uniform float uCloudOpacity;
        uniform float uNebula;
        uniform float uStars;
        varying vec3 vDir;

        float hash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.54;
          mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
          for (int i = 0; i < 3; i++) {
            v += a * noise(p);
            p = m * p * 2.05;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;

          // Rayleigh-like atmospheric gradient
          vec3 col = mix(uGround, uHorizon, smoothstep(-0.22, 0.06, h));
          col = mix(col, uZenith, pow(clamp(h, 0.0, 1.0), 0.58));

          // Mie forward-scattering solar/lunar aureole + crisp solar disc
          float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
          float mieHalo = pow(sunDot, 7.0) * 0.42 + pow(sunDot, 48.0) * 0.65;
          float sunDisc = smoothstep(1.0 - uSunSize * 0.14, 1.0 - uSunSize * 0.03, sunDot);
          col += uSunCol * (mieHalo + sunDisc * 2.4);

          // Procedural volumetric clouds or cosmic nebula ribbons
          if (h > -0.05 && (uCloudOpacity > 0.01 || uNebula > 0.01)) {
            vec2 skyUv = d.xz / (max(h, 0.04) + 0.28);
            float c1 = fbm(skyUv * 1.15 + vec2(uTime * 0.018, -uTime * 0.01));
            float c2 = fbm(skyUv * 2.4 - vec2(uTime * 0.025, uTime * 0.012));
            float cloudMask = smoothstep(0.42, 0.82, c1 * 0.65 + c2 * 0.35) * smoothstep(-0.02, 0.22, h);

            if (uNebula > 0.5) {
              vec3 nebA = vec3(0.32, 0.12, 0.72);
              vec3 nebB = vec3(0.06, 0.68, 0.82);
              vec3 nebC = vec3(0.95, 0.48, 0.22);
              vec3 nebCol = mix(nebA, nebB, c2);
              nebCol = mix(nebCol, nebC, smoothstep(0.62, 0.9, c1));
              col += nebCol * cloudMask * 0.62;
            } else {
              // Sunlit cloud rims
              vec3 litCloud = mix(uCloudCol * 0.55, uCloudCol * 1.35 + uSunCol * 0.5, pow(sunDot, 2.0));
              col = mix(col, litCloud, cloudMask * uCloudOpacity);
            }
          }

          // Twinkling crisp starfield in upper sky
          if (uStars > 0.01 && h > 0.02) {
            vec2 sUv = floor((d.xz / (h + 0.45)) * 180.0);
            float st = hash(sUv);
            if (st > 0.992) {
              float tw = 0.6 + 0.4 * sin(uTime * 3.5 + st * 900.0);
              col += vec3(0.9, 0.95, 1.0) * tw * uStars * smoothstep(0.02, 0.28, h);
            }
          }

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }
      `,
    });

    const mesh = new THREE.Mesh(new THREE.SphereGeometry(148, 28, 16), mat);
    return { mesh, uniforms };
  }

  // 7) Procedural Animated Reflective Water Shader (ripples + Fresnel sky reflection + specular shimmer!)
  function createWaterSurface(width, depth, deepCol, skyReflectCol, sunDir) {
    const safeSunDir = sunDir ? sunDir.clone().normalize() : new THREE.Vector3(0.32, 0.42, -0.85).normalize();
    const uniforms = {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(deepCol) },
      uSky: { value: new THREE.Color(skyReflectCol) },
      uSunDir: { value: safeSunDir },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.z += sin(p.x * 1.3 + uTime * 1.8) * 0.03 + cos(p.y * 1.7 - uTime * 1.4) * 0.025;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uDeep;
        uniform vec3 uSky;
        uniform vec3 uSunDir;
        varying vec3 vWorldPos;
        varying vec2 vUv;

        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          // Analytic micro-ripple normal
          float nx = cos(vWorldPos.x * 2.4 + uTime * 2.0) * 0.055 + sin(vWorldPos.z * 3.6 - uTime * 1.7) * 0.04;
          float nz = sin(vWorldPos.z * 2.8 + uTime * 1.6) * 0.055 + cos(vWorldPos.x * 3.1 + uTime * 2.2) * 0.04;
          vec3 N = normalize(vec3(nx, 1.0, nz));

          float fresnel = pow(1.0 - max(dot(viewDir, N), 0.0), 3.2);
          vec3 H = normalize(normalize(uSunDir) + viewDir);
          float spec = pow(max(dot(N, H), 0.0), 96.0) * 1.45;

          vec3 col = mix(uDeep, uSky, clamp(0.18 + fresnel * 0.78, 0.0, 1.0)) + vec3(1.0, 0.9, 0.75) * spec;
          gl_FragColor = vec4(col, 0.92);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }
      `,
    });

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth, 48, 32), mat);
    mesh.rotation.x = -Math.PI / 2;
    return { mesh, uniforms };
  }

  // 8) Volumetric God-Ray Sunbeam Shaft
  function createGodRayShaft(color = 0xffcf88, radiusTop = 1.6, radiusBot = 6.5, height = 28, opacity = 0.11) {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          float edgeSoft = pow(abs(dot(vNormalV, vViewDir)), 1.6);
          float vFade = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.7, 1.0, vUv.y));
          gl_FragColor = vec4(uColor, edgeSoft * vFade * uOpacity);
        }
      `,
    });
    return new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBot, height, 20, 1, true), mat);
  }

  // 9) Animated Holographic Scanline Billboard Material (for Cyberpunk AAA cityscape!)
  function createHoloBillboardMaterial(colorHex, accentHex, seed = 1) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(5, 8, 22, 0.78)';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 244, 116);

    // Cyber geometric emblem + neon stripes
    ctx.fillStyle = accentHex;
    ctx.fillRect(20, 22, 54, 84);
    ctx.fillStyle = colorHex;
    ctx.font = 'bold 28px "Microsoft YaHei", sans-serif';
    const labels = ['NEO-99', 'CYBER', '未来城', 'SYNDIC', '光年域', 'NEXUS'];
    ctx.fillText(labels[seed % labels.length], 90, 58);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(90, 74, 130, 6);
    ctx.fillStyle = accentHex;
    ctx.fillRect(90, 88, 92, 6);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  }

  // 10) Generate Fast Procedural PMREM HDR Environment Reflection Map for Realistic Metallic & Wet PBR!
  function buildSceneEnvMap(renderer, topHex, midHex, botHex) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    const sky = createAtmosphericSky({
      zenith: topHex,
      horizon: midHex,
      ground: botHex,
      sunColor: midHex,
      cloudOpacity: 0.15,
      starsOpacity: 0,
    });
    envScene.add(sky.mesh);
    const rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt.texture;
  }

  // 11) AAA Volumetric Drifting Ground Mist Shader (Unreal Engine style atmospheric low-fog layer!)
  function createGroundMistLayer(colorHex = 0xffcfa0, size = 86, opacity = 0.24) {
    const uniforms = {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    };
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float rad = length(p);
          if (rad > 1.0) discard;
          float n1 = sin(p.x * 5.2 + uTime * 0.28) * cos(p.y * 4.6 - uTime * 0.22);
          float n2 = sin((p.x + p.y) * 8.4 - uTime * 0.42) * cos((p.x - p.y) * 7.2 + uTime * 0.31);
          float wisps = clamp(0.45 + 0.35 * n1 + 0.25 * n2, 0.0, 1.0);
          float edge = (1.0 - smoothstep(0.35, 1.0, rad));
          float alpha = wisps * edge * uOpacity;
          gl_FragColor = vec4(uColor * (0.9 + 0.3 * wisps), alpha);
        }
      `,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.38;
    return { mesh, uniforms };
  }

  // 12) AAA Scorched Basalt + Glowing Magma Fissure Floor PBR Maps (for Red King Earth Showdown!)
  function createMagmaCrackedFloorTextures(rx = 10, ry = 10) {
    const size = 512;
    const rand = seededRandom(777);
    const cCol = document.createElement('canvas');
    const cEmi = document.createElement('canvas');
    const cBmp = document.createElement('canvas');
    cCol.width = cEmi.width = cBmp.width = size;
    cCol.height = cEmi.height = cBmp.height = size;
    const ctxC = cCol.getContext('2d');
    const ctxE = cEmi.getContext('2d');
    const ctxB = cBmp.getContext('2d');

    ctxC.fillStyle = '#1b1619';
    ctxC.fillRect(0, 0, size, size);
    ctxE.fillStyle = '#000000';
    ctxE.fillRect(0, 0, size, size);
    ctxB.fillStyle = '#a0a0a0';
    ctxB.fillRect(0, 0, size, size);

    // Scorched rock grain
    for (let i = 0; i < 2400; i++) {
      const g = 18 + Math.floor(rand() * 28);
      ctxC.fillStyle = `rgb(${g + 4},${g},${g + 2})`;
      ctxC.fillRect(rand() * size, rand() * size, 3 + rand() * 5, 2 + rand() * 4);
    }

    // Glowing jagged volcanic magma fissures
    for (let k = 0; k < 14; k++) {
      let x = rand() * size;
      let y = rand() * size;
      let ang = rand() * Math.PI * 2;
      ctxE.strokeStyle = k % 3 === 0 ? '#ffaa28' : '#ff3d10';
      ctxE.shadowColor = '#ff3800';
      ctxE.shadowBlur = 10;
      ctxE.lineWidth = 2.5 + rand() * 2.5;
      ctxB.strokeStyle = '#141414';
      ctxB.lineWidth = 6;
      ctxE.beginPath();
      ctxB.beginPath();
      ctxE.moveTo(x, y);
      ctxB.moveTo(x, y);
      for (let s = 0; s < 8; s++) {
        ang += (rand() - 0.5) * 1.1;
        x += Math.cos(ang) * (24 + rand() * 34);
        y += Math.sin(ang) * (24 + rand() * 34);
        ctxE.lineTo(x, y);
        ctxB.lineTo(x, y);
      }
      ctxE.stroke();
      ctxB.stroke();
    }

    return {
      map: makeRepeatTex(cCol, rx, ry, true),
      emissiveMap: makeRepeatTex(cEmi, rx, ry, true),
      bumpMap: makeRepeatTex(cBmp, rx, ry, false),
    };
  }

  // 13) Ornate Etched Celestial / Arcane Halo Ring Mesh (floating sky landmark for AAA vistas!)
  function createCelestialRingMesh(innerR, outerR, colorHex = '#ffbe48', glowHex = '#ff6a00') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    const mid = 256;
    ctx.strokeStyle = colorHex;
    ctx.shadowColor = glowHex;
    ctx.shadowBlur = 14;
    [238, 224, 188, 174].forEach((r, i) => {
      ctx.lineWidth = i % 2 === 0 ? 4 : 2;
      ctx.beginPath();
      ctx.arc(mid, mid, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      ctx.lineWidth = i % 4 === 0 ? 3.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(mid + Math.cos(a) * 188, mid + Math.sin(a) * 188);
      ctx.lineTo(mid + Math.cos(a) * 224, mid + Math.sin(a) * 224);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    return new THREE.Mesh(new THREE.RingGeometry(innerR, outerR, 64), mat);
  }

  // 14) Shared Studio GLTF + Draco + Real 360° Photographic HDRI Loader!
  let _sharedGLTF = null;
  let _sharedRGBE = null;
  let _sharedPMREM = null;

  function getGLTFLoader() {
    if (!_sharedGLTF && window.THREE && THREE.GLTFLoader) {
      _sharedGLTF = new THREE.GLTFLoader();
      if (THREE.DRACOLoader) {
        const draco = new THREE.DRACOLoader();
        draco.setDecoderPath('assets/draco/');
        _sharedGLTF.setDRACOLoader(draco);
      }
      if (window.MeshoptDecoder && typeof _sharedGLTF.setMeshoptDecoder === 'function') {
        _sharedGLTF.setMeshoptDecoder(window.MeshoptDecoder);
      }
    }
    return _sharedGLTF;
  }

  // Progressively upgrades a world with a real 360° photographic HDRI sky + physically-based IBL reflections!
  function applyRealHDRI(renderer, scene, hdrPath, opts = {}) {
    const { setBackground = true, hideMesh = null, delayMs = 0 } = opts;
    if (!renderer || !window.THREE || !THREE.RGBELoader) return;
    if (!_sharedRGBE) {
      _sharedRGBE = new THREE.RGBELoader();
      _sharedRGBE.setDataType(THREE.HalfFloatType);
    }
    if (!_sharedPMREM) {
      _sharedPMREM = new THREE.PMREMGenerator(renderer);
      _sharedPMREM.compileEquirectangularShader();
    }
    const run = () => {
      _sharedRGBE.load(
        hdrPath,
        (tex) => {
          tex.mapping = THREE.EquirectangularReflectionMapping;
          const envRT = _sharedPMREM.fromEquirectangular(tex);
          scene.environment = envRT.texture;
          if (setBackground) {
            scene.background = tex;
            if (hideMesh) hideMesh.visible = false;
          } else {
            tex.dispose();
          }
        },
        undefined,
        () => {
          // Keep procedural sky cleanly if offline/missing
        }
      );
    };
    if (delayMs > 0) setTimeout(run, delayMs);
    else run();
  }

  window.PBRKit = {
    seededRandom,
    createFlagstoneTextures,
    createWetAsphaltTextures,
    createSkyscraperWindowTextures,
    createMarsRockTextures,
    createSnowTextures,
    createAtmosphericSky,
    createWaterSurface,
    createGodRayShaft,
    createHoloBillboardMaterial,
    buildSceneEnvMap,
    createGroundMistLayer,
    createMagmaCrackedFloorTextures,
    createCelestialRingMesh,
    getGLTFLoader,
    applyRealHDRI,
  };
})();
