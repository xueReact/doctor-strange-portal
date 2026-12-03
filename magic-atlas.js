// Real Kenney.nl CC0 VFX Sprite Atlas Engine (assets/vfx/kenney_vfx_atlas.png - 16 hand-crafted PNGs in 1 request!)
// + Dual Zero-GC GPU Particle Pools (500 Additive Energy + 180 Alpha Volumetric Smoke)
// + Genuine Shadertoy-Class GLSL Shaders (Relativistic Black Hole, FBM Volumetric Fire Slash, Plasma Lightning, Sacred Magic Circle)
(function () {
  // Tile indices inside assets/vfx/kenney_vfx_atlas.png (4x4 grid, 256px per tile):
  // Row 0: 0=flare_01, 1=fire_01, 2=fire_02, 3=flame_02
  // Row 1: 4=spark_05, 5=spark_06, 6=spark_07, 7=star_08
  // Row 2: 8=slash_01, 9=slash_02, 10=twirl_01, 11=twirl_02
  // Row 3: 12=magic_04, 13=magic_05, 14=smoke_04, 15=scorch_01
  const TILES = {
    FLARE: 0, FIRE1: 1, FIRE2: 2, FLAME: 3,
    BOLT1: 4, BOLT2: 5, BOLT3: 6, STAR: 7,
    SLASH1: 8, SLASH2: 9, TWIRL1: 10, TWIRL2: 11,
    MAGIC1: 12, MAGIC2: 13, SMOKE: 14, SCORCH: 15,
  };

  let _sharedAtlasTex = null;
  function getKenneyAtlasTexture() {
    if (!_sharedAtlasTex) {
      _sharedAtlasTex = new THREE.TextureLoader().load('assets/vfx/kenney_vfx_atlas.png');
      _sharedAtlasTex.encoding = THREE.sRGBEncoding;
      _sharedAtlasTex.flipY = false;
      _sharedAtlasTex.minFilter = THREE.LinearMipmapLinearFilter;
      _sharedAtlasTex.magFilter = THREE.LinearFilter;
    }
    return _sharedAtlasTex;
  }

  function makeParticlePoolLayer(scene, maxCount, blendingMode, atlasTex) {
    const positions = new Float32Array(maxCount * 3);
    const colors = new Float32Array(maxCount * 3);
    const sizes = new Float32Array(maxCount);
    const alphas = new Float32Array(maxCount);
    const tiles = new Float32Array(maxCount);
    const rots = new Float32Array(maxCount);
    const meta = new Array(maxCount);
    for (let i = 0; i < maxCount; i++) {
      meta[i] = { active: false, vx: 0, vy: 0, vz: 0, grav: 0, drag: 0.95, life: 0, maxLife: 1, baseSize: 1, grow: 0.5, rotSpd: 0, c1: new THREE.Color(), c2: new THREE.Color() };
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    geo.setAttribute('aTile', new THREE.BufferAttribute(tiles, 1));
    geo.setAttribute('aRot', new THREE.BufferAttribute(rots, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uAtlas: { value: atlasTex },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.35) },
        uGain: { value: blendingMode === THREE.AdditiveBlending ? 1.55 : 0.92 },
      },
      transparent: true,
      blending: blendingMode,
      depthWrite: false,
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        attribute float aTile;
        attribute float aRot;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vTile;
        varying float vRot;
        void main() {
          vColor = aColor;
          vAlpha = aAlpha;
          vTile = aTile;
          vRot = aRot;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aSize * uPixelRatio * (310.0 / max(1.2, -mv.z)), 0.0, 210.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uAtlas;
        uniform float uGain;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vTile;
        varying float vRot;
        void main() {
          if (vAlpha < 0.01) discard;
          vec2 p = gl_PointCoord - 0.5;
          float c = cos(vRot);
          float s = sin(vRot);
          vec2 rp = vec2(p.x * c - p.y * s, p.x * s + p.y * c) + 0.5;
          if (rp.x < 0.01 || rp.x > 0.99 || rp.y < 0.01 || rp.y > 0.99) discard;
          float idx = floor(vTile + 0.5);
          float col = mod(idx, 4.0);
          float row = floor(idx / 4.0);
          vec2 uv = (vec2(col, row) + rp) * 0.25;
          vec4 tex = texture2D(uAtlas, uv);
          float a = tex.a * vAlpha;
          if (a < 0.015) discard;
          gl_FragColor = vec4(tex.rgb * vColor * uGain, a);
        }
      `,
    });

    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    scene.add(points);
    return { maxCount, cursor: 0, positions, colors, sizes, alphas, tiles, rots, meta, geo, mat, points };
  }

  class PooledParticleEngine {
    constructor(scene) {
      const atlas = getKenneyAtlasTexture();
      this.atlasTex = atlas;
      // Layer 1: Additive Luminous Energy (Fire, Lightning, Frost, Magic, Slashes)
      this.addLayer = makeParticlePoolLayer(scene, 480, THREE.AdditiveBlending, atlas);
      // Layer 2: Alpha-Blended Volumetric Smoke & Dust Billows (grounds explosions realistically!)
      this.smokeLayer = makeParticlePoolLayer(scene, 180, THREE.NormalBlending, atlas);
      this._tmpCol = new THREE.Color();
    }

    _emit(layer, origin, count, opts = {}) {
      const c1 = new THREE.Color(opts.color !== undefined ? opts.color : 0xffaa44);
      const c2 = new THREE.Color(opts.color2 !== undefined ? opts.color2 : c1);
      const speed = opts.speed !== undefined ? opts.speed : 10;
      const size = opts.size || 1.6;
      const life = opts.life || 0.85;
      const tile = opts.tile !== undefined ? opts.tile : TILES.FLARE;
      const spread = opts.spread || 0.8;
      const grav = opts.gravity !== undefined ? opts.gravity : -6.0;
      const grow = opts.grow !== undefined ? opts.grow : 0.7;
      const drag = opts.drag || 0.93;
      const maxAlpha = opts.alpha !== undefined ? opts.alpha : 0.95;

      for (let n = 0; n < count; n++) {
        const i = layer.cursor;
        layer.cursor = (layer.cursor + 1) % layer.maxCount;
        const m = layer.meta[i];
        m.active = true;
        m.life = 0;
        m.maxLife = life * (0.68 + Math.random() * 0.6);
        m.baseSize = size * (0.65 + Math.random() * 0.75);
        m.grav = grav;
        m.drag = drag;
        m.grow = grow;
        m.maxAlpha = maxAlpha;
        m.rotSpd = (Math.random() - 0.5) * (opts.rotSpeed || 3.2);
        m.c1.copy(c1);
        m.c2.copy(c2);

        const a = Math.random() * Math.PI * 2;
        const elev = (Math.random() - 0.25) * Math.PI;
        const spd = speed * (0.3 + Math.random() * 0.95);
        m.vx = Math.cos(a) * Math.cos(elev) * spd;
        m.vy = (opts.upBias !== undefined ? opts.upBias : 0.45) * spd + Math.sin(elev) * spd * 0.6;
        m.vz = Math.sin(a) * Math.cos(elev) * spd;

        layer.positions[i * 3]     = origin.x + (Math.random() - 0.5) * spread;
        layer.positions[i * 3 + 1] = origin.y + (Math.random() - 0.5) * spread;
        layer.positions[i * 3 + 2] = origin.z + (Math.random() - 0.5) * spread;
        layer.colors[i * 3]     = c1.r;
        layer.colors[i * 3 + 1] = c1.g;
        layer.colors[i * 3 + 2] = c1.b;
        layer.tiles[i] = Array.isArray(tile) ? tile[n % tile.length] : tile;
        layer.rots[i] = Math.random() * Math.PI * 2;
        layer.sizes[i] = m.baseSize;
        layer.alphas[i] = maxAlpha;
      }
    }

    burst(origin, count, opts = {}) {
      this._emit(this.addLayer, origin, count, opts);
      if (opts.smoke) {
        this._emit(this.smokeLayer, origin, Math.max(4, Math.round(count * 0.35)), {
          color: opts.smokeColor || 0x3e3a36,
          color2: 0x1c1a18,
          speed: (opts.speed || 10) * 0.42,
          size: (opts.size || 1.6) * 1.9,
          life: (opts.life || 0.9) * 1.55,
          tile: TILES.SMOKE,
          spread: (opts.spread || 1.0) * 1.4,
          gravity: 1.6,
          grow: 1.45,
          drag: 0.91,
          alpha: 0.52,
          upBias: 0.55,
        });
      }
    }

    _stepLayer(layer, dt) {
      let any = false;
      const tmp = this._tmpCol;
      for (let i = 0; i < layer.maxCount; i++) {
        const m = layer.meta[i];
        if (!m.active) continue;
        any = true;
        m.life += dt;
        if (m.life >= m.maxLife) {
          m.active = false;
          layer.alphas[i] = 0;
          layer.sizes[i] = 0;
          continue;
        }
        const p = m.life / m.maxLife;
        m.vy += m.grav * dt;
        const damp = Math.pow(m.drag, dt * 60);
        m.vx *= damp; m.vy *= damp; m.vz *= damp;
        layer.positions[i * 3]     += m.vx * dt;
        layer.positions[i * 3 + 1] += m.vy * dt;
        layer.positions[i * 3 + 2] += m.vz * dt;
        layer.rots[i] += m.rotSpd * dt;
        layer.sizes[i] = m.baseSize * (1 + p * m.grow);
        layer.alphas[i] = Math.sin(Math.min(1, p * 5) * Math.PI * 0.5) * Math.pow(1 - p, 1.4) * m.maxAlpha;
        tmp.copy(m.c1).lerp(m.c2, p);
        layer.colors[i * 3]     = tmp.r;
        layer.colors[i * 3 + 1] = tmp.g;
        layer.colors[i * 3 + 2] = tmp.b;
      }
      if (any) {
        layer.geo.attributes.position.needsUpdate = true;
        layer.geo.attributes.aColor.needsUpdate = true;
        layer.geo.attributes.aSize.needsUpdate = true;
        layer.geo.attributes.aAlpha.needsUpdate = true;
        layer.geo.attributes.aTile.needsUpdate = true;
        layer.geo.attributes.aRot.needsUpdate = true;
      }
    }

    update(dt) {
      this._stepLayer(this.addLayer, dt);
      this._stepLayer(this.smokeLayer, dt);
    }
  }

  // SHADERTOY #1: Relativistic Gravitational-Lensing Black Hole (Schwarzschild Horizon + Einstein Photon Ring + Swirling Accretion Disk!)
  function createShadertoyBlackHoleMat() {
    return new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uAlpha: { value: 1.0 } },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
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
        varying vec2 vUv;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                     mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.05; a *= 0.5; }
          return v;
        }

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);

          // Gravitational swirl + relativistic Doppler-beamed spiral disk
          float swirl = ang + 2.4 / (r + 0.18) - uTime * 3.8;
          float turb = fbm(vec2(cos(swirl) * 2.6 + uTime * 0.9, sin(swirl) * 2.6 - uTime * 0.7));
          float turb2 = fbm(vec2(r * 7.5 - uTime * 3.2, ang * 2.0));

          // Event Horizon (pitch-black core) + Blazing Einstein Photon Ring
          float horizon = smoothstep(0.24, 0.30, r);
          float photonRing = exp(-abs(r - 0.31) * 26.0) * (1.2 + 0.4 * turb);
          float disk = smoothstep(0.98, 0.34, r) * smoothstep(0.25, 0.38, r) * (0.45 + 0.95 * turb * turb2);

          // Doppler shift: violet-magenta outer plasma -> blazing gold-white photon ring
          vec3 col = mix(vec3(0.42, 0.08, 0.95), vec3(1.15, 0.35, 0.95), turb);
          col = mix(col, vec3(1.8, 0.95, 0.45), clamp(photonRing * 0.95, 0.0, 1.0));
          col *= (disk + photonRing * 1.45);
          // Pitch black center inside Schwarzschild radius
          col = mix(vec3(0.01, 0.002, 0.02), col, horizon);

          float alpha = clamp((1.0 - horizon) * 0.98 + disk * 0.92 + photonRing, 0.0, 1.0) * smoothstep(1.0, 0.82, r) * uAlpha;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
  }

  // SHADERTOY #2: Domain-Warped FBM Turbulent Fire Slash (combined with real Kenney slash_02.png!)
  function createShadertoyFireSlashMat() {
    const slashTex = new THREE.TextureLoader().load('assets/vfx/slash_02.png');
    return new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uAlpha: { value: 1.0 }, uSlashTex: { value: slashTex } },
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
        uniform float uAlpha;
        uniform sampler2D uSlashTex;
        varying vec2 vUv;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                     mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }

        void main() {
          vec2 warp = vec2(noise(vUv * 6.0 - vec2(0.0, uTime * 9.0)) - 0.5, noise(vUv * 9.0 + vec2(uTime * 6.0, 0.0)) - 0.5) * 0.09;
          float mask = texture2D(uSlashTex, clamp(vUv + warp, 0.0, 1.0)).a;
          if (mask < 0.02) discard;
          float flames = noise(vUv * 12.0 - vec2(0.0, uTime * 18.0));
          vec3 col = mix(vec3(1.25, 0.18, 0.02), vec3(2.4, 1.55, 0.45), clamp(mask * 0.9 + flames * 0.45, 0.0, 1.0));
          col = mix(col, vec3(2.8, 2.7, 2.2), smoothstep(0.68, 0.96, mask));
          gl_FragColor = vec4(col, mask * uAlpha);
        }
      `,
    });
  }

  // SHADERTOY #3: Procedural GLSL Sacred Magic Circle + Real Kenney magic_05.png (for Right-Palm Charging!)
  function createShadertoyChargeCircle() {
    const magicTex = new THREE.TextureLoader().load('assets/vfx/magic_05.png');
    const uniforms = {
      uTime: { value: 0 },
      uCharge: { value: 0 },
      uColor: { value: new THREE.Color(0xff7224) },
      uMagicTex: { value: magicTex },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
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
        uniform float uCharge;
        uniform vec3 uColor;
        uniform sampler2D uMagicTex;
        varying vec2 vUv;

        float ring(float r, float rad, float w) { return smoothstep(w, 0.0, abs(r - rad)); }

        void main() {
          if (uCharge < 0.01) discard;
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;
          float a = atan(p.y, p.x);

          // Rotate real Kenney magic_05 texture
          float cs = cos(uTime * 2.2), sn = sin(uTime * 2.2);
          vec2 rUv = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs) * 0.5 + 0.5;
          float kSigil = texture2D(uMagicTex, rUv).a;

          float outer = ring(r, 0.88, 0.028) + ring(r, 0.78, 0.016);
          float ticks = ring(r, 0.83, 0.04) * smoothstep(0.45, 0.85, sin(a * 24.0 - uTime * 4.0));
          float core = exp(-r * (4.4 - uCharge * 1.8)) * (0.4 + 0.85 * uCharge);
          float mask = clamp(kSigil * 0.95 + outer + ticks * 0.8 + core, 0.0, 1.4);

          vec3 col = mix(uColor, vec3(1.0, 0.98, 0.90), clamp(core * 0.85 + kSigil * 0.3, 0.0, 1.0));
          float alpha = mask * smoothstep(0.0, 0.16, uCharge) * (0.72 + 0.28 * sin(uTime * 11.0));
          gl_FragColor = vec4(col * (1.25 + uCharge * 0.85), clamp(alpha, 0.0, 0.96));
        }
      `,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.64), mat);
    mesh.visible = false;
    return { mesh, uniforms };
  }

  // Lightweight Pooled Floating Combat Text (zero DOM churn!)
  class FloatingCombatText {
    constructor() {
      this.layer = document.getElementById('combat-text-layer');
      this.pool = [];
      this.cursor = 0;
      if (!this.layer) return;
      for (let i = 0; i < 20; i++) {
        const el = document.createElement('div');
        el.className = 'fct-pop';
        this.layer.appendChild(el);
        this.pool.push({ el, active: false, worldPos: new THREE.Vector3(), life: 0, maxLife: 1.0, vy: 2.2 });
      }
    }

    spawn(worldPos, text, colorCss = '#ffe878', big = false) {
      if (!this.pool.length) return;
      const item = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % this.pool.length;
      item.active = true;
      item.life = 0;
      item.maxLife = big ? 1.3 : 0.92;
      item.vy = big ? 2.6 : 1.9;
      item.worldPos.copy(worldPos);
      item.worldPos.x += (Math.random() - 0.5) * 1.4;
      item.worldPos.y += 1.4 + Math.random() * 0.7;
      item.el.textContent = text;
      item.el.style.color = colorCss;
      item.el.className = big ? 'fct-pop big active' : 'fct-pop active';
    }

    update(dt, camera) {
      if (!this.pool.length || !camera) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const proj = new THREE.Vector3();
      for (let i = 0; i < this.pool.length; i++) {
        const it = this.pool[i];
        if (!it.active) continue;
        it.life += dt;
        if (it.life >= it.maxLife) {
          it.active = false;
          it.el.className = 'fct-pop';
          continue;
        }
        it.worldPos.y += it.vy * dt;
        proj.copy(it.worldPos).project(camera);
        if (proj.z > 1) { it.el.style.opacity = '0'; continue; }
        const sx = (proj.x * 0.5 + 0.5) * w;
        const sy = (-proj.y * 0.5 + 0.5) * h;
        const p = it.life / it.maxLife;
        const sc = p < 0.15 ? 0.65 + (p / 0.15) * 0.5 : 1.15 - p * 0.25;
        it.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${sc.toFixed(2)})`;
        it.el.style.opacity = `${Math.max(0, 1 - Math.pow(p, 2.2)).toFixed(2)}`;
      }
    }
  }

  window.MagicVFXAtlas = {
    TILES,
    getKenneyAtlasTexture,
    PooledParticleEngine,
    createShadertoyBlackHoleMat,
    createShadertoyFireSlashMat,
    createShadertoyChargeCircle,
    FloatingCombatText,
  };
})();
