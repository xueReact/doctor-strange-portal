// Photorealistic Skinned 3D First-Person Hands Engine
// Loads official sculpted WebXR human hand GLB SkinnedMeshes (25 anatomical bones),
// upgrades skin to warm PBR subsurface-lit material, attaches Golden Sling Ring & Kamar-Taj Mandala,
// and drives all 25 bones smoothly via length-preserving Forward-Kinematics parallel-transport retargeting!
(function () {
  // Exact 25 WebXR bone chains mapped to MediaPipe 21-landmark indices
  const FINGER_CHAINS = [
    {
      name: 'thumb',
      bones: ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'],
      mp: [1, 2, 3, 4],
      hasMetacarpalOffset: false,
    },
    {
      name: 'index',
      bones: [
        'index-finger-metacarpal',
        'index-finger-phalanx-proximal',
        'index-finger-phalanx-intermediate',
        'index-finger-phalanx-distal',
        'index-finger-tip',
      ],
      mp: [0, 5, 6, 7, 8],
      hasMetacarpalOffset: true,
    },
    {
      name: 'middle',
      bones: [
        'middle-finger-metacarpal',
        'middle-finger-phalanx-proximal',
        'middle-finger-phalanx-intermediate',
        'middle-finger-phalanx-distal',
        'middle-finger-tip',
      ],
      mp: [0, 9, 10, 11, 12],
      hasMetacarpalOffset: true,
    },
    {
      name: 'ring',
      bones: [
        'ring-finger-metacarpal',
        'ring-finger-phalanx-proximal',
        'ring-finger-phalanx-intermediate',
        'ring-finger-phalanx-distal',
        'ring-finger-tip',
      ],
      mp: [0, 13, 14, 15, 16],
      hasMetacarpalOffset: true,
    },
    {
      name: 'pinky',
      bones: [
        'pinky-finger-metacarpal',
        'pinky-finger-phalanx-proximal',
        'pinky-finger-phalanx-intermediate',
        'pinky-finger-phalanx-distal',
        'pinky-finger-tip',
      ],
      mp: [0, 17, 18, 19, 20],
      hasMetacarpalOffset: true,
    },
  ];

  // Subtle organic skin micro-pore / grain bump texture for realistic close-up shading
  function createSkinBumpTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;
    for (let i = 0; i < size * size; i++) {
      // Fine organic skin grain
      const n = 120 + Math.floor(Math.random() * 26);
      data[i * 4] = n;
      data[i * 4 + 1] = n;
      data[i * 4 + 2] = n;
      data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 6);
    return tex;
  }

  // Crisp 512x512 Golden Eldritch Mandala Shield texture
  function createPalmMandalaTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const c = size / 2;

    ctx.clearRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(255, 204, 86, 0.96)';
    ctx.shadowColor = '#ff7b00';
    ctx.shadowBlur = 14;

    [234, 222, 184, 136, 70].forEach((r, idx) => {
      ctx.lineWidth = idx === 0 || idx === 2 ? 3.0 : 1.5;
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.strokeStyle = 'rgba(255, 236, 160, 0.92)';
    ctx.lineWidth = 2.4;
    for (let k = 0; k < 2; k++) {
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate((k * Math.PI) / 4);
      ctx.strokeRect(-129, -129, 258, 258);
      ctx.restore();
    }

    ctx.lineWidth = 1.5;
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const r1 = i % 4 === 0 ? 184 : 206;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
      ctx.lineTo(c + Math.cos(a) * 234, c + Math.sin(a) * 234);
      ctx.stroke();
    }

    const g = ctx.createRadialGradient(c, c, 2, c, c, 74);
    g.addColorStop(0, 'rgba(255, 250, 220, 0.72)');
    g.addColorStop(0.5, 'rgba(255, 165, 30, 0.22)');
    g.addColorStop(1, 'rgba(255, 90, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 74, 0, Math.PI * 2);
    ctx.fill();

    return new THREE.CanvasTexture(canvas);
  }

  function createTipGlowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
    g.addColorStop(0.0, 'rgba(255, 255, 248, 1.0)');
    g.addColorStop(0.24, 'rgba(255, 215, 110, 0.92)');
    g.addColorStop(0.58, 'rgba(255, 100, 12, 0.36)');
    g.addColorStop(1.0, 'rgba(255, 40, 0, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(canvas);
  }

  // Create warm realistic human skin PBR material (lightweight & fast 60fps!)
  function createRealisticSkinMaterial(bumpTex) {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xe6b599),
      roughness: 0.52,
      metalness: 0.04,
      bumpMap: bumpTex,
      bumpScale: 0.0012,
      emissive: new THREE.Color(0x3b1607),
      emissiveIntensity: 0.16,
    });
  }

  // Realistic Skinned GLB Hand Instance (Left or Right)
  class SkinnedGLBHand {
    constructor(side, glbUrl, skinMat, goldMat, mandalaTex, tipGlowTex) {
      this.side = side; // 'left' | 'right'
      this.isLeft = side === 'left';
      this.group = new THREE.Group();
      this.loaded = false;

      this.bones = {}; // name -> THREE.Bone
      this.restPos = {}; // name -> THREE.Vector3 (relative to wrist!)
      this.restQuat = {}; // name -> THREE.Quaternion (in Armature space)
      this.restLocalQuat = {}; // name -> rest orientation relative to wrist rest orientation!
      this.restDirFromParent = {}; // boneName -> unit vector in wrist-local rest frame
      this.restLenFromParent = {}; // boneName -> exact anatomical bone length in meters!
      this.wristRestQuatInv = new THREE.Quaternion();

      // Smoothed bone transforms (frame-rate independent exponential slerp/lerp!)
      this.smoothPos = {};
      this.smoothQuat = {};
      this.hasPoseInit = false;

      // Procedural finger curl state (0=straight, 1=curled) for silky smooth mouse/keyboard poses
      this.procCurls = {
        thumb: 0.22,
        index: 0.24,
        middle: 0.28,
        ring: 0.34,
        pinky: 0.4,
      };
      this.procWristPos = new THREE.Vector3(this.isLeft ? -0.25 : 0.25, -0.24, -0.58);
      this.procWristQuat = new THREE.Quaternion();

      this.goldMat = goldMat;

      // 1) Golden Doctor Strange Double-Finger Sling Ring
      this.slingRingGroup = new THREE.Group();
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.0128, 0.0032, 12, 28), this.goldMat);
      r1.position.x = -0.011;
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.0132, 0.0032, 12, 28), this.goldMat);
      r2.position.x = 0.011;
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.0068, 0.0072), this.goldMat);
      bridge.position.y = 0.012;
      this.slingRingGroup.add(r1, r2, bridge);
      this.slingRingGroup.visible = false;
      this.group.add(this.slingRingGroup);

      // 2) Kamar-Taj Mystic Forearm Sleeve Cuff (attaches seamlessly behind wrist!)
      this.cuffGroup = new THREE.Group();
      const cuffMat = new THREE.MeshStandardMaterial({
        color: 0x182138,
        roughness: 0.78,
        metalness: 0.14,
      });
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.048, 0.26, 20), cuffMat);
      sleeve.rotation.x = Math.PI / 2;
      sleeve.position.z = 0.145;
      this.cuffGroup.add(sleeve);

      const trim1 = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0038, 10, 28), this.goldMat);
      trim1.position.z = 0.028;
      this.cuffGroup.add(trim1);

      const trim2 = new THREE.Mesh(new THREE.TorusGeometry(0.0385, 0.0024, 8, 28), this.goldMat);
      trim2.position.z = 0.048;
      this.cuffGroup.add(trim2);
      this.cuffGroup.visible = false;
      this.group.add(this.cuffGroup);

      // 3) Spinning 3D Eldritch Mandala Shield hovering off the palm
      this.mandalaMat = new THREE.MeshBasicMaterial({
        map: mandalaTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.mandalaMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), this.mandalaMat);
      this.mandalaMesh.visible = false;
      this.group.add(this.mandalaMesh);

      // 4) Blazing Casting Spark Core on Index Tip
      this.tipSpriteMat = new THREE.SpriteMaterial({
        map: tipGlowTex,
        color: 0xffd875,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.tipSprite = new THREE.Sprite(this.tipSpriteMat);
      this.tipSprite.scale.setScalar(0.085);
      this.tipSprite.visible = false;
      this.group.add(this.tipSprite);

      // Reusable temp vectors/quaternions (zero GC churn per frame!)
      this._v1 = new THREE.Vector3();
      this._v2 = new THREE.Vector3();
      this._v3 = new THREE.Vector3();
      this._q1 = new THREE.Quaternion();
      this._q2 = new THREE.Quaternion();
      this._m1 = new THREE.Matrix4();

      // Load the official sculpted GLB hand model
      this._loadGLB(glbUrl, skinMat);
    }

    _loadGLB(url, skinMat) {
      if (!THREE.GLTFLoader) {
        console.error('THREE.GLTFLoader not loaded');
        return;
      }
      const loader = new THREE.GLTFLoader();
      loader.load(
        url,
        (gltf) => {
          this.root = gltf.scene;
          this.root.traverse((obj) => {
            if (obj.isSkinnedMesh || obj.isMesh) {
              obj.material = skinMat;
              obj.frustumCulled = false;
              obj.castShadow = false;
              obj.receiveShadow = false;
            }
            if (obj.isBone || obj.name === 'wrist' || obj.name.includes('-')) {
              if (
                obj.name === 'wrist' ||
                obj.name.startsWith('thumb-') ||
                obj.name.startsWith('index-') ||
                obj.name.startsWith('middle-') ||
                obj.name.startsWith('ring-') ||
                obj.name.startsWith('pinky-')
              ) {
                this.bones[obj.name] = obj;
              }
            }
          });

          this._captureRestPose();
          this.group.add(this.root);
          this.cuffGroup.visible = true;
          // Doctor Strange wears the Sling Ring on his left hand!
          this.slingRingGroup.visible = this.isLeft;
          this.loaded = true;
        },
        undefined,
        (err) => {
          console.error('Failed to load realistic hand GLB:', url, err);
        }
      );
    }

    _captureRestPose() {
      const wrist = this.bones['wrist'];
      if (!wrist) return;

      const wristPos0 = wrist.position.clone();
      const wristQuat0 = wrist.quaternion.clone();
      this.wristRestQuatInv.copy(wristQuat0).invert();

      // Store every bone's rest position & orientation expressed in wrist's local WebXR space!
      // In wrist-local space: -Z points distally along fingers, +Y points out back of hand (dorsal), +X completes right-handed basis!
      for (const [name, bone] of Object.entries(this.bones)) {
        const relPos = bone.position.clone().sub(wristPos0).applyQuaternion(this.wristRestQuatInv);
        const relQuat = this.wristRestQuatInv.clone().multiply(bone.quaternion);
        this.restPos[name] = relPos;
        this.restQuat[name] = bone.quaternion.clone();
        this.restLocalQuat[name] = relQuat;

        this.smoothPos[name] = bone.position.clone();
        this.smoothQuat[name] = bone.quaternion.clone();
      }

      // Compute exact anatomical rest-pose bone lengths & directions along each chain!
      for (const chain of FINGER_CHAINS) {
        const bList = chain.bones;
        // First bone relative to wrist
        const first = bList[0];
        const v0 = this.restPos[first].clone();
        this.restLenFromParent[first] = v0.length();
        this.restDirFromParent[first] = v0.clone().normalize();

        for (let i = 1; i < bList.length; i++) {
          const prev = bList[i - 1];
          const curr = bList[i];
          const seg = this.restPos[curr].clone().sub(this.restPos[prev]);
          this.restLenFromParent[curr] = seg.length();
          this.restDirFromParent[curr] = seg.clone().normalize();
        }
      }
    }

    // Build exact WebXR-convention wrist quaternion from 21 3D points:
    // -Z points distally (wrist -> middle MCP), +Y points out back of hand (dorsal normal), +X = Y × Z
    _computeWristOrientationFromLandmarks(pts, outQuat) {
      const wrist = pts[0];
      const idxMcp = pts[5];
      const midMcp = pts[9];
      const pnkMcp = pts[17];

      const forward = this._v1.subVectors(midMcp, wrist).normalize(); // bone -Z
      const across = this._v2.subVectors(pnkMcp, idxMcp).normalize(); // index -> pinky

      // Dorsal normal (+Y): back of hand
      const dorsal = this._v3;
      if (this.isLeft) {
        dorsal.crossVectors(forward, across).normalize();
      } else {
        dorsal.crossVectors(across, forward).normalize();
      }

      const zAxis = forward.clone().negate(); // +Z points toward forearm
      const xAxis = new THREE.Vector3().crossVectors(dorsal, zAxis).normalize();
      const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();

      this._m1.makeBasis(xAxis, yAxis, zAxis);
      return outQuat.setFromRotationMatrix(this._m1);
    }

    // =========================================================================
    // MODE A: REAL-TIME WEBCAM 21-LANDMARK -> 25 SKINNED BONES (ZERO STRETCHING!)
    // =========================================================================
    applyWebcamLandmarks(camPts, dt, elapsed, fxOpts) {
      if (!this.loaded) return;

      const targetPos = {};
      const targetQuat = {};

      // 1) Wrist position & exact WebXR orientation
      const wristPos = camPts[0].clone();
      const wristQuat = this._computeWristOrientationFromLandmarks(camPts, new THREE.Quaternion());
      targetPos['wrist'] = wristPos;
      targetQuat['wrist'] = wristQuat;

      // 2) Length-preserving parallel-transport FK for all 5 fingers!
      //    Every bone keeps its exact sculpted GLB anatomical length -> skin NEVER squishes or stretches!
      for (const chain of FINGER_CHAINS) {
        const bList = chain.bones;
        const mpList = chain.mp;

        if (chain.name === 'thumb') {
          // Thumb CMC (thumb-metacarpal) anchors cleanly at its anatomical rest offset from wrist
          const basePos = this.restPos['thumb-metacarpal'].clone().applyQuaternion(wristQuat).add(wristPos);
          let currPos = basePos;
          let prevQuat = wristQuat.clone().multiply(this.restLocalQuat['thumb-metacarpal']);

          // Segment 0: thumb-metacarpal (MP 1 -> 2)
          // Segment 1: thumb-phalanx-proximal (MP 2 -> 3)
          // Segment 2: thumb-phalanx-distal (MP 3 -> 4)
          for (let i = 0; i < bList.length - 1; i++) {
            const bName = bList[i];
            const nextName = bList[i + 1];
            const mpA = camPts[mpList[i]];
            const mpB = camPts[mpList[i + 1]];

            const desiredDir = this._v1.subVectors(mpB, mpA);
            if (desiredDir.lengthSq() < 1e-8) desiredDir.set(0, 0, -1);
            else desiredDir.normalize();

            // Rest bone forward is local -Z of current parent frame
            const currFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(prevQuat).normalize();
            const qSwing = this._q1.setFromUnitVectors(currFwd, desiredDir);
            const boneQuat = qSwing.clone().multiply(prevQuat);

            targetPos[bName] = currPos.clone();
            targetQuat[bName] = boneQuat;

            // Advance along EXACT anatomical GLB bone length
            const len = this.restLenFromParent[nextName] || 0.025;
            currPos = currPos.clone().addScaledVector(desiredDir, len);
            prevQuat = boneQuat;
          }
          // Thumb tip
          targetPos['thumb-tip'] = currPos;
          targetQuat['thumb-tip'] = prevQuat;
        } else {
          // Four main fingers: metacarpal sits rigidly in the sculpted palm, phalanges articulate!
          const metaName = bList[0];
          const proxName = bList[1];

          const metaPos = this.restPos[metaName].clone().applyQuaternion(wristQuat).add(wristPos);
          const metaQuat = wristQuat.clone().multiply(this.restLocalQuat[metaName]);
          targetPos[metaName] = metaPos;
          targetQuat[metaName] = metaQuat;

          // Proximal knuckle sits at its exact anatomical palm knuckle position!
          let currPos = this.restPos[proxName].clone().applyQuaternion(wristQuat).add(wristPos);
          let prevQuat = wristQuat.clone().multiply(this.restLocalQuat[proxName]);

          // Articulate Proximal (MP 5->6), Intermediate (6->7), Distal (7->8)
          for (let i = 1; i < bList.length - 1; i++) {
            const bName = bList[i];
            const nextName = bList[i + 1];
            const mpA = camPts[mpList[i]];
            const mpB = camPts[mpList[i + 1]];

            const desiredDir = this._v1.subVectors(mpB, mpA);
            if (desiredDir.lengthSq() < 1e-8) desiredDir.set(0, 0, -1);
            else desiredDir.normalize();

            const currFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(prevQuat).normalize();
            const qSwing = this._q1.setFromUnitVectors(currFwd, desiredDir);
            const boneQuat = qSwing.clone().multiply(prevQuat);

            targetPos[bName] = currPos.clone();
            targetQuat[bName] = boneQuat;

            const len = this.restLenFromParent[nextName] || 0.026;
            currPos = currPos.clone().addScaledVector(desiredDir, len);
            prevQuat = boneQuat;
          }

          // Fingertip
          const tipName = bList[bList.length - 1];
          targetPos[tipName] = currPos;
          targetQuat[tipName] = prevQuat;
        }
      }

      this._commitSmoothPose(targetPos, targetQuat, dt, 18.0, elapsed, fxOpts);
    }

    // =========================================================================
    // MODE B: SILKY-SMOOTH PROCEDURAL ANATOMICAL POSES (Mouse / Keyboard Mode)
    // Uses the EXACT sculpted GLB rest skeleton + realistic knuckle flexion hinges!
    // =========================================================================
    applyProceduralPose(targetWristPos, targetWristQuat, targetCurls, splayAmount, dt, elapsed, fxOpts) {
      if (!this.loaded) return;

      // Exponentially smooth wrist & curls for fluid cinematic motion
      const alpha = 1 - Math.exp(-12.0 * dt);
      if (!this.hasPoseInit) {
        this.procWristPos.copy(targetWristPos);
        this.procWristQuat.copy(targetWristQuat);
      } else {
        this.procWristPos.lerp(targetWristPos, alpha);
        this.procWristQuat.slerp(targetWristQuat, alpha);
      }
      for (const k of Object.keys(this.procCurls)) {
        this.procCurls[k] += (targetCurls[k] - this.procCurls[k]) * alpha;
      }

      const wristPos = this.procWristPos;
      const wristQuat = this.procWristQuat;
      const targetPos = { wrist: wristPos.clone() };
      const targetQuat = { wrist: wristQuat.clone() };

      // Anatomically natural finger abduction (spread) angles in radians
      const baseSplay = {
        index: this.isLeft ? -0.07 : 0.07,
        middle: 0.0,
        ring: this.isLeft ? 0.05 : -0.05,
        pinky: this.isLeft ? 0.12 : -0.12,
      };

      for (const chain of FINGER_CHAINS) {
        const bList = chain.bones;
        const curl = this.procCurls[chain.name];

        if (chain.name === 'thumb') {
          let currPos = this.restPos['thumb-metacarpal'].clone().applyQuaternion(wristQuat).add(wristPos);
          let currQuat = wristQuat.clone().multiply(this.restLocalQuat['thumb-metacarpal']);

          const isHook = Boolean(fxOpts.thumbHook);
          if (isHook) {
            // Exact first-person interlocked chain-hook thumbs:
            // Left hand (on LEFT, pointing UP)   -> thumb arches RIGHT-UP & hooks tightly back-left around right thumb!
            // Right hand (on RIGHT, pointing DOWN) -> thumb arches LEFT-DOWN & hooks tightly back-right inside left thumb!
            const hookDirs = this.isLeft
              ? [
                  new THREE.Vector3(0.86, 0.48, 0.16).normalize(),   // metacarpal -> proximal: reach right & up
                  new THREE.Vector3(0.42, 0.72, 0.55).normalize(),   // proximal -> distal: arch up-right in front
                  new THREE.Vector3(-0.78, -0.45, -0.43).normalize(),// distal -> tip: hook sharply back-left around right thumb!
                ]
              : [
                  new THREE.Vector3(-0.86, -0.48, -0.16).normalize(),// metacarpal -> proximal: reach left & down
                  new THREE.Vector3(-0.42, -0.72, -0.55).normalize(),// proximal -> distal: arch down-left behind left thumb
                  new THREE.Vector3(0.78, 0.45, 0.43).normalize(),   // distal -> tip: hook sharply back-right inside left thumb crook!
                ];

            for (let i = 0; i < bList.length - 1; i++) {
              const bName = bList[i];
              const nextName = bList[i + 1];
              const desiredDir = hookDirs[i];
              const currFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(currQuat).normalize();
              const qSwing = this._q1.setFromUnitVectors(currFwd, desiredDir);
              currQuat = qSwing.clone().multiply(currQuat);

              targetPos[bName] = currPos.clone();
              targetQuat[bName] = currQuat.clone();

              currPos = currPos.clone().addScaledVector(desiredDir, this.restLenFromParent[nextName] || 0.025);
            }
            targetPos['thumb-tip'] = currPos;
            targetQuat['thumb-tip'] = currQuat;
          } else {
            // Realistic thumb opposition (sweeps inward across palm when curled!)
            const oppDir = this.isLeft ? 1 : -1;
            const qOpp = new THREE.Quaternion().setFromEuler(
              new THREE.Euler(-curl * 0.42, oppDir * curl * 0.36, oppDir * curl * 0.18, 'XYZ')
            );
            currQuat.multiply(qOpp);

            const bendMultipliers = [0.28, 0.55, 0.72];
            for (let i = 0; i < bList.length - 1; i++) {
              const bName = bList[i];
              const nextName = bList[i + 1];
              if (i > 0) {
                // Flex thumb joints inward around local X axis (toward palm -Y!)
                const flexQ = new THREE.Quaternion().setFromAxisAngle(
                  new THREE.Vector3(1, 0, 0),
                  -curl * bendMultipliers[i]
                );
                currQuat = currQuat.clone().multiply(flexQ);
              }
              targetPos[bName] = currPos.clone();
              targetQuat[bName] = currQuat.clone();

              const segDir = new THREE.Vector3(0, 0, -1).applyQuaternion(currQuat);
              currPos = currPos.clone().addScaledVector(segDir, this.restLenFromParent[nextName] || 0.025);
            }
            targetPos['thumb-tip'] = currPos;
            targetQuat['thumb-tip'] = currQuat;
          }
        } else {
          const metaName = bList[0];
          const proxName = bList[1];

          // Metacarpal stays anchored cleanly in palm
          targetPos[metaName] = this.restPos[metaName].clone().applyQuaternion(wristQuat).add(wristPos);
          targetQuat[metaName] = wristQuat.clone().multiply(this.restLocalQuat[metaName]);

          let currPos = this.restPos[proxName].clone().applyQuaternion(wristQuat).add(wristPos);
          let currQuat = wristQuat.clone().multiply(this.restLocalQuat[proxName]);

          // Apply splay at MCP knuckle around local dorsal Y axis
          const sp = (baseSplay[chain.name] || 0) * splayAmount * (1 - curl * 0.75);
          if (Math.abs(sp) > 0.001) {
            currQuat.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), sp));
          }

          // Anatomically realistic MCP / PIP / DIP flexion angles (bending toward palm -Y = negative X rotation!)
          const flexAngles = [curl * 1.18, curl * 1.32, curl * 0.85];
          for (let i = 1; i < bList.length - 1; i++) {
            const bName = bList[i];
            const nextName = bList[i + 1];
            const flexQ = new THREE.Quaternion().setFromAxisAngle(
              new THREE.Vector3(1, 0, 0),
              -flexAngles[i - 1]
            );
            currQuat = currQuat.clone().multiply(flexQ);

            targetPos[bName] = currPos.clone();
            targetQuat[bName] = currQuat.clone();

            const segDir = new THREE.Vector3(0, 0, -1).applyQuaternion(currQuat);
            currPos = currPos.clone().addScaledVector(segDir, this.restLenFromParent[nextName] || 0.026);
          }
          const tipName = bList[bList.length - 1];
          targetPos[tipName] = currPos;
          targetQuat[tipName] = currQuat;
        }
      }

      this._commitSmoothPose(targetPos, targetQuat, dt, 22.0, elapsed, fxOpts);
    }

    _commitSmoothPose(targetPos, targetQuat, dt, smoothRate, elapsed, fxOpts = {}) {
      const { mandalaOpacity = 0, tipGlow = 0, slingGlow = 0.3 } = fxOpts;
      const alpha = 1 - Math.exp(-smoothRate * Math.min(dt, 0.05));

      for (const [name, bone] of Object.entries(this.bones)) {
        const tp = targetPos[name];
        const tq = targetQuat[name];
        if (!tp || !tq) continue;

        if (!this.hasPoseInit) {
          this.smoothPos[name].copy(tp);
          this.smoothQuat[name].copy(tq);
        } else {
          this.smoothPos[name].lerp(tp, alpha);
          this.smoothQuat[name].slerp(tq, alpha);
        }

        bone.position.copy(this.smoothPos[name]);
        bone.quaternion.copy(this.smoothQuat[name]);
      }
      this.hasPoseInit = true;

      // Update Kamar-Taj Forearm Sleeve Cuff pinned cleanly to wrist bone
      const wPos = this.smoothPos['wrist'];
      const wQuat = this.smoothQuat['wrist'];
      if (wPos && wQuat) {
        const fingerDirY = this._v3.set(0, 0, -1).applyQuaternion(wQuat).y;
        this.cuffGroup.visible = !fxOpts.hideCuff && fingerDirY > -0.45;
        this.cuffGroup.position.copy(wPos);
        this.cuffGroup.quaternion.copy(wQuat);
      }

      // Update Iconic Golden Double-Finger Sling Ring pinned right across Index & Middle proximal phalanges!
      const idxP = this.smoothPos['index-finger-phalanx-proximal'];
      const idxI = this.smoothPos['index-finger-phalanx-intermediate'];
      const midP = this.smoothPos['middle-finger-phalanx-proximal'];
      const midI = this.smoothPos['middle-finger-phalanx-intermediate'];
      const idxQ = this.smoothQuat['index-finger-phalanx-proximal'];
      if (idxP && idxI && midP && midI && idxQ) {
        this._v1.lerpVectors(idxP, idxI, 0.36);
        this._v2.lerpVectors(midP, midI, 0.36);
        this.slingRingGroup.position.addVectors(this._v1, this._v2).multiplyScalar(0.5);
        this.slingRingGroup.quaternion.copy(idxQ);
        this.goldMat.emissiveIntensity = slingGlow;
      }

      // Update Spinning 3D Eldritch Mandala Shield hovering cleanly off the center of the palm!
      if (mandalaOpacity > 0.02 && wPos && midP && wQuat) {
        this.mandalaMesh.visible = true;
        this.mandalaMat.opacity = mandalaOpacity;
        // Center of palm + offset along palm-facing (-Y in WebXR bone space!)
        const palmCenter = this._v1.lerpVectors(wPos, midP, 0.56);
        const palmNormal = this._v2.set(0, -1, 0).applyQuaternion(wQuat).normalize();
        this.mandalaMesh.position.copy(palmCenter).addScaledVector(palmNormal, 0.075);

        // Orient Mandala plane perpendicular to palm normal, spinning smoothly around it!
        this._q1.setFromUnitVectors(new THREE.Vector3(0, 0, 1), palmNormal);
        this._q2.setFromAxisAngle(new THREE.Vector3(0, 0, 1), elapsed * 1.7);
        this.mandalaMesh.quaternion.copy(this._q1).multiply(this._q2);
        this.mandalaMesh.scale.setScalar(0.88 + Math.sin(elapsed * 5.2) * 0.045);
      } else {
        this.mandalaMesh.visible = false;
      }

      // Update Blazing Casting Spark Core pinned right to Index & Middle fingertips!
      const idxTip = this.smoothPos['index-finger-tip'];
      const midTip = this.smoothPos['middle-finger-tip'];
      if (tipGlow > 0.02 && idxTip && midTip) {
        this.tipSprite.visible = true;
        this.tipSpriteMat.opacity = tipGlow;
        this.tipSprite.position.lerpVectors(idxTip, midTip, 0.3);
        const sz = (0.065 + tipGlow * 0.058) * (0.9 + Math.sin(elapsed * 28.0) * 0.14);
        this.tipSprite.scale.setScalar(sz);
      } else {
        this.tipSprite.visible = false;
      }
    }

    getIndexTipLocal() {
      if (this.smoothPos['index-finger-tip']) {
        return this.smoothPos['index-finger-tip'].clone();
      }
      return new THREE.Vector3(this.isLeft ? -0.2 : 0.2, -0.12, -0.58);
    }
  }

  // Dual First-Person Hands Controller attached directly to the Player Camera
  class FirstPersonHandsRig {
    constructor() {
      this.group = new THREE.Group();

      const bumpTex = createSkinBumpTexture();
      const skinMat = createRealisticSkinMaterial(bumpTex);
      this.skinMat = skinMat;
      const mandalaTex = createPalmMandalaTexture();
      const tipGlowTex = createTipGlowTexture();

      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xffc64b,
        roughness: 0.22,
        metalness: 0.9,
        emissive: new THREE.Color(0xff7700),
        emissiveIntensity: 0.3,
      });

      // Load BOTH official realistic sculpted WebXR human hand GLBs!
      this.leftHand = new SkinnedGLBHand('left', 'assets/hand-left.glb', skinMat, goldMat, mandalaTex, tipGlowTex);
      this.rightHand = new SkinnedGLBHand('right', 'assets/hand-right.glb', skinMat, goldMat, mandalaTex, tipGlowTex);

      this.group.add(this.leftHand.group);
      this.group.add(this.rightHand.group);

      // Cinematic 3-point first-person studio lighting so the sculpted hands look realistic in ALL 6 worlds!
      this.keyLight = new THREE.PointLight(0xfff0dd, 1.05, 2.8);
      this.keyLight.position.set(0.22, 0.42, -0.15);
      this.group.add(this.keyLight);

      this.fillLight = new THREE.PointLight(0x9bc4ff, 0.42, 2.6);
      this.fillLight.position.set(-0.35, 0.12, -0.22);
      this.group.add(this.fillLight);

      this.castLight = new THREE.PointLight(0xff8c1a, 0.3, 2.4);
      this.castLight.position.set(0, 0.02, -0.72);
      this.group.add(this.castLight);

      this.lastWebcamHandTime = 0;
      this.latestWebcamHands = [];
      this.activeCastingTipLocal = new THREE.Vector3(0.22, -0.1, -0.65);

      this.flickTimer = 0;
      this.fistTimer = 0;
      this.kangkangTimer = 0;
      this.skillPose = null;
      this.skillPoseTimer = 0;
      this.skillPoseElapsed = 0;
      this.skillPoseDuration = 1.8;
      this.walkBobPhase = 0;
    }

    setWebcamHands(handsTyped) {
      this.latestWebcamHands = handsTyped || [];
      if (this.latestWebcamHands.length > 0) {
        this.lastWebcamHandTime = performance.now();
      }
    }

    triggerFlick() {
      this.flickTimer = 0.44;
    }

    triggerFistClose() {
      this.fistTimer = 0.54;
    }

    triggerKangkangPose(duration = 2.0) {
      this.kangkangTimer = duration;
    }

    triggerSkillPose(skillId, duration = 1.8) {
      this.skillPose = skillId;
      this.skillPoseTimer = duration;
      this.skillPoseElapsed = 0;
      this.skillPoseDuration = duration;
    }

    // TRUE UNIFORM 1:1 CAMERA-SPACE PROJECTION:
    // Both inter-hand spacing AND individual hand size share the EXACT SAME worldPerNorm scale
    // and shared Z depth plane, so when your real hands/thumbs touch or clap in webcam, the 3D hands touch 1:1!
    _mapWebcamHandToCamera3D(lm, sharedWorldPerNorm, sharedBaseZ, handScale, avgScale) {
      const camAspect = 4 / 3;
      // Subtle relative depth offset (clamped ±4cm) so tilting one hand doesn't throw it 20cm away in Z!
      const relZOffset = THREE.MathUtils.clamp((handScale - avgScale) * 0.45, -0.04, 0.04);
      const baseZ = sharedBaseZ + relZOffset;

      const out = new Array(21);
      for (let i = 0; i < 21; i++) {
        const x = (lm[i].x - 0.5) * sharedWorldPerNorm * camAspect;
        const y = -(lm[i].y - 0.55) * sharedWorldPerNorm;
        // MediaPipe z < 0 means closer to webcam (forward into screen -> camera -Z)
        const z = baseZ + (lm[i].z - lm[0].z) * sharedWorldPerNorm * 1.35;
        out[i] = new THREE.Vector3(x, y, z);
      }
      return out;
    }

    // Build wrist WebXR orientation from intuitive first-person Euler angles:
    // (0,0,0) = fingers pointing straight forward (-Z), back of hand facing UP (+Y)
    _makeFirstPersonWristQuat(pitchUp, yawIn, rollTilt) {
      return new THREE.Quaternion().setFromEuler(new THREE.Euler(pitchUp, yawIn, rollTilt, 'YXZ'));
    }

    update(dt, elapsed, state) {
      const {
        isMoving = false,
        isMouseDrawing = false,
        mouseNorm = { x: 0.5, y: 0.5 },
        portalState = 'CLOSED',
        chargeProgress = 0,
      } = state;

      const clampedDt = Math.min(dt, 0.05);
      if (this.flickTimer > 0) this.flickTimer = Math.max(0, this.flickTimer - clampedDt);
      if (this.fistTimer > 0) this.fistTimer = Math.max(0, this.fistTimer - clampedDt);
      if (this.kangkangTimer > 0) this.kangkangTimer = Math.max(0, this.kangkangTimer - clampedDt);
      if (this.skillPoseTimer > 0) {
        this.skillPoseTimer = Math.max(0, this.skillPoseTimer - clampedDt);
        this.skillPoseElapsed += clampedDt;
        if (this.skillPoseTimer <= 0) this.skillPose = null;
      }
      if (isMoving) this.walkBobPhase += clampedDt * 7.2;

      const now = performance.now();
      const useLiveWebcam = this.latestWebcamHands.length > 0 && now - this.lastWebcamHandTime < 900;

      const magicEnergy =
        this.kangkangTimer > 0 || this.skillPose
          ? 1.4
          : portalState === 'OPEN'
          ? 1.0
          : portalState === 'CHARGING'
          ? 0.45 + chargeProgress * 1.15
          : 0.2;
      const castCol =
        this.kangkangTimer > 0 || this.skillPose === 'crossx'
          ? 0xff2a18
          : this.skillPose === 'thumbsdown'
          ? 0xb824ff
          : this.skillPose === 'heart'
          ? 0xff5eb8
          : this.skillPose === 'tiga' ||
            this.skillPose === 'repulsor' ||
            this.skillPose === 'shield' ||
            this.skillPose === 'shush' ||
            this.skillPose === 'spiritbomb' ||
            this.skillPose === 'kamehameha' ||
            this.skillPose === 'peace' ||
            this.skillPose === 'elbow'
          ? 0x38e8ff
          : this.skillPose === 'spider'
          ? 0xdcf6ff
          : 0xff8c1a;
      this.castLight.color.setHex(castCol);
      this.castLight.intensity = 0.28 + magicEnergy * 1.65;

      if (useLiveWebcam) {
        // ============================================================
        // REAL-TIME WEBCAM 1:1 SKINNED HAND DRIVING (UNIFORM WORLD SCALE + TRUE HANDEDNESS!)
        // ============================================================
        const hands = this.latestWebcamHands;
        let leftLm = null;
        let rightLm = null;

        if (hands.length === 1) {
          const item = hands[0];
          const lm = item.lm || item;
          const side = item.side || (lm[9].x < 0.5 ? 'left' : 'right');
          if (side === 'left') leftLm = lm;
          else rightLm = lm;
        } else if (hands.length >= 2) {
          const i0 = hands[0], i1 = hands[1];
          const lm0 = i0.lm || i0, lm1 = i1.lm || i1;
          const s0 = i0.side, s1 = i1.side;
          if (s0 && s1 && s0 !== s1) {
            leftLm = s0 === 'left' ? lm0 : lm1;
            rightLm = s0 === 'right' ? lm0 : lm1;
          } else {
            // Fallback when both hands get identical label during extreme occlusion
            if (lm0[9].x < lm1[9].x) {
              leftLm = lm0;
              rightLm = lm1;
            } else {
              leftLm = lm1;
              rightLm = lm0;
            }
          }
        }

        // Compute shared uniform scale & Z plane so both hands meet 1:1 when touching in real life!
        const scaleL = leftLm ? Math.hypot(leftLm[0].x - leftLm[9].x, leftLm[0].y - leftLm[9].y) : 0;
        const scaleR = rightLm ? Math.hypot(rightLm[0].x - rightLm[9].x, rightLm[0].y - rightLm[9].y) : 0;
        const avgScale = leftLm && rightLm ? (scaleL + scaleR) * 0.5 : (scaleL || scaleR || 0.14);
        const sharedWorldPerNorm = 0.095 / Math.max(0.06, avgScale);
        const sharedBaseZ = THREE.MathUtils.clamp(-0.72 + (avgScale - 0.14) * 1.0, -0.78, -0.44);

        const isCasting = portalState === 'CHARGING' || portalState === 'OPEN';

        if (leftLm) {
          this.leftHand.group.visible = true;
          const ptsL = this._mapWebcamHandToCamera3D(leftLm, sharedWorldPerNorm, sharedBaseZ, scaleL, avgScale);
          this.leftHand.applyWebcamLandmarks(ptsL, clampedDt, elapsed, {
            mandalaOpacity: hands.length >= 2 ? 0.85 : isCasting ? 0.45 : 0.14,
            tipGlow: !rightLm && portalState === 'CHARGING' ? 0.96 : 0.2,
            slingGlow: 0.35 + magicEnergy * 1.2,
          });
          if (!rightLm) {
            this.activeCastingTipLocal.copy(this.leftHand.getIndexTipLocal());
          }
        } else {
          this.leftHand.group.visible = false;
        }

        if (rightLm) {
          this.rightHand.group.visible = true;
          const ptsR = this._mapWebcamHandToCamera3D(rightLm, sharedWorldPerNorm, sharedBaseZ, scaleR, avgScale);
          this.rightHand.applyWebcamLandmarks(ptsR, clampedDt, elapsed, {
            mandalaOpacity: portalState === 'OPEN' ? 0.3 : 0,
            tipGlow: portalState === 'CHARGING' ? 1.0 : portalState === 'OPEN' ? 0.45 : 0.18,
            slingGlow: 0.35 + magicEnergy * 1.2,
          });
          this.activeCastingTipLocal.copy(this.rightHand.getIndexTipLocal());
        } else {
          this.rightHand.group.visible = false;
        }
        return;
      }

      // ============================================================
      // SILKY-SMOOTH PROCEDURAL DOCTOR STRANGE POSES (Mouse / Keyboard)
      // ============================================================
      this.leftHand.group.visible = true;
      this.rightHand.group.visible = true;

      const breath = Math.sin(elapsed * 2.1) * 0.006;
      const walkX = isMoving ? Math.cos(this.walkBobPhase) * 0.014 : 0;
      const walkY = isMoving ? Math.abs(Math.sin(this.walkBobPhase)) * 0.015 : 0;

      // Natural relaxed Sorcerer Supreme stance (fingers pointing upward & slightly inward so you see palms + Sling Ring!)
      let leftPos = new THREE.Vector3(-0.24 + walkX, -0.27 + breath + walkY, -0.52);
      let leftQuat = this._makeFirstPersonWristQuat(0.92, -0.42, -0.52);
      let leftCurls = { thumb: 0.22, index: 0.24, middle: 0.28, ring: 0.35, pinky: 0.42 };
      let leftSplay = 0.7;
      let leftMandala = 0.0;

      let rightPos = new THREE.Vector3(0.24 - walkX, -0.27 - breath + walkY, -0.52);
      let rightQuat = this._makeFirstPersonWristQuat(0.92, 0.42, 0.52);
      let rightCurls = { thumb: 0.22, index: 0.24, middle: 0.28, ring: 0.35, pinky: 0.42 };
      let rightSplay = 0.7;
      let rightTipGlow = 0.0;

      let leftThumbHook = false;
      let rightThumbHook = false;
      let hideCuff = false;

      if (this.kangkangTimer > 0) {
        // 正确第一人称左右手站位（左手在左、右手在右，不交叉反手）：
        // - 左手在左（x=-0.052）：手背朝自己、掌心朝前，食中指并紧笔直朝上(+Y)，无名指/小指自然半弯，大拇指从左向右上方拱出并向内回勾；
        // - 右手在右（x=+0.052）：掌心朝自己、手背朝前，食中指并紧笔直朝下(-Y)，无名指/小指自然半弯，大拇指从右向左下方伸出并反勾进左手大拇指弯钩内！
        // - 双掌前后仅差 1.2cm，两根大拇指在正中心 (0, -0.143, -0.476) 严丝合缝互勾！
        const pulse = Math.sin(elapsed * 18) * 0.002;
        hideCuff = true;

        // Left Hand on LEFT (pointing UP, back facing viewer +Z, thumb toward RIGHT +X)
        const mUpFP = new THREE.Matrix4().makeBasis(
          new THREE.Vector3(1, 0, 0),
          new THREE.Vector3(0, 0, 1),
          new THREE.Vector3(0, -1, 0)
        );
        const qUpBase = new THREE.Quaternion().setFromRotationMatrix(mUpFP);
        const qUpTilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.03, 0.12, -0.10, 'YXZ'));
        leftPos.set(-0.052, -0.215 + pulse, -0.470);
        leftQuat = qUpTilt.multiply(qUpBase);
        leftCurls = { thumb: 0.35, index: 0.01, middle: 0.02, ring: 0.74, pinky: 0.80 };
        leftSplay = 0.02;
        leftMandala = 0.0;
        leftThumbHook = true;

        // Right Hand on RIGHT (pointing DOWN, palm facing viewer +Z, thumb toward LEFT -X)
        const mDownFP = new THREE.Matrix4().makeBasis(
          new THREE.Vector3(1, 0, 0),
          new THREE.Vector3(0, 0, -1),
          new THREE.Vector3(0, 1, 0)
        );
        const qDownBase = new THREE.Quaternion().setFromRotationMatrix(mDownFP);
        const qDownTilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.03, -0.12, -0.08, 'YXZ'));
        rightPos.set(0.052, -0.072 - pulse, -0.482);
        rightQuat = qDownTilt.multiply(qDownBase);
        rightCurls = { thumb: 0.35, index: 0.01, middle: 0.02, ring: 0.68, pinky: 0.74 };
        rightSplay = 0.02;
        rightTipGlow = 0.35;
        rightThumbHook = true;
      } else if (this.skillPose === 'tiga') {
        // 迪迦奥特曼·哉佩利敖光线 3 阶段完整特摄动作还原！
        // 0.00~0.26s: 胸前交叉聚能 -> 0.26~0.54s: 双臂向左右猛展收集光能 -> 0.54s+: 右手竖直立掌 + 左手水平横托在右手腕下，标准直角 L 字型发射！
        const st = this.skillPoseElapsed;
        if (st < 0.26) {
          // Stage 1: Crossed wrists at chest gathering golden light
          leftPos.set(0.05, -0.19, -0.45);
          leftQuat = this._makeFirstPersonWristQuat(1.25, 0.35, -0.65);
          leftCurls = { thumb: 0.15, index: 0.04, middle: 0.04, ring: 0.05, pinky: 0.06 };
          leftSplay = 0.05;

          rightPos.set(-0.05, -0.19, -0.48);
          rightQuat = this._makeFirstPersonWristQuat(1.25, -0.35, 0.65);
          rightCurls = { thumb: 0.15, index: 0.04, middle: 0.04, ring: 0.05, pinky: 0.06 };
          rightSplay = 0.05;
          rightTipGlow = 0.7;
        } else if (st < 0.54) {
          // Stage 2: Sweep arms wide horizontally to gather cosmic light!
          leftPos.set(-0.36, -0.14, -0.46);
          leftQuat = this._makeFirstPersonWristQuat(0.35, -1.15, -0.45);
          leftCurls = { thumb: 0.08, index: 0.02, middle: 0.02, ring: 0.02, pinky: 0.03 };
          leftSplay = 0.08;

          rightPos.set(0.36, -0.14, -0.46);
          rightQuat = this._makeFirstPersonWristQuat(0.35, 1.15, 0.45);
          rightCurls = { thumb: 0.08, index: 0.02, middle: 0.02, ring: 0.02, pinky: 0.03 };
          rightSplay = 0.08;
          rightTipGlow = 0.95;
        } else {
          // Stage 3: Iconic L-Shaped Zeperion Beam lock!
          // Right hand rigid vertical blade pointing straight UP; Left hand flat horizontal resting against right wrist!
          const vib = Math.sin(elapsed * 42) * 0.0035;
          rightPos.set(0.06, -0.23 + vib, -0.47);
          rightQuat = this._makeFirstPersonWristQuat(1.56, -0.12, 0.02);
          rightCurls = { thumb: 0.16, index: 0.01, middle: 0.01, ring: 0.01, pinky: 0.02 };
          rightSplay = 0.0;
          rightTipGlow = 1.0;

          // Left forearm/hand horizontal palm-down across right wrist forming sharp 90° L!
          const mLeftHoriz = new THREE.Matrix4().makeBasis(
            new THREE.Vector3(0, 0, -1),
            new THREE.Vector3(0, 1, 0),
            new THREE.Vector3(-1, 0, 0)
          );
          leftPos.set(-0.15, -0.175 - vib, -0.46);
          leftQuat = new THREE.Quaternion().setFromRotationMatrix(mLeftHoriz);
          leftCurls = { thumb: 0.15, index: 0.01, middle: 0.01, ring: 0.01, pinky: 0.02 };
          leftSplay = 0.0;
          hideCuff = true;
        }
      } else if (this.skillPose === 'gun') {
        // 精准战术手指打枪：每开一枪大拇指“击锤”真实下压 + 枪口上跳后坐 + 左手下方稳托！
        const st = this.skillPoseElapsed;
        const shotCycle = (st % 0.16) / 0.16;
        const isFiring = st < 1.2;
        const kick = isFiring ? Math.exp(-shotCycle * 7.5) : 0;
        const hammerDrop = isFiring && shotCycle < 0.35 ? 0.58 : 0.02;

        rightPos.set(0.14, -0.14 + kick * 0.026, -0.51 + kick * 0.042);
        rightQuat = this._makeFirstPersonWristQuat(0.12 + kick * 0.32, 0.06, 1.46);
        rightCurls = { thumb: hammerDrop, index: 0.01, middle: 0.96, ring: 0.98, pinky: 0.98 };
        rightSplay = 0.05;
        rightTipGlow = 0.35 + kick * 0.65;

        // Left hand tactical support underneath wrist
        leftPos.set(0.02, -0.25 + kick * 0.012, -0.47 + kick * 0.02);
        leftQuat = this._makeFirstPersonWristQuat(0.45, -0.78, -0.65);
        leftCurls = { thumb: 0.32, index: 0.38, middle: 0.42, ring: 0.46, pinky: 0.5 };
        leftSplay = 0.25;
      } else if (this.skillPose === 'thumbsup') {
        // 金色荣耀点赞：右手有力向前顶出，四指紧扣、大拇指笔直挺立！
        const st = this.skillPoseElapsed;
        const thrust = Math.sin(Math.min(1, st / 0.25) * Math.PI * 0.5);
        rightPos.set(0.14, -0.17 + thrust * 0.04, -0.46 - thrust * 0.08);
        rightQuat = this._makeFirstPersonWristQuat(0.32, 0.28, 1.52);
        rightCurls = { thumb: 0.0, index: 0.96, middle: 0.98, ring: 0.98, pinky: 0.98 };
        rightSplay = 0.05;
        rightTipGlow = 0.75;
      } else if (this.skillPose === 'crossx') {
        // XX 双指交叉斩击（2阶段）：0~0.30s 双食指紧交叉蓄电 -> 0.30s+ 双手猛烈向外斜劈！
        const st = this.skillPoseElapsed;
        if (st < 0.30) {
          const vib = Math.sin(elapsed * 45) * 0.004;
          leftPos.set(-0.075, -0.21 + vib, -0.47);
          leftQuat = this._makeFirstPersonWristQuat(1.38, -0.12, -0.72);
          leftCurls = { thumb: 0.78, index: 0.01, middle: 0.96, ring: 0.98, pinky: 0.98 };
          leftSplay = 0.02;

          rightPos.set(0.075, -0.21 - vib, -0.49);
          rightQuat = this._makeFirstPersonWristQuat(1.38, 0.12, 0.72);
          rightCurls = { thumb: 0.78, index: 0.01, middle: 0.96, ring: 0.98, pinky: 0.98 };
          rightSplay = 0.02;
          rightTipGlow = 1.0;
        } else {
          // Violent outward diagonal slash!
          const sp = Math.min(1, (st - 0.30) / 0.22);
          const ease = 1 - Math.pow(1 - sp, 3);
          leftPos.set(-0.08 - ease * 0.28, -0.20 + ease * 0.08, -0.48 - ease * 0.05);
          leftQuat = this._makeFirstPersonWristQuat(1.15, -0.55 * ease, -0.72 - 0.5 * ease);
          leftCurls = { thumb: 0.78, index: 0.01, middle: 0.96, ring: 0.98, pinky: 0.98 };

          rightPos.set(0.08 + ease * 0.28, -0.20 + ease * 0.08, -0.48 - ease * 0.05);
          rightQuat = this._makeFirstPersonWristQuat(1.15, 0.55 * ease, 0.72 + 0.5 * ease);
          rightCurls = { thumb: 0.78, index: 0.01, middle: 0.96, ring: 0.98, pinky: 0.98 };
          rightTipGlow = 0.95 * (1 - sp * 0.6);
        }
      } else if (this.skillPose === 'six' || this.skillPose === 'six_double') {
        // 666 攻击（单手酷炫摇 6 / 双手齐推超级暴走 666！）
        const isDouble = this.skillPose === 'six_double';
        const rock = Math.sin(elapsed * (isDouble ? 24 : 18)) * 0.16;
        const thrust = Math.sin(Math.min(1, this.skillPoseElapsed / 0.22) * Math.PI * 0.5);

        rightPos.set(isDouble ? 0.19 : 0.15, -0.16 + thrust * 0.03, -0.48 - thrust * 0.07);
        rightQuat = this._makeFirstPersonWristQuat(1.24, 0.32, 0.26 + rock);
        rightCurls = { thumb: 0.0, index: 0.96, middle: 0.98, ring: 0.98, pinky: 0.0 };
        rightSplay = 1.55;
        rightTipGlow = isDouble ? 1.0 : 0.75;

        if (isDouble) {
          leftPos.set(-0.19, -0.16 + thrust * 0.03, -0.48 - thrust * 0.07);
          leftQuat = this._makeFirstPersonWristQuat(1.24, -0.32, -0.26 - rock);
          leftCurls = { thumb: 0.0, index: 0.96, middle: 0.98, ring: 0.98, pinky: 0.0 };
          leftSplay = 1.55;
          leftMandala = 0.45;
        }
      } else if (this.skillPose === 'repulsor') {
        // 钢铁侠掌心冲击炮：精准还原“急停式”机械背屈锁腕 + 微爪状敞开掌心 + 发射强后坐回弹！
        const st = this.skillPoseElapsed;
        const isFiring = st >= 0.46;
        const recoilKick = isFiring ? Math.exp(-(st - 0.46) * 4.5) * 0.075 : 0;
        const vib = isFiring ? Math.sin(elapsed * 48) * 0.004 : Math.sin(elapsed * 22) * 0.002;

        // Wrist sharply cocked back (~85° dorsiflexion) so flat palm faces dead-ahead; slight cupped claw fingers!
        rightPos.set(0.13, -0.15 + vib + recoilKick * 0.25, -0.58 + recoilKick);
        rightQuat = this._makeFirstPersonWristQuat(1.52 + recoilKick * 1.4, 0.04, 0.03);
        rightCurls = { thumb: 0.28, index: 0.16, middle: 0.18, ring: 0.22, pinky: 0.24 };
        rightSplay = 1.48;
        rightTipGlow = isFiring ? 1.0 : Math.min(1, st / 0.46);
      } else if (this.skillPose === 'shield') {
        // 双手六边形神盾：双掌从胸前猛然前推锁死撑开巨型护盾！
        const st = this.skillPoseElapsed;
        const slam = 1 - Math.pow(1 - Math.min(1, st / 0.20), 3);
        const brace = Math.sin(elapsed * 14) * 0.003;

        leftPos.set(-0.14 - slam * 0.09, -0.17 + brace, -0.44 - slam * 0.14);
        leftQuat = this._makeFirstPersonWristQuat(1.50, -0.18, -0.08);
        leftCurls = { thumb: 0.08, index: 0.05, middle: 0.05, ring: 0.06, pinky: 0.08 };
        leftSplay = 1.45;
        leftMandala = 0.55;

        rightPos.set(0.14 + slam * 0.09, -0.17 - brace, -0.44 - slam * 0.14);
        rightQuat = this._makeFirstPersonWristQuat(1.50, 0.18, 0.08);
        rightCurls = { thumb: 0.08, index: 0.05, middle: 0.05, ring: 0.06, pinky: 0.08 };
        rightSplay = 1.45;
      } else if (this.skillPose === 'thumbsdown') {
        // 👎 菜就多练，给你差评：右手翻转朝下、大拇指重重向下戳出！
        const thrust = Math.sin(Math.min(1, this.skillPoseElapsed / 0.24) * Math.PI * 0.5);
        rightPos.set(0.14, -0.14 - thrust * 0.05, -0.46 - thrust * 0.09);
        rightQuat = this._makeFirstPersonWristQuat(0.28, 0.25, -1.56);
        rightCurls = { thumb: 0.0, index: 0.96, middle: 0.98, ring: 0.98, pinky: 0.98 };
        rightSplay = 0.05;
        rightTipGlow = 0.78;
      } else if (this.skillPose === 'namaste') {
        // 🙏 双手合十：双掌竖直在正胸前紧贴合拢，随木鱼节拍虔诚轻颤！
        const beat = Math.max(0, Math.sin(this.skillPoseElapsed * 18.5)) * 0.008;
        leftPos.set(-0.042, -0.20 + beat, -0.46);
        leftQuat = this._makeFirstPersonWristQuat(1.42, -0.15, -1.42);
        leftCurls = { thumb: 0.12, index: 0.02, middle: 0.02, ring: 0.02, pinky: 0.03 };
        leftSplay = 0.02;
        leftMandala = 0.55;

        rightPos.set(0.042, -0.20 + beat, -0.46);
        rightQuat = this._makeFirstPersonWristQuat(1.42, 0.15, 1.42);
        rightCurls = { thumb: 0.12, index: 0.02, middle: 0.02, ring: 0.02, pinky: 0.03 };
        rightSplay = 0.02;
        rightTipGlow = 0.75;
      } else if (this.skillPose === 'heart') {
        // 🫶 双手比心：双手在胸前微拱合拢拼出大爱心！
        const pulse = Math.sin(elapsed * 12) * 0.006;
        leftPos.set(-0.09, -0.18 + pulse, -0.47);
        leftQuat = this._makeFirstPersonWristQuat(1.18, -0.58, -0.78);
        leftCurls = { thumb: 0.22, index: 0.52, middle: 0.72, ring: 0.85, pinky: 0.92 };
        leftSplay = 0.2;

        rightPos.set(0.09, -0.18 + pulse, -0.47);
        rightQuat = this._makeFirstPersonWristQuat(1.18, 0.58, 0.78);
        rightCurls = { thumb: 0.22, index: 0.52, middle: 0.72, ring: 0.85, pinky: 0.92 };
        rightSplay = 0.2;
        rightTipGlow = 0.9;
      } else if (this.skillPose === 'spider') {
        // 🤟 蜘蛛侠吐丝：手腕翻掌向上急停前推，食指+小指+大拇指伸直、中指无名指压掌心！
        const thrust = 1 - Math.pow(1 - Math.min(1, this.skillPoseElapsed / 0.18), 3);
        rightPos.set(0.14, -0.16 + thrust * 0.03, -0.45 - thrust * 0.13);
        rightQuat = this._makeFirstPersonWristQuat(0.52, 0.12, 3.05);
        rightCurls = { thumb: 0.04, index: 0.02, middle: 0.96, ring: 0.98, pinky: 0.02 };
        rightSplay = 1.35;
        rightTipGlow = 0.95;
      } else if (this.skillPose === 'ok') {
        // 👌 尊嘟假嘟？小小拿捏！：0~0.32s 拇指食指捏圈蓄能 -> 0.32s+ 帅气向前弹指推出！
        const st = this.skillPoseElapsed;
        const snapped = st >= 0.32;
        const kick = snapped ? Math.exp(-(st - 0.32) * 6.0) * 0.07 : 0;
        rightPos.set(0.13, -0.16 + kick * 0.3, -0.49 - (snapped ? 0.06 : 0) + kick);
        rightQuat = this._makeFirstPersonWristQuat(1.26, 0.32, 0.42);
        rightCurls = snapped
          ? { thumb: 0.15, index: 0.04, middle: 0.04, ring: 0.06, pinky: 0.08 }
          : { thumb: 0.62, index: 0.78, middle: 0.04, ring: 0.05, pinky: 0.06 };
        rightSplay = 1.25;
        rightTipGlow = snapped ? 1.0 : Math.min(1, st / 0.32);
      } else if (this.skillPose === 'peace') {
        // ✌️ 汗流浃背了吧老弟：单手高举标准剪刀手左右俏皮摇摆！
        const sway = Math.sin(elapsed * 14) * 0.14;
        rightPos.set(0.14, -0.15, -0.49);
        rightQuat = this._makeFirstPersonWristQuat(1.38, 0.22, 0.14 + sway);
        rightCurls = { thumb: 0.78, index: 0.01, middle: 0.01, ring: 0.96, pinky: 0.98 };
        rightSplay = 1.65;
        rightTipGlow = 0.85;
      } else if (this.skillPose === 'shush') {
        // 🤫 全员闭嘴：单手食指笔直竖立在视野正中前方，冷静定格！
        rightPos.set(0.03, -0.17, -0.44);
        rightQuat = this._makeFirstPersonWristQuat(1.48, 0.18, 0.26);
        rightCurls = { thumb: 0.82, index: 0.01, middle: 0.96, ring: 0.98, pinky: 0.98 };
        rightSplay = 0.04;
        rightTipGlow = 0.95;
      } else if (this.skillPose === 'spiritbomb') {
        // 🙌 元气弹：0~1.15s 双手高举过头顶吸收星光 -> 1.15s+ 双臂猛力向下前砸！
        const st = this.skillPoseElapsed;
        if (st < 1.15) {
          const vib = Math.sin(elapsed * 28) * 0.004;
          leftPos.set(-0.28, 0.02 + vib, -0.44);
          leftQuat = this._makeFirstPersonWristQuat(1.52, -0.35, -0.25);
          leftCurls = { thumb: 0.08, index: 0.04, middle: 0.04, ring: 0.05, pinky: 0.06 };
          leftSplay = 1.5;

          rightPos.set(0.28, 0.02 - vib, -0.44);
          rightQuat = this._makeFirstPersonWristQuat(1.52, 0.35, 0.25);
          rightCurls = { thumb: 0.08, index: 0.04, middle: 0.04, ring: 0.05, pinky: 0.06 };
          rightSplay = 1.5;
          rightTipGlow = 0.95;
        } else {
          const sp = Math.min(1, (st - 1.15) / 0.26);
          const ease = 1 - Math.pow(1 - sp, 3);
          leftPos.set(-0.22 + ease * 0.06, 0.02 - ease * 0.26, -0.44 - ease * 0.14);
          leftQuat = this._makeFirstPersonWristQuat(1.52 - ease * 1.15, -0.2, -0.1);
          leftCurls = { thumb: 0.12, index: 0.08, middle: 0.08, ring: 0.1, pinky: 0.12 };
          leftSplay = 1.3;

          rightPos.set(0.22 - ease * 0.06, 0.02 - ease * 0.26, -0.44 - ease * 0.14);
          rightQuat = this._makeFirstPersonWristQuat(1.52 - ease * 1.15, 0.2, 0.1);
          rightCurls = { thumb: 0.12, index: 0.08, middle: 0.08, ring: 0.1, pinky: 0.12 };
          rightSplay = 1.3;
          rightTipGlow = 1.0;
        }
      } else if (this.skillPose === 'kamehameha') {
        // 👐 龟派气功：0~0.80s 双掌一上一下聚拢在右侧胸腹间搓蓝球 -> 0.80s+ 双掌并齐猛推正前方轰出巨炮！
        const st = this.skillPoseElapsed;
        if (st < 0.80) {
          const vib = Math.sin(elapsed * 44) * 0.005;
          leftPos.set(0.06 + vib, -0.17, -0.42);
          leftQuat = this._makeFirstPersonWristQuat(0.65, -1.15, -0.55);
          leftCurls = { thumb: 0.24, index: 0.28, middle: 0.30, ring: 0.32, pinky: 0.34 };
          leftSplay = 1.3;

          rightPos.set(0.16 - vib, -0.22, -0.42);
          rightQuat = this._makeFirstPersonWristQuat(0.65, 1.15, 2.55);
          rightCurls = { thumb: 0.24, index: 0.28, middle: 0.30, ring: 0.32, pinky: 0.34 };
          rightSplay = 1.3;
          rightTipGlow = Math.min(1, st / 0.80);
        } else {
          const fireT = st - 0.80;
          const thrust = 1 - Math.pow(1 - Math.min(1, fireT / 0.16), 3);
          const vib = Math.sin(elapsed * 52) * 0.005;
          leftPos.set(-0.085, -0.16 + vib, -0.44 - thrust * 0.17);
          leftQuat = this._makeFirstPersonWristQuat(1.52, -0.12, -0.18);
          leftCurls = { thumb: 0.12, index: 0.10, middle: 0.10, ring: 0.12, pinky: 0.14 };
          leftSplay = 1.48;
          leftMandala = 0.35;

          rightPos.set(0.085, -0.16 - vib, -0.44 - thrust * 0.17);
          rightQuat = this._makeFirstPersonWristQuat(1.52, 0.12, 0.18);
          rightCurls = { thumb: 0.12, index: 0.10, middle: 0.10, ring: 0.12, pinky: 0.14 };
          rightSplay = 1.48;
          rightTipGlow = 1.0;
        }
      } else if (this.skillPose === 'elbow') {
        // ❄️ 黑龙江省重肘出击！3 阶段暴烈横肘动作：
        // 0~0.28s 双拳抱肘拉满右侧蓄力 -> 0.28~0.50s 右前臂铁拳猛烈向左横扫砸碎画面 -> 0.50s+ 霸气低垂震颤收势！
        const st = this.skillPoseElapsed;
        if (st < 0.28) {
          const cp = st / 0.28;
          const vib = Math.sin(elapsed * 46) * 0.005;
          leftPos.set(-0.14 - cp * 0.06, -0.19 + vib, -0.44);
          leftQuat = this._makeFirstPersonWristQuat(1.05, -0.52, -0.55);
          leftCurls = { thumb: 0.88, index: 0.98, middle: 1.0, ring: 1.0, pinky: 1.0 };
          leftSplay = 0.05;

          rightPos.set(0.24 + cp * 0.16, -0.14 + cp * 0.06 - vib, -0.42 + cp * 0.06);
          rightQuat = this._makeFirstPersonWristQuat(0.35, 1.22, 1.48);
          rightCurls = { thumb: 0.88, index: 0.98, middle: 1.0, ring: 1.0, pinky: 1.0 };
          rightSplay = 0.05;
          rightTipGlow = cp;
        } else if (st < 0.52) {
          const sp = (st - 0.28) / 0.24;
          const ease = 1 - Math.pow(1 - sp, 3);
          leftPos.set(-0.26, -0.24, -0.44);
          leftQuat = this._makeFirstPersonWristQuat(0.82, -0.75, -0.7);
          leftCurls = { thumb: 0.88, index: 0.98, middle: 1.0, ring: 1.0, pinky: 1.0 };

          // Violent right-to-left horizontal elbow sweep across screen center!
          rightPos.set(0.38 - ease * 0.62, -0.09 - ease * 0.05, -0.38 - Math.sin(ease * Math.PI) * 0.16);
          rightQuat = this._makeFirstPersonWristQuat(0.22, 1.25 - ease * 2.25, 1.52);
          rightCurls = { thumb: 0.90, index: 1.0, middle: 1.0, ring: 1.0, pinky: 1.0 };
          rightTipGlow = 1.0;
        } else {
          const vib = Math.sin(elapsed * 24) * 0.004;
          leftPos.set(-0.18, -0.22 + vib, -0.46);
          leftQuat = this._makeFirstPersonWristQuat(0.98, -0.42, -0.48);
          leftCurls = { thumb: 0.88, index: 0.98, middle: 1.0, ring: 1.0, pinky: 1.0 };

          rightPos.set(-0.12, -0.15 - vib, -0.45);
          rightQuat = this._makeFirstPersonWristQuat(0.25, -0.88, 1.48);
          rightCurls = { thumb: 0.88, index: 0.98, middle: 1.0, ring: 1.0, pinky: 1.0 };
          rightTipGlow = 0.4;
        }
      } else if (isMouseDrawing || portalState === 'CHARGING') {
        // Left Hand: Kamar-Taj open-palm anchor with spinning golden Mandala facing forward!
        leftPos.set(-0.23, -0.17 + breath * 0.6, -0.56);
        leftQuat = this._makeFirstPersonWristQuat(1.22, -0.25, -0.18);
        leftCurls = { thumb: 0.06, index: 0.05, middle: 0.05, ring: 0.07, pinky: 0.09 };
        leftSplay = 1.45;
        leftMandala = 0.8 + chargeProgress * 0.2;

        // Right Hand: Classic Doctor Strange Two-Finger Sling Ring casting pose tracking mouse circle!
        const mx = (mouseNorm.x - 0.5) * 0.66;
        const my = -(mouseNorm.y - 0.5) * 0.44 - 0.14;
        rightPos.set(mx, my, -0.56);
        rightQuat = this._makeFirstPersonWristQuat(1.18 + my * 0.35, 0.3 - mx * 0.5, 0.22 - mx * 0.4);
        rightCurls = { thumb: 0.62, index: 0.05, middle: 0.06, ring: 0.92, pinky: 0.96 };
        rightSplay = 0.4;
        rightTipGlow = 0.96;
      } else if (this.fistTimer > 0) {
        // Crisp clenched fist snapping the portal shut
        rightPos.set(0.18, -0.16, -0.54);
        rightQuat = this._makeFirstPersonWristQuat(1.15, 0.35, 0.28);
        rightCurls = { thumb: 0.85, index: 0.98, middle: 1.0, ring: 1.0, pinky: 1.0 };
        rightSplay = 0.2;
      } else if (this.flickTimer > 0) {
        // Arcane wrist flick for random scene swap
        const f = Math.sin((this.flickTimer / 0.44) * Math.PI);
        rightPos.set(0.2 + f * 0.14, -0.18 + f * 0.06, -0.55);
        rightQuat = this._makeFirstPersonWristQuat(1.12, 0.35 - f * 0.72, 0.25 - f * 0.42);
        rightCurls = { thumb: 0.1, index: 0.05, middle: 0.06, ring: 0.12, pinky: 0.16 };
        rightSplay = 1.5;
        rightTipGlow = 0.88 * f;
      } else if (portalState === 'OPEN') {
        // Mystic open-palm framing stance facing the glowing portal!
        leftPos.set(-0.29 + walkX, -0.22 + breath + walkY, -0.56);
        leftQuat = this._makeFirstPersonWristQuat(1.15, -0.45, -0.35);
        leftCurls = { thumb: 0.08, index: 0.06, middle: 0.06, ring: 0.08, pinky: 0.1 };
        leftSplay = 1.35;
        leftMandala = 0.42;

        rightPos.set(0.29 - walkX, -0.22 - breath + walkY, -0.56);
        rightQuat = this._makeFirstPersonWristQuat(1.15, 0.45, 0.35);
        rightCurls = { thumb: 0.08, index: 0.06, middle: 0.06, ring: 0.08, pinky: 0.1 };
        rightSplay = 1.35;
        rightTipGlow = 0.4;
      }

      this.leftHand.applyProceduralPose(leftPos, leftQuat, leftCurls, leftSplay, clampedDt, elapsed, {
        mandalaOpacity: leftMandala,
        tipGlow: portalState === 'OPEN' ? 0.25 : 0,
        slingGlow: 0.32 + magicEnergy * 1.25,
        thumbHook: leftThumbHook,
        hideCuff,
      });

      this.rightHand.applyProceduralPose(rightPos, rightQuat, rightCurls, rightSplay, clampedDt, elapsed, {
        mandalaOpacity: 0,
        tipGlow: rightTipGlow,
        slingGlow: 0.32 + magicEnergy * 1.25,
        thumbHook: rightThumbHook,
        hideCuff,
      });

      this.activeCastingTipLocal.copy(this.rightHand.getIndexTipLocal());
    }

    getCastingTipWorld(camera, targetVec) {
      return targetVec.copy(this.activeCastingTipLocal).applyMatrix4(camera.matrixWorld);
    }
  }

  window.FirstPersonHandsRig = FirstPersonHandsRig;
})();
