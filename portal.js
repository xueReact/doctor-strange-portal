// Refined Cinema-Grade Doctor Strange Sling Ring Portal VFX Engine
// Razor-thin burning molten filament edge + crystal-clear 95% portal window + sleek tangential sparks
(function () {
  // Ultra-fine 1024x1024 Kamar-Taj Arcane Filigree Ring (subtle flash on ignition/swap only)
  function createArcaneFiligreeTexture() {
    const size = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const c = size / 2;

    ctx.clearRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(255, 214, 118, 0.88)';
    ctx.shadowColor = '#ff7b00';
    ctx.shadowBlur = 8;

    [452, 444, 424, 418].forEach((r, idx) => {
      ctx.lineWidth = idx % 2 === 0 ? 1.8 : 1.0;
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const major = i % 8 === 0;
      const r1 = major ? 414 : 424;
      const r2 = major ? 456 : 444;
      ctx.lineWidth = major ? 2.0 : 1.0;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
      ctx.lineTo(c + Math.cos(a) * r2, c + Math.sin(a) * r2);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
  }

  function createEmberSpriteTexture() {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    g.addColorStop(0.0, 'rgba(255, 255, 245, 1.0)');
    g.addColorStop(0.22, 'rgba(255, 205, 95, 0.92)');
    g.addColorStop(0.55, 'rgba(255, 85, 8, 0.35)');
    g.addColorStop(1.0, 'rgba(255, 25, 0, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(canvas);
  }

  class StrangePortalVFX {
    constructor(radius = 1.68) {
      this.baseRadius = radius;
      this.group = new THREE.Group();
      this.group.visible = false;

      this.openProgress = 0;
      this.swapWave = 0;

      // =====================================================================
      // 1) CRYSTAL-CLEAR 3D PORTAL INTERIOR DISC
      //    95% pure sharp view into destination AAA world + razor-thin burning edge!
      // =====================================================================
      this.portalUniforms = {
        uPortalTex: { value: null },
        uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
        uTime: { value: 0 },
        uOpen: { value: 0 },
        uSwapWave: { value: 0 },
      };

      const discMat = new THREE.ShaderMaterial({
        uniforms: this.portalUniforms,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: true,
        vertexShader: `
          varying vec2 vLocalUv;
          void main() {
            vLocalUv = uv * 2.0 - 1.0;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uPortalTex;
          uniform vec2 uResolution;
          uniform float uTime;
          uniform float uOpen;
          uniform float uSwapWave;
          varying vec2 vLocalUv;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
              mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
              f.y
            );
          }
          float polarNoise(float ang, float freq, float tShift) {
            vec2 cs = vec2(cos(ang), sin(ang)) * freq;
            return noise(cs + vec2(tShift, -tShift * 0.7));
          }

          void main() {
            float r = length(vLocalUv);
            float ang = atan(vLocalUv.y, vLocalUv.x);

            // Tight, subtle jagged reality tear (never chunky or bloated!)
            float n1 = polarNoise(ang - uTime * 2.4, 3.2, uTime * 1.2);
            float n2 = polarNoise(ang + uTime * 4.5, 8.0, uTime * 2.1);
            float jagged = (n1 * 0.6 + n2 * 0.4 - 0.5) * 0.028;

            float maxR = clamp(uOpen, 0.0, 1.0) + jagged * uOpen;
            if (r > maxR || uOpen < 0.015) discard;

            vec2 screenUv = gl_FragCoord.xy / uResolution;
            // Heat shimmer strictly confined to the outermost 7% edge!
            float rimFactor = smoothstep(maxR * 0.92, maxR, r);
            vec2 rippleDir = normalize(vLocalUv + 0.0001);

            float heat = (n2 - 0.5) * 0.004 * rimFactor;
            float swapRipple = sin((r - (1.0 - uSwapWave) * 1.45) * 28.0) * 0.016 * uSwapWave;
            vec2 uvBase = screenUv + rippleDir * (heat + swapRipple);
            float ca = 0.0018 * rimFactor;

            float colR = texture2D(uPortalTex, clamp(uvBase + rippleDir * ca, 0.002, 0.998)).r;
            float colG = texture2D(uPortalTex, clamp(uvBase, 0.002, 0.998)).g;
            float colB = texture2D(uPortalTex, clamp(uvBase - rippleDir * ca, 0.002, 0.998)).b;
            vec3 worldCol = vec3(colR, colG, colB);

            // Razor-thin burning gold lip strictly along the final 5% perimeter
            float innerHeat = smoothstep(maxR * 0.945, maxR, r);
            float hotLip = smoothstep(maxR * 0.975, maxR, r);
            vec3 fireRim = mix(vec3(1.0, 0.42, 0.04), vec3(1.0, 0.96, 0.80), hotLip);

            float swapFlash = uSwapWave * (0.35 + 0.55 * sin(r * 18.0 - uTime * 22.0));
            vec3 finalCol = mix(worldCol, fireRim, innerHeat * 0.78);
            finalCol += vec3(1.0, 0.76, 0.34) * swapFlash * 0.75;

            float alpha = 1.0 - smoothstep(max(0.0, maxR - 0.016), maxR, r);
            gl_FragColor = vec4(finalCol, alpha);
            #include <tonemapping_fragment>
            #include <encodings_fragment>
          }
        `,
      });

      this.discMesh = new THREE.Mesh(new THREE.CircleGeometry(this.baseRadius, 96), discMat);
      this.group.add(this.discMesh);

      // =====================================================================
      // 2) RAZOR-THIN CINEMA MOLTEN FILAMENT RING SHADER
      //    Delicate, surgical thickness (~3% rim!) with fine spiraling fire-whips & micro-sparks
      // =====================================================================
      this.ringUniforms = {
        uTime: { value: 0 },
        uOpen: { value: 0 },
        uEnergy: { value: 0.85 },
      };

      const ringMat = new THREE.ShaderMaterial({
        uniforms: this.ringUniforms,
        transparent: true,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv * 2.0 - 1.0;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uOpen;
          uniform float uEnergy;
          varying vec2 vUv;

          float hash21(vec2 p) {
            p = fract(p * vec2(234.34, 435.345));
            p += dot(p, p + 34.23);
            return fract(p.x * p.y);
          }

          float vnoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float a = hash21(i);
            float b = hash21(i + vec2(1.0, 0.0));
            float c = hash21(i + vec2(0.0, 1.0));
            float d = hash21(i + vec2(1.0, 1.0));
            return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
          }

          float fbm(vec2 p) {
            float v = 0.0;
            float amp = 0.58;
            mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
            for (int i = 0; i < 2; i++) {
              v += amp * vnoise(p);
              p = rot * p * 2.1 + vec2(1.7, 9.2);
              amp *= 0.45;
            }
            return v;
          }

          float spiralFbm(float ang, float radialOffset, float spinSpeed, float freq, float twist) {
            float a = ang + radialOffset * twist + uTime * spinSpeed;
            vec2 circlePt = vec2(cos(a), sin(a)) * freq;
            return fbm(circlePt + vec2(radialOffset * 11.0 - uTime * 2.5, uTime * 0.9));
          }

          void main() {
            if (uOpen < 0.01) discard;

            float r = length(vUv);
            float ang = atan(vUv.y, vUv.x);

            float baseR = 0.76 * uOpen;
            float wobble = (sin(ang * 3.0 - uTime * 3.8) * 0.5 + cos(ang * 5.0 + uTime * 4.5) * 0.5) * 0.011 * uOpen;
            float targetR = baseR + wobble;

            float signedD = r - targetR;
            float absD = abs(signedD);
            // Early discard outside narrow ring band -> massive GPU fill-rate speedup!
            if (absD > 0.16) discard;

            // Razor-tight inner cutoff, crisp delicate outer taper
            float widthScale = signedD >= 0.0 ? 1.0 : 0.42;
            float normD = absD / max(0.001, widthScale);

            // Fine spiraling molten fire threads
            float f1 = spiralFbm(ang, signedD, -6.8, 4.5, -13.0);
            float f2 = spiralFbm(ang, signedD, -11.5, 9.2, -18.0);

            float ridge1 = 1.0 - abs(f1 * 2.0 - 1.0);
            float ridge2 = 1.0 - abs(f2 * 2.0 - 1.0);
            float filaments = pow(ridge1, 3.6) * 0.6 + pow(ridge2, 4.4) * 0.72;

            // 1) Razor-thin incandescent white-gold filament core (~1.2% radius!)
            float coreJitter = (f2 - 0.5) * 0.009;
            float coreDist = abs(signedD + coreJitter);
            float hotCore = exp(-pow(coreDist / (0.0068 + f1 * 0.0042), 2.0)) * (0.78 + 0.48 * ridge2);

            // 2) Tight braided molten orange-gold fire body (~2.5% radius!)
            float braidedBand = exp(-pow(normD / (0.017 + f1 * 0.015), 2.0)) * (0.38 + 0.92 * filaments);

            // 3) Delicate short tangential fire-whips licking outward (max ~10% radius, never bloated!)
            float outerMask = smoothstep(-0.004, 0.01, signedD) * (1.0 - smoothstep(0.015, 0.115 * uOpen + 0.015, signedD));
            float spiralWhips = pow(max(0.0, f1 * 0.55 + f2 * 0.55), 3.0) * outerMask * (0.6 + 1.05 * ridge1);

            // 4) Crisp pinpoint micro-sparks dancing right along the thin fiery ring
            float sparkA = ang + signedD * -22.0 - uTime * 10.5;
            vec2 spGrid = vec2(cos(sparkA), sin(sparkA)) * 24.0 + vec2(signedD * 44.0 - uTime * 7.5, uTime * 2.2);
            float spRaw = vnoise(spGrid) * vnoise(spGrid * 1.9 + 5.2);
            float microSparks = smoothstep(0.50, 0.80, spRaw) * exp(-pow(normD / 0.055, 2.0)) * 1.65;

            // 5) Restrained subtle warm bloom so it frames the destination without washing it out
            float softGlow = exp(-pow(normD / 0.048, 2.0)) * 0.19;

            vec3 colDeepEmber = vec3(0.95, 0.22, 0.02);
            vec3 colMolten    = vec3(1.00, 0.52, 0.07);
            vec3 colGold      = vec3(1.00, 0.80, 0.26);
            vec3 colWhiteHot  = vec3(1.00, 0.99, 0.90);

            vec3 col = colDeepEmber * (softGlow + spiralWhips * 0.85)
                     + colMolten    * (braidedBand * 0.95 + spiralWhips * 0.62)
                     + colGold      * (filaments * exp(-pow(normD / 0.028, 2.0)) * 1.05 + microSparks * 0.85)
                     + colWhiteHot  * (hotCore * 1.25 + microSparks * 0.55);

            float quadFade = 1.0 - smoothstep(0.90, 0.99, r);
            float openFade = smoothstep(0.0, 0.12, uOpen);
            float intensity = (hotCore + braidedBand + spiralWhips + microSparks + softGlow) * openFade * quadFade * uEnergy;

            if (intensity < 0.008) discard;
            gl_FragColor = vec4(col * openFade * quadFade * uEnergy, clamp(intensity, 0.0, 1.0));
          }
        `,
      });

      // Plane radius = baseRadius / 0.76 -> diameter = baseRadius * 2.6316
      this.ringMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(this.baseRadius * 2.6316, this.baseRadius * 2.6316),
        ringMat
      );
      this.ringMesh.position.z = 0.018;
      this.group.add(this.ringMesh);

      // 3) Subtle Kamar-Taj Arcane Filigree Halo (flashes softly on charge/swap, barely-there when steady)
      const runeTex = createArcaneFiligreeTexture();
      this.runeMat = new THREE.MeshBasicMaterial({
        map: runeTex,
        transparent: true,
        opacity: 0.06,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.runeMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(this.baseRadius * 2.16, this.baseRadius * 2.16),
        this.runeMat
      );
      this.runeMesh.position.z = 0.028;
      this.group.add(this.runeMesh);

      // 4) Balanced Warm Golden Portal Light illuminating nearby architecture & your 3D hands
      this.portalLight = new THREE.PointLight(0xff8c1a, 0, 14);
      this.portalLight.position.set(0, 0, 0.85);
      this.group.add(this.portalLight);

      // 5) Sleek Tangential Spark Vortex (950 crisp streaks for silky 60fps!)
      this._initRingSparks(950);

      // 6) Crisp Micro-Ember Points clinging tightly along the razor-thin rim (160 sparks)
      this._initRimEmbers(160);

      // 7) Freehand 3D Drawing Spark Trail
      this._initTrailSparks(450);
    }

    _initRingSparks(count) {
      this.sparkCount = count;
      this.sparkPos = new Float32Array(count * 3);
      this.sparkVel = new Float32Array(count * 3);
      this.sparkLife = new Float32Array(count);
      this.sparkMaxLife = new Float32Array(count);

      const linePositions = new Float32Array(count * 2 * 3);
      const lineColors = new Float32Array(count * 2 * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));

      const mat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      this.sparkLines = new THREE.LineSegments(geo, mat);
      this.sparkLines.frustumCulled = false;
      this.group.add(this.sparkLines);

      for (let i = 0; i < count; i++) {
        this.sparkLife[i] = -Math.random() * 0.6;
        this.sparkMaxLife[i] = 0.35 + Math.random() * 0.5;
      }
    }

    _respawnRingSpark(i, currentRadius, burstBoost = 1.0) {
      const i3 = i * 3;
      const theta = Math.random() * Math.PI * 2;
      // Tight spawn band right on the razor-thin ring perimeter!
      const rJitter = currentRadius + (Math.random() - 0.5) * 0.045;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      this.sparkPos[i3] = cosT * rJitter;
      this.sparkPos[i3 + 1] = sinT * rJitter;
      this.sparkPos[i3 + 2] = (Math.random() - 0.5) * 0.07;

      const tangentSpeed = (3.4 + Math.random() * 4.6) * burstBoost;
      const radialSpeed = (0.35 + Math.random() * 1.45) * burstBoost;
      const tx = sinT;
      const ty = -cosT;

      this.sparkVel[i3] = tx * tangentSpeed + cosT * radialSpeed;
      this.sparkVel[i3 + 1] = ty * tangentSpeed + sinT * radialSpeed;
      this.sparkVel[i3 + 2] = (Math.random() - 0.45) * 1.35 * burstBoost;

      this.sparkMaxLife[i] = 0.24 + Math.random() * 0.52;
      this.sparkLife[i] = this.sparkMaxLife[i];
    }

    _initRimEmbers(count) {
      this.emberCount = count;
      this.emberAngles = new Float32Array(count);
      this.emberOffsets = new Float32Array(count);
      this.emberSpeeds = new Float32Array(count);
      this.emberZ = new Float32Array(count);

      const pos = new Float32Array(count * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

      const mat = new THREE.PointsMaterial({
        map: createEmberSpriteTexture(),
        color: 0xffd27a,
        size: 0.075,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      this.rimEmbers = new THREE.Points(geo, mat);
      this.rimEmbers.frustumCulled = false;
      this.group.add(this.rimEmbers);

      for (let i = 0; i < count; i++) {
        this.emberAngles[i] = Math.random() * Math.PI * 2;
        this.emberOffsets[i] = (Math.random() - 0.4) * 0.065;
        this.emberSpeeds[i] = 2.6 + Math.random() * 3.8;
        this.emberZ[i] = (Math.random() - 0.5) * 0.07;
      }
    }

    _initTrailSparks(count) {
      this.trailCount = count;
      this.trailPos = new Float32Array(count * 3);
      this.trailVel = new Float32Array(count * 3);
      this.trailLife = new Float32Array(count);
      this.trailMaxLife = new Float32Array(count);
      this.trailCursor = 0;

      const linePositions = new Float32Array(count * 2 * 3);
      const lineColors = new Float32Array(count * 2 * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));

      const mat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      this.trailLines = new THREE.LineSegments(geo, mat);
      this.trailLines.frustumCulled = false;
    }

    emitDrawingSparks(worldPos, tangentDir, amount = 18) {
      for (let k = 0; k < amount; k++) {
        const i = this.trailCursor;
        this.trailCursor = (this.trailCursor + 1) % this.trailCount;
        const i3 = i * 3;

        this.trailPos[i3] = worldPos.x + (Math.random() - 0.5) * 0.03;
        this.trailPos[i3 + 1] = worldPos.y + (Math.random() - 0.5) * 0.03;
        this.trailPos[i3 + 2] = worldPos.z + (Math.random() - 0.5) * 0.03;

        const spd = 1.2 + Math.random() * 3.2;
        this.trailVel[i3] = tangentDir.x * spd + (Math.random() - 0.5) * 0.95;
        this.trailVel[i3 + 1] = tangentDir.y * spd + (Math.random() - 0.5) * 0.95;
        this.trailVel[i3 + 2] = tangentDir.z * spd + (Math.random() - 0.5) * 0.8;

        this.trailMaxLife[i] = 0.25 + Math.random() * 0.4;
        this.trailLife[i] = this.trailMaxLife[i];
      }
    }

    triggerBurst(strength = 1.65) {
      const r = Math.max(0.32, this.baseRadius * this.openProgress);
      for (let i = 0; i < this.sparkCount; i += 2) {
        this._respawnRingSpark(i, r, strength);
      }
    }

    triggerSwapWave() {
      this.swapWave = 1.0;
      this.triggerBurst(1.45);
    }

    setRenderTarget(renderTarget) {
      this.portalUniforms.uPortalTex.value = renderTarget.texture;
    }

    setResolution(w, h) {
      this.portalUniforms.uResolution.value.set(w, h);
    }

    update(dt, elapsed, targetOpen, isCharging) {
      const clampedDt = Math.min(dt, 0.05);

      const lerpSpeed = targetOpen > this.openProgress ? 5.2 : 6.5;
      this.openProgress += (targetOpen - this.openProgress) * Math.min(1, clampedDt * lerpSpeed);
      if (this.openProgress < 0.003 && targetOpen === 0) {
        this.openProgress = 0;
      }

      this.group.visible = this.openProgress > 0.005 || isCharging;
      this.portalUniforms.uTime.value = elapsed;
      this.portalUniforms.uOpen.value = this.openProgress;
      this.ringUniforms.uTime.value = elapsed;
      this.ringUniforms.uOpen.value = this.openProgress;
      this.ringUniforms.uEnergy.value = 0.82 + this.swapWave * 0.35 + (isCharging ? 0.2 : 0.0);

      if (this.swapWave > 0) {
        this.swapWave = Math.max(0, this.swapWave - clampedDt * 1.55);
        this.portalUniforms.uSwapWave.value = this.swapWave;
      }

      this.runeMesh.rotation.z = -elapsed * 0.85;
      this.runeMesh.scale.setScalar(Math.max(0.01, this.openProgress * 1.015));
      this.runeMat.opacity =
        this.openProgress * (0.06 + 0.34 * this.swapWave + (isCharging ? 0.24 : 0));

      this.portalLight.intensity =
        this.openProgress * (2.6 + Math.sin(elapsed * 26) * 0.25 + Math.cos(elapsed * 19) * 0.2);

      // Update crisp micro-embers hugging the razor-thin fiery ring
      const currentR = Math.max(0.18, this.baseRadius * this.openProgress);
      const emberArr = this.rimEmbers.geometry.attributes.position.array;
      this.rimEmbers.visible = this.openProgress > 0.04;
      if (this.rimEmbers.visible) {
        for (let i = 0; i < this.emberCount; i++) {
          this.emberAngles[i] -= this.emberSpeeds[i] * clampedDt;
          const a = this.emberAngles[i];
          const wobble = Math.sin(a * 5.0 + elapsed * 7.0) * 0.018;
          const r = currentR + this.emberOffsets[i] * this.openProgress + wobble;
          const i3 = i * 3;
          emberArr[i3] = Math.cos(a) * r;
          emberArr[i3 + 1] = Math.sin(a) * r;
          emberArr[i3 + 2] = this.emberZ[i] + Math.sin(elapsed * 6.0 + i) * 0.015;
        }
        this.rimEmbers.geometry.attributes.position.needsUpdate = true;
      }

      // Update sleek tangential spark streaks (skip completely when portal is closed -> zero idle GPU upload!)
      const activeEmit = this.openProgress > 0.04;
      if (activeEmit || this._hadRingSparks) {
        const posAttr = this.sparkLines.geometry.attributes.position.array;
        const colAttr = this.sparkLines.geometry.attributes.color.array;
        let aliveCount = 0;

        for (let i = 0; i < this.sparkCount; i++) {
          this.sparkLife[i] -= clampedDt;
          const i3 = i * 3;
          const vHead = i * 6;
          const vTail = vHead + 3;

          if (this.sparkLife[i] <= 0) {
            if (activeEmit) {
              this._respawnRingSpark(i, currentR, isCharging ? 1.25 : 0.95);
            } else {
              posAttr[vHead] = posAttr[vHead + 1] = posAttr[vHead + 2] = 0;
              posAttr[vTail] = posAttr[vTail + 1] = posAttr[vTail + 2] = 0;
              continue;
            }
          }
          aliveCount++;

          this.sparkVel[i3] *= 1 - clampedDt * 1.4;
          this.sparkVel[i3 + 1] = (this.sparkVel[i3 + 1] - 4.9 * clampedDt) * (1 - clampedDt * 0.85);
          this.sparkVel[i3 + 2] *= 1 - clampedDt * 1.25;

          this.sparkPos[i3] += this.sparkVel[i3] * clampedDt;
          this.sparkPos[i3 + 1] += this.sparkVel[i3 + 1] * clampedDt;
          this.sparkPos[i3 + 2] += this.sparkVel[i3 + 2] * clampedDt;

          const lifeRatio = Math.max(0, this.sparkLife[i] / this.sparkMaxLife[i]);
          const streakLen = 0.036 + 0.026 * lifeRatio;

          posAttr[vHead] = this.sparkPos[i3];
          posAttr[vHead + 1] = this.sparkPos[i3 + 1];
          posAttr[vHead + 2] = this.sparkPos[i3 + 2];

          posAttr[vTail] = this.sparkPos[i3] - this.sparkVel[i3] * streakLen;
          posAttr[vTail + 1] = this.sparkPos[i3 + 1] - this.sparkVel[i3 + 1] * streakLen;
          posAttr[vTail + 2] = this.sparkPos[i3 + 2] - this.sparkVel[i3 + 2] * streakLen;

          const rCol = 1.0 * lifeRatio;
          const gCol = Math.pow(lifeRatio, 1.35) * 0.86;
          const bCol = Math.pow(lifeRatio, 3.0) * 0.54;

          colAttr[vHead] = Math.min(1, rCol * 1.18);
          colAttr[vHead + 1] = Math.min(1, gCol * 1.08);
          colAttr[vHead + 2] = Math.min(1, bCol * 1.15);

          colAttr[vTail] = rCol * 0.45;
          colAttr[vTail + 1] = gCol * 0.18;
          colAttr[vTail + 2] = 0.02;
        }

        this.sparkLines.geometry.attributes.position.needsUpdate = true;
        this.sparkLines.geometry.attributes.color.needsUpdate = true;
        this._hadRingSparks = aliveCount > 0;
      }

      this._updateTrailSparks(clampedDt);
    }

    _updateTrailSparks(dt) {
      const posAttr = this.trailLines.geometry.attributes.position.array;
      const colAttr = this.trailLines.geometry.attributes.color.array;

      for (let i = 0; i < this.trailCount; i++) {
        const vHead = i * 6;
        const vTail = vHead + 3;

        if (this.trailLife[i] <= 0) {
          posAttr[vHead] = posAttr[vHead + 1] = posAttr[vHead + 2] = 0;
          posAttr[vTail] = posAttr[vTail + 1] = posAttr[vTail + 2] = 0;
          continue;
        }

        this.trailLife[i] -= dt;
        const i3 = i * 3;

        this.trailVel[i3] *= 1 - dt * 1.5;
        this.trailVel[i3 + 1] -= 3.8 * dt;
        this.trailVel[i3 + 2] *= 1 - dt * 1.5;

        this.trailPos[i3] += this.trailVel[i3] * dt;
        this.trailPos[i3 + 1] += this.trailVel[i3 + 1] * dt;
        this.trailPos[i3 + 2] += this.trailVel[i3 + 2] * dt;

        const lr = Math.max(0, this.trailLife[i] / this.trailMaxLife[i]);
        const sl = 0.036;

        posAttr[vHead] = this.trailPos[i3];
        posAttr[vHead + 1] = this.trailPos[i3 + 1];
        posAttr[vHead + 2] = this.trailPos[i3 + 2];

        posAttr[vTail] = this.trailPos[i3] - this.trailVel[i3] * sl;
        posAttr[vTail + 1] = this.trailPos[i3 + 1] - this.trailVel[i3 + 1] * sl;
        posAttr[vTail + 2] = this.trailPos[i3 + 2] - this.trailVel[i3 + 2] * sl;

        colAttr[vHead] = 1.0 * lr;
        colAttr[vHead + 1] = Math.pow(lr, 1.15) * 0.9;
        colAttr[vHead + 2] = Math.pow(lr, 2.3) * 0.68;

        colAttr[vTail] = 0.78 * lr;
        colAttr[vTail + 1] = 0.28 * lr;
        colAttr[vTail + 2] = 0.03;
      }

      this.trailLines.geometry.attributes.position.needsUpdate = true;
      this.trailLines.geometry.attributes.color.needsUpdate = true;
    }
  }

  window.StrangePortalVFX = StrangePortalVFX;
})();
