// Cinematic Golden-Crimson Solar Phoenix Avatar VFX ("II · 凤凰涅槃" Grand Showcase)
// Asset Attribution:
//   - Phoenix 3D Model: "Real-time Bones Demo: Phoenix Bird" (assets/models/phoenix_bird.glb) — CC-BY-4.0
//   - Effekseer Official Textures (MIT/CC0): eff_MagicCircle2.png, eff_FlameRadiation.png, eff_Flame01.png, eff_Shock_wave_ring001.png, eff_Line01.png
//   - Kenney Particle Pack (CC0): k_fire_01.png, k_twirl_02.png
(function () {
  const PHOENIX_VFX_CONFIG = {
    quality: (typeof window !== 'undefined' && /[?&]quality=low/i.test(window.location.search)) ? 'low' : 'high',
    maxConcurrent: 3,
    modelPath: 'assets/models/phoenix_bird.glb',
    studioPath: 'assets/vfx/studio/',

    phases: {
      charge: 0.24,     // 蓄力：法杖前方展开金色涅槃圣阵，火凤轮廓炽燃凝聚
      unfurl: 0.18,     // 展翼：7.4m 巨型金红火凤破阵展翅，凤鸣震荡
      flight: 0.68,     // 飞行：中低空视野正中大弧度加速俯冲，厚实金红丝带划破长空
      impact: 0.16,     // 命中：14m 旋转涅槃火柱冲天爆发 + 地面圣阵冲击环 + 凤翼虚影展开
      aftermath: 0.92,  // 余波：火柱逐层蚀刻消散、地面熔岩灼痕留存
    },

    scale: {
      wingspanMeters: 7.4, // Heroic, commanding screen-presence wingspan!
      chargeStart: 0.34,
      unfurlStart: 0.68,
      flightScale: 1.0,
    },

    colors: {
      bodyTint: 0xffa638,
      emissiveWarm: 0xff5a10,
      innerFlame: 0xffe896,
      midFlame: 0xff6a12,
      outerFlame: 0xa81204,
      wingTrailCore: 0xffeba0,
      wingTrailEdge: 0xff7c14,
      tailCore: 0xffe07a,
      tailMid: 0xff520c,
      tailEdge: 0x920e04,
      emberHot: 0xffb838,
      emberCool: 0x8f1604,
      smokeHot: 0x361610,
      smokeCool: 0x140c0e,
      scorchGlow: 0xe84c0e,
      lightColor: 0xff8826,
    },

    ribbons: {
      sampleInterval: 0.006,
      wingSamples: { high: 56, low: 24 },
      wingHalfWidth: 0.34,
      tailSamples: { high: 56, low: 24 },
      tailHalfWidth: 1.32,
      flowSpeedWing: 3.4,
      flowSpeedTail: 4.4,
    },

    particles: {
      // Minimal, refined accent embers only — let sculpted 3D Phoenix, Fire Pillar & Ribbons lead!
      chargeRate: { high: 12, low: 5 },
      flightRate: { high: 10, low: 4 },
      impactEmbers: { high: 18, low: 8 },
      impactSmoke:  { high: 7,  low: 3 },
    },

    lighting: {
      chargeIntensity: 1.6,
      flightIntensity: 2.6,
      impactPeak: 5.0,
      distance: 18,
      impactDecayDur: 0.42,
    },

    shake: {
      impactStrength: 0.26,
    },

    flight: {
      minArcLift: 1.35,      // Lower, heroic eye-level flight path so Phoenix fills center view!
      arcLiftFactor: 0.09,
      lateralCurveRatio: 0.18,
      flapHz: 5.0,
      bankAmount: 0.36,
    },

    damage: {
      radius: 8.5,
    },
  };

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
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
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
          float along = vUv.x;
          float across = abs(vUv.y - 0.5) * 2.0;

          vec2 flowUv = vec2(along * (3.2 + uIsTail * 1.8) - uTime * uFlowSpd, vUv.y * 2.4);
          float n1 = fbm(flowUv);
          float n2 = noise(flowUv * 2.6 + vec2(-uTime * 1.9, 2.4));
          vec4 ts = texture2D(uTex, vec2(fract(along * 1.8 - uTime * uFlowSpd * 0.4), vUv.y));
          float texVal = max(ts.r, max(ts.g, ts.b)) * ts.a;

          float forkMask = 1.0;
          if (uIsTail > 0.5) {
            float centerCut = smoothstep(0.0, 0.24, across) + (1.0 - smoothstep(0.36, 0.86, along));
            forkMask = clamp(centerCut, 0.42, 1.0);
          }

          float headSoft = smoothstep(0.0, 0.04, along);
          float tailFade = pow(max(0.0, 1.0 - along), 1.12);
          float edgeNoise = (n1 - 0.48) * (0.36 + along * 0.48);
          float widthMask = smoothstep(1.0, 0.06, across + edgeNoise);
          float wisps = smoothstep(0.08 + along * 0.30, 0.78, n1 * 0.62 + n2 * 0.24 + texVal * 0.28);

          float energy = widthMask * forkMask * tailFade * headSoft * (0.76 + wisps * 0.52);
          if (energy < 0.015) discard;

          float hotCore = smoothstep(0.66, 0.02, across) * (1.0 - along * 0.58);
          vec3 col = mix(uEdge, uMid, clamp(energy * 1.2 + n2 * 0.25, 0.0, 1.0));
          col = mix(col, uCore, clamp(hotCore * (0.88 + texVal * 0.18), 0.0, 1.0));
          float alpha = clamp(energy * (0.94 + hotCore * 0.22) * uAlpha, 0.0, 0.96);
          gl_FragColor = vec4(col * (1.28 + hotCore * 0.48), alpha);
        }
      `,
    });
  }

  function createFirePillarMat(tex, innerCol, midCol, outerCol, scrollSpd, additive) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime:     { value: 0 },
        uAlpha:    { value: 1.0 },
        uDissolve: { value: 0.0 },
        uTex:      { value: tex },
        uInner:    { value: new THREE.Color(innerCol) },
        uMid:      { value: new THREE.Color(midCol) },
        uOuter:    { value: new THREE.Color(outerCol) },
        uScroll:   { value: scrollSpd },
      },
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        uniform float uDissolve;
        uniform sampler2D uTex;
        uniform vec3 uInner;
        uniform vec3 uMid;
        uniform vec3 uOuter;
        uniform float uScroll;
        varying vec2 vUv;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                     mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }

        void main() {
          vec2 uv1 = vec2(fract(vUv.x * 2.5 + uTime * 0.42), fract(vUv.y * 1.4 - uTime * uScroll));
          vec4 s = texture2D(uTex, uv1);
          float texM = max(s.r, max(s.g, s.b)) * s.a;
          float n = noise(vec2(vUv.x * 7.0 + uTime * 1.8, vUv.y * 5.0 - uTime * uScroll * 2.2));
          float vFade = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.62, 1.0, vUv.y));
          float field = (texM * 0.62 + n * 0.52) * vFade;
          float mask = smoothstep(uDissolve, uDissolve + 0.30, field);
          if (mask < 0.02) discard;

          vec3 col = mix(uOuter, uMid, smoothstep(0.15, 0.58, field));
          col = mix(col, uInner, smoothstep(0.55, 0.90, field) * (1.0 - uDissolve * 0.65));
          gl_FragColor = vec4(col * 1.32, clamp(mask * uAlpha, 0.0, 0.95));
        }
      `,
    });
  }

  function createRuneDiscMat(tex, edgeCol, midCol, coreCol, spinSpd) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime:     { value: 0 },
        uAlpha:    { value: 1.0 },
        uDissolve: { value: 0.0 },
        uTex:      { value: tex },
        uEdge:     { value: new THREE.Color(edgeCol) },
        uMid:      { value: new THREE.Color(midCol) },
        uCore:     { value: new THREE.Color(coreCol) },
        uSpin:     { value: spinSpd },
      },
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        uniform float uDissolve;
        uniform sampler2D uTex;
        uniform vec3 uEdge;
        uniform vec3 uMid;
        uniform vec3 uCore;
        uniform float uSpin;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv - 0.5;
          float a = uTime * uSpin;
          float cs = cos(a), sn = sin(a);
          vec2 ruv = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs) + 0.5;
          if (ruv.x < 0.01 || ruv.x > 0.99 || ruv.y < 0.01 || ruv.y > 0.99) discard;
          vec4 s = texture2D(uTex, ruv);
          float m = max(s.r, max(s.g, s.b)) * s.a;
          m *= smoothstep(uDissolve, uDissolve + 0.25, m);
          if (m < 0.02) discard;
          vec3 col = mix(uEdge, uMid, smoothstep(0.1, 0.55, m));
          col = mix(col, uCore, smoothstep(0.6, 0.95, m));
          gl_FragColor = vec4(col * 1.28, clamp(m * uAlpha, 0.0, 0.95));
        }
      `,
    });
  }

  function createTaperedPillarGeo(rBot, rTop, height, segs = 28) {
    const geo = new THREE.CylinderGeometry(rTop, rBot, height, segs, 10, true);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const hn = Math.max(0, Math.min(1, (y + height * 0.5) / height));
      const flare = 1.0 + Math.pow(hn, 1.6) * 0.55 - Math.sin(hn * Math.PI) * 0.14;
      const twist = hn * 1.35;
      const cs = Math.cos(twist), sn = Math.sin(twist);
      pos.setXYZ(i, (x * cs - z * sn) * flare, y + height * 0.5, (x * sn + z * cs) * flare);
    }
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }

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
        for (let i = limit; i >= 1; i--) this.points[i].copy(this.points[i - 1]);
        this.points[0].copy(worldPos);
        if (this.count < this.maxSamples) this.count++;
      } else {
        this.points[0].copy(worldPos);
      }
    }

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
        if (_tangent.lengthSq() < 1e-6) _tangent.set(0, 0, 1); else _tangent.normalize();

        _toCam.subVectors(camPos, curr);
        if (_toCam.lengthSq() < 1e-6) _toCam.set(0, 1, 0); else _toCam.normalize();

        _side.crossVectors(_tangent, _toCam);
        if (_side.lengthSq() < 1e-6) _side.set(1, 0, 0); else _side.normalize();

        const frac = i / (n - 1);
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

  function createRiggedPhoenixInstance(prototypeScene, normScale, cfg) {
    const wrapper = new THREE.Group();
    const cloned = cloneSkinnedScene(prototypeScene);
    cloned.rotation.y = -Math.PI * 0.5;
    cloned.scale.setScalar(normScale);
    cloned.position.set(0, -0.35, 0.35);
    wrapper.add(cloned);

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
        cm.color = new THREE.Color(0xffffff);
        cm.emissive = new THREE.Color(0xff4206);
        cm.emissiveIntensity = 0.65;
        cm.roughness = 0.34;
        cm.metalness = 0.18;
        cm.blending = THREE.NormalBlending;
        // True Pure Red-Gold Fire Phoenix Shader Remap: converts every feather pixel (removing all green/pink from source texture!)
        // into a blazing Deep Crimson -> Scarlet Flame -> Molten Imperial Gold fire gradient + Golden Fresnel Wing-Rim Glow!
        cm.userData.uFireGlow = { value: 1.0 };
        cm.onBeforeCompile = (shader) => {
          shader.uniforms.uFireGlow = cm.userData.uFireGlow;
          shader.fragmentShader = 'uniform float uFireGlow;\n' + shader.fragmentShader;
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <map_fragment>',
            `
            #include <map_fragment>
            {
              float plumLum = clamp(dot(diffuseColor.rgb, vec3(0.32, 0.56, 0.12)), 0.0, 1.0);
              vec3 cDeepRed  = vec3(0.46, 0.02, 0.005);
              vec3 cCrimson  = vec3(0.98, 0.16, 0.015);
              vec3 cGold     = vec3(1.00, 0.78, 0.18);
              vec3 fireCol   = mix(cDeepRed, cCrimson, smoothstep(0.08, 0.50, plumLum));
              fireCol        = mix(fireCol, cGold, smoothstep(0.48, 0.92, plumLum));
              diffuseColor.rgb = fireCol;
            }
            `
          );
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <emissivemap_fragment>',
            `
            #include <emissivemap_fragment>
            {
              float fRim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.0);
              float lumE = clamp(dot(diffuseColor.rgb, vec3(0.4, 0.5, 0.1)), 0.0, 1.0);
              vec3 rimCol = mix(vec3(1.0, 0.24, 0.02), vec3(1.0, 0.84, 0.26), smoothstep(0.25, 0.85, lumE + fRim * 0.5));
              totalEmissiveRadiance = rimCol * (0.48 + lumE * 0.65 + fRim * 1.15) * uFireGlow;
            }
            `
          );
        };
        cm.customProgramCacheKey = () => 'phoenix_pure_red_gold_v2';
        clonedMats.push(cm);
        return cm;
      });
      obj.material = Array.isArray(obj.material) ? replaced : replaced[0];
    });

    const bonesByName = {};
    const restQuat = new Map();
    cloned.traverse((o) => {
      if (o.isBone) {
        bonesByName[o.name] = o;
        restQuat.set(o, o.quaternion.clone());
      }
    });

    const bL0 = bonesByName['B_Left_Wing_0_070'], bL1 = bonesByName['B_Left_Wing_1_071'], bL2 = bonesByName['B_Left_Wing_2_072'];
    const bL6 = bonesByName['B_Left_Wing_6_073'], bL7 = bonesByName['B_Left_Wing_7_074'], bLTip = bonesByName['B_Left_Wing_8_075'] || bL7;
    const bR0 = bonesByName['B_Right_Wing_0_079'], bR1 = bonesByName['B_Right_Wing_1_080'], bR2 = bonesByName['B_Right_Wing_2_084'];
    const bR6 = bonesByName['B_Right_Wing_6_085'], bR7 = bonesByName['B_Right_Wing_7_086'], bRTip = bonesByName['B_Right_Wing_8_087'] || bR7;
    const bSpine = bonesByName['B_Spine_02'], bNeck0 = bonesByName['b_Neck_0_03'], bNeck1 = bonesByName['b_Neck_1_04'], bHead = bonesByName['b_Head_06'];

    const tailChain = ['B_Tail_0_029','B_Tail_1_030','B_Tail_2_031','B_Tail_3_032','B_Tail_4_033','B_Tail_5_034'].map((n) => bonesByName[n]).filter(Boolean);
    const plumeChains = [
      ['B_Hair_22_040','B_Hair_23_041','B_Hair_24_042','B_Hair_25_043','B_Hair_26_044','B_Hair_27_045'],
      ['B_Hair_28_046','B_Hair_29_047','B_Hair_30_048','B_Hair_31_049','B_Hair_32_050','B_Hair_33_051'],
      ['B_Hair_39_052','B_Hair_40_053','B_Hair_41_054','B_Hair_42_055','B_Hair_43_056'],
      ['B_Hair_34_057','B_Hair_35_058','B_Hair_36_059','B_Hair_37_060'],
    ].map((names) => names.map((n) => bonesByName[n]).filter(Boolean));

    const leftTipAnchor = new THREE.Object3D();
    const rightTipAnchor = new THREE.Object3D();
    const tailAnchor = new THREE.Object3D();
    if (bLTip) bLTip.add(leftTipAnchor); else { leftTipAnchor.position.set(-3.4, 0.1, 0); wrapper.add(leftTipAnchor); }
    if (bRTip) bRTip.add(rightTipAnchor); else { rightTipAnchor.position.set(3.4, 0.1, 0); wrapper.add(rightTipAnchor); }
    if (tailChain[1]) tailChain[1].add(tailAnchor); else { tailAnchor.position.set(0, 0, -1.6); wrapper.add(tailAnchor); }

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
      leftTip: leftTipAnchor,
      rightTip: rightTipAnchor,
      tailAnchor,
      updateBones: (phase, phaseP, age, flapHz) => {
        let sh = 0, mid = 0, tip = 0, sweep = 0;
        if (phase === 'charge') {
          sh = -0.42 + Math.sin(age * 9.0) * 0.05; mid = -0.32; tip = -0.20; sweep = 0.35;
        } else if (phase === 'unfurl') {
          const e = 1 - Math.pow(1 - phaseP, 3);
          sh = THREE.MathUtils.lerp(-0.42, 0.56, e);
          mid = THREE.MathUtils.lerp(-0.32, 0.30, e);
          tip = THREE.MathUtils.lerp(-0.20, 0.18, e);
          sweep = THREE.MathUtils.lerp(0.25, -0.08, e);
        } else {
          const w = age * Math.PI * 2 * flapHz;
          sh = Math.sin(w) * 0.48 + 0.10;
          mid = Math.sin(w - 0.55) * 0.36;
          tip = Math.sin(w - 1.15) * 0.30;
          sweep = Math.cos(w) * 0.09;
        }
        applyBoneDelta(bL0, 0, sweep, sh); applyBoneDelta(bL1, 0, 0, mid * 0.65); applyBoneDelta(bL2, 0, 0, mid); applyBoneDelta(bL6, 0, 0, tip * 0.8); applyBoneDelta(bL7, 0, 0, tip);
        applyBoneDelta(bR0, 0, -sweep, -sh); applyBoneDelta(bR1, 0, 0, -mid * 0.65); applyBoneDelta(bR2, 0, 0, -mid); applyBoneDelta(bR6, 0, 0, -tip * 0.8); applyBoneDelta(bR7, 0, 0, -tip);

        const nb = phase === 'unfurl' ? -0.18 * Math.sin(phaseP * Math.PI) : Math.sin(age * Math.PI * 2 * flapHz - 0.6) * 0.08;
        applyBoneDelta(bSpine, 0, 0, nb * 0.45); applyBoneDelta(bNeck0, 0, 0, nb * 0.7); applyBoneDelta(bNeck1, 0, 0, -nb * 0.4); applyBoneDelta(bHead, 0, 0, -nb * 0.5);

        for (let i = 0; i < tailChain.length; i++) {
          const wv = Math.sin(age * 9.0 - i * 0.75) * (0.09 + i * 0.025);
          applyBoneDelta(tailChain[i], 0, wv * 0.35, wv);
        }
        for (let c = 0; c < plumeChains.length; c++) {
          const ch = plumeChains[c], ss = c % 2 === 0 ? 1 : -1;
          for (let j = 0; j < ch.length; j++) {
            const wv = Math.sin(age * 10.0 - j * 0.8 + c * 1.1) * (0.11 + j * 0.03);
            applyBoneDelta(ch[j], 0, wv * 0.5 * ss, wv);
          }
        }
      },
      setVisuals: (alpha, emissiveMult) => {
        const a = THREE.MathUtils.clamp(alpha, 0, 1);
        for (let i = 0; i < clonedMats.length; i++) {
          clonedMats[i].opacity = a;
          clonedMats[i].emissiveIntensity = emissiveMult;
          if (clonedMats[i].userData?.uFireGlow) clonedMats[i].userData.uFireGlow.value = emissiveMult;
          clonedMats[i].depthWrite = a > 0.65;
        }
      },
      dispose: () => {
        for (let i = 0; i < clonedSkeletons.length; i++) clonedSkeletons[i].dispose?.();
        for (let i = 0; i < clonedMats.length; i++) clonedMats[i].dispose();
      },
    };
  }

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

      const P = this.cfg.phases;
      this.tChargeEnd = P.charge;
      this.tUnfurlEnd = this.tChargeEnd + P.unfurl;
      this.tFlightEnd = this.tUnfurlEnd + P.flight;
      this.tImpactEnd = this.tFlightEnd + P.impact;
      this.tTotal     = this.tImpactEnd + P.aftermath;

      this.startPos = startPos.clone();
      this.targetPos = targetPos.clone();
      const flightVec = _v0.subVectors(this.targetPos, this.startPos);
      const flightDist = Math.max(6.0, flightVec.length());
      const fwdDir = flightVec.clone().normalize();

      // Launch cleanly 2.8m ahead of staff so the 7.4m Phoenix opens dramatically in full view!
      this.launchPos = this.startPos.clone().addScaledVector(fwdDir, 2.8);
      this.launchPos.y = Math.max(2.4, this.launchPos.y + 0.35);

      _right.crossVectors(fwdDir, _worldUp);
      if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0); else _right.normalize();

      const sideSign = Math.random() > 0.5 ? 1 : -1;
      const arcLift = Math.max(this.cfg.flight.minArcLift, flightDist * this.cfg.flight.arcLiftFactor);
      const latAmp = Math.min(4.6, flightDist * this.cfg.flight.lateralCurveRatio);

      const p0 = this.launchPos.clone();
      const p1 = this.launchPos.clone().lerp(this.targetPos, 0.32)
        .addScaledVector(_right, sideSign * latAmp * 0.9)
        .add(new THREE.Vector3(0, arcLift * 0.9, 0));
      const p2 = this.launchPos.clone().lerp(this.targetPos, 0.70)
        .addScaledVector(_right, -sideSign * latAmp * 0.35)
        .add(new THREE.Vector3(0, arcLift * 0.45, 0));
      const p3 = this.targetPos.clone();
      p3.y = Math.max(0.8, Math.min(4.2, p3.y));

      this.curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
      this.sideSign = sideSign;

      // Launch Effekseer Golden Rebirth Gate behind the Phoenix as it materializes!
      this.launchGateMat = createRuneDiscMat(manager.texCircle, 0xc84808, 0xffb830, 0xfff6d2, 2.4);
      this.launchGateGeo = new THREE.PlaneGeometry(5.6, 5.6);
      this.launchGate = new THREE.Mesh(this.launchGateGeo, this.launchGateMat);
      this.launchGate.position.copy(this.launchPos);
      this.launchGate.lookAt(this.targetPos);
      this.launchGate.renderOrder = 11;
      this.scene.add(this.launchGate);

      this.rootGroup = new THREE.Group();
      this.rootGroup.position.copy(this.launchPos);
      this.scene.add(this.rootGroup);

      if (manager.phoenixProto) {
        this.rig = createRiggedPhoenixInstance(manager.phoenixProto, manager.phoenixNormScale, this.cfg);
        this.rootGroup.add(this.rig.root);
      } else {
        this.rig = null;
      }

      this._orientAlongCurve(0.01, 0);

      const wingSamples = this.isLow ? this.cfg.ribbons.wingSamples.low : this.cfg.ribbons.wingSamples.high;
      const tailSamples = this.isLow ? this.cfg.ribbons.tailSamples.low : this.cfg.ribbons.tailSamples.high;
      const C = this.cfg.colors;

      this.leftRibbon = new HistoryRibbonTrail(
        this.scene, wingSamples, this.cfg.ribbons.wingHalfWidth,
        createFlameRibbonMaterial(manager.texFlame, {
          coreColor: C.wingTrailCore, midColor: C.wingTrailEdge, edgeColor: C.outerFlame,
          flowSpeed: this.cfg.ribbons.flowSpeedWing, additive: true, isTail: false,
        }), 13
      );
      this.rightRibbon = new HistoryRibbonTrail(
        this.scene, wingSamples, this.cfg.ribbons.wingHalfWidth,
        createFlameRibbonMaterial(manager.texFlame, {
          coreColor: C.wingTrailCore, midColor: C.wingTrailEdge, edgeColor: C.outerFlame,
          flowSpeed: this.cfg.ribbons.flowSpeedWing, additive: true, isTail: false,
        }), 13
      );
      this.tailRibbon = new HistoryRibbonTrail(
        this.scene, tailSamples, this.cfg.ribbons.tailHalfWidth,
        createFlameRibbonMaterial(manager.texFlameRad, {
          coreColor: C.tailCore, midColor: C.tailMid, edgeColor: C.tailEdge,
          flowSpeed: this.cfg.ribbons.flowSpeedTail, additive: false, isTail: true,
        }), 12
      );
      this.tailCoreRibbon = new HistoryRibbonTrail(
        this.scene, tailSamples, this.cfg.ribbons.tailHalfWidth * 0.56,
        createFlameRibbonMaterial(manager.texFlame, {
          coreColor: C.innerFlame, midColor: C.wingTrailEdge, edgeColor: C.midFlame,
          flowSpeed: this.cfg.ribbons.flowSpeedTail * 1.15, additive: true, isTail: true,
        }), 13
      );

      this.light = new THREE.PointLight(C.lightColor, 0.3, this.cfg.lighting.distance, 1.8);
      this.light.position.copy(this.launchPos);
      this.scene.add(this.light);

      this.emberAccum = 0;
      this.impactGroup = null;
      this.impactMats = [];
      this.impactGeos = [];
      this.impactAge = 0;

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
      if (!this.audio || !this.audio.ctx || this.audio.muted) return;
      this.audio._tone?.('sawtooth', 740, 1180, 0.22, 0.09, 0);
      this.audio._tone?.('triangle', 1180, 880, 0.36, 0.10, 0.12);
      this.audio._noise?.(0.32, 'bandpass', 1100, 380, 0.24, 0.02);
    }
    _playImpactAudio() {
      if (!this.audio || !this.audio.ctx || this.audio.muted) return;
      this.audio._tone?.('sine', 135, 34, 0.45, 0.38, 0);
      this.audio._noise?.(0.55, 'lowpass', 950, 160, 0.28, 0);
    }

    _orientAlongCurve(u, bankAngle) {
      const clampedU = THREE.MathUtils.clamp(u, 0.001, 0.999);
      this.curve.getTangent(clampedU, _tangent);
      if (_tangent.lengthSq() < 1e-6) _tangent.set(0, 0, -1); else _tangent.normalize();
      _right.crossVectors(_worldUp, _tangent);
      if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0); else _right.normalize();
      _up.crossVectors(_tangent, _right).normalize();
      _mat4.makeBasis(_right, _up, _tangent);
      this.rootGroup.quaternion.setFromRotationMatrix(_mat4);
      if (Math.abs(bankAngle) > 1e-4) {
        _qDelta.setFromAxisAngle(_v2.set(0, 0, 1), bankAngle);
        this.rootGroup.quaternion.multiply(_qDelta);
      }
    }

    // GRAND PHOENIX REBIRTH IMPACT: Towering 14m Sculpted Fire Pillar + Expanding Effekseer Solar Rune + Shockwave Ring!
    _spawnImpactVisuals() {
      const ground = new THREE.Vector3(this.targetPos.x, 0.36, this.targetPos.z);
      const C = this.cfg.colors;

      this.impactGroup = new THREE.Group();
      this.impactGroup.position.copy(ground);

      // 1) Towering 14m Outer Crimson-Orange Rotating Fire Pillar (NormalBlending for rich fiery depth!)
      const outerGeo = createTaperedPillarGeo(1.6, 5.2, 14.5, this.isLow ? 18 : 28);
      const outerMat = createFirePillarMat(this.mgr.texFlameRad, C.midFlame, C.outerFlame, C.smokeHot, 1.85, false);
      const outerPillar = new THREE.Mesh(outerGeo, outerMat);
      outerPillar.renderOrder = 13;

      // 2) Blazing 12m Inner Golden Solar Plasma Pillar (AdditiveBlending)
      const innerGeo = createTaperedPillarGeo(0.95, 2.8, 12.5, this.isLow ? 16 : 24);
      const innerMat = createFirePillarMat(this.mgr.texFlame, C.innerFlame, C.midFlame, C.outerFlame, 2.6, true);
      const innerPillar = new THREE.Mesh(innerGeo, innerMat);
      innerPillar.renderOrder = 14;

      // 3) Colossal 16m Ground Solar Rune Seal (Effekseer MagicCircle2)
      const sealGeo = new THREE.PlaneGeometry(16, 16);
      sealGeo.rotateX(-Math.PI * 0.5);
      const sealMat = createRuneDiscMat(this.mgr.texCircle, C.outerFlame, C.midFlame, C.innerFlame, 1.35);
      const sealMesh = new THREE.Mesh(sealGeo, sealMat);
      sealMesh.position.y = 0.04;
      sealMesh.renderOrder = 12;

      // 4) Expanding Effekseer Shockwave Ring
      const ringGeo = new THREE.PlaneGeometry(1, 1);
      ringGeo.rotateX(-Math.PI * 0.5);
      const ringMat = createRuneDiscMat(this.mgr.texShockRing, C.outerFlame, C.midFlame, C.innerFlame, -0.8);
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.y = 0.08;
      ringMesh.renderOrder = 14;

      this.impactGroup.add(sealMesh, outerPillar, innerPillar, ringMesh);
      this.scene.add(this.impactGroup);

      this.impOuter = outerPillar;
      this.impInner = innerPillar;
      this.impSeal = sealMesh;
      this.impRing = ringMesh;
      this.impactGeos.push(outerGeo, innerGeo, sealGeo, ringGeo);
      this.impactMats.push(outerMat, innerMat, sealMat, ringMat);

      if (this.vfx) {
        const emberN = this.isLow ? this.cfg.particles.impactEmbers.low : this.cfg.particles.impactEmbers.high;
        const smokeN = this.isLow ? this.cfg.particles.impactSmoke.low : this.cfg.particles.impactSmoke.high;
        this.vfx.emitSparks(this.targetPos, emberN, {
          color: C.emberHot, color2: C.emberCool, speed: 9.5, spread: 1.4, size: 0.72, life: 0.9, gravity: -4.5, alpha: 0.85,
        });
        this.vfx.emitSmoke(ground, smokeN, {
          color: C.smokeHot, color2: C.smokeCool, speed: 4.5, spread: 2.2, size: 5.0, life: 1.35, alpha: 0.28,
        });
        this.vfx.spawnScorchDecal?.(ground, { color: C.scorchGlow, size: 9.5, duration: 4.8 });
      }
    }

    update(dt, camera) {
      if (this.done) return false;
      this.age += dt;
      const t = this.age;
      const C = this.cfg.colors;
      const S = this.cfg.scale;
      const sampleInt = this.cfg.ribbons.sampleInterval;

      // Update launch golden rebirth gate across charge -> unfurl -> early flight
      this.launchGateMat.uniforms.uTime.value = t;
      const gatePop = Math.min(1, t / 0.18);
      const gateFade = t > 0.46 ? Math.max(0, 1 - (t - 0.46) / 0.35) : 1.0;
      this.launchGate.scale.setScalar(Math.max(0.01, gatePop * (0.8 + t * 0.35)));
      this.launchGateMat.uniforms.uAlpha.value = gatePop * gateFade * 0.92;
      this.launchGateMat.uniforms.uDissolve.value = (1 - gateFade) * 0.85;

      // PHASE 1: CHARGE
      if (t < this.tChargeEnd) {
        const p = t / this.tChargeEnd;
        const ease = p * p * (3 - 2 * p);
        this.rootGroup.position.copy(this.launchPos);
        this.rootGroup.scale.setScalar(THREE.MathUtils.lerp(S.chargeStart, S.unfurlStart, ease));
        this._orientAlongCurve(0.01, 0);
        this.rig?.updateBones('charge', p, t, this.cfg.flight.flapHz);
        this.rig?.setVisuals(0.28 + 0.72 * ease, 0.35 + 0.85 * ease);
        this.light.position.copy(this.rootGroup.position);
        this.light.intensity = this.cfg.lighting.chargeIntensity * ease;
        return true;
      }

      // PHASE 2: UNFURL
      if (t < this.tUnfurlEnd) {
        if (!this.unfurlPlayed) { this.unfurlPlayed = true; this._playUnfurlAudio(); }
        const p = (t - this.tChargeEnd) / this.cfg.phases.unfurl;
        const ease = 1 - Math.pow(1 - p, 3);
        this.rootGroup.position.copy(this.launchPos);
        this.rootGroup.scale.setScalar(THREE.MathUtils.lerp(S.unfurlStart, S.flightScale, ease));
        this._orientAlongCurve(0.02, 0);
        this.rig?.updateBones('unfurl', p, t, this.cfg.flight.flapHz);
        this.rig?.setVisuals(1.0, 1.15 + Math.sin(p * Math.PI) * 0.35);
        this.light.position.copy(this.rootGroup.position);
        this.light.intensity = this.cfg.lighting.chargeIntensity + ease * 1.1;

        if (this.rig) {
          this.rootGroup.updateMatrixWorld(true);
          this.leftRibbon.pushPoint(this.rig.leftTip.getWorldPosition(_v0), dt, sampleInt);
          this.rightRibbon.pushPoint(this.rig.rightTip.getWorldPosition(_v1), dt, sampleInt);
          this.tailRibbon.pushPoint(this.rig.tailAnchor.getWorldPosition(_v2), dt, sampleInt);
          this.tailCoreRibbon.pushPoint(_v2, dt, sampleInt);
          this.leftRibbon.rebuild(camera, t, ease * 0.95, 0.9);
          this.rightRibbon.rebuild(camera, t, ease * 0.95, 0.9);
          this.tailRibbon.rebuild(camera, t, ease * 0.92, 0.9);
          this.tailCoreRibbon.rebuild(camera, t, ease * 0.88, 0.9);
        }
        return true;
      }

      // PHASE 3: FLIGHT
      if (t < this.tFlightEnd) {
        const p = (t - this.tUnfurlEnd) / this.cfg.phases.flight;
        const u = Math.min(1, p * p * 0.42 + p * 0.58);
        this.curve.getPoint(u, _v0);
        this.rootGroup.position.copy(_v0);
        this.rootGroup.scale.setScalar(S.flightScale);
        const bank = Math.sin(u * Math.PI * 2.0) * this.cfg.flight.bankAmount * this.sideSign;
        this._orientAlongCurve(u, bank);

        this.rig?.updateBones('flight', p, t, this.cfg.flight.flapHz);
        this.rig?.setVisuals(1.0, 1.05 + Math.sin(t * 14.0) * 0.14);
        this.light.position.copy(_v0);
        this.light.intensity = this.cfg.lighting.flightIntensity;

        if (this.rig) {
          this.rootGroup.updateMatrixWorld(true);
          this.leftRibbon.pushPoint(this.rig.leftTip.getWorldPosition(_v0), dt, sampleInt);
          this.rightRibbon.pushPoint(this.rig.rightTip.getWorldPosition(_v1), dt, sampleInt);
          this.tailRibbon.pushPoint(this.rig.tailAnchor.getWorldPosition(_v2), dt, sampleInt);
          this.tailCoreRibbon.pushPoint(_v2, dt, sampleInt);
          this.leftRibbon.rebuild(camera, t, 0.96, 1.0);
          this.rightRibbon.rebuild(camera, t, 0.96, 1.0);
          this.tailRibbon.rebuild(camera, t, 0.94, 1.0);
          this.tailCoreRibbon.rebuild(camera, t, 0.90, 1.0);

          const eRate = this.isLow ? this.cfg.particles.flightRate.low : this.cfg.particles.flightRate.high;
          this.emberAccum += eRate * dt;
          const eN = Math.floor(this.emberAccum);
          if (eN > 0 && this.vfx) {
            this.emberAccum -= eN;
            this.vfx.emitSparks(_v2, eN, {
              color: C.emberHot, color2: C.emberCool, speed: 2.2, spread: 0.7, size: 0.42, life: 0.65, gravity: -1.8, alpha: 0.78,
            });
          }
        }
        return true;
      }

      // PHASE 4 & 5: GRAND REBIRTH FIRE PILLAR IMPACT + AFTERMATH
      if (!this.impactTriggered) {
        this.impactTriggered = true;
        this._playImpactAudio();
        this._spawnImpactVisuals();
        this.onImpact?.(this.targetPos.clone(), this.cfg.damage.radius);
        this.onShake?.(this.cfg.shake.impactStrength);
      }

      this.impactAge += dt;
      const postDur = this.cfg.phases.impact + this.cfg.phases.aftermath;
      const postP = Math.min(1, this.impactAge / postDur);

      if (t < this.tImpactEnd) {
        const ip = (t - this.tFlightEnd) / this.cfg.phases.impact;
        this.rootGroup.scale.setScalar(S.flightScale * (1.0 + ip * 0.25));
        this.rig?.setVisuals(Math.max(0, 1.0 - ip * 1.15), 1.45 * (1 - ip));
      } else {
        this.rootGroup.visible = false;
      }

      const ribFade = Math.max(0, 1 - Math.pow(postP * 1.3, 1.4));
      this.leftRibbon.driftFade(dt, 1.4);
      this.rightRibbon.driftFade(dt, 1.4);
      this.tailRibbon.driftFade(dt, 1.8);
      this.tailCoreRibbon.driftFade(dt, 1.8);
      this.leftRibbon.rebuild(camera, t, ribFade * 0.9, 1.0 - postP * 0.3);
      this.rightRibbon.rebuild(camera, t, ribFade * 0.9, 1.0 - postP * 0.3);
      this.tailRibbon.rebuild(camera, t, ribFade * 0.9, 1.0 - postP * 0.25);
      this.tailCoreRibbon.rebuild(camera, t, ribFade * 0.85, 1.0 - postP * 0.3);

      if (this.impactGroup) {
        const rise = Math.min(1, this.impactAge / 0.16);
        const fade = Math.max(0, 1 - Math.pow(postP, 1.35));

        const outerMat = this.impactMats[0];
        outerMat.uniforms.uTime.value = t;
        outerMat.uniforms.uAlpha.value = fade * 0.92;
        outerMat.uniforms.uDissolve.value = Math.pow(postP, 1.2) * 0.85;
        this.impOuter.scale.set(0.6 + rise * 0.55 + postP * 0.35, Math.max(0.05, rise * (1.0 + postP * 0.22)), 0.6 + rise * 0.55 + postP * 0.35);
        this.impOuter.rotation.y = t * 2.2;

        const innerMat = this.impactMats[1];
        innerMat.uniforms.uTime.value = t;
        innerMat.uniforms.uAlpha.value = Math.max(0, 1 - postP * 1.45) * 0.95;
        innerMat.uniforms.uDissolve.value = postP * 0.9;
        this.impInner.scale.set(0.5 + rise * 0.6, Math.max(0.05, rise * 1.1), 0.5 + rise * 0.6);
        this.impInner.rotation.y = -t * 3.4;

        const sealMat = this.impactMats[2];
        sealMat.uniforms.uTime.value = t;
        sealMat.uniforms.uAlpha.value = fade * 0.90;
        sealMat.uniforms.uDissolve.value = postP * 0.82;
        this.impSeal.scale.setScalar(0.35 + Math.pow(rise, 0.5) * 0.75);

        const ringP = Math.min(1, this.impactAge / 0.55);
        const ringMat = this.impactMats[3];
        ringMat.uniforms.uTime.value = t;
        ringMat.uniforms.uAlpha.value = (1 - ringP) * 0.92;
        ringMat.uniforms.uDissolve.value = ringP * 0.75;
        this.impRing.scale.setScalar(2.0 + Math.pow(ringP, 0.5) * 16.5);
      }

      const lightP = Math.min(1, this.impactAge / this.cfg.lighting.impactDecayDur);
      this.light.position.copy(this.targetPos).add(_v3.set(0, 2.2, 0));
      this.light.intensity = this.cfg.lighting.impactPeak * Math.pow(1 - lightP, 2.2);

      if (t >= this.tTotal) { this.done = true; return false; }
      return true;
    }

    dispose() {
      this.scene.remove(this.launchGate);
      this.launchGateGeo.dispose();
      this.launchGateMat.dispose();
      this.scene.remove(this.rootGroup);
      this.rig?.dispose();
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

  class PhoenixVFXSystem {
    constructor(scene, cfgOverrides = {}) {
      this.scene = scene;
      this.cfg = Object.assign({}, PHOENIX_VFX_CONFIG, cfgOverrides);
      this.instances = [];
      this.phoenixProto = null;
      this.phoenixNormScale = 0.0076;
      this.modelReady = false;

      const tl = new THREE.TextureLoader();
      const loadRep = (f) => {
        const tx = tl.load(this.cfg.studioPath + f);
        tx.wrapS = THREE.RepeatWrapping; tx.wrapT = THREE.RepeatWrapping;
        return tx;
      };
      this.texFlame     = loadRep('eff_Flame01.png');
      this.texFlameRad  = loadRep('eff_FlameRadiation.png');
      this.texCircle    = tl.load(this.cfg.studioPath + 'eff_MagicCircle2.png');
      this.texShockRing = tl.load(this.cfg.studioPath + 'eff_Shock_wave_ring001.png');

      this._preloadPhoenixModel();
    }

    _preloadPhoenixModel() {
      const loader = window.PBRKit?.getGLTFLoader?.();
      if (!loader) return;
      loader.load(this.cfg.modelPath, (gltf) => {
        const root = gltf.scene;
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const span = Math.max(size.z, size.x, 0.001);
        this.phoenixNormScale = this.cfg.scale.wingspanMeters / span;
        this.phoenixProto = root;
        this.modelReady = true;
      });
    }

    setQuality(mode) { this.cfg.quality = mode === 'low' ? 'low' : 'high'; }

    spawn(startPos, targetPos, opts = {}) {
      while (this.instances.length >= this.cfg.maxConcurrent) {
        this.instances.shift().dispose();
      }
      const inst = new PhoenixCastInstance(this, startPos, targetPos, opts);
      this.instances.push(inst);
      return inst;
    }

    update(dt, camera) {
      for (let i = this.instances.length - 1; i >= 0; i--) {
        if (!this.instances[i].update(dt, camera)) {
          this.instances[i].dispose();
          this.instances.splice(i, 1);
        }
      }
    }

    get activeCount() { return this.instances.length; }
  }

  window.PHOENIX_VFX_CONFIG = PHOENIX_VFX_CONFIG;
  window.PhoenixVFXSystem = PhoenixVFXSystem;
})();
