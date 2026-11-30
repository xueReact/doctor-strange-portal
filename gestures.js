// MediaPipe Hands Webcam Tracker & Doctor Strange Gesture Recognizer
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

  function loadScript(url) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = url;
      s.crossOrigin = 'anonymous';
      s.onload = () => resolve(url);
      s.onerror = () => reject(new Error('Failed to load ' + url));
      document.head.appendChild(s);
    });
  }

  async function ensureMediaPipeLoaded() {
    if (window.Hands) {
      return window._mpCdnBase || MP_CDNS[0];
    }
    for (const base of MP_CDNS) {
      try {
        await loadScript(`${base}/hands.js`);
        if (window.Hands) {
          window._mpCdnBase = base;
          return base;
        }
      } catch (_) {
        // try next CDN
      }
    }
    throw new Error('无法加载 MediaPipe Hands 手势模型库（请检查网络或使用鼠标画圈模式）');
  }

  function dist2D(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function isFingerExtended(lm, tip, pip) {
    return dist2D(lm[tip], lm[0]) > dist2D(lm[pip], lm[0]) * 1.1;
  }

  function countExtendedFingers(lm) {
    const pairs = [
      [8, 6],   // index
      [12, 10], // middle
      [16, 14], // ring
      [20, 18], // pinky
    ];
    let count = 0;
    for (const [tip, pip] of pairs) {
      if (isFingerExtended(lm, tip, pip)) count++;
    }
    return count;
  }

  // KangKang "以下犯上" hand shape: Index & Middle extended together, Ring & Pinky curled!
  function isTwoFingerSword(lm) {
    const idxExt = isFingerExtended(lm, 8, 6);
    const midExt = isFingerExtended(lm, 12, 10);
    const ringCurled = dist2D(lm[16], lm[0]) < dist2D(lm[14], lm[0]) * 1.14;
    const pinkyCurled = dist2D(lm[20], lm[0]) < dist2D(lm[18], lm[0]) * 1.14;
    return idxExt && midExt && ringCurled && pinkyCurled;
  }

  class StrangeGestureEngine {
    constructor(videoEl, canvasEl, callbacks) {
      this.video = videoEl;
      this.canvas = canvasEl;
      this.ctx = canvasEl.getContext('2d');
      this.cb = callbacks || {};

      this.active = false;
      this.hands = null;
      this.stream = null;
      this.busy = false;
      this.rafId = null;

      // Trajectory buffer for circle recognition
      this.trail = []; // { x, y, t }
      this.smoothPos = null;
      this.prevSmoothPos = null;
      this.lastFrameTime = 0;
      this.accumulatedSweep = 0; // signed radians
      this.circleEnergy = 0;

      // Open-portal gestures & KangKang "以下犯上" signature gesture
      this.portalOpen = false;
      this.fistHoldTime = 0;
      this.pushHoldTime = 0;
      this.baseScale = 0.14;
      this.lastSwipeTime = 0;
      this.lastMandalaAngle = 0;
      this.kangkangHoldTime = 0;
      this.lastKangkangTime = 0;
      this.lastInferTime = 0;
    }

    setPortalOpen(isOpen) {
      this.portalOpen = isOpen;
      if (!isOpen) {
        this.fistHoldTime = 0;
        this.pushHoldTime = 0;
      }
    }

    resetCircle() {
      this.trail = [];
      this.accumulatedSweep = 0;
      this.circleEnergy = 0;
    }

    async start() {
      if (this.active) return;
      this.cb.onStatus?.('loading', '正在启动摄像头与手势模型...');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('当前浏览器环境不支持摄像头（请通过 localhost 打开或使用鼠标画圈模式）');
      }

      const cdnBase = await ensureMediaPipeLoaded();

      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });

      this.video.srcObject = this.stream;
      await this.video.play();

      this.canvas.width = 320;
      this.canvas.height = 240;

      this.hands = new window.Hands({
        locateFile: (file) => `${cdnBase}/${file}`,
      });
      this.hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 0, // Lite model: 3x faster for silky 60fps gameplay!
        minDetectionConfidence: 0.62,
        minTrackingConfidence: 0.55,
      });
      this.hands.onResults((results) => this._onResults(results));

      this.active = true;
      this.lastFrameTime = performance.now();
      this.cb.onStatus?.('live', '摄像头手势已开启 · 画圈开任意门 / 双手比康康「以下犯上」');

      const loop = async () => {
        if (!this.active) return;
        const nowTs = performance.now();
        // Throttle MediaPipe inference to ~25fps so 3D rendering stays locked at smooth 60fps!
        if (!this.busy && this.video.readyState >= 2 && nowTs - this.lastInferTime >= 38) {
          this.busy = true;
          this.lastInferTime = nowTs;
          try {
            await this.hands.send({ image: this.video });
          } catch (_) {
            // ignore transient frame errors
          } finally {
            this.busy = false;
          }
        }
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    stop() {
      this.active = false;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      if (this.stream) {
        this.stream.getTracks().forEach((t) => t.stop());
        this.stream = null;
      }
      this.video.srcObject = null;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.resetCircle();
      this.cb.onHandsLandmarks?.([]);
      this.cb.onStatus?.('off', '摄像头已关闭 · 可用鼠标画圈');
    }

    _onResults(results) {
      const now = performance.now();
      const dt = Math.min(0.1, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;
      this.lastMandalaAngle += dt * 1.8;

      const w = this.canvas.width;
      const h = this.canvas.height;
      this.ctx.clearRect(0, 0, w, h);

      const multi = results.multiHandLandmarks || [];
      if (multi.length === 0) {
        this.cb.onHandsLandmarks?.([]);
        this.trail = this.trail.filter((p) => now - p.t < 450);
        this.accumulatedSweep *= Math.max(0, 1 - dt * 3.0);
        this.fistHoldTime = 0;
        this.pushHoldTime = Math.max(0, this.pushHoldTime - dt * 2.0);
        this.cb.onGestureLabel?.('等待手部入镜...');
        return;
      }

      // Mirror landmarks for natural mirror-view interaction
      const handsMirrored = multi.map((lm) =>
        lm.map((pt) => ({ x: 1 - pt.x, y: pt.y, z: pt.z }))
      );

      // Stream all 21 mirrored 3D landmarks to FirstPersonHandsRig every frame!
      this.cb.onHandsLandmarks?.(handsMirrored);

      // ==========================================================
      // SPECIAL GESTURE: 康康「以下犯上」原版手势识别！
      // 一只手食中指笔直朝上（「上」），另一只手紧贴身旁食中指笔直朝下（「下」），无名指与小指弯曲
      // ==========================================================
      if (handsMirrored.length >= 2) {
        const h0 = handsMirrored[0];
        const h1 = handsMirrored[1];
        const sword0 = isTwoFingerSword(h0);
        const sword1 = isTwoFingerSword(h1);
        // Screen Y increases downward: dy < -0.06 means pointing UP, dy > +0.06 means pointing DOWN
        const dy0 = h0[8].y - h0[0].y;
        const dy1 = h1[8].y - h1[0].y;
        const oppositeVertical = (dy0 < -0.055 && dy1 > 0.055) || (dy1 < -0.055 && dy0 > 0.055);
        const handsClose = Math.abs(h0[9].x - h1[9].x) < 0.36 && Math.abs(h0[9].y - h1[9].y) < 0.30;

        if (sword0 && sword1 && oppositeVertical && handsClose && now - this.lastKangkangTime > 4500) {
          this.kangkangHoldTime += dt;
          const pct = Math.min(100, Math.round((this.kangkangHoldTime / 0.22) * 100));
          handsMirrored.forEach((lm) => this._drawHandSkeleton(lm, false));
          this.cb.onGestureLabel?.(`⚡ 康康「以下犯上」手势锁定 ${pct}%！`);
          if (this.kangkangHoldTime >= 0.22) {
            this.kangkangHoldTime = 0;
            this.lastKangkangTime = now;
            this.resetCircle();
            this.cb.onKangkangGesture?.();
          }
          return;
        } else {
          this.kangkangHoldTime = Math.max(0, this.kangkangHoldTime - dt * 2.5);
        }
      } else {
        this.kangkangHoldTime = Math.max(0, this.kangkangHoldTime - dt * 2.5);
      }

      // Determine primary drawing hand (index tip #8) & optional anchor hand
      let primaryHand = handsMirrored[0];
      let anchorHand = null;

      if (handsMirrored.length >= 2) {
        // Pick the hand closer to previous drawing point or higher/more active
        const h0 = handsMirrored[0];
        const h1 = handsMirrored[1];
        if (this.smoothPos) {
          const d0 = dist2D(h0[8], this.smoothPos);
          const d1 = dist2D(h1[8], this.smoothPos);
          if (d1 < d0) {
            primaryHand = h1;
            anchorHand = h0;
          } else {
            primaryHand = h0;
            anchorHand = h1;
          }
        } else {
          // Right side on mirrored screen (x > 0.5) defaults to drawing hand like Doctor Strange
          if (h1[9].x > h0[9].x) {
            primaryHand = h1;
            anchorHand = h0;
          } else {
            primaryHand = h0;
            anchorHand = h1;
          }
        }
      }

      // Draw glowing golden skeletons on PiP overlay
      handsMirrored.forEach((lm) => this._drawHandSkeleton(lm, lm === anchorHand));

      // If anchor hand exists, draw a Kamar-Taj Eldritch Mandala on its palm!
      if (anchorHand) {
        this._drawPalmMandala(anchorHand[9].x * w, anchorHand[9].y * h, 28);
      }

      // Extract fingertip tracking point with EMA smoothing
      const tip = primaryHand[8];
      const palm = primaryHand[9];
      const extended = countExtendedFingers(primaryHand);
      const scale = dist2D(primaryHand[0], primaryHand[9]);

      // Use index tip when pointing, blend slightly with palm for stability
      const rawX = extended >= 1 ? tip.x : palm.x;
      const rawY = extended >= 1 ? tip.y : palm.y;

      if (!this.smoothPos) {
        this.smoothPos = { x: rawX, y: rawY };
        this.prevSmoothPos = { x: rawX, y: rawY };
      } else {
        this.prevSmoothPos = { ...this.smoothPos };
        this.smoothPos.x += (rawX - this.smoothPos.x) * 0.48;
        this.smoothPos.y += (rawY - this.smoothPos.y) * 0.48;
      }

      const vx = (this.smoothPos.x - this.prevSmoothPos.x) / Math.max(dt, 0.016);
      const vy = (this.smoothPos.y - this.prevSmoothPos.y) / Math.max(dt, 0.016);
      const speed = Math.hypot(vx, vy);

      // Push to sliding trail buffer
      this.trail.push({ x: this.smoothPos.x, y: this.smoothPos.y, t: now });
      while (this.trail.length > 0 && now - this.trail[0].t > 1100) {
        this.trail.shift();
      }
      this._drawSparkTrail();

      // ==========================================================
      // MODE A: PORTAL ALREADY OPEN -> Enter / Reroll / Close
      // ==========================================================
      if (this.portalOpen) {
        // 1) Fist clench -> Close portal
        if (extended === 0) {
          this.fistHoldTime += dt;
          this.pushHoldTime = Math.max(0, this.pushHoldTime - dt * 2);
          const pct = Math.min(100, Math.round((this.fistHoldTime / 0.52) * 100));
          this.cb.onGestureLabel?.(`✊ 握拳关闭中 ${pct}%`);
          if (this.fistHoldTime >= 0.52) {
            this.fistHoldTime = 0;
            this.cb.onFistClose?.();
          }
          return;
        } else {
          this.fistHoldTime = Math.max(0, this.fistHoldTime - dt * 2.5);
        }

        // 2) Brisk horizontal swipe -> Switch random destination scene!
        if (
          Math.abs(vx) > 1.55 &&
          Math.abs(vx) > Math.abs(vy) * 1.6 &&
          now - this.lastSwipeTime > 1250
        ) {
          this.lastSwipeTime = now;
          this.pushHoldTime = 0;
          this.cb.onGestureLabel?.('👋 挥手切换随机场景！');
          this.cb.onSwipeSwapScene?.();
          return;
        }

        // 3) Open palm pushed close to camera -> Step into portal!
        if (extended >= 4 && scale > 0.215) {
          this.pushHoldTime += dt;
          const progress = Math.min(1, this.pushHoldTime / 0.65);
          this.cb.onGestureLabel?.(`🖐 推掌步入传送门 ${Math.round(progress * 100)}%`);
          this.cb.onPushEnterProgress?.(progress);
          if (progress >= 1) {
            this.pushHoldTime = 0;
            this.cb.onPushEnterComplete?.();
          }
          return;
        } else {
          if (this.pushHoldTime > 0) {
            this.pushHoldTime = Math.max(0, this.pushHoldTime - dt * 1.8);
            this.cb.onPushEnterProgress?.(Math.min(1, this.pushHoldTime / 0.65));
          }
          this.cb.onGestureLabel?.('🖐 推掌靠近进入 · 👋 挥手换景 · ✊ 握拳关闭');
        }
        return;
      }

      // ==========================================================
      // MODE B: PORTAL CLOSED -> Detect Doctor Strange Circle Draw
      // ==========================================================
      if (this.trail.length >= 6 && speed > 0.12) {
        let cx = 0, cy = 0;
        for (const p of this.trail) {
          cx += p.x;
          cy += p.y;
        }
        cx /= this.trail.length;
        cy /= this.trail.length;

        let avgR = 0;
        for (const p of this.trail) {
          avgR += Math.hypot(p.x - cx, p.y - cy);
        }
        avgR /= this.trail.length;

        if (avgR > 0.045) {
          const prevA = Math.atan2(this.prevSmoothPos.y - cy, this.prevSmoothPos.x - cx);
          const currA = Math.atan2(this.smoothPos.y - cy, this.smoothPos.x - cx);
          let dA = currA - prevA;
          while (dA > Math.PI) dA -= Math.PI * 2;
          while (dA < -Math.PI) dA += Math.PI * 2;

          // Boost charge speed when doing iconic two-hand Kamar-Taj stance!
          const twoHandBoost = anchorHand ? 1.5 : 1.0;
          if (Math.abs(dA) > 0.015 && Math.abs(dA) < 1.1) {
            // If user reverses direction strongly, gently dampen instead of snapping
            if (this.accumulatedSweep !== 0 && Math.sign(dA) !== Math.sign(this.accumulatedSweep)) {
              this.accumulatedSweep *= 0.85;
            }
            this.accumulatedSweep += dA * twoHandBoost;
          }

          const charge = Math.min(1, Math.abs(this.accumulatedSweep) / (Math.PI * 2.55));
          this.cb.onCircleDraw?.({
            nx: this.smoothPos.x,
            ny: this.smoothPos.y,
            vx,
            vy,
            speed,
            charge,
            twoHands: Boolean(anchorHand),
          });

          const tag = anchorHand
            ? `✨ 双手悬戒蓄力 ${Math.round(charge * 100)}%`
            : `🔥 画圈召唤传送门 ${Math.round(charge * 100)}%`;
          this.cb.onGestureLabel?.(tag);

          if (charge >= 1) {
            this.resetCircle();
            this.cb.onCircleComplete?.();
          }
          return;
        }
      }

      // Gentle decay when hand pauses
      this.accumulatedSweep *= Math.max(0, 1 - dt * 1.4);
      const decayCharge = Math.min(1, Math.abs(this.accumulatedSweep) / (Math.PI * 2.55));
      if (decayCharge > 0.02) {
        this.cb.onCircleDecay?.(decayCharge);
      }
      this.cb.onGestureLabel?.(
        anchorHand ? '✨ 双手已就位 · 右手画圈开启任意门' : '☝ 伸手空中画圈召唤任意门'
      );
    }

    _drawHandSkeleton(lm, isAnchor) {
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;

      ctx.save();
      ctx.strokeStyle = isAnchor ? 'rgba(255, 215, 110, 0.85)' : 'rgba(255, 145, 25, 0.88)';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#ff7b00';
      ctx.shadowBlur = 8;

      for (const [a, b] of HAND_CONNECTIONS) {
        ctx.beginPath();
        ctx.moveTo(lm[a].x * w, lm[a].y * h);
        ctx.lineTo(lm[b].x * w, lm[b].y * h);
        ctx.stroke();
      }

      for (let i = 0; i < lm.length; i++) {
        const isTip = i === 8 || i === 12 || i === 4;
        ctx.fillStyle = isTip ? '#fff6cc' : '#ffaa2b';
        ctx.beginPath();
        ctx.arc(lm[i].x * w, lm[i].y * h, isTip ? 3.5 : 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawPalmMandala(cx, cy, r) {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.lastMandalaAngle);
      ctx.strokeStyle = 'rgba(255, 215, 110, 0.9)';
      ctx.shadowColor = '#ff9900';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 1.6;

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      for (let k = 0; k < 2; k++) {
        ctx.rotate(Math.PI / 4);
        ctx.strokeRect(-r * 0.68, -r * 0.68, r * 1.36, r * 1.36);
      }
      ctx.restore();
    }

    _drawSparkTrail() {
      if (this.trail.length < 2) return;
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < this.trail.length; i++) {
        const t = i / this.trail.length;
        ctx.strokeStyle = `rgba(255, ${Math.round(110 + 135 * t)}, ${Math.round(20 + 170 * t * t)}, ${t * 0.92})`;
        ctx.lineWidth = 1.5 + t * 3.5;
        ctx.beginPath();
        ctx.moveTo(this.trail[i - 1].x * w, this.trail[i - 1].y * h);
        ctx.lineTo(this.trail[i].x * w, this.trail[i].y * h);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  window.StrangeGestureEngine = StrangeGestureEngine;
})();
