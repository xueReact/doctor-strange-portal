// APEX ULTIMATE: KangKang 「以 下 犯 上」 Dimension-Shattering Supernova Detonation!
// The single most powerful, highest-pressure ultimate in the entire game:
// Phase 1 (0.00-0.82s): Crimson domain pressure + FOV compression (-11°) + radial speedlines + upper-screen 4-char slam
// Phase 2 (0.82-1.60s): Sky rift tears open -> dense singularity orb plummets with lightning meteor trail
// Phase 3 (1.60-2.10s): 0.50s breathless vacuum gravity collapse! Pitch-black void core + 3 collapsing rings + 400 inward-sucked sparks + FOV squeeze (-18°)!
// Phase 4 (2.10-6.40s): Anime Sakuga impact flash -> VIOLENT FOV snap (+18°) + 62m fireball + 46m mushroom plume + 140m sky beam + 4 shockwaves + 52m molten crater + 1,700 firestorm streaks!
(function () {
  function createGlowSpriteTex(innerHex, midHex, outerHex) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0.0, innerHex);
    g.addColorStop(0.28, midHex);
    g.addColorStop(0.65, outerHex);
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function createCraterTexture() {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const mid = size / 2;

    const g = ctx.createRadialGradient(mid, mid, 10, mid, mid, 248);
    g.addColorStop(0.0, 'rgba(255, 255, 230, 1.0)');
    g.addColorStop(0.22, 'rgba(255, 140, 22, 0.94)');
    g.addColorStop(0.55, 'rgba(220, 22, 4, 0.65)');
    g.addColorStop(0.84, 'rgba(90, 5, 2, 0.28)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(255, 240, 175, 0.98)';
    ctx.shadowColor = '#ff3800';
    ctx.shadowBlur = 12;
    for (let i = 0; i < 32; i++) {
      let a = (i / 32) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
      let r = 12;
      ctx.lineWidth = 1.8 + Math.random() * 3.5;
      ctx.beginPath();
      ctx.moveTo(mid + Math.cos(a) * r, mid + Math.sin(a) * r);
      for (let step = 0; step < 6; step++) {
        r += 26 + Math.random() * 20;
        a += (Math.random() - 0.5) * 0.25;
        ctx.lineTo(mid + Math.cos(a) * r, mid + Math.sin(a) * r);
      }
      ctx.stroke();
    }
    return new THREE.CanvasTexture(c);
  }

  class KangkangUltimateVFX {
    constructor(audio) {
      this.audio = audio;
      this.group = new THREE.Group();
      this.group.visible = false;

      this.active = false;
      this.timer = 0;
      this.phase = 'IDLE'; // 'TITLE' | 'DROP' | 'IMPLODE' | 'EXPLODE'
      this.shakeIntensity = 0;
      this.fovOffset = 0;
      this.speedlineAlpha = 0;
      this.origin = new THREE.Vector3(0, 0, -18);

      this.overlayEl = document.getElementById('kangkang-overlay');
      this.flashEl = document.getElementById('explosion-flash');
      this.impactFrameEl = document.getElementById('sakuga-impact');

      // 1) High-Altitude Sky Rift Portal Ring where the Singularity Orb drops from
      this.skyRiftMat = new THREE.MeshBasicMaterial({
        color: 0xff2a14,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.skyRift = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.32, 10, 42), this.skyRiftMat);
      this.skyRift.rotation.x = Math.PI / 2;
      this.skyRift.position.y = 38;
      this.group.add(this.skyRift);

      // 2) Falling Dense Singularity Orb + Blazing Crimson-Gold Meteor Tail
      this.orbGroup = new THREE.Group();
      this.orbCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 18, 14),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      this.orbGroup.add(this.orbCore);

      this.orbGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createGlowSpriteTex('rgba(255,255,255,1)', 'rgba(255,205,75,0.98)', 'rgba(255,24,10,0.6)'),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.orbGlow.scale.setScalar(3.6);
      this.orbGroup.add(this.orbGlow);

      this.orbTail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.34, 14.0, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xff3b10,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.orbTail.position.y = 7.0;
      this.orbGroup.add(this.orbTail);
      this.group.add(this.orbGroup);

      // 3) Pitch-Black Event-Horizon Singularity Sphere + Blinding Rim Halo
      this.voidGroup = new THREE.Group();
      this.voidGroup.visible = false;
      this.voidCore = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 20, 16),
        new THREE.MeshBasicMaterial({ color: 0x020002 })
      );
      this.voidHalo = new THREE.Mesh(
        new THREE.TorusGeometry(1.18, 0.085, 10, 42),
        new THREE.MeshBasicMaterial({
          color: 0xffdf88,
          transparent: true,
          opacity: 0.98,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.voidGroup.add(this.voidCore, this.voidHalo);
      this.group.add(this.voidGroup);

      // 4) QUAD Supersonic Shockwave Rings (2 Ground Mach + 2 Rising Wilson Atmospheric Condensation Rings!)
      this.shockRing1 = new THREE.Mesh(
        new THREE.RingGeometry(0.70, 1.0, 64),
        new THREE.MeshBasicMaterial({
          color: 0xffe485,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.shockRing1.rotation.x = -Math.PI / 2;
      this.shockRing1.position.y = 0.2;
      this.group.add(this.shockRing1);

      this.shockRing2 = new THREE.Mesh(
        new THREE.RingGeometry(0.74, 1.0, 64),
        new THREE.MeshBasicMaterial({
          color: 0xff1e0e,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.shockRing2.rotation.x = -Math.PI / 2;
      this.shockRing2.position.y = 0.34;
      this.group.add(this.shockRing2);

      this.wilsonRing1 = new THREE.Mesh(
        new THREE.TorusGeometry(1.0, 0.16, 12, 52),
        new THREE.MeshBasicMaterial({
          color: 0xfff0d0,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.wilsonRing1.rotation.x = Math.PI / 2;
      this.group.add(this.wilsonRing1);

      this.wilsonRing2 = new THREE.Mesh(
        new THREE.TorusGeometry(1.0, 0.12, 10, 48),
        new THREE.MeshBasicMaterial({
          color: 0xff5a22,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.wilsonRing2.rotation.x = Math.PI / 2;
      this.group.add(this.wilsonRing2);

      // 5) 140m Orbital Sky-Splitting Detonation Beam Pillar
      this.pillarMat = new THREE.MeshBasicMaterial({
        color: 0xffb848,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.pillar = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 6.2, 140, 22, 1, true), this.pillarMat);
      this.pillar.position.y = 70;
      this.group.add(this.pillar);

      // 6) 52m Glowing Lava-Fractured Impact Crater
      this.craterMat = new THREE.MeshBasicMaterial({
        map: createCraterTexture(),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.craterMesh = new THREE.Mesh(new THREE.PlaneGeometry(52, 52), this.craterMat);
      this.craterMesh.rotation.x = -Math.PI / 2;
      this.craterMesh.position.y = 0.08;
      this.group.add(this.craterMesh);

      // 7) 36m Blinding White-Gold Inner Supernova Core Sphere
      this.innerCoreMat = new THREE.MeshBasicMaterial({
        color: 0xfffce8,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.innerCore = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 3), this.innerCoreMat);
      this.innerCore.visible = false;
      this.group.add(this.innerCore);

      // 8) 62m Colossal Turbulent Volumetric Fireball Dome + 46m Rising Nuclear Mushroom Cap!
      this.fireballUniforms = {
        uTime: { value: 0 },
        uProgress: { value: 0 },
      };
      const fireballMat = new THREE.ShaderMaterial({
        uniforms: this.fireballUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader: `
          uniform float uTime;
          uniform float uProgress;
          varying vec3 vNormalV;
          varying vec3 vViewDir;
          varying vec3 vPos;

          float hash(vec3 p) {
            p = fract(p * 0.3183099 + 0.1);
            p *= 17.0;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
          }
          float noise3(vec3 x) {
            vec3 i = floor(x);
            vec3 f = fract(x);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                  mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
              mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                  mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
              f.z
            );
          }

          void main() {
            vPos = position;
            float n = noise3(position * 2.4 + vec3(0.0, -uTime * 5.2, 0.0));
            float n2 = noise3(position * 5.2 + vec3(uTime * 3.4));
            float disp = (n * 0.65 + n2 * 0.35 - 0.30) * (0.48 + uProgress * 0.95);
            vec3 displaced = position + normal * disp;
            vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
            vNormalV = normalize(normalMatrix * normal);
            vViewDir = normalize(-mvPos.xyz);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uProgress;
          varying vec3 vNormalV;
          varying vec3 vViewDir;
          varying vec3 vPos;

          void main() {
            float fresnel = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.35);
            float pulse = sin(vPos.y * 7.0 - uTime * 16.0 + vPos.x * 5.5) * 0.5 + 0.5;
            float heat = clamp(1.1 - uProgress * 0.86 + pulse * 0.26, 0.0, 1.0);

            vec3 whiteHot = vec3(1.0, 0.99, 0.94);
            vec3 goldFire = vec3(1.0, 0.64, 0.06);
            vec3 crimson  = vec3(0.98, 0.10, 0.02);

            vec3 col = mix(crimson, goldFire, smoothstep(0.14, 0.65, heat));
            col = mix(col, whiteHot, smoothstep(0.56, 1.0, heat) * (1.0 - fresnel * 0.42));

            float fade = 1.0 - smoothstep(0.36, 1.0, uProgress);
            float alpha = clamp((0.68 + fresnel * 0.65) * fade, 0.0, 1.0);
            if (alpha < 0.01) discard;
            gl_FragColor = vec4(col * (1.9 - uProgress * 0.72), alpha);
          }
        `,
      });
      this.fireball = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 4), fireballMat);
      this.fireball.visible = false;
      this.group.add(this.fireball);

      this.mushroomCap = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 3), fireballMat);
      this.mushroomCap.visible = false;
      this.group.add(this.mushroomCap);

      this.blastLight = new THREE.PointLight(0xff6b12, 0, 120);
      this.blastLight.position.set(0, 8.0, 0);
      this.group.add(this.blastLight);

      // 9) 1,700 Hypersonic Debris & Inward-Implosion Spark Streaks!
      this._initDebris(1700);
    }

    _initDebris(count) {
      this.debrisCount = count;
      this.dPos = new Float32Array(count * 3);
      this.dVel = new Float32Array(count * 3);
      this.dLife = new Float32Array(count);
      this.dMaxLife = new Float32Array(count);

      const linePos = new Float32Array(count * 2 * 3);
      const lineCol = new Float32Array(count * 2 * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(lineCol, 3));

      const mat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.debrisLines = new THREE.LineSegments(geo, mat);
      this.debrisLines.frustumCulled = false;
      this.group.add(this.debrisLines);
    }

    // Phase 3 gravity collapse: 420 sparks violently sucked INWARD into the pitch-black singularity!
    _spawnImplosionSparks() {
      for (let i = 0; i < 420; i++) {
        const i3 = i * 3;
        const theta = Math.random() * Math.PI * 2;
        const elev = Math.random() * Math.PI * 0.45;
        const dist = 7 + Math.random() * 14;
        const px = Math.cos(theta) * Math.cos(elev) * dist;
        const py = Math.sin(elev) * dist + 0.5;
        const pz = Math.sin(theta) * Math.cos(elev) * dist;

        this.dPos[i3] = px;
        this.dPos[i3 + 1] = py;
        this.dPos[i3 + 2] = pz;

        // Rush straight inward to (0, 0.8, 0) in 0.48s!
        const invT = 1 / 0.46;
        this.dVel[i3] = -px * invT;
        this.dVel[i3 + 1] = (0.8 - py) * invT;
        this.dVel[i3 + 2] = -pz * invT;

        this.dMaxLife[i] = 0.48;
        this.dLife[i] = 0.48;
      }
    }

    // Phase 4 supernova detonation: 1,700 hypersonic molten shrapnel streaks tearing across the whole sky!
    _spawnExplosionDebris() {
      for (let i = 0; i < this.debrisCount; i++) {
        const i3 = i * 3;
        this.dPos[i3] = (Math.random() - 0.5) * 2.0;
        this.dPos[i3 + 1] = 0.5 + Math.random() * 1.5;
        this.dPos[i3 + 2] = (Math.random() - 0.5) * 2.0;

        const theta = Math.random() * Math.PI * 2;
        const elev = Math.random() * Math.PI * 0.49;
        const speed = 22 + Math.random() * 64;

        this.dVel[i3] = Math.cos(theta) * Math.cos(elev) * speed;
        this.dVel[i3 + 1] = Math.sin(elev) * speed + 9.5;
        this.dVel[i3 + 2] = Math.sin(theta) * Math.cos(elev) * speed;

        this.dMaxLife[i] = 1.4 + Math.random() * 2.7;
        this.dLife[i] = this.dMaxLife[i];
      }
    }

    trigger(playerPos, yaw) {
      if (this.active && this.timer < 2.6) return false;

      this.active = true;
      this.timer = 0;
      this.phase = 'TITLE';
      this.shakeIntensity = 0.38;
      this.fovOffset = -4.0;
      this.speedlineAlpha = 0.85;

      // Place detonation 22m ahead so the colossal 62m fireball & 46m mushroom plume dominate the entire horizon!
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      this.origin.set(playerPos.x + fx * 22.0, 0, playerPos.z + fz * 22.0);
      this.group.position.copy(this.origin);
      this.group.visible = true;

      this.skyRiftMat.opacity = 0;
      this.orbGroup.visible = false;
      this.orbGroup.position.set(0, 38, 0);
      this.orbGroup.scale.setScalar(1);
      this.voidGroup.visible = false;
      this.innerCore.visible = false;
      this.fireball.visible = false;
      this.mushroomCap.visible = false;
      this.pillarMat.opacity = 0;
      this.craterMat.opacity = 0;
      this.shockRing1.material.opacity = 0;
      this.shockRing2.material.opacity = 0;
      this.wilsonRing1.material.opacity = 0;
      this.wilsonRing2.material.opacity = 0;
      this.blastLight.intensity = 0;
      this.dLife.fill(0);

      if (this.overlayEl) {
        this.overlayEl.classList.remove('active');
        void this.overlayEl.offsetWidth;
        this.overlayEl.classList.add('active');
      }

      this.audio?.playKangkangTitleSlam?.();
      return true;
    }

    update(dt, elapsed) {
      if (!this.active) {
        this.shakeIntensity = 0;
        this.fovOffset += (0 - this.fovOffset) * Math.min(1, dt * 6);
        this.speedlineAlpha = Math.max(0, this.speedlineAlpha - dt * 4);
        return;
      }

      const clampedDt = Math.min(dt, 0.05);
      this.timer += clampedDt;
      const t = this.timer;

      this.shakeIntensity = Math.max(0, this.shakeIntensity - clampedDt * 0.45);

      // PHASE 1: Title Slam Pressure Compression
      if (this.phase === 'TITLE') {
        const tp = Math.min(1, t / 0.80);
        this.fovOffset = -11.0 * tp;
        this.speedlineAlpha = 0.85 * (1 - tp * 0.35);
      }

      // PHASE 1 -> 2: Sky Rift tears open & singularity orb plummets at t = 0.78s!
      if (t >= 0.78 && this.phase === 'TITLE') {
        this.phase = 'DROP';
        this.orbGroup.visible = true;
        this.audio?.playOrbDrop?.();
      }

      // PHASE 2: Meteor Singularity Drop (t: 0.78 -> 1.58)
      if (this.phase === 'DROP') {
        const dropP = Math.min(1, (t - 0.78) / 0.80);
        const y = 38.0 * (1.0 - Math.pow(dropP, 2.35)) + 0.45;
        this.orbGroup.position.set(0, y, 0);
        this.orbTail.scale.y = 0.6 + dropP * 2.1;

        this.skyRiftMat.opacity = Math.sin(dropP * Math.PI) * 0.9;
        this.skyRift.scale.setScalar(0.5 + dropP * 1.4);
        this.fovOffset = -11.0 - dropP * 2.5;
        this.speedlineAlpha = 0.6 + dropP * 0.35;

        if (dropP >= 1) {
          this.phase = 'IMPLODE';
          this.orbTail.visible = false;
          this.skyRiftMat.opacity = 0;
          this.voidGroup.visible = true;
          this.voidGroup.position.set(0, 0.85, 0);
          this._spawnImplosionSparks();
          this.audio?.playImplosionVacuum?.();
        }
      }

      // PHASE 3: 0.50s BREATHLESS GRAVITY COLLAPSE (UNBEARABLE PRESSURE BEFORE BLAST!) (t: 1.58 -> 2.08)
      if (this.phase === 'IMPLODE') {
        const impP = Math.min(1, (t - 1.58) / 0.50);
        this.orbGroup.position.set(0, 0.85, 0);
        this.orbGroup.scale.setScalar(Math.max(0.06, 1.8 - impP * 1.72));

        // Pitch-black singularity swells then snaps violently to a pinpoint!
        const voidScale = impP < 0.72 ? 0.5 + (impP / 0.72) * 3.8 : 4.3 * (1 - (impP - 0.72) / 0.28);
        this.voidGroup.scale.setScalar(Math.max(0.05, voidScale));
        this.voidHalo.rotation.x = elapsed * 14;
        this.voidHalo.rotation.y = elapsed * 11;

        // Collapsing crimson-gold domain rings rushing inward!
        this.shockRing1.material.opacity = 0.95;
        this.shockRing1.scale.setScalar(14.0 * (1.0 - impP) + 0.15);
        this.shockRing2.material.opacity = 0.85;
        this.shockRing2.scale.setScalar(22.0 * Math.pow(1.0 - impP, 1.4) + 0.15);

        // Extreme FOV zoom-in (-18°!) + trembling micro-quake -> maximum pressure anticipation!
        this.fovOffset = -13.5 - impP * 5.0;
        this.speedlineAlpha = 0.95;
        this.shakeIntensity = 0.12 + impP * 0.22;
        this.blastLight.intensity = 16 * impP;

        if (impP >= 1) {
          // DIMENSION-SHATTERING SUPERNOVA DETONATION!!
          this.phase = 'EXPLODE';
          this.orbGroup.visible = false;
          this.orbTail.visible = true;
          this.voidGroup.visible = false;
          this.innerCore.visible = true;
          this.fireball.visible = true;
          this.mushroomCap.visible = true;

          // VIOLENT FOV SNAP (+18°) + MASSIVE EARTHQUAKE SHAKE!
          this.fovOffset = 18.0;
          this.shakeIntensity = 1.95;
          this.speedlineAlpha = 1.0;

          this._spawnExplosionDebris();
          this.audio?.playMegaExplosion?.();

          // Anime Sakuga Negative/White Impact Frame -> Blinding Double-Pulse Flash!
          if (this.impactFrameEl) {
            this.impactFrameEl.style.opacity = '1';
            setTimeout(() => {
              if (this.impactFrameEl) this.impactFrameEl.style.opacity = '0';
            }, 85);
          }
          if (this.flashEl) {
            setTimeout(() => {
              if (this.flashEl) this.flashEl.style.opacity = '1.0';
            }, 65);
            setTimeout(() => {
              if (this.flashEl) this.flashEl.style.opacity = '0.45';
            }, 240);
            setTimeout(() => {
              if (this.flashEl) this.flashEl.style.opacity = '0';
            }, 520);
          }
        }
      }

      // PHASE 4: COLOSSAL 62m SUPERNOVA EXPLOSION & 46m MUSHROOM PLUME (t: 2.08 -> 6.50)
      if (this.phase === 'EXPLODE') {
        const expT = t - 2.08;
        const expP = Math.min(1, expT / 4.3);

        // Smooth FOV recovery from violent +18° blast punch
        this.fovOffset = 18.0 * Math.exp(-expT * 1.65);
        this.speedlineAlpha = Math.max(0, 1.0 - expT / 1.4);

        // 1) 36m Blinding White-Gold Inner Core
        const coreEase = 1.0 - Math.pow(1.0 - Math.min(1, expT / 0.95), 3.0);
        const coreR = 1.2 + coreEase * 35.0;
        this.innerCore.scale.set(coreR, coreR * 0.9, coreR);
        this.innerCore.position.y = coreR * 0.32;
        this.innerCoreMat.opacity = Math.max(0, 0.98 * (1.0 - expT / 1.35));

        // 2) 62m Colossal Volumetric Turbulent Fireball Dome!
        const easeOut = 1.0 - Math.pow(1.0 - Math.min(1, expT / 2.2), 3.0);
        const radius = 2.0 + easeOut * 60.0;
        this.fireball.scale.set(radius, radius * 0.85, radius);
        this.fireball.position.y = radius * 0.30;
        this.fireballUniforms.uTime.value = elapsed;
        this.fireballUniforms.uProgress.value = expP;

        // 3) 46m Rising Nuclear Mushroom Plume climbing into the upper heavens!
        const capRise = 6.0 + easeOut * 42.0;
        const capR = 3.0 + easeOut * 36.0;
        this.mushroomCap.position.y = capRise;
        this.mushroomCap.scale.set(capR * 1.45, capR * 0.58, capR * 1.45);

        // 4) QUAD Supersonic Shockwaves tearing across the whole dimension!
        this.shockRing1.scale.setScalar(1.5 + expT * 78.0);
        this.shockRing1.material.opacity = Math.max(0, 1.0 * (1.0 - expT / 1.55));

        const r2 = Math.max(0.1, (expT - 0.12) * 62.0);
        this.shockRing2.scale.setScalar(r2);
        this.shockRing2.material.opacity = expT > 0.12 ? Math.max(0, 0.94 * (1.0 - (expT - 0.12) / 1.95)) : 0;

        this.wilsonRing1.scale.setScalar(2.5 + expT * 46.0);
        this.wilsonRing1.position.y = 12.0 + expT * 7.5;
        this.wilsonRing1.material.opacity = Math.max(0, 0.82 * (1.0 - expT / 1.75));

        this.wilsonRing2.scale.setScalar(1.5 + Math.max(0, expT - 0.2) * 34.0);
        this.wilsonRing2.position.y = 24.0 + expT * 9.0;
        this.wilsonRing2.material.opacity = expT > 0.2 ? Math.max(0, 0.72 * (1.0 - (expT - 0.2) / 2.1)) : 0;

        // 5) 140m Orbital Sky-Splitting Beam Pillar
        const pScale = 1.5 + expT * 9.5;
        this.pillar.scale.set(pScale, 1, pScale);
        this.pillarMat.opacity = Math.max(0, 0.96 * (1.0 - expT / 1.35));

        // 6) 52m Glowing Molten Lava Impact Crater
        this.craterMesh.scale.setScalar(Math.min(1.65, 0.45 + expT * 2.8));
        this.craterMat.opacity = Math.max(0, 0.95 * (1.0 - expP * 0.92));

        // 7) Blinding Scorching World Illumination
        this.blastLight.intensity = Math.max(0, 56.0 * Math.pow(1.0 - expP, 1.8));
      }

      this._updateDebris(clampedDt, this.phase === 'IMPLODE');

      if (t > 3.1 && this.overlayEl && this.overlayEl.classList.contains('active')) {
        this.overlayEl.classList.remove('active');
      }
      if (t >= 6.5) {
        this.active = false;
        this.phase = 'IDLE';
        this.group.visible = false;
        this.blastLight.intensity = 0;
        this.shakeIntensity = 0;
        this.fovOffset = 0;
        this.speedlineAlpha = 0;
      }
    }

    _updateDebris(dt, isImploding) {
      const posAttr = this.debrisLines.geometry.attributes.position.array;
      const colAttr = this.debrisLines.geometry.attributes.color.array;

      for (let i = 0; i < this.debrisCount; i++) {
        const vH = i * 6;
        const vT = vH + 3;

        if (this.dLife[i] <= 0) {
          posAttr[vH] = posAttr[vH + 1] = posAttr[vH + 2] = 0;
          posAttr[vT] = posAttr[vT + 1] = posAttr[vT + 2] = 0;
          continue;
        }

        this.dLife[i] -= dt;
        const i3 = i * 3;

        if (!isImploding) {
          this.dVel[i3] *= 1 - dt * 0.85;
          this.dVel[i3 + 1] -= 22.0 * dt;
          this.dVel[i3 + 2] *= 1 - dt * 0.85;
        }

        this.dPos[i3] += this.dVel[i3] * dt;
        this.dPos[i3 + 1] += this.dVel[i3 + 1] * dt;
        this.dPos[i3 + 2] += this.dVel[i3 + 2] * dt;

        if (!isImploding && this.dPos[i3 + 1] < 0.08) {
          this.dPos[i3 + 1] = 0.08;
          this.dVel[i3 + 1] *= -0.45;
          this.dVel[i3] *= 0.72;
          this.dVel[i3 + 2] *= 0.72;
        }

        const lr = Math.max(0, this.dLife[i] / this.dMaxLife[i]);
        const sl = isImploding ? 0.085 : 0.072 + 0.052 * lr;

        posAttr[vH] = this.dPos[i3];
        posAttr[vH + 1] = this.dPos[i3 + 1];
        posAttr[vH + 2] = this.dPos[i3 + 2];

        posAttr[vT] = this.dPos[i3] - this.dVel[i3] * sl;
        posAttr[vT + 1] = this.dPos[i3 + 1] - this.dVel[i3 + 1] * sl;
        posAttr[vT + 2] = this.dPos[i3 + 2] - this.dVel[i3 + 2] * sl;

        colAttr[vH] = Math.min(1, 1.4 * lr);
        colAttr[vH + 1] = isImploding ? 0.25 * lr : Math.pow(lr, 1.32) * 0.94;
        colAttr[vH + 2] = isImploding ? 0.15 * lr : Math.pow(lr, 2.7) * 0.62;

        colAttr[vT] = 0.95 * lr;
        colAttr[vT + 1] = 0.12 * lr;
        colAttr[vT + 2] = 0.02;
      }

      this.debrisLines.geometry.attributes.position.needsUpdate = true;
      this.debrisLines.geometry.attributes.color.needsUpdate = true;
    }
  }

  window.KangkangUltimateVFX = KangkangUltimateVFX;
})();
