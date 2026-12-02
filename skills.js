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

  // Ultra-Crisp 512x256 HD Callout Texture specifically for bold, razor-sharp 「肘击！」 orbiting text!
  function createCrispElbowWordTexture(text, fillTop, fillBot, glowColor) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    const cx = 256;
    const cy = 132;

    // Subtle localized halo behind text (does NOT wash out legibility!)
    const g = ctx.createRadialGradient(cx, cy, 18, cx, cy, 210);
    g.addColorStop(0.0, glowColor);
    g.addColorStop(0.55, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = '900 128px "Microsoft YaHei", "PingFang SC", "SimHei", sans-serif';

    // 1) Heavy pitch-black contrast outline so text is 100% razor-sharp against bright explosions & skies!
    ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 24;
    ctx.strokeStyle = '#070a14';
    ctx.strokeText(text, cx, cy);

    // 2) Crisp bright white inner rim
    ctx.shadowBlur = 0;
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#ffffff';
    ctx.strokeText(text, cx, cy);

    // 3) Vivid gradient fill
    const tg = ctx.createLinearGradient(0, 56, 0, 206);
    tg.addColorStop(0.0, fillTop);
    tg.addColorStop(1.0, fillBot);
    ctx.fillStyle = tg;
    ctx.fillText(text, cx, cy);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // AAA Luxury Holographic Arcane Medallion Texture (replaces cheap flat emojis with refined 3A emblems!)
  function createLuxuryHoloEmblem(label, ringColor, gradTop, gradBot, glowRgba, fontSize = 112) {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 384;
    const ctx = c.getContext('2d');
    const mid = 192;

    // Subtle localized halo
    const halo = ctx.createRadialGradient(mid, mid, 50, mid, mid, 186);
    halo.addColorStop(0.0, glowRgba);
    halo.addColorStop(0.68, glowRgba.replace(/[\d.]+\)$/, '0.18)'));
    halo.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 384, 384);

    // Smoked glass medallion core so foreground emblem pops with luxury contrast!
    ctx.beginPath();
    ctx.arc(mid, mid, 134, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 8, 18, 0.72)';
    ctx.fill();

    // Precision double concentric arcane-hologram rings + cardinal ticks
    ctx.strokeStyle = ringColor;
    ctx.shadowColor = ringColor;
    ctx.shadowBlur = 16;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(mid, mid, 140, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mid, mid, 124, 0, Math.PI * 2);
    ctx.stroke();

    // 8 diamond compass accents
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rx = mid + Math.cos(a) * 140;
      const ry = mid + Math.sin(a) * 140;
      ctx.beginPath();
      ctx.arc(rx, ry, i % 2 === 0 ? 5.5 : 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp beveled center glyph / calligraphy
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = `900 ${fontSize}px "Microsoft YaHei", "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;

    if (gradTop && gradBot) {
      ctx.shadowBlur = 10;
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.lineWidth = 14;
      ctx.strokeStyle = '#0a0812';
      ctx.strokeText(label, mid, mid + 4);

      ctx.shadowBlur = 0;
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(label, mid, mid + 4);

      const tg = ctx.createLinearGradient(0, mid - 72, 0, mid + 72);
      tg.addColorStop(0.0, gradTop);
      tg.addColorStop(1.0, gradBot);
      ctx.fillStyle = tg;
      ctx.fillText(label, mid, mid + 4);
    } else {
      ctx.shadowColor = ringColor;
      ctx.shadowBlur = 18;
      ctx.fillText(label, mid, mid + 4);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // AAA Custom GLSL Fresnel + Turbulent Energy Blast Dome Shader!
  function createFresnelBlastShader(innerHex = 0x38d8ff, rimHex = 0xffffff) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAlpha: { value: 0 },
        uInner: { value: new THREE.Color(innerHex) },
        uRim: { value: new THREE.Color(rimHex) },
      },
      vertexShader: `
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        varying vec2 vUv;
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
        uniform vec3 uInner;
        uniform vec3 uRim;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        varying vec2 vUv;
        void main() {
          if (uAlpha < 0.01) discard;
          float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
          float fresnel = pow(1.0 - ndv, 2.2);
          float bands = sin(vUv.y * 26.0 - uTime * 18.0 + sin(vUv.x * 16.0) * 1.5) * 0.5 + 0.5;
          vec3 col = mix(uInner, uRim, clamp(fresnel * 1.15 + bands * 0.28, 0.0, 1.0));
          float alpha = clamp((0.12 + fresnel * 0.92 + bands * 0.16) * uAlpha, 0.0, 0.96);
          gl_FragColor = vec4(col * 1.45, alpha);
        }
      `,
    });
  }

  // Build Exact 3-View Orthographic Sculpted 3D Milk-Frog Character (奶蛙) matching Front/Side/Back turnaround!
  function createMilkFrog3D() {
    const frog = new THREE.Group();

    // Helper: smooth Catmull-Rom interpolation across control slices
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

    // 1) Exact 3-View Turnaround Cross-Sections (t=0 bottom crotch y=0.45 .. t=1.0 top of dome head y=1.90)
    // Measured directly from Front (rx), Side (zF front, zB back), and Back views!
    const BODY_SLICES = [
      { t: 0.00, y: 0.45, rx: 0.00, zF:  0.04, zB:  0.04 }, // bottom pole
      { t: 0.05, y: 0.47, rx: 0.25, zF:  0.22, zB: -0.14 }, // rounded lower crotch
      { t: 0.14, y: 0.56, rx: 0.44, zF:  0.37, zB: -0.27 }, // plump bottom curve
      { t: 0.28, y: 0.74, rx: 0.52, zF:  0.47, zB: -0.34 }, // lower belly & round butt peak
      { t: 0.42, y: 0.94, rx: 0.53, zF:  0.48, zB: -0.34 }, // widest chubby pear belly!
      { t: 0.56, y: 1.16, rx: 0.47, zF:  0.40, zB: -0.32 }, // upper belly tapering gently
      { t: 0.68, y: 1.35, rx: 0.37, zF:  0.27, zB: -0.27 }, // smooth shoulders/upper chest
      { t: 0.78, y: 1.50, rx: 0.27, zF:  0.19, zB: -0.21 }, // slight concave throat in side view!
      { t: 0.87, y: 1.65, rx: 0.22, zF:  0.23, zB: -0.17 }, // cute slight snout & jaw
      { t: 0.93, y: 1.76, rx: 0.19, zF:  0.20, zB: -0.14 }, // eye level narrow head
      { t: 0.98, y: 1.86, rx: 0.12, zF:  0.11, zB: -0.07 }, // smooth rounded crown
      { t: 1.00, y: 1.90, rx: 0.00, zF:  0.02, zB:  0.02 }, // top pole
    ];

    // Build seamless 48x48 parametric loft BufferGeometry with clean (u = angle around Y, v = t) UVs!
    const segU = 48;
    const segV = 48;
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV; // 0 = bottom, 1 = top
      const s = sampleSlices(BODY_SLICES, v);
      const zMid = (s.zF + s.zB) * 0.5;
      const rz = Math.max(0, (s.zF - s.zB) * 0.5);

      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU; // u=0.5 is dead-center FRONT (+Z) so there is zero UV seam on the belly!
        const phi = (u - 0.5) * Math.PI * 2; // phi=0 => +Z front, phi=±PI => -Z back
        const x = s.rx * Math.sin(phi);
        const z = zMid + rz * Math.cos(phi);
        positions.push(x, s.y, z);
        uvs.push(u, v);
      }
    }

    const row = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * row + iu;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, b, d);
        indices.push(a, d, c);
      }
    }

    const bodyGeo = new THREE.BufferGeometry();
    bodyGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    bodyGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    bodyGeo.setIndex(indices);
    bodyGeo.computeVertexNormals();

    // 2) Crisp 512x512 Body Texture (u=0.5 is dead-center FRONT +Z; canvasY=0 is TOP head v=1!)
    const bodyCanvas = document.createElement('canvas');
    bodyCanvas.width = 512;
    bodyCanvas.height = 512;
    const bctx = bodyCanvas.getContext('2d');

    // Warm creamy buttercup yellow gradient matching 3-view turnaround
    const bg = bctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0.0, '#ffea66');
    bg.addColorStop(0.32, '#ffd83d');
    bg.addColorStop(0.70, '#ffbd26');
    bg.addColorStop(1.0, '#eb9f18');
    bctx.fillStyle = bg;
    bctx.fillRect(0, 0, 512, 512);

    // HUGE crisp pale ivory-cream oval belly patch centered at front (u=0.5 -> cx=256, v=0.39 -> cy=312)!
    bctx.save();
    bctx.translate(256, 314);
    bctx.scale(1.18, 1.02);
    const bellyGrad = bctx.createLinearGradient(0, -108, 0, 108);
    bellyGrad.addColorStop(0.0, '#fbf2df');
    bellyGrad.addColorStop(0.58, '#f5e4c3');
    bellyGrad.addColorStop(1.0, '#dfc190');
    bctx.fillStyle = bellyGrad;
    bctx.shadowColor = 'rgba(255, 212, 64, 0.75)';
    bctx.shadowBlur = 10;
    bctx.beginPath();
    bctx.arc(0, 0, 104, 0, Math.PI * 2);
    bctx.fill();
    bctx.restore();

    const bodyTex = new THREE.CanvasTexture(bodyCanvas);
    bodyTex.encoding = THREE.sRGBEncoding;

    // Smooth Yellow -> Dark Olive-Brown Gradient Texture for Arms/Hands AND Legs/Feet!
    const limbCanvas = document.createElement('canvas');
    limbCanvas.width = 64;
    limbCanvas.height = 256;
    const lctx = limbCanvas.getContext('2d');
    const lg = lctx.createLinearGradient(0, 0, 0, 256);
    lg.addColorStop(0.0, '#ffd43b');
    lg.addColorStop(0.62, '#f7b924');
    lg.addColorStop(0.80, '#a88128');
    lg.addColorStop(0.92, '#534923');
    lg.addColorStop(1.0, '#3e361a');
    lctx.fillStyle = lg;
    lctx.fillRect(0, 0, 64, 256);
    const limbTex = new THREE.CanvasTexture(limbCanvas);
    limbTex.encoding = THREE.sRGBEncoding;

    const bodyMat = new THREE.MeshStandardMaterial({
      map: bodyTex,
      roughness: 0.62,
      metalness: 0.02,
      emissive: new THREE.Color(0x523905),
      emissiveIntensity: 0.25,
    });
    const limbMat = new THREE.MeshStandardMaterial({
      map: limbTex,
      roughness: 0.62,
      metalness: 0.02,
      emissive: new THREE.Color(0x4a3306),
      emissiveIntensity: 0.22,
    });
    const oliveMat = new THREE.MeshStandardMaterial({
      color: 0x453d1e,
      roughness: 0.64,
      metalness: 0.04,
      emissive: new THREE.Color(0x1a1609),
      emissiveIntensity: 0.2,
    });
    const eyeGreenMat = new THREE.MeshStandardMaterial({
      color: 0x76c963,
      roughness: 0.2,
      metalness: 0.04,
      emissive: new THREE.Color(0x244f1c),
      emissiveIntensity: 0.35,
    });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x07090a, roughness: 0.1, metalness: 0.1 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const mouthMat = new THREE.MeshBasicMaterial({ color: 0x4a3818 });

    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    frog.add(bodyMesh);

    // 3) Iconic High-Set Vivid Lime-Green Frog Eyes + Big Glossy Black Pupils + Crisp White Glint!
    [-1, 1].forEach((side) => {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.118, 1.74, 0.152);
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

      frog.add(eyeGroup);
    });

    // 4) Gentle Subtle Flat Smile Line cleanly ON the front face surface right beneath eyes!
    const mouthCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.072, 1.644, 0.223),
      new THREE.Vector3(0.0, 1.635, 0.240),
      new THREE.Vector3(0.072, 1.644, 0.223),
    ]);
    const mouthMesh = new THREE.Mesh(new THREE.TubeGeometry(mouthCurve, 12, 0.008, 6, false), mouthMat);
    frog.add(mouthMesh);

    // 5) Hanging Curved Side Arms with Smooth Yellow -> Olive-Brown Gradient + Hanging Dark Hands!
    // Matches Front, Side, and Back views 1:1 (curving down the outer silhouette of the chubby belly!)
    const shoulderMat = new THREE.MeshStandardMaterial({
      color: 0xffd43b,
      roughness: 0.62,
      metalness: 0.02,
      emissive: new THREE.Color(0x4a3306),
      emissiveIntensity: 0.22,
    });
    [-1, 1].forEach((side) => {
      // Smooth rounded shoulder cap blending arm into pear body
      const shCap = new THREE.Mesh(new THREE.SphereGeometry(0.136, 12, 10), shoulderMat);
      shCap.position.set(side * 0.34, 1.32, 0.02);
      frog.add(shCap);

      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.34, 1.32, 0.02),
        new THREE.Vector3(side * 0.56, 1.10, 0.03),
        new THREE.Vector3(side * 0.61, 0.84, 0.06),
        new THREE.Vector3(side * 0.55, 0.61, 0.09),
      ]);
      // Build tapered tube along armCurve with clean V=0 (shoulder) -> V=1 (wrist) for yellow->brown gradient!
      const tSegs = 22;
      const rSegs = 14;
      const aPos = [];
      const aUvs = [];
      const aIdx = [];
      const frames = armCurve.computeFrenetFrames(tSegs, false);
      for (let i = 0; i <= tSegs; i++) {
        const u = i / tSegs;
        const pt = armCurve.getPointAt(u);
        const rad = 0.135 * (1 - u * 0.36) + Math.sin(u * Math.PI) * 0.018;
        const N = frames.normals[i];
        const B = frames.binormals[i];
        for (let j = 0; j <= rSegs; j++) {
          const ang = (j / rSegs) * Math.PI * 2;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          aPos.push(
            pt.x + rad * (ca * N.x + sa * B.x),
            pt.y + rad * (ca * N.y + sa * B.y),
            pt.z + rad * (ca * N.z + sa * B.z)
          );
          // CanvasY=0 is V=1 (yellow shoulder), CanvasY=256 is V=0 (olive wrist)!
          aUvs.push(j / rSegs, 1 - u);
        }
      }
      const aRow = rSegs + 1;
      for (let i = 0; i < tSegs; i++) {
        for (let j = 0; j < rSegs; j++) {
          const a = i * aRow + j;
          const b = a + 1;
          const c = a + aRow;
          const d = c + 1;
          aIdx.push(a, b, d, a, d, c);
        }
      }
      const armGeo = new THREE.BufferGeometry();
      armGeo.setAttribute('position', new THREE.Float32BufferAttribute(aPos, 3));
      armGeo.setAttribute('uv', new THREE.Float32BufferAttribute(aUvs, 2));
      armGeo.setIndex(aIdx);
      armGeo.computeVertexNormals();
      frog.add(new THREE.Mesh(armGeo, limbMat));

      // Dark Olive-Brown Hanging Hand + 4 Short Stubby Fingers curling slightly inward at hips!
      const handGroup = new THREE.Group();
      handGroup.position.set(side * 0.54, 0.58, 0.095);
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
      frog.add(handGroup);
    });

    // 6) Tapered Conical Yellow Legs -> Olive-Brown Ankles -> Flat Forward-Pointing Feet (1:1 3-view match!)
    [-1, 1].forEach((side) => {
      const legSegs = 16;
      const legRadSegs = 16;
      const lPos = [];
      const lUvs = [];
      const lIdx = [];
      for (let i = 0; i <= legSegs; i++) {
        const u = i / legSegs; // 0 = top thigh (y=0.58), 1 = ankle (y=0.05)
        const ly = 0.58 - u * 0.53;
        const lx = side * (0.24 + u * 0.055);
        const lz = 0.02 - Math.sin(u * Math.PI) * 0.02;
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
          const a = i * lRow + j;
          const b = a + 1;
          const c = a + lRow;
          const d = c + 1;
          lIdx.push(a, b, d, a, d, c);
        }
      }
      const legGeo = new THREE.BufferGeometry();
      legGeo.setAttribute('position', new THREE.Float32BufferAttribute(lPos, 3));
      legGeo.setAttribute('uv', new THREE.Float32BufferAttribute(lUvs, 2));
      legGeo.setIndex(lIdx);
      legGeo.computeVertexNormals();
      frog.add(new THREE.Mesh(legGeo, limbMat));

      // Flat wide olive-brown frog foot pointing cleanly forward (+Z) like the side & front views!
      const footGroup = new THREE.Group();
      footGroup.position.set(side * 0.295, 0.035, 0.11);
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
      frog.add(footGroup);
    });

    return frog;
  }
  window.createMilkFrog3D = createMilkFrog3D;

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

  // Swirling High-Speed Tornado Cyclone Shader (for 《生死狙击》-style 3rd-person spinning Elbow Ultimate!)
  function createCycloneVortexShader() {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAlpha: { value: 0 },
        uSpin: { value: 0 },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uSpin;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float twist = uv.y * 5.2 + uSpin * 0.4;
          float wobble = sin(uv.y * 14.0 - uTime * 28.0) * 0.08 * uv.y;
          float c = cos(twist);
          float s = sin(twist);
          vec2 xz = vec2(p.x * c - p.z * s, p.x * s + p.z * c) * (1.0 + wobble);
          p.x = xz.x;
          p.z = xz.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          if (uAlpha < 0.01) discard;
          float ribbon1 = pow(sin(vUv.x * 25.1327 + vUv.y * 16.0 - uTime * 34.0) * 0.5 + 0.5, 2.4);
          float ribbon2 = pow(sin(vUv.x * 50.2655 - vUv.y * 22.0 - uTime * 48.0) * 0.5 + 0.5, 3.0);
          float vFade = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.76, 1.0, vUv.y));
          vec3 ice = vec3(0.24, 0.85, 1.0);
          vec3 white = vec3(0.95, 0.99, 1.0);
          vec3 gold = vec3(1.0, 0.78, 0.28);
          vec3 col = ice * (0.45 + ribbon1 * 1.35) + white * ribbon2 * 1.45 + gold * pow(ribbon1 * ribbon2, 1.5) * 1.2;
          float alpha = clamp((0.18 + ribbon1 * 0.75 + ribbon2 * 0.65) * vFade * uAlpha, 0.0, 0.96);
          gl_FragColor = vec4(col, alpha);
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
      this.cameraOverride = {
        active: false,
        pos: new THREE.Vector3(),
        lookAt: new THREE.Vector3(),
        roll: 0,
      };

      this.origin = new THREE.Vector3();
      this.forward = new THREE.Vector3(0, 0, -1);
      this.right = new THREE.Vector3(1, 0, 0);
      this.up = new THREE.Vector3(0, 1, 0);

      this.skillLight = new THREE.PointLight(0x55e6ff, 0, 36);
      this.group.add(this.skillLight);

      // Shared AAA volumetric shockwave burst ring fired on impact skills for physical 3D punch!
      this.burstRingMat = new THREE.MeshBasicMaterial({
        color: 0xffcc44,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.burstRing = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.05, 40), this.burstRingMat);
      this.burstRing.visible = false;
      this.group.add(this.burstRing);
      this.burstRingLife = 0;

      this._buildBeamRig();
      this._buildGunPool();
      this._buildThumbsPool();
      this._buildCrossX();
      this._buildSixPool();
      this._buildShieldRig();
      this._buildMemeBarragePool();
      this._buildNamasteRig();
      this._buildSpiderWebRig();
      this._buildOkStampRig();
      this._buildShushRig();
      this._buildSpiritBombRig();
      this._buildElbowRig();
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

    // 3) AAA Luxury Golden Hologram Thumbs-Up Medallion Barrage Pool (38 projectiles!)
    _buildThumbsPool() {
      const texA = createLuxuryHoloEmblem('👍', '#ffd24d', null, null, 'rgba(255,195,40,0.75)', 142);
      const texB = createLuxuryHoloEmblem('关注+1', '#ffe885', '#ffffff', '#ff9918', 'rgba(255,180,35,0.72)', 74);
      this.thumbsPool = [];
      for (let i = 0; i < 38; i++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: i % 3 === 0 ? texB : texA, transparent: true, opacity: 0, depthWrite: false })
        );
        sp.visible = false;
        this.group.add(sp);
        this.thumbsPool.push({
          sprite: sp,
          vel: new THREE.Vector3(),
          life: 0,
          maxLife: 1.3,
          baseScale: 0.85,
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

    // 5) AAA Holographic 3D-Beveled 666 Overdrive Barrage Pool (Single = 24, Two-Hand Overdrive = 68!)
    _buildSixPool() {
      const texGold = createLuxuryHoloEmblem('666', '#ffbe38', '#fffef0', '#ff7414', 'rgba(255,175,30,0.75)', 106);
      const texHyper = createLuxuryHoloEmblem('666', '#ff40a8', '#ffffff', '#ff1878', 'rgba(255,40,140,0.78)', 110);
      const texCyan = createLuxuryHoloEmblem('666', '#46ecff', '#ffffff', '#00a8ff', 'rgba(40,220,255,0.75)', 108);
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

    // 8) Shared Zero-GC Meme Sprite Barrage Pool (reused by ThumbsDown, Namaste, Heart/V50, Peace, SpiritBomb gather!)
    _buildMemeBarragePool() {
      this.memeTextures = {
        thumbsdownA: createLuxuryHoloEmblem('👎', '#c44dff', null, null, 'rgba(180,35,255,0.78)', 142),
        thumbsdownB: createLuxuryHoloEmblem('差评', '#ff3b78', '#ffe8ff', '#a818ff', 'rgba(215,35,140,0.78)', 92),
        heartPink:   createLuxuryHoloEmblem('💖', '#ff6cc4', null, null, 'rgba(255,85,180,0.78)', 140),
        money50:     createLuxuryHoloEmblem('¥50', '#ffcf45', '#fffef0', '#ff6200', 'rgba(255,190,40,0.82)', 98),
        v50:         createLuxuryHoloEmblem('V我50', '#ff52a8', '#ffffff', '#ff2278', 'rgba(255,60,155,0.82)', 72),
        starGold:    createEmojiSpriteTexture('✦', 'rgba(255,220,85,0.98)', '#ffffff', '#ff9900', 142),
        spiritStar:  createEmojiSpriteTexture('✦', 'rgba(90,235,255,0.98)', '#ffffff', '#1a9cff', 135),
      };

      this.memePool = [];
      for (let i = 0; i < 48; i++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.memeTextures.thumbsdownA,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          })
        );
        sp.visible = false;
        this.group.add(sp);
        this.memePool.push({
          sprite: sp,
          vel: new THREE.Vector3(),
          target: new THREE.Vector3(),
          mode: 'fly', // 'fly' | 'suck'
          life: 0,
          maxLife: 1.4,
          baseScale: 0.9,
          gravity: 0,
        });
      }
    }

    // 9) Namaste Cyber Wooden Fish + Golden Buddha Halo Rig!
    _buildNamasteRig() {
      this.namasteGroup = new THREE.Group();
      this.namasteGroup.visible = false;

      this.buddhaHaloMat = new THREE.MeshBasicMaterial({
        color: 0xffcf48,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.buddhaHaloOuter = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.08, 10, 48), this.buddhaHaloMat);
      this.buddhaHaloInner = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.055, 10, 36), this.buddhaHaloMat);
      this.namasteGroup.add(this.buddhaHaloOuter, this.buddhaHaloInner);

      // Glowing Cyber Wooden Fish centerpiece
      this.woodfishSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createEmojiSpriteTexture('🪵', 'rgba(255,195,45,0.98)', null, null, 152),
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      this.woodfishSprite.scale.setScalar(1.9);
      this.namasteGroup.add(this.woodfishSprite);

      this.namasteWaveMat = new THREE.MeshBasicMaterial({
        color: 0xffe680,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.namasteWave = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.09, 8, 36), this.namasteWaveMat);
      this.namasteGroup.add(this.namasteWave);

      this.namasteBeatIdx = 0;
      this.group.add(this.namasteGroup);
    }

    // 10) Spider-Man High-Speed 3D Geometric Web Trap!
    _buildSpiderWebRig() {
      this.webGroup = new THREE.Group();
      this.webGroup.visible = false;

      // Build 12 radial spokes + 5 concentric silk rings into a single zero-drawcall-overhead LineSegments!
      const pts = [];
      const spokes = 12;
      const rings = 5;
      const maxR = 4.4;
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * Math.PI * 2;
        pts.push(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * maxR, Math.sin(a) * maxR, 0));
      }
      for (let rIdx = 1; rIdx <= rings; rIdx++) {
        const rad = (rIdx / rings) * maxR;
        for (let i = 0; i < spokes; i++) {
          const a1 = (i / spokes) * Math.PI * 2;
          const a2 = ((i + 1) / spokes) * Math.PI * 2;
          pts.push(
            new THREE.Vector3(Math.cos(a1) * rad, Math.sin(a1) * rad, 0),
            new THREE.Vector3(Math.cos(a2) * rad, Math.sin(a2) * rad, 0)
          );
        }
      }
      const webGeo = new THREE.BufferGeometry().setFromPoints(pts);
      this.webLineMat = new THREE.LineBasicMaterial({
        color: 0xf2fbff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.webNet = new THREE.LineSegments(webGeo, this.webLineMat);
      this.webGroup.add(this.webNet);

      // Tether strand shooting straight from player's wrist to the web center!
      const strandPts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)];
      this.webStrandMat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.webStrand = new THREE.Line(new THREE.BufferGeometry().setFromPoints(strandPts), this.webStrandMat);
      this.group.add(this.webStrand);
      this.webStrand.visible = false;

      this.group.add(this.webGroup);
    }

    // 11) OK Pinch Snap -> Giant Golden 「拿捏」 Seal Stamp + Shock Rings!
    _buildOkStampRig() {
      this.okGroup = new THREE.Group();
      this.okGroup.visible = false;

      this.okStampSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createLuxuryHoloEmblem('拿捏', '#ffcf48', '#ffffff', '#ff7b00', 'rgba(255,185,35,0.85)', 104),
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      this.okStampSprite.scale.setScalar(3.4);
      this.okGroup.add(this.okStampSprite);

      this.okRings = [];
      for (let i = 0; i < 3; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: i === 0 ? 0xffffff : 0xffbe38,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4 + i * 0.65, 0.08, 10, 40), mat);
        this.okGroup.add(ring);
        this.okRings.push(ring);
      }
      this.okSnapped = false;
      this.group.add(this.okGroup);
    }

    // 12) Shush Time-Stop Crystalline Ice Dome + Giant 🔇 Rune!
    _buildShushRig() {
      this.shushGroup = new THREE.Group();
      this.shushGroup.visible = false;

      this.shushDomeMat = new THREE.MeshBasicMaterial({
        color: 0x4de8ff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.shushDome = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), this.shushDomeMat);
      this.shushGroup.add(this.shushDome);

      this.shushRingMat = new THREE.MeshBasicMaterial({
        color: 0xaef6ff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.shushRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.075, 10, 48), this.shushRingMat);
      this.shushGroup.add(this.shushRing);

      this.shushRune = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createEmojiSpriteTexture('🔇', 'rgba(70,230,255,0.98)', null, null, 152),
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      this.shushRune.scale.setScalar(2.8);
      this.shushGroup.add(this.shushRune);

      this.group.add(this.shushGroup);
    }

    // 13) Overhead Spirit Bomb (元气弹) Sphere + Twin Energy Rings + Detonation Blast!
    _buildSpiritBombRig() {
      this.spiritGroup = new THREE.Group();
      this.spiritGroup.visible = false;

      this.spiritCoreMat = new THREE.MeshBasicMaterial({
        color: 0xe6fbff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.spiritCore = new THREE.Mesh(new THREE.SphereGeometry(1.0, 28, 20), this.spiritCoreMat);

      this.spiritAuraMat = new THREE.MeshBasicMaterial({
        color: 0x1e9eff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.spiritAura = new THREE.Mesh(new THREE.SphereGeometry(1.38, 28, 20), this.spiritAuraMat);

      this.spiritRing1 = new THREE.Mesh(
        new THREE.TorusGeometry(1.65, 0.065, 10, 44),
        new THREE.MeshBasicMaterial({
          color: 0x8ef2ff,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.spiritRing2 = new THREE.Mesh(
        new THREE.TorusGeometry(1.95, 0.055, 10, 44),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.spiritRing2.rotation.x = Math.PI * 0.45;

      this.spiritGroup.add(this.spiritCore, this.spiritAura, this.spiritRing1, this.spiritRing2);
      this.spiritDetonated = false;
      this.spiritTargetPos = new THREE.Vector3();
      this.spiritStartPos = new THREE.Vector3();
      this.group.add(this.spiritGroup);
    }

    // 14) 《生死狙击》3rd-Person Spinning 3D Milk-Frog (奶蛙) Cyclone + 44 Ultra-Crisp Varied-Size 「肘击！」 + Climax Blast!
    _buildElbowRig() {
      this.elbowGroup = new THREE.Group();
      this.elbowGroup.visible = false;

      // 1) Studio-Sculpted 3D Frog.glb (Milk-Frog Butter-Yellow palette) spinning prominently in the cyclone!
      this.elbowAvatar = new THREE.Group();
      this.milkFrog = createMilkFrog3D();
      this.milkFrog.scale.setScalar(1.08);
      this.elbowAvatar.add(this.milkFrog);

      const gltfLoader = window.PBRKit?.getGLTFLoader?.() || (THREE.GLTFLoader ? new THREE.GLTFLoader() : null);
      if (gltfLoader) {
        gltfLoader.load(
          'assets/models/Frog.glb',
          (gltf) => {
            const studioFrog = gltf.scene;
            if (window.applyMilkFrogPalette) {
              window.applyMilkFrogPalette(studioFrog);
            } else {
              studioFrog.traverse((o) => {
                if (o.isMesh && o.material) {
                  const m = o.material.clone();
                  if ((m.name || '').toLowerCase().includes('green')) m.color.setHex(0xf8cb3e);
                  if ((m.name || '').toLowerCase().includes('yellow')) m.color.setHex(0xfaecd0);
                  o.material = m;
                }
              });
            }
            studioFrog.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(studioFrog);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();
            box.getSize(size);
            box.getCenter(center);
            const sc = size.y > 0.001 ? 1.48 / size.y : 0.88;
            studioFrog.scale.setScalar(sc);
            studioFrog.position.set(-center.x * sc, -box.min.y * sc + 0.05, -center.z * sc);
            this.milkFrog.visible = false;
            this.elbowAvatar.add(studioFrog);
          },
          undefined,
          () => {}
        );
      }

      // Dedicated bright warm studio key light pinned inside elbowGroup so the 3D Milk-Frog looks lush & sculpted!
      this.frogKeyLight = new THREE.PointLight(0xfff6e0, 0, 9.0);
      this.frogKeyLight.position.set(1.6, 2.8, 2.2);
      this.elbowGroup.add(this.frogKeyLight);

      // Subtle translucent golden-cyan kinetic ring aura around the frog (NEVER obscures the frog!)
      this.elbowCoreAuraMat = new THREE.MeshBasicMaterial({
        color: 0xffe46b,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const auraMesh = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.04, 8, 32), this.elbowCoreAuraMat);
      auraMesh.rotation.x = Math.PI / 2;
      auraMesh.position.y = 0.16;
      this.elbowAvatar.add(auraMesh);
      this.elbowGroup.add(this.elbowAvatar);

      // 2) Custom GLSL Swirling Vortex Tornado Cylinder (widened slightly so the 3D Milk-Frog is crystal clear inside!)
      const vortexGeo = new THREE.CylinderGeometry(3.2, 1.15, 3.8, 28, 16, true);
      vortexGeo.translate(0, 1.9, 0);
      this.elbowVortexMat = createCycloneVortexShader();
      this.elbowVortex = new THREE.Mesh(vortexGeo, this.elbowVortexMat);
      this.elbowGroup.add(this.elbowVortex);

      // 3) 5 Stacked High-Speed Tilted Slash-Blade Halo Rings (classic 《生死狙击》 weapon ultimate vibe!)
      this.elbowSlashRings = [];
      for (let i = 0; i < 5; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0x4ae8ff : 0xffd244,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const rIn = 1.28 + i * 0.44;
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(rIn, rIn + 0.34 + (i % 2) * 0.12, 36, 1, 0, Math.PI * 1.45),
          mat
        );
        ring.position.y = 0.42 + i * 0.45;
        ring.rotation.x = Math.PI * 0.5 + (i % 2 === 0 ? 0.22 : -0.22);
        this.elbowGroup.add(ring);
        this.elbowSlashRings.push({ mesh: ring, mat, baseY: 0.42 + i * 0.45, speed: (i % 2 === 0 ? 1 : -1) * (10 + i * 3.5) });
      }

      // 4) 44 RAZOR-SHARP 512x256 HD Varied-Size 「肘击！」 Orbiting Sprites whipping around the Milk-Frog!
      const wordTexes = [
        createCrispElbowWordTexture('肘击！', '#ffffff', '#4ce8ff', 'rgba(40,210,255,0.52)'),
        createCrispElbowWordTexture('肘击！', '#fffef0', '#ffaa18', 'rgba(255,180,30,0.52)'),
        createCrispElbowWordTexture('肘击！', '#ffffff', '#ff3b5c', 'rgba(255,45,90,0.52)'),
        createCrispElbowWordTexture('肘击！', '#f5ffff', '#38a4ff', 'rgba(65,175,255,0.52)'),
      ];
      this.elbowOrbitWords = [];
      for (let i = 0; i < 44; i++) {
        const tex = wordTexes[i % wordTexes.length];
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: tex,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          })
        );
        sp.renderOrder = 18;
        this.elbowGroup.add(sp);
        // Dramatic size contrast (small 0.55m height -> medium 1.05m -> HUGE 1.85m height, 2:1 crisp aspect!)
        const tier = i % 3;
        const baseScale = tier === 0 ? 0.52 + Math.random() * 0.25 : tier === 1 ? 0.92 + Math.random() * 0.38 : 1.48 + Math.random() * 0.52;
        const radius = 1.85 + (i / 44) * 3.65 + (Math.random() - 0.5) * 0.5;
        const baseY = 0.42 + Math.random() * 3.15;
        const angle = (i / 44) * Math.PI * 6 + Math.random() * 0.55;
        const speedMult = 0.78 + Math.random() * 1.1;
        this.elbowOrbitWords.push({
          sprite: sp,
          radius,
          baseY,
          angle,
          speedMult,
          baseScale,
          bobPhase: Math.random() * Math.PI * 2,
          outDir: new THREE.Vector3(),
        });
      }

      // 5) Climax Ultimate Detonation Rigs (GLSL Fresnel 36m Frost Supernova Dome + 68m Sky Pillar + 4 Shockwaves!)
      this.elbowBlastDomeMat = createFresnelBlastShader(0x28c8ff, 0xffffff);
      this.elbowBlastDome = new THREE.Mesh(new THREE.SphereGeometry(1.0, 32, 22), this.elbowBlastDomeMat);
      this.elbowBlastDome.position.y = 0.8;
      this.elbowGroup.add(this.elbowBlastDome);

      this.elbowSkyPillarMat = new THREE.MeshBasicMaterial({
        color: 0xdcfaff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const pillarGeo = new THREE.CylinderGeometry(1.8, 3.4, 68, 20, 1, true);
      pillarGeo.translate(0, 34, 0);
      this.elbowSkyPillar = new THREE.Mesh(pillarGeo, this.elbowSkyPillarMat);
      this.elbowGroup.add(this.elbowSkyPillar);

      this.elbowGroundRings = [];
      for (let i = 0; i < 4; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: i === 0 ? 0xffffff : i === 1 ? 0x6ef2ff : i === 2 ? 0xffcc44 : 0x1c88ff,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.14 - i * 0.02, 10, 48), mat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.25 + i * 0.35;
        this.elbowGroup.add(ring);
        this.elbowGroundRings.push({ mesh: ring, mat });
      }

      this.elbowSmashed = false;
      this.elbowSpinAngle = 0;
      this.elbowAnchor = new THREE.Vector3();
      this.elbowStartYaw = 0;
      this.elbowStartPitch = 0;
      this.group.add(this.elbowGroup);
    }

    _spawnMemeBarrage(textures, count, opts = {}) {
      const {
        spread = 5.4,
        speedMin = 17,
        speedRange = 17,
        gravity = 0,
        scaleMin = 0.72,
        scaleRange = 0.72,
        lifeMin = 1.05,
        lifeRange = 0.65,
        originPos = this.origin,
      } = opts;
      for (let i = 0; i < this.memePool.length; i++) {
        const item = this.memePool[i];
        if (i >= count) {
          item.life = 0;
          item.sprite.visible = false;
          continue;
        }
        item.mode = 'fly';
        item.gravity = gravity;
        item.sprite.material.map = textures[i % textures.length];
        item.sprite.material.needsUpdate = false;

        const sx = (Math.random() - 0.5) * spread;
        const sy = (Math.random() - 0.45) * spread * 0.68;
        const zLag = -Math.random() * 2.8;
        item.sprite.position
          .copy(originPos)
          .addScaledVector(this.forward, 0.7 + zLag)
          .addScaledVector(this.right, sx * 0.36)
          .addScaledVector(this.up, sy * 0.36);

        const spd = speedMin + Math.random() * speedRange;
        item.vel
          .copy(this.forward)
          .multiplyScalar(spd)
          .addScaledVector(this.right, sx * 1.45)
          .addScaledVector(this.up, sy * 1.2 + (gravity < 0 ? 3.5 : 0.4));

        item.baseScale = scaleMin + Math.random() * scaleRange;
        item.maxLife = lifeMin + Math.random() * lifeRange;
        item.life = item.maxLife;
        item.sprite.visible = true;
      }
    }

    _spawnInwardGather(tex, centerPos, count = 42, radius = 14, maxLife = 1.05) {
      for (let i = 0; i < this.memePool.length; i++) {
        const item = this.memePool[i];
        if (i >= count) {
          item.life = 0;
          item.sprite.visible = false;
          continue;
        }
        item.mode = 'suck';
        item.gravity = 0;
        item.sprite.material.map = tex;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = radius * (0.45 + Math.random() * 0.65);
        item.sprite.position.set(
          centerPos.x + Math.sin(phi) * Math.cos(theta) * r,
          centerPos.y + Math.cos(phi) * r * 0.7,
          centerPos.z + Math.sin(phi) * Math.sin(theta) * r
        );
        item.target.copy(centerPos);
        item.baseScale = 0.55 + Math.random() * 0.65;
        item.maxLife = maxLife * (0.7 + Math.random() * 0.35);
        item.life = item.maxLife;
        item.sprite.visible = true;
      }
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
        this._fireBurstRing(qAim, 0xffd24d);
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
        this._fireBurstRing(qAim, isEnhanced ? 0xff3ca8 : 0xffbe38);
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
      } else if (skillId === 'thumbsdown') {
        this.skillDuration = 1.85;
        this._spawnMemeBarrage([this.memeTextures.thumbsdownA, this.memeTextures.thumbsdownA, this.memeTextures.thumbsdownB], 40, {
          spread: 5.8,
          speedMin: 18,
          speedRange: 18,
          gravity: -12,
          scaleMin: 0.82,
          scaleRange: 0.85,
        });
        this._fireBurstRing(qAim, 0xb828ff);
        this.skillLight.color.setHex(0xb824ff);
        this.shakeIntensity = 0.55;
        this.fovOffset = 6.5;
        this.audio?.playThumbsDown?.();
      } else if (skillId === 'heart') {
        this.skillDuration = 1.95;
        this._spawnMemeBarrage(
          [this.memeTextures.heartPink, this.memeTextures.money50, this.memeTextures.v50, this.memeTextures.heartPink],
          46,
          { spread: 6.4, speedMin: 15, speedRange: 18, scaleMin: 0.82, scaleRange: 0.88, lifeMin: 1.2, lifeRange: 0.7 }
        );
        this._fireBurstRing(qAim, 0xff5eb8);
        this.skillLight.color.setHex(0xff5eb8);
        this.shakeIntensity = 0.34;
        this.fovOffset = 6.0;
        this.audio?.playHeartV50?.();
      } else if (skillId === 'spider') {
        this.skillDuration = 1.95;
        this.webGroup.visible = true;
        this.webStrand.visible = true;
        this.webGroup.position.copy(this.origin).addScaledVector(this.forward, 1.0);
        this.webGroup.quaternion.copy(qAim);
        this.webGroup.scale.setScalar(0.08);
        this._fireBurstRing(qAim, 0x9ceeff);
        this.skillLight.color.setHex(0xdcf6ff);
        this.shakeIntensity = 0.32;
        this.fovOffset = 5.5;
        this.audio?.playSpiderWeb?.();
      } else if (skillId === 'ok') {
        this.skillDuration = 1.75;
        this.okGroup.visible = true;
        this.okSnapped = false;
        this.okGroup.position.copy(this.origin).addScaledVector(this.forward, 0.9);
        this.okGroup.quaternion.copy(qAim);
        this.okGroup.scale.setScalar(0.12);
        this.skillLight.color.setHex(0xffc942);
        this.audio?.playOkSnap?.();
      } else if (skillId === 'peace') {
        this.skillDuration = 1.85;
        this._spawnMemeBarrage(
          [this.memeTextures.peaceV, this.memeTextures.sweat, this.memeTextures.starGold, this.memeTextures.peaceV],
          44,
          { spread: 6.6, speedMin: 16, speedRange: 19, scaleMin: 0.72, scaleRange: 0.78 }
        );
        this.skillLight.color.setHex(0x4cf0ff);
        this.shakeIntensity = 0.36;
        this.fovOffset = 9.0;
        this.audio?.playPeaceShutter?.();
      } else if (skillId === 'shush') {
        this.skillDuration = 2.05;
        this.shushGroup.visible = true;
        this.shushGroup.position.copy(this.origin).addScaledVector(this.forward, 2.2);
        this.shushGroup.quaternion.copy(qAim);
        this.shushDome.scale.setScalar(0.4);
        this.skillLight.color.setHex(0x52e8ff);
        this.shakeIntensity = 0.38;
        this.audio?.playShushTimeStop?.();
      } else if (skillId === 'spiritbomb') {
        this.skillDuration = 2.95;
        this.spiritGroup.visible = true;
        this.spiritDetonated = false;
        this.spiritStartPos.copy(playerPos).addScaledVector(this.forward, 3.8).add(new THREE.Vector3(0, 4.6, 0));
        this.spiritTargetPos.copy(playerPos).addScaledVector(this.forward, 22.0);
        this.spiritTargetPos.y = 0.6;
        this.spiritGroup.position.copy(this.spiritStartPos);
        this.spiritGroup.scale.setScalar(0.2);
        this._spawnInwardGather(this.memeTextures.spiritStar, this.spiritStartPos, 46, 15, 1.12);
        this.skillLight.color.setHex(0x3ad4ff);
        this.audio?.playSpiritBomb?.();
      } else if (skillId === 'kamehameha') {
        this.skillDuration = 2.65;
        this.beamGroup.visible = true;
        this.beamShaderMat.uniforms.uColorCore.value.setHex(0xffffff);
        this.beamShaderMat.uniforms.uColorMid.value.setHex(0x3ec8ff);
        this.beamShaderMat.uniforms.uColorOuter.value.setHex(0x0048ff);
        this.beamSpirals.forEach((l) => (l.visible = true));
        const gatherPos = playerPos.clone().addScaledVector(this.forward, 0.9).addScaledVector(this.up, -0.1);
        this._spawnInwardGather(this.memeTextures.spiritStar, gatherPos, 36, 7.5, 0.78);
        this.skillLight.color.setHex(0x28a8ff);
        this.audio?.playKamehameha?.();
      } else if (skillId === 'elbow') {
        this.skillDuration = 3.45;
        this.elbowGroup.visible = true;
        this.elbowSmashed = false;
        this.elbowSpinAngle = 0;
        this.elbowAnchor.set(playerPos.x, 0, playerPos.z);
        this.elbowStartYaw = yaw;
        this.elbowStartPitch = pitch;
        this.elbowGroup.position.copy(this.elbowAnchor);
        this.elbowGroup.rotation.set(0, 0, 0);
        this.elbowGroup.scale.setScalar(1);
        this.elbowBlastDome.scale.setScalar(1);
        this.elbowBlastDomeMat.uniforms.uAlpha.value = 0;
        this.elbowSkyPillar.scale.set(1, 1, 1);
        this.elbowSkyPillarMat.opacity = 0;
        this.elbowGroundRings.forEach((r) => { r.mesh.scale.setScalar(1); r.mat.opacity = 0; });
        this.elbowSlashRings.forEach((r) => { r.mesh.scale.setScalar(1); r.mat.opacity = 0; });
        this.elbowAvatar.visible = true;
        this.elbowAvatar.scale.setScalar(0.01);
        this.frogKeyLight.intensity = 2.6;
        this.cameraOverride.active = true;
        this.skillLight.color.setHex(0x52e8ff);
        this.audio?.playHeilongjiangElbow?.();
      }

      return true;
    }

    _fireBurstRing(qAim, colorHex) {
      this.burstRing.position.copy(this.origin).addScaledVector(this.forward, 0.9);
      this.burstRing.quaternion.copy(qAim);
      this.burstRing.scale.setScalar(0.35);
      this.burstRingMat.color.setHex(colorHex);
      this.burstRingMat.opacity = 0.95;
      this.burstRing.visible = true;
      this.burstRingLife = 0.52;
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

        // --- TIGA ZEPERION BEAM, IRON MAN REPULSOR & KAMEHAMEHA (GLSL Plasma + FOV Compression/Kick + Impact Orb!) ---
        if (this.activeSkill === 'tiga' || this.activeSkill === 'repulsor' || this.activeSkill === 'kamehameha') {
          const isTiga = this.activeSkill === 'tiga';
          const isKame = this.activeSkill === 'kamehameha';
          const chargeTime = isKame ? 0.80 : isTiga ? 0.56 : 0.46;
          const beamOrigin = playerPos
            .clone()
            .addScaledVector(liveFwd, 0.76)
            .addScaledVector(liveRight, isTiga || isKame ? 0.02 : 0.14)
            .addScaledVector(liveUp, -0.09);

          this.beamGroup.position.copy(beamOrigin);
          this.beamGroup.quaternion.copy(qAim);
          this.beamShaderMat.uniforms.uTime.value = elapsed;

          if (t < chargeTime) {
            const cp = t / chargeTime;
            this.fovOffset = -cp * (isKame ? 11.5 : isTiga ? 8.5 : 7.5);
            this.beamShaderMat.uniforms.uAlpha.value = 0;
            this.beamCoreMat.opacity = 0;
            this.farImpactOrb.material.opacity = 0;
            this.beamSpirals.forEach((l) => l.scale.setScalar(0.001));

            this.chargeOrb.material.opacity = cp;
            this.chargeOrb.scale.setScalar((0.35 + cp * (isKame ? 2.1 : 1.45)) * (0.9 + Math.sin(elapsed * 42) * 0.14));

            this.beamRings.forEach((r, idx) => {
              r.position.z = -0.15;
              const s = (1.9 - cp * 1.55) * (0.65 + idx * 0.1);
              r.scale.setScalar(Math.max(0.05, s));
              r.material.opacity = cp * 0.85;
            });
            this.skillLight.position.copy(beamOrigin);
            this.skillLight.intensity = 6 + cp * (isKame ? 20 : 14);
          } else {
            const fireT = t - chargeTime;
            const fireP = fireT / (this.skillDuration - chargeTime);
            const fadeOut = 1.0 - smoothstepJS(0.74, 1.0, fireP);
            const punch = Math.exp(-fireT * 5.0);
            const girth = (isKame ? 2.15 : isTiga ? 1.65 : 1.08) * fadeOut * (1.0 + punch * 0.55 + Math.sin(elapsed * 48) * 0.1);
            const lenScale = Math.min(1, fireT * 12);

            this.fovOffset = (isKame ? 13.5 : isTiga ? 10.5 : 8.5) * fadeOut * (0.65 + 0.55 * punch);
            this.speedlineAlpha = (isKame ? 0.96 : isTiga ? 0.85 : 0.65) * fadeOut;

            this.beamMesh.scale.set(girth, girth, lenScale);
            this.beamCore.scale.set(girth * 0.9, girth * 0.9, lenScale);
            this.beamShaderMat.uniforms.uAlpha.value = 0.96 * fadeOut;
            this.beamCoreMat.opacity = 0.98 * fadeOut;

            this.chargeOrb.material.opacity = fadeOut;
            this.chargeOrb.scale.setScalar((isKame ? 3.2 : isTiga ? 2.4 : 1.7) * fadeOut * (0.9 + Math.sin(elapsed * 52) * 0.15));

            this.farImpactOrb.material.opacity = fadeOut * lenScale;
            this.farImpactOrb.scale.setScalar((isKame ? 12.5 : isTiga ? 9.5 : 6.2) * fadeOut * (0.85 + Math.sin(elapsed * 34) * 0.2));

            this.beamSpirals.forEach((l, idx) => {
              l.scale.set(girth * 1.15, girth * 1.15, lenScale);
              l.rotation.z = (idx === 0 ? 1 : -1) * elapsed * 22;
            });

            this.beamRings.forEach((r, idx) => {
              const travel = ((elapsed * 7.5 + idx * 0.125) % 1.0) * 38;
              r.position.z = -0.35 - travel;
              r.scale.setScalar((isKame ? 1.75 : isTiga ? 1.35 : 0.88) * fadeOut * (0.85 + travel * 0.032));
              r.material.opacity = 0.88 * fadeOut * (1 - travel / 40);
            });

            this.shakeIntensity = Math.max(this.shakeIntensity, (isKame ? 0.78 : isTiga ? 0.52 : 0.36) * fadeOut);
            this.skillLight.position.copy(beamOrigin).addScaledVector(liveFwd, 3.0);
            this.skillLight.intensity = (isKame ? 28 : 22) * fadeOut;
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

        // --- NAMASTE CYBER WOODEN FISH + GOLDEN MERIT RAIN ---
        if (this.activeSkill === 'namaste') {
          const anchor = playerPos.clone().addScaledVector(liveFwd, 3.4).addScaledVector(liveUp, 0.25);
          this.namasteGroup.position.copy(anchor);
          this.namasteGroup.quaternion.copy(qAim);
          const fadeIn = smoothstepJS(0.0, 0.12, p);
          const fadeOut = 1.0 - smoothstepJS(0.76, 1.0, p);
          const alpha = fadeIn * fadeOut;
          this.buddhaHaloOuter.rotation.z = elapsed * 1.8;
          this.buddhaHaloInner.rotation.z = -elapsed * 2.6;
          this.buddhaHaloMat.opacity = alpha * 0.92;
          this.woodfishSprite.material.opacity = alpha;

          const beats = [0.02, 0.36, 0.70, 1.04];
          if (this.namasteBeatIdx < beats.length && t >= beats[this.namasteBeatIdx]) {
            this.namasteBeatIdx++;
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.28);
            this.fovOffset = -3.0;
            this.namasteWave.scale.setScalar(0.5);
            this.namasteWaveMat.opacity = 0.95;
            this._spawnMemeBarrage([this.memeTextures.merit1, this.memeTextures.merit999], 24, {
              spread: 6.2,
              speedMin: 12,
              speedRange: 14,
              scaleMin: 0.95,
              scaleRange: 0.7,
              originPos: anchor,
            });
          }
          const beatBounce = 1.0 + Math.max(0, 1 - ((t % 0.34) / 0.14)) * 0.28;
          this.woodfishSprite.scale.setScalar(1.75 * beatBounce);
          this.namasteWave.scale.addScalar(clampedDt * 9.5);
          this.namasteWaveMat.opacity = Math.max(0, this.namasteWaveMat.opacity - clampedDt * 2.8);
          this.skillLight.position.copy(anchor);
          this.skillLight.intensity = 14 * alpha;
        }

        // --- SPIDER-MAN HIGH-SPEED WEB TRAP ---
        if (this.activeSkill === 'spider') {
          const flyP = Math.min(1, t / 0.26);
          const ease = 1 - Math.pow(1 - flyP, 3);
          const fadeOut = 1.0 - smoothstepJS(0.72, 1.0, p);
          const webPos = this.origin.clone().addScaledVector(this.forward, 1.0 + ease * 7.2);
          this.webGroup.position.copy(webPos);
          this.webGroup.scale.setScalar(0.12 + ease * 1.15);
          this.webGroup.rotation.z = ease * 0.35;
          this.webLineMat.opacity = Math.min(1, flyP * 2.2) * fadeOut;

          const wristPos = playerPos.clone().addScaledVector(liveFwd, 0.6).addScaledVector(liveRight, 0.14).addScaledVector(liveUp, -0.14);
          const posAttr = this.webStrand.geometry.attributes.position;
          posAttr.setXYZ(0, wristPos.x, wristPos.y, wristPos.z);
          posAttr.setXYZ(1, webPos.x, webPos.y, webPos.z);
          posAttr.needsUpdate = true;
          this.webStrandMat.opacity = (1 - smoothstepJS(0.42, 0.65, p)) * 0.95;
          this.speedlineAlpha = (1 - flyP) * 0.68;
          this.skillLight.position.copy(webPos);
          this.skillLight.intensity = 10 * fadeOut;
        }

        // --- OK PINCH SNAP -> GIANT GOLDEN 「拿捏」 STAMP ---
        if (this.activeSkill === 'ok') {
          if (t < 0.32) {
            const cp = t / 0.32;
            this.fovOffset = -cp * 7.0;
            this.okGroup.position.copy(playerPos).addScaledVector(liveFwd, 1.25).addScaledVector(liveUp, -0.05);
            this.okGroup.quaternion.copy(qAim);
            this.okGroup.scale.setScalar(0.15 + cp * 0.3);
            this.okStampSprite.material.opacity = cp;
            this.okRings.forEach((r) => (r.material.opacity = cp * 0.85));
            this.skillLight.position.copy(this.okGroup.position);
            this.skillLight.intensity = 10 * cp;
          } else {
            if (!this.okSnapped) {
              this.okSnapped = true;
              this.shakeIntensity = 0.68;
              this.fovOffset = 10.5;
              this.forward.copy(liveFwd);
            }
            const st = t - 0.32;
            const sp = st / (this.skillDuration - 0.32);
            const fade = 1.0 - smoothstepJS(0.60, 1.0, sp);
            this.okGroup.position.addScaledVector(this.forward, 26 * clampedDt);
            this.okGroup.scale.setScalar(Math.min(2.4, 0.5 + st * 4.2));
            this.okStampSprite.material.opacity = fade;
            this.okRings.forEach((r, idx) => {
              r.rotation.z = (idx % 2 === 0 ? 1 : -1) * elapsed * 5.0;
              r.material.opacity = fade * 0.88;
            });
            this.speedlineAlpha = 0.72 * fade;
            this.skillLight.position.copy(this.okGroup.position);
            this.skillLight.intensity = 18 * fade;
          }
        }

        // --- SHUSH TIME-STOP ICE WAVE + 🔇 SEAL ---
        if (this.activeSkill === 'shush') {
          const fadeOut = 1.0 - smoothstepJS(0.70, 1.0, p);
          const waveScale = 0.6 + Math.pow(p, 0.65) * 26.0;
          this.shushDome.scale.setScalar(waveScale);
          this.shushDomeMat.opacity = (1.0 - smoothstepJS(0.18, 0.75, p)) * 0.36;
          this.shushRing.scale.setScalar(0.6 + Math.min(1, t * 2.8) * 1.15);
          this.shushRing.rotation.z = elapsed * 1.6;
          this.shushRingMat.opacity = fadeOut * 0.92;
          this.shushRune.material.opacity = fadeOut;
          this.shushRune.scale.setScalar(2.6 + Math.sin(elapsed * 8) * 0.12);
          this.fovOffset = -10.5 * (1.0 - smoothstepJS(0.25, 0.92, p));
          this.skillLight.position.copy(this.shushGroup.position);
          this.skillLight.intensity = 14 * fadeOut;
        }

        // --- OVERHEAD SPIRIT BOMB (0..1.15s gather -> 1.15..1.55s slam -> 1.55..2.95s supernova!) ---
        if (this.activeSkill === 'spiritbomb') {
          if (t < 1.15) {
            const cp = t / 1.15;
            const sz = 0.35 + cp * 3.1;
            this.spiritGroup.position.copy(this.spiritStartPos);
            this.spiritGroup.scale.setScalar(sz * (0.96 + Math.sin(elapsed * 26) * 0.04));
            this.spiritCoreMat.opacity = 0.4 + cp * 0.6;
            this.spiritAuraMat.opacity = 0.25 + cp * 0.48;
            this.spiritRing1.material.opacity = cp * 0.9;
            this.spiritRing2.material.opacity = cp * 0.85;
            this.spiritRing1.rotation.z = elapsed * 4.5;
            this.spiritRing2.rotation.y = -elapsed * 5.2;
            this.fovOffset = -cp * 10.5;
            this.skillLight.position.copy(this.spiritStartPos);
            this.skillLight.intensity = 10 + cp * 20;
          } else if (t < 1.55) {
            const dp = (t - 1.15) / 0.40;
            const ease = dp * dp;
            this.spiritGroup.position.lerpVectors(this.spiritStartPos, this.spiritTargetPos, ease);
            this.spiritGroup.scale.setScalar(3.45);
            this.spiritRing1.rotation.z = elapsed * 9.0;
            this.spiritRing2.rotation.y = -elapsed * 9.0;
            this.speedlineAlpha = 0.72 * dp;
            this.skillLight.position.copy(this.spiritGroup.position);
            this.skillLight.intensity = 28;
          } else {
            if (!this.spiritDetonated) {
              this.spiritDetonated = true;
              this.shakeIntensity = 1.35;
              this.fovOffset = 14.5;
            }
            const bp = (t - 1.55) / (this.skillDuration - 1.55);
            const fade = 1.0 - smoothstepJS(0.35, 1.0, bp);
            const boomScale = 3.5 + Math.pow(bp, 0.48) * 18.5;
            this.spiritGroup.position.copy(this.spiritTargetPos);
            this.spiritGroup.scale.setScalar(boomScale);
            this.spiritCoreMat.opacity = fade * 0.95;
            this.spiritAuraMat.opacity = fade * 0.62;
            this.spiritRing1.material.opacity = fade * 0.9;
            this.spiritRing2.material.opacity = fade * 0.85;
            this.spiritRing1.rotation.x = Math.PI / 2;
            this.speedlineAlpha = 0.85 * fade;
            this.skillLight.position.copy(this.spiritTargetPos);
            this.skillLight.intensity = 42 * fade;
          }
        }

        // --- 《生死狙击》3RD-PERSON SPINNING CYCLONE + ORBITING 「肘击！」 + CLIMAX ULTIMATE DETONATION! ---
        if (this.activeSkill === 'elbow') {
          const anchor = this.elbowAnchor;
          this.elbowGroup.position.copy(anchor);
          this.elbowVortexMat.uniforms.uTime.value = elapsed;

          const spinEnd = 2.25;
          const returnStart = 3.02;

          // First-person eye start/end reference for seamless pull-out & return
          const fpPos = playerPos;
          const fpLook = playerPos.clone().addScaledVector(liveFwd, 6.0);
          const centerLook = new THREE.Vector3(anchor.x, 1.32, anchor.z);

          if (t < spinEnd) {
            // PHASE 1 & 2: Pull into 3rd-person orbit + Sculpted 3D Milk-Frog (奶蛙) spins faster & faster!
            const pullP = Math.min(1, t / 0.32);
            const pullEase = 1 - Math.pow(1 - pullP, 3);
            const spinP = t / spinEnd;

            // Start readable (7 rad/s so you clearly see the derpy 3D Milk-Frog!), then go full tornado (48 rad/s)!
            const spinSpeed = 7 + Math.pow(spinP, 1.65) * 44;
            this.elbowSpinAngle += spinSpeed * clampedDt;
            this.elbowAvatar.visible = true;
            this.elbowAvatar.rotation.y = this.elbowStartYaw + this.elbowSpinAngle;
            const bounce = 1.0 + Math.sin(elapsed * 18) * 0.04;
            const frogScale = Math.max(0.01, pullEase * 1.12);
            this.elbowAvatar.scale.set(frogScale * bounce, frogScale / Math.sqrt(bounce), frogScale * bounce);
            this.elbowAvatar.position.y = Math.abs(Math.sin(elapsed * 14)) * 0.14 + spinP * 0.22;
            this.elbowCoreAuraMat.opacity = (0.35 + spinP * 0.45) * pullEase;
            this.frogKeyLight.intensity = 2.8 * pullEase;

            // Swirling GLSL vortex funnel (balanced alpha so Milk-Frog & 「肘击！」 stay crystal sharp!)
            this.elbowVortexMat.uniforms.uSpin.value = this.elbowSpinAngle;
            this.elbowVortexMat.uniforms.uAlpha.value = Math.min(0.68, pullEase * (0.34 + spinP * 0.36));
            const vScale = 0.78 + spinP * 0.55;
            this.elbowVortex.scale.set(vScale, 0.85 + spinP * 0.42, vScale);

            // 5 tilted high-speed slash rings whipping around the spinning Milk-Frog
            this.elbowSlashRings.forEach((r, idx) => {
              r.mesh.rotation.z = this.elbowSpinAngle * (idx % 2 === 0 ? 0.55 : -0.62) + idx;
              r.mesh.scale.setScalar(0.8 + spinP * 0.58);
              r.mat.opacity = (0.42 + spinP * 0.46) * pullEase;
            });

            // 44 ULTRA-CRISP 2:1 HD Varied-Size 「肘击！」 Orbiting in concentric rings around the Milk-Frog!
            this.elbowOrbitWords.forEach((w, idx) => {
              const curAngle = w.angle + this.elbowSpinAngle * 0.24 * w.speedMult;
              const rad = w.radius * (0.62 + pullEase * 0.38 + spinP * 0.28);
              const wy = w.baseY + Math.sin(elapsed * 6.5 + w.bobPhase) * 0.25 + spinP * 0.3;
              w.sprite.position.set(Math.cos(curAngle) * rad, wy, Math.sin(curAngle) * rad);
              const pop = 1.0 + Math.sin(elapsed * 14 + idx) * 0.1;
              const sz = w.baseScale * (0.68 + spinP * 0.48) * pop;
              w.sprite.scale.set(sz * 2.0, sz, 1);
              w.sprite.material.opacity = Math.min(1, pullEase * 1.15);
            });

            // Dynamic 3rd-person heroic orbital camera!
            const orbitAngle = this.elbowStartYaw + spinP * 3.35;
            const camDist = 6.2 - spinP * 0.95;
            const camHeight = 2.25 + Math.sin(spinP * Math.PI) * 0.75;
            const tpPos = new THREE.Vector3(
              anchor.x + Math.sin(orbitAngle) * camDist,
              camHeight,
              anchor.z + Math.cos(orbitAngle) * camDist
            );

            this.cameraOverride.active = true;
            this.cameraOverride.pos.lerpVectors(fpPos, tpPos, pullEase);
            this.cameraOverride.lookAt.lerpVectors(fpLook, centerLook, pullEase);
            this.cameraOverride.roll = Math.sin(spinP * Math.PI) * 0.09 * pullEase;

            this.fovOffset = spinP > 0.72 ? -((spinP - 0.72) / 0.28) * 11.0 : pullEase * 3.5;
            this.speedlineAlpha = (0.3 + spinP * 0.52) * pullEase;
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.1 + spinP * 0.42);
            this.skillLight.position.set(anchor.x, 2.2, anchor.z);
            this.skillLight.intensity = 10 + spinP * 20;
          } else {
            // PHASE 3: CLIMAX ULTIMATE ELBOW DETONATION (t = 2.25 .. 3.45s) -> SMOOTH RETURN TO 1ST PERSON!
            if (!this.elbowSmashed) {
              this.elbowSmashed = true;
              this.shakeIntensity = 1.55;
              this.fovOffset = 18.0;

              // Trigger Sakuga negative impact frame & blinding blast flash!
              const sakuga = document.getElementById('sakuga-impact');
              const flash = document.getElementById('explosion-flash');
              if (sakuga) {
                sakuga.style.opacity = '0.9';
                setTimeout(() => { sakuga.style.opacity = '0'; }, 78);
              }
              if (flash) {
                flash.style.opacity = '0.88';
                setTimeout(() => { flash.style.opacity = '0'; }, 240);
              }

              // Launch all 44 crisp 「肘击！」 words radially outward in 360°!
              this.elbowOrbitWords.forEach((w) => {
                w.outDir.copy(w.sprite.position);
                w.outDir.y = Math.max(0.15, w.outDir.y * 0.35);
                if (w.outDir.lengthSq() < 0.01) w.outDir.set(1, 0.2, 0);
                w.outDir.normalize();
              });
            }

            const bt = t - spinEnd;
            const bp = bt / (this.skillDuration - spinEnd);
            const fade = 1.0 - smoothstepJS(0.32, 1.0, bp);

            // Fade tornado & smoothly shrink Milk-Frog right before camera returns into 1st-person!
            this.elbowVortexMat.uniforms.uAlpha.value = Math.max(0, (1 - bt * 4.0) * 0.72);
            const frogShrink = 1.0 - smoothstepJS(0.45, 0.74, bp);
            if (frogShrink > 0.02) {
              this.elbowAvatar.visible = true;
              this.elbowAvatar.scale.setScalar(1.12 * frogShrink);
            } else {
              this.elbowAvatar.visible = false;
            }
            this.frogKeyLight.intensity = 2.8 * frogShrink;
            this.elbowCoreAuraMat.opacity = Math.max(0, 0.75 * fade);
            this.elbowSlashRings.forEach((r) => {
              r.mesh.scale.addScalar(clampedDt * 18);
              r.mat.opacity = Math.max(0, fade * 0.85);
            });

            // 44 crisp 2:1 「肘击！」 explode radially outward across the entire world!
            this.elbowOrbitWords.forEach((w) => {
              w.sprite.position.addScaledVector(w.outDir, (18 + w.speedMult * 12) * clampedDt);
              const sz = w.baseScale * (1.15 + bt * 1.15);
              w.sprite.scale.set(sz * 2.0, sz, 1);
              w.sprite.material.opacity = fade;
            });

            // Colossal 36m GLSL Fresnel frost dome + 68m sky pillar + 4 ground shockwave rings!
            const domeR = 1.6 + Math.pow(bp, 0.45) * 34.0;
            this.elbowBlastDome.scale.setScalar(domeR);
            this.elbowBlastDomeMat.uniforms.uTime.value = elapsed;
            this.elbowBlastDomeMat.uniforms.uAlpha.value = fade * 0.92;

            const pillarR = (1.0 + Math.sin(bp * Math.PI) * 1.8) * fade;
            this.elbowSkyPillar.scale.set(Math.max(0.05, pillarR), 1, Math.max(0.05, pillarR));
            this.elbowSkyPillarMat.opacity = fade * 0.92;

            this.elbowGroundRings.forEach((r, idx) => {
              const rScale = 1.2 + Math.pow(bp, 0.52) * (24 + idx * 7);
              r.mesh.scale.setScalar(rScale);
              r.mat.opacity = fade * 0.95;
            });

            // Dramatic recoil pullback then silky glide back into 1st-person eye!
            const finalOrbit = this.elbowStartYaw + 3.35 + bt * 0.35;
            const recoilDist = 5.25 + Math.min(1, bt * 3.8) * 4.8;
            const blastCamPos = new THREE.Vector3(
              anchor.x + Math.sin(finalOrbit) * recoilDist,
              2.65 + Math.min(1, bt * 3.0) * 1.4,
              anchor.z + Math.cos(finalOrbit) * recoilDist
            );

            if (t < returnStart) {
              this.cameraOverride.active = true;
              this.cameraOverride.pos.copy(blastCamPos);
              this.cameraOverride.lookAt.copy(centerLook);
              this.cameraOverride.roll = (1 - Math.min(1, bt * 2.5)) * 0.14;
            } else {
              const rp = Math.min(1, (t - returnStart) / (this.skillDuration - returnStart));
              const rEase = rp * rp * (3 - 2 * rp);
              this.cameraOverride.active = true;
              this.cameraOverride.pos.lerpVectors(blastCamPos, fpPos, rEase);
              this.cameraOverride.lookAt.lerpVectors(centerLook, fpLook, rEase);
              this.cameraOverride.roll = 0;
            }

            this.speedlineAlpha = 0.95 * fade;
            this.skillLight.position.set(anchor.x, 3.5, anchor.z);
            this.skillLight.intensity = 45 * fade;
          }
        }

        if (t >= this.skillDuration) {
          this.activeSkill = null;
          this.cameraOverride.active = false;
          this.beamGroup.visible = false;
          this.crossGroup.visible = false;
          this.shieldGroup.visible = false;
          this.namasteGroup.visible = false;
          this.webGroup.visible = false;
          this.webStrand.visible = false;
          this.okGroup.visible = false;
          this.shushGroup.visible = false;
          this.spiritGroup.visible = false;
          this.elbowGroup.visible = false;
          this.frogKeyLight.intensity = 0;
          this.spiritRing1.rotation.set(0, 0, 0);
          this.skillLight.intensity = 0;
        }
      }

      // Decay muzzle flash, muzzle shock ring & volumetric skill burst ring
      if (this.burstRingLife > 0) {
        this.burstRingLife = Math.max(0, this.burstRingLife - clampedDt);
        const p = 1 - this.burstRingLife / 0.52;
        this.burstRing.position.addScaledVector(this.forward, 16 * clampedDt);
        this.burstRing.scale.setScalar(0.4 + Math.pow(p, 0.55) * 6.8);
        this.burstRingMat.opacity = (1 - p) * 0.92;
        if (this.burstRingLife <= 0) this.burstRing.visible = false;
      }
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

      this.memePool.forEach((item) => {
        if (item.life <= 0) return;
        item.life -= clampedDt;
        const lr = Math.max(0, item.life / item.maxLife);
        if (item.mode === 'suck') {
          item.sprite.position.lerp(item.target, Math.min(1, clampedDt * 4.4));
          item.sprite.scale.setScalar(item.baseScale * (0.35 + lr * 0.9));
          item.sprite.material.opacity = Math.min(1, Math.sin(lr * Math.PI) * 1.4);
        } else {
          if (item.gravity) item.vel.y += item.gravity * clampedDt;
          item.sprite.position.addScaledVector(item.vel, clampedDt);
          item.sprite.scale.setScalar(item.baseScale * (0.72 + (1 - lr) * 0.85));
          item.sprite.material.opacity = Math.min(1, lr * 1.9);
        }
        if (item.life <= 0) item.sprite.visible = false;
      });
    }
  }

  window.SkillsVFXEngine = SkillsVFXEngine;
})();
