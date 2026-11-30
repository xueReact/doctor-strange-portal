// Supercharged KangKang 「以 下 犯 上」 Cataclysmic Ultimate VFX Engine
// 1) Upper-screen shocking "以下犯上" slam (leaves hands completely visible!)
// 2) Dense tiny white-hot orb drops from high outside screen onto the ground
// 3) Split-second black-core singularity implosion compression
// 4) MASSIVE multi-stage cataclysmic 3D mega-explosion: 34m turbulent fireball + 24m white plasma core
//    + rising mushroom cap + 95m sky pillar + triple Mach & mid-air Wilson shockwave rings
//    + glowing molten ground crater + 1,350 blazing firestorm debris streaks + heavy camera shake!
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

  // Procedural glowing molten magma-cracked impact crater texture
  function createCraterTexture() {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const mid = size / 2;

    const g = ctx.createRadialGradient(mid, mid, 8, mid, mid, 245);
    g.addColorStop(0.0, 'rgba(255, 250, 210, 0.98)');
    g.addColorStop(0.22, 'rgba(255, 130, 20, 0.90)');
    g.addColorStop(0.55, 'rgba(210, 25, 5, 0.58)');
    g.addColorStop(0.82, 'rgba(80, 6, 2, 0.25)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // Jagged radial lava fracture cracks
    ctx.strokeStyle = 'rgba(255, 235, 160, 0.95)';
    ctx.shadowColor = '#ff4800';
    ctx.shadowBlur = 10;
    for (let i = 0; i < 24; i++) {
      let a = (i / 24) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      let r = 14;
      ctx.lineWidth = 1.5 + Math.random() * 3.0;
      ctx.beginPath();
      ctx.moveTo(mid + Math.cos(a) * r, mid + Math.sin(a) * r);
      for (let step = 0; step < 6; step++) {
        r += 26 + Math.random() * 20;
        a += (Math.random() - 0.5) * 0.24;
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
      this.origin = new THREE.Vector3(0, 0, -14);

      this.overlayEl = document.getElementById('kangkang-overlay');
      this.flashEl = document.getElementById('explosion-flash');

      // 1) Falling Tiny Dense Meteor Orb + Blazing Vertical Trail
      this.orbGroup = new THREE.Group();
      this.orbCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 18, 14),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      this.orbGroup.add(this.orbCore);

      this.orbGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createGlowSpriteTex('rgba(255,255,255,1)', 'rgba(255,205,75,0.96)', 'rgba(255,30,10,0.52)'),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.orbGlow.scale.setScalar(2.8);
      this.orbGroup.add(this.orbGlow);

      this.orbTail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.24, 9.5, 10, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xff5a14,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.orbTail.position.y = 4.75;
      this.orbGroup.add(this.orbTail);
      this.group.add(this.orbGroup);

      // 2) Pitch-Black Singularity Core (flashes for 0.2s right before detonation!)
      this.voidCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.75, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0x050002 })
      );
      this.voidCore.visible = false;
      this.group.add(this.voidCore);

      // 3) Triple Supersonic Shockwave Rings (2 Ground Mach Rings + 1 Mid-Air Wilson Condensation Halo!)
      this.shockRing1 = new THREE.Mesh(
        new THREE.RingGeometry(0.72, 1.0, 56),
        new THREE.MeshBasicMaterial({
          color: 0xffdf7a,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.shockRing1.rotation.x = -Math.PI / 2;
      this.shockRing1.position.y = 0.18;
      this.group.add(this.shockRing1);

      this.shockRing2 = new THREE.Mesh(
        new THREE.RingGeometry(0.78, 1.0, 56),
        new THREE.MeshBasicMaterial({
          color: 0xff2210,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.shockRing2.rotation.x = -Math.PI / 2;
      this.shockRing2.position.y = 0.28;
      this.group.add(this.shockRing2);

      // Mid-air atmospheric condensation shock halo (iconic nuclear / anime blast ring!)
      this.wilsonRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.0, 0.14, 12, 48),
        new THREE.MeshBasicMaterial({
          color: 0xffe8c4,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.wilsonRing.rotation.x = Math.PI / 2;
      this.wilsonRing.position.y = 9.5;
      this.group.add(this.wilsonRing);

      // 4) Towering 95m Sky-Piercing Orbital Light Pillar
      this.pillarMat = new THREE.MeshBasicMaterial({
        color: 0xffa838,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 4.6, 96, 20, 1, true), this.pillarMat);
      this.pillar.position.y = 48;
      this.group.add(this.pillar);

      // 5) Glowing Molten Ground Impact Crater
      this.craterMat = new THREE.MeshBasicMaterial({
        map: createCraterTexture(),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.craterMesh = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), this.craterMat);
      this.craterMesh.rotation.x = -Math.PI / 2;
      this.craterMesh.position.y = 0.08;
      this.group.add(this.craterMesh);

      // 6) Blinding Inner White-Gold Plasma Heart Sphere
      this.innerCoreMat = new THREE.MeshBasicMaterial({
        color: 0xfff8dc,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.innerCore = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 3), this.innerCoreMat);
      this.innerCore.visible = false;
      this.group.add(this.innerCore);

      // 7) Gigantic Turbulent Volumetric Fireball Dome + Rising Mushroom Cap!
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
            float n = noise3(position * 2.4 + vec3(0.0, -uTime * 4.5, 0.0));
            float n2 = noise3(position * 5.0 + vec3(uTime * 3.0));
            float disp = (n * 0.65 + n2 * 0.35 - 0.32) * (0.42 + uProgress * 0.85);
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
            float fresnel = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.4);
            float pulse = sin(vPos.y * 7.5 - uTime * 15.0 + vPos.x * 5.5) * 0.5 + 0.5;
            float heat = clamp(1.05 - uProgress * 0.88 + pulse * 0.25, 0.0, 1.0);

            vec3 whiteHot = vec3(1.0, 0.99, 0.92);
            vec3 goldFire = vec3(1.0, 0.66, 0.08);
            vec3 crimson  = vec3(0.98, 0.12, 0.02);

            vec3 col = mix(crimson, goldFire, smoothstep(0.14, 0.66, heat));
            col = mix(col, whiteHot, smoothstep(0.58, 1.0, heat) * (1.0 - fresnel * 0.45));

            float fade = 1.0 - smoothstep(0.32, 1.0, uProgress);
            float alpha = clamp((0.62 + fresnel * 0.65) * fade, 0.0, 1.0);
            if (alpha < 0.01) discard;
            gl_FragColor = vec4(col * (1.75 - uProgress * 0.7), alpha);
          }
        `,
      });
      this.fireball = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 4), fireballMat);
      this.fireball.visible = false;
      this.group.add(this.fireball);

      this.mushroomCap = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 3), fireballMat);
      this.mushroomCap.visible = false;
      this.group.add(this.mushroomCap);

      // 8) Scorching Dynamic Nuclear Flash Light
      this.blastLight = new THREE.PointLight(0xff7718, 0, 90);
      this.blastLight.position.set(0, 5.5, 0);
      this.group.add(this.blastLight);

      // 9) 1,350 Blazing Firestorm Debris & Molten Ember Streaks
      this._initDebris(1350);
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

    _spawnExplosionDebris() {
      for (let i = 0; i < this.debrisCount; i++) {
        const i3 = i * 3;
        this.dPos[i3] = (Math.random() - 0.5) * 1.2;
        this.dPos[i3 + 1] = 0.3 + Math.random() * 1.0;
        this.dPos[i3 + 2] = (Math.random() - 0.5) * 1.2;

        const theta = Math.random() * Math.PI * 2;
        const elev = Math.random() * Math.PI * 0.49;
        // Much higher supersonic burst velocity so firestorm spans the entire sky!
        const speed = 16 + Math.random() * 44;

        this.dVel[i3] = Math.cos(theta) * Math.cos(elev) * speed;
        this.dVel[i3 + 1] = Math.sin(elev) * speed + 6.5;
        this.dVel[i3 + 2] = Math.sin(theta) * Math.cos(elev) * speed;

        this.dMaxLife[i] = 1.0 + Math.random() * 2.1;
        this.dLife[i] = this.dMaxLife[i];
      }
    }

    trigger(playerPos, yaw) {
      if (this.active && this.timer < 2.2) return false;

      this.active = true;
      this.timer = 0;
      this.phase = 'TITLE';
      this.shakeIntensity = 0.28;

      // Place detonation 15m ahead so the massive 34m fireball & mushroom cloud fill your whole horizon dramatically!
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      this.origin.set(playerPos.x + fx * 15.0, 0, playerPos.z + fz * 15.0);
      this.group.position.copy(this.origin);
      this.group.visible = true;

      this.orbGroup.visible = false;
      this.orbGroup.position.set(0, 34, 0);
      this.orbGroup.scale.setScalar(1);
      this.voidCore.visible = false;
      this.innerCore.visible = false;
      this.fireball.visible = false;
      this.mushroomCap.visible = false;
      this.pillarMat.opacity = 0;
      this.craterMat.opacity = 0;
      this.shockRing1.material.opacity = 0;
      this.shockRing2.material.opacity = 0;
      this.wilsonRing.material.opacity = 0;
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
        return;
      }

      const clampedDt = Math.min(dt, 0.05);
      this.timer += clampedDt;
      const t = this.timer;

      // Sustained seismic camera shake decay
      this.shakeIntensity = Math.max(0, this.shakeIntensity - clampedDt * 0.52);

      // PHASE 1 -> 2: Tiny dense orb plummets from high out of screen at t = 0.68s
      if (t >= 0.68 && this.phase === 'TITLE') {
        this.phase = 'DROP';
        this.orbGroup.visible = true;
        this.audio?.playOrbDrop?.();
      }

      // PHASE 2: Blinding tiny orb falls rapidly from y=34 to ground (t: 0.68 -> 1.48)
      if (this.phase === 'DROP') {
        const dropP = Math.min(1, (t - 0.68) / 0.80);
        const y = 34.0 * (1.0 - Math.pow(dropP, 2.3)) + 0.25;
        this.orbGroup.position.set(0, y, 0);
        this.orbTail.scale.y = 0.6 + dropP * 1.8;

        if (dropP >= 1) {
          this.phase = 'IMPLODE';
          this.orbTail.visible = false;
          this.voidCore.visible = true;
          this.voidCore.position.set(0, 0.45, 0);
          this.audio?.playImplosionVacuum?.();
        }
      }

      // PHASE 3: 0.22s Black-Hole Singularity Implosion right before detonation! (t: 1.48 -> 1.70)
      if (this.phase === 'IMPLODE') {
        const impP = Math.min(1, (t - 1.48) / 0.22);
        this.orbGroup.position.set(0, 0.45, 0);
        this.orbGroup.scale.setScalar(1.6 - impP * 1.35);
        this.voidCore.scale.setScalar(0.3 + Math.sin(impP * Math.PI) * 2.2);

        this.shockRing1.material.opacity = 0.92;
        this.shockRing1.scale.setScalar(5.8 * (1.0 - impP) + 0.2);
        this.blastLight.intensity = 10 * impP;

        if (impP >= 1) {
          // CATACLYSMIC DETONATION!!
          this.phase = 'EXPLODE';
          this.orbGroup.visible = false;
          this.orbTail.visible = true;
          this.voidCore.visible = false;
          this.innerCore.visible = true;
          this.fireball.visible = true;
          this.mushroomCap.visible = true;
          this.shakeIntensity = 1.45; // Heavy visceral trauma jolt!

          this._spawnExplosionDebris();
          this.audio?.playMegaExplosion?.();

          // Blinding double-pulse cinema flash!
          if (this.flashEl) {
            this.flashEl.style.opacity = '1.0';
            setTimeout(() => {
              if (this.flashEl) this.flashEl.style.opacity = '0.35';
            }, 140);
            setTimeout(() => {
              if (this.flashEl) this.flashEl.style.opacity = '0';
            }, 340);
          }
        }
      }

      // PHASE 4: MASSIVE APOCALYPTIC 3D MEGA-EXPLOSION (t: 1.70 -> 5.40)
      if (this.phase === 'EXPLODE') {
        const expT = t - 1.70;
        const expP = Math.min(1, expT / 3.5);

        // 1) Blinding white-gold plasma heart sphere (expands fast to 24m!)
        const coreEase = 1.0 - Math.pow(1.0 - Math.min(1, expT / 0.85), 3.0);
        const coreR = 0.8 + coreEase * 23.0;
        this.innerCore.scale.set(coreR, coreR * 0.9, coreR);
        this.innerCore.position.y = coreR * 0.34;
        this.innerCoreMat.opacity = Math.max(0, 0.96 * (1.0 - expT / 1.15));

        // 2) Gigantic 34m turbulent volumetric fireball dome!
        const easeOut = 1.0 - Math.pow(1.0 - Math.min(1, expT / 1.9), 3.0);
        const radius = 1.2 + easeOut * 33.0;
        this.fireball.scale.set(radius, radius * 0.86, radius);
        this.fireball.position.y = radius * 0.34;
        this.fireballUniforms.uTime.value = elapsed;
        this.fireballUniforms.uProgress.value = expP;

        // 3) Rising incandescent mushroom cap climbing into the upper sky!
        const capRise = 3.5 + easeOut * 24.0;
        const capR = 1.5 + easeOut * 22.0;
        this.mushroomCap.position.y = capRise;
        this.mushroomCap.scale.set(capR * 1.38, capR * 0.62, capR * 1.38);

        // 4) Triple supersonic shockwave rings (up to 82m across the entire world!)
        this.shockRing1.scale.setScalar(1.0 + expT * 52.0);
        this.shockRing1.material.opacity = Math.max(0, 0.98 * (1.0 - expT / 1.4));

        const r2 = Math.max(0.1, (expT - 0.1) * 40.0);
        this.shockRing2.scale.setScalar(r2);
        this.shockRing2.material.opacity = expT > 0.1 ? Math.max(0, 0.9 * (1.0 - (expT - 0.1) / 1.75)) : 0;

        // Mid-air Wilson atmospheric condensation ring!
        this.wilsonRing.scale.setScalar(1.5 + expT * 30.0);
        this.wilsonRing.position.y = 8.5 + expT * 4.5;
        this.wilsonRing.material.opacity = Math.max(0, 0.72 * (1.0 - expT / 1.55));

        // 5) Towering 95m sky-piercing detonation beam
        const pScale = 1.2 + expT * 6.5;
        this.pillar.scale.set(pScale, 1, pScale);
        this.pillarMat.opacity = Math.max(0, 0.92 * (1.0 - expT / 1.15));

        // 6) Glowing scorched molten ground crater cooling down slowly
        this.craterMesh.scale.setScalar(Math.min(1.5, 0.4 + expT * 2.5));
        this.craterMat.opacity = Math.max(0, 0.92 * (1.0 - expP * 0.95));

        // 7) Scorching blast illumination bathing the entire world & your 3D hands!
        this.blastLight.intensity = Math.max(0, 38.0 * Math.pow(1.0 - expP, 1.9));
      }

      this._updateDebris(clampedDt);

      if (t > 2.85 && this.overlayEl && this.overlayEl.classList.contains('active')) {
        this.overlayEl.classList.remove('active');
      }
      if (t >= 5.4) {
        this.active = false;
        this.phase = 'IDLE';
        this.group.visible = false;
        this.blastLight.intensity = 0;
        this.shakeIntensity = 0;
      }
    }

    _updateDebris(dt) {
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

        this.dVel[i3] *= 1 - dt * 0.95;
        this.dVel[i3 + 1] -= 21.0 * dt;
        this.dVel[i3 + 2] *= 1 - dt * 0.95;

        this.dPos[i3] += this.dVel[i3] * dt;
        this.dPos[i3 + 1] += this.dVel[i3 + 1] * dt;
        this.dPos[i3 + 2] += this.dVel[i3 + 2] * dt;

        if (this.dPos[i3 + 1] < 0.06) {
          this.dPos[i3 + 1] = 0.06;
          this.dVel[i3 + 1] *= -0.45;
          this.dVel[i3] *= 0.72;
          this.dVel[i3 + 2] *= 0.72;
        }

        const lr = Math.max(0, this.dLife[i] / this.dMaxLife[i]);
        const sl = 0.062 + 0.045 * lr;

        posAttr[vH] = this.dPos[i3];
        posAttr[vH + 1] = this.dPos[i3 + 1];
        posAttr[vH + 2] = this.dPos[i3 + 2];

        posAttr[vT] = this.dPos[i3] - this.dVel[i3] * sl;
        posAttr[vT + 1] = this.dPos[i3 + 1] - this.dVel[i3 + 1] * sl;
        posAttr[vT + 2] = this.dPos[i3 + 2] - this.dVel[i3 + 2] * sl;

        colAttr[vH] = Math.min(1, 1.35 * lr);
        colAttr[vH + 1] = Math.pow(lr, 1.35) * 0.92;
        colAttr[vH + 2] = Math.pow(lr, 2.8) * 0.58;

        colAttr[vT] = 0.92 * lr;
        colAttr[vT + 1] = 0.16 * lr;
        colAttr[vT + 2] = 0.02;
      }

      this.debrisLines.geometry.attributes.position.needsUpdate = true;
      this.debrisLines.geometry.attributes.color.needsUpdate = true;
    }
  }

  window.KangkangUltimateVFX = KangkangUltimateVFX;
})();
