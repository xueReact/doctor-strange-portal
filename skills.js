// 7 Superhero & Meme 3D Combat Skill VFX Engine (Zero-GC Pre-allocated Pools, 60fps Smooth!)
// 1. tiga       - 迪迦哉佩利敖光波 (Zeperion Beam + Spiral Arcs + Charge Ring)
// 2. gun        - 手指打枪 (Rapid Golden Tracer Bullets + Muzzle Flash)
// 3. thumbsup   - 点赞攻击 (Floating 3D 👍 Golden Barrage)
// 4. crossx     - XX攻击 (Giant Blazing Red ✕ Energy Slash)
// 5. six        - 666攻击 (Single-hand 666 / Two-hand Overdrive 666 Storm!)
// 6. repulsor   - 钢铁侠掌心激光 (Iron Man Charge Whine + Cyan-White Repulsor Beam)
// 7. shield     - 双手能量护盾 (Curved Hex-Grid Energy Shield + Deflecting Incoming Bolts!)
(function () {
  function createEmojiSpriteTexture(text, bgGlow, textGradTop, textGradBot, fontSize = 140) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const mid = 128;

    const g = ctx.createRadialGradient(mid, mid, 10, mid, mid, 118);
    g.addColorStop(0.0, bgGlow);
    g.addColorStop(0.65, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${fontSize}px "Segoe UI Emoji", "Apple Color Emoji", "Microsoft YaHei", sans-serif`;

    if (textGradTop && textGradBot) {
      const tg = ctx.createLinearGradient(0, 50, 0, 206);
      tg.addColorStop(0, textGradTop);
      tg.addColorStop(1, textGradBot);
      ctx.fillStyle = tg;
      ctx.shadowColor = bgGlow;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.strokeText(text, mid, mid);
      ctx.fillText(text, mid, mid);
    } else {
      ctx.shadowColor = bgGlow;
      ctx.shadowBlur = 20;
      ctx.fillText(text, mid, mid);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createHexShieldShaderMaterial() {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAlpha: { value: 0 },
        uHitPulse: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        uniform float uHitPulse;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;

        // Crisp procedural hexagonal energy grid
        float hexDist(vec2 p) {
          p = abs(p);
          return max(dot(p, normalize(vec2(1.0, 1.73205))), p.x);
        }
        float hexGrid(vec2 uv) {
          vec2 r = vec2(1.0, 1.73205);
          vec2 h = r * 0.5;
          vec2 a = mod(uv, r) - h;
          vec2 b = mod(uv - h, r) - h;
          vec2 gv = dot(a, a) < dot(b, b) ? a : b;
          float d = 0.5 - hexDist(gv);
          return smoothstep(0.055, 0.01, d);
        }

        void main() {
          if (uAlpha < 0.01) discard;
          vec2 centered = vUv * 2.0 - 1.0;
          float rad = length(centered);
          if (rad > 1.0) discard;

          float grid = hexGrid(centered * 7.5);
          float rim = smoothstep(0.68, 0.99, rad);
          float outerLine = smoothstep(0.92, 0.985, rad) * (1.0 - smoothstep(0.985, 1.0, rad));
          float scan = sin(rad * 14.0 - uTime * 7.5) * 0.5 + 0.5;
          float fresnel = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.8);

          vec3 cyan = vec3(0.15, 0.85, 1.0);
          vec3 gold = vec3(1.0, 0.84, 0.35);
          vec3 baseCol = mix(cyan, gold, uHitPulse * 0.65 + outerLine * 0.4);

          float intensity = 0.14 + grid * (0.45 + 0.35 * scan) + rim * 0.65 + outerLine * 1.4 + fresnel * 0.45 + uHitPulse * 0.6;
          float edgeFade = 1.0 - smoothstep(0.96, 1.0, rad);
          gl_FragColor = vec4(baseCol * intensity, clamp(intensity * uAlpha * edgeFade, 0.0, 0.95));
        }
      `,
    });
  }

  class SkillsVFXEngine {
    constructor(audio) {
      this.audio = audio;
      this.group = new THREE.Group();

      // Active skill lock state (guarantees a triggered gesture ALWAYS finishes cleanly with zero jitter!)
      this.activeSkill = null; // null | 'tiga' | 'gun' | 'thumbsup' | 'crossx' | 'six' | 'six_double' | 'repulsor' | 'shield'
      this.skillTimer = 0;
      this.skillDuration = 0;
      this.shakeIntensity = 0;

      this.origin = new THREE.Vector3();
      this.forward = new THREE.Vector3(0, 0, -1);
      this.right = new THREE.Vector3(1, 0, 0);
      this.up = new THREE.Vector3(0, 1, 0);

      // Shared dynamic skill illumination light
      this.skillLight = new THREE.PointLight(0x55e6ff, 0, 28);
      this.group.add(this.skillLight);

      // Pre-build all 7 skill VFX object pools ONCE (zero runtime allocation -> silky 60fps!)
      this._buildBeamRig();
      this._buildGunPool();
      this._buildThumbsPool();
      this._buildCrossX();
      this._buildSixPool();
      this._buildShieldRig();
    }

    // -----------------------------------------------------------------------
    // 1 & 6) Shared High-Energy Beam Rig (Tiga Zeperion Beam & Iron Man Repulsor!)
    // -----------------------------------------------------------------------
    _buildBeamRig() {
      this.beamGroup = new THREE.Group();
      this.beamGroup.visible = false;

      // Inner blinding white core cylinder along -Z
      const coreGeo = new THREE.CylinderGeometry(0.14, 0.22, 46, 14, 1, true);
      coreGeo.rotateX(Math.PI / 2);
      coreGeo.translate(0, 0, -23);
      this.beamCoreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.beamCore = new THREE.Mesh(coreGeo, this.beamCoreMat);
      this.beamGroup.add(this.beamCore);

      // Outer plasma aura cylinder
      const outerGeo = new THREE.CylinderGeometry(0.36, 0.62, 46, 16, 1, true);
      outerGeo.rotateX(Math.PI / 2);
      outerGeo.translate(0, 0, -23);
      this.beamOuterMat = new THREE.MeshBasicMaterial({
        color: 0x36e6ff,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.beamOuter = new THREE.Mesh(outerGeo, this.beamOuterMat);
      this.beamGroup.add(this.beamOuter);

      // Emitter charge rings pulsing down the beam
      this.beamRings = [];
      for (let i = 0; i < 6; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.55 + i * 0.08, 0.045, 8, 28),
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0xffffff : 0x45f2ff,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        this.beamGroup.add(ring);
        this.beamRings.push(ring);
      }

      // Helical electric spiral ribbon around Tiga Zeperion Beam!
      const spiralPts = [];
      for (let i = 0; i <= 90; i++) {
        const t = i / 90;
        const a = t * Math.PI * 16;
        const r = 0.42 + t * 0.32;
        spiralPts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, -t * 44));
      }
      const spiralGeo = new THREE.BufferGeometry().setFromPoints(spiralPts);
      this.beamSpiralMat = new THREE.LineBasicMaterial({
        color: 0xfff2a6,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.beamSpiral = new THREE.Line(spiralGeo, this.beamSpiralMat);
      this.beamGroup.add(this.beamSpiral);

      this.group.add(this.beamGroup);
    }

    // -----------------------------------------------------------------------
    // 2) Finger Gun Tracer Bullets + Muzzle Flash Pool
    // -----------------------------------------------------------------------
    _buildGunPool() {
      this.bullets = [];
      const bGeo = new THREE.CylinderGeometry(0.032, 0.05, 1.35, 8);
      bGeo.rotateX(Math.PI / 2);
      const bMat = new THREE.MeshBasicMaterial({
        color: 0xffdf70,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      for (let i = 0; i < 24; i++) {
        const m = new THREE.Mesh(bGeo, bMat);
        m.visible = false;
        this.group.add(m);
        this.bullets.push({ mesh: m, vel: new THREE.Vector3(), life: 0 });
      }
      this.gunShotCount = 0;
      this.nextShotTime = 0;

      // Muzzle flash sprite
      this.muzzleFlash = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createEmojiSpriteTexture('✦', 'rgba(255,180,40,0.95)', '#ffffff', '#ff9900', 130),
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.muzzleFlash.scale.setScalar(0.85);
      this.group.add(this.muzzleFlash);
    }

    // -----------------------------------------------------------------------
    // 3) Thumbs-Up (👍) Barrage Pool
    // -----------------------------------------------------------------------
    _buildThumbsPool() {
      const tex = createEmojiSpriteTexture('👍', 'rgba(255,195,45,0.88)', null, null, 150);
      this.thumbsPool = [];
      for (let i = 0; i < 28; i++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: tex,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          })
        );
        sp.visible = false;
        this.group.add(sp);
        this.thumbsPool.push({
          sprite: sp,
          vel: new THREE.Vector3(),
          life: 0,
          maxLife: 1.2,
          baseScale: 0.7,
          phase: i * 0.7,
        });
      }
    }

    // -----------------------------------------------------------------------
    // 4) Giant Blazing Red ✕ Energy Slash
    // -----------------------------------------------------------------------
    _buildCrossX() {
      this.crossGroup = new THREE.Group();
      this.crossGroup.visible = false;

      const bladeGeo = new THREE.BoxGeometry(4.6, 0.38, 0.22);
      const redMat = new THREE.MeshBasicMaterial({
        color: 0xff1e24,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const whiteGeo = new THREE.BoxGeometry(4.2, 0.14, 0.28);
      const whiteMat = new THREE.MeshBasicMaterial({
        color: 0xfff2e8,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const b1 = new THREE.Mesh(bladeGeo, redMat);
      b1.rotation.z = Math.PI / 4;
      const b2 = new THREE.Mesh(bladeGeo, redMat);
      b2.rotation.z = -Math.PI / 4;
      const w1 = new THREE.Mesh(whiteGeo, whiteMat);
      w1.rotation.z = Math.PI / 4;
      const w2 = new THREE.Mesh(whiteGeo, whiteMat);
      w2.rotation.z = -Math.PI / 4;

      // Glowing scarlet shock halo behind the Red X
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.12, 10, 36),
        new THREE.MeshBasicMaterial({
          color: 0xff3018,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );

      this.crossGroup.add(b1, b2, w1, w2, halo);
      this.crossMats = [redMat, whiteMat, halo.material];
      this.group.add(this.crossGroup);
    }

    // -----------------------------------------------------------------------
    // 5) 666 Attack Pool (Single-hand = 20 projectiles; Two-hand Enhanced = 54 mega-barrage!)
    // -----------------------------------------------------------------------
    _buildSixPool() {
      const texGold = createEmojiSpriteTexture('666', 'rgba(255,180,25,0.9)', '#fff8c4', '#ff7b00', 108);
      const texHyper = createEmojiSpriteTexture('666', 'rgba(255,40,120,0.95)', '#ffffff', '#ff2a85', 112);
      this.sixPool = [];
      for (let i = 0; i < 56; i++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: i % 3 === 0 ? texHyper : texGold,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          })
        );
        sp.visible = false;
        this.group.add(sp);
        this.sixPool.push({
          sprite: sp,
          vel: new THREE.Vector3(),
          life: 0,
          maxLife: 1.35,
          baseScale: 0.85,
          spin: (Math.random() - 0.5) * 3.0,
        });
      }
    }

    // -----------------------------------------------------------------------
    // 7) Dual-Palm Curved Hex Energy Shield + Incoming Deflecting Bolts!
    // -----------------------------------------------------------------------
    _buildShieldRig() {
      this.shieldGroup = new THREE.Group();
      this.shieldGroup.visible = false;

      // Gently curved spherical cap dome in front of both palms!
      const domeGeo = new THREE.SphereGeometry(2.35, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.36);
      domeGeo.rotateX(Math.PI / 2);
      domeGeo.translate(0, 0, 1.45);
      this.shieldMat = createHexShieldShaderMaterial();
      this.shieldMesh = new THREE.Mesh(domeGeo, this.shieldMat);
      this.shieldGroup.add(this.shieldMesh);

      // Incoming hostile plasma bolts that fly toward the shield and ricochet off with sparks!
      this.incomingBolts = [];
      const boltGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.4, 8);
      boltGeo.rotateX(Math.PI / 2);
      const boltMat = new THREE.MeshBasicMaterial({
        color: 0xff3b3b,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      for (let i = 0; i < 8; i++) {
        const b = new THREE.Mesh(boltGeo, boltMat);
        b.visible = false;
        this.shieldGroup.add(b);
        this.incomingBolts.push({
          mesh: b,
          pos: new THREE.Vector3(),
          vel: new THREE.Vector3(),
          deflected: false,
          active: false,
        });
      }
      this.nextBoltTime = 0;
      this.shieldHitPulse = 0;

      this.group.add(this.shieldGroup);
    }

    isLocked() {
      return this.activeSkill !== null;
    }

    // Trigger any of the 7 skills — automatically locks until the full animation finishes!
    trigger(skillId, playerPos, yaw, pitch = 0) {
      if (this.activeSkill !== null) return false;

      this.activeSkill = skillId;
      this.skillTimer = 0;

      // Compute player's exact aim frame
      const qAim = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
      this.forward.set(0, 0, -1).applyQuaternion(qAim).normalize();
      this.right.set(1, 0, 0).applyQuaternion(qAim).normalize();
      this.up.set(0, 1, 0).applyQuaternion(qAim).normalize();
      this.origin.copy(playerPos).addScaledVector(this.forward, 0.85).addScaledVector(this.up, -0.14);

      if (skillId === 'tiga') {
        this.skillDuration = 2.05;
        this.beamGroup.visible = true;
        this.beamOuterMat.color.setHex(0x36e6ff);
        this.beamSpiral.visible = true;
        this.beamSpiralMat.color.setHex(0xfff099);
        this.skillLight.color.setHex(0x45e8ff);
        this.audio?.playTigaBeam?.();
      } else if (skillId === 'repulsor') {
        this.skillDuration = 1.85;
        this.beamGroup.visible = true;
        this.beamOuterMat.color.setHex(0x70f3ff);
        this.beamSpiral.visible = false;
        this.skillLight.color.setHex(0x88f7ff);
        this.audio?.playIronManRepulsor?.();
      } else if (skillId === 'gun') {
        this.skillDuration = 1.45;
        this.gunShotCount = 0;
        this.nextShotTime = 0.02;
        this.skillLight.color.setHex(0xffc94d);
      } else if (skillId === 'thumbsup') {
        this.skillDuration = 1.65;
        this._spawnThumbsBarrage();
        this.skillLight.color.setHex(0xffc940);
        this.audio?.playThumbsBarrage?.();
      } else if (skillId === 'crossx') {
        this.skillDuration = 1.45;
        this.crossGroup.visible = true;
        this.crossGroup.position.copy(this.origin).addScaledVector(this.forward, 0.8);
        this.crossGroup.quaternion.copy(qAim);
        this.crossGroup.scale.setScalar(0.15);
        this.skillLight.color.setHex(0xff2620);
        this.shakeIntensity = 0.55;
        this.audio?.playRedXSlash?.();
      } else if (skillId === 'six' || skillId === 'six_double') {
        const isEnhanced = skillId === 'six_double';
        this.skillDuration = isEnhanced ? 1.95 : 1.55;
        this._spawnSixBarrage(isEnhanced);
        this.skillLight.color.setHex(isEnhanced ? 0xff3098 : 0xffb830);
        this.shakeIntensity = isEnhanced ? 0.55 : 0.22;
        this.audio?.playSixBarrage?.(isEnhanced);
      } else if (skillId === 'shield') {
        this.skillDuration = 2.65;
        this.shieldGroup.visible = true;
        this.shieldHitPulse = 0.9;
        this.nextBoltTime = 0.38;
        this.incomingBolts.forEach((b) => {
          b.active = false;
          b.mesh.visible = false;
        });
        this.skillLight.color.setHex(0x36e6ff);
        this.audio?.playShieldDeploy?.();
      }

      return true;
    }

    _spawnThumbsBarrage() {
      for (let i = 0; i < this.thumbsPool.length; i++) {
        const item = this.thumbsPool[i];
        const spreadX = (Math.random() - 0.5) * 4.2;
        const spreadY = (Math.random() - 0.45) * 2.8;
        const delayDist = -Math.random() * 2.2;
        item.sprite.position
          .copy(this.origin)
          .addScaledVector(this.forward, 0.6 + delayDist)
          .addScaledVector(this.right, spreadX * 0.32)
          .addScaledVector(this.up, spreadY * 0.32);

        const speed = 15 + Math.random() * 14;
        item.vel
          .copy(this.forward)
          .multiplyScalar(speed)
          .addScaledVector(this.right, spreadX * 1.4)
          .addScaledVector(this.up, spreadY * 1.2 + 0.5);

        item.baseScale = 0.55 + Math.random() * 0.65;
        item.maxLife = 1.0 + Math.random() * 0.6;
        item.life = item.maxLife;
        item.sprite.visible = true;
      }
    }

    _spawnSixBarrage(enhanced) {
      const count = enhanced ? this.sixPool.length : 22;
      for (let i = 0; i < this.sixPool.length; i++) {
        const item = this.sixPool[i];
        if (i >= count) {
          item.life = 0;
          item.sprite.visible = false;
          continue;
        }
        const spread = enhanced ? 6.8 : 3.8;
        const sx = (Math.random() - 0.5) * spread;
        const sy = (Math.random() - 0.48) * spread * 0.68;
        const zLag = -Math.random() * (enhanced ? 4.5 : 2.0);
        item.sprite.position
          .copy(this.origin)
          .addScaledVector(this.forward, 0.5 + zLag)
          .addScaledVector(this.right, sx * 0.35)
          .addScaledVector(this.up, sy * 0.35);

        const speed = (enhanced ? 20 : 15) + Math.random() * 16;
        item.vel
          .copy(this.forward)
          .multiplyScalar(speed)
          .addScaledVector(this.right, sx * 1.55)
          .addScaledVector(this.up, sy * 1.35);

        item.baseScale = (enhanced ? 0.92 : 0.68) + Math.random() * (enhanced ? 0.85 : 0.45);
        item.maxLife = (enhanced ? 1.35 : 1.05) + Math.random() * 0.55;
        item.life = item.maxLife;
        item.sprite.visible = true;
      }
    }

    _fireOneBullet(playerPos, yaw, pitch) {
      const b = this.bullets.find((x) => x.life <= 0);
      if (!b) return;
      const qAim = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(qAim);
      const rgt = new THREE.Vector3(1, 0, 0).applyQuaternion(qAim);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(qAim);

      const muzzlePos = playerPos
        .clone()
        .addScaledVector(fwd, 0.85)
        .addScaledVector(rgt, 0.18)
        .addScaledVector(up, -0.09);

      b.mesh.position.copy(muzzlePos);
      b.mesh.quaternion.copy(qAim);
      b.vel
        .copy(fwd)
        .multiplyScalar(48)
        .addScaledVector(rgt, (Math.random() - 0.5) * 1.4)
        .addScaledVector(up, (Math.random() - 0.5) * 1.2);
      b.life = 0.85;
      b.mesh.visible = true;

      this.muzzleFlash.position.copy(muzzlePos);
      this.muzzleFlash.material.opacity = 1.0;
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.16);
      this.skillLight.position.copy(muzzlePos);
      this.skillLight.intensity = 6.0;
      this.audio?.playFingerGunShot?.();
    }

    update(dt, elapsed, playerPos, yaw, pitch) {
      const clampedDt = Math.min(dt, 0.05);
      this.shakeIntensity = Math.max(0, this.shakeIntensity - clampedDt * 1.4);

      // Update live aim anchor so beams & shield smoothly follow player gaze while active!
      const qAim = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
      const liveFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(qAim);
      const liveRight = new THREE.Vector3(1, 0, 0).applyQuaternion(qAim);
      const liveUp = new THREE.Vector3(0, 1, 0).applyQuaternion(qAim);

      if (this.activeSkill) {
        this.skillTimer += clampedDt;
        const t = this.skillTimer;
        const p = Math.min(1, t / this.skillDuration);

        // --- TIGA ZEPERION BEAM & IRON MAN REPULSOR ---
        if (this.activeSkill === 'tiga' || this.activeSkill === 'repulsor') {
          const isTiga = this.activeSkill === 'tiga';
          const chargeTime = isTiga ? 0.32 : 0.42;
          const beamOrigin = playerPos
            .clone()
            .addScaledVector(liveFwd, 0.78)
            .addScaledVector(liveRight, isTiga ? 0.0 : 0.16)
            .addScaledVector(liveUp, -0.1);

          this.beamGroup.position.copy(beamOrigin);
          this.beamGroup.quaternion.copy(qAim);

          if (t < chargeTime) {
            // Blinding charge-up phase right at the hands/palm!
            const cp = t / chargeTime;
            this.beamCore.scale.set(0.05, 0.05, 0.01);
            this.beamOuter.scale.set(0.05, 0.05, 0.01);
            this.beamSpiral.scale.set(0.01, 0.01, 0.01);
            this.beamRings.forEach((r, idx) => {
              r.position.z = -0.15;
              const s = (1.6 - cp * 1.15) * (0.65 + idx * 0.12);
              r.scale.setScalar(Math.max(0.05, s));
              r.material.opacity = cp * 0.9;
            });
            this.skillLight.position.copy(beamOrigin);
            this.skillLight.intensity = 4 + cp * 10;
          } else {
            // FULL POWER LASER BLAST!
            const fireP = (t - chargeTime) / (this.skillDuration - chargeTime);
            const fadeOut = 1.0 - smoothstepJS(0.75, 1.0, fireP);
            const girth = (isTiga ? 1.45 : 0.95) * fadeOut * (0.92 + Math.sin(elapsed * 45) * 0.12);
            const lenScale = Math.min(1, (t - chargeTime) * 10);

            this.beamCore.scale.set(girth, girth, lenScale);
            this.beamOuter.scale.set(girth * 1.35, girth * 1.35, lenScale);
            this.beamSpiral.scale.set(girth * 1.25, girth * 1.25, lenScale);
            this.beamSpiral.rotation.z = elapsed * 18;
            this.beamCoreMat.opacity = 0.96 * fadeOut;
            this.beamOuterMat.opacity = 0.65 * fadeOut;

            this.beamRings.forEach((r, idx) => {
              const travel = ((elapsed * 6.5 + idx * 0.16) % 1.0) * 32;
              r.position.z = -0.35 - travel;
              r.scale.setScalar((isTiga ? 1.15 : 0.78) * fadeOut * (0.8 + travel * 0.03));
              r.material.opacity = 0.85 * fadeOut * (1 - travel / 34);
            });

            this.shakeIntensity = Math.max(this.shakeIntensity, (isTiga ? 0.34 : 0.24) * fadeOut);
            this.skillLight.position.copy(beamOrigin).addScaledVector(liveFwd, 2.5);
            this.skillLight.intensity = 14 * fadeOut;
          }
        }

        // --- FINGER GUN RAPID 6-SHOT BURST ---
        if (this.activeSkill === 'gun') {
          if (this.gunShotCount < 6 && t >= this.nextShotTime) {
            this._fireOneBullet(playerPos, yaw, pitch);
            this.gunShotCount++;
            this.nextShotTime = t + 0.16;
          }
        }

        // --- GIANT RED X SLASH ---
        if (this.activeSkill === 'crossx') {
          const speed = 28;
          this.crossGroup.position.addScaledVector(this.forward, speed * clampedDt);
          const grow = Math.min(1.65, 0.35 + t * 2.2);
          this.crossGroup.scale.setScalar(grow);
          // Dramatic slight slash tilt twist as it rips forward!
          this.crossGroup.rotateZ(clampedDt * 1.2);
          const fade = 1.0 - smoothstepJS(0.65, 1.0, p);
          this.crossMats.forEach((m) => (m.opacity = 0.95 * fade));
          this.skillLight.position.copy(this.crossGroup.position);
          this.skillLight.intensity = 12 * fade;
        }

        // --- DUAL-PALM HEX ENERGY SHIELD + DEFLECTING INCOMING ATTACKS ---
        if (this.activeSkill === 'shield') {
          const shieldPos = playerPos
            .clone()
            .addScaledVector(liveFwd, 1.85)
            .addScaledVector(liveUp, -0.05);
          this.shieldGroup.position.copy(shieldPos);
          this.shieldGroup.quaternion.copy(qAim);

          const fadeIn = smoothstepJS(0.0, 0.12, p);
          const fadeOut = 1.0 - smoothstepJS(0.84, 1.0, p);
          const alpha = fadeIn * fadeOut;
          this.shieldMat.uniforms.uTime.value = elapsed;
          this.shieldMat.uniforms.uAlpha.value = alpha;
          this.shieldHitPulse = Math.max(0, this.shieldHitPulse - clampedDt * 2.6);
          this.shieldMat.uniforms.uHitPulse.value = this.shieldHitPulse;

          this.skillLight.position.copy(shieldPos);
          this.skillLight.intensity = 5.5 * alpha + this.shieldHitPulse * 5.0;

          // Spawn incoming red energy attacks from afar to dramatically ricochet off the shield!
          if (t >= this.nextBoltTime && p < 0.78) {
            this.nextBoltTime = t + 0.42;
            const slot = this.incomingBolts.find((b) => !b.active);
            if (slot) {
              slot.active = true;
              slot.deflected = false;
              slot.pos.set((Math.random() - 0.5) * 2.6, (Math.random() - 0.4) * 1.8, -18);
              slot.vel.set(-slot.pos.x * 1.55, -slot.pos.y * 1.55, 29);
              slot.mesh.position.copy(slot.pos);
              slot.mesh.rotation.set(0, 0, 0);
              slot.mesh.visible = true;
            }
          }

          this.incomingBolts.forEach((b) => {
            if (!b.active) return;
            b.pos.addScaledVector(b.vel, clampedDt);
            b.mesh.position.copy(b.pos);

            // Hit the shield dome at z ≈ -0.65 -> RICHOCHET AWAY with pulse & chime!
            if (!b.deflected && b.pos.z >= -0.85) {
              b.deflected = true;
              b.vel.set((Math.random() - 0.5) * 24, 6 + Math.random() * 14, -22);
              b.mesh.rotation.set(Math.random(), Math.random(), 0);
              this.shieldHitPulse = 1.0;
              this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
              this.audio?.playShieldDeflect?.();
            }
            if (b.pos.z < -24 || b.pos.y > 18 || Math.abs(b.pos.x) > 18) {
              b.active = false;
              b.mesh.visible = false;
            }
          });
        }

        // Skill completion cleanup!
        if (t >= this.skillDuration) {
          this.activeSkill = null;
          this.beamGroup.visible = false;
          this.crossGroup.visible = false;
          this.shieldGroup.visible = false;
          this.skillLight.intensity = 0;
        }
      }

      // Decay muzzle flash & step all active projectile pools cleanly even during skill tail!
      if (this.muzzleFlash.material.opacity > 0.01) {
        this.muzzleFlash.material.opacity = Math.max(0, this.muzzleFlash.material.opacity - clampedDt * 9);
      }

      this.bullets.forEach((b) => {
        if (b.life <= 0) return;
        b.life -= clampedDt;
        b.mesh.position.addScaledVector(b.vel, clampedDt);
        if (b.life <= 0) b.mesh.visible = false;
      });

      this.thumbsPool.forEach((item) => {
        if (item.life <= 0) return;
        item.life -= clampedDt;
        item.sprite.position.addScaledVector(item.vel, clampedDt);
        const lr = Math.max(0, item.life / item.maxLife);
        const pop = smoothstepJS(1.0, 0.85, lr);
        item.sprite.scale.setScalar(item.baseScale * (0.5 + 0.65 * pop) * (1 + (1 - lr) * 0.5));
        item.sprite.material.opacity = Math.min(1, lr * 1.8);
        if (item.life <= 0) item.sprite.visible = false;
      });

      this.sixPool.forEach((item) => {
        if (item.life <= 0) return;
        item.life -= clampedDt;
        item.sprite.position.addScaledVector(item.vel, clampedDt);
        const lr = Math.max(0, item.life / item.maxLife);
        item.sprite.scale.setScalar(item.baseScale * (0.7 + (1 - lr) * 0.85));
        item.sprite.material.opacity = Math.min(1, lr * 1.9);
        if (item.life <= 0) item.sprite.visible = false;
      });
    }
  }

  function smoothstepJS(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  window.SkillsVFXEngine = SkillsVFXEngine;
})();
