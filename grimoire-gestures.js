// High-Precision Dual-Hand Grimoire & Pen-Wand Gesture Engine
// LEFT HAND: Palm Front <-> Back Flip Page-Turn Detector
//   - 正面 -> 反面 (Palm facing you -> Back of hand facing you) = 往后翻一页 (Next Spell Page)
//   - 反面 -> 正面 (Back of hand -> Palm facing you)            = 往前翻一页 (Previous Spell Page)
// RIGHT HAND: Pen-Holding Wand Grip + Forward-Poke ("握笔往前一点") Cast Detector!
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

  // Tilt-invariant signed palm orientation for mirrored LEFT HAND:
  // Positive (> +0.24) = PALM FRONT facing viewer (正面)
  // Negative (< -0.24) = BACK OF HAND facing viewer (反面)
  function computeLeftPalmFace(lm) {
    const ux = lm[9].x - lm[0].x;
    const uy = lm[9].y - lm[0].y;
    const uLen = Math.hypot(ux, uy) + 1e-6;
    const nux = ux / uLen;
    const nuy = uy / uLen;
    // Screen-space right perpendicular to finger-up vector (when up=(0,-1), right=(+1,0))
    const rx = -nuy;
    const ry = nux;
    const vx = lm[5].x - lm[17].x;
    const vy = lm[5].y - lm[17].y;
    return (vx * rx + vy * ry) / uLen;
  }

  // Detect whether Right Hand is in a natural pen-holding / wand-holding grip!
  // Recognizes tripod pen-grip (thumb+index/middle near shaft), pinch grip, or closed wand grip!
  function detectPenWandGrip(lm) {
    const sc = dist2D(lm[0], lm[9]) + 1e-6;
    const dThumbIndex = dist2D(lm[4], lm[8]) / sc;
    const dThumbMid   = dist2D(lm[4], lm[12]) / sc;
    const dIndexMid   = dist2D(lm[8], lm[12]) / sc;
    const ringCurl    = dist2D(lm[16], lm[0]) / (dist2D(lm[14], lm[0]) + 1e-6);
    const pinkyCurl   = dist2D(lm[20], lm[0]) / (dist2D(lm[18], lm[0]) + 1e-6);

    const isTripodPen = (dThumbIndex < 0.62 || dThumbMid < 0.65) && (ringCurl < 1.18 || pinkyCurl < 1.18);
    const isFistWand  = (ringCurl < 1.08 && pinkyCurl < 1.08);
    const isPointWand = dIndexMid > 0.25 && ringCurl < 1.12;
    const holding = isTripodPen || isFistWand || isPointWand;

    // Estimated virtual wand tip point extending slightly forward from index/thumb pen pinch!
    const gripX = (lm[4].x + lm[8].x) * 0.5;
    const gripY = (lm[4].y + lm[8].y) * 0.5;
    const dirX = lm[8].x - lm[5].x;
    const dirY = lm[8].y - lm[5].y;
    const tipEst = {
      x: gripX + dirX * 0.65,
      y: gripY + dirY * 0.65,
      z: (lm[8].z + lm[4].z) * 0.5,
    };
    return { holding, isTripodPen, tipEst, scale: sc };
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

      // Left-Hand Palm Front <-> Back State Machine
      this.leftFaceState = null;       // 'front' | 'back' | null
      this.leftCandState = null;
      this.leftCandSince = 0;
      this.lastPageTurnMs = 0;
      this.turnFlashUntil = 0;
      this.turnFlashText = '';

      // Right-Hand Pen-Wand Tracking & Forward-Poke ("往前一点") State
      this.smoothTip = null;
      this.prevTip = null;
      this.baseScale = null;
      this.prevScale = null;
      this.baseZ = null;
      this.prevZ = null;
      this.lastPokeMs = 0;
      this.pokeArmed = true;
      this.pokeFlashUntil = 0;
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
        this.cb.onStatus?.('loading', '正在加载高精度手势模型...');

        const primaryBase = await ensureMediaPipeLoaded();
        const bases = [primaryBase, ...MP_CDNS.filter((b) => b !== primaryBase)];
        let ok = false;
        for (const base of bases) {
          try {
            const inst = new window.Hands({ locateFile: (file) => `${base}/${file}` });
            inst.setOptions({
              maxNumHands: 2,
              modelComplexity: 1,
              minDetectionConfidence: 0.72,
              minTrackingConfidence: 0.68,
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
        this.cb.onStatus?.('live', '双手魔杖追踪在线');

        const loop = async () => {
          if (!this.active) return;
          const now = performance.now();
          if (!this.busy && this.video.readyState >= 2 && now - this.lastInfer >= 30) {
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
      this._resetTrackers();
      this.cb.onStatus?.('off', '摄像头已关闭');
    }

    _resetTrackers() {
      this.leftFaceState = null;
      this.leftCandState = null;
      this.smoothTip = null;
      this.prevTip = null;
      this.baseScale = null;
      this.prevScale = null;
      this.baseZ = null;
      this.prevZ = null;
    }

    _drawOverlay(leftLm, rightLm, rightGrip, now) {
      const ctx = this.ctx;
      const w = this.canvas.width, h = this.canvas.height;
      ctx.clearRect(0, 0, w, h);

      const drawHand = (lm, strokeCol, tipCol) => {
        if (!lm) return;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2;
        HAND_CONNECTIONS.forEach(([a, b]) => {
          ctx.beginPath();
          ctx.moveTo(lm[a].x * w, lm[a].y * h);
          ctx.lineTo(lm[b].x * w, lm[b].y * h);
          ctx.stroke();
        });
        [4, 8, 12, 16, 20].forEach((idx) => {
          ctx.fillStyle = tipCol;
          ctx.beginPath();
          ctx.arc(lm[idx].x * w, lm[idx].y * h, idx === 4 || idx === 8 ? 4 : 2.5, 0, Math.PI * 2);
          ctx.fill();
        });
      };

      // Left Hand (Emerald when Front, Amber when Back!)
      if (leftLm) {
        const isFront = this.leftFaceState === 'front';
        drawHand(leftLm, isFront ? 'rgba(84,255,190,0.92)' : 'rgba(255,196,86,0.92)', isFront ? '#7effd2' : '#ffe284');
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(isFront ? '左·正面' : (this.leftFaceState === 'back' ? '左·反面' : '左·翻书'), leftLm[0].x * w - 18, leftLm[0].y * h + 14);
      }

      // Right Hand + Glowing Virtual Pen/Wand Shaft Extension!
      if (rightLm) {
        const fired = now < this.pokeFlashUntil;
        drawHand(rightLm, fired ? '#ffffff' : 'rgba(92,222,255,0.92)', fired ? '#ffe484' : '#80f0ff');
        if (rightGrip && rightGrip.holding) {
          const gx = ((rightLm[4].x + rightLm[8].x) * 0.5) * w;
          const gy = ((rightLm[4].y + rightLm[8].y) * 0.5) * h;
          const tx = rightGrip.tipEst.x * w;
          const ty = rightGrip.tipEst.y * h;
          ctx.strokeStyle = fired ? '#fff2a0' : '#ffba48';
          ctx.lineWidth = fired ? 4.5 : 3;
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(tx, ty, fired ? 7 : 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    _onResults(results) {
      const rawHands = results.multiHandLandmarks || [];
      const handedness = results.multiHandedness || [];
      const now = performance.now();

      if (rawHands.length === 0) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this._resetTrackers();
        this.cb.onLabel?.('等待双手入镜');
        return;
      }

      const items = rawHands.map((hand, idx) => {
        const lm = hand.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z }));
        const mpLabel = handedness[idx]?.label || '';
        return { lm, mpLabel, wristX: lm[0].x };
      });

      let leftLm = null, rightLm = null;
      if (items.length >= 2) {
        items.sort((a, b) => a.wristX - b.wristX);
        leftLm = items[0].lm;
        rightLm = items[1].lm;
      } else {
        const single = items[0];
        const isPhysLeft = single.mpLabel === 'Right' || (!single.mpLabel && single.wristX < 0.48);
        if (isPhysLeft) leftLm = single.lm;
        else rightLm = single.lm;
      }

      const tags = [];

      // 1) LEFT HAND -> Palm Front <-> Back Flip Page-Turn Detector!
      if (leftLm) {
        const face = computeLeftPalmFace(leftLm);
        const rawSide = face > 0.24 ? 'front' : (face < -0.24 ? 'back' : null);

        if (rawSide) {
          if (rawSide !== this.leftCandState) {
            this.leftCandState = rawSide;
            this.leftCandSince = now;
          } else if (now - this.leftCandSince >= 95) {
            if (this.leftFaceState && this.leftFaceState !== rawSide && now - this.lastPageTurnMs > 520) {
              this.lastPageTurnMs = now;
              if (this.leftFaceState === 'front' && rawSide === 'back') {
                // 正面 -> 反面 = 往后翻一页!
                this.turnFlashText = '📖 往后翻页 →';
                this.turnFlashUntil = now + 700;
                this.cb.onPageTurn?.(+1);
              } else if (this.leftFaceState === 'back' && rawSide === 'front') {
                // 反面 -> 正面 = 往前翻一页!
                this.turnFlashText = '📖 ← 往前翻页';
                this.turnFlashUntil = now + 700;
                this.cb.onPageTurn?.(-1);
              }
            }
            this.leftFaceState = rawSide;
          }
        }
        if (now < this.turnFlashUntil) tags.push(this.turnFlashText);
        else tags.push(this.leftFaceState === 'front' ? '左·正面' : (this.leftFaceState === 'back' ? '左·反面' : '左·翻书中'));
      } else {
        this.leftFaceState = null;
        this.leftCandState = null;
      }

      // 2) RIGHT HAND -> Pen-Holding Wand Aim + Forward-Poke ("握笔往前一点") Detector!
      let rightGrip = null;
      if (rightLm) {
        rightGrip = detectPenWandGrip(rightLm);
        const rawTip = rightGrip.tipEst;
        const sc = rightGrip.scale;

        if (!this.smoothTip) {
          this.smoothTip = { x: rawTip.x, y: rawTip.y, z: rawTip.z };
          this.prevTip   = { x: rawTip.x, y: rawTip.y, z: rawTip.z };
          this.baseScale = sc;
          this.prevScale = sc;
          this.baseZ = rawTip.z;
          this.prevZ = rawTip.z;
        } else {
          this.prevTip = { ...this.smoothTip };
          this.smoothTip.x += (rawTip.x - this.smoothTip.x) * 0.36;
          this.smoothTip.y += (rawTip.y - this.smoothTip.y) * 0.36;
          this.smoothTip.z += (rawTip.z - this.smoothTip.z) * 0.42;

          // Map right-hand pen position cleanly onto screen NDC aim
          const aimNdc = {
            x: THREE.MathUtils.clamp((this.smoothTip.x - 0.56) * 2.1, -0.95, 0.95),
            y: THREE.MathUtils.clamp(-(this.smoothTip.y - 0.50) * 1.85, -0.85, 0.85),
          };
          this.cb.onWandAim?.(aimNdc, rightGrip.holding);

          // Forward Poke ("拿着笔往前一点") Multi-Signal Impulse Detector:
          // Signal A: Sudden forward depth thrust (hand gets closer to webcam -> scale surges + z drops!)
          const scaleSurge = sc - this.baseScale;
          const scaleVel   = sc - this.prevScale;
          const dzImpulse  = this.prevZ - this.smoothTip.z; // positive when poking forward toward camera!
          // Signal B: Crisp forward-downward wand tap / flick
          const tipSpeed   = Math.hypot(this.smoothTip.x - this.prevTip.x, this.smoothTip.y - this.prevTip.y);

          // Slowly adapt baseline scale & z when hand is calm
          this.baseScale += (sc - this.baseScale) * 0.14;
          this.baseZ += (this.smoothTip.z - this.baseZ) * 0.16;
          this.prevScale = sc;
          this.prevZ = this.smoothTip.z;

          // Re-arm once hand settles back
          if (scaleSurge < 0.008 && tipSpeed < 0.025) {
            this.pokeArmed = true;
          }

          const isForwardPoke =
            (scaleSurge > 0.017 && scaleVel > 0.005) ||
            (dzImpulse > 0.022 && scaleVel > 0.002) ||
            (tipSpeed > 0.056 && this.smoothTip.y > this.prevTip.y - 0.01);

          if (rightGrip.holding && this.pokeArmed && isForwardPoke && now - this.lastPokeMs > 540) {
            this.lastPokeMs = now;
            this.pokeArmed = false;
            this.pokeFlashUntil = now + 420;
            this.cb.onWandCast?.(aimNdc);
          }
        }
        tags.push(now < this.pokeFlashUntil ? '✨ 魔杖施法！' : (rightGrip.holding ? '右·持杖就绪' : '右·请握笔'));
      } else {
        this.smoothTip = null;
        this.baseScale = null;
      }

      this._drawOverlay(leftLm, rightLm, rightGrip, now);
      if (tags.length) this.cb.onLabel?.(tags.join(' | '));
    }
  }

  window.GrimoireGestureEngine = GrimoireGestureEngine;
})();
