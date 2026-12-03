// High-Performance WebGL VFX Atlas (4x4 Procedural Sprite Sheet, 0 HTTP requests!)
// + Zero-GC 600-Particle GPU Pool + Shadertoy-Style Procedural GLSL Magic Circle + Floating Combat Text
(function () {
  function createProceduralVFXAtlas() {
    const size = 512;
    const cell = size / 4; // 128px per tile
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');

    const drawTile = (col, row, fn) => {
      ctx.save();
      ctx.translate(col * cell + cell / 2, row * cell + cell / 2);
      fn(ctx, cell / 2);
      ctx.restore();
    };

    // [0] Luminous Soft Glow Star
    drawTile(0, 0, (g, r) => {
      const gr = g.createRadialGradient(0, 0, 2, 0, 0, r * 0.9);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.35, 'rgba(255,255,255,0.68)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.beginPath(); g.arc(0, 0, r * 0.9, 0, Math.PI * 2); g.fill();
    });

    // [1] Stylized Anime Fire Plume
    drawTile(1, 0, (g, r) => {
      for (let i = 0; i < 4; i++) {
        const yOff = (i - 1.5) * 10;
        const rad = r * (0.62 - i * 0.1);
        const gr = g.createRadialGradient(0, yOff, 2, 0, yOff, rad);
        gr.addColorStop(0, 'rgba(255,255,255,0.95)');
        gr.addColorStop(0.5, 'rgba(255,235,200,0.65)');
        gr.addColorStop(1, 'rgba(255,200,140,0)');
        g.fillStyle = gr;
        g.beginPath(); g.arc(0, yOff, rad, 0, Math.PI * 2); g.fill();
      }
    });

    // [2] Electric Plasma Spark
    drawTile(2, 0, (g, r) => {
      g.strokeStyle = '#ffffff';
      g.lineWidth = 4;
      g.shadowColor = '#ffffff';
      g.shadowBlur = 12;
      g.beginPath();
      g.moveTo(-r * 0.72, -r * 0.2);
      g.lineTo(-r * 0.15, r * 0.12);
      g.lineTo(r * 0.18, -r * 0.22);
      g.lineTo(r * 0.72, r * 0.18);
      g.stroke();
    });

    // [3] Crystalline Frost Diamond
    drawTile(3, 0, (g, r) => {
      g.fillStyle = '#ffffff';
      g.shadowColor = '#ffffff';
      g.shadowBlur = 10;
      g.beginPath();
      g.moveTo(0, -r * 0.78);
      g.lineTo(r * 0.36, 0);
      g.lineTo(0, r * 0.78);
      g.lineTo(-r * 0.36, 0);
      g.closePath();
      g.fill();
    });

    // [4] Void / Shock Ring
    drawTile(0, 1, (g, r) => {
      g.strokeStyle = 'rgba(255,255,255,0.92)';
      g.lineWidth = 8;
      g.shadowColor = '#ffffff';
      g.shadowBlur = 14;
      g.beginPath(); g.arc(0, 0, r * 0.62, 0, Math.PI * 2); g.stroke();
    });

    // [5] Wind Petal / Blossom Leaf
    drawTile(1, 1, (g, r) => {
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(0, -r * 0.68);
      g.quadraticCurveTo(r * 0.52, -r * 0.12, 0, r * 0.68);
      g.quadraticCurveTo(-r * 0.52, -r * 0.12, 0, -r * 0.68);
      g.fill();
    });

    // [6] Anime 4-Point Sakuga Cross-Flare
    drawTile(2, 1, (g, r) => {
      g.fillStyle = '#ffffff';
      g.shadowColor = '#ffffff';
      g.shadowBlur = 12;
      for (let i = 0; i < 4; i++) {
        g.save();
        g.rotate((i * Math.PI) / 2);
        g.beginPath();
        g.moveTo(0, -r * 0.85);
        g.lineTo(r * 0.14, 0);
        g.lineTo(0, r * 0.18);
        g.lineTo(-r * 0.14, 0);
        g.closePath();
        g.fill();
        g.restore();
      }
    });

    // [7] Soft Smoke / Cloud Puff
    drawTile(3, 1, (g, r) => {
      [[0, 0, 0.58], [-18, 12, 0.44], [20, 8, 0.46], [4, -16, 0.42]].forEach(([x, y, s]) => {
        const gr = g.createRadialGradient(x, y, 2, x, y, r * s);
        gr.addColorStop(0, 'rgba(255,255,255,0.55)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        g.beginPath(); g.arc(x, y, r * s, 0, Math.PI * 2); g.fill();
      });
    });

    // [8..11] 4-Frame Expanding Arcane Burst Sequence
    for (let f = 0; f < 4; f++) {
      drawTile(f, 2, (g, r) => {
        const rad = r * (0.28 + f * 0.18);
        g.strokeStyle = `rgba(255,255,255,${1 - f * 0.2})`;
        g.lineWidth = Math.max(2, 10 - f * 2);
        g.beginPath(); g.arc(0, 0, rad, 0, Math.PI * 2); g.stroke();
      });
    }

    // [12..15] 4-Frame Spinning Star Sparkles
    for (let f = 0; f < 4; f++) {
      drawTile(f, 3, (g, r) => {
        g.rotate(f * 0.4);
        g.fillStyle = '#ffffff';
        const s = r * (0.72 - f * 0.1);
        for (let k = 0; k < 6; k++) {
          g.rotate(Math.PI / 3);
          g.fillRect(-2.5, -s, 5, s * 2);
        }
      });
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.flipY = false;
    return tex;
  }

  // Zero-GC 600-Particle GPU-Pooled Billboard Engine (single draw call!)
  class PooledParticleEngine {
    constructor(scene, maxCount = 600) {
      this.maxCount = maxCount;
      this.cursor = 0;
      this.atlasTex = createProceduralVFXAtlas();

      this.positions = new Float32Array(maxCount * 3);
      this.colors = new Float32Array(maxCount * 3);
      this.sizes = new Float32Array(maxCount);
      this.alphas = new Float32Array(maxCount);
      this.tiles = new Float32Array(maxCount);

      this.meta = new Array(maxCount);
      for (let i = 0; i < maxCount; i++) {
        this.meta[i] = { active: false, vx: 0, vy: 0, vz: 0, grav: 0, drag: 0.96, life: 0, maxLife: 1, baseSize: 1, grow: 0 };
        this.alphas[i] = 0;
        this.sizes[i] = 0;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
      geo.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 3));
      geo.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1));
      geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphas, 1));
      geo.setAttribute('aTile', new THREE.BufferAttribute(this.tiles, 1));
      this.geo = geo;

      this.mat = new THREE.ShaderMaterial({
        uniforms: {
          uAtlas: { value: this.atlasTex },
          uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexShader: `
          attribute vec3 aColor;
          attribute float aSize;
          attribute float aAlpha;
          attribute float aTile;
          uniform float uPixelRatio;
          varying vec3 vColor;
          varying float vAlpha;
          varying float vTile;
          void main() {
            vColor = aColor;
            vAlpha = aAlpha;
            vTile = aTile;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = clamp(aSize * uPixelRatio * (260.0 / max(1.0, -mv.z)), 0.0, 140.0);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform sampler2D uAtlas;
          varying vec3 vColor;
          varying float vAlpha;
          varying float vTile;
          void main() {
            if (vAlpha < 0.01) discard;
            float idx = floor(vTile + 0.5);
            float col = mod(idx, 4.0);
            float row = floor(idx / 4.0);
            vec2 uv = (vec2(col, row) + gl_PointCoord) * 0.25;
            vec4 tex = texture2D(uAtlas, uv);
            float a = tex.a * vAlpha;
            if (a < 0.02) discard;
            gl_FragColor = vec4(tex.rgb * vColor * 1.45, a);
          }
        `,
      });

      this.points = new THREE.Points(geo, this.mat);
      this.points.frustumCulled = false;
      scene.add(this.points);
    }

    burst(origin, count, opts = {}) {
      const col = new THREE.Color(opts.color !== undefined ? opts.color : 0xffb84d);
      const col2 = opts.color2 !== undefined ? new THREE.Color(opts.color2) : col;
      const speed = opts.speed || 10;
      const size = opts.size || 1.2;
      const life = opts.life || 0.85;
      const tile = opts.tile !== undefined ? opts.tile : 0;
      const spread = opts.spread || 0.6;
      const gravity = opts.gravity !== undefined ? opts.gravity : -9.5;
      const grow = opts.grow || 0.4;
      const tmp = new THREE.Color();

      for (let n = 0; n < count; n++) {
        const i = this.cursor;
        this.cursor = (this.cursor + 1) % this.maxCount;
        const m = this.meta[i];
        m.active = true;
        m.life = 0;
        m.maxLife = life * (0.65 + Math.random() * 0.65);
        m.baseSize = size * (0.65 + Math.random() * 0.75);
        m.grav = gravity;
        m.drag = opts.drag || 0.94;
        m.grow = grow;

        const a = Math.random() * Math.PI * 2;
        const elev = (Math.random() - 0.25) * Math.PI;
        const spd = speed * (0.35 + Math.random() * 0.95);
        m.vx = Math.cos(a) * Math.cos(elev) * spd;
        m.vy = (opts.upBias || 0.45) * spd + Math.sin(elev) * spd * 0.65;
        m.vz = Math.sin(a) * Math.cos(elev) * spd;

        this.positions[i * 3]     = origin.x + (Math.random() - 0.5) * spread;
        this.positions[i * 3 + 1] = origin.y + (Math.random() - 0.5) * spread;
        this.positions[i * 3 + 2] = origin.z + (Math.random() - 0.5) * spread;

        tmp.copy(col).lerp(col2, Math.random());
        this.colors[i * 3]     = tmp.r;
        this.colors[i * 3 + 1] = tmp.g;
        this.colors[i * 3 + 2] = tmp.b;
        this.tiles[i] = Array.isArray(tile) ? tile[n % tile.length] : tile;
        this.sizes[i] = m.baseSize;
        this.alphas[i] = 1.0;
      }
    }

    update(dt) {
      let any = false;
      for (let i = 0; i < this.maxCount; i++) {
        const m = this.meta[i];
        if (!m.active) continue;
        any = true;
        m.life += dt;
        if (m.life >= m.maxLife) {
          m.active = false;
          this.alphas[i] = 0;
          this.sizes[i] = 0;
          continue;
        }
        const p = m.life / m.maxLife;
        m.vy += m.grav * dt;
        const damp = Math.pow(m.drag, dt * 60);
        m.vx *= damp;
        m.vy *= damp;
        m.vz *= damp;
        this.positions[i * 3]     += m.vx * dt;
        this.positions[i * 3 + 1] += m.vy * dt;
        this.positions[i * 3 + 2] += m.vz * dt;
        this.sizes[i] = m.baseSize * (1 + p * m.grow);
        this.alphas[i] = Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * Math.pow(1 - p, 1.35);
      }
      if (any) {
        this.geo.attributes.position.needsUpdate = true;
        this.geo.attributes.aColor.needsUpdate = true;
        this.geo.attributes.aSize.needsUpdate = true;
        this.geo.attributes.aAlpha.needsUpdate = true;
        this.geo.attributes.aTile.needsUpdate = true;
      }
    }
  }

  // Shadertoy-Inspired Procedural GLSL Sacred Magic Circle (floats in front of palm while charging!)
  function createShadertoyChargeCircle() {
    const uniforms = {
      uTime: { value: 0 },
      uCharge: { value: 0 },
      uColor: { value: new THREE.Color(0xff7224) },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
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
        uniform float uCharge;
        uniform vec3 uColor;
        varying vec2 vUv;

        float ring(float r, float rad, float w) {
          return smoothstep(w, 0.0, abs(r - rad));
        }

        void main() {
          if (uCharge < 0.01) discard;
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;
          float a = atan(p.y, p.x);

          // Concentric rotating arcane rings + rune ticks (Shadertoy SDF style!)
          float outer = ring(r, 0.86, 0.032) + ring(r, 0.76, 0.018);
          float ticks = ring(r, 0.81, 0.045) * smoothstep(0.45, 0.85, sin(a * 24.0 + uTime * 3.8));
          float inner = ring(r, 0.52, 0.022);

          // Rotating 6-point sacred star polygon SDF
          float a1 = a + uTime * 1.9;
          float a2 = a - uTime * 1.9;
          float tri1 = abs(cos(mod(a1, 2.09439) - 1.04719) * r - 0.38);
          float tri2 = abs(cos(mod(a2, 2.09439) - 1.04719) * r - 0.38);
          float star = (smoothstep(0.024, 0.0, tri1) + smoothstep(0.024, 0.0, tri2)) * step(r, 0.76);

          // Radial core flare scaling with charge progress
          float core = exp(-r * (4.6 - uCharge * 2.0)) * (0.45 + 0.85 * uCharge);
          float mask = clamp(outer + ticks * 0.8 + inner + star * 0.75 + core, 0.0, 1.4);

          vec3 col = mix(uColor, vec3(1.0, 0.98, 0.88), clamp(core * 0.9 + star * 0.35, 0.0, 1.0));
          float alpha = mask * smoothstep(0.0, 0.18, uCharge) * (0.65 + 0.35 * sin(uTime * 12.0));
          gl_FragColor = vec4(col * (1.25 + uCharge * 0.9), clamp(alpha, 0.0, 0.96));
        }
      `,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), mat);
    mesh.visible = false;
    return { mesh, uniforms };
  }

  // Lightweight DOM Floating Damage & Elemental Reaction Popups (pooled 24 DOM nodes, zero churn!)
  class FloatingCombatText {
    constructor() {
      this.layer = document.getElementById('combat-text-layer');
      this.pool = [];
      this.cursor = 0;
      if (!this.layer) return;
      for (let i = 0; i < 24; i++) {
        const el = document.createElement('div');
        el.className = 'fct-pop';
        this.layer.appendChild(el);
        this.pool.push({ el, active: false, worldPos: new THREE.Vector3(), life: 0, maxLife: 1.05, vy: 2.2 });
      }
    }

    spawn(worldPos, text, colorCss = '#ffe878', big = false) {
      if (!this.pool.length) return;
      const item = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % this.pool.length;
      item.active = true;
      item.life = 0;
      item.maxLife = big ? 1.35 : 0.95;
      item.vy = big ? 2.6 : 1.9;
      item.worldPos.copy(worldPos);
      item.worldPos.x += (Math.random() - 0.5) * 1.4;
      item.worldPos.y += 1.4 + Math.random() * 0.8;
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
        if (proj.z > 1) {
          it.el.style.opacity = '0';
          continue;
        }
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
    createProceduralVFXAtlas,
    PooledParticleEngine,
    createShadertoyChargeCircle,
    FloatingCombatText,
  };
})();
