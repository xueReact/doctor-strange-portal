// Photorealistic Cinema-Grade GPU Particle & Volumetric Shader VFX Engine
// Zero pixel-art! 5,000 Additive HDR Spark/Ember/Stardust Particles + 700 Soft Volumetric Smoke Billows
// + Shadertoy 3D FBM Fireball Domes + Multi-Branch High-Voltage 3D Lightning + Relativistic Black Holes + Dynamic Lights
(function () {
  // Smooth, infinitely sharp procedural photorealistic particle shader (hot white core + rich saturated corona + subtle diffraction star!)
  const ADD_PARTICLE_VERT = `
    attribute vec3 aColor;
    attribute float aSize;
    attribute float aAlpha;
    attribute float aKind; // 0 = soft ember/glow, 1 = crisp star spark, 2 = electric streak
    uniform float uPixelRatio;
    varying vec3 vColor;
    varying float vAlpha;
    varying float vKind;
    void main() {
      vColor = aColor;
      vAlpha = aAlpha;
      vKind = aKind;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = clamp(aSize * uPixelRatio * (380.0 / max(1.5, -mv.z)), 0.0, 220.0);
      gl_Position = projectionMatrix * mv;
    }
  `;

  const ADD_PARTICLE_FRAG = `
    varying vec3 vColor;
    varying float vAlpha;
    varying float vKind;
    void main() {
      if (vAlpha < 0.008) discard;
      vec2 p = (gl_PointCoord - 0.5) * 2.0;
      float r = length(p);
      if (r > 1.0) discard;

      float core = exp(-r * r * 9.5);
      float halo = exp(-r * 3.1) * (1.0 - r);
      float shape = core * 1.45 + halo * 0.85;

      // Subtle 4-point optical lens flare cross on crisp star sparks
      if (vKind > 0.5 && vKind < 1.5) {
        float crossX = exp(-abs(p.y) * 14.0) * exp(-abs(p.x) * 2.6);
        float crossY = exp(-abs(p.x) * 14.0) * exp(-abs(p.y) * 2.6);
        shape += (crossX + crossY) * 0.55 * (1.0 - r);
      } else if (vKind >= 1.5) {
        // High-energy crackling diamond plasma spark
        float d = (abs(p.x) + abs(p.y));
        shape = exp(-d * 4.2) * 1.5 + halo * 0.6;
      }

      // Photorealistic blackbody white-hot center fading to rich outer hue
      vec3 col = mix(vColor, vec3(1.0, 0.98, 0.94), clamp(core * 0.82, 0.0, 1.0));
      float outA = clamp(shape * vAlpha, 0.0, 1.0);
      if (outA < 0.008) discard;
      gl_FragColor = vec4(col * (1.35 + core * 0.95) * outA, outA);
    }
  `;

  // Soft photorealistic volumetric smoke cloud puff shader
  const SMOKE_VERT = `
    attribute vec3 aColor;
    attribute float aSize;
    attribute float aAlpha;
    attribute float aRot;
    uniform float uPixelRatio;
    varying vec3 vColor;
    varying float vAlpha;
    varying float vRot;
    void main() {
      vColor = aColor;
      vAlpha = aAlpha;
      vRot = aRot;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = clamp(aSize * uPixelRatio * (460.0 / max(2.0, -mv.z)), 0.0, 320.0);
      gl_Position = projectionMatrix * mv;
    }
  `;

  const SMOKE_FRAG = `
    varying vec3 vColor;
    varying float vAlpha;
    varying float vRot;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    void main() {
      if (vAlpha < 0.008) discard;
      vec2 p = (gl_PointCoord - 0.5) * 2.0;
      float r = length(p);
      if (r > 1.0) discard;
      float cs = cos(vRot), sn = sin(vRot);
      vec2 rp = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);
      float n = noise(rp * 2.6 + 3.1) * 0.65 + noise(rp * 5.2 - 1.4) * 0.35;
      float billow = smoothstep(1.0, 0.12, r + (n - 0.5) * 0.42);
      float a = billow * vAlpha;
      if (a < 0.01) discard;
      // Subtle top-lit shading for 3D cloud volume
      vec3 shaded = vColor * (0.72 + 0.45 * clamp(-p.y * 0.5 + 0.5, 0.0, 1.0) + n * 0.25);
      gl_FragColor = vec4(shaded, a);
    }
  `;

  // 3D FBM Volumetric Plasma / Fireball / Supernova Dome Shader
  function createVolumetricSphereMat(cInner, cMid, cOuter) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime:   { value: 0 },
        uAlpha:  { value: 1.0 },
        uInner:  { value: new THREE.Color(cInner) },
        uMid:    { value: new THREE.Color(cMid) },
        uOuter:  { value: new THREE.Color(cOuter) },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vPos;
        void main() {
          vPos = position;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        uniform vec3 uInner;
        uniform vec3 uMid;
        uniform vec3 uOuter;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vPos;

        float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float noise(vec3 p) {
          vec3 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }
        float fbm(vec3 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.04; a *= 0.5; }
          return v;
        }

        void main() {
          float fres = 1.0 - abs(dot(normalize(vNormal), normalize(vViewDir)));
          float n = fbm(vPos * 2.8 - vec3(0.0, uTime * 3.4, uTime * 1.4));
          float n2 = fbm(vPos * 5.2 + vec3(uTime * 2.2, -uTime * 2.6, 0.0));
          float turb = clamp(n * 0.65 + n2 * 0.55, 0.0, 1.2);
          float rim = pow(clamp(fres, 0.0, 1.0), 1.35);

          vec3 col = mix(uOuter, uMid, clamp(turb * 1.15, 0.0, 1.0));
          col = mix(col, uInner, clamp(pow(turb, 2.2) + rim * 0.75, 0.0, 1.0));
          float energy = (0.35 + rim * 1.25) * (0.55 + turb * 0.95);
          float a = clamp(energy * uAlpha, 0.0, 1.0);
          if (a < 0.01) discard;
          gl_FragColor = vec4(col * (1.25 + rim * 0.8), a);
        }
      `,
    });
  }

  // Colossal Expanding Shockwave Ring Shader (for Meteor, Lightning, Frost & Supernova impacts!)
  function createShockwaveRingMat(colorHex) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime:  { value: 0 },
        uAlpha: { value: 1.0 },
        uColor: { value: new THREE.Color(colorHex) },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);
          float ripple = 0.03 * sin(ang * 14.0 + uTime * 12.0) + 0.02 * cos(ang * 23.0 - uTime * 9.0);
          float outer = exp(-abs(r - (0.86 + ripple)) * 22.0);
          float inner = exp(-abs(r - (0.64 - ripple)) * 18.0) * 0.55;
          float wave = (outer + inner) * smoothstep(1.0, 0.88, r);
          vec3 col = mix(uColor, vec3(1.0, 0.98, 0.94), clamp(outer * 0.75, 0.0, 1.0));
          float a = clamp(wave * uAlpha, 0.0, 1.0);
          if (a < 0.01) discard;
          gl_FragColor = vec4(col * 1.8, a);
        }
      `,
    });
  }

  // Doctor Strange / Celestial Volumetric Sacred Mandala Shader (High-Res Procedural GLSL)
  function createSacredMandalaMat(colorHex) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime:  { value: 0 },
        uAlpha: { value: 1.0 },
        uColor: { value: new THREE.Color(colorHex) },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        uniform vec3 uColor;
        varying vec2 vUv;
        float ring(float r, float rad, float w) { return smoothstep(w, 0.0, abs(r - rad)); }
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float a = atan(p.y, p.x);
          float a1 = a + uTime * 1.1;
          float a2 = a - uTime * 1.65;

          float r1 = ring(r, 0.92, 0.022) + ring(r, 0.82, 0.015) + ring(r, 0.56, 0.018);
          float runes = ring(r, 0.87, 0.045) * smoothstep(0.25, 0.8, sin(a1 * 24.0) * sin(a1 * 6.0));
          // Rotating sacred 6-point hexagram
          float hex1 = ring(r * cos(mod(a1, 1.0472) - 0.5236), 0.48, 0.018) * step(r, 0.82);
          float hex2 = ring(r * cos(mod(a2 + 0.5236, 1.0472) - 0.5236), 0.48, 0.018) * step(r, 0.82);
          float glow = exp(-abs(r - 0.87) * 9.0) * 0.45 + exp(-r * 4.5) * 0.65;

          float mask = clamp(r1 + runes * 0.9 + (hex1 + hex2) * 0.85 + glow, 0.0, 1.5);
          vec3 col = mix(uColor, vec3(1.0, 0.98, 0.88), clamp(mask * 0.45, 0.0, 1.0));
          float outA = clamp(mask * uAlpha, 0.0, 1.0);
          if (outA < 0.01) discard;
          gl_FragColor = vec4(col * 1.65, outA);
        }
      `,
    });
  }

  class CinematicVFXEngine {
    constructor(scene) {
      this.scene = scene;
      this.maxAdd = 5000;
      this.maxSmoke = 700;
      this.addCursor = 0;
      this.smokeCursor = 0;
      this._tmpCol = new THREE.Color();
      this._tmpVec = new THREE.Vector3();

      this.addLayer = this._createAdditiveLayer(this.maxAdd);
      this.smokeLayer = this._createSmokeLayer(this.maxSmoke);

      // Active volumetric meshes, lightning arcs, projectiles, shockwaves, black holes
      this.effects = [];
      // Active gravity attractors / vortex fields affecting live particles!
      this.fields = [];

      // 3 Pooled Real-Time Dynamic PointLights so spells genuinely illuminate the 3D scene & mirror lake!
      this.flashLights = [];
      for (let i = 0; i < 3; i++) {
        const l = new THREE.PointLight(0xffffff, 0, 130, 1.6);
        scene.add(l);
        this.flashLights.push({ light: l, life: 0, maxLife: 1, peak: 0 });
      }
      this.lightCursor = 0;

      // Shared geometries (zero allocation per spell!)
      this.unitSphereGeo = new THREE.SphereGeometry(1, 28, 22);
      this.unitPlaneGeo = new THREE.PlaneGeometry(1, 1);
    }

    _createAdditiveLayer(maxCount) {
      const pos = new Float32Array(maxCount * 3);
      const col = new Float32Array(maxCount * 3);
      const sz = new Float32Array(maxCount);
      const alp = new Float32Array(maxCount);
      const kind = new Float32Array(maxCount);
      const meta = new Array(maxCount);
      for (let i = 0; i < maxCount; i++) {
        meta[i] = {
          active: false, vx: 0, vy: 0, vz: 0, grav: 0, drag: 0.96, swirl: 0,
          life: 0, maxLife: 1, baseSize: 1, grow: 0, maxAlpha: 1,
          c1: new THREE.Color(), c2: new THREE.Color(),
        };
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('aColor',   new THREE.BufferAttribute(col, 3));
      geo.setAttribute('aSize',    new THREE.BufferAttribute(sz, 1));
      geo.setAttribute('aAlpha',   new THREE.BufferAttribute(alp, 1));
      geo.setAttribute('aKind',    new THREE.BufferAttribute(kind, 1));

      const mat = new THREE.ShaderMaterial({
        uniforms: { uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.4) } },
        vertexShader: ADD_PARTICLE_VERT,
        fragmentShader: ADD_PARTICLE_FRAG,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const points = new THREE.Points(geo, mat);
      points.frustumCulled = false;
      points.renderOrder = 14;
      this.scene.add(points);
      return { maxCount, pos, col, sz, alp, kind, meta, geo, points };
    }

    _createSmokeLayer(maxCount) {
      const pos = new Float32Array(maxCount * 3);
      const col = new Float32Array(maxCount * 3);
      const sz = new Float32Array(maxCount);
      const alp = new Float32Array(maxCount);
      const rot = new Float32Array(maxCount);
      const meta = new Array(maxCount);
      for (let i = 0; i < maxCount; i++) {
        meta[i] = {
          active: false, vx: 0, vy: 0, vz: 0, grav: 1.5, drag: 0.92, rotSpd: 0,
          life: 0, maxLife: 2, baseSize: 5, grow: 1.6, maxAlpha: 0.45,
          c1: new THREE.Color(), c2: new THREE.Color(),
        };
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('aColor',   new THREE.BufferAttribute(col, 3));
      geo.setAttribute('aSize',    new THREE.BufferAttribute(sz, 1));
      geo.setAttribute('aAlpha',   new THREE.BufferAttribute(alp, 1));
      geo.setAttribute('aRot',     new THREE.BufferAttribute(rot, 1));

      const mat = new THREE.ShaderMaterial({
        uniforms: { uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.4) } },
        vertexShader: SMOKE_VERT,
        fragmentShader: SMOKE_FRAG,
        transparent: true,
        blending: THREE.NormalBlending,
        depthWrite: false,
      });
      const points = new THREE.Points(geo, mat);
      points.frustumCulled = false;
      points.renderOrder = 11;
      this.scene.add(points);
      return { maxCount, pos, col, sz, alp, rot, meta, geo, points };
    }

    // Trigger real-time dynamic PointLight flash on the 3D world!
    flashLight(pos, colorHex, peakIntensity = 18, duration = 0.9) {
      const slot = this.flashLights[this.lightCursor];
      this.lightCursor = (this.lightCursor + 1) % this.flashLights.length;
      slot.light.position.copy(pos);
      slot.light.color.setHex(colorHex);
      slot.light.intensity = peakIntensity;
      slot.peak = peakIntensity;
      slot.life = 0;
      slot.maxLife = duration;
    }

    // Emit glowing photorealistic HDR particles (sparks, embers, plasma, ice crystals, stardust!)
    emitSparks(origin, count, opts = {}) {
      const L = this.addLayer;
      const c1 = new THREE.Color(opts.color !== undefined ? opts.color : 0xffcc55);
      const c2 = new THREE.Color(opts.color2 !== undefined ? opts.color2 : 0xff4400);
      const speed = opts.speed !== undefined ? opts.speed : 22;
      const spread = opts.spread !== undefined ? opts.spread : 2.0;
      const size = opts.size !== undefined ? opts.size : 2.2;
      const life = opts.life !== undefined ? opts.life : 1.3;
      const grav = opts.gravity !== undefined ? opts.gravity : -9.0;
      const drag = opts.drag !== undefined ? opts.drag : 0.955;
      const grow = opts.grow !== undefined ? opts.grow : -0.35;
      const kind = opts.kind !== undefined ? opts.kind : 1.0;
      const upBias = opts.upBias !== undefined ? opts.upBias : 0.35;
      const swirl = opts.swirl || 0;
      const ringRadius = opts.ringRadius || 0;
      const alpha = opts.alpha !== undefined ? opts.alpha : 0.95;

      for (let n = 0; n < count; n++) {
        const i = this.addCursor;
        this.addCursor = (this.addCursor + 1) % this.maxAdd;
        const m = L.meta[i];
        m.active = true;
        m.life = 0;
        m.maxLife = life * (0.55 + Math.random() * 0.85);
        m.baseSize = size * (0.45 + Math.random() * 1.15);
        m.grav = grav;
        m.drag = drag;
        m.grow = grow;
        m.swirl = swirl;
        m.maxAlpha = alpha;
        m.c1.copy(c1);
        m.c2.copy(c2);

        const a = Math.random() * Math.PI * 2;
        if (ringRadius > 0) {
          const r = ringRadius * (0.75 + Math.random() * 0.45);
          L.pos[i * 3]     = origin.x + Math.cos(a) * r;
          L.pos[i * 3 + 1] = origin.y + (Math.random() - 0.5) * spread;
          L.pos[i * 3 + 2] = origin.z + Math.sin(a) * r;
          const spd = speed * (0.5 + Math.random() * 0.85);
          m.vx = Math.cos(a) * spd;
          m.vy = (Math.random() - 0.15) * spd * 0.38 + upBias * spd;
          m.vz = Math.sin(a) * spd;
        } else {
          const elev = (Math.random() - 0.35) * Math.PI;
          const spd = speed * (0.25 + Math.random() * 1.15);
          m.vx = Math.cos(a) * Math.cos(elev) * spd;
          m.vy = upBias * spd + Math.sin(elev) * spd * 0.72;
          m.vz = Math.sin(a) * Math.cos(elev) * spd;
          L.pos[i * 3]     = origin.x + (Math.random() - 0.5) * spread;
          L.pos[i * 3 + 1] = origin.y + (Math.random() - 0.5) * spread;
          L.pos[i * 3 + 2] = origin.z + (Math.random() - 0.5) * spread;
        }

        L.col[i * 3] = c1.r; L.col[i * 3 + 1] = c1.g; L.col[i * 3 + 2] = c1.b;
        L.sz[i] = m.baseSize;
        L.alp[i] = alpha;
        L.kind[i] = kind;
      }
    }

    // Emit soft volumetric billowing smoke & atmospheric mist
    emitSmoke(origin, count, opts = {}) {
      const L = this.smokeLayer;
      const c1 = new THREE.Color(opts.color !== undefined ? opts.color : 0x5c4234);
      const c2 = new THREE.Color(opts.color2 !== undefined ? opts.color2 : 0x1a181c);
      const speed = opts.speed !== undefined ? opts.speed : 11;
      const spread = opts.spread !== undefined ? opts.spread : 4.5;
      const size = opts.size !== undefined ? opts.size : 9.0;
      const life = opts.life !== undefined ? opts.life : 2.3;
      const alpha = opts.alpha !== undefined ? opts.alpha : 0.44;
      const grav = opts.gravity !== undefined ? opts.gravity : 2.4;

      for (let n = 0; n < count; n++) {
        const i = this.smokeCursor;
        this.smokeCursor = (this.smokeCursor + 1) % this.maxSmoke;
        const m = L.meta[i];
        m.active = true;
        m.life = 0;
        m.maxLife = life * (0.7 + Math.random() * 0.65);
        m.baseSize = size * (0.65 + Math.random() * 0.8);
        m.grav = grav;
        m.drag = 0.915;
        m.grow = 1.65;
        m.maxAlpha = alpha;
        m.rotSpd = (Math.random() - 0.5) * 0.85;
        m.c1.copy(c1);
        m.c2.copy(c2);

        const a = Math.random() * Math.PI * 2;
        const spd = speed * (0.3 + Math.random() * 0.9);
        m.vx = Math.cos(a) * spd;
        m.vy = (0.35 + Math.random() * 0.65) * spd;
        m.vz = Math.sin(a) * spd;

        L.pos[i * 3]     = origin.x + (Math.random() - 0.5) * spread;
        L.pos[i * 3 + 1] = origin.y + (Math.random() - 0.3) * spread;
        L.pos[i * 3 + 2] = origin.z + (Math.random() - 0.5) * spread;
        L.col[i * 3] = c1.r; L.col[i * 3 + 1] = c1.g; L.col[i * 3 + 2] = c1.b;
        L.sz[i] = m.baseSize;
        L.alp[i] = alpha;
        L.rot[i] = Math.random() * Math.PI * 2;
      }
    }

    // Add a live gravity/vortex force field that physically pulls or swirls all nearby particles!
    addForceField(pos, opts = {}) {
      this.fields.push({
        pos: pos.clone(),
        radius: opts.radius || 38,
        pull: opts.pull !== undefined ? opts.pull : 32,   // + pulls inward, - pushes outward
        swirl: opts.swirl !== undefined ? opts.swirl : 24,
        lift: opts.lift || 0,
        age: 0,
        duration: opts.duration || 2.6,
      });
    }

    // Spawn colossal 3D FBM Volumetric Fireball / Plasma Dome
    spawnVolumetricSphere(pos, opts = {}) {
      const mat = createVolumetricSphereMat(
        opts.inner !== undefined ? opts.inner : 0xfff8d6,
        opts.mid   !== undefined ? opts.mid   : 0xff7718,
        opts.outer !== undefined ? opts.outer : 0xb81a04
      );
      const mesh = new THREE.Mesh(this.unitSphereGeo, mat);
      mesh.position.copy(pos);
      mesh.renderOrder = 15;
      this.scene.add(mesh);
      this.effects.push({
        kind: 'sphere',
        mesh, mat,
        age: 0,
        duration: opts.duration || 1.45,
        rStart: opts.rStart || 2.5,
        rEnd: opts.rEnd || 22.0,
        riseSpeed: opts.riseSpeed || 2.5,
      });
    }

    // Spawn colossal Expanding Shockwave Ring (ground or billboard!)
    spawnShockwaveRing(pos, opts = {}) {
      const mat = createShockwaveRingMat(opts.color !== undefined ? opts.color : 0xffaa44);
      const mesh = new THREE.Mesh(this.unitPlaneGeo, mat);
      mesh.position.copy(pos);
      if (opts.horizontal !== false) {
        mesh.rotation.x = -Math.PI * 0.5;
      }
      mesh.renderOrder = 13;
      this.scene.add(mesh);
      this.effects.push({
        kind: 'ring',
        mesh, mat,
        horizontal: opts.horizontal !== false,
        age: 0,
        duration: opts.duration || 1.1,
        rStart: opts.rStart || 3.0,
        rEnd: opts.rEnd || 44.0,
      });
    }

    // Spawn High-Res Rotating Sacred Runic Mandala (Doctor Strange / Time-Wind aesthetic!)
    spawnSacredMandala(pos, opts = {}) {
      const mat = createSacredMandalaMat(opts.color !== undefined ? opts.color : 0x52ffbb);
      const mesh = new THREE.Mesh(this.unitPlaneGeo, mat);
      mesh.position.copy(pos);
      if (opts.horizontal) mesh.rotation.x = -Math.PI * 0.5;
      mesh.scale.setScalar(opts.scale || 24);
      mesh.renderOrder = 13;
      this.scene.add(mesh);
      this.effects.push({
        kind: 'mandala',
        mesh, mat,
        horizontal: Boolean(opts.horizontal),
        age: 0,
        duration: opts.duration || 2.2,
        scale: opts.scale || 24,
      });
    }

    // Spawn Photorealistic Multi-Branch 3D High-Voltage Lightning Bolt (Sky-to-Ground!)
    spawnLightningBolt(startPos, endPos, opts = {}) {
      const group = new THREE.Group();
      const coreCol = opts.coreColor !== undefined ? opts.coreColor : 0xffffff;
      const glowCol = opts.glowColor !== undefined ? opts.glowColor : 0x4cc8ff;
      const branches = opts.branches !== undefined ? opts.branches : 7;

      const buildJaggedLine = (a, b, segs, jitter, radius, colorHex, opacity) => {
        const pts = [];
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const p = new THREE.Vector3().lerpVectors(a, b, t);
          if (i > 0 && i < segs) {
            const amp = Math.sin(t * Math.PI) * jitter;
            p.x += (Math.random() - 0.5) * amp;
            p.y += (Math.random() - 0.5) * amp * 0.35;
            p.z += (Math.random() - 0.5) * amp;
          }
          pts.push(p);
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const geo = new THREE.TubeGeometry(curve, segs * 2, radius, 6, false);
        const mat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.renderOrder = 16;
        group.add(mesh);
        return pts;
      };

      // Main blazing white core + thick glowing plasma outer sheath!
      const mainPts = buildJaggedLine(startPos, endPos, 16, opts.jitter || 7.5, opts.radius || 0.42, coreCol, 1.0);
      buildJaggedLine(startPos, endPos, 16, (opts.jitter || 7.5) * 0.8, (opts.radius || 0.42) * 2.6, glowCol, 0.48);

      // Forked secondary high-voltage arcs tearing outward into the air!
      for (let b = 0; b < branches; b++) {
        const idx = 2 + Math.floor(Math.random() * (mainPts.length - 4));
        const origin = mainPts[idx];
        const forkEnd = origin.clone().add(new THREE.Vector3(
          (Math.random() - 0.5) * 24,
          -8 - Math.random() * 18,
          (Math.random() - 0.5) * 24
        ));
        buildJaggedLine(origin, forkEnd, 7, 4.2, (opts.radius || 0.42) * 0.45, coreCol, 0.88);
        buildJaggedLine(origin, forkEnd, 7, 4.2, (opts.radius || 0.42) * 1.35, glowCol, 0.38);
      }

      this.scene.add(group);
      this.effects.push({
        kind: 'lightning',
        group,
        age: 0,
        duration: opts.duration || 0.52,
      });
    }

    // Spawn Falling Flaming Meteor Projectile with continuous particle stream -> Colossal Detonation!
    spawnMeteor(startPos, endPos, opts = {}) {
      const mat = createVolumetricSphereMat(0xffffea, 0xff8822, 0xdd2200);
      const mesh = new THREE.Mesh(this.unitSphereGeo, mat);
      mesh.position.copy(startPos);
      mesh.scale.setScalar(opts.radius || 3.8);
      mesh.renderOrder = 15;
      this.scene.add(mesh);

      this.effects.push({
        kind: 'meteor',
        mesh, mat,
        start: startPos.clone(),
        end: endPos.clone(),
        age: 0,
        duration: opts.duration || 0.92,
        onImpact: opts.onImpact || null,
      });
    }

    // Spawn Colossal Shadertoy Relativistic Black Hole + Live Particle Singularity Vortex!
    spawnBlackHole(pos, opts = {}) {
      const mat = window.MagicVFXAtlas.createShadertoyBlackHoleMat();
      const size = opts.size || 28.0;
      const mesh = new THREE.Mesh(this.unitPlaneGeo, mat);
      mesh.position.copy(pos);
      mesh.scale.setScalar(size);
      mesh.renderOrder = 16;
      this.scene.add(mesh);

      const dur = opts.duration || 2.85;
      this.addForceField(pos, { radius: 52, pull: 46, swirl: 38, duration: dur });

      this.effects.push({
        kind: 'blackhole',
        mesh, mat,
        pos: pos.clone(),
        size,
        age: 0,
        duration: dur,
        onCollapse: opts.onCollapse || null,
      });
    }

    // Spawn Sustained Swirling Particle Vortex / Blizzard / Tornado!
    spawnVortexEmitter(pos, opts = {}) {
      const dur = opts.duration || 3.2;
      this.addForceField(pos, {
        radius: opts.radius || 36,
        pull: opts.pull || 14,
        swirl: opts.swirl || 44,
        lift: opts.lift || 18,
        duration: dur,
      });
      this.effects.push({
        kind: 'vortex',
        pos: pos.clone(),
        age: 0,
        duration: dur,
        color1: opts.color1 || 0x7effcc,
        color2: opts.color2 || 0x22ccaa,
        smokeColor: opts.smokeColor || null,
        rate: opts.rate || 460,
        radius: opts.radius || 16,
        height: opts.height || 34,
        particleSize: opts.particleSize || 2.4,
      });
    }

    update(dt, camera) {
      if (dt <= 0) {
        // Frozen time: still keep billboards facing camera so you can orbit around frozen explosions in 3D!
        if (camera) {
          for (let i = 0; i < this.effects.length; i++) {
            const fx = this.effects[i];
            if (fx.kind === 'blackhole' || (fx.kind === 'ring' && !fx.horizontal) || (fx.kind === 'mandala' && !fx.horizontal)) {
              fx.mesh.quaternion.copy(camera.quaternion);
            }
          }
        }
        return;
      }

      // 1) Update dynamic flash PointLights
      for (let i = 0; i < this.flashLights.length; i++) {
        const fl = this.flashLights[i];
        if (fl.life < fl.maxLife) {
          fl.life += dt;
          const p = Math.min(1, fl.life / fl.maxLife);
          fl.light.intensity = fl.peak * Math.pow(1 - p, 2.1);
        } else {
          fl.light.intensity = 0;
        }
      }

      // 2) Step active force fields
      for (let i = this.fields.length - 1; i >= 0; i--) {
        this.fields[i].age += dt;
        if (this.fields[i].age >= this.fields[i].duration) this.fields.splice(i, 1);
      }

      // 3) Step 5,000 Additive HDR Particles (with real force-field vortex & attractor physics!)
      const A = this.addLayer;
      let anyAdd = false;
      const tmpCol = this._tmpCol;
      for (let i = 0; i < this.maxAdd; i++) {
        const m = A.meta[i];
        if (!m.active) continue;
        anyAdd = true;
        m.life += dt;
        if (m.life >= m.maxLife) {
          m.active = false;
          A.alp[i] = 0;
          A.sz[i] = 0;
          continue;
        }
        const p = m.life / m.maxLife;
        let px = A.pos[i * 3], py = A.pos[i * 3 + 1], pz = A.pos[i * 3 + 2];

        // Apply active vortex / black-hole gravity fields
        for (let f = 0; f < this.fields.length; f++) {
          const fld = this.fields[f];
          const dx = fld.pos.x - px, dy = fld.pos.y - py, dz = fld.pos.z - pz;
          const distSq = dx * dx + dy * dy + dz * dz + 4.0;
          if (distSq < fld.radius * fld.radius) {
            const dist = Math.sqrt(distSq);
            const falloff = 1.0 - dist / fld.radius;
            const nx = dx / dist, ny = dy / dist, nz = dz / dist;
            m.vx += (nx * fld.pull - nz * fld.swirl) * falloff * dt;
            m.vy += (ny * fld.pull + fld.lift) * falloff * dt;
            m.vz += (nz * fld.pull + nx * fld.swirl) * falloff * dt;
          }
        }

        m.vy += m.grav * dt;
        const damp = Math.pow(m.drag, dt * 60);
        m.vx *= damp; m.vy *= damp; m.vz *= damp;
        px += m.vx * dt; py += m.vy * dt; pz += m.vz * dt;
        // Soft bounce off mirror ocean/floor surface!
        if (py < 0.25) { py = 0.25; m.vy = Math.abs(m.vy) * 0.35; }

        A.pos[i * 3] = px; A.pos[i * 3 + 1] = py; A.pos[i * 3 + 2] = pz;
        A.sz[i] = Math.max(0.15, m.baseSize * (1 + p * m.grow));
        A.alp[i] = Math.sin(Math.min(1, p * 6) * Math.PI * 0.5) * Math.pow(1 - p, 1.35) * m.maxAlpha;
        tmpCol.copy(m.c1).lerp(m.c2, p);
        A.col[i * 3] = tmpCol.r; A.col[i * 3 + 1] = tmpCol.g; A.col[i * 3 + 2] = tmpCol.b;
      }
      if (anyAdd) {
        A.geo.attributes.position.needsUpdate = true;
        A.geo.attributes.aColor.needsUpdate = true;
        A.geo.attributes.aSize.needsUpdate = true;
        A.geo.attributes.aAlpha.needsUpdate = true;
        A.geo.attributes.aKind.needsUpdate = true;
      }

      // 4) Step 700 Volumetric Smoke Billows
      const S = this.smokeLayer;
      let anySmoke = false;
      for (let i = 0; i < this.maxSmoke; i++) {
        const m = S.meta[i];
        if (!m.active) continue;
        anySmoke = true;
        m.life += dt;
        if (m.life >= m.maxLife) {
          m.active = false;
          S.alp[i] = 0;
          S.sz[i] = 0;
          continue;
        }
        const p = m.life / m.maxLife;
        m.vy += m.grav * dt;
        const damp = Math.pow(m.drag, dt * 60);
        m.vx *= damp; m.vy *= damp; m.vz *= damp;
        S.pos[i * 3]     += m.vx * dt;
        S.pos[i * 3 + 1] += m.vy * dt;
        S.pos[i * 3 + 2] += m.vz * dt;
        S.rot[i] += m.rotSpd * dt;
        S.sz[i] = m.baseSize * (1 + p * m.grow);
        S.alp[i] = Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * Math.pow(1 - p, 1.55) * m.maxAlpha;
        tmpCol.copy(m.c1).lerp(m.c2, p);
        S.col[i * 3] = tmpCol.r; S.col[i * 3 + 1] = tmpCol.g; S.col[i * 3 + 2] = tmpCol.b;
      }
      if (anySmoke) {
        S.geo.attributes.position.needsUpdate = true;
        S.geo.attributes.aColor.needsUpdate = true;
        S.geo.attributes.aSize.needsUpdate = true;
        S.geo.attributes.aAlpha.needsUpdate = true;
        S.geo.attributes.aRot.needsUpdate = true;
      }

      // 5) Step Volumetric Shaders, Meteors, Lightning, Black Holes & Vortices
      for (let i = this.effects.length - 1; i >= 0; i--) {
        const fx = this.effects[i];
        fx.age += dt;
        const p = Math.min(1, fx.age / fx.duration);

        if (fx.kind === 'sphere') {
          fx.mat.uniforms.uTime.value = fx.age;
          const ease = 1 - Math.pow(1 - p, 3);
          fx.mesh.scale.setScalar(fx.rStart + (fx.rEnd - fx.rStart) * ease);
          fx.mesh.position.y += fx.riseSpeed * dt;
          fx.mat.uniforms.uAlpha.value = p < 0.15 ? (p / 0.15) : Math.pow(1 - (p - 0.15) / 0.85, 1.4);
          if (p >= 1) { this.scene.remove(fx.mesh); fx.mat.dispose(); this.effects.splice(i, 1); }
        } else if (fx.kind === 'ring') {
          fx.mat.uniforms.uTime.value = fx.age;
          if (!fx.horizontal && camera) fx.mesh.quaternion.copy(camera.quaternion);
          const ease = 1 - Math.pow(1 - p, 2.6);
          fx.mesh.scale.setScalar((fx.rStart + (fx.rEnd - fx.rStart) * ease) * 2.0);
          fx.mat.uniforms.uAlpha.value = Math.pow(1 - p, 1.35);
          if (p >= 1) { this.scene.remove(fx.mesh); fx.mat.dispose(); this.effects.splice(i, 1); }
        } else if (fx.kind === 'mandala') {
          fx.mat.uniforms.uTime.value = fx.age;
          if (!fx.horizontal && camera) fx.mesh.quaternion.copy(camera.quaternion);
          const sc = p < 0.16 ? (p / 0.16) : (p > 0.8 ? (1 - p) / 0.2 : 1.0);
          fx.mesh.scale.setScalar(fx.scale * Math.max(0.05, sc));
          fx.mat.uniforms.uAlpha.value = Math.min(1, sc * 1.15);
          if (p >= 1) { this.scene.remove(fx.mesh); fx.mat.dispose(); this.effects.splice(i, 1); }
        } else if (fx.kind === 'lightning') {
          const flicker = p < 0.25 ? 1.0 : (Math.random() > 0.28 ? (1 - p) * 1.3 : 0.15);
          fx.group.traverse((o) => { if (o.material) o.material.opacity = Math.min(1, flicker); });
          if (p >= 1) {
            fx.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
            this.scene.remove(fx.group);
            this.effects.splice(i, 1);
          }
        } else if (fx.kind === 'meteor') {
          fx.mat.uniforms.uTime.value = fx.age;
          const ease = p * p; // accelerating gravity fall!
          fx.mesh.position.lerpVectors(fx.start, fx.end, ease);
          // Continuous dense photorealistic fiery trail & smoke plume!
          this.emitSparks(fx.mesh.position, 28, { color: 0xffe484, color2: 0xff3b00, speed: 12, spread: 3.5, size: 2.6, life: 0.75, gravity: -3 });
          this.emitSmoke(fx.mesh.position, 3, { color: 0x553628, color2: 0x1a1518, speed: 6, spread: 3.0, size: 8.5, life: 1.4, alpha: 0.38 });
          if (p >= 1) {
            const impactPos = fx.end.clone();
            const cb = fx.onImpact;
            this.scene.remove(fx.mesh);
            fx.mat.dispose();
            this.effects.splice(i, 1);
            if (cb) cb(impactPos);
          }
        } else if (fx.kind === 'blackhole') {
          fx.mat.uniforms.uTime.value = fx.age;
          if (camera) fx.mesh.quaternion.copy(camera.quaternion);
          const sc = p < 0.14 ? (p / 0.14) : (p > 0.88 ? (1 - p) / 0.12 : 1.0 + Math.sin(fx.age * 7) * 0.04);
          fx.mesh.scale.setScalar(fx.size * Math.max(0.05, sc));
          fx.mat.uniforms.uAlpha.value = Math.min(1, sc * 1.3);
          // Continuously feed sparkling galaxy particles into the accretion spiral!
          this.emitSparks(fx.pos, 22, {
            color: 0xd88cff, color2: 0xffc864, speed: 12, spread: 8, ringRadius: 24,
            size: 2.0, life: 1.25, gravity: 0, drag: 0.97, kind: 1.0,
          });
          if (p >= 1) {
            const cPos = fx.pos.clone();
            const cb = fx.onCollapse;
            this.scene.remove(fx.mesh);
            fx.mat.dispose();
            this.effects.splice(i, 1);
            if (cb) cb(cPos);
          }
        } else if (fx.kind === 'vortex') {
          const emitCount = Math.max(6, Math.round(fx.rate * dt));
          const spawnPt = fx.pos.clone().add(new THREE.Vector3(0, Math.random() * fx.height * 0.4, 0));
          this.emitSparks(spawnPt, emitCount, {
            color: fx.color1, color2: fx.color2,
            speed: 14, ringRadius: 4 + Math.random() * fx.radius * 0.75,
            spread: 6, size: fx.particleSize, life: 1.35, gravity: 3.0, drag: 0.96, kind: 1.0,
          });
          if (fx.smokeColor !== null && Math.random() < 0.45) {
            this.emitSmoke(fx.pos.clone().add(new THREE.Vector3(0, 4, 0)), 2, {
              color: fx.smokeColor, color2: 0x1a2638, speed: 10, spread: fx.radius, size: 11, life: 1.6, alpha: 0.25,
            });
          }
          if (p >= 1) this.effects.splice(i, 1);
        }
      }
    }
  }

  window.CinematicVFXEngine = CinematicVFXEngine;
})();
