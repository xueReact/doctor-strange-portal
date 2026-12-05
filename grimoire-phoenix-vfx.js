// Cinematic Golden-Crimson Fire Phoenix VFX Module ("凤凰涅槃" Quality Showcase)
// Asset Attribution:
//   - Phoenix 3D Model: "Real-time Bones Demo: Phoenix Bird" (assets/models/phoenix_bird.glb)
//     Source: Sketchfab / Objaverse (https://sketchfab.com/3d-models/real-time-bones-demo-phoenix-bird-6a8d1fd20a1f46e988d9d06e028f75a0)
//     License: CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
//   - Flame Texture: Kenney Particle Pack (assets/vfx/fire_01.png) — License: CC0
// Architecture:
//   - 5-Stage Choreography: Charge (0.25s) -> Unfurl (0.16s) -> Flight (0.64s) -> Impact (0.12s) -> Aftermath (0.85s)
//   - Procedural Skeletal Wing-Flapping & Tail-Wave Animation on real 89-bone Phoenix rig (+ stylized layered fallback)
//   - Continuous Camera-Facing History Ribbon Trails (2 Slender Golden Wingtip Ribbons + Crossed Forked Fire Tail Ribbons)
//   - Time-Based Particle Emission, Shared Texture Lifecycle, Zero-Leak Cleanup & High/Low Quality Presets
(function () {
  const PHOENIX_VFX_CONFIG = {
    quality: (typeof window !== 'undefined' && /[?&]quality=low/i.test(window.location.search)) ? 'low' : 'high',
    maxConcurrent: 3,
    modelPath: 'assets/models/phoenix_bird.glb',
    flameTexPath: 'assets/vfx/fire_01.png',

    phases: {
      charge: 0.25,     // 蓄力：杖尖聚拢火星，凤凰轮廓由暗到亮浮现
      unfurl: 0.16,     // 展翼：骨骼展翅，内焰点亮，伴随凤鸣起手音
      flight: 0.64,     // 飞行：沿弧线加速冲向目标，自然拍翅与滚转压弯
      impact: 0.12,     // 命中：局部短促爆燃、主体消散、单次伤害触发与轻微震屏
      aftermath: 0.85,  // 余波：外焰翻滚消散、火星变暗冷却、地面灼痕留存
    },

    scale: {
      wingspanMeters: 4.15,
      chargeStart: 0.26,
      unfurlStart: 0.58,
      flightScale: 1.0,
    },

    colors: {
      bodyTint: 0xffd6a4,
      emissiveWarm: 0xff7018,
      innerFlame: 0xffe494,
      midFlame: 0xff6e14,
      outerFlame: 0xaa1604,
      wingTrailCore: 0xffe9a0,
      wingTrailEdge: 0xff841c,
      tailCore: 0xffd874,
      tailMid: 0xff5a10,
      tailEdge: 0x9c1204,
      emberHot: 0xffd268,
      emberCool: 0x8f1806,
      smokeHot: 0x3c1c14,
      smokeCool: 0x161012,
      scorchGlow: 0xd8460e,
      lightColor: 0xff8c2c,
    },

    ribbons: {
      sampleInterval: 0.006,
      wingSamples: { high: 56, low: 24 },
      wingHalfWidth: 0.14,
      tailSamples: { high: 56, low: 24 },
      tailHalfWidth: 0.66,
      flowSpeedWing: 3.2,
      flowSpeedTail: 4.0,
    },

    particles: {
      chargeRate: { high: 26, low: 10 },   // sparks / sec
      flightRate: { high: 22, low: 9 },    // restrained glowing embers / sec
      smokeRate:  { high: 7,  low: 3 },    // low-opacity wisps / sec
      impactEmbers: { high: 38, low: 16 },
      impactSmoke:  { high: 11, low: 4 },
    },

    lighting: {
      chargeIntensity: 1.35,
      flightIntensity: 2.1,
      impactPeak: 4.6,
      distance: 15,
      impactDecayDur: 0.36,
    },

    shake: {
      impactStrength: 0.22,
    },

    flight: {
      minArcLift: 2.1,
      arcLiftFactor: 0.16,
      lateralCurveRatio: 0.14,
      flapHz: 5.4,
      bankAmount: 0.42,
    },

    damage: {
      radius: 7.5,
    },
  };

  // ==================== SHARED SCRATCH OBJECTS (ZERO PER-FRAME GC) ====================
  const _v0 = new THREE.Vector3();
  const _v1 = new THREE.Vector3();
  const _v2 = new THREE.Vector3();
  const _v3 = new THREE.Vector3();
  const _tangent = new THREE.Vector3();
  const _toCam = new THREE.Vector3();
  const _side = new THREE.Vector3();
  const _right = new THREE.Vector3();
  const _up = new THREE.Vector3();
  const _worldUp = new THREE.Vector3(0, 1, 0);
  const _mat4 = new THREE.Matrix4();
  const _qDelta = new THREE.Quaternion();
  const _euler = new THREE.Euler();

  // ==================== SAFE SKINNED-MESH CLONER (THREE r147 COMPATIBLE) ====================
  function cloneSkinnedScene(source) {
    const sourceLookup = new Map();
    const cloneLookup = new Map();

    const clone = source.clone(true);
    const collect = (src, dst) => {
      sourceLookup.set(dst, src);
      cloneLookup.set(src, dst);
      for (let i = 0; i < src.children.length; i++) {
        if (dst.children[i]) collect(src.children[i], dst.children[i]);
      }
    };
    collect(source, clone);

    clone.traverse((node) => {
      if (!node.isSkinnedMesh) return;
      const srcMesh = sourceLookup.get(node);
      if (!srcMesh || !srcMesh.skeleton) return;
      const newBones = srcMesh.skeleton.bones.map((b) => cloneLookup.get(b) || b);
      const newSkeleton = new THREE.Skeleton(newBones, srcMesh.skeleton.boneInverses.slice());
      node.bind(newSkeleton, srcMesh.bindMatrix.clone());
    });
    return clone;
  }

  // ==================== SHARED FLAME RIBBON & IMPACT SHADERS ====================
  function createFlameRibbonMaterial(flameTex, opts) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime:    { value: 0 },
        uAlpha:   { value: 1.0 },
        uTex:     { value: flameTex },
        uCore:    { value: new THREE.Color(opts.coreColor) },
        uMid:     { value: new THREE.Color(opts.midColor) },
        uEdge:    { value: new THREE.Color(opts.edgeColor) },
        uFlowSpd: { value: opts.flowSpeed || 3.6 },
        uIsTail:  { value: opts.isTail ? 1.0 : 0.0 },
      },
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        uniform sampler2D uTex;
        uniform vec3 uCore;
        uniform vec3 uMid;
        uniform vec3 uEdge;
        uniform float uFlowSpd;
        uniform float uIsTail;
        varying vec2 vUv;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                     mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0, a = 0.52;
          for (int i = 0; i < 3; i++) { v += a * noise(p); p *= 2.1; a *= 0.5; }
          return v;
        }

        void main() {
          // vUv.x: 0 = head/attachment, 1 = fading tail end; vUv.y: 0..1 across width
          float along = vUv.x;
          float across = abs(vUv.y - 0.5) * 2.0;

          // Animated UV flow + organic FBM flame curl perturbation (never erased by empty PNG margins!)
          vec2 flowUv = vec2(along * (3.2 + uIsTail * 1.8) - uTime * uFlowSpd, vUv.y * 2.2);
          float n1 = fbm(flowUv);
          float n2 = noise(flowUv * 2.6 + vec2(-uTime * 1.9, 2.4));
          // Sample central textured band of fire_01.png as gentle luminous detail modulation
          vec2 texUv = vec2(0.28 + fract(along * 1.4 - uTime * uFlowSpd * 0.35) * 0.44, 0.28 + vUv.y * 0.44);
          float texVal = texture2D(uTex, texUv).r;

          // Forked twin-plume indentation for central phoenix flame tail vs continuous golden wingtip streak
          float forkMask = 1.0;
          if (uIsTail > 0.5) {
            float centerCut = smoothstep(0.0, 0.28, across) + (1.0 - smoothstep(0.32, 0.84, along));
            forkMask = clamp(centerCut, 0.38, 1.0);
          }

          float headSoft = smoothstep(0.0, 0.04, along);
          float tailFade = pow(max(0.0, 1.0 - along), 1.15);
          float edgeNoise = (n1 - 0.48) * (0.34 + along * 0.46);
          float widthMask = smoothstep(1.0, 0.08, across + edgeNoise);
          float wisps = smoothstep(0.10 + along * 0.32, 0.78, n1 * 0.62 + n2 * 0.26 + texVal * 0.24);

          float energy = widthMask * forkMask * tailFade * headSoft * (0.72 + wisps * 0.55);
          if (energy < 0.015) discard;

          // Rich cinema fire gradient: bright golden core -> solar orange -> deep crimson outer edge
          float hotCore = smoothstep(0.68, 0.02, across) * (1.0 - along * 0.62);
          vec3 col = mix(uEdge, uMid, clamp(energy * 1.2 + n2 * 0.25, 0.0, 1.0));
          col = mix(col, uCore, clamp(hotCore * (0.85 + texVal * 0.22), 0.0, 1.0));

          float alpha = clamp(energy * (0.92 + hotCore * 0.25) * uAlpha, 0.0, 0.96);
          gl_FragColor = vec4(col * (1.28 + hotCore * 0.52), alpha);
        }
      `,
    });
  }

  // Rolling Impact Flame Plume Shell Shader (layered inner gold + outer crimson-orange rolling fire!)
  function createImpactFlameMat(flameTex, innerCol, midCol, outerCol, additive) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime:  { value: 0 },
        uAlpha: { value: 1.0 },
        uDissolve: { value: 0.0 },
        uTex:   { value: flameTex },
        uInner: { value: new THREE.Color(innerCol) },
        uMid:   { value: new THREE.Color(midCol) },
        uOuter: { value: new THREE.Color(outerCol) },
      },
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          // Subtle rolling surface displacement so impact fire feels volumetric, not a static sphere!
          vec3 p = position;
          float wave = sin(p.y * 5.0 - uTime * 9.0) * cos(p.x * 4.5 + uTime * 6.0) * 0.08;
          p += normal * wave;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        uniform float uDissolve;
        uniform sampler2D uTex;
        uniform vec3 uInner;
        uniform vec3 uMid;
        uniform vec3 uOuter;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                     mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }

        void main() {
          vec2 uvFlow = vec2(vUv.x * 2.0 + uTime * 0.45, fract(vUv.y * 1.4 - uTime * 1.8));
          float n = noise(uvFlow * 4.2) * 0.65 + noise(uvFlow * 9.0 + uTime * 2.0) * 0.35;
          float texM = texture2D(uTex, vec2(fract(vUv.x * 2.0), fract(vUv.y - uTime * 1.2))).r;
          float field = n * 0.68 + texM * 0.42;

          // Edge erosion dissolve as flames roll out and extinguish
          float mask = smoothstep(uDissolve, uDissolve + 0.34, field);
          float fres = 1.0 - abs(dot(normalize(vNormalV), normalize(vViewDir)));
          float shape = mask * (0.48 + pow(clamp(fres, 0.0, 1.0), 1.35) * 0.72);
          if (shape < 0.02) discard;

          vec3 col = mix(uOuter, uMid, smoothstep(0.18, 0.62, field));
          col = mix(col, uInner, smoothstep(0.58, 0.92, field) * (1.0 - uDissolve * 0.7));
          float a = clamp(shape * uAlpha, 0.0, 0.92);
          gl_FragColor = vec4(col * (1.15 + fres * 0.35), a);
        }
      `,
    });
  }

  // ==================== CONTINUOUS CAMERA-FACING HISTORY RIBBON MESH ====================
  class HistoryRibbonTrail {
    constructor(scene, maxSamples, halfWidth, material, renderOrder = 12) {
      this.scene = scene;
      this.maxSamples = maxSamples;
      this.halfWidth = halfWidth;
      this.mat = material;
      this.points = [];
      for (let i = 0; i < maxSamples; i++) this.points.push(new THREE.Vector3());
      this.count = 0;
      this.sampleAccum = 0;

      const vertCount = maxSamples * 2;
      const positions = new Float32Array(vertCount * 3);
      const uvs = new Float32Array(vertCount * 2);
      const indices = [];
      for (let i = 0; i < maxSamples - 1; i++) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        indices.push(a, b, c, b, d, c);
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

    pushPoint(worldPos, dt, sampleInterval) {
      if (this.count === 0) {
        this.points[0].copy(worldPos);
        this.count = 1;
        this.sampleAccum = 0;
        return;
      }
      this.sampleAccum += dt;
      const refIdx = this.count === 1 ? 0 : 1;
      const movedSq = this.points[refIdx].distanceToSquared(worldPos);
      if (this.sampleAccum >= sampleInterval && movedSq > 0.0004) {
        this.sampleAccum = 0;
        const limit = Math.min(this.count, this.maxSamples - 1);
        for (let i = limit; i >= 1; i--) {
          this.points[i].copy(this.points[i - 1]);
        }
        this.points[0].copy(worldPos);
        if (this.count < this.maxSamples) this.count++;
      } else {
        // Keep ribbon head locked smoothly to live anchor between samples
        this.points[0].copy(worldPos);
      }
    }

    // Gently advance/dissipate tail after Phoenix dissolves on impact so ribbon finishes trailing smoothly!
    driftFade(dt, driftSpeed = 1.6) {
      if (this.count < 2) return;
      for (let i = 0; i < this.count; i++) {
        this.points[i].y += driftSpeed * dt * (0.4 + (i / this.count) * 0.8);
      }
    }

    rebuild(camera, time, alpha, widthScale = 1.0) {
      this.mat.uniforms.uTime.value = time;
      this.mat.uniforms.uAlpha.value = alpha;
      if (this.count < 2 || alpha <= 0.005) {
        this.geo.setDrawRange(0, 0);
        return;
      }

      const posArr = this.posAttr.array;
      const uvArr = this.uvAttr.array;
      const camPos = camera ? camera.position : _v3.set(0, 3.3, 15.2);
      const n = this.count;

      // Gentle 1-pass Laplacian relaxation on interior history points eliminates polygonal kinks during fast wing reversals
      for (let i = 1; i < n - 1; i++) {
        this.points[i].x = this.points[i].x * 0.72 + (this.points[i - 1].x + this.points[i + 1].x) * 0.14;
        this.points[i].y = this.points[i].y * 0.72 + (this.points[i - 1].y + this.points[i + 1].y) * 0.14;
        this.points[i].z = this.points[i].z * 0.72 + (this.points[i - 1].z + this.points[i + 1].z) * 0.14;
      }

      for (let i = 0; i < n; i++) {
        const curr = this.points[i];
        if (i === 0) _tangent.subVectors(curr, this.points[1]);
        else if (i === n - 1) _tangent.subVectors(this.points[i - 1], curr);
        else _tangent.subVectors(this.points[i - 1], this.points[i + 1]);

        if (_tangent.lengthSq() < 1e-6) _tangent.set(0, 0, 1);
        else _tangent.normalize();

        _toCam.subVectors(camPos, curr);
        if (_toCam.lengthSq() < 1e-6) _toCam.set(0, 1, 0);
        else _toCam.normalize();

        _side.crossVectors(_tangent, _toCam);
        if (_side.lengthSq() < 1e-6) _side.set(1, 0, 0);
        else _side.normalize();

        const frac = i / (n - 1);
        // Taper gracefully from full width near head/mid down to a fine flame tip
        const taper = Math.sin(Math.min(1, frac * 5.0) * Math.PI * 0.5) * (1.0 - frac * 0.86) + 0.06;
        const hw = this.halfWidth * widthScale * taper;

        const vi = i * 6;
        posArr[vi]     = curr.x + _side.x * hw;
        posArr[vi + 1] = curr.y + _side.y * hw;
        posArr[vi + 2] = curr.z + _side.z * hw;
        posArr[vi + 3] = curr.x - _side.x * hw;
        posArr[vi + 4] = curr.y - _side.y * hw;
        posArr[vi + 5] = curr.z - _side.z * hw;

        const ui = i * 4;
        uvArr[ui]     = frac;
        uvArr[ui + 1] = 0;
        uvArr[ui + 2] = frac;
        uvArr[ui + 3] = 1;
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

  // ==================== FALLBACK STYLIZED LAYERED-FEATHER PHOENIX (ONLY IF GLB FAILS) ====================
  function createFallbackLayeredPhoenix(flameTex, cfg) {
    const root = new THREE.Group();
    const matBody = new THREE.MeshStandardMaterial({
      color: cfg.colors.bodyTint,
      emissive: cfg.colors.emissiveWarm,
      emissiveIntensity: 0.95,
      roughness: 0.35,
      metalness: 0.15,
      transparent: true,
      opacity: 1.0,
    });
    const featherMat = createFlameRibbonMaterial(flameTex, {
      coreColor: cfg.colors.innerFlame,
      midColor: cfg.colors.midFlame,
      edgeColor: cfg.colors.outerFlame,
      flowSpeed: 2.2,
      additive: false,
    });

    // Sculpted bird torso + neck + crested head + beak (facing +Z!)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), matBody);
    torso.scale.set(0.75, 0.7, 2.2);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.9, 10), matBody);
    neck.rotation.x = Math.PI * 0.36;
    neck.position.set(0, 0.28, 0.95);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), matBody);
    head.position.set(0, 0.56, 1.32);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.38, 6), matBody);
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, 0.54, 1.64);
    root.add(torso, neck, head, beak);

    // Curved feathered wing fans (NOT raw flat triangles!)
    const buildWing = (sign) => {
      const wg = new THREE.Group();
      wg.position.set(sign * 0.25, 0.12, 0.2);
      for (let f = 0; f < 6; f++) {
        const blade = new THREE.Mesh(new THREE.PlaneGeometry(1.75 - f * 0.14, 0.44 - f * 0.03, 6, 2), featherMat);
        blade.position.set(sign * (0.95 + f * 0.10), 0.04 * f, -f * 0.22);
        blade.rotation.x = -Math.PI * 0.5;
        blade.rotation.z = sign * (-0.18 - f * 0.11);
        wg.add(blade);
      }
      return wg;
    };
    const leftWing = buildWing(-1);
    const rightWing = buildWing(1);
    const leftTip = new THREE.Object3D(); leftTip.position.set(-2.05, 0.1, -0.3); leftWing.add(leftTip);
    const rightTip = new THREE.Object3D(); rightTip.position.set(2.05, 0.1, -0.3); rightWing.add(rightTip);
    const tailAnchor = new THREE.Object3D(); tailAnchor.position.set(0, 0, -0.95);
    root.add(leftWing, rightWing, tailAnchor);

    return {
      root,
      isFallback: true,
      leftWing, rightWing, leftTip, rightTip, tailAnchor,
      materials: [matBody, featherMat],
      geometries: [torso.geometry, neck.geometry, head.geometry, beak.geometry],
      updateBones: (phase, phaseP, age, flapHz) => {
        const spread = phase === 'charge' ? 0.35 : (phase === 'unfurl' ? 0.35 + 0.65 * phaseP : 1.0);
        const flap = phase === 'flight' ? Math.sin(age * Math.PI * 2 * flapHz) * 0.58 : (phase === 'unfurl' ? -0.45 * (1 - phaseP) : -0.65);
        leftWing.rotation.z = -flap;
        rightWing.rotation.z = flap;
        leftWing.scale.setScalar(spread);
        rightWing.scale.setScalar(spread);
      },
      setVisuals: (alpha, emissiveMult, time) => {
        matBody.opacity = alpha;
        matBody.emissiveIntensity = emissiveMult;
        featherMat.uniforms.uTime.value = time;
        featherMat.uniforms.uAlpha.value = alpha;
      },
      dispose: () => {
        root.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
        matBody.dispose();
        featherMat.dispose();
      },
    };
  }

  // ==================== BONE-RIGGED PHOENIX GLB INSTANCE CONTROLLER ====================
  function createRiggedPhoenixInstance(prototypeScene, normScale, cfg) {
    const wrapper = new THREE.Group();
    const cloned = cloneSkinnedScene(prototypeScene);

    // Verified bind-pose orientation of phoenix_bird.glb:
    //   Head/beak along +X, tail along -X, wings along ±Z, up along +Y.
    // Rotating Y by -PI/2 maps Head cleanly to +Z (forward), Tail to -Z, Wings to ±X!
    cloned.rotation.y = -Math.PI * 0.5;
    cloned.scale.setScalar(normScale);
    cloned.position.set(0, -0.22, 0.25);
    wrapper.add(cloned);

    // Clone ONLY material wrappers (keep shared embedded GLB textures intact & never dispose them!)
    // Apply rich golden-crimson fire grading so hand-painted feathers read as a pure Fire Phoenix (no green/pink clash!)
    const clonedMats = [];
    const clonedSkeletons = [];
    cloned.traverse((obj) => {
      if (obj.isSkinnedMesh && obj.skeleton && !clonedSkeletons.includes(obj.skeleton)) {
        clonedSkeletons.push(obj.skeleton);
      }
      if (!obj.isMesh) return;
      obj.frustumCulled = false;
      obj.renderOrder = 10;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const replaced = mats.map((m) => {
        const cm = m.clone();
        cm.transparent = true;
        cm.alphaTest = 0.14;
        cm.depthTest = true;
        cm.depthWrite = true;
        cm.side = THREE.DoubleSide;
        // Fire Phoenix color grade: deepens cool hues into crimson-gold while preserving feather details!
        cm.color = new THREE.Color(0xff9a38);
        cm.emissive = new THREE.Color(0xff520c);
        cm.emissiveIntensity = 0.85;
        cm.roughness = 0.38;
        cm.metalness = 0.10;
        cm.blending = THREE.NormalBlending;
        clonedMats.push(cm);
        return cm;
      });
      obj.material = Array.isArray(obj.material) ? replaced : replaced[0];
    });

    // Index named bones & cache bind-pose rest quaternions for clean procedural flapping & tail undulation!
    const bonesByName = {};
    const restQuat = new Map();
    cloned.traverse((o) => {
      if (o.isBone) {
        bonesByName[o.name] = o;
        restQuat.set(o, o.quaternion.clone());
      }
    });

    const bL0 = bonesByName['B_Left_Wing_0_070'];
    const bL1 = bonesByName['B_Left_Wing_1_071'];
    const bL2 = bonesByName['B_Left_Wing_2_072'];
    const bL6 = bonesByName['B_Left_Wing_6_073'];
    const bL7 = bonesByName['B_Left_Wing_7_074'];
    const bLTip = bonesByName['B_Left_Wing_8_075'] || bL7 || bL6;

    const bR0 = bonesByName['B_Right_Wing_0_079'];
    const bR1 = bonesByName['B_Right_Wing_1_080'];
    const bR2 = bonesByName['B_Right_Wing_2_084'];
    const bR6 = bonesByName['B_Right_Wing_6_085'];
    const bR7 = bonesByName['B_Right_Wing_7_086'];
    const bRTip = bonesByName['B_Right_Wing_8_087'] || bR7 || bR6;

    const bSpine = bonesByName['B_Spine_02'];
    const bNeck0 = bonesByName['b_Neck_0_03'];
    const bNeck1 = bonesByName['b_Neck_1_04'];
    const bHead  = bonesByName['b_Head_06'];

    const tailChain = [
      bonesByName['B_Tail_0_029'],
      bonesByName['B_Tail_1_030'],
      bonesByName['B_Tail_2_031'],
      bonesByName['B_Tail_3_032'],
      bonesByName['B_Tail_4_033'],
      bonesByName['B_Tail_5_034'],
    ].filter(Boolean);

    const plumeChains = [
      ['B_Hair_22_040', 'B_Hair_23_041', 'B_Hair_24_042', 'B_Hair_25_043', 'B_Hair_26_044', 'B_Hair_27_045'],
      ['B_Hair_28_046', 'B_Hair_29_047', 'B_Hair_30_048', 'B_Hair_31_049', 'B_Hair_32_050', 'B_Hair_33_051'],
      ['B_Hair_39_052', 'B_Hair_40_053', 'B_Hair_41_054', 'B_Hair_42_055', 'B_Hair_43_056'],
      ['B_Hair_34_057', 'B_Hair_35_058', 'B_Hair_36_059', 'B_Hair_37_060'],
    ].map((names) => names.map((n) => bonesByName[n]).filter(Boolean));

    const leftTipAnchor = new THREE.Object3D();
    const rightTipAnchor = new THREE.Object3D();
    const tailAnchor = new THREE.Object3D();
    if (bLTip) bLTip.add(leftTipAnchor);
    else { leftTipAnchor.position.set(-1.9, 0.1, 0); wrapper.add(leftTipAnchor); }
    if (bRTip) bRTip.add(rightTipAnchor);
    else { rightTipAnchor.position.set(1.9, 0.1, 0); wrapper.add(rightTipAnchor); }
    if (tailChain[1]) tailChain[1].add(tailAnchor);
    else { tailAnchor.position.set(0, 0, -0.9); wrapper.add(tailAnchor); }

    // Subtle inner chest golden flame heart (concentrates luminosity cleanly in chest without washing out feathers!)
    const coreMat = new THREE.MeshBasicMaterial({
      color: cfg.colors.innerFlame,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreGeo = new THREE.SphereGeometry(0.32, 12, 10);
    const coreHeart = new THREE.Mesh(coreGeo, coreMat);
    coreHeart.scale.set(0.8, 0.7, 1.5);
    coreHeart.position.set(0, 0.18, 0.35);
    coreHeart.renderOrder = 11;
    wrapper.add(coreHeart);

    const applyBoneDelta = (bone, rx, ry, rz) => {
      if (!bone) return;
      const base = restQuat.get(bone);
      if (!base) return;
      _euler.set(rx, ry, rz, 'XYZ');
      _qDelta.setFromEuler(_euler);
      bone.quaternion.copy(base).multiply(_qDelta);
    };

    return {
      root: wrapper,
      isFallback: false,
      leftTip: leftTipAnchor,
      rightTip: rightTipAnchor,
      tailAnchor,
      updateBones: (phase, phaseP, age, flapHz) => {
        let shoulderAngle = 0;
        let midAngle = 0;
        let tipAngle = 0;
        let tuckSweep = 0;

        if (phase === 'charge') {
          // Wings tucked inward & poised, gently breathing with gathering ember energy
          const breath = Math.sin(age * 9.0) * 0.06;
          shoulderAngle = -0.45 + breath;
          midAngle = -0.35;
          tipAngle = -0.22;
          tuckSweep = 0.38 * (1 - phaseP * 0.35);
        } else if (phase === 'unfurl') {
          // Dramatic wing spread opening!
          const ease = 1 - Math.pow(1 - phaseP, 3);
          shoulderAngle = THREE.MathUtils.lerp(-0.45, 0.52, ease);
          midAngle = THREE.MathUtils.lerp(-0.35, 0.28, ease);
          tipAngle = THREE.MathUtils.lerp(-0.22, 0.16, ease);
          tuckSweep = THREE.MathUtils.lerp(0.25, -0.06, ease);
        } else {
          // Powerful, natural aerodynamic soaring flap with phase lag from shoulder -> wingtip!
          const w = age * Math.PI * 2 * flapHz;
          shoulderAngle = Math.sin(w) * 0.48 + 0.08;
          midAngle      = Math.sin(w - 0.55) * 0.36;
          tipAngle      = Math.sin(w - 1.15) * 0.32;
          tuckSweep     = Math.cos(w) * 0.10;
        }

        // Apply symmetrical opposing deltas to Left & Right wing bone chains
        applyBoneDelta(bL0, 0,  tuckSweep,  shoulderAngle);
        applyBoneDelta(bL1, 0,  0,          midAngle * 0.65);
        applyBoneDelta(bL2, 0,  0,          midAngle);
        applyBoneDelta(bL6, 0,  0,          tipAngle * 0.8);
        applyBoneDelta(bL7, 0,  0,          tipAngle);

        applyBoneDelta(bR0, 0, -tuckSweep, -shoulderAngle);
        applyBoneDelta(bR1, 0,  0,         -midAngle * 0.65);
        applyBoneDelta(bR2, 0,  0,         -midAngle);
        applyBoneDelta(bR6, 0,  0,         -tipAngle * 0.8);
        applyBoneDelta(bR7, 0,  0,         -tipAngle);

        // Subtle soaring neck/head counter-pitch
        const neckBob = phase === 'unfurl' ? -0.18 * Math.sin(phaseP * Math.PI) : Math.sin(age * Math.PI * 2 * flapHz - 0.6) * 0.08;
        applyBoneDelta(bSpine, 0, 0, neckBob * 0.45);
        applyBoneDelta(bNeck0, 0, 0, neckBob * 0.7);
        applyBoneDelta(bNeck1, 0, 0, -neckBob * 0.4);
        applyBoneDelta(bHead,  0, 0, -neckBob * 0.5);

        // Traveling graceful wave down central tail + 4 forked phoenix streamers!
        for (let i = 0; i < tailChain.length; i++) {
          const wave = Math.sin(age * 9.5 - i * 0.75) * (0.09 + i * 0.025);
          applyBoneDelta(tailChain[i], 0, wave * 0.35, wave);
        }
        for (let c = 0; c < plumeChains.length; c++) {
          const ch = plumeChains[c];
          const sideSign = c % 2 === 0 ? 1 : -1;
          for (let j = 0; j < ch.length; j++) {
            const wv = Math.sin(age * 10.5 - j * 0.8 + c * 1.1) * (0.11 + j * 0.03);
            applyBoneDelta(ch[j], 0, wv * 0.5 * sideSign, wv);
          }
        }
      },
      setVisuals: (alpha, emissiveMult) => {
        const clampedAlpha = THREE.MathUtils.clamp(alpha, 0, 1);
        for (let i = 0; i < clonedMats.length; i++) {
          const cm = clonedMats[i];
          cm.opacity = clampedAlpha;
          cm.emissiveIntensity = emissiveMult;
          // Disable depthWrite during final dissolve so disappearing bird doesn't punch a hole in impact flame
          cm.depthWrite = clampedAlpha > 0.65;
        }
        coreMat.opacity = clampedAlpha * 0.42 * Math.min(1.4, emissiveMult);
      },
      dispose: () => {
        // Dispose per-instance cloned skeletons (frees GPU boneTexture!), cloned materials & tiny core geo!
        // Shared GLB BufferGeometries and embedded textures are intentionally NEVER disposed here.
        for (let i = 0; i < clonedSkeletons.length; i++) {
          clonedSkeletons[i].dispose?.();
        }
        coreGeo.dispose();
        coreMat.dispose();
        for (let i = 0; i < clonedMats.length; i++) clonedMats[i].dispose();
      },
    };
  }

  // ==================== SINGLE PHOENIX CAST INSTANCE (5-STAGE CHOREOGRAPHY) ====================
  class PhoenixCastInstance {
    constructor(manager, startPos, targetPos, opts = {}) {
      this.mgr = manager;
      this.scene = manager.scene;
      this.cfg = manager.cfg;
      this.vfx = opts.vfx || null;
      this.audio = opts.audio || null;
      this.onImpact = opts.onImpact || null;
      this.onShake = opts.onShake || null;

      this.isLow = this.cfg.quality === 'low';
      this.age = 0;
      this.done = false;
      this.unfurlPlayed = false;
      this.impactTriggered = false;

      // Phase timeline boundaries
      const P = this.cfg.phases;
      this.tChargeEnd    = P.charge;
      this.tUnfurlEnd    = this.tChargeEnd + P.unfurl;
      this.tFlightEnd    = this.tUnfurlEnd + P.flight;
      this.tImpactEnd    = this.tFlightEnd + P.impact;
      this.tTotal        = this.tImpactEnd + P.aftermath;

      // Trajectory setup: Launch gracefully from slightly ahead of wand tip -> sweeping golden S-arc -> exact aimed target!
      this.startPos = startPos.clone();
      this.targetPos = targetPos.clone();
      const flightVec = _v0.subVectors(this.targetPos, this.startPos);
      const flightDist = Math.max(4.0, flightVec.length());
      const fwdDir = flightVec.clone().normalize();

      // Compute launch origin hovering cleanly ~1.1m ahead of wand tip so it never clips near camera plane
      this.launchPos = this.startPos.clone().addScaledVector(fwdDir, 1.15);
      this.launchPos.y += 0.22;

      // Build smooth 4-point CatmullRom S-arc so Phoenix rises, banks gracefully, then dives straight into target!
      _right.crossVectors(fwdDir, _worldUp);
      if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0);
      else _right.normalize();

      const sideSign = (Math.random() > 0.5 ? 1 : -1);
      const arcLift = Math.max(this.cfg.flight.minArcLift, flightDist * this.cfg.flight.arcLiftFactor);
      const latAmp = Math.min(4.2, flightDist * this.cfg.flight.lateralCurveRatio);

      const p0 = this.launchPos.clone();
      const p1 = this.launchPos.clone().lerp(this.targetPos, 0.30)
        .addScaledVector(_right, sideSign * latAmp * 0.85)
        .add(new THREE.Vector3(0, arcLift * 0.95, 0));
      const p2 = this.launchPos.clone().lerp(this.targetPos, 0.68)
        .addScaledVector(_right, -sideSign * latAmp * 0.42)
        .add(new THREE.Vector3(0, arcLift * 0.68, 0));
      const p3 = this.targetPos.clone();
      p3.y = Math.max(0.7, p3.y);

      this.curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
      this.sideSign = sideSign;

      // Create Phoenix 3D Rig (real 89-bone GLB if loaded, layered stylized fallback otherwise)
      this.rootGroup = new THREE.Group();
      this.rootGroup.position.copy(this.launchPos);
      this.scene.add(this.rootGroup);

      if (manager.phoenixProto) {
        this.rig = createRiggedPhoenixInstance(manager.phoenixProto, manager.phoenixNormScale, this.cfg);
      } else {
        this.rig = createFallbackLayeredPhoenix(manager.flameTex, this.cfg);
      }
      this.rootGroup.add(this.rig.root);

      // Initial facing along launch tangent
      this._orientAlongCurve(0.01, 0);

      // 3 Continuous History-Sampled Flame Ribbon Trails (Left Wingtip, Right Wingtip, Central Forked Tail!)
      const wingSamples = this.isLow ? this.cfg.ribbons.wingSamples.low : this.cfg.ribbons.wingSamples.high;
      const tailSamples = this.isLow ? this.cfg.ribbons.tailSamples.low : this.cfg.ribbons.tailSamples.high;
      const C = this.cfg.colors;

      this.leftRibbon = new HistoryRibbonTrail(
        this.scene, wingSamples, this.cfg.ribbons.wingHalfWidth,
        createFlameRibbonMaterial(manager.flameTex, {
          coreColor: C.wingTrailCore, midColor: C.wingTrailEdge, edgeColor: C.outerFlame,
          flowSpeed: this.cfg.ribbons.flowSpeedWing, additive: true, isTail: false,
        }),
        13
      );
      this.rightRibbon = new HistoryRibbonTrail(
        this.scene, wingSamples, this.cfg.ribbons.wingHalfWidth,
        createFlameRibbonMaterial(manager.flameTex, {
          coreColor: C.wingTrailCore, midColor: C.wingTrailEdge, edgeColor: C.outerFlame,
          flowSpeed: this.cfg.ribbons.flowSpeedWing, additive: true, isTail: false,
        }),
        13
      );
      this.tailRibbon = new HistoryRibbonTrail(
        this.scene, tailSamples, this.cfg.ribbons.tailHalfWidth,
        createFlameRibbonMaterial(manager.flameTex, {
          coreColor: C.tailCore, midColor: C.tailMid, edgeColor: C.tailEdge,
          flowSpeed: this.cfg.ribbons.flowSpeedTail, additive: false, isTail: true,
        }),
        12
      );
      this.tailCoreRibbon = new HistoryRibbonTrail(
        this.scene, tailSamples, this.cfg.ribbons.tailHalfWidth * 0.52,
        createFlameRibbonMaterial(manager.flameTex, {
          coreColor: C.innerFlame, midColor: C.wingTrailEdge, edgeColor: C.midFlame,
          flowSpeed: this.cfg.ribbons.flowSpeedTail * 1.15, additive: true, isTail: true,
        }),
        13
      );

      // Localized Warm Dynamic PointLight following the Phoenix & briefly illuminating impact area!
      this.light = new THREE.PointLight(C.lightColor, 0.2, this.cfg.lighting.distance, 1.8);
      this.light.position.copy(this.launchPos);
      this.scene.add(this.light);

      // Time-based particle emission accumulators (100% frame-rate independent!)
      this.emberAccum = 0;
      this.smokeAccum = 0;

      // Impact rolling flame shells (created lazily on impact, cleanly disposed on finish!)
      this.impactGroup = null;
      this.impactMats = [];
      this.impactGeos = [];
      this.impactAge = 0;

      // Stage 1 Audio: Subtle gathering ember shimmer
      this._playChargeAudio();
    }

    _playChargeAudio() {
      if (!this.audio) return;
      this.audio.init?.();
      if (!this.audio.ctx || this.audio.muted) return;
      this.audio._noise?.(0.24, 'bandpass', 620, 1450, 0.14, 0);
      this.audio._tone?.('triangle', 330, 520, 0.25, 0.08, 0);
    }

    _playUnfurlAudio() {
      if (!this.audio) return;
      if (!this.audio.ctx || this.audio.muted) return;
      // Resonant melodic Phoenix cry + airy wing-sweep whoosh!
      this.audio._tone?.('sawtooth', 740, 1180, 0.22, 0.09, 0);
      this.audio._tone?.('triangle', 1180, 880, 0.36, 0.10, 0.12);
      this.audio._noise?.(0.32, 'bandpass', 1100, 380, 0.24, 0.02);
    }

    _playImpactAudio() {
      if (!this.audio) return;
      if (!this.audio.ctx || this.audio.muted) return;
      this.audio._tone?.('sine', 135, 34, 0.42, 0.36, 0);
      this.audio._noise?.(0.55, 'lowpass', 950, 160, 0.28, 0);
      this.audio._noise?.(0.38, 'bandpass', 2400, 900, 0.14, 0.05);
    }

    _orientAlongCurve(u, bankAngle) {
      const clampedU = THREE.MathUtils.clamp(u, 0.001, 0.999);
      this.curve.getTangent(clampedU, _tangent);
      if (_tangent.lengthSq() < 1e-6) _tangent.set(0, 0, -1);
      else _tangent.normalize();

      // Orthonormal basis: +Z = forward tangent, +X = right, +Y = up (stable even on steep dives!)
      _right.crossVectors(_worldUp, _tangent);
      if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0);
      else _right.normalize();
      _up.crossVectors(_tangent, _right).normalize();

      _mat4.makeBasis(_right, _up, _tangent);
      this.rootGroup.quaternion.setFromRotationMatrix(_mat4);
      if (Math.abs(bankAngle) > 1e-4) {
        _qDelta.setFromAxisAngle(_v2.set(0, 0, 1), bankAngle);
        this.rootGroup.quaternion.multiply(_qDelta);
      }
    }

    _spawnImpactVisuals() {
      const pos = this.targetPos;
      const C = this.cfg.colors;

      this.impactGroup = new THREE.Group();
      this.impactGroup.position.copy(pos);

      // 1) Compact golden inner ignition flash core (brief, localized, never fills screen!)
      const innerGeo = new THREE.SphereGeometry(1.0, 18, 14);
      const innerMat = createImpactFlameMat(this.mgr.flameTex, C.innerFlame, C.midFlame, C.outerFlame, true);
      const innerMesh = new THREE.Mesh(innerGeo, innerMat);
      innerMesh.renderOrder = 14;

      // 2) Rolling crimson-orange outer fire plume (NormalBlending so colors stay deep & fiery!)
      const outerGeo = new THREE.SphereGeometry(1.0, 20, 14);
      const outerMat = createImpactFlameMat(this.mgr.flameTex, C.midFlame, C.outerFlame, C.smokeHot, false);
      const outerMesh = new THREE.Mesh(outerGeo, outerMat);
      outerMesh.renderOrder = 13;

      // 3) Ground flame crown ring hugging the floor
      const ringGeo = new THREE.RingGeometry(0.45, 1.0, 32);
      ringGeo.rotateX(-Math.PI * 0.5);
      const ringMat = createFlameRibbonMaterial(this.mgr.flameTex, {
        coreColor: C.innerFlame, midColor: C.midFlame, edgeColor: C.outerFlame,
        flowSpeed: 2.8, additive: true, isTail: false,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.y = Math.max(0.28 - pos.y, -pos.y + 0.34);
      ringMesh.renderOrder = 12;

      this.impactGroup.add(outerMesh, innerMesh, ringMesh);
      this.scene.add(this.impactGroup);

      this.impactInner = innerMesh;
      this.impactOuter = outerMesh;
      this.impactRing = ringMesh;
      this.impactGeos.push(innerGeo, outerGeo, ringGeo);
      this.impactMats.push(innerMat, outerMat, ringMat);

      // Restrained, crisp amber-crimson ember burst + warm charcoal smoke + clear ground scorch decal
      if (this.vfx) {
        const emberCount = this.isLow ? this.cfg.particles.impactEmbers.low : this.cfg.particles.impactEmbers.high;
        const smokeCount = this.isLow ? this.cfg.particles.impactSmoke.low : this.cfg.particles.impactSmoke.high;
        this.vfx.emitSparks(pos, emberCount, {
          color: 0xffaa26, color2: C.emberCool,
          speed: 10.5, spread: 1.0, size: 0.78, life: 0.95, gravity: -5.8, drag: 0.94, kind: 0.0, alpha: 0.86,
        });
        this.vfx.emitSmoke(pos, smokeCount, {
          color: C.smokeHot, color2: C.smokeCool,
          speed: 4.2, spread: 1.6, size: 4.5, life: 1.35, gravity: 1.8, alpha: 0.30,
        });
        // Ground scorch decal elevated cleanly above the astrolabe floor inlay (y = 0.36) so dark char & ember cracks read clearly!
        const scorchPos = new THREE.Vector3(pos.x, 0.36, pos.z);
        this.vfx.spawnScorchDecal?.(scorchPos, { color: 0xff5a12, size: 8.6, duration: 4.5 });
      }
    }

    update(dt, camera) {
      if (this.done) return false;
      this.age += dt;
      const t = this.age;
      const C = this.cfg.colors;
      const S = this.cfg.scale;
      const sampleInt = this.cfg.ribbons.sampleInterval;

      // ==================== PHASE 1: CHARGE (0.00 -> 0.25s) ====================
      if (t < this.tChargeEnd) {
        const p = t / this.tChargeEnd;
        const ease = p * p * (3 - 2 * p);
        this.rootGroup.position.copy(this.launchPos);
        this.rootGroup.position.y += Math.sin(p * Math.PI) * 0.12;
        this.rootGroup.scale.setScalar(THREE.MathUtils.lerp(S.chargeStart, S.unfurlStart, ease));
        this._orientAlongCurve(0.01, 0);

        this.rig.updateBones('charge', p, t, this.cfg.flight.flapHz);
        // Emerge smoothly from dark ember silhouette to luminous golden outline!
        this.rig.setVisuals(0.22 + 0.78 * ease, 0.15 + 0.85 * ease, t);
        this.light.position.copy(this.rootGroup.position);
        this.light.intensity = this.cfg.lighting.chargeIntensity * ease;

        // Time-based gathering embers drawn gently toward wand-tip Phoenix core
        const rate = this.isLow ? this.cfg.particles.chargeRate.low : this.cfg.particles.chargeRate.high;
        this.emberAccum += rate * dt;
        const emitN = Math.floor(this.emberAccum);
        if (emitN > 0 && this.vfx) {
          this.emberAccum -= emitN;
          this.vfx.emitSparks(this.launchPos, emitN, {
            color: C.emberHot, color2: C.midFlame,
            speed: 2.2, spread: 0.9, size: 0.42, life: 0.38, gravity: 0.6, drag: 0.92, alpha: 0.82,
          });
        }
        return true;
      }

      // ==================== PHASE 2: UNFURL (0.25 -> 0.41s) ====================
      if (t < this.tUnfurlEnd) {
        if (!this.unfurlPlayed) {
          this.unfurlPlayed = true;
          this._playUnfurlAudio();
        }
        const p = (t - this.tChargeEnd) / this.cfg.phases.unfurl;
        const ease = 1 - Math.pow(1 - p, 3);

        this.rootGroup.position.copy(this.launchPos);
        this.rootGroup.position.y += ease * 0.25;
        this.rootGroup.scale.setScalar(THREE.MathUtils.lerp(S.unfurlStart, S.flightScale, ease));
        this._orientAlongCurve(0.02, 0);

        this.rig.updateBones('unfurl', p, t, this.cfg.flight.flapHz);
        // Local brightening during dramatic wing-spread climax (kept well below white clipping!)
        this.rig.setVisuals(1.0, 1.0 + Math.sin(p * Math.PI) * 0.42, t);
        this.light.position.copy(this.rootGroup.position);
        this.light.intensity = this.cfg.lighting.chargeIntensity + ease * 0.9;

        // Seed initial ribbon trail anchors as wings unfurl
        this.rootGroup.updateMatrixWorld(true);
        this.leftRibbon.pushPoint(this.rig.leftTip.getWorldPosition(_v0), dt, sampleInt);
        this.rightRibbon.pushPoint(this.rig.rightTip.getWorldPosition(_v1), dt, sampleInt);
        this.tailRibbon.pushPoint(this.rig.tailAnchor.getWorldPosition(_v2), dt, sampleInt);
        this.tailCoreRibbon.pushPoint(_v2, dt, sampleInt);
        this.leftRibbon.rebuild(camera, t, ease * 0.92, 0.9);
        this.rightRibbon.rebuild(camera, t, ease * 0.92, 0.9);
        this.tailRibbon.rebuild(camera, t, ease * 0.88, 0.85);
        this.tailCoreRibbon.rebuild(camera, t, ease * 0.85, 0.85);
        return true;
      }

      // ==================== PHASE 3: FLIGHT (0.41 -> 1.05s) ====================
      if (t < this.tFlightEnd) {
        const p = (t - this.tUnfurlEnd) / this.cfg.phases.flight;
        // Accelerating ease-in curve: graceful launch accelerating cleanly into target strike!
        const u = Math.min(1, p * p * 0.45 + p * 0.55);

        this.curve.getPoint(u, _v0);
        this.rootGroup.position.copy(_v0);
        this.rootGroup.scale.setScalar(S.flightScale);

        // Smooth aerodynamic banking into the S-curve
        const bank = Math.sin(u * Math.PI * 2.0) * this.cfg.flight.bankAmount * this.sideSign;
        this._orientAlongCurve(u, bank);

        this.rig.updateBones('flight', p, t, this.cfg.flight.flapHz);
        this.rig.setVisuals(1.0, 0.96 + Math.sin(t * 14.0) * 0.12, t);
        this.light.position.copy(_v0);
        this.light.intensity = this.cfg.lighting.flightIntensity;

        // Update continuous history-sampled golden wingtip ribbons & dual-layer curved flame tail ribbons!
        this.rootGroup.updateMatrixWorld(true);
        this.leftRibbon.pushPoint(this.rig.leftTip.getWorldPosition(_v0), dt, sampleInt);
        this.rightRibbon.pushPoint(this.rig.rightTip.getWorldPosition(_v1), dt, sampleInt);
        this.tailRibbon.pushPoint(this.rig.tailAnchor.getWorldPosition(_v2), dt, sampleInt);
        this.tailCoreRibbon.pushPoint(_v2, dt, sampleInt);

        this.leftRibbon.rebuild(camera, t, 0.96, 1.0);
        this.rightRibbon.rebuild(camera, t, 0.96, 1.0);
        this.tailRibbon.rebuild(camera, t, 0.92, 1.0);
        this.tailCoreRibbon.rebuild(camera, t, 0.88, 1.0);

        // Frame-rate independent shedding embers + subtle low-opacity warm smoke wisps
        if (this.vfx) {
          const eRate = this.isLow ? this.cfg.particles.flightRate.low : this.cfg.particles.flightRate.high;
          this.emberAccum += eRate * dt;
          const eN = Math.floor(this.emberAccum);
          if (eN > 0) {
            this.emberAccum -= eN;
            this.vfx.emitSparks(_v2, eN, {
              color: 0xffb030, color2: C.emberCool,
              speed: 2.6, spread: 0.75, size: 0.48, life: 0.72, gravity: -2.2, drag: 0.94, alpha: 0.82,
            });
          }

          const sRate = this.isLow ? this.cfg.particles.smokeRate.low : this.cfg.particles.smokeRate.high;
          this.smokeAccum += sRate * dt;
          const sN = Math.floor(this.smokeAccum);
          if (sN > 0) {
            this.smokeAccum -= sN;
            this.vfx.emitSmoke(_v2, sN, {
              color: C.smokeHot, color2: C.smokeCool,
              speed: 1.6, spread: 0.7, size: 2.6, life: 0.95, gravity: 1.1, alpha: 0.22,
            });
          }
        }
        return true;
      }

      // ==================== PHASE 4 & 5: IMPACT (0.12s) + AFTERMATH (0.85s) ====================
      if (!this.impactTriggered) {
        this.impactTriggered = true;
        this._playImpactAudio();
        this._spawnImpactVisuals();
        // Trigger damage ONCE at exact impact moment + subtle shake!
        this.onImpact?.(this.targetPos.clone(), this.cfg.damage.radius);
        this.onShake?.(this.cfg.shake.impactStrength);
      }

      this.impactAge += dt;
      const postDur = this.cfg.phases.impact + this.cfg.phases.aftermath;
      const postP = Math.min(1, this.impactAge / postDur);

      // Phoenix body dissolves smoothly across the brief 0.12s impact window
      if (t < this.tImpactEnd) {
        const ip = (t - this.tFlightEnd) / this.cfg.phases.impact;
        this.rootGroup.scale.setScalar(S.flightScale * (1.0 + ip * 0.22));
        this.rig.setVisuals(Math.max(0, 1.0 - ip * 1.1), 1.35 * (1 - ip), t);
      } else {
        this.rootGroup.visible = false;
      }

      // Ribbons drift softly upward & fade out naturally instead of popping off!
      const ribbonFade = Math.max(0, 1 - Math.pow(postP * 1.35, 1.4));
      this.leftRibbon.driftFade(dt, 1.2);
      this.rightRibbon.driftFade(dt, 1.2);
      this.tailRibbon.driftFade(dt, 1.5);
      this.tailCoreRibbon.driftFade(dt, 1.5);
      this.leftRibbon.rebuild(camera, t, ribbonFade * 0.90, 1.0 - postP * 0.35);
      this.rightRibbon.rebuild(camera, t, ribbonFade * 0.90, 1.0 - postP * 0.35);
      this.tailRibbon.rebuild(camera, t, ribbonFade * 0.88, 1.0 - postP * 0.25);
      this.tailCoreRibbon.rebuild(camera, t, ribbonFade * 0.82, 1.0 - postP * 0.30);

      // Update rolling impact flame shells & fast-decaying warm localized light
      if (this.impactGroup) {
        const innerP = Math.min(1, this.impactAge / 0.28);
        const innerMat = this.impactMats[0];
        innerMat.uniforms.uTime.value = t;
        innerMat.uniforms.uDissolve.value = innerP * 0.72;
        innerMat.uniforms.uAlpha.value = Math.sin(Math.min(1, innerP * 4.0) * Math.PI * 0.5) * Math.pow(1 - innerP, 1.4) * 0.92;
        this.impactInner.scale.setScalar(0.8 + Math.pow(innerP, 0.55) * 2.1);

        const outerMat = this.impactMats[1];
        outerMat.uniforms.uTime.value = t;
        outerMat.uniforms.uDissolve.value = Math.pow(postP, 1.15) * 0.85;
        outerMat.uniforms.uAlpha.value = Math.sin(Math.min(1, postP * 5.0) * Math.PI * 0.5) * Math.pow(1 - postP, 1.25) * 0.86;
        this.impactOuter.scale.setScalar(1.1 + Math.pow(postP, 0.52) * 3.4);
        this.impactOuter.position.y = postP * 1.45;

        const ringP = Math.min(1, this.impactAge / 0.58);
        const ringMat = this.impactMats[2];
        ringMat.uniforms.uTime.value = t;
        ringMat.uniforms.uAlpha.value = Math.pow(1 - ringP, 1.5) * 0.85;
        this.impactRing.scale.setScalar(1.4 + Math.pow(ringP, 0.6) * 5.2);
      }

      // Brief localized impact light decays rapidly over 0.36s so courtyard never stays over-lit
      const lightP = Math.min(1, this.impactAge / this.cfg.lighting.impactDecayDur);
      this.light.position.copy(this.targetPos).add(_v3.set(0, 1.6, 0));
      this.light.intensity = this.cfg.lighting.impactPeak * Math.pow(1 - lightP, 2.2);

      if (t >= this.tTotal) {
        this.done = true;
        return false;
      }
      return true;
    }

    dispose() {
      this.scene.remove(this.rootGroup);
      this.rig.dispose();
      this.leftRibbon.dispose();
      this.rightRibbon.dispose();
      this.tailRibbon.dispose();
      this.tailCoreRibbon.dispose();
      this.scene.remove(this.light);
      if (this.impactGroup) {
        this.scene.remove(this.impactGroup);
        for (let i = 0; i < this.impactGeos.length; i++) this.impactGeos[i].dispose();
        for (let i = 0; i < this.impactMats.length; i++) this.impactMats[i].dispose();
      }
    }
  }

  // ==================== PHOENIX VFX SYSTEM MANAGER ====================
  class PhoenixVFXSystem {
    constructor(scene, cfgOverrides = {}) {
      this.scene = scene;
      this.cfg = Object.assign({}, PHOENIX_VFX_CONFIG, cfgOverrides);
      this.instances = [];
      this.phoenixProto = null;
      this.phoenixNormScale = 0.0042;
      this.modelReady = false;

      // Shared flame texture (loaded once, reused across every cast, never disposed per cast!)
      this.flameTex = new THREE.TextureLoader().load(this.cfg.flameTexPath);
      this.flameTex.wrapS = THREE.RepeatWrapping;
      this.flameTex.wrapT = THREE.RepeatWrapping;

      this._preloadPhoenixModel();
    }

    _preloadPhoenixModel() {
      const loader = window.PBRKit?.getGLTFLoader?.();
      if (!loader) return;
      loader.load(
        this.cfg.modelPath,
        (gltf) => {
          const root = gltf.scene;
          root.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(root);
          const size = box.getSize(new THREE.Vector3());
          // Wingspan runs along Z in bind pose (~964 units)
          const span = Math.max(size.z, size.x, 0.001);
          this.phoenixNormScale = this.cfg.scale.wingspanMeters / span;
          this.phoenixProto = root;
          this.modelReady = true;
        },
        undefined,
        () => {
          // Gracefully stays on layered stylized phoenix fallback if GLB unavailable
          this.modelReady = false;
        }
      );
    }

    setQuality(mode) {
      this.cfg.quality = mode === 'low' ? 'low' : 'high';
    }

    spawn(startPos, targetPos, opts = {}) {
      // Enforce maxConcurrent limit cleanly by reclaiming oldest cast before spawning!
      while (this.instances.length >= this.cfg.maxConcurrent) {
        const oldest = this.instances.shift();
        oldest.dispose();
      }
      const inst = new PhoenixCastInstance(this, startPos, targetPos, opts);
      this.instances.push(inst);
      return inst;
    }

    update(dt, camera) {
      for (let i = this.instances.length - 1; i >= 0; i--) {
        const alive = this.instances[i].update(dt, camera);
        if (!alive) {
          this.instances[i].dispose();
          this.instances.splice(i, 1);
        }
      }
    }

    get activeCount() {
      return this.instances.length;
    }
  }

  window.PHOENIX_VFX_CONFIG = PHOENIX_VFX_CONFIG;
  window.PhoenixVFXSystem = PhoenixVFXSystem;
})();
