// 3D Ultraman Kaiju Boss Engine: 雷德王 (Red King) — 3s Countdown -> Meteor Landing -> Combat -> Final Blow -> Defeat!
(function () {
  function createRedKingSkinTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    // Iconic pale sandy-gold / bone-ivory Red King hide
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0.0, '#edd396');
    bg.addColorStop(0.45, '#dfc07c');
    bg.addColorStop(0.85, '#c29e58');
    bg.addColorStop(1.0, '#9e7d3f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Signature horizontal accordion-like kaiju armor folds & deep shadow creases!
    for (let y = 16; y < 512; y += 26) {
      // Deep shadow groove
      ctx.fillStyle = 'rgba(72, 48, 18, 0.45)';
      ctx.fillRect(0, y, 512, 7);
      // Raised lit ridge highlight
      ctx.fillStyle = 'rgba(255, 245, 210, 0.34)';
      ctx.fillRect(0, y + 7, 512, 6);
    }

    // Subtle rocky reptilian speckles & combat scuffs
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 1.5 + Math.random() * 4.5;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(95, 68, 28, 0.16)' : 'rgba(255, 244, 212, 0.14)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createDamageSpriteTexture(text, isCrit) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 192;
    const ctx = c.getContext('2d');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = `900 ${isCrit ? 104 : 92}px "Microsoft YaHei", "Impact", sans-serif`;

    ctx.lineWidth = 20;
    ctx.strokeStyle = '#09060d';
    ctx.strokeText(text, 256, 98);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffffff';
    ctx.strokeText(text, 256, 98);

    const g = ctx.createLinearGradient(0, 36, 0, 156);
    if (isCrit) {
      g.addColorStop(0, '#fff9c4');
      g.addColorStop(0.5, '#ff9818');
      g.addColorStop(1, '#ff1c24');
    } else {
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.55, '#ffe478');
      g.addColorStop(1, '#ff7b18');
    }
    ctx.fillStyle = g;
    ctx.fillText(text, 256, 98);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Sculpted 3D Red King Kaiju (~9.6m tall menacing Ultraman Skull Monster!)
  function createRedKingMesh() {
    const root = new THREE.Group();
    const skinTex = createRedKingSkinTexture();

    const skinMat = new THREE.MeshStandardMaterial({
      map: skinTex,
      roughness: 0.72,
      metalness: 0.08,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
    });
    const ridgeMat = new THREE.MeshStandardMaterial({
      color: 0xd9bb79,
      roughness: 0.65,
      metalness: 0.1,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x3b2a18,
      roughness: 0.8,
      metalness: 0.05,
    });
    const clawMat = new THREE.MeshStandardMaterial({
      color: 0xf4ecd8,
      roughness: 0.35,
      metalness: 0.12,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffee38 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x1a0400 });

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // 1) Massive Pear-Shaped Hulking Kaiju Torso + Iconic Stacked Accordion Rib Folds!
    const torsoProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(1.45, 0.35),
      new THREE.Vector2(2.25, 1.3),
      new THREE.Vector2(2.45, 2.4),
      new THREE.Vector2(2.15, 3.6),
      new THREE.Vector2(1.75, 4.7),
      new THREE.Vector2(1.38, 5.7),
      new THREE.Vector2(0.95, 6.6),
      new THREE.Vector2(0.68, 7.15),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 24), skinMat);
    torso.position.y = 2.0;
    torso.scale.set(1.08, 1.0, 0.94);
    bodyPivot.add(torso);

    // Stacked 3D Accordion Armor Ridges wrapping chest, belly & thick muscular neck!
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const y = 2.9 + t * 5.65;
      const r = t < 0.35 ? 2.15 + Math.sin(t * 4.5) * 0.28 : 2.35 - (t - 0.35) * 2.15;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.max(0.62, r), 0.22 - t * 0.06, 8, 22), ridgeMat);
      ring.rotation.x = Math.PI / 2 + (t > 0.6 ? 0.16 : 0.04);
      ring.position.set(0, y, t > 0.65 ? (t - 0.65) * 0.55 : 0);
      bodyPivot.add(ring);
    }

    // 2) Signature TINY Fierce Reptilian Head perched atop the huge muscular neck!
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 9.15, 0.42);
    bodyPivot.add(headGroup);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 14), skinMat);
    skull.scale.set(0.88, 0.85, 1.15);
    headGroup.add(skull);

    // Protruding fierce reptilian upper jaw & lower jaw
    const upperJaw = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.44, 0.95), ridgeMat);
    upperJaw.position.set(0, -0.02, 0.62);
    headGroup.add(upperJaw);

    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.88), skinMat);
    lowerJaw.position.set(0, -0.38, 0.55);
    lowerJaw.rotation.x = 0.22; // roaring open mouth!
    headGroup.add(lowerJaw);

    // Dark roaring mouth interior + sharp white fangs!
    const mouthCav = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.26, 0.72), darkMat);
    mouthCav.position.set(0, -0.22, 0.54);
    headGroup.add(mouthCav);
    for (let i = -2; i <= 2; i++) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 6), clawMat);
      fang.rotation.x = Math.PI;
      fang.position.set(i * 0.14, -0.22, 0.96 - Math.abs(i) * 0.06);
      headGroup.add(fang);
    }

    // Fierce glowing yellow reptilian eyes under heavy angry brow ridges
    [-1, 1].forEach((side) => {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.36), ridgeMat);
      brow.position.set(side * 0.38, 0.28, 0.45);
      brow.rotation.z = -side * 0.26;
      headGroup.add(brow);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), eyeMat);
      eye.position.set(side * 0.38, 0.14, 0.54);
      headGroup.add(eye);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), pupilMat);
      pupil.position.set(side * 0.39, 0.14, 0.65);
      headGroup.add(pupil);
    });

    // Iconic bumpy dorsal spine crests running down the back of head & spine
    for (let i = 0; i < 9; i++) {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.65, 6), ridgeMat);
      fin.position.set(0, 8.9 - i * 0.72, -0.52 - Math.sin((i / 8) * Math.PI) * 1.55);
      fin.rotation.x = -Math.PI * 0.42;
      bodyPivot.add(fin);
    }

    // 3) Enormous Hulking Boulder-Crushing Arms (animated during roar, stomp & flinch!)
    const leftArm = new THREE.Group();
    leftArm.position.set(-2.25, 6.75, 0.25);
    const rightArm = new THREE.Group();
    rightArm.position.set(2.25, 6.75, 0.25);
    bodyPivot.add(leftArm, rightArm);

    [
      { grp: leftArm, side: -1 },
      { grp: rightArm, side: 1 },
    ].forEach(({ grp, side }) => {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 12), ridgeMat);
      grp.add(shoulder);

      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.66, 2.2, 12), skinMat);
      upper.position.set(side * 0.45, -1.1, 0.35);
      upper.rotation.z = side * 0.32;
      upper.rotation.x = -0.35;
      grp.add(upper);

      const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.56, 2.0, 12), ridgeMat);
      fore.position.set(side * 0.72, -2.55, 1.15);
      fore.rotation.x = -0.78;
      fore.rotation.z = -side * 0.18;
      grp.add(fore);

      const fist = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), skinMat);
      fist.position.set(side * 0.65, -3.35, 1.85);
      grp.add(fist);

      // 3 Thick White Kaiju Claws
      [-0.24, 0, 0.24].forEach((cx) => {
        const cl = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 6), clawMat);
        cl.position.set(side * 0.65 + cx, -3.55, 2.38);
        cl.rotation.x = Math.PI * 0.45;
        grp.add(cl);
      });
    });

    // 4) Heavy Stomping Kaiju Legs & 3-Toed Clawed Feet
    [-1, 1].forEach((side) => {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.85, 2.2, 14), skinMat);
      thigh.position.set(side * 1.48, 2.35, 0.15);
      thigh.rotation.z = side * 0.12;
      bodyPivot.add(thigh);

      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.72, 1.8, 12), ridgeMat);
      shin.position.set(side * 1.62, 0.92, 0.12);
      bodyPivot.add(shin);

      const foot = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.52, 2.1), skinMat);
      foot.position.set(side * 1.62, 0.26, 0.55);
      bodyPivot.add(foot);

      [-0.42, 0, 0.42].forEach((tx) => {
        const toe = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, 6), clawMat);
        toe.position.set(side * 1.62 + tx, 0.22, 1.72);
        toe.rotation.x = Math.PI * 0.46;
        bodyPivot.add(toe);
      });
    });

    // 5) Massive Segmented Sweeping Kaiju Tail!
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 2.4, -1.7);
    bodyPivot.add(tailPivot);
    for (let i = 0; i < 8; i++) {
      const r = 1.25 * Math.pow(1 - i / 8.5, 0.88);
      const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), i % 2 === 0 ? skinMat : ridgeMat);
      seg.scale.set(0.95, 0.88, 1.35);
      seg.position.set(0, -i * 0.22, -i * 0.95);
      tailPivot.add(seg);
    }

    return {
      root,
      bodyPivot,
      headGroup,
      lowerJaw,
      leftArm,
      rightArm,
      tailPivot,
      hitMats: [skinMat, ridgeMat],
    };
  }

  class RedKingBossManager {
    constructor(audio, callbacks) {
      this.audio = audio;
      this.cb = callbacks || {};
      this.group = new THREE.Group();
      this.group.visible = false;

      // State: 'INACTIVE' | 'COUNTDOWN' | 'LANDING' | 'ACTIVE' | 'DYING' | 'DEFEATED'
      this.state = 'INACTIVE';
      this.timer = 0;
      this.lastCountdownNum = 4;

      this.maxHp = 1000;
      this.hp = 1000;
      this.finalHitWarned = false;
      this.hitFlash = 0;
      this.flinchTimer = 0;
      this.shakeIntensity = 0;

      // Build Sculpted Red King Fallback + Upgrade Seamlessly to Real Studio-Rigged Animated Boss GLB!
      this.kaiju = createRedKingMesh();
      this.kaiju.root.position.set(0, 0, -15.5);
      this.group.add(this.kaiju.root);

      this.glbMixer = null;
      this.glbActions = {};
      this.glbCurAnim = '';
      this.glbHitMats = [];
      this.glbAttackTimer = 2.8;
      this.glbLoaded = false;

      // Landing / Death Fiery Shockwave Rings & Impact Crater Glow
      this.shockRingMat = new THREE.MeshBasicMaterial({
        color: 0xff7b18,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.shockRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 3.8, 40), this.shockRingMat);
      this.shockRing.rotation.x = -Math.PI / 2;
      this.shockRing.position.set(0, 0.14, -15.5);
      this.group.add(this.shockRing);

      // Pooled Impact Explosion Orbs (for hit bursts + boss death chain explosions!)
      this.burstOrbs = [];
      for (let i = 0; i < 8; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xffb830 : 0xff3b18,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const orb = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 10), mat);
        orb.visible = false;
        this.group.add(orb);
        this.burstOrbs.push({ mesh: orb, mat, life: 0, maxLife: 0.65, maxScale: 4.5 });
      }

      // Pooled Floating 3D Damage Popups!
      this.dmgPopups = [];
      for (let i = 0; i < 6; i++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({ transparent: true, opacity: 0, depthWrite: false })
        );
        sp.visible = false;
        sp.renderOrder = 22;
        this.group.add(sp);
        this.dmgPopups.push({ sprite: sp, life: 0, maxLife: 1.0, velY: 3.4 });
      }

      this.deathExplodeTimer = 0;
      this._cacheUI();
    }

    ensureLoaded() {
      if (this.glbLoaded) return;
      this.glbLoaded = true;
      this._loadStudioBossGLB();
    }

    _loadStudioBossGLB() {
      const loader = window.PBRKit?.getGLTFLoader?.() || (THREE.GLTFLoader ? new THREE.GLTFLoader() : null);
      if (!loader) return;
      const skinTex = createRedKingSkinTexture();
      loader.load(
        'assets/models/Trex.glb',
        (gltf) => {
          const bossModel = gltf.scene;
          bossModel.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(bossModel);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          // Scale studio T-Rex Kaiju to towering ~9.4m height, seated cleanly on y = 0 facing +Z toward player!
          const scale = size.y > 0.01 ? 9.4 / size.y : 2.1;
          bossModel.scale.setScalar(scale);
          bossModel.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

          bossModel.traverse((obj) => {
            if (obj.isMesh && obj.material) {
              obj.frustumCulled = false;
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              const nextMats = mats.map((m) => {
                const mat = m.clone();
                const nm = (mat.name || '').toLowerCase();
                // Reskin Quaternius T-Rex into iconic Red King (雷德王) golden-ochre armored kaiju hide!
                if (nm.includes('lightyellow')) {
                  mat.color.setHex(0xf4d06b);
                  mat.map = skinTex;
                  mat.roughness = 0.56;
                  mat.metalness = 0.16;
                } else if (nm.includes('lightgreen')) {
                  mat.color.setHex(0xdca03a);
                  mat.map = skinTex;
                  mat.roughness = 0.58;
                  mat.metalness = 0.18;
                } else if (nm.includes('green')) {
                  mat.color.setHex(0x9b5a1e);
                  mat.roughness = 0.62;
                  mat.metalness = 0.14;
                } else if (nm.includes('red')) {
                  mat.color.setHex(0xff3818);
                  mat.emissive = new THREE.Color(0xd82008);
                  mat.emissiveIntensity = 0.85;
                  mat.roughness = 0.35;
                } else if (nm.includes('black')) {
                  mat.color.setHex(0x181316);
                  mat.roughness = 0.25;
                  mat.metalness = 0.25;
                }
                if (mat.envMapIntensity !== undefined) mat.envMapIntensity = 1.3;
                this.glbHitMats.push(mat);
                return mat;
              });
              obj.material = Array.isArray(obj.material) ? nextMats : nextMats[0];
            }
          });

          // Hide procedural fallback body parts cleanly while keeping root/bodyPivot transform hierarchy!
          this.kaiju.bodyPivot.children.forEach((ch) => (ch.visible = false));
          this.kaiju.bodyPivot.add(bossModel);
          this.kaiju.hitMats = this.glbHitMats;

          this.glbMixer = new THREE.AnimationMixer(bossModel);
          (gltf.animations || []).forEach((clip) => {
            const act = this.glbMixer.clipAction(clip);
            this.glbActions[clip.name] = act;
            const shortName = clip.name.includes('|') ? clip.name.split('|').pop() : clip.name;
            this.glbActions[shortName] = act;
          });
          // Map standard Boss animation aliases cleanly to TRex clips
          if (this.glbActions['TRex_Idle']) this.glbActions['Idle'] = this.glbActions['TRex_Idle'];
          if (this.glbActions['TRex_Jump']) this.glbActions['Jump'] = this.glbActions['TRex_Jump'];
          if (this.glbActions['TRex_Attack']) this.glbActions['Punch'] = this.glbActions['TRex_Attack'];
          if (this.glbActions['TRex_Death']) this.glbActions['Death'] = this.glbActions['TRex_Death'];
          this._playBossAnim('Idle', true);
        },
        undefined,
        () => {}
      );
    }

    _playBossAnim(name, loop = true) {
      if (!this.glbActions[name]) return;
      if (this.glbCurAnim === name && loop) return;
      const prev = this.glbActions[this.glbCurAnim];
      const next = this.glbActions[name];
      next.reset();
      next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      next.clampWhenFinished = !loop;
      next.play();
      if (prev && prev !== next) prev.crossFadeTo(next, 0.25, true);
      this.glbCurAnim = name;
    }

    _cacheUI() {
      this.ui = {
        hud: document.getElementById('boss-hud'),
        hpFill: document.getElementById('boss-hp-fill'),
        hpTrail: document.getElementById('boss-hp-trail'),
        hpText: document.getElementById('boss-hp-text'),
        banner: document.getElementById('boss-banner'),
        bannerMain: document.getElementById('boss-banner-main'),
        bannerSub: document.getElementById('boss-banner-sub'),
        finalAlert: document.getElementById('boss-final-alert'),
      };
    }

    startEncounter() {
      this.state = 'COUNTDOWN';
      this.timer = 0;
      this.lastCountdownNum = 4;
      this.hp = this.maxHp;
      this.finalHitWarned = false;
      this.hitFlash = 0;
      this.flinchTimer = 0;
      this.shakeIntensity = 0;

      this.group.visible = true;
      this.kaiju.root.visible = false;
      this.kaiju.root.position.set(0, 48, -15.5);
      this.kaiju.root.rotation.set(0, 0, 0);
      this.kaiju.root.scale.setScalar(1);
      this.kaiju.bodyPivot.rotation.set(0, 0, 0);
      this.kaiju.hitMats.forEach((m) => {
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      });
      this.shockRingMat.opacity = 0;

      if (this.ui.hud) this.ui.hud.classList.add('hidden');
      if (this.ui.finalAlert) this.ui.finalAlert.classList.add('hidden');
      this._updateHpUI();
      this._showBanner('⚠️ 警告 · 雷德王还有 3 秒降临地球！', '做好战斗准备 · 准备用你的手势大招迎击！', 'warning');
    }

    stopEncounter() {
      this.state = 'INACTIVE';
      this.group.visible = false;
      this.shakeIntensity = 0;
      if (this.ui.hud) this.ui.hud.classList.add('hidden');
      if (this.ui.banner) this.ui.banner.classList.add('hidden');
      if (this.ui.finalAlert) this.ui.finalAlert.classList.add('hidden');
    }

    isBossTargetable() {
      return this.state === 'ACTIVE';
    }

    _showBanner(mainText, subText, styleClass = 'warning') {
      if (!this.ui.banner) return;
      this.ui.bannerMain.textContent = mainText;
      this.ui.bannerSub.textContent = subText || '';
      this.ui.banner.className = `boss-banner ${styleClass}`;
    }

    _hideBanner() {
      if (this.ui.banner) this.ui.banner.classList.add('hidden');
    }

    _updateHpUI() {
      if (!this.ui.hpFill) return;
      const pct = Math.max(0, Math.min(100, (this.hp / this.maxHp) * 100));
      this.ui.hpFill.style.width = `${pct.toFixed(1)}%`;
      if (this.ui.hpTrail) this.ui.hpTrail.style.width = `${pct.toFixed(1)}%`;
      if (this.ui.hpText) this.ui.hpText.textContent = `${Math.ceil(this.hp)} / ${this.maxHp}`;
    }

    _spawnBurst(pos, maxScale = 4.2, colorHex = 0xff7b18) {
      const slot = this.burstOrbs.find((b) => b.life <= 0) || this.burstOrbs[0];
      slot.mesh.position.copy(pos);
      slot.mesh.scale.setScalar(0.35);
      slot.mesh.visible = true;
      slot.mat.color.setHex(colorHex);
      slot.mat.opacity = 0.95;
      slot.maxScale = maxScale;
      slot.maxLife = 0.55;
      slot.life = slot.maxLife;
    }

    _spawnDamagePopup(dmg, isCrit) {
      const slot = this.dmgPopups.find((p) => p.life <= 0) || this.dmgPopups[0];
      if (slot.sprite.material.map) slot.sprite.material.map.dispose();
      slot.sprite.material.map = createDamageSpriteTexture(isCrit ? `-${dmg} 暴击!` : `-${dmg}`, isCrit);
      slot.sprite.material.needsUpdate = true;
      slot.sprite.material.opacity = 1;
      slot.sprite.position.set(
        (Math.random() - 0.5) * 4.2,
        5.8 + Math.random() * 2.2,
        -13.2
      );
      slot.sprite.scale.set(isCrit ? 6.4 : 5.0, isCrit ? 2.4 : 1.9, 1);
      slot.sprite.visible = true;
      slot.life = slot.maxLife;
    }

    // Called whenever the player fires ANY gesture skill or KangKang ultimate inside the Red King world!
    onPlayerAttack(skillId) {
      if (this.state !== 'ACTIVE') return;

      // Balanced so ~8-9 gestures defeat Red King cleanly!
      const dmgTable = {
        kangkang:   240,
        elbow:      155,
        kamehameha: 150,
        spiritbomb: 150,
        six_double: 140,
        tiga:       130,
        crossx:     120,
        repulsor:   120,
        gun:        115,
        thumbsup:   115,
        thumbsdown: 115,
        six:        115,
        namaste:    115,
        heart:      115,
        spider:     115,
        ok:         115,
        peace:      115,
        shush:      115,
        shield:     110,
      };
      const baseDmg = dmgTable[skillId] || 115;
      const isCrit = baseDmg >= 145;
      const isFinalBlow = this.hp <= 155 || this.hp - baseDmg <= 0;

      // Sync impact delay slightly with skill charge/flight time so the hit feels super juicy!
      const delayMs =
        skillId === 'kangkang'
          ? 1450
          : skillId === 'elbow'
          ? 2200
          : skillId === 'spiritbomb'
          ? 1500
          : skillId === 'kamehameha'
          ? 850
          : skillId === 'tiga'
          ? 620
          : 260;

      setTimeout(() => {
        if (this.state !== 'ACTIVE') return;
        this.hp = Math.max(0, this.hp - baseDmg);
        this.hitFlash = 1.0;
        this.flinchTimer = 0.42;
        this.shakeIntensity = Math.max(this.shakeIntensity, isCrit ? 0.85 : 0.45);
        this._updateHpUI();

        const hitPos = new THREE.Vector3(
          (Math.random() - 0.5) * 2.4,
          4.8 + Math.random() * 2.4,
          -13.8
        );
        this._spawnBurst(hitPos, isCrit ? 5.6 : 3.8, isCrit ? 0xff4518 : 0xffaa28);
        this._spawnDamagePopup(baseDmg, isCrit || isFinalBlow);
        this.audio?.playBossHit?.(isCrit);

        if (this.hp <= 0) {
          // BOSS DEFEATED!!
          this.state = 'DYING';
          this.timer = 0;
          this.deathExplodeTimer = 0;
          this._playBossAnim('Death', false);
          if (this.ui.finalAlert) this.ui.finalAlert.classList.add('hidden');
          this._showBanner('💥 终结一击命中 · 雷德王崩溃爆炸！', '地球守护成功！', 'victory');
          this.audio?.playBossDefeat?.();
        } else if (this.hp <= 155 && !this.finalHitWarned) {
          // FINAL BLOW PROMPT! ("到最后一击的时候提示一下")
          this.finalHitWarned = true;
          if (this.ui.finalAlert) {
            this.ui.finalAlert.classList.remove('hidden');
          }
          this.audio?.playFinalHitAlert?.();
          this.cb.onFinalHitWarning?.();
        }
      }, delayMs);
    }

    update(dt, elapsed) {
      if (this.state === 'INACTIVE') return;
      const cdt = Math.min(dt, 0.05);
      this.timer += cdt;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - cdt * 1.6);
      if (this.glbMixer) this.glbMixer.update(cdt);

      // Update pooled impact explosion orbs
      this.burstOrbs.forEach((b) => {
        if (b.life <= 0) return;
        b.life -= cdt;
        const p = 1 - Math.max(0, b.life / b.maxLife);
        b.mesh.scale.setScalar(0.4 + Math.pow(p, 0.55) * b.maxScale);
        b.mat.opacity = (1 - p) * 0.92;
        if (b.life <= 0) b.mesh.visible = false;
      });

      // Update floating damage popups
      this.dmgPopups.forEach((p) => {
        if (p.life <= 0) return;
        p.life -= cdt;
        p.sprite.position.y += p.velY * cdt;
        const lr = Math.max(0, p.life / p.maxLife);
        p.sprite.material.opacity = Math.min(1, lr * 2.2);
        if (p.life <= 0) p.sprite.visible = false;
      });

      // Shockwave ring decay
      if (this.shockRingMat.opacity > 0.01) {
        this.shockRing.scale.addScalar(cdt * 11.5);
        this.shockRingMat.opacity = Math.max(0, this.shockRingMat.opacity - cdt * 1.15);
      }

      // ================= STATE 1: 3-SECOND COUNTDOWN =================
      if (this.state === 'COUNTDOWN') {
        const remain = Math.ceil(3.0 - this.timer);
        if (remain !== this.lastCountdownNum && remain >= 1 && remain <= 3) {
          this.lastCountdownNum = remain;
          this._showBanner(
            `⚠️ 警告 · 雷德王还有 ${remain}s 降临地球！`,
            '检测到超高能怪兽坠落轨迹 · 准备迎战！',
            'warning'
          );
          this.audio?.playCountdownBeep?.(remain === 1);
          this.shakeIntensity = 0.25 + (3 - remain) * 0.14;
        }
        if (this.timer >= 3.0) {
          this.state = 'LANDING';
          this.timer = 0;
          this.kaiju.root.visible = true;
          this.kaiju.root.position.set(0, 44, -15.5);
          this._showBanner('🦖 骷髅怪兽 · 雷德王降临！！', '用你的手势大招（约 8~9 招）击败它！', 'danger');
          this.audio?.playOrbDrop?.();
        }
        return;
      }

      // ================= STATE 2: METEOR CRASH LANDING =================
      if (this.state === 'LANDING') {
        const p = Math.min(1, this.timer / 0.62);
        const ease = p * p;
        this.kaiju.root.position.y = 44 * (1 - ease);
        if (p >= 1) {
          this.state = 'ACTIVE';
          this.timer = 0;
          this.kaiju.root.position.y = 0;
          this.shakeIntensity = 1.45;
          this.shockRing.scale.setScalar(0.8);
          this.shockRingMat.opacity = 0.96;
          this._spawnBurst(new THREE.Vector3(0, 1.5, -15.5), 9.5, 0xff6a18);
          this.audio?.playRedKingRoar?.();
          this._playBossAnim('Jump', false);
          setTimeout(() => { if (this.state === 'ACTIVE') this._playBossAnim('Idle', true); }, 900);
          if (this.ui.hud) this.ui.hud.classList.remove('hidden');
          setTimeout(() => {
            if (this.state === 'ACTIVE') this._hideBanner();
          }, 2200);
        }
        return;
      }

      // ================= STATE 3: ACTIVE KAIJU COMBAT =================
      if (this.state === 'ACTIVE') {
        const isLowHp = this.hp <= 155;
        if (this.glbMixer) {
          this.glbAttackTimer -= cdt;
          if (this.glbAttackTimer <= 0) {
            this.glbAttackTimer = 3.2 + Math.random() * 2.0;
            this._playBossAnim(Math.random() > 0.45 ? 'Punch' : 'Jump', false);
            setTimeout(() => { if (this.state === 'ACTIVE') this._playBossAnim('Idle', true); }, 1100);
          }
        }
        const breathe = Math.sin(elapsed * (isLowHp ? 6.5 : 2.6));
        this.kaiju.bodyPivot.position.y = Math.abs(breathe) * 0.16;
        this.kaiju.tailPivot.rotation.y = Math.sin(elapsed * 2.1) * 0.32;
        this.kaiju.headGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.16;
        this.kaiju.lowerJaw.rotation.x = 0.18 + Math.abs(Math.sin(elapsed * 3.2)) * 0.24;

        // Menacing arm pounding / low-HP staggered hunch!
        const armPound = Math.sin(elapsed * 2.8) * 0.28;
        this.kaiju.leftArm.rotation.x = -0.25 + armPound;
        this.kaiju.rightArm.rotation.x = -0.25 - armPound;

        // Hit flinch + blinding emissive hit flash!
        if (this.flinchTimer > 0) {
          this.flinchTimer = Math.max(0, this.flinchTimer - cdt);
          const f = Math.sin((this.flinchTimer / 0.42) * Math.PI);
          this.kaiju.bodyPivot.rotation.x = -f * 0.24;
          this.kaiju.bodyPivot.position.z = -f * 0.9;
        } else {
          this.kaiju.bodyPivot.rotation.x = isLowHp ? 0.14 + Math.sin(elapsed * 8) * 0.04 : 0;
          this.kaiju.bodyPivot.position.z = 0;
        }

        if (this.hitFlash > 0) {
          this.hitFlash = Math.max(0, this.hitFlash - cdt * 3.8);
          this.kaiju.hitMats.forEach((m) => {
            m.emissive.setHex(0xff5518);
            m.emissiveIntensity = this.hitFlash * 2.2;
          });
        } else if (isLowHp) {
          const pulse = 0.25 + Math.sin(elapsed * 10) * 0.22;
          this.kaiju.hitMats.forEach((m) => {
            m.emissive.setHex(0xff2208);
            m.emissiveIntensity = pulse;
          });
        } else {
          this.kaiju.hitMats.forEach((m) => {
            m.emissiveIntensity = 0;
          });
        }
        return;
      }

      // ================= STATE 4: CHAIN-EXPLOSION DEFEAT =================
      if (this.state === 'DYING') {
        const dp = Math.min(1, this.timer / 2.3);
        this.kaiju.bodyPivot.rotation.x = -dp * 1.15;
        this.kaiju.bodyPivot.rotation.z = Math.sin(elapsed * 28) * 0.12 * (1 - dp);
        this.kaiju.root.position.y = -dp * 2.4;

        this.kaiju.hitMats.forEach((m) => {
          m.emissive.setHex(0xff8818);
          m.emissiveIntensity = 0.8 + Math.sin(elapsed * 26) * 0.6;
        });

        this.deathExplodeTimer -= cdt;
        if (this.deathExplodeTimer <= 0 && dp < 0.88) {
          this.deathExplodeTimer = 0.26;
          this._spawnBurst(
            new THREE.Vector3((Math.random() - 0.5) * 4.5, 2.0 + Math.random() * 6.0, -14.5 + (Math.random() - 0.5) * 2.0),
            6.5,
            Math.random() > 0.4 ? 0xff7b18 : 0xffe066
          );
          this.shakeIntensity = 0.72;
        }

        if (dp >= 1) {
          this.state = 'DEFEATED';
          this.kaiju.root.visible = false;
          this.shockRing.scale.setScalar(1.2);
          this.shockRingMat.opacity = 1.0;
          this._spawnBurst(new THREE.Vector3(0, 3.2, -15.5), 14.0, 0xffe480);
          this.shakeIntensity = 1.5;
          if (this.ui.hud) this.ui.hud.classList.add('hidden');
          this._showBanner(
            '🏆 雷德王已被打败 · 地球守护成功！',
            '🌀 现在空中画圈（或鼠标左键画圈 / 按 O）开启任意门切换下一个世界吧！',
            'victory'
          );
          this.cb.onBossDefeated?.();
        }
      }
    }
  }

  window.RedKingBossManager = RedKingBossManager;
})();
