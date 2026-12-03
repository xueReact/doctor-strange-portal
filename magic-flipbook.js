// 100% Real OpenGameArt.org CC0 Multi-Frame Animated Flipbook VFX Engine
// Zero hand-coded procedural spell meshes! Every frame comes directly from artist-painted / Blender-rendered PNG sprite sheets.
(function () {
  const FLIPBOOK_MANIFEST = {
    fire_bomb:        { path: 'assets/vfx/flipbooks/fire_bomb.png',        cols: 5, rows: 3, frames: 15, fps: 18, additive: false, gain: 1.25, pixel: true  },
    fire_inferno:     { path: 'assets/vfx/flipbooks/fire_inferno.png',     cols: 5, rows: 4, frames: 20, fps: 22, additive: true,  gain: 1.55, pixel: false },
    fire_seal:        { path: 'assets/vfx/flipbooks/fire_seal.png',        cols: 5, rows: 4, frames: 20, fps: 20, additive: true,  gain: 1.50, pixel: false },
    ice_pillar:       { path: 'assets/vfx/flipbooks/ice_pillar.png',       cols: 6, rows: 4, frames: 22, fps: 22, additive: true,  gain: 1.55, pixel: false },
    lightning_orb:    { path: 'assets/vfx/flipbooks/lightning_orb.png',    cols: 5, rows: 4, frames: 20, fps: 24, additive: true,  gain: 1.65, pixel: false },
    lightning_strike: { path: 'assets/vfx/flipbooks/lightning_strike.png', cols: 4, rows: 3, frames: 11, fps: 18, additive: false, gain: 1.32, pixel: true  },
    smoke_burst:      { path: 'assets/vfx/flipbooks/smoke_burst.png',      cols: 5, rows: 4, frames: 19, fps: 18, additive: false, gain: 0.95, pixel: false },
    void_bolt:        { path: 'assets/vfx/flipbooks/void_bolt.png',        cols: 4, rows: 3, frames: 12, fps: 18, additive: false, gain: 1.32, pixel: true  },
    void_collapse:    { path: 'assets/vfx/flipbooks/void_collapse.png',    cols: 5, rows: 4, frames: 20, fps: 22, additive: true,  gain: 1.60, pixel: false },
    wind_aura:        { path: 'assets/vfx/flipbooks/wind_aura.png',        cols: 8, rows: 4, frames: 32, fps: 24, additive: true,  gain: 1.48, pixel: false },
    wind_vortex:      { path: 'assets/vfx/flipbooks/wind_vortex.png',      cols: 5, rows: 3, frames: 13, fps: 20, additive: true,  gain: 1.55, pixel: false },
  };

  const VERT_SRC = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const FRAG_SRC = `
    uniform sampler2D uMap;
    uniform float uCols;
    uniform float uRows;
    uniform float uFrame;
    uniform vec3 uTint;
    uniform float uAlpha;
    uniform float uGain;
    uniform float uAdditive;
    varying vec2 vUv;

    void main() {
      float idx = floor(uFrame);
      float col = mod(idx, uCols);
      float rowFromTop = floor(idx / uCols);
      float rowFromBottom = (uRows - 1.0) - rowFromTop;

      // Inset 0.004 to prevent neighbor-frame bleed on linear filtering
      vec2 cellUv = clamp(vUv, 0.004, 0.996);
      vec2 uv = vec2((col + cellUv.x) / uCols, (rowFromBottom + cellUv.y) / uRows);

      vec4 tex = texture2D(uMap, uv);
      float a = tex.a * uAlpha;
      if (a < 0.015) discard;

      vec3 rgb = tex.rgb * uTint * uGain;
      if (uAdditive > 0.5) {
        gl_FragColor = vec4(rgb * a, a);
      } else {
        gl_FragColor = vec4(rgb, a);
      }
    }
  `;

  class FlipbookVFXEngine {
    constructor(scene, poolSize = 48) {
      this.scene = scene;
      this.textures = {};
      this.loadedCount = 0;
      this.totalCount = Object.keys(FLIPBOOK_MANIFEST).length;
      this.pool = [];
      this.cursor = 0;

      const loader = new THREE.TextureLoader();
      Object.entries(FLIPBOOK_MANIFEST).forEach(([key, cfg]) => {
        const tex = loader.load(
          cfg.path,
          () => { this.loadedCount++; },
          undefined,
          () => { this.loadedCount++; }
        );
        tex.encoding = THREE.sRGBEncoding;
        tex.flipY = true;
        tex.generateMipmaps = false;
        tex.minFilter = cfg.pixel ? THREE.NearestFilter : THREE.LinearFilter;
        tex.magFilter = cfg.pixel ? THREE.NearestFilter : THREE.LinearFilter;
        this.textures[key] = tex;
      });

      this.sharedGeo = new THREE.PlaneGeometry(1, 1);
      this._tmpVec = new THREE.Vector3();

      for (let i = 0; i < poolSize; i++) {
        const uniforms = {
          uMap:      { value: this.textures.fire_bomb },
          uCols:     { value: 5 },
          uRows:     { value: 3 },
          uFrame:    { value: 0 },
          uTint:     { value: new THREE.Color(0xffffff) },
          uAlpha:    { value: 1.0 },
          uGain:     { value: 1.35 },
          uAdditive: { value: 0.0 },
        };
        const mat = new THREE.ShaderMaterial({
          uniforms,
          vertexShader: VERT_SRC,
          fragmentShader: FRAG_SRC,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.NormalBlending,
        });
        const mesh = new THREE.Mesh(this.sharedGeo, mat);
        mesh.visible = false;
        mesh.frustumCulled = false;
        scene.add(mesh);

        this.pool.push({
          active: false,
          mesh,
          mat,
          uniforms,
          key: 'fire_bomb',
          frames: 15,
          fps: 18,
          age: 0,
          delay: 0,
          loops: 1,
          loopCount: 0,
          fadeOut: 0.18,
          scaleStart: 4,
          scaleEnd: 4,
          aspect: 1,
          mode: 'billboard', // 'billboard' | 'upright' | 'ground'
          spin: 0,
          angle: 0,
          vel: new THREE.Vector3(),
          gravity: 0,
          homing: null,
          homingSpeed: 0,
          onDone: null,
          persistentId: null,
        });
      }
    }

    spawn(key, position, opts = {}) {
      const cfg = FLIPBOOK_MANIFEST[key];
      if (!cfg) return null;

      // Find free slot or recycle oldest non-persistent slot
      let slot = null;
      for (let k = 0; k < this.pool.length; k++) {
        const idx = (this.cursor + k) % this.pool.length;
        if (!this.pool[idx].active) {
          slot = this.pool[idx];
          this.cursor = (idx + 1) % this.pool.length;
          break;
        }
      }
      if (!slot) {
        for (let k = 0; k < this.pool.length; k++) {
          const idx = (this.cursor + k) % this.pool.length;
          if (!this.pool[idx].persistentId) {
            slot = this.pool[idx];
            this.cursor = (idx + 1) % this.pool.length;
            break;
          }
        }
      }
      if (!slot) return null;

      const additive = opts.additive !== undefined ? opts.additive : cfg.additive;
      slot.active = true;
      slot.key = key;
      slot.frames = cfg.frames;
      slot.fps = opts.fps || cfg.fps;
      slot.age = 0;
      slot.delay = opts.delay || 0;
      slot.loops = opts.loops !== undefined ? opts.loops : 1; // 0 = infinite loop until killed
      slot.loopCount = 0;
      slot.fadeOut = opts.fadeOut !== undefined ? opts.fadeOut : 0.2;
      slot.scaleStart = opts.scale || 5.0;
      slot.scaleEnd = opts.scaleEnd !== undefined ? opts.scaleEnd : slot.scaleStart * (opts.grow || 1.08);
      slot.aspect = opts.aspect || 1.0;
      slot.mode = opts.ground ? 'ground' : (opts.upright ? 'upright' : 'billboard');
      slot.spin = opts.spin || 0;
      slot.angle = opts.angle || 0;
      slot.vel.set(0, 0, 0);
      if (opts.velocity) slot.vel.copy(opts.velocity);
      slot.gravity = opts.gravity || 0;
      slot.homing = opts.homing || null;
      slot.homingSpeed = opts.homingSpeed || 22;
      slot.onDone = opts.onDone || null;
      slot.persistentId = opts.persistentId || null;

      const u = slot.uniforms;
      u.uMap.value = this.textures[key];
      u.uCols.value = cfg.cols;
      u.uRows.value = cfg.rows;
      u.uFrame.value = 0;
      u.uTint.value.set(opts.tint !== undefined ? opts.tint : 0xffffff);
      u.uAlpha.value = opts.alpha !== undefined ? opts.alpha : 1.0;
      u.uGain.value = opts.gain !== undefined ? opts.gain : cfg.gain;
      u.uAdditive.value = additive ? 1.0 : 0.0;

      const wantBlend = additive ? THREE.AdditiveBlending : THREE.NormalBlending;
      if (slot.mat.blending !== wantBlend) {
        slot.mat.blending = wantBlend;
        slot.mat.needsUpdate = true;
      }

      slot.mesh.position.copy(position);
      slot.mesh.scale.set(slot.scaleStart * slot.aspect, slot.scaleStart, 1);
      slot.mesh.renderOrder = opts.renderOrder !== undefined ? opts.renderOrder : (additive ? 12 : 10);
      slot.mesh.visible = slot.delay <= 0;

      if (slot.mode === 'ground') {
        slot.mesh.rotation.set(-Math.PI * 0.5, 0, slot.angle);
      }
      return slot;
    }

    kill(slot) {
      if (!slot) return;
      slot.active = false;
      slot.persistentId = null;
      slot.homing = null;
      slot.onDone = null;
      slot.mesh.visible = false;
    }

    killByPersistentId(id) {
      for (let i = 0; i < this.pool.length; i++) {
        if (this.pool[i].active && this.pool[i].persistentId === id) {
          this.kill(this.pool[i]);
        }
      }
    }

    update(dt, camera) {
      if (!camera) return;
      const camPos = camera.position;
      const camQuat = camera.quaternion;

      for (let i = 0; i < this.pool.length; i++) {
        const s = this.pool[i];
        if (!s.active) continue;

        if (s.delay > 0) {
          s.delay -= dt;
          if (s.delay <= 0) s.mesh.visible = true;
          else continue;
        }

        s.age += dt;
        const singleDur = s.frames / s.fps;

        // Motion & Homing
        if (s.homing && s.homing.alive !== false && s.homing.pos) {
          this._tmpVec.subVectors(s.homing.pos, s.mesh.position);
          const dist = this._tmpVec.length();
          if (dist < 1.8) {
            const cb = s.onDone;
            const hitPos = s.mesh.position.clone();
            this.kill(s);
            if (cb) cb(hitPos);
            continue;
          }
          this._tmpVec.normalize().multiplyScalar(s.homingSpeed);
          s.vel.lerp(this._tmpVec, Math.min(1, dt * 8));
        }

        if (s.gravity !== 0) s.vel.y += s.gravity * dt;
        s.mesh.position.addScaledVector(s.vel, dt);

        // Frame progression
        const rawFrame = s.age * s.fps;
        if (s.loops > 0) {
          const totalDur = singleDur * s.loops;
          if (s.age >= totalDur) {
            const cb = s.onDone;
            const endPos = s.mesh.position.clone();
            this.kill(s);
            if (cb) cb(endPos);
            continue;
          }
          const progress = s.age / totalDur;
          const sc = s.scaleStart + (s.scaleEnd - s.scaleStart) * progress;
          s.mesh.scale.set(sc * s.aspect, sc, 1);

          const fadeStart = 1.0 - s.fadeOut;
          const alphaScale = progress > fadeStart ? Math.max(0, (1.0 - progress) / Math.max(0.001, s.fadeOut)) : 1.0;
          s.uniforms.uAlpha.value = alphaScale;
          s.uniforms.uFrame.value = Math.min(s.frames - 1, Math.floor(rawFrame) % s.frames);
        } else {
          // Looping aura / orb / target
          s.uniforms.uFrame.value = Math.floor(rawFrame) % s.frames;
        }

        // Orientation
        if (s.mode === 'ground') {
          s.angle += s.spin * dt;
          s.mesh.rotation.set(-Math.PI * 0.5, 0, s.angle);
        } else if (s.mode === 'upright') {
          const dx = camPos.x - s.mesh.position.x;
          const dz = camPos.z - s.mesh.position.z;
          s.mesh.rotation.set(0, Math.atan2(dx, dz), 0);
        } else {
          s.mesh.quaternion.copy(camQuat);
          if (s.spin !== 0) {
            s.angle += s.spin * dt;
            s.mesh.rotateZ(s.angle);
          }
        }
      }
    }
  }

  window.FLIPBOOK_MANIFEST = FLIPBOOK_MANIFEST;
  window.FlipbookVFXEngine = FlipbookVFXEngine;
})();
