// High-Precision Dual-Hand Grimoire & Pen-Wand Gesture Engine (v2 - Ultra-Reliable)
// LEFT HALF OF CAMERA: Left Hand Palm Front <-> Back Flip Page-Turn Detector
//   - 正面 -> 反面 (Palm facing camera -> Back of hand facing camera) = 往后翻一页 (Next Spell Page)
//   - 反面 -> 正面 (Back of hand -> Palm facing camera)               = 往前翻一页 (Previous Spell Page)
//   - Preserves palm state across 1400ms edge-on occlusion during flip & immune to MediaPipe handedness label flips!
// RIGHT HALF OF CAMERA: Right Hand Pen-Holding Wand Aim + Forward-Poke ("握笔往前一点") Cast Detector
//   - Tuned for real pen-holding occlusion (minDetectionConfidence 0.48), relative depth scale surge, 3D Z thrust & crisp wand tap!
(function () {
  const HAND_CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [0, 5], [5, 6], [6, 7], [7, 8],
    [5, 9], [9, 10], [10, 11], [11, 12],
    [9, 13], [13, 14], [14, 15], [15, 16],
    [13, 17], [17, 18], [18, 19], [19, 20],
    [0, 17],
  ];

  const MP_CDNS = [
    'assets/mediapipe',
    'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240',
    'https://unpkg.com/@mediapipe/hands@0.4.1675469240',
  ];

  function loadScript(url, timeoutMs = 12000) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true; s.remove();
        reject(new Error('Script load timeout: ' + url));
      }, timeoutMs);
      s.src = url;
      s.crossOrigin = 'anonymous';
      s.onload = () => { if (!settled) { settled = true; clearTimeout(timer); resolve(url); } };
      s.onerror = () => { if (!settled) { settled = true; clearTimeout(timer); s.remove(); reject(new Error('Failed: ' + url)); } };
      document.head.appendChild(s);
    });
  }

  function withTimeout(promise, ms, label) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(label || '加载超时')), ms);
      promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
    });
  }

  async function ensureMediaPipeLoaded() {
    if (window.Hands) return window._mpCdnBase || MP_CDNS[0];
    for (const base of MP_CDNS) {
      try {
        await loadScript(`${base}/hands.js`, 12000);
        if (window.Hands) { window._mpCdnBase = base; return base; }
      } catch (_) {}
    }
    throw new Error('手势模型加载失败，请重试');
  }

  function dist2D(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  // Robust 3-bone palm size metric (much smoother than single wrist->middle distance!)
  function palmScale(lm) {
    return (dist2D(lm[0], lm[9]) + dist2D(lm[0], lm[5]) + dist2D(lm[0], lm[17])) / 3 + 1e-6;
  }

  // Tilt-invariant signed palm orientation for mirrored LEFT HAND (lm.x = 1 - raw.x):
  // Positive (> +0.14) = PALM FRONT facing camera (正面: index knuckle is right of pinky knuckle)
  // Negative (< -0.14) = BACK OF HAND facing camera (反面: index knuckle is left of pinky knuckle)
  function computeLeftPalmFace(lm) {
    const ux = lm[9].x - lm[0].x;
    const uy = lm[9].y - lm[0].y;
    const uLen = Math.hypot(ux, uy) + 1e-6;
    const nux = ux / uLen;
    const nuy = uy / uLen;
    // Screen-space right perpendicular to finger-up vector (when up=(0,-1), right=(+1,0))
    const rx = -nuy;
    const ry = nux;

    // Combine knuckle span (index MCP 5 - pinky MCP 17) + thumb-side cue (thumb CMC/MCP 2 - pinky MCP 17)
    const vx1 = lm[5].x - lm[17].x;
    const vy1 = lm[5].y - lm[17].y;
    const knuckleProj = (vx1 * rx + vy1 * ry) / uLen;

    const vx2 = lm[2].x - lm[17].x;
    const vy2 = lm[2].y - lm[17].y;
    const thumbProj = (vx2 * rx + vy2 * ry) / uLen;

    return knuckleProj * 0.72 + thumbProj * 0.28;
  }

  // Natural Pen/Wand Grip Detector:
  // Works reliably with real pens (tripod grip, fist wand grip, pencil pinch, pointing) even under partial occlusion!
  // Only returns holding=false if all 5 fingers are splayed wide open flat like a stop sign.
  function detectPenWandGrip(lm) {
    const sc = palmScale(lm);
    const dThumbIndex = dist2D(lm[4], lm[8]) / sc;
    const idxExt = dist2D(lm[8], lm[0]) / (dist2D(lm[6], lm[0]) + 1e-6);
    const midExt = dist2D(lm[12], lm[0]) / (dist2D(lm[10], lm[0]) + 1e-6);
    const rngExt = dist2D(lm[16], lm[0]) / (dist2D(lm[14], lm[0]) + 1e-6);
    const pnkExt = dist2D(lm[20], lm[0]) / (dist2D(lm[18], lm[0]) + 1e-6);

    const isWideOpenStopPalm =
      dThumbIndex > 0.85 && idxExt > 1.24 && midExt > 1.24 && rngExt > 1.22 && pnkExt > 1.20;
    const holding = !isWideOpenStopPalm;

    // Estimated virtual wand tip extending cleanly forward from index/thumb pen grip
    const gripX = (lm[4].x + lm[8].x) * 0.5;
    const gripY = (lm[4].y + lm[8].y) * 0.5;
    const dirX = lm[8].x - lm[5].x;
    const dirY = lm[8].y - lm[5].y;
    const tipEst = {
      x: gripX + dirX * 0.62,
      y: gripY + dirY * 0.62,
      z: lm[8].z, // Index fingertip relative depth drops strongly negative on forward poke!
    };
    return { holding, tipEst, scale: sc };
  }

  class GrimoireGestureEngine {
    constructor(videoEl, canvasEl, callbacks = {}) {
      this.video = videoEl;
      this.canvas = canvasEl;
      this.ctx = canvasEl.getContext('2d');
      this.cb = callbacks;

      this.active = false;
      this._starting = false;
      this.stream = null;
      this.hands = null;
      this.rafId = null;
      this.busy = false;
      this.lastInfer = 0;

      // Left-Hand Palm Front <-> Back Flip State Machine (with 1400ms edge-on occlusion memory!)
      this.leftFaceState = null;       // 'front' | 'back' | null
      this.leftCandState = null;
      this.leftCandSince = 0;
      this.lastLeftFaceVal = 0;
      this.lastLeftSeenMs = 0;
      this.lastPageTurnMs = 0;
      this.turnFlashUntil = 0;
      this.turnFlashText = '';

      // Right-Hand Pen-Wand Tracking & Forward-Poke ("握笔往前一点") State
      this.lastRightSeenMs = 0;
      this.rightHoldGraceUntil = 0;
      this.smoothTip = null;
      this.prevTip = null;
      this.smoothSpeed = 0;
      this.baseScale = null;
      this.prevScale = null;
      this.baseZ = null;
      this.prevZ = null;
      this.lastPokeMs = 0;
      this.pokeArmed = true;
      this.pokeFlashUntil = 0;
      this.lastPokeMeter = 0;
    }

    async start() {
      if (this.active || this._starting) return;
      this._starting = true;
      this.cb.onStatus?.('loading', '正在启动摄像头...');

      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('当前浏览器不支持摄像头');
        }
        try {
          this.stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
            audio: false,
          });
        } catch (err) {
          if (err?.name === 'OverconstrainedError' || err?.name === 'NotFoundError') {
            this.stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          } else throw err;
        }

        this.video.muted = true;
        this.video.playsInline = true;
        this.video.srcObject = this.stream;
        await new Promise((res) => {
          if (this.video.readyState >= 1) return res();
          const fn = () => { this.video.removeEventListener('loadedmetadata', fn); res(); };
          this.video.addEventListener('loadedmetadata', fn);
          setTimeout(res, 1500);
        });
        await this.video.play();

        this.canvas.width = 320;
        this.canvas.height = 240;
        this.cb.onStatus?.('loading', '正在加载手势模型...');
        this.cb.onLabel?.('⏳ 正在加载手势识别...');

        const primaryBase = await ensureMediaPipeLoaded();
        const bases = [primaryBase, ...MP_CDNS.filter((b) => b !== primaryBase)];
        let ok = false;
        for (const base of bases) {
          try {
            const inst = new window.Hands({ locateFile: (file) => `${base}/${file}` });
            inst.setOptions({
              maxNumHands: 2,
              modelComplexity: 1,
              // Lower thresholds so pen-occluded right hand & flipping edge-on left hand NEVER drop out!
              minDetectionConfidence: 0.48,
              minTrackingConfidence: 0.45,
            });
            inst.onResults((r) => this._onResults(r));
            if (typeof inst.initialize === 'function') {
              await withTimeout(inst.initialize(), 18000, '手势模型初始化超时');
            }
            this.hands = inst;
            ok = true;
            break;
          } catch (_) {}
        }
        if (!ok) throw new Error('手势识别初始化失败');

        this.active = true;
        this.cb.onStatus?.('live', '双手识别已就绪：左手正反翻页 · 右手握笔前点施法');
        this.cb.onLabel?.('左手翻掌翻页 | 右手握笔前点');

        const loop = async () => {
          if (!this.active) return;
          const now = performance.now();
          if (!this.busy && this.video.readyState >= 2 && now - this.lastInfer >= 28) {
            this.busy = true;
            this.lastInfer = now;
            try { await this.hands.send({ image: this.video }); } catch (_) {}
            finally { this.busy = false; }
          }
          this.rafId = requestAnimationFrame(loop);
        };
        this.rafId = requestAnimationFrame(loop);
      } catch (err) {
        if (this.stream) { this.stream.getTracks().forEach((t) => t.stop()); this.stream = null; }
        this.video.srcObject = null;
        this.active = false;
        throw err;
      } finally {
        this._starting = false;
      }
    }

    stop() {
      this.active = false;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      if (this.stream) { this.stream.getTracks().forEach((t) => t.stop()); this.stream = null; }
      this.video.srcObject = null;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this._resetAll();
      this.cb.onStatus?.('off', '摄像头已关闭');
    }

    _resetAll() {
      this.leftFaceState = null;
      this.leftCandState = null;
      this.lastLeftSeenMs = 0;
      this.lastRightSeenMs = 0;
      this._resetRightOnly();
    }

    _resetRightOnly() {
      this.smoothTip = null;
      this.prevTip = null;
      this.smoothSpeed = 0;
      this.baseScale = null;
      this.prevScale = null;
      this.baseZ = null;
      this.prevZ = null;
      this.lastPokeMeter = 0;
    }

    _drawOverlay(leftLm, rightLm, rightGrip, now) {
      const ctx = this.ctx;
      const w = this.canvas.width, h = this.canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle center divider separating Left Book Zone & Right Wand Zone
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 224, 152, 0.22)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, 6);
      ctx.lineTo(w * 0.5, h - 26);
      ctx.stroke();
      ctx.restore();

      const drawHand = (lm, strokeCol, tipCol) => {
        if (!lm) return;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.2;
        HAND_CONNECTIONS.forEach(([a, b]) => {
          ctx.beginPath();
          ctx.moveTo(lm[a].x * w, lm[a].y * h);
          ctx.lineTo(lm[b].x * w, lm[b].y * h);
          ctx.stroke();
        });
        [4, 8, 12, 16, 20].forEach((idx) => {
          ctx.fillStyle = tipCol;
          ctx.beginPath();
          ctx.arc(lm[idx].x * w, lm[idx].y * h, idx === 4 || idx === 8 ? 4.2 : 2.6, 0, Math.PI * 2);
          ctx.fill();
        });
      };

      // Left Hand Skeleton + Live Front/Back Orientation Bar
      if (leftLm) {
        const isFront = this.leftFaceState === 'front';
        const isBack  = this.leftFaceState === 'back';
        drawHand(leftLm, isFront ? 'rgba(84,255,190,0.95)' : (isBack ? 'rgba(255,186,68,0.95)' : 'rgba(220,235,255,0.8)'), isFront ? '#7effd2' : '#ffe284');
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(isFront ? '左·正面' : (isBack ? '左·反面' : '左·翻转中'), Math.max(4, leftLm[0].x * w - 22), Math.min(h - 30, leftLm[0].y * h + 16));

        // Mini Front <-> Back visual indicator bar at top-left
        const bx = 8, by = 8, bw = 112, bh = 7;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(bx, by, bw, bh);
        const norm = Math.max(-1, Math.min(1, this.lastLeftFaceVal / 0.55));
        const dotX = bx + bw * (0.5 - norm * 0.46); // Left=正面, Right=反面
        ctx.fillStyle = isFront ? '#54ffbe' : '#ffba44';
        ctx.beginPath();
        ctx.arc(dotX, by + bh * 0.5, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Right Hand Skeleton + Glowing Virtual Pen-Wand + Live Poke Impulse Bar
      if (rightLm) {
        const fired = now < this.pokeFlashUntil;
        const holding = rightGrip && (rightGrip.holding || now < this.rightHoldGraceUntil);
        drawHand(rightLm, fired ? '#ffffff' : 'rgba(92,222,255,0.95)', fired ? '#ffe484' : '#80f0ff');
        if (holding) {
          const gx = ((rightLm[4].x + rightLm[8].x) * 0.5) * w;
          const gy = ((rightLm[4].y + rightLm[8].y) * 0.5) * h;
          const tx = rightGrip.tipEst.x * w;
          const ty = rightGrip.tipEst.y * h;
          ctx.strokeStyle = fired ? '#fff4a8' : '#ffbe48';
          ctx.lineWidth = fired ? 5 : 3.2;
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(tx, ty, fired ? 7.5 : 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Mini Forward-Poke meter at top-right
        const bx = w - 120, by = 8, bw = 112, bh = 7;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = fired ? '#ffe878' : '#58dcff';
        ctx.fillRect(bx, by, bw * Math.min(1, this.lastPokeMeter), bh);
      }
    }

    _onResults(results) {
      const rawHands = results.multiHandLandmarks || [];
      const now = performance.now();

      // Expire state memories ONLY after generous grace timeouts (never on a single dropped mid-flip frame!)
      if (now - this.lastLeftSeenMs > 1400) {
        this.leftFaceState = null;
        this.leftCandState = null;
      }
      if (now - this.lastRightSeenMs > 550) {
        this._resetRightOnly();
      }

      if (rawHands.length === 0) {
        this._drawOverlay(null, null, null, now);
        if (now < this.turnFlashUntil) this.cb.onLabel?.(this.turnFlashText);
        else if (now < this.pokeFlashUntil) this.cb.onLabel?.('✨ 魔杖施法！');
        else this.cb.onLabel?.('左手翻掌翻页 | 右手握笔前点');
        return;
      }

      // Mirror X into selfie space (0 = left edge of screen, 1 = right edge of screen)
      const items = rawHands.map((hand) => {
        const lm = hand.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z }));
        const cx = (lm[0].x + lm[9].x) * 0.5;
        return { lm, cx };
      });

      // Screen-position-anchored hand assignment (100% immune to MediaPipe handedness flipping during palm rotation!)
      let leftLm = null, rightLm = null;
      if (items.length >= 2) {
        items.sort((a, b) => a.cx - b.cx);
        leftLm = items[0].lm;
        rightLm = items[1].lm;
      } else {
        const single = items[0];
        const recentLeft = now - this.lastLeftSeenMs < 450 && now - this.lastRightSeenMs > 450;
        const recentRight = now - this.lastRightSeenMs < 450 && now - this.lastLeftSeenMs > 450;
        const splitX = recentLeft ? 0.58 : (recentRight ? 0.42 : 0.50);
        if (single.cx < splitX) leftLm = single.lm;
        else rightLm = single.lm;
      }

      const tags = [];

      // 1) LEFT HAND -> Palm Front <-> Back Flip Page-Turn Detector!
      if (leftLm) {
        this.lastLeftSeenMs = now;
        const face = computeLeftPalmFace(leftLm);
        this.lastLeftFaceVal = face;
        const rawSide = face > 0.14 ? 'front' : (face < -0.14 ? 'back' : null);

        if (rawSide) {
          if (rawSide !== this.leftCandState) {
            this.leftCandState = rawSide;
            this.leftCandSince = now;
          } else if (now - this.leftCandSince >= 55) {
            if (this.leftFaceState && this.leftFaceState !== rawSide && now - this.lastPageTurnMs > 450) {
              this.lastPageTurnMs = now;
              if (this.leftFaceState === 'front' && rawSide === 'back') {
                // 正面 -> 反面 = 往后翻一页!
                this.turnFlashText = '📖 往后翻页 →';
                this.turnFlashUntil = now + 750;
                this.cb.onPageTurn?.(+1);
              } else if (this.leftFaceState === 'back' && rawSide === 'front') {
                // 反面 -> 正面 = 往前翻一页!
                this.turnFlashText = '📖 ← 往前翻页';
                this.turnFlashUntil = now + 750;
                this.cb.onPageTurn?.(-1);
              }
            }
            this.leftFaceState = rawSide;
          }
        }
        if (now < this.turnFlashUntil) tags.push(this.turnFlashText);
        else tags.push(this.leftFaceState === 'front' ? '左·正面' : (this.leftFaceState === 'back' ? '左·反面' : '左·翻转中'));
      }

      // 2) RIGHT HAND -> Pen-Holding Wand Aim + Forward-Poke ("握笔往前一点") Detector!
      let rightGrip = null;
      if (rightLm) {
        this.lastRightSeenMs = now;
        rightGrip = detectPenWandGrip(rightLm);
        if (rightGrip.holding) this.rightHoldGraceUntil = now + 900;
        const effectivelyHolding = rightGrip.holding || now < this.rightHoldGraceUntil;

        const rawTip = rightGrip.tipEst;
        const sc = rightGrip.scale;

        if (!this.smoothTip) {
          this.smoothTip = { x: rawTip.x, y: rawTip.y, z: rawTip.z };
          this.prevTip   = { x: rawTip.x, y: rawTip.y, z: rawTip.z };
          this.smoothSpeed = 0;
          this.baseScale = sc;
          this.prevScale = sc;
          this.baseZ = rawTip.z;
          this.prevZ = rawTip.z;
        } else {
          this.prevTip = { ...this.smoothTip };
          this.smoothTip.x += (rawTip.x - this.smoothTip.x) * 0.42;
          this.smoothTip.y += (rawTip.y - this.smoothTip.y) * 0.42;
          this.smoothTip.z += (rawTip.z - this.smoothTip.z) * 0.48;

          const aimNdc = {
            x: THREE.MathUtils.clamp((this.smoothTip.x - 0.62) * 2.35, -0.95, 0.95),
            y: THREE.MathUtils.clamp(-(this.smoothTip.y - 0.50) * 1.95, -0.85, 0.85),
          };
          this.cb.onWandAim?.(aimNdc, effectivelyHolding);

          // Multi-signal Forward Poke ("拿着笔往前一点") Detector:
          const relSurge = (sc - this.baseScale) / Math.max(this.baseScale, 0.02);
          const relVel   = (sc - this.prevScale) / Math.max(this.baseScale, 0.02);
          const zPush    = this.baseZ - this.smoothTip.z;   // positive when fingertip thrusts toward webcam!
          const zVel     = this.prevZ - this.smoothTip.z;
          const tipSpeed = Math.hypot(this.smoothTip.x - this.prevTip.x, this.smoothTip.y - this.prevTip.y);
          const speedAcc = tipSpeed - this.smoothSpeed;

          // Visual feedback meter (0..1) so user can see poke sensitivity live
          this.lastPokeMeter = Math.max(
            0,
            Math.min(1, Math.max(relSurge / 0.068, zPush / 0.032, tipSpeed / 0.042))
          );

          // Slow baseline EMA so gentle pokes are NEVER eaten before triggering!
          this.baseScale += (sc - this.baseScale) * 0.05;
          this.baseZ += (this.smoothTip.z - this.baseZ) * 0.06;
          this.smoothSpeed += (tipSpeed - this.smoothSpeed) * 0.25;
          this.prevScale = sc;
          this.prevZ = this.smoothTip.z;

          // Auto re-arm reliably once settled OR after 650ms (never gets stuck locked!)
          if ((relSurge < 0.032 && tipSpeed < 0.020) || now - this.lastPokeMs > 650) {
            this.pokeArmed = true;
          }

          const isForwardPoke =
            (relSurge > 0.062 && relVel > 0.010) ||
            (zPush > 0.030 && zVel > 0.007) ||
            (tipSpeed > 0.038 && speedAcc > 0.015);

          if (effectivelyHolding && this.pokeArmed && isForwardPoke && now - this.lastPokeMs > 420) {
            this.lastPokeMs = now;
            this.pokeArmed = false;
            this.pokeFlashUntil = now + 450;
            // Re-center baseline right after cast so next poke triggers cleanly too!
            this.baseScale = sc;
            this.baseZ = this.smoothTip.z;
            this.cb.onWandCast?.(aimNdc);
          }
        }
        tags.push(now < this.pokeFlashUntil ? '✨ 魔杖施法！' : (effectivelyHolding ? '右·持杖就绪' : '右·请握笔'));
      }

      this._drawOverlay(leftLm, rightLm, rightGrip, now);
      if (tags.length) this.cb.onLabel?.(tags.join(' | '));
    }
  }

  window.GrimoireGestureEngine = GrimoireGestureEngine;
})();
