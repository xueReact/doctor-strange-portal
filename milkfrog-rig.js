// AAA Sculpted & Articulated Playable 3D Milk-Frog (奶蛙) Character Rig
// Exact 3-view orthographic proportions, Pixar clay shading, blinking eyes, contact shadow,
// waddling walk cycle, live webcam arm mirroring & full 14-skill gesture choreography!
(function () {
  function sampleSlices(slices, t) {
    const n = slices.length - 1;
    const clamped = Math.max(0, Math.min(1, t));
    let seg = 0;
    for (let i = 0; i < n; i++) {
      if (clamped >= slices[i].t && clamped <= slices[i + 1].t) {
        seg = i;
        break;
      }
    }
    const p0 = slices[Math.max(0, seg - 1)];
    const p1 = slices[seg];
    const p2 = slices[Math.min(n, seg + 1)];
    const p3 = slices[Math.min(n, seg + 2)];
    const span = Math.max(1e-5, p2.t - p1.t);
    const u = (clamped - p1.t) / span;
    const u2 = u * u;
    const u3 = u2 * u;
    function cr(v0, v1, v2, v3) {
      return 0.5 * (
        2 * v1 +
        (-v0 + v2) * u +
        (2 * v0 - 5 * v1 + 4 * v2 - v3) * u2 +
        (-v0 + 3 * v1 - 3 * v2 + v3) * u3
      );
    }
    return {
      y: cr(p0.y, p1.y, p2.y, p3.y),
      rx: Math.max(0, cr(p0.rx, p1.rx, p2.rx, p3.rx)),
      zF: cr(p0.zF, p1.zF, p2.zF, p3.zF),
      zB: cr(p0.zB, p1.zB, p2.zB, p3.zB),
    };
  }

  function createContactShadowTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    g.addColorStop(0.0, 'rgba(0, 0, 0, 0.62)');
    g.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function createFrogMandalaTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const mid = 128;
    ctx.strokeStyle = '#ffcf54';
    ctx.shadowColor = '#ff7b00';
    ctx.shadowBlur = 14;
    [110, 96, 68, 40].forEach((r, i) => {
      ctx.lineWidth = i % 2 === 0 ? 4 : 2;
      ctx.beginPath();
      ctx.arc(mid, mid, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    for (let k = 0; k < 2; k++) {
      ctx.save();
      ctx.translate(mid, mid);
      ctx.rotate((k * Math.PI) / 4);
      ctx.lineWidth = 3;
      ctx.strokeRect(-68, -68, 136, 136);
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createArticulatedMilkFrog() {
    const root = new THREE.Group();
    // Inner model group rotated 180° around Y so frog's face (+Z in model space) faces forward (-Z in Three.js world space)!
    const model = new THREE.Group();
    model.rotation.y = Math.PI;
    root.add(model);

    // 1) Exact 3-View Turnaround Body Loft (48x48)
    const BODY_SLICES = [
      { t: 0.00, y: 0.45, rx: 0.00, zF:  0.04, zB:  0.04 },
      { t: 0.05, y: 0.47, rx: 0.25, zF:  0.22, zB: -0.14 },
      { t: 0.14, y: 0.56, rx: 0.44, zF:  0.37, zB: -0.27 },
      { t: 0.28, y: 0.74, rx: 0.52, zF:  0.47, zB: -0.34 },
      { t: 0.42, y: 0.94, rx: 0.53, zF:  0.48, zB: -0.34 },
      { t: 0.56, y: 1.16, rx: 0.47, zF:  0.40, zB: -0.32 },
      { t: 0.68, y: 1.35, rx: 0.37, zF:  0.27, zB: -0.27 },
      { t: 0.78, y: 1.50, rx: 0.27, zF:  0.19, zB: -0.21 },
      { t: 0.87, y: 1.65, rx: 0.22, zF:  0.23, zB: -0.17 },
      { t: 0.93, y: 1.76, rx: 0.19, zF:  0.20, zB: -0.14 },
      { t: 0.98, y: 1.86, rx: 0.12, zF:  0.11, zB: -0.07 },
      { t: 1.00, y: 1.90, rx: 0.00, zF:  0.02, zB:  0.02 },
    ];

    const segU = 48, segV = 48;
    const positions = [], uvs = [], indices = [];
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      const s = sampleSlices(BODY_SLICES, v);
      const zMid = (s.zF + s.zB) * 0.5;
      const rz = Math.max(0, (s.zF - s.zB) * 0.5);
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const phi = (u - 0.5) * Math.PI * 2;
        positions.push(s.rx * Math.sin(phi), s.y, zMid + rz * Math.cos(phi));
        uvs.push(u, v);
      }
    }
    const row = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * row + iu, b = a + 1, c = a + row, d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
    const bodyGeo = new THREE.BufferGeometry();
    bodyGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    bodyGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    bodyGeo.setIndex(indices);
    bodyGeo.computeVertexNormals();

    // 2) AAA Pixar Matte-Clay UV Texture with Subtle Micro-Grain & Crisp Pale Ivory Belly Patch!
    const bodyCanvas = document.createElement('canvas');
    bodyCanvas.width = 512;
    bodyCanvas.height = 512;
    const bctx = bodyCanvas.getContext('2d');
    const bg = bctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0.0, '#ffec6e');
    bg.addColorStop(0.32, '#ffd93e');
    bg.addColorStop(0.70, '#ffbe26');
    bg.addColorStop(1.0, '#e89b16');
    bctx.fillStyle = bg;
    bctx.fillRect(0, 0, 512, 512);

    // Subtle soft velvet clay stippling
    for (let i = 0; i < 1800; i++) {
      bctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,220,0.035)' : 'rgba(180,110,10,0.035)';
      bctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }

    // Large crisp ivory-cream belly patch matching 3-view turnaround
    bctx.save();
    bctx.translate(256, 314);
    bctx.scale(1.18, 1.02);
    const bellyGrad = bctx.createLinearGradient(0, -108, 0, 108);
    bellyGrad.addColorStop(0.0, '#fdf5e4');
    bellyGrad.addColorStop(0.58, '#f6e5c6');
    bellyGrad.addColorStop(1.0, '#dfc190');
    bctx.fillStyle = bellyGrad;
    bctx.shadowColor = 'rgba(255, 212, 64, 0.72)';
    bctx.shadowBlur = 10;
    bctx.beginPath();
    bctx.arc(0, 0, 104, 0, Math.PI * 2);
    bctx.fill();
    bctx.restore();

    const bodyTex = new THREE.CanvasTexture(bodyCanvas);
    bodyTex.encoding = THREE.sRGBEncoding;

    // Smooth Yellow -> Olive-Brown Gradient Limb Texture
    const limbCanvas = document.createElement('canvas');
    limbCanvas.width = 64;
    limbCanvas.height = 256;
    const lctx = limbCanvas.getContext('2d');
    const lg = lctx.createLinearGradient(0, 0, 0, 256);
    lg.addColorStop(0.0, '#ffd63e');
    lg.addColorStop(0.62, '#f7ba24');
    lg.addColorStop(0.80, '#a88128');
    lg.addColorStop(0.92, '#534923');
    lg.addColorStop(1.0, '#3e361a');
    lctx.fillStyle = lg;
    lctx.fillRect(0, 0, 64, 256);
    const limbTex = new THREE.CanvasTexture(limbCanvas);
    limbTex.encoding = THREE.sRGBEncoding;

    const bodyMat = new THREE.MeshStandardMaterial({
      map: bodyTex,
      roughness: 0.56,
      metalness: 0.02,
      emissive: new THREE.Color(0x523905),
      emissiveIntensity: 0.28,
      envMapIntensity: 1.1,
    });
    const limbMat = new THREE.MeshStandardMaterial({
      map: limbTex,
      roughness: 0.56,
      metalness: 0.02,
      emissive: new THREE.Color(0x4a3306),
      emissiveIntensity: 0.25,
      envMapIntensity: 1.1,
    });
    const shoulderMat = new THREE.MeshStandardMaterial({
      color: 0xffd63e,
      roughness: 0.56,
      metalness: 0.02,
      emissive: new THREE.Color(0x4a3306),
      emissiveIntensity: 0.25,
    });
    const oliveMat = new THREE.MeshStandardMaterial({
      color: 0x453d1e,
      roughness: 0.62,
      metalness: 0.04,
      emissive: new THREE.Color(0x1a1609),
      emissiveIntensity: 0.22,
    });
    const eyeGreenMat = new THREE.MeshStandardMaterial({
      color: 0x76cc64,
      roughness: 0.16,
      metalness: 0.05,
      emissive: new THREE.Color(0x26541e),
      emissiveIntensity: 0.38,
    });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x060809, roughness: 0.08, metalness: 0.12 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const mouthMat = new THREE.MeshBasicMaterial({ color: 0x4a3818 });

    // Torso Pivot (centered at hip y=0.55 so leaning looks natural!)
    const torsoPivot = new THREE.Group();
    torsoPivot.position.y = 0.55;
    model.add(torsoPivot);

    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.position.y = -0.55;
    torsoPivot.add(bodyMesh);

    // Eyes with blinking scale animation!
    const eyes = [];
    [-1, 1].forEach((side) => {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.118, 1.74 - 0.55, 0.152);
      eyeGroup.rotation.y = side * 0.38;

      const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 14), eyeGreenMat);
      eyeball.scale.set(0.95, 1.05, 0.72);
      eyeGroup.add(eyeball);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.041, 14, 12), pupilMat);
      pupil.position.set(0, 0, 0.036);
      pupil.scale.set(1.0, 1.0, 0.6);
      eyeGroup.add(pupil);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), whiteMat);
      glint.position.set(-0.015 * side, 0.018, 0.062);
      eyeGroup.add(glint);

      torsoPivot.add(eyeGroup);
      eyes.push(eyeGroup);
    });

    // Subtle flat smile line cleanly on snout surface
    const mouthCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.072, 1.644 - 0.55, 0.223),
      new THREE.Vector3(0.0, 1.635 - 0.55, 0.240),
      new THREE.Vector3(0.072, 1.644 - 0.55, 0.223),
    ]);
    torsoPivot.add(new THREE.Mesh(new THREE.TubeGeometry(mouthCurve, 12, 0.008, 6, false), mouthMat));

    // Articulated Left & Right Arm Pivots (pivoting from shoulder joints!)
    function buildArm(side) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.34, 1.32 - 0.55, 0.02);

      // Shoulder cap
      pivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.136, 12, 10), shoulderMat));

      // Local curve from shoulder (0,0,0) hanging down along side contour
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.22, -0.22, 0.01),
        new THREE.Vector3(side * 0.27, -0.48, 0.04),
        new THREE.Vector3(side * 0.21, -0.71, 0.07),
      ]);
      const tSegs = 20, rSegs = 14;
      const aPos = [], aUvs = [], aIdx = [];
      const frames = armCurve.computeFrenetFrames(tSegs, false);
      for (let i = 0; i <= tSegs; i++) {
        const u = i / tSegs;
        const pt = armCurve.getPointAt(u);
        const rad = 0.135 * (1 - u * 0.36) + Math.sin(u * Math.PI) * 0.018;
        const N = frames.normals[i], B = frames.binormals[i];
        for (let j = 0; j <= rSegs; j++) {
          const ang = (j / rSegs) * Math.PI * 2;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          aPos.push(
            pt.x + rad * (ca * N.x + sa * B.x),
            pt.y + rad * (ca * N.y + sa * B.y),
            pt.z + rad * (ca * N.z + sa * B.z)
          );
          aUvs.push(j / rSegs, 1 - u);
        }
      }
      const aRow = rSegs + 1;
      for (let i = 0; i < tSegs; i++) {
        for (let j = 0; j < rSegs; j++) {
          const a = i * aRow + j, b = a + 1, c = a + aRow, d = c + 1;
          aIdx.push(a, b, d, a, d, c);
        }
      }
      const armGeo = new THREE.BufferGeometry();
      armGeo.setAttribute('position', new THREE.Float32BufferAttribute(aPos, 3));
      armGeo.setAttribute('uv', new THREE.Float32BufferAttribute(aUvs, 2));
      armGeo.setIndex(aIdx);
      armGeo.computeVertexNormals();
      pivot.add(new THREE.Mesh(armGeo, limbMat));

      // Olive-brown 4-fingered hand
      const handGroup = new THREE.Group();
      handGroup.position.set(side * 0.20, -0.74, 0.075);
      handGroup.rotation.set(0.06, 0, -side * 0.24);
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), oliveMat);
      palm.scale.set(0.92, 1.15, 0.72);
      handGroup.add(palm);

      const fingers = [
        { x: -side * 0.048, y: -0.045, z: 0.032, rz: side * 0.35, len: 0.068 },
        { x: -side * 0.018, y: -0.078, z: 0.022, rz: side * 0.14, len: 0.078 },
        { x:  side * 0.018, y: -0.076, z: 0.002, rz: side * 0.04, len: 0.074 },
        { x:  side * 0.046, y: -0.062, z: -0.018, rz: -side * 0.08, len: 0.062 },
      ];
      fingers.forEach((f) => {
        const fg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.021, f.len, 8), oliveMat);
        fg.position.set(f.x, f.y, f.z);
        fg.rotation.z = f.rz;
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 8), oliveMat);
        tip.position.set(f.x - Math.sin(f.rz) * f.len * 0.48, f.y - Math.cos(f.rz) * f.len * 0.48, f.z);
        handGroup.add(fg, tip);
      });

      // Glowing hand magic orb for 3rd-person skill casting!
      const glowMat = new THREE.MeshBasicMaterial({
        color: 0xffaa28,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const handGlow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), glowMat);
      handGlow.position.set(0, -0.06, 0.05);
      handGroup.add(handGlow);

      pivot.add(handGroup);
      torsoPivot.add(pivot);
      return { pivot, handGroup, glowMat };
    }

    // Note: because `model` is rotated 180° around Y, local +X is the frog's LEFT side (player's LEFT in 3rd-person!),
    // and local -X is the frog's RIGHT side (player's RIGHT in 3rd-person!)!
    const leftArm = buildArm(1);
    const rightArm = buildArm(-1);

    // Spinning Eldritch Mandala attached to frog's left hand when opening portal!
    const mandalaMat = new THREE.MeshBasicMaterial({
      map: createFrogMandalaTexture(),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mandalaMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), mandalaMat);
    mandalaMesh.position.set(0.06, -0.1, 0.16);
    leftArm.handGroup.add(mandalaMesh);

    // Articulated Left & Right Leg Pivots (waddle walk cycle!)
    function buildLeg(side) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.24, 0.56, 0.02);

      const legSegs = 14, legRadSegs = 14;
      const lPos = [], lUvs = [], lIdx = [];
      for (let i = 0; i <= legSegs; i++) {
        const u = i / legSegs;
        const ly = -u * 0.51;
        const lx = side * (u * 0.055);
        const lz = -Math.sin(u * Math.PI) * 0.02;
        const rad = 0.175 * Math.pow(1 - u, 0.85) + 0.042;
        for (let j = 0; j <= legRadSegs; j++) {
          const ang = (j / legRadSegs) * Math.PI * 2;
          lPos.push(lx + Math.cos(ang) * rad, ly, lz + Math.sin(ang) * rad * 1.05);
          lUvs.push(j / legRadSegs, 1 - u * 0.92);
        }
      }
      const lRow = legRadSegs + 1;
      for (let i = 0; i < legSegs; i++) {
        for (let j = 0; j < legRadSegs; j++) {
          const a = i * lRow + j, b = a + 1, c = a + lRow, d = c + 1;
          lIdx.push(a, b, d, a, d, c);
        }
      }
      const legGeo = new THREE.BufferGeometry();
      legGeo.setAttribute('position', new THREE.Float32BufferAttribute(lPos, 3));
      legGeo.setAttribute('uv', new THREE.Float32BufferAttribute(lUvs, 2));
      legGeo.setIndex(lIdx);
      legGeo.computeVertexNormals();
      pivot.add(new THREE.Mesh(legGeo, limbMat));

      const footGroup = new THREE.Group();
      footGroup.position.set(side * 0.055, -0.525, 0.09);
      footGroup.rotation.y = side * 0.12;
      const footPad = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), oliveMat);
      footPad.scale.set(0.88, 0.34, 1.65);
      footGroup.add(footPad);
      [-0.045, 0.0, 0.045].forEach((tx, idx) => {
        const toe = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), oliveMat);
        toe.scale.set(0.85, 0.65, 1.5);
        toe.position.set(tx, -0.006, 0.135 + (idx === 1 ? 0.022 : 0));
        footGroup.add(toe);
      });
      pivot.add(footGroup);
      model.add(pivot);
      return pivot;
    }

    const leftLeg = buildLeg(1);
    const rightLeg = buildLeg(-1);

    // Soft grounded contact shadow beneath the frog's feet
    const shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 1.55),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.02;
    root.add(shadowDisc);

    return {
      root,
      model,
      torsoPivot,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      eyes,
      mandalaMesh,
      mandalaMat,
    };
  }

  class PlayableMilkFrogRig {
    constructor() {
      const rig = createArticulatedMilkFrog();
      this.group = rig.root;
      this.rig = rig;
      this.group.visible = false;

      this.walkPhase = 0;
      this.blinkTimer = 2.6;
      this.activeSkill = null;
      this.skillTimer = 0;
      this.skillElapsed = 0;
      this.kangkangTimer = 0;
      this.latestWebcamHands = [];
      this.lastWebcamTime = 0;

      // Smooth damped joint targets (Euler x, y, z)
      this.curL = { x: 0, y: 0, z: 0 };
      this.curR = { x: 0, y: 0, z: 0 };
      this.curTorso = { x: 0, y: 0, z: 0 };
    }

    setWebcamHands(handsTyped) {
      this.latestWebcamHands = handsTyped || [];
      if (this.latestWebcamHands.length > 0) this.lastWebcamTime = performance.now();
    }

    triggerSkill(skillId, duration) {
      this.activeSkill = skillId;
      this.skillTimer = duration;
      this.skillElapsed = 0;
    }

    triggerKangkang(duration = 2.6) {
      this.kangkangTimer = duration;
    }

    update(dt, elapsed, state) {
      const {
        playerPos,
        yaw = 0,
        isMoving = false,
        isMouseDrawing = false,
        portalState = 'CLOSED',
        chargeProgress = 0,
        visible = false,
      } = state;

      this.group.visible = visible;
      if (!visible) return;

      const cdt = Math.min(dt, 0.05);
      this.group.position.set(playerPos.x, 0, playerPos.z);
      this.group.rotation.y = yaw;

      if (this.kangkangTimer > 0) this.kangkangTimer = Math.max(0, this.kangkangTimer - cdt);
      if (this.skillTimer > 0) {
        this.skillTimer = Math.max(0, this.skillTimer - cdt);
        this.skillElapsed += cdt;
        if (this.skillTimer <= 0) this.activeSkill = null;
      }

      // Cute natural blinking eyes every 2.8~5.0 seconds
      this.blinkTimer -= cdt;
      if (this.blinkTimer <= -0.14) this.blinkTimer = 2.6 + Math.random() * 2.5;
      const blinkScale = this.blinkTimer < 0 ? 0.12 : 1.0;
      this.rig.eyes.forEach((e) => (e.scale.y = blinkScale));

      // Cute waddling walk animation
      if (isMoving) {
        this.walkPhase += cdt * 10.5;
        const swing = Math.sin(this.walkPhase);
        this.rig.leftLeg.rotation.x = swing * 0.52;
        this.rig.rightLeg.rotation.x = -swing * 0.52;
        this.rig.model.position.y = Math.abs(Math.cos(this.walkPhase)) * 0.09;
      } else {
        this.rig.leftLeg.rotation.x *= Math.max(0, 1 - cdt * 10);
        this.rig.rightLeg.rotation.x *= Math.max(0, 1 - cdt * 10);
        this.rig.model.position.y += (0 - this.rig.model.position.y) * Math.min(1, cdt * 10);
      }

      // Compute expressive arm & torso targets (note: in `model` space, +X is LEFT, -X is RIGHT, +Z is FORWARD!)
      // Rotating arm X by -1.55 raises arm straight FORWARD (+Z)! Rotating Z outward lifts arm sideways!
      let tL = { x: isMoving ? -Math.sin(this.walkPhase) * 0.35 : 0, y: 0, z: 0.05 };
      let tR = { x: isMoving ? Math.sin(this.walkPhase) * 0.35 : 0, y: 0, z: -0.05 };
      let tTorso = { x: isMoving ? 0.08 : 0, y: 0, z: isMoving ? Math.sin(this.walkPhase) * 0.06 : 0 };
      let glowL = 0, glowR = 0, glowCol = 0xffaa28, mandalaAlpha = 0;

      const useLiveWebcam =
        !this.activeSkill &&
        this.kangkangTimer <= 0 &&
        this.latestWebcamHands.length > 0 &&
        performance.now() - this.lastWebcamTime < 900;

      if (this.kangkangTimer > 0) {
        // 康康「以下犯上」：双臂霸气收拢胸前互勾 + 猩红炽金光环！
        tL = { x: -1.65, y: -0.55, z: -0.32 };
        tR = { x: -1.45, y: 0.55, z: 0.32 };
        tTorso = { x: -0.14, y: 0, z: 0 };
        glowL = glowR = 0.95;
        glowCol = 0xff2a18;
      } else if (this.activeSkill === 'tiga') {
        const st = this.skillElapsed;
        if (st < 0.26) {
          tL = { x: -1.4, y: -0.6, z: -0.35 };
          tR = { x: -1.4, y: 0.6, z: 0.35 };
        } else if (st < 0.54) {
          tL = { x: -0.3, y: 0, z: 1.45 };
          tR = { x: -0.3, y: 0, z: -1.45 };
          tTorso = { x: -0.12, y: 0, z: 0 };
        } else {
          // Classic L-cross Zeperion beam pose!
          tR = { x: -1.95, y: 0.22, z: -0.08 };
          tL = { x: -1.45, y: -0.78, z: -0.15 };
          tTorso = { x: -0.08, y: -0.12, z: 0 };
        }
        glowL = glowR = 0.95;
        glowCol = 0x48e8ff;
      } else if (this.activeSkill === 'gun') {
        const kick = Math.exp(-((this.skillElapsed % 0.155) / 0.155) * 6.0) * 0.25;
        tR = { x: -1.62 - kick, y: 0.08, z: -0.06 };
        tL = { x: -0.85, y: -0.35, z: 0.12 };
        tTorso = { x: -kick * 0.25, y: -0.18, z: 0 };
        glowR = 0.85;
        glowCol = 0xffcf48;
      } else if (this.activeSkill === 'thumbsup' || this.activeSkill === 'thumbsdown') {
        tR = { x: this.activeSkill === 'thumbsup' ? -1.85 : -1.25, y: 0.12, z: -0.14 };
        tTorso = { x: this.activeSkill === 'thumbsup' ? -0.08 : 0.12, y: -0.12, z: 0 };
        glowR = 0.85;
        glowCol = this.activeSkill === 'thumbsup' ? 0xffd245 : 0xb828ff;
      } else if (this.activeSkill === 'crossx') {
        const slash = this.skillElapsed >= 0.30;
        tL = slash ? { x: -1.15, y: 0.65, z: 1.15 } : { x: -1.55, y: -0.62, z: -0.32 };
        tR = slash ? { x: -1.15, y: -0.65, z: -1.15 } : { x: -1.55, y: 0.62, z: 0.32 };
        tTorso = { x: slash ? 0.18 : -0.12, y: 0, z: 0 };
        glowL = glowR = 0.95;
        glowCol = 0xff2418;
      } else if (this.activeSkill === 'six' || this.activeSkill === 'six_double') {
        const rock = Math.sin(elapsed * 22) * 0.28;
        tR = { x: -1.72, y: 0.15, z: -0.22 + rock };
        if (this.activeSkill === 'six_double') {
          tL = { x: -1.72, y: -0.15, z: 0.22 - rock };
          glowL = 0.95;
        }
        glowR = 0.95;
        glowCol = this.activeSkill === 'six_double' ? 0xff3ca8 : 0xffb830;
      } else if (this.activeSkill === 'repulsor') {
        const firing = this.skillElapsed >= 0.46;
        tR = { x: firing ? -1.68 : -1.52, y: 0.05, z: -0.05 };
        tL = { x: 0.25, y: 0, z: 0.38 };
        tTorso = { x: firing ? -0.16 : 0.05, y: -0.22, z: 0 };
        glowR = 1.0;
        glowCol = 0x52ecff;
      } else if (this.activeSkill === 'shield') {
        tL = { x: -1.56, y: 0.15, z: 0.24 };
        tR = { x: -1.56, y: -0.15, z: -0.24 };
        tTorso = { x: -0.06, y: 0, z: 0 };
        glowL = glowR = 0.9;
        glowCol = 0x3ef0ff;
      } else if (this.activeSkill === 'heart') {
        tL = { x: -1.85, y: -0.58, z: 0.38 };
        tR = { x: -1.85, y: 0.58, z: -0.38 };
        glowL = glowR = 0.9;
        glowCol = 0xff5eb8;
      } else if (this.activeSkill === 'spider') {
        tR = { x: -1.65, y: 0.12, z: -0.08 };
        tTorso = { x: 0.14, y: -0.22, z: 0 };
        glowR = 0.9;
        glowCol = 0xd6f6ff;
      } else if (this.activeSkill === 'ok') {
        const snapped = this.skillElapsed >= 0.32;
        tR = { x: snapped ? -1.75 : -1.42, y: 0.18, z: -0.12 };
        glowR = 0.95;
        glowCol = 0xffc83b;
      } else if (isMouseDrawing || portalState === 'CHARGING') {
        // Doctor Strange 3rd-person Sling Ring casting!
        tL = { x: -1.48, y: 0.18, z: 0.22 };
        tR = {
          x: -1.55 + Math.sin(elapsed * 8.5) * 0.42,
          y: Math.cos(elapsed * 8.5) * 0.38,
          z: -0.18 + Math.cos(elapsed * 8.5) * 0.28,
        };
        mandalaAlpha = 0.85;
        glowR = 0.95;
        glowCol = 0xff9818;
      } else if (useLiveWebcam) {
        // LIVE 1:1 WEBCAM ARM MIRRORING IN THIRD-PERSON!!
        // Raise your left/right hand in front of webcam -> 3D Milk-Frog raises & waves its chubby arms live!
        this.latestWebcamHands.forEach((item) => {
          const lm = item.lm || item;
          const side = item.side || (lm[9].x < 0.5 ? 'left' : 'right');
          const elev = THREE.MathUtils.clamp((0.82 - lm[9].y) * 2.55, 0, 2.55); // higher hand -> lift arm forward/up!
          const spread = (lm[9].x - 0.5) * 1.4;
          if (side === 'left') {
            tL = { x: -elev, y: spread * 0.45, z: Math.max(0.05, 0.25 - spread * 0.8) };
            glowL = 0.35;
          } else {
            tR = { x: -elev, y: spread * 0.45, z: Math.min(-0.05, -0.25 - spread * 0.8) };
            glowR = 0.35;
          }
        });
      }

      // Silky exponential joint smoothing
      const k = 1 - Math.exp(-cdt * 13);
      ['x', 'y', 'z'].forEach((ax) => {
        this.curL[ax] += (tL[ax] - this.curL[ax]) * k;
        this.curR[ax] += (tR[ax] - this.curR[ax]) * k;
        this.curTorso[ax] += (tTorso[ax] - this.curTorso[ax]) * k;
      });

      this.rig.leftArm.pivot.rotation.set(this.curL.x, this.curL.y, this.curL.z);
      this.rig.rightArm.pivot.rotation.set(this.curR.x, this.curR.y, this.curR.z);
      this.rig.torsoPivot.rotation.set(this.curTorso.x, this.curTorso.y, this.curTorso.z);

      // Gentle breathing squash-and-stretch on idle
      const breath = 1 + Math.sin(elapsed * 2.6) * 0.018;
      this.rig.torsoPivot.scale.set(breath, 1 / Math.sqrt(breath), breath);

      this.rig.leftArm.glowMat.color.setHex(glowCol);
      this.rig.rightArm.glowMat.color.setHex(glowCol);
      this.rig.leftArm.glowMat.opacity += (glowL - this.rig.leftArm.glowMat.opacity) * k;
      this.rig.rightArm.glowMat.opacity += (glowR - this.rig.rightArm.glowMat.opacity) * k;

      this.rig.mandalaMat.opacity += (mandalaAlpha - this.rig.mandalaMat.opacity) * k;
      this.rig.mandalaMesh.rotation.z = elapsed * 2.4;
    }
  }

  window.createArticulatedMilkFrog = createArticulatedMilkFrog;
  window.PlayableMilkFrogRig = PlayableMilkFrogRig;
})();
