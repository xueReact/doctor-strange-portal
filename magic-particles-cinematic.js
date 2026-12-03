// Photorealistic Multi-Act GPU Particle & Shader VFX Engine
// Inspired by ParticleFX.studio (Archery/Throwables: Bouncing Bombs, Splitting Arrows, Returning Chakram, Arrow Volley, Frost Spike Arrows)
// and PixelFX.io (Structured Multi-Act Choreography: Wind-Up -> Trajectory/Ribbon -> Impact/Stick/Chain -> Scorch/Aftermath!)
(function () {
  const ADD_PARTICLE_VERT = `
    attribute vec3 aColor;
    attribute float aSize;
    attribute float aAlpha;
    attribute float aKind; // 0 = soft glow, 1 = crisp 4-pt star spark, 2 = electric diamond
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

      float core = exp(-r * r * 10.0);
      float halo = exp(-r * 3.2) * (1.0 - r);
      float shape = core * 1.45 + halo * 0.85;

      if (vKind > 0.5 && vKind < 1.5) {
        float cx = exp(-abs(p.y) * 14.0) * exp(-abs(p.x) * 2.6);
        float cy = exp(-abs(p.x) * 14.0) * exp(-abs(p.y) * 2.6);
        shape += (cx + cy) * 0.58 * (1.0 - r);
      } else if (vKind >= 1.5) {
        float d = abs(p.x) + abs(p.y);
        shape = exp(-d * 4.4) * 1.55 + halo * 0.6;
      }

      vec3 col = mix(vColor, vec3(1.0, 0.98, 0.94), clamp(core * 0.84, 0.0, 1.0));
      float outA = clamp(shape * vAlpha, 0.0, 1.0);
      if (outA < 0.008) discard;
      gl_FragColor = vec4(col * (1.38 + core * 0.92) * outA, outA);
    }
  `;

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
      vec3 shaded = vColor * (0.72 + 0.45 * clamp(-p.y * 0.5 + 0.5, 0.0, 1.0) + n * 0.25);
      gl_FragColor = vec4(shaded, a);
    }
  `;

  function createVolumetricSphereMat(cInner, cMid, cOuter) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime:  { value: 0 },
        uAlpha: { value: 1.0 },
        uInner: { value: new THREE.Color(cInner) },
        uMid:   { value: new THREE.Color(cMid) },
        uOuter: { value: new THREE.Color(cOuter) },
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
          float energy = (0.35 + rim * 1.2) * (0.55 + turb * 0.92);
          float a = clamp(energy * uAlpha, 0.0, 1.0);
          if (a < 0.01) discard;
          gl_FragColor = vec4(col * (1.2 + rim * 0.75), a);
        }
      `,
    });
  }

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
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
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
          gl_FragColor = vec4(col * 1.75, a);
        }
      `,
    });
  }

  // Ground Impact Scorch / Cracked Magma / Frost Ring Decal Shader (ParticleFX.studio aftermath signature!)
  function createScorchDecalMat(colorHex, icy = false) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uAlpha: { value: 1.0 },
        uColor: { value: new THREE.Color(colorHex) },
        uIcy:   { value: icy ? 1.0 : 0.0 },
      },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uAlpha;
        uniform vec3 uColor;
        uniform float uIcy;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float a = atan(p.y, p.x);
          float cracks = pow(abs(sin(a * 7.0 + r * 6.0) * cos(a * 11.0 - r * 4.0)), 6.0);
          float glow = cracks * smoothstep(1.0, 0.12, r) * 1.5;
          float dark = smoothstep(0.95, 0.15, r) * (1.0 - uIcy * 0.75);
          vec3 col = mix(vec3(0.03, 0.02, 0.03), uColor * 1.8, clamp(glow + uIcy * 0.65, 0.0, 1.0));
          float alpha = clamp((dark * 0.78 + glow * 0.85) * smoothstep(1.0, 0.72, r) * uAlpha, 0.0, 0.92);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
  }

  // Blazing Crescent Slash Wave Shader (PixelFX.io / ParticleFX.studio directional melee/energy wave!)
  function createCrescentSlashMat(colorHex) {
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
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float inner = length(p - vec2(0.0, -0.34));
          float crescent = smoothstep(0.98, 0.78, r) * smoothstep(0.62, 0.82, inner) * smoothstep(-0.15, 0.35, p.y);
          float edge = exp(-abs(r - 0.88) * 22.0) * smoothstep(-0.1, 0.35, p.y);
          float flicker = 0.82 + 0.18 * sin(atan(p.y, p.x) * 16.0 + uTime * 22.0);
          float m = clamp((crescent * 1.1 + edge * 1.3) * flicker, 0.0, 1.4);
          if (m < 0.02) discard;
          vec3 col = mix(uColor, vec3(1.0, 0.98, 0.92), clamp(edge * 0.9, 0.0, 1.0));
          gl_FragColor = vec4(col * 1.9, clamp(m * uAlpha, 0.0, 1.0));
        }
      `,
    });
  }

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
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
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

  // Spinning Returning Chakram Disc Shader (ParticleFX.studio Returning Chakram!)
  function createChakramMat(colorHex) {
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
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0 || r < 0.25) discard;
          float a = atan(p.y, p.x) + uTime * 18.0;
          float blades = smoothstep(0.0, 0.7, sin(a * 4.0)) * smoothstep(1.0, 0.72, r) * smoothstep(0.45, 0.72, r);
          float rim = exp(-abs(r - 0.72) * 18.0) + exp(-abs(r - 0.50) * 24.0) * 0.6;
          float m = clamp(blades * 0.9 + rim * 1.4, 0.0, 1.5);
          vec3 col = mix(uColor, vec3(1.0, 0.98, 0.84), clamp(rim * 0.75, 0.0, 1.0));
          gl_FragColor = vec4(col * 1.9, clamp(m * uAlpha, 0.0, 1.0));
        }
      `,
    });
  }

  class CinematicVFXEngine {
    constructor(scene) {
      this.scene = scene;
      this.maxAdd = 5500;
      this.maxSmoke = 750;
      this.addCursor = 0;
      this.smokeCursor = 0;
      this._tmpCol = new THREE.Color();

      this.addLayer = this._createAdditiveLayer(this.maxAdd);
      this.smokeLayer = this._createSmokeLayer(this.maxSmoke);
      this.effects = [];
      this.fields = [];

      this.flashLights = [];
      for (let i = 0; i < 3; i++) {
        const l = new THREE.PointLight(0xffffff, 0, 130, 1.6);
        scene.add(l);
        this.flashLights.push({ light: l, life: 0, maxLife: 1, peak: 0 });
      }
      this.lightCursor = 0;

      this.unitSphereGeo = new THREE.SphereGeometry(1, 24, 18);
      this.unitPlaneGeo  = new THREE.PlaneGeometry(1, 1);
      this.unitConeGeo   = new THREE.ConeGeometry(0.45, 3.6, 6);
    }

    _createAdditiveLayer(maxCount) {
      const pos = new Float32Array(maxCount * 3);
      const col = new Float32Array(maxCount * 3);
      const sz  = new Float32Array(maxCount);
      const alp = new Float32Array(maxCount);
      const kind = new Float32Array(maxCount);
      const meta = new Array(maxCount);
      for (let i = 0; i < maxCount; i++) {
        meta[i] = {
          active: false, vx: 0, vy: 0, vz: 0, grav: 0, drag: 0.96,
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
      const sz  = new Float32Array(maxCount);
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

    flashLight(pos, colorHex, peakIntensity = 12, duration = 0.85) {
      const slot = this.flashLights[this.lightCursor];
      this.lightCursor = (this.lightCursor + 1) % this.flashLights.length;
      slot.light.position.copy(pos);
      slot.light.color.setHex(colorHex);
      slot.light.intensity = peakIntensity;
      slot.peak = peakIntensity;
      slot.life = 0;
      slot.maxLife = duration;
    }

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
        m.grav = grav; m.drag = drag; m.grow = grow; m.maxAlpha = alpha;
        m.c1.copy(c1); m.c2.copy(c2);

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
        L.sz[i] = m.baseSize; L.alp[i] = alpha; L.kind[i] = kind;
      }
    }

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
        m.active = true; m.life = 0;
        m.maxLife = life * (0.7 + Math.random() * 0.65);
        m.baseSize = size * (0.65 + Math.random() * 0.8);
        m.grav = grav; m.drag = 0.915; m.grow = 1.65; m.maxAlpha = alpha;
        m.rotSpd = (Math.random() - 0.5) * 0.85;
        m.c1.copy(c1); m.c2.copy(c2);
        const a = Math.random() * Math.PI * 2;
        const spd = speed * (0.3 + Math.random() * 0.9);
        m.vx = Math.cos(a) * spd; m.vy = (0.35 + Math.random() * 0.65) * spd; m.vz = Math.sin(a) * spd;
        L.pos[i * 3]     = origin.x + (Math.random() - 0.5) * spread;
        L.pos[i * 3 + 1] = origin.y + (Math.random() - 0.3) * spread;
        L.pos[i * 3 + 2] = origin.z + (Math.random() - 0.5) * spread;
        L.col[i * 3] = c1.r; L.col[i * 3 + 1] = c1.g; L.col[i * 3 + 2] = c1.b;
        L.sz[i] = m.baseSize; L.alp[i] = alpha; L.rot[i] = Math.random() * Math.PI * 2;
      }
    }

    addForceField(pos, opts = {}) {
      this.fields.push({
        pos: pos.clone(), radius: opts.radius || 38,
        pull: opts.pull !== undefined ? opts.pull : 32,
        swirl: opts.swirl !== undefined ? opts.swirl : 24,
        lift: opts.lift || 0, age: 0, duration: opts.duration || 2.6,
      });
    }

    spawnVolumetricSphere(pos, opts = {}) {
      const mat = createVolumetricSphereMat(opts.inner ?? 0xfff8d6, opts.mid ?? 0xff7718, opts.outer ?? 0xb81a04);
      const mesh = new THREE.Mesh(this.unitSphereGeo, mat);
      mesh.position.copy(pos);
      mesh.renderOrder = 15;
      this.scene.add(mesh);
      this.effects.push({
        kind: 'sphere', mesh, mat, age: 0,
        duration: opts.duration || 1.4, rStart: opts.rStart || 2.5, rEnd: opts.rEnd || 22.0, riseSpeed: opts.riseSpeed || 2.5,
      });
    }

    spawnShockwaveRing(pos, opts = {}) {
      const mat = createShockwaveRingMat(opts.color ?? 0xffaa44);
      const mesh = new THREE.Mesh(this.unitPlaneGeo, mat);
      mesh.position.copy(pos);
      if (opts.horizontal !== false) mesh.rotation.x = -Math.PI * 0.5;
      mesh.renderOrder = 13;
      this.scene.add(mesh);
      this.effects.push({
        kind: 'ring', mesh, mat, horizontal: opts.horizontal !== false,
        age: 0, duration: opts.duration || 1.1, rStart: opts.rStart || 3.0, rEnd: opts.rEnd || 42.0,
      });
    }

    spawnScorchDecal(pos, opts = {}) {
      const mat = createScorchDecalMat(opts.color ?? 0xff6e18, Boolean(opts.icy));
      const mesh = new THREE.Mesh(this.unitPlaneGeo, mat);
      mesh.rotation.x = -Math.PI * 0.5;
      mesh.position.set(pos.x, 0.06 + Math.random() * 0.03, pos.z);
      mesh.scale.setScalar(opts.size || 14);
      mesh.renderOrder = 3;
      this.scene.add(mesh);
      this.effects.push({ kind: 'decal', mesh, mat, age: 0, duration: opts.duration || 8.0 });
    }

    spawnSacredMandala(pos, opts = {}) {
      const mat = createSacredMandalaMat(opts.color ?? 0x52ffbb);
      const mesh = new THREE.Mesh(this.unitPlaneGeo, mat);
      mesh.position.copy(pos);
      if (opts.horizontal) mesh.rotation.x = -Math.PI * 0.5;
      mesh.scale.setScalar(opts.scale || 24);
      mesh.renderOrder = 13;
      this.scene.add(mesh);
      this.effects.push({
        kind: 'mandala', mesh, mat, horizontal: Boolean(opts.horizontal),
        age: 0, duration: opts.duration || 2.2, scale: opts.scale || 24,
      });
    }

    spawnLightningBolt(startPos, endPos, opts = {}) {
      const group = new THREE.Group();
      const coreCol = opts.coreColor ?? 0xeefaff;
      const glowCol = opts.glowColor ?? 0x269eff;
      const branches = opts.branches ?? 7;

      const buildLine = (a, b, segs, jitter, radius, colorHex, opacity) => {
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
        const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs * 2, radius, 5, false);
        const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.renderOrder = 16;
        group.add(mesh);
        return pts;
      };

      const mainPts = buildLine(startPos, endPos, 14, opts.jitter || 7.5, opts.radius || 0.24, coreCol, 1.0);
      buildLine(startPos, endPos, 14, (opts.jitter || 7.5) * 0.8, (opts.radius || 0.24) * 2.6, glowCol, 0.45);
      for (let b = 0; b < branches; b++) {
        const idx = 2 + Math.floor(Math.random() * Math.max(1, mainPts.length - 4));
        const origin = mainPts[idx];
        const forkEnd = origin.clone().add(new THREE.Vector3((Math.random() - 0.5) * 20, -6 - Math.random() * 14, (Math.random() - 0.5) * 20));
        buildLine(origin, forkEnd, 6, 3.6, (opts.radius || 0.24) * 0.5, coreCol, 0.85);
        buildLine(origin, forkEnd, 6, 3.6, (opts.radius || 0.24) * 1.4, glowCol, 0.35);
      }
      this.scene.add(group);
      this.effects.push({ kind: 'lightning', group, age: 0, duration: opts.duration || 0.48 });
    }

    // ==================== NEW PARTICLEFX.STUDIO & PIXELFX.IO SIGNATURE MULTI-ACT EFFECTS! ====================

    // 1) Bouncing Plasma Bomb Toss (arcs -> bounces TWICE with spark splashes -> colossal blast!)
    spawnBouncingBomb(startPos, targetPos, opts = {}) {
      const mat = createVolumetricSphereMat(0xffffea, 0xff7818, 0xcc1804);
      const mesh = new THREE.Mesh(this.unitSphereGeo, mat);
      mesh.scale.setScalar(1.35);
      mesh.position.copy(startPos);
      mesh.renderOrder = 15;
      this.scene.add(mesh);

      const totalT = 1.05;
      const vx = (targetPos.x - startPos.x) / totalT;
      const vz = (targetPos.z - startPos.z) / totalT;
      this.effects.push({
        kind: 'bomb', mesh, mat,
        pos: startPos.clone(),
        vel: new THREE.Vector3(vx, 14.0, vz),
        bounces: 0,
        age: 0, duration: 1.45,
        onBounce: opts.onBounce || null,
        onDetonate: opts.onDetonate || null,
      });
    }

    // 2) Sweeping Crescent Flame Slash Wave (PixelFX / ParticleFX directional slash rushing across arena!)
    spawnCrescentSlash(startPos, dir, opts = {}) {
      const mat = createCrescentSlashMat(opts.color ?? 0xff6a18);
      const mesh = new THREE.Mesh(this.unitPlaneGeo, mat);
      mesh.position.copy(startPos);
      mesh.scale.set(opts.width || 24, opts.width || 24, 1);
      mesh.rotation.x = -Math.PI * 0.44;
      mesh.rotation.z = Math.atan2(dir.x, -dir.z);
      mesh.renderOrder = 15;
      this.scene.add(mesh);
      this.effects.push({
        kind: 'slash', mesh, mat,
        dir: dir.clone().normalize(),
        speed: opts.speed || 48,
        age: 0, duration: opts.duration || 0.92,
        lastHitT: 0,
        onSweep: opts.onSweep || null,
      });
    }

    // 3) Splitting Star Arrow (ParticleFX.studio Splitting Arrow: 1 arrow flies to midpoint -> splits into 5 fanning sub-arrows!)
    spawnSplittingArrow(startPos, targetPos, opts = {}) {
      const makeArrowMesh = (col, scale = 1.0) => {
        const g = new THREE.Group();
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14 * scale, 0.06 * scale, 4.2 * scale, 6),
          new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true })
        );
        shaft.rotation.x = Math.PI * 0.5;
        const glow = new THREE.Mesh(
          new THREE.CylinderGeometry(0.38 * scale, 0.14 * scale, 5.2 * scale, 6),
          new THREE.MeshBasicMaterial({ color: col, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.55 })
        );
        glow.rotation.x = Math.PI * 0.5;
        g.add(shaft, glow);
        this.scene.add(g);
        return g;
      };

      const mid = new THREE.Vector3().lerpVectors(startPos, targetPos, 0.45);
      mid.y += 4.5;
      const mesh = makeArrowMesh(0xc874ff, 1.35);
      mesh.position.copy(startPos);
      mesh.lookAt(mid);

      this.effects.push({
        kind: 'split_arrow',
        phase: 0, // 0 = flying single arrow, 1 = 5 fanned sub-arrows
        mesh,
        subArrows: [],
        start: startPos.clone(),
        mid,
        target: targetPos.clone(),
        age: 0,
        splitAt: 0.36,
        duration: 1.05,
        makeArrowMesh,
        onSubHit: opts.onSubHit || null,
      });
    }

    // 4) Frost Arrow -> Erupting 9-Spike Translucent Ice Crystal Cluster! (ParticleFX.studio Frost Arrow!)
    spawnFrostArrow(startPos, targetPos, opts = {}) {
      const g = new THREE.Group();
      const shaft = new THREE.Mesh(
        new THREE.ConeGeometry(0.38, 4.6, 5),
        new THREE.MeshBasicMaterial({ color: 0xd8fcff, blending: THREE.AdditiveBlending, transparent: true })
      );
      shaft.rotation.x = Math.PI * 0.5;
      g.add(shaft);
      g.position.copy(startPos);
      g.lookAt(targetPos);
      this.scene.add(g);

      this.effects.push({
        kind: 'frost_arrow',
        group: g,
        start: startPos.clone(),
        end: targetPos.clone(),
        age: 0,
        duration: 0.38,
        onImpact: (ip) => {
          // Erupt a jagged ring of 9 translucent crystalline ice spikes out of the arena floor!
          const cluster = new THREE.Group();
          cluster.position.set(ip.x, 0, ip.z);
          const iceMat = new THREE.MeshStandardMaterial({
            color: 0xa6f4ff, metalness: 0.65, roughness: 0.08,
            emissive: 0x2692cc, emissiveIntensity: 0.72, transparent: true, opacity: 0.88,
          });
          for (let i = 0; i < 9; i++) {
            const ang = (i / 8) * Math.PI * 2;
            const isCenter = i === 0;
            const h = isCenter ? 11.5 : (5.5 + Math.random() * 4.5);
            const r = isCenter ? 1.55 : (0.75 + Math.random() * 0.5);
            const sp = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), iceMat);
            const dist = isCenter ? 0 : (2.6 + Math.random() * 3.8);
            sp.position.set(Math.cos(ang) * dist, h * 0.42, Math.sin(ang) * dist);
            if (!isCenter) {
              sp.rotation.z = -Math.cos(ang) * (0.28 + Math.random() * 0.25);
              sp.rotation.x = Math.sin(ang) * (0.28 + Math.random() * 0.25);
            }
            cluster.add(sp);
          }
          cluster.scale.set(1, 0.05, 1);
          this.scene.add(cluster);
          this.effects.push({ kind: 'ice_cluster', group: cluster, mat: iceMat, age: 0, duration: 2.8 });
          if (opts.onImpact) opts.onImpact(ip);
        },
      });
    }

    // 5) 18-Spear Glacial Rain Volley (ParticleFX.studio Arrow Volley: shower down & stick angled into the ground!)
    spawnArrowVolley(targetCenter, opts = {}) {
      const col = opts.color ?? 0x86f0ff;
      const count = opts.count || 18;
      const arrows = [];
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending });
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * (opts.radius || 18);
        const land = new THREE.Vector3(targetCenter.x + Math.cos(a) * r, 0.2, targetCenter.z + Math.sin(a) * r);
        const start = land.clone().add(new THREE.Vector3(-14 + (Math.random() - 0.5) * 6, 48 + Math.random() * 14, -10 + (Math.random() - 0.5) * 6));
        const mesh = new THREE.Mesh(this.unitConeGeo, mat);
        mesh.scale.set(0.75, 1.35, 0.75);
        mesh.position.copy(start);
        // Point cone tip along flight direction
        const dir = land.clone().sub(start).normalize();
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
        mesh.visible = false;
        this.scene.add(mesh);
        arrows.push({ mesh, start, land, delay: i * 0.055, flightDur: 0.42, landed: false });
      }
      this.effects.push({
        kind: 'volley', arrows, mat, col, age: 0, duration: 3.1,
        onArrowLand: opts.onArrowLand || null,
        onFinalShatter: opts.onFinalShatter || null,
      });
    }

    // 6) Returning Curved Boomerang Chakram with Ribbon Trail (ParticleFX.studio Returning Chakram!)
    spawnReturningChakram(startPos, targetPos, opts = {}) {
      const mat = createChakramMat(opts.color ?? 0x4effb8);
      const mesh = new THREE.Mesh(this.unitPlaneGeo, mat);
      mesh.rotation.x = -Math.PI * 0.5;
      mesh.scale.setScalar(opts.size || 9.0);
      mesh.position.copy(startPos);
      mesh.renderOrder = 16;
      this.scene.add(mesh);

      // Build sweeping curved boomerang loop out around target and curving right back!
      const fwd = targetPos.clone().sub(startPos);
      const dist = Math.max(24, fwd.length());
      fwd.normalize();
      const right = new THREE.Vector3(-fwd.z, 0, fwd.x).normalize();
      const p0 = startPos.clone();
      const p1 = startPos.clone().addScaledVector(fwd, dist * 0.65).addScaledVector(right, 16);
      const p2 = startPos.clone().addScaledVector(fwd, dist * 1.15);
      const p3 = startPos.clone().addScaledVector(fwd, dist * 0.65).addScaledVector(right, -16);
      p1.y = Math.max(3.5, targetPos.y + 1.5);
      p2.y = Math.max(3.5, targetPos.y + 2.0);
      p3.y = Math.max(3.5, targetPos.y + 1.0);
      const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3, p0]);

      this.effects.push({
        kind: 'chakram', mesh, mat, curve,
        age: 0, duration: 1.85, lastHitT: 0,
        onHitSweep: opts.onHitSweep || null,
      });
    }

    spawnMeteor(startPos, endPos, opts = {}) {
      const mat = createVolumetricSphereMat(0xffffea, 0xff8822, 0xdd2200);
      const mesh = new THREE.Mesh(this.unitSphereGeo, mat);
      mesh.position.copy(startPos);
      mesh.scale.setScalar(opts.radius || 4.4);
      mesh.renderOrder = 15;
      this.scene.add(mesh);
      this.effects.push({
        kind: 'meteor', mesh, mat, start: startPos.clone(), end: endPos.clone(),
        age: 0, duration: opts.duration || 0.85, onImpact: opts.onImpact || null,
      });
    }

    spawnBlackHole(pos, opts = {}) {
      const mat = window.MagicVFXAtlas.createShadertoyBlackHoleMat();
      const size = opts.size || 28.0;
      const mesh = new THREE.Mesh(this.unitPlaneGeo, mat);
      mesh.position.copy(pos);
      mesh.scale.setScalar(size);
      mesh.renderOrder = 16;
      this.scene.add(mesh);
      const dur = opts.duration || 2.75;
      this.addForceField(pos, { radius: 52, pull: 46, swirl: 38, duration: dur });
      this.effects.push({
        kind: 'blackhole', mesh, mat, pos: pos.clone(), size, age: 0, duration: dur, onCollapse: opts.onCollapse || null,
      });
    }

    spawnVortexEmitter(pos, opts = {}) {
      const dur = opts.duration || 3.1;
      this.addForceField(pos, { radius: opts.radius || 36, pull: opts.pull || 14, swirl: opts.swirl || 48, lift: opts.lift || 20, duration: dur });
      this.effects.push({
        kind: 'vortex', pos: pos.clone(), age: 0, duration: dur,
        color1: opts.color1 || 0x7effcc, color2: opts.color2 || 0xffe272,
        smokeColor: opts.smokeColor ?? null, rate: opts.rate || 520,
        radius: opts.radius || 22, height: opts.height || 38, particleSize: opts.particleSize || 2.4,
      });
    }

    update(dt, camera) {
      if (dt <= 0) {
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

      for (let i = 0; i < this.flashLights.length; i++) {
        const fl = this.flashLights[i];
        if (fl.life < fl.maxLife) {
          fl.life += dt;
          fl.light.intensity = fl.peak * Math.pow(1 - Math.min(1, fl.life / fl.maxLife), 2.1);
        } else fl.light.intensity = 0;
      }

      for (let i = this.fields.length - 1; i >= 0; i--) {
        this.fields[i].age += dt;
        if (this.fields[i].age >= this.fields[i].duration) this.fields.splice(i, 1);
      }

      // Step 5,500 Additive HDR Sparks
      const A = this.addLayer;
      let anyAdd = false;
      const tmpCol = this._tmpCol;
      for (let i = 0; i < this.maxAdd; i++) {
        const m = A.meta[i];
        if (!m.active) continue;
        anyAdd = true;
        m.life += dt;
        if (m.life >= m.maxLife) { m.active = false; A.alp[i] = 0; A.sz[i] = 0; continue; }
        const p = m.life / m.maxLife;
        let px = A.pos[i * 3], py = A.pos[i * 3 + 1], pz = A.pos[i * 3 + 2];
        for (let f = 0; f < this.fields.length; f++) {
          const fld = this.fields[f];
          const dx = fld.pos.x - px, dy = fld.pos.y - py, dz = fld.pos.z - pz;
          const d2 = dx * dx + dy * dy + dz * dz + 4.0;
          if (d2 < fld.radius * fld.radius) {
            const d = Math.sqrt(d2);
            const fo = 1.0 - d / fld.radius;
            m.vx += ((dx / d) * fld.pull - (dz / d) * fld.swirl) * fo * dt;
            m.vy += ((dy / d) * fld.pull + fld.lift) * fo * dt;
            m.vz += ((dz / d) * fld.pull + (dx / d) * fld.swirl) * fo * dt;
          }
        }
        m.vy += m.grav * dt;
        const damp = Math.pow(m.drag, dt * 60);
        m.vx *= damp; m.vy *= damp; m.vz *= damp;
        px += m.vx * dt; py += m.vy * dt; pz += m.vz * dt;
        if (py < 0.18) { py = 0.18; m.vy = Math.abs(m.vy) * 0.42; }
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

      // Step 750 Volumetric Smoke Billows
      const S = this.smokeLayer;
      let anySmoke = false;
      for (let i = 0; i < this.maxSmoke; i++) {
        const m = S.meta[i];
        if (!m.active) continue;
        anySmoke = true;
        m.life += dt;
        if (m.life >= m.maxLife) { m.active = false; S.alp[i] = 0; S.sz[i] = 0; continue; }
        const p = m.life / m.maxLife;
        m.vy += m.grav * dt;
        const damp = Math.pow(m.drag, dt * 60);
        m.vx *= damp; m.vy *= damp; m.vz *= damp;
        S.pos[i * 3] += m.vx * dt; S.pos[i * 3 + 1] += m.vy * dt; S.pos[i * 3 + 2] += m.vz * dt;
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

      // Step Multi-Act Effects
      for (let i = this.effects.length - 1; i >= 0; i--) {
        const fx = this.effects[i];
        fx.age += dt;
        const p = Math.min(1, fx.age / fx.duration);

        if (fx.kind === 'sphere') {
          fx.mat.uniforms.uTime.value = fx.age;
          fx.mesh.scale.setScalar(fx.rStart + (fx.rEnd - fx.rStart) * (1 - Math.pow(1 - p, 3)));
          fx.mesh.position.y += fx.riseSpeed * dt;
          fx.mat.uniforms.uAlpha.value = p < 0.15 ? (p / 0.15) : Math.pow(1 - (p - 0.15) / 0.85, 1.4);
          if (p >= 1) { this.scene.remove(fx.mesh); fx.mat.dispose(); this.effects.splice(i, 1); }
        } else if (fx.kind === 'ring') {
          fx.mat.uniforms.uTime.value = fx.age;
          if (!fx.horizontal && camera) fx.mesh.quaternion.copy(camera.quaternion);
          fx.mesh.scale.setScalar((fx.rStart + (fx.rEnd - fx.rStart) * (1 - Math.pow(1 - p, 2.6))) * 2.0);
          fx.mat.uniforms.uAlpha.value = Math.pow(1 - p, 1.35);
          if (p >= 1) { this.scene.remove(fx.mesh); fx.mat.dispose(); this.effects.splice(i, 1); }
        } else if (fx.kind === 'decal') {
          fx.mat.uniforms.uAlpha.value = p > 0.72 ? (1 - p) / 0.28 : 1.0;
          if (p >= 1) { this.scene.remove(fx.mesh); fx.mat.dispose(); this.effects.splice(i, 1); }
        } else if (fx.kind === 'mandala') {
          fx.mat.uniforms.uTime.value = fx.age;
          if (!fx.horizontal && camera) fx.mesh.quaternion.copy(camera.quaternion);
          const sc = p < 0.16 ? (p / 0.16) : (p > 0.8 ? (1 - p) / 0.2 : 1.0);
          fx.mesh.scale.setScalar(fx.scale * Math.max(0.05, sc));
          fx.mat.uniforms.uAlpha.value = Math.min(1, sc * 1.15);
          if (p >= 1) { this.scene.remove(fx.mesh); fx.mat.dispose(); this.effects.splice(i, 1); }
        } else if (fx.kind === 'lightning') {
          const fl = p < 0.25 ? 1.0 : (Math.random() > 0.28 ? (1 - p) * 1.3 : 0.15);
          fx.group.traverse((o) => { if (o.material) o.material.opacity = Math.min(1, fl); });
          if (p >= 1) {
            fx.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
            this.scene.remove(fx.group); this.effects.splice(i, 1);
          }
        } else if (fx.kind === 'bomb') {
          fx.mat.uniforms.uTime.value = fx.age;
          fx.vel.y -= 38 * dt;
          fx.pos.addScaledVector(fx.vel, dt);
          if (fx.pos.y <= 1.0) {
            fx.pos.y = 1.0;
            fx.bounces++;
            fx.vel.y = Math.abs(fx.vel.y) * 0.52;
            fx.vel.x *= 0.72; fx.vel.z *= 0.72;
            this.emitSparks(fx.pos, 90, { color: 0xffe488, color2: 0xff4800, speed: 18, size: 2.0, life: 0.65, gravity: -16 });
            if (fx.onBounce) fx.onBounce(fx.pos.clone(), fx.bounces);
          }
          fx.mesh.position.copy(fx.pos);
          // Sparkling fuse trail!
          this.emitSparks(fx.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 14, { color: 0xfff0a0, color2: 0xff4200, speed: 9, spread: 0.6, size: 1.7, life: 0.45, gravity: -12 });
          if (fx.bounces >= 2 || p >= 1) {
            const dp = fx.pos.clone(); const cb = fx.onDetonate;
            this.scene.remove(fx.mesh); fx.mat.dispose(); this.effects.splice(i, 1);
            if (cb) cb(dp);
          }
        } else if (fx.kind === 'slash') {
          fx.mat.uniforms.uTime.value = fx.age;
          fx.mesh.position.addScaledVector(fx.dir, fx.speed * dt);
          fx.mat.uniforms.uAlpha.value = p > 0.65 ? (1 - p) / 0.35 : 1.0;
          this.emitSparks(fx.mesh.position, 24, { color: 0xffdc78, color2: 0xff2c00, speed: 16, spread: 8.0, size: 2.3, life: 0.65, gravity: -6 });
          if (fx.onSweep && fx.age - fx.lastHitT > 0.14) {
            fx.lastHitT = fx.age;
            fx.onSweep(fx.mesh.position.clone());
          }
          if (p >= 1) { this.scene.remove(fx.mesh); fx.mat.dispose(); this.effects.splice(i, 1); }
        } else if (fx.kind === 'split_arrow') {
          if (fx.phase === 0) {
            const fp = Math.min(1, fx.age / fx.splitAt);
            fx.mesh.position.lerpVectors(fx.start, fx.mid, fp);
            this.emitSparks(fx.mesh.position, 14, { color: 0xe6a8ff, color2: 0x7a28ff, speed: 6, spread: 0.6, size: 1.9, life: 0.45, gravity: 0 });
            if (fp >= 1) {
              fx.phase = 1;
              this.scene.remove(fx.mesh);
              // Mid-air Burst Flash + Fan out into 5 Splitting Sub-Arrows!
              this.spawnShockwaveRing(fx.mid, { color: 0xd888ff, rStart: 1.0, rEnd: 11.0, duration: 0.5, horizontal: false });
              this.emitSparks(fx.mid, 140, { color: 0xffe6a0, color2: 0xaa44ff, speed: 22, size: 2.1, life: 0.7, gravity: 0 });
              for (let k = 0; k < 5; k++) {
                const off = (k - 2) * 7.2;
                const dest = fx.target.clone().add(new THREE.Vector3(off, 0, Math.abs(k - 2) * -3.5));
                dest.y = 0.8;
                const sm = fx.makeArrowMesh(k % 2 === 0 ? 0xd884ff : 0xffd072, 1.0);
                sm.position.copy(fx.mid);
                sm.lookAt(dest);
                fx.subArrows.push({ mesh: sm, dest, done: false });
              }
            }
          } else {
            const sp = Math.min(1, (fx.age - fx.splitAt) / (fx.duration - fx.splitAt));
            fx.subArrows.forEach((sa) => {
              if (sa.done) return;
              sa.mesh.position.lerpVectors(fx.mid, sa.dest, sp);
              this.emitSparks(sa.mesh.position, 6, { color: 0xe8b4ff, color2: 0x6a22ff, speed: 5, spread: 0.4, size: 1.6, life: 0.4, gravity: 0 });
              if (sp >= 1) {
                sa.done = true;
                this.scene.remove(sa.mesh);
                if (fx.onSubHit) fx.onSubHit(sa.dest.clone());
              }
            });
            if (sp >= 1) this.effects.splice(i, 1);
          }
        } else if (fx.kind === 'frost_arrow') {
          fx.group.position.lerpVectors(fx.start, fx.end, p);
          this.emitSparks(fx.group.position, 16, { color: 0xf0feff, color2: 0x42c2ff, speed: 8, spread: 1.0, size: 1.9, life: 0.6, gravity: -3 });
          if (p >= 1) {
            const ip = fx.end.clone(); const cb = fx.onImpact;
            this.scene.remove(fx.group); this.effects.splice(i, 1);
            if (cb) cb(ip);
          }
        } else if (fx.kind === 'ice_cluster') {
          const grow = Math.min(1, fx.age / 0.18);
          const ease = 1 - Math.pow(1 - grow, 3);
          fx.group.scale.set(1, Math.max(0.05, ease), 1);
          if (p > 0.75) fx.mat.opacity = 0.88 * ((1 - p) / 0.25);
          if (p >= 1) {
            fx.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
            fx.mat.dispose(); this.scene.remove(fx.group); this.effects.splice(i, 1);
          }
        } else if (fx.kind === 'volley') {
          fx.arrows.forEach((a) => {
            if (fx.age < a.delay) return;
            a.mesh.visible = true;
            if (!a.landed) {
              const ap = Math.min(1, (fx.age - a.delay) / a.flightDur);
              a.mesh.position.lerpVectors(a.start, a.land, ap);
              this.emitSparks(a.mesh.position, 2, { color: 0xeafcff, color2: fx.col, speed: 4, size: 1.4, life: 0.35, gravity: 0 });
              if (ap >= 1) {
                a.landed = true;
                // Embedded angled in stone ground with dust & frost spark splash!
                this.emitSparks(a.land, 24, { color: 0xffffff, color2: fx.col, speed: 14, size: 1.8, life: 0.65, gravity: -10 });
                this.emitSmoke(a.land, 2, { color: 0x8ccce8, color2: 0x26445e, speed: 6, spread: 1.5, size: 5.5, life: 1.2, alpha: 0.28 });
                if (fx.onArrowLand) fx.onArrowLand(a.land.clone());
              }
            }
          });
          if (p > 0.8) fx.mat.opacity = 0.95 * ((1 - p) / 0.2);
          if (p >= 1) {
            fx.arrows.forEach((a) => {
              this.emitSparks(a.land, 18, { color: 0xe8fdff, color2: fx.col, speed: 16, size: 1.9, life: 0.7, gravity: -6 });
              this.scene.remove(a.mesh);
            });
            fx.mat.dispose();
            if (fx.onFinalShatter) fx.onFinalShatter();
            this.effects.splice(i, 1);
          }
        } else if (fx.kind === 'chakram') {
          fx.mat.uniforms.uTime.value = fx.age;
          const pt = fx.curve.getPoint(p);
          fx.mesh.position.copy(pt);
          fx.mat.uniforms.uAlpha.value = p > 0.85 ? (1 - p) / 0.15 : 1.0;
          // Continuous luminous ribbon & rim sparks trailing the returning boomerang!
          this.emitSparks(pt, 22, { color: 0x9cffd8, color2: 0xffe478, speed: 12, spread: 2.5, size: 2.2, life: 0.75, gravity: -2 });
          if (fx.onHitSweep && fx.age - fx.lastHitT > 0.14) {
            fx.lastHitT = fx.age;
            fx.onHitSweep(pt.clone());
          }
          if (p >= 1) { this.scene.remove(fx.mesh); fx.mat.dispose(); this.effects.splice(i, 1); }
        } else if (fx.kind === 'meteor') {
          fx.mat.uniforms.uTime.value = fx.age;
          fx.mesh.position.lerpVectors(fx.start, fx.end, p * p);
          this.emitSparks(fx.mesh.position, 28, { color: 0xffe484, color2: 0xff3b00, speed: 12, spread: 3.5, size: 2.6, life: 0.75, gravity: -3 });
          this.emitSmoke(fx.mesh.position, 3, { color: 0x553628, color2: 0x1a1518, speed: 6, spread: 3.0, size: 8.5, life: 1.4, alpha: 0.38 });
          if (p >= 1) {
            const ip = fx.end.clone(); const cb = fx.onImpact;
            this.scene.remove(fx.mesh); fx.mat.dispose(); this.effects.splice(i, 1);
            if (cb) cb(ip);
          }
        } else if (fx.kind === 'blackhole') {
          fx.mat.uniforms.uTime.value = fx.age;
          if (camera) fx.mesh.quaternion.copy(camera.quaternion);
          const sc = p < 0.14 ? (p / 0.14) : (p > 0.88 ? (1 - p) / 0.12 : 1.0 + Math.sin(fx.age * 7) * 0.04);
          fx.mesh.scale.setScalar(fx.size * Math.max(0.05, sc));
          fx.mat.uniforms.uAlpha.value = Math.min(1, sc * 1.3);
          this.emitSparks(fx.pos, 22, { color: 0xd88cff, color2: 0xffc864, speed: 12, spread: 8, ringRadius: 24, size: 2.0, life: 1.25, gravity: 0, drag: 0.97 });
          if (p >= 1) {
            const cp = fx.pos.clone(); const cb = fx.onCollapse;
            this.scene.remove(fx.mesh); fx.mat.dispose(); this.effects.splice(i, 1);
            if (cb) cb(cp);
          }
        } else if (fx.kind === 'vortex') {
          const emitN = Math.max(6, Math.round(fx.rate * dt));
          this.emitSparks(fx.pos.clone().add(new THREE.Vector3(0, Math.random() * fx.height * 0.4, 0)), emitN, {
            color: fx.color1, color2: fx.color2, speed: 14, ringRadius: 4 + Math.random() * fx.radius * 0.75,
            spread: 6, size: fx.particleSize, life: 1.35, gravity: 3.0, drag: 0.96,
          });
          if (fx.smokeColor !== null && Math.random() < 0.42) {
            this.emitSmoke(fx.pos.clone().add(new THREE.Vector3(0, 4, 0)), 2, { color: fx.smokeColor, color2: 0x1a2638, speed: 10, spread: fx.radius, size: 11, life: 1.6, alpha: 0.25 });
          }
          if (p >= 1) this.effects.splice(i, 1);
        }
      }
    }
  }

  window.CinematicVFXEngine = CinematicVFXEngine;
})();
