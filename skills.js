// High-Impact 3A Superhero & Meme Combat VFX Engine (Zero-GC Pre-allocated Pools + Custom GLSL Shaders + FOV Punch!)
(function () {
  function smoothstepJS(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function createEmojiSpriteTexture(text, bgGlow, textGradTop, textGradBot, fontSize = 140) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const mid = 128;

    const g = ctx.createRadialGradient(mid, mid, 12, mid, mid, 122);
    g.addColorStop(0.0, bgGlow);
    g.addColorStop(0.55, bgGlow.replace(/[\d.]+\)$/, '0.32)'));
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${fontSize}px "Segoe UI Emoji", "Apple Color Emoji", "Microsoft YaHei", sans-serif`;

    if (textGradTop && textGradBot) {
      const tg = ctx.createLinearGradient(0, 48, 0, 208);
      tg.addColorStop(0, textGradTop);
      tg.addColorStop(1, textGradBot);
      ctx.fillStyle = tg;
      ctx.shadowColor = bgGlow;
      ctx.shadowBlur = 22;
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.strokeText(text, mid, mid);
      ctx.fillText(text, mid, mid);
    } else {
      ctx.shadowColor = bgGlow;
      ctx.shadowBlur = 26;
      ctx.fillText(text, mid, mid);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Flowing Turbulent GLSL Plasma Beam Shader (for Ultraman Tiga Zeperion Beam & Iron Man Repulsor!)
  function createPlasmaBeamShader() {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAlpha: { value: 0 },
        uColorCore: { value: new THREE.Color(0xffffff) },
        uColorMid: { value: new THREE.Color(0x52f2ff) },
        uColorOuter: { value: new THREE.Color(0x1a78ff) },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec3 p = position;
          // High-pressure plasma pulse ripples roaring down the beam!
          float wave = sin(uv.y * 28.0 - uTime * 36.0) * 0.08 + cos(uv.y * 52.0 - uTime * 54.0) * 0.04;
          p.xy *= (1.0 + wave);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        uniform vec3 uColorCore;
        uniform vec3 uColorMid;
        uniform vec3 uColorOuter;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;

        void main() {
          if (uAlpha < 0.01) discard;
          float ndotv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
          float core = pow(ndotv, 2.2);
          float streak1 = sin(vUv.x * 18.0 + vUv.y * 34.0 - uTime * 42.0) * 0.5 + 0.5;
          float streak2 = sin(vUv.x * 32.0 - vUv.y * 22.0 - uTime * 58.0) * 0.5 + 0.5;
          float plasma = 0.55 + 0.45 * (streak1 * 0.6 + streak2 * 0.4);

          vec3 col = mix(uColorOuter, uColorMid, smoothstep(0.15, 0.72, ndotv * plasma));
          col = mix(col, uColorCore, smoothstep(0.52, 0.96, core * (0.85 + 0.3 * streak1)));

          // Smooth fade at emitter origin & far end
          float ends = smoothstep(0.0, 0.04, vUv.y) * (1.0 - smoothstep(0.86, 1.0, vUv.y));
          float alpha = clamp((ndotv * 0.85 + 0.25) * plasma * ends * uAlpha, 0.0, 1.0);
          gl_FragColor = vec4(col * 1.45, alpha);
        }
      `,
    });
  }

  // Molten Crimson-Black Crescent Slash Shader for Giant Red X!
  function createRedXBladeShader() {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAlpha: { value: 0 },
      },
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
        void main() {
          if (uAlpha < 0.01) discard;
          // Tapered razor blade silhouette along X and hot spine along Y
          float dx = abs(vUv.x - 0.5) * 2.0;
          float dy = abs(vUv.y - 0.5) * 2.0;
          float widthMask = (1.0 - smoothstep(0.0, 1.0, dx));
          float bladeProfile = exp(-pow(dy / max(0.04, widthMask * 0.55), 2.0));
          float fire = sin(vUv.x * 26.0 - uTime * 30.0) * 0.5 + 0.5;
          float hotCore = exp(-pow(dy / max(0.015, widthMask * 0.18), 2.0));

          vec3 crimson = vec3(1.0, 0.08, 0.05);
          vec3 molten  = vec3(1.0, 0.45, 0.08);
          vec3 white   = vec3(1.0, 0.96, 0.90);
          vec3 col = crimson * bladeProfile * (1.2 + 0.5 * fire) + molten * hotCore * 1.2 + white * pow(hotCore, 2.2) * 1.6;
          float alpha = clamp((bladeProfile * 0.9 + hotCore) * uAlpha, 0.0, 1.0);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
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
          return smoothstep(0.055, 0.008, d);
        }

        void main() {
          if (uAlpha < 0.01) discard;
          vec2 centered = vUv * 2.0 - 1.0;
          float rad = length(centered);
          if (rad > 1.0) discard;

          float grid = hexGrid(centered * 8.5);
          float rim = smoothstep(0.66, 0.99, rad);
          float outerLine = smoothstep(0.92, 0.985, rad) * (1.0 - smoothstep(0.985, 1.0, rad));
          float scan = sin(rad * 16.0 - uTime * 9.0) * 0.5 + 0.5;
          float hitRipple = sin(rad * 24.0 - uTime * 22.0) * 0.5 + 0.5;
          float fresnel = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.7);

          vec3 cyan = vec3(0.14, 0.88, 1.0);
          vec3 gold = vec3(1.0, 0.86, 0.36);
          vec3 baseCol = mix(cyan, gold, uHitPulse * 0.72 + outerLine * 0.48);

          float intensity = 0.16 + grid * (0.48 + 0.42 * scan) + rim * 0.75 + outerLine * 1.65 + fresnel * 0.55 + uHitPulse * (0.75 + 0.45 * hitRipple);
          float edgeFade = 1.0 - smoothstep(0.96, 1.0, rad);
          gl_FragColor = vec4(baseCol * intensity, clamp(intensity * uAlpha * edgeFade, 0.0, 0.96));
        }
      `,
    });
  }

  class SkillsVFXEngine {
    constructor(audio) {
      this.audio = audio;
      this.group = new THREE.Group();

      this.activeSkill = null;
      this.skillTimer = 0;
      this.skillDuration = 0;
      this.shakeIntensity = 0;
      this.fovOffset = 0;        // dynamic FOV compression/punch!
      this.speedlineAlpha = 0;   // anime/esports radial speedlines!

      this.origin = new THREE.Vector3();
      this.forward = new THREE.Vector3(0, 0, -1);
      this.right = new THREE.Vector3(1, 0, 0);
      this.up = new THREE.Vector3(0, 1, 0);

      this.skillLight = new THREE.PointLight(0x55e6ff, 0, 36);
      this.group.add(this.skillLight);

      this._buildBeamRig();
      this._buildGunPool();
      this._buildThumbsPool();
      this._buildCrossX();
      this._buildSixPool();
      this._buildShieldRig();
    }

    // 1 & 6) GLSL Turbulent Plasma Beam Rig (Tiga Zeperion Beam & Iron Man Repulsor)
    _buildBeamRig() {
      this.beamGroup = new THREE.Group();
      this.beamGroup.visible = false;

      const beamGeo = new THREE.CylinderGeometry(0.42, 0.85, 48, 20, 28, true);
      beamGeo.rotateX(Math.PI / 2);
      beamGeo.translate(0, 0, -24);
      this.beamShaderMat = createPlasmaBeamShader();
      this.beamMesh = new THREE.Mesh(beamGeo, this.beamShaderMat);
      this.beamGroup.add(this.beamMesh);

      // Blinding inner white-hot laser core
      const coreGeo = new THREE.CylinderGeometry(0.14, 0.24, 48, 12, 1, true);
      coreGeo.rotateX(Math.PI / 2);
      coreGeo.translate(0, 0, -24);
      this.beamCoreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.beamCore = new THREE.Mesh(coreGeo, this.beamCoreMat);
      this.beamGroup.add(this.beamCore);

      // Emitter Stark / Zeperion Charge Orb + Starburst Halo right at hands!
      this.chargeOrb = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createEmojiSpriteTexture('✦', 'rgba(90,235,255,0.98)', '#ffffff', '#66f0ff', 145),
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.chargeOrb.position.set(0, 0, -0.15);
      this.beamGroup.add(this.chargeOrb);

      // Distant blazing impact explosion orb at beam tip!
      this.farImpactOrb = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createEmojiSpriteTexture('✴', 'rgba(255,240,180,0.95)', '#ffffff', '#38e8ff', 145),
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.farImpactOrb.position.set(0, 0, -38);
      this.beamGroup.add(this.farImpactOrb);

      // 8 Supersonic Pressure Rings racing forward down the beam
      this.beamRings = [];
      for (let i = 0; i < 8; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.68 + i * 0.08, 0.048, 8, 32),
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0xffffff : 0x52f2ff,
            transparent: true,
            opacity: 0.88,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        this.beamGroup.add(ring);
        this.beamRings.push(ring);
      }

      // Dual counter-rotating electric lightning helices (Tiga Zeperion iconic aura!)
      this.beamSpirals = [];
      for (let s = 0; s < 2; s++) {
        const pts = [];
        for (let i = 0; i <= 96; i++) {
          const t = i / 96;
          const a = t * Math.PI * 18 + s * Math.PI;
          const r = 0.48 + t * 0.48;
          pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, -t * 45));
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const mat = new THREE.LineBasicMaterial({
          color: s === 0 ? 0xfff3a8 : 0x70f5ff,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const line = new THREE.Line(geo, mat);
        this.beamGroup.add(line);
        this.beamSpirals.push(line);
      }

      this.group.add(this.beamGroup);
    }

    // 2) Tactical Finger Gun Tracer Bullets + Muzzle Ring + Ejected Energy Casings
    _buildGunPool() {
      this.bullets = [];
      const bGeo = new THREE.CylinderGeometry(0.036, 0.055, 1.85, 8);
      bGeo.rotateX(Math.PI / 2);
      const bMat = new THREE.MeshBasicMaterial({
        color: 0xffe478,
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      for (let i = 0; i < 24; i++) {
        const m = new THREE.Mesh(bGeo, bMat);
        m.visible = false;
        this.group.add(m);
        this.bullets.push({ mesh: m, vel: new THREE.Vector3(), life: 0 });
      }

      // Spinning glowing brass-energy casings ejecting sideways on each shot!
      this.casings = [];
      const cGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.075, 6);
      const cMat = new THREE.MeshBasicMaterial({ color: 0xffb838 });
      for (let i = 0; i < 12; i++) {
        const m = new THREE.Mesh(cGeo, cMat);
        m.visible = false;
        this.group.add(m);
        this.casings.push({ mesh: m, vel: new THREE.Vector3(), life: 0 });
      }

      this.muzzleRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.025, 8, 24),
        new THREE.MeshBasicMaterial({
          color: 0xffd269,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.group.add(this.muzzleRing);

      this.muzzleFlash = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createEmojiSpriteTexture('✦', 'rgba(255,190,45,0.98)', '#ffffff', '#ff8800', 140),
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.muzzleFlash.scale.setScalar(1.1);
      this.group.add(this.muzzleFlash);
      this.gunShotCount = 0;
      this.nextShotTime = 0;
    }

    // 3) Golden Thumbs-Up Barrage Pool (38 projectiles!)
    _buildThumbsPool() {
      const tex = createEmojiSpriteTexture('👍', 'rgba(255,200,45,0.94)', null, null, 152);
      this.thumbsPool = [];
      for (let i = 0; i < 38; i++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false })
        );
        sp.visible = false;
        this.group.add(sp);
        this.thumbsPool.push({
          sprite: sp,
          vel: new THREE.Vector3(),
          life: 0,
          maxLife: 1.3,
          baseScale: 0.8,
        });
      }
    }

    // 4) Massive 8m Custom GLSL Molten Crimson-Black Red X Energy Slash!
    _buildCrossX() {
      this.crossGroup = new THREE.Group();
      this.crossGroup.visible = false;

      this.crossBladeMat = createRedXBladeShader();
      const b1 = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.55), this.crossBladeMat);
      b1.rotation.z = Math.PI / 4;
      const b2 = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.55), this.crossBladeMat);
      b2.rotation.z = -Math.PI / 4;

      // Cross-layered depth planes so the giant Red X looks thick and volumetric from any angle!
      const b3 = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.15), this.crossBladeMat);
      b3.rotation.z = Math.PI / 4;
      b3.rotation.x = 0.55;
      const b4 = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.15), this.crossBladeMat);
      b4.rotation.z = -Math.PI / 4;
      b4.rotation.y = 0.55;

      this.crossRingMat = new THREE.MeshBasicMaterial({
        color: 0xff2418,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.crossRing = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.14, 10, 40), this.crossRingMat);

      this.crossGroup.add(b1, b2, b3, b4, this.crossRing);
      this.group.add(this.crossGroup);
    }

    // 5) 666 Overdrive Barrage Pool (Single = 24, Two-Hand Overdrive = 68!)
    _buildSixPool() {
      const texGold = createEmojiSpriteTexture('666', 'rgba(255,185,25,0.95)', '#fffbe0', '#ff6e00', 112);
      const texHyper = createEmojiSpriteTexture('666', 'rgba(255,30,120,0.98)', '#ffffff', '#ff2277', 118);
      const texCyan = createEmojiSpriteTexture('666', 'rgba(30,230,255,0.95)', '#ffffff', '#00d4ff', 114);
      this.sixPool = [];
      for (let i = 0; i < 68; i++) {
        const tex = i % 4 === 0 ? texHyper : i % 4 === 2 ? texCyan : texGold;
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false })
        );
        sp.visible = false;
        this.group.add(sp);
        this.sixPool.push({
          sprite: sp,
          vel: new THREE.Vector3(),
          life: 0,
          maxLife: 1.45,
          baseScale: 0.9,
        });
      }
    }

    // 7) Dual-Layer Curved Hex Energy Shield + Outer Arcane Halo + Ricocheting Bolts + Deflect Sparks
    _buildShieldRig() {
      this.shieldGroup = new THREE.Group();
      this.shieldGroup.visible = false;

      const domeGeo = new THREE.SphereGeometry(2.55, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.38);
      domeGeo.rotateX(Math.PI / 2);
      domeGeo.translate(0, 0, 1.55);
      this.shieldMat = createHexShieldShaderMaterial();
      this.shieldMesh = new THREE.Mesh(domeGeo, this.shieldMat);
      this.shieldGroup.add(this.shieldMesh);

      // Rotating glowing perimeter defense halo
      this.shieldHaloMat = new THREE.MeshBasicMaterial({
        color: 0x62f2ff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.shieldHalo = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.055, 10, 48), this.shieldHaloMat);
      this.shieldHalo.position.z = -0.78;
      this.shieldGroup.add(this.shieldHalo);

      // Deflect impact flare sprite
      this.deflectFlare = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createEmojiSpriteTexture('✴', 'rgba(255,230,120,0.98)', '#ffffff', '#38e8ff', 135),
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.deflectFlare.scale.setScalar(1.8);
      this.shieldGroup.add(this.deflectFlare);

      this.incomingBolts = [];
      const boltGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.9, 8);
      boltGeo.rotateX(Math.PI / 2);
      const boltMat = new THREE.MeshBasicMaterial({
        color: 0xff2e2e,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      for (let i = 0; i < 10; i++) {
        const b = new THREE.Mesh(boltGeo, boltMat);
        b.visible = false;
        this.shieldGroup.add(b);
        this.incomingBolts.push({ mesh: b, pos: new THREE.Vector3(), vel: new THREE.Vector3(), deflected: false, active: false });
      }
      this.nextBoltTime = 0;
      this.shieldHitPulse = 0;

      this.group.add(this.shieldGroup);
    }

    isLocked() {
      return this.activeSkill !== null;
    }

    trigger(skillId, playerPos, yaw, pitch = 0) {
      if (this.activeSkill !== null) return false;

      this.activeSkill = skillId;
      this.skillTimer = 0;

      const qAim = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
      this.forward.set(0, 0, -1).applyQuaternion(qAim).normalize();
      this.right.set(1, 0, 0).applyQuaternion(qAim).normalize();
      this.up.set(0, 1, 0).applyQuaternion(qAim).normalize();
      this.origin.copy(playerPos).addScaledVector(this.forward, 0.85).addScaledVector(this.up, -0.14);

      if (skillId === 'tiga') {
        this.skillDuration = 2.45;
        this.beamGroup.visible = true;
        this.beamShaderMat.uniforms.uColorCore.value.setHex(0xffffff);
        this.beamShaderMat.uniforms.uColorMid.value.setHex(0x6af5ff);
        this.beamShaderMat.uniforms.uColorOuter.value.setHex(0x1f82ff);
        this.beamSpirals.forEach((l) => (l.visible = true));
        this.skillLight.color.setHex(0x52ecff);
        this.audio?.playTigaBeam?.();
      } else if (skillId === 'repulsor') {
        this.skillDuration = 2.05;
        this.beamGroup.visible = true;
        this.beamShaderMat.uniforms.uColorCore.value.setHex(0xffffff);
        this.beamShaderMat.uniforms.uColorMid.value.setHex(0x9af7ff);
        this.beamShaderMat.uniforms.uColorOuter.value.setHex(0x00b4ff);
        this.beamSpirals.forEach((l) => (l.visible = false));
        this.skillLight.color.setHex(0x88f7ff);
        this.audio?.playIronManRepulsor?.();
      } else if (skillId === 'gun') {
        this.skillDuration = 1.55;
        this.gunShotCount = 0;
        this.nextShotTime = 0.02;
        this.skillLight.color.setHex(0xffd052);
      } else if (skillId === 'thumbsup') {
        this.skillDuration = 1.75;
        this._spawnThumbsBarrage();
        this.skillLight.color.setHex(0xffc940);
        this.shakeIntensity = 0.28;
        this.audio?.playThumbsBarrage?.();
      } else if (skillId === 'crossx') {
        this.skillDuration = 1.65;
        this.crossGroup.visible = true;
        this.crossGroup.position.copy(this.origin).addScaledVector(this.forward, 0.7);
        this.crossGroup.quaternion.copy(qAim);
        this.crossGroup.scale.setScalar(0.1);
        this.crossLaunched = false;
        this.skillLight.color.setHex(0xff1e18);
        this.audio?.playRedXSlash?.();
      } else if (skillId === 'six' || skillId === 'six_double') {
        const isEnhanced = skillId === 'six_double';
        this.skillDuration = isEnhanced ? 2.15 : 1.65;
        this._spawnSixBarrage(isEnhanced);
        this.skillLight.color.setHex(isEnhanced ? 0xff2e98 : 0xffb830);
        this.shakeIntensity = isEnhanced ? 0.68 : 0.26;
        this.audio?.playSixBarrage?.(isEnhanced);
      } else if (skillId === 'shield') {
        this.skillDuration = 2.95;
        this.shieldGroup.visible = true;
        this.shieldHitPulse = 1.0;
        this.nextBoltTime = 0.34;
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
        const sx = (Math.random() - 0.5) * 4.8;
        const sy = (Math.random() - 0.45) * 3.2;
        const delayDist = -Math.random() * 3.0;
        item.sprite.position
          .copy(this.origin)
          .addScaledVector(this.forward, 0.6 + delayDist)
          .addScaledVector(this.right, sx * 0.34)
          .addScaledVector(this.up, sy * 0.34);

        const speed = 18 + Math.random() * 18;
        item.vel
          .copy(this.forward)
          .multiplyScalar(speed)
          .addScaledVector(this.right, sx * 1.55)
          .addScaledVector(this.up, sy * 1.3 + 0.6);

        item.baseScale = 0.65 + Math.random() * 0.78;
        item.maxLife = 1.05 + Math.random() * 0.65;
        item.life = item.maxLife;
        item.sprite.visible = true;
      }
    }

    _spawnSixBarrage(enhanced) {
      const count = enhanced ? this.sixPool.length : 24;
      for (let i = 0; i < this.sixPool.length; i++) {
        const item = this.sixPool[i];
        if (i >= count) {
          item.life = 0;
          item.sprite.visible = false;
          continue;
        }
        const spread = enhanced ? 7.8 : 4.2;
        const sx = (Math.random() - 0.5) * spread;
        const sy = (Math.random() - 0.48) * spread * 0.7;
        const zLag = -Math.random() * (enhanced ? 5.6 : 2.2);
        item.sprite.position
          .copy(this.origin)
          .addScaledVector(this.forward, 0.5 + zLag)
          .addScaledVector(this.right, sx * 0.36)
          .addScaledVector(this.up, sy * 0.36);

        const speed = (enhanced ? 24 : 17) + Math.random() * 19;
        item.vel
          .copy(this.forward)
          .multiplyScalar(speed)
          .addScaledVector(this.right, sx * 1.75)
          .addScaledVector(this.up, sy * 1.45);

        item.baseScale = (enhanced ? 1.08 : 0.72) + Math.random() * (enhanced ? 1.0 : 0.48);
        item.maxLife = (enhanced ? 1.45 : 1.1) + Math.random() * 0.6;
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
        .addScaledVector(rgt, 0.16)
        .addScaledVector(up, -0.09);

      b.mesh.position.copy(muzzlePos);
      b.mesh.quaternion.copy(qAim);
      b.vel
        .copy(fwd)
        .multiplyScalar(56)
        .addScaledVector(rgt, (Math.random() - 0.5) * 1.3)
        .addScaledVector(up, (Math.random() - 0.5) * 1.1);
      b.life = 0.85;
      b.mesh.visible = true;

      // Eject spinning brass-energy casing to the right!
      const c = this.casings.find((x) => x.life <= 0);
      if (c) {
        c.mesh.position.copy(muzzlePos).addScaledVector(fwd, -0.2);
        c.vel
          .copy(rgt)
          .multiplyScalar(2.4 + Math.random() * 1.2)
          .addScaledVector(up, 1.8 + Math.random() * 0.8);
        c.life = 0.75;
        c.mesh.visible = true;
      }

      this.muzzleFlash.position.copy(muzzlePos);
      this.muzzleFlash.material.opacity = 1.0;
      this.muzzleRing.position.copy(muzzlePos);
      this.muzzleRing.quaternion.copy(qAim);
      this.muzzleRing.scale.setScalar(0.4);
      this.muzzleRing.material.opacity = 0.95;

      this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
      this.fovOffset = 3.2;
      this.skillLight.position.copy(muzzlePos);
      this.skillLight.intensity = 9.0;
      this.audio?.playFingerGunShot?.();
    }

    update(dt, elapsed, playerPos, yaw, pitch) {
      const clampedDt = Math.min(dt, 0.05);
      this.shakeIntensity = Math.max(0, this.shakeIntensity - clampedDt * 1.45);
      this.fovOffset += (0 - this.fovOffset) * Math.min(1, clampedDt * 7.5);
      this.speedlineAlpha += (0 - this.speedlineAlpha) * Math.min(1, clampedDt * 5.0);

      const qAim = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
      const liveFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(qAim);
      const liveRight = new THREE.Vector3(1, 0, 0).applyQuaternion(qAim);
      const liveUp = new THREE.Vector3(0, 1, 0).applyQuaternion(qAim);

      if (this.activeSkill) {
        this.skillTimer += clampedDt;
        const t = this.skillTimer;
        const p = Math.min(1, t / this.skillDuration);

        // --- TIGA ZEPERION BEAM & IRON MAN REPULSOR (GLSL Plasma + FOV Compression/Kick + Impact Orb!) ---
        if (this.activeSkill === 'tiga' || this.activeSkill === 'repulsor') {
          const isTiga = this.activeSkill === 'tiga';
          const chargeTime = isTiga ? 0.56 : 0.46;
          const beamOrigin = playerPos
            .clone()
            .addScaledVector(liveFwd, 0.76)
            .addScaledVector(liveRight, isTiga ? 0.04 : 0.14)
            .addScaledVector(liveUp, -0.09);

          this.beamGroup.position.copy(beamOrigin);
          this.beamGroup.quaternion.copy(qAim);
          this.beamShaderMat.uniforms.uTime.value = elapsed;

          if (t < chargeTime) {
            // High-pressure charge compression (FOV zooms inward!)
            const cp = t / chargeTime;
            this.fovOffset = -cp * (isTiga ? 8.5 : 7.5);
            this.beamShaderMat.uniforms.uAlpha.value = 0;
            this.beamCoreMat.opacity = 0;
            this.farImpactOrb.material.opacity = 0;
            this.beamSpirals.forEach((l) => l.scale.setScalar(0.001));

            this.chargeOrb.material.opacity = cp;
            this.chargeOrb.scale.setScalar((0.35 + cp * 1.45) * (0.9 + Math.sin(elapsed * 42) * 0.14));

            this.beamRings.forEach((r, idx) => {
              r.position.z = -0.15;
              const s = (1.9 - cp * 1.55) * (0.65 + idx * 0.1);
              r.scale.setScalar(Math.max(0.05, s));
              r.material.opacity = cp * 0.85;
            });
            this.skillLight.position.copy(beamOrigin);
            this.skillLight.intensity = 6 + cp * 14;
          } else {
            // FULL-POWER PLASMA BEAM ROAR!
            const fireT = t - chargeTime;
            const fireP = fireT / (this.skillDuration - chargeTime);
            const fadeOut = 1.0 - smoothstepJS(0.74, 1.0, fireP);
            const punch = Math.exp(-fireT * 5.0);
            const girth = (isTiga ? 1.65 : 1.08) * fadeOut * (1.0 + punch * 0.5 + Math.sin(elapsed * 48) * 0.1);
            const lenScale = Math.min(1, fireT * 12);

            this.fovOffset = (isTiga ? 10.5 : 8.5) * fadeOut * (0.65 + 0.55 * punch);
            this.speedlineAlpha = (isTiga ? 0.85 : 0.65) * fadeOut;

            this.beamMesh.scale.set(girth, girth, lenScale);
            this.beamCore.scale.set(girth * 0.9, girth * 0.9, lenScale);
            this.beamShaderMat.uniforms.uAlpha.value = 0.96 * fadeOut;
            this.beamCoreMat.opacity = 0.98 * fadeOut;

            this.chargeOrb.material.opacity = fadeOut;
            this.chargeOrb.scale.setScalar((isTiga ? 2.4 : 1.7) * fadeOut * (0.9 + Math.sin(elapsed * 52) * 0.15));

            this.farImpactOrb.material.opacity = fadeOut * lenScale;
            this.farImpactOrb.scale.setScalar((isTiga ? 9.5 : 6.2) * fadeOut * (0.85 + Math.sin(elapsed * 34) * 0.2));

            this.beamSpirals.forEach((l, idx) => {
              l.scale.set(girth * 1.15, girth * 1.15, lenScale);
              l.rotation.z = (idx === 0 ? 1 : -1) * elapsed * 22;
            });

            this.beamRings.forEach((r, idx) => {
              const travel = ((elapsed * 7.5 + idx * 0.125) % 1.0) * 38;
              r.position.z = -0.35 - travel;
              r.scale.setScalar((isTiga ? 1.35 : 0.88) * fadeOut * (0.85 + travel * 0.032));
              r.material.opacity = 0.88 * fadeOut * (1 - travel / 40);
            });

            this.shakeIntensity = Math.max(this.shakeIntensity, (isTiga ? 0.52 : 0.36) * fadeOut);
            this.skillLight.position.copy(beamOrigin).addScaledVector(liveFwd, 3.0);
            this.skillLight.intensity = 22 * fadeOut;
          }
        }

        // --- FINGER GUN 8-SHOT TACTICAL RAPID BURST ---
        if (this.activeSkill === 'gun') {
          if (this.gunShotCount < 8 && t >= this.nextShotTime) {
            this._fireOneBullet(playerPos, yaw, pitch);
            this.gunShotCount++;
            this.nextShotTime = t + 0.155;
          }
        }

        // --- GIANT 8m GLSL MOLTEN RED X SLASH (0~0.30s charge -> 0.30s+ supersonic crimson cleave!) ---
        if (this.activeSkill === 'crossx') {
          this.crossBladeMat.uniforms.uTime.value = elapsed;
          if (t < 0.30) {
            const cp = t / 0.30;
            this.fovOffset = -cp * 7.0;
            this.crossGroup.position.copy(playerPos).addScaledVector(liveFwd, 1.35).addScaledVector(liveUp, -0.06);
            this.crossGroup.quaternion.copy(qAim);
            this.crossGroup.scale.setScalar(0.18 + cp * 0.32);
            this.crossBladeMat.uniforms.uAlpha.value = cp * 0.95;
            this.crossRingMat.opacity = cp * 0.85;
            this.skillLight.position.copy(this.crossGroup.position);
            this.skillLight.intensity = 10 * cp;
          } else {
            if (!this.crossLaunched) {
              this.crossLaunched = true;
              this.shakeIntensity = 0.72;
              this.fovOffset = 10.0;
              this.forward.copy(liveFwd);
            }
            const slashT = t - 0.30;
            const slashP = slashT / (this.skillDuration - 0.30);
            this.crossGroup.position.addScaledVector(this.forward, 34 * clampedDt);
            const grow = Math.min(2.15, 0.55 + slashT * 3.4);
            this.crossGroup.scale.setScalar(grow);
            this.crossGroup.rotateZ(clampedDt * 1.4);

            const fade = 1.0 - smoothstepJS(0.62, 1.0, slashP);
            this.crossBladeMat.uniforms.uAlpha.value = fade;
            this.crossRingMat.opacity = fade * 0.8;
            this.speedlineAlpha = 0.75 * fade;
            this.skillLight.position.copy(this.crossGroup.position);
            this.skillLight.intensity = 18 * fade;
          }
        }

        // --- DOUBLE 666 OVERDRIVE PRESSURE ---
        if (this.activeSkill === 'six_double') {
          const fade = 1.0 - smoothstepJS(0.55, 1.0, p);
          this.fovOffset = 7.5 * fade;
          this.speedlineAlpha = 0.78 * fade;
        }

        // --- DUAL-PALM HEX ENERGY SHIELD + DEFLECTING ATTACKS ---
        if (this.activeSkill === 'shield') {
          const shieldPos = playerPos.clone().addScaledVector(liveFwd, 1.92).addScaledVector(liveUp, -0.04);
          this.shieldGroup.position.copy(shieldPos);
          this.shieldGroup.quaternion.copy(qAim);

          const fadeIn = smoothstepJS(0.0, 0.11, p);
          const fadeOut = 1.0 - smoothstepJS(0.84, 1.0, p);
          const alpha = fadeIn * fadeOut;
          this.shieldMat.uniforms.uTime.value = elapsed;
          this.shieldMat.uniforms.uAlpha.value = alpha;
          this.shieldHitPulse = Math.max(0, this.shieldHitPulse - clampedDt * 2.8);
          this.shieldMat.uniforms.uHitPulse.value = this.shieldHitPulse;

          this.shieldHalo.rotation.z = elapsed * 2.2;
          this.shieldHaloMat.opacity = alpha * (0.55 + this.shieldHitPulse * 0.45);
          this.deflectFlare.material.opacity = Math.max(0, this.deflectFlare.material.opacity - clampedDt * 6.5);

          this.skillLight.position.copy(shieldPos);
          this.skillLight.intensity = 7.0 * alpha + this.shieldHitPulse * 9.0;

          if (t >= this.nextBoltTime && p < 0.80) {
            this.nextBoltTime = t + 0.36;
            const slot = this.incomingBolts.find((b) => !b.active);
            if (slot) {
              slot.active = true;
              slot.deflected = false;
              slot.pos.set((Math.random() - 0.5) * 3.0, (Math.random() - 0.4) * 2.0, -20);
              slot.vel.set(-slot.pos.x * 1.45, -slot.pos.y * 1.45, 34);
              slot.mesh.position.copy(slot.pos);
              slot.mesh.rotation.set(0, 0, 0);
              slot.mesh.visible = true;
            }
          }

          this.incomingBolts.forEach((b) => {
            if (!b.active) return;
            b.pos.addScaledVector(b.vel, clampedDt);
            b.mesh.position.copy(b.pos);

            if (!b.deflected && b.pos.z >= -0.88) {
              b.deflected = true;
              this.deflectFlare.position.copy(b.pos);
              this.deflectFlare.material.opacity = 1.0;
              b.vel.set((Math.random() - 0.5) * 28, 7 + Math.random() * 16, -26);
              b.mesh.rotation.set(Math.random(), Math.random(), 0);
              this.shieldHitPulse = 1.0;
              this.shakeIntensity = Math.max(this.shakeIntensity, 0.26);
              this.fovOffset = -2.5;
              this.audio?.playShieldDeflect?.();
            }
            if (b.pos.z < -26 || b.pos.y > 20 || Math.abs(b.pos.x) > 20) {
              b.active = false;
              b.mesh.visible = false;
            }
          });
        }

        if (t >= this.skillDuration) {
          this.activeSkill = null;
          this.beamGroup.visible = false;
          this.crossGroup.visible = false;
          this.shieldGroup.visible = false;
          this.skillLight.intensity = 0;
        }
      }

      // Decay muzzle flash & muzzle shock ring
      if (this.muzzleFlash.material.opacity > 0.01) {
        this.muzzleFlash.material.opacity = Math.max(0, this.muzzleFlash.material.opacity - clampedDt * 10);
      }
      if (this.muzzleRing.material.opacity > 0.01) {
        this.muzzleRing.scale.addScalar(clampedDt * 8.5);
        this.muzzleRing.material.opacity = Math.max(0, this.muzzleRing.material.opacity - clampedDt * 6.5);
      }

      this.bullets.forEach((b) => {
        if (b.life <= 0) return;
        b.life -= clampedDt;
        b.mesh.position.addScaledVector(b.vel, clampedDt);
        if (b.life <= 0) b.mesh.visible = false;
      });

      this.casings.forEach((c) => {
        if (c.life <= 0) return;
        c.life -= clampedDt;
        c.vel.y -= 11.5 * clampedDt;
        c.mesh.position.addScaledVector(c.vel, clampedDt);
        c.mesh.rotation.x += clampedDt * 18;
        c.mesh.rotation.z += clampedDt * 14;
        if (c.life <= 0) c.mesh.visible = false;
      });

      this.thumbsPool.forEach((item) => {
        if (item.life <= 0) return;
        item.life -= clampedDt;
        item.sprite.position.addScaledVector(item.vel, clampedDt);
        const lr = Math.max(0, item.life / item.maxLife);
        item.sprite.scale.setScalar(item.baseScale * (0.65 + (1 - lr) * 0.7));
        item.sprite.material.opacity = Math.min(1, lr * 1.9);
        if (item.life <= 0) item.sprite.visible = false;
      });

      this.sixPool.forEach((item) => {
        if (item.life <= 0) return;
        item.life -= clampedDt;
        item.sprite.position.addScaledVector(item.vel, clampedDt);
        const lr = Math.max(0, item.life / item.maxLife);
        item.sprite.scale.setScalar(item.baseScale * (0.75 + (1 - lr) * 0.95));
        item.sprite.material.opacity = Math.min(1, lr * 2.0);
        if (item.life <= 0) item.sprite.visible = false;
      });
    }
  }

  window.SkillsVFXEngine = SkillsVFXEngine;
})();
