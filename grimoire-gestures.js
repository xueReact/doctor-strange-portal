// High-Precision Dual-Hand Grimoire & Pen-Wand Gesture Engine (v3 - Human-Intent State Machines)
// LEFT HALF OF CAMERA: Left Hand Palm Front <-> Back Flip Page-Turn Detector
//   - 正面 -> 反面 (Crisp open-palm flip) = 往后翻一页 (+1)
//   - 反面 -> 正面 (Crisp open-palm flip) = 往前翻一页 (-1)
//   - Anti-Bounce Human Intent Filter:
//       * Curling fingers (握拳/半握) or slowly rolling wrist back silently resets palm side WITHOUT flipping back!
//       * Within 2.4s after a flip, rolling your hand back in-place to prepare the next flip is treated as a silent reset
//         so you can flip forward (1->2->3->4) or backward (4->3->2->1) continuously without ever bouncing back!
//       * To reverse direction immediately within 2.4s, pair the flip with a natural book-turn sideways sweep.
// RIGHT HALF OF CAMERA: Right Hand Pen-Wand Aim + Strict One-Shot Forward-Poke ("手往前一次，只释放一次")
//   - 3-State Trigger ('ready' -> 'fired' -> retract & settle -> 'ready')
//   - Pure 2D aiming or pulling hand back NEVER triggers a cast; 1 forward thrust fires EXACTLY 1 spell and locks until retracted!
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

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function dist2D(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  // Robust 3-bone palm scale metric (optical depth proxy: grows reliably as hand approaches camera)
  function palmScale(lm) {
    return (dist2D(lm[0], lm[9]) + dist2D(lm[0], lm[5]) + dist2D(lm[0], lm[17])) / 3 + 1e-6;
  }

  // Count how many of the 4 non-thumb fingers are extended (open palm vs curled/relaxed reset hand)
  function countExtendedFingers(lm) {
    const pairs = [[8, 6], [12, 10], [16, 14], [20, 18]];
    let count = 0;
    for (let i = 0; i < pairs.length; i++) {
      const [tip, pip] = pairs[i];
      if (dist2D(lm[tip], lm[0]) / (dist2D(lm[pip], lm[0]) + 1e-6) > 1.12) count++;
    }
    return count;
  }

  // Tilt-invariant signed palm orientation for mirrored LEFT HAND (lm.x = 1 - raw.x):
  // Positive (> +0.22) = PALM FRONT facing camera (正面)
  // Negative (< -0.22) = BACK OF HAND facing camera (反面)
  function computeLeftPalmFace(lm) {
    const ux = lm[9].x - lm[0].x;
    const uy = lm[9].y - lm[0].y;
    const uLen = Math.hypot(ux, uy) + 1e-6;
    const nux = ux / uLen;
    const nuy = uy / uLen;
    const rx = -nuy;
    const ry = nux;

    const vx1 = lm[5].x - lm[17].x;
    const vy1 = lm[5].y - lm[17].y;
    const knuckleProj = (vx1 * rx + vy1 * ry) / uLen;

    const vx2 = lm[2].x - lm[17].x;
    const vy2 = lm[2].y - lm[17].y;
    const thumbProj = (vx2 * rx + vy2 * ry) / uLen;

    return knuckleProj * 0.72 + thumbProj * 0.28;
  }

  // Natural Pen/Wand Grip Detector:
  // Supports real tripod pen grip, fist wand grip, or pointing; rejects wide-open flat stop-palm.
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

    const gripX = (lm[4].x + lm[8].x) * 0.5;
    const gripY = (lm[4].y + lm[8].y) * 0.5;
    const dirX = lm[8].x - lm[5].x;
    const dirY = lm[8].y - lm[5].y;
    const tipEst = {
      x: gripX + dirX * 0.62,
      y: gripY + dirY * 0.62,
      z: lm[8].z,
    };
    return { holding, tipEst, scale: sc };
  }

  class GrimoireGestureEngine {
    constructor(videoEl, canvasEl, callbacks = {}) {
      this.video = videoEl;
      this.canvas = canvasEl;
      this.ctx = canvasEl ? canvasEl.getContext('2d') : null;
      this.cb = callbacks;

      this.active = false;
      this._starting = false;
      this.stream = null;
      this.hands = null;
      this.rafId = null;
      this.busy = false;
      this.lastInfer = 0;

      // ===== LEFT HAND: Human-Intent Book Flip State Machine =====
      this.leftFaceState = null;        // Confirmed side: 'front' | 'back' | null
      this.leftCandState = null;        // Candidate side being debounced
      this.leftCandSince = 0;
      this.leftSmoothFace = 0;
      this.leftHasFace = false;
      this.leftLastStableMs = 0;        // Last timestamp hand was stably on leftFaceState
      this.leftLastStableX = 0.25;      // Horizontal screen X right before flip started
      this.lastLeftSeenMs = 0;
      this.lastPageTurnMs = -9999;
      this.lastTurnDir = 0;             // +1 (next) | -1 (prev) | 0
      this.leftResetFlashUntil = 0;
      this.turnFlashUntil = 0;
      this.turnFlashText = '';

      // ===== RIGHT HAND: Strict One-Shot Forward-Poke State Machine =====
      // 'ready' -> forward thrust fires EXACTLY 1 cast -> 'fired' (locked!) -> retract & settle -> 'ready'
      this.lastRightSeenMs = 0;
      this.rightHoldGraceUntil = 0;
      this.rightState = 'ready';        // 'ready' | 'fired'
      this.smoothTip = null;
      this.prevTip = null;
      this.smoothScale = null;
      this.prevScale = null;
      this.restScale = null;
      this.restZ = null;
      this.peakScale = null;
      this.peakZ = null;
      this.lastPokeMs = -9999;
      this.retractStableSince = 0;
      this.stillForwardSince = 0;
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

        if (this.canvas) {
          this.canvas.width = 320;
          this.canvas.height = 240;
        }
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
              minDetectionConfidence: 0.50,
              minTrackingConfidence: 0.48,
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
        this.cb.onStatus?.('live', '双手识别就绪：左手干脆翻掌翻页 · 右手前点单次施法');
        this.cb.onLabel?.('左手翻掌翻页 | 右手前点一次施法');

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
        if (this.video) this.video.srcObject = null;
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
      if (this.video) this.video.srcObject = null;
      if (this.ctx && this.canvas) this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this._resetAll();
      this.cb.onStatus?.('off', '摄像头已关闭');
    }

    _resetAll() {
      this._resetLeftOnly();
      this.lastLeftSeenMs = 0;
      this.lastRightSeenMs = 0;
      this._resetRightOnly();
    }

    _resetLeftOnly() {
      this.leftFaceState = null;
      this.leftCandState = null;
      this.leftCandSince = 0;
      this.leftHasFace = false;
      this.leftSmoothFace = 0;
      this.leftLastStableMs = 0;
    }

    _resetRightOnly() {
      this.rightState = 'ready';
      this.smoothTip = null;
      this.prevTip = null;
      this.smoothScale = null;
      this.prevScale = null;
      this.restScale = null;
      this.restZ = null;
      this.peakScale = null;
      this.peakZ = null;
      this.retractStableSince = 0;
      this.stillForwardSince = 0;
      this.lastPokeMeter = 0;
    }

    _drawOverlay(leftLm, rightLm, rightGrip, now) {
      const ctx = this.ctx;
      if (!ctx || !this.canvas) return;
      const w = this.canvas.width, h = this.canvas.height;
      ctx.clearRect(0, 0, w, h);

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

      if (leftLm) {
        const isFront = this.leftFaceState === 'front';
        const isBack  = this.leftFaceState === 'back';
        const isOpen  = countExtendedFingers(leftLm) >= 3;
        drawHand(
          leftLm,
          !isOpen ? 'rgba(180,196,220,0.75)' : (isFront ? 'rgba(84,255,190,0.95)' : (isBack ? 'rgba(255,186,68,0.95)' : 'rgba(220,235,255,0.8)')),
          isFront ? '#7effd2' : '#ffe284'
        );
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px sans-serif';
        const leftLbl = !isOpen ? '左·握拳复位' : (isFront ? '左·正面' : (isBack ? '左·反面' : '左·翻转中'));
        ctx.fillText(leftLbl, Math.max(4, leftLm[0].x * w - 22), Math.min(h - 30, leftLm[0].y * h + 16));

        const bx = 8, by = 8, bw = 112, bh = 7;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(bx, by, bw, bh);
        const norm = clamp(this.leftSmoothFace / 0.55, -1, 1);
        const dotX = bx + bw * (0.5 - norm * 0.46);
        ctx.fillStyle = !isOpen ? '#9eb2cc' : (isFront ? '#54ffbe' : '#ffba44');
        ctx.beginPath();
        ctx.arc(dotX, by + bh * 0.5, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (rightLm) {
        const locked = this.rightState === 'fired';
        const firedFlash = now < this.pokeFlashUntil;
        const holding = rightGrip && (rightGrip.holding || now < this.rightHoldGraceUntil);
        drawHand(
          rightLm,
          firedFlash ? '#ffffff' : (locked ? 'rgba(255,200,96,0.92)' : 'rgba(92,222,255,0.95)'),
          firedFlash ? '#ffe484' : (locked ? '#ffcb6b' : '#80f0ff')
        );
        if (holding) {
          const gx = ((rightLm[4].x + rightLm[8].x) * 0.5) * w;
          const gy = ((rightLm[4].y + rightLm[8].y) * 0.5) * h;
          const tx = rightGrip.tipEst.x * w;
          const ty = rightGrip.tipEst.y * h;
          ctx.strokeStyle = firedFlash ? '#fff4a8' : (locked ? '#ffa84c' : '#ffbe48');
          ctx.lineWidth = firedFlash ? 5 : 3.2;
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(tx, ty, firedFlash ? 7.5 : 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        const bx = w - 120, by = 8, bw = 112, bh = 7;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = locked ? '#ffaa48' : '#58dcff';
        ctx.fillRect(bx, by, bw * clamp(this.lastPokeMeter, 0, 1), bh);
      }
    }

    _onResults(results) {
      this._processFrame(results.multiHandLandmarks || [], performance.now());
    }

    // Pure frame processor (also directly unit-testable with synthetic trajectories!)
    _processFrame(rawHands, now) {
      // Short 480ms left-hand absence timeout: bridges brief edge-on occlusion during a crisp flip,
      // while lowering your hand and lifting it back up always starts fresh cleanly!
      if (this.lastLeftSeenMs > 0 && now - this.lastLeftSeenMs > 480) {
        this._resetLeftOnly();
      }
      if (this.lastRightSeenMs > 0 && now - this.lastRightSeenMs > 450) {
        this._resetRightOnly();
      }

      if (!rawHands || rawHands.length === 0) {
        this._drawOverlay(null, null, null, now);
        if (now < this.turnFlashUntil) this.cb.onLabel?.(this.turnFlashText);
        else if (now < this.pokeFlashUntil) this.cb.onLabel?.('✨ 施法已触发！');
        else this.cb.onLabel?.('左手翻掌翻页 | 右手前点一次施法');
        return;
      }

      // Mirror X into selfie space (0 = left edge, 1 = right edge)
      const items = rawHands.map((hand) => {
        const lm = hand.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z }));
        const cx = (lm[0].x + lm[9].x) * 0.5;
        return { lm, cx };
      });

      let leftLm = null, rightLm = null;
      if (items.length >= 2) {
        items.sort((a, b) => a.cx - b.cx);
        leftLm = items[0].lm;
        rightLm = items[1].lm;
      } else {
        const single = items[0];
        const recentLeft  = now - this.lastLeftSeenMs < 420 && now - this.lastRightSeenMs > 420;
        const recentRight = now - this.lastRightSeenMs < 420 && now - this.lastLeftSeenMs > 420;
        const splitX = recentLeft ? 0.58 : (recentRight ? 0.42 : 0.50);
        if (single.cx < splitX) leftLm = single.lm;
        else rightLm = single.lm;
      }

      const tags = [];

      // ==================== 1) LEFT HAND: HUMAN-INTENT BOOK FLIP DETECTOR ====================
      if (leftLm) {
        this.lastLeftSeenMs = now;
        const rawFace = computeLeftPalmFace(leftLm);
        this.leftSmoothFace = this.leftHasFace ? (this.leftSmoothFace + (rawFace - this.leftSmoothFace) * 0.58) : rawFace;
        this.leftHasFace = true;

        const cx = (leftLm[0].x + leftLm[9].x) * 0.5;
        const isOpenFlipHand = countExtendedFingers(leftLm) >= 3 && leftLm[0].y < 0.88;

        // Generous hysteresis (±0.22) prevents wrist-wobble false triggers near edge-on
        const rawSide = this.leftSmoothFace > 0.22 ? 'front' : (this.leftSmoothFace < -0.22 ? 'back' : null);

        if (rawSide) {
          if (!isOpenFlipHand) {
            // Curled / relaxed / fist hand = SILENT HAND RESET! Never triggers a page turn!
            this.leftFaceState = rawSide;
            this.leftCandState = rawSide;
            this.leftCandSince = now;
            this.leftLastStableMs = now;
            this.leftLastStableX = cx;
          } else if (this.leftFaceState === null) {
            // First time acquiring open palm side: debounce 65ms then establish baseline
            if (rawSide !== this.leftCandState) {
              this.leftCandState = rawSide;
              this.leftCandSince = now;
            } else if (now - this.leftCandSince >= 65) {
              this.leftFaceState = rawSide;
              this.leftLastStableMs = now;
              this.leftLastStableX = cx;
            }
          } else if (rawSide === this.leftFaceState) {
            // Holding steady on current side: continuously refresh pre-flip departure timestamp & X
            this.leftCandState = rawSide;
            this.leftLastStableMs = now;
            this.leftLastStableX = cx;
          } else {
            // Reached the OPPOSITE palm face while open! Debounce 65ms to filter single-frame glitches
            if (rawSide !== this.leftCandState) {
              this.leftCandState = rawSide;
              this.leftCandSince = now;
            } else if (now - this.leftCandSince >= 65) {
              const flipDur = this.leftCandSince - this.leftLastStableMs; // pure transit duration across edge-on
              const flipDx  = cx - this.leftLastStableX;                  // <0 moving left (next), >0 moving right (prev)
              const intendedDir = (this.leftFaceState === 'front' && rawSide === 'back') ? +1 : -1;
              const sinceLastTurn = now - this.lastPageTurnMs;
              const isReturnStroke = (this.lastTurnDir !== 0 && intendedDir === -this.lastTurnDir && sinceLastTurn < 2400);

              // Determine if this is a REAL intentional flip or just resetting the hand for the next flip:
              // 1) Cooldown >= 650ms prevents bounce
              // 2) Deliberate crisp flip speed (transit 35ms..560ms); slow wrist roll >560ms = silent reset!
              // 3) Return-Stroke Guard: right after flipping +1 (or -1), rotating your hand back in-place within 2.4s
              //    is 99% a human resetting their hand to flip again -> silently re-arm WITHOUT flipping back!
              //    To immediately reverse direction within 2.4s, pair the flip with a genuine sideways book-turn sweep.
              const isCrispFlip = flipDur >= 35 && flipDur <= 560;
              const hasIntentionalReverseSweep =
                intendedDir === -1 ? (flipDx >= 0.055 && flipDur <= 420) : (flipDx <= -0.055 && flipDur <= 420);

              const shouldTurn =
                sinceLastTurn >= 650 &&
                isCrispFlip &&
                (!isReturnStroke || hasIntentionalReverseSweep);

              if (shouldTurn) {
                this.lastPageTurnMs = now;
                this.lastTurnDir = intendedDir;
                if (intendedDir === +1) {
                  this.turnFlashText = '📖 往后翻页 →';
                } else {
                  this.turnFlashText = '📖 ← 往前翻页';
                }
                this.turnFlashUntil = now + 780;
                this.cb.onPageTurn?.(intendedDir);
              } else {
                // Silent reset so the user can immediately flip again in the same direction!
                this.leftResetFlashUntil = now + 480;
              }

              // Always accept the new resting face so next crisp flip in the desired direction works immediately!
              this.leftFaceState = rawSide;
              this.leftLastStableMs = now;
              this.leftLastStableX = cx;
            }
          }
        }

        if (now < this.turnFlashUntil) {
          tags.push(this.turnFlashText);
        } else if (!isOpenFlipHand) {
          tags.push('左·握拳复位');
        } else if (now < this.leftResetFlashUntil) {
          tags.push(this.leftFaceState === 'front' ? '左·正面已复位' : '左·反面已复位');
        } else {
          tags.push(this.leftFaceState === 'front' ? '左·正面就绪' : (this.leftFaceState === 'back' ? '左·反面就绪' : '左·翻转中'));
        }
      }

      // ==================== 2) RIGHT HAND: STRICT ONE-SHOT FORWARD-POKE CAST DETECTOR ====================
      let rightGrip = null;
      if (rightLm) {
        this.lastRightSeenMs = now;
        rightGrip = detectPenWandGrip(rightLm);
        if (rightGrip.holding) this.rightHoldGraceUntil = now + 800;
        const effectivelyHolding = rightGrip.holding || now < this.rightHoldGraceUntil;

        const rawTip = rightGrip.tipEst;
        const rawScale = rightGrip.scale;

        if (!this.smoothTip) {
          this.smoothTip   = { x: rawTip.x, y: rawTip.y, z: rawTip.z };
          this.prevTip     = { x: rawTip.x, y: rawTip.y, z: rawTip.z };
          this.smoothScale = rawScale;
          this.prevScale   = rawScale;
          this.restScale   = rawScale;
          this.restZ       = rawTip.z;
          this.peakScale   = rawScale;
          this.peakZ       = rawTip.z;
          this.rightState  = 'ready';
        } else {
          this.prevTip   = { ...this.smoothTip };
          this.prevScale = this.smoothScale;

          this.smoothTip.x += (rawTip.x - this.smoothTip.x) * 0.42;
          this.smoothTip.y += (rawTip.y - this.smoothTip.y) * 0.42;
          this.smoothTip.z += (rawTip.z - this.smoothTip.z) * 0.45;
          this.smoothScale += (rawScale - this.smoothScale) * 0.45;

          const aimNdc = {
            x: clamp((this.smoothTip.x - 0.62) * 2.35, -0.95, 0.95),
            y: clamp(-(this.smoothTip.y - 0.50) * 1.95, -0.85, 0.85),
          };
          this.cb.onWandAim?.(aimNdc, effectivelyHolding);

          // Pure depth approach metrics (2D aiming NEVER fires a cast!)
          const scaleGrow = (this.smoothScale - this.restScale) / Math.max(this.restScale, 0.02);
          const scaleVel  = (this.smoothScale - this.prevScale) / Math.max(this.restScale, 0.02);
          const zPush     = this.restZ - this.smoothTip.z;        // positive when fingertip moves closer to camera
          const zVel      = this.prevTip.z - this.smoothTip.z;    // positive ONLY while thrusting forward!
          const xySpeed   = Math.hypot(this.smoothTip.x - this.prevTip.x, this.smoothTip.y - this.prevTip.y);

          if (this.rightState === 'ready') {
            this.lastPokeMeter = clamp(Math.max(scaleGrow / 0.115, (scaleGrow > 0.06 ? zPush / 0.036 : 0)), 0, 1);

            // Gently adapt resting anchor ONLY when hand is calm (never eats an active forward poke!)
            if (Math.abs(scaleVel) < 0.008 && Math.abs(zVel) < 0.008 && xySpeed < 0.020) {
              this.restScale += (this.smoothScale - this.restScale) * 0.06;
              this.restZ     += (this.smoothTip.z - this.restZ) * 0.06;
            }

            // Require genuine forward depth growth + active forward velocity (NEVER fires on aiming or retracting!)
            const notWildSideSwipe = xySpeed < 0.055;
            const opticalApproach = scaleGrow >= 0.115 && scaleVel >= 0.011 && zPush >= 0.006;
            const crispJab        = scaleGrow >= 0.075 && scaleVel >= 0.010 && zPush >= 0.036 && zVel >= 0.009;

            if (effectivelyHolding && notWildSideSwipe && (opticalApproach || crispJab) && now - this.lastPokeMs >= 850) {
              // FIRE EXACTLY ONCE, THEN HARD-LOCK UNTIL USER PULLS HAND BACK!
              this.rightState = 'fired';
              this.lastPokeMs = now;
              this.peakScale  = this.smoothScale;
              this.peakZ      = this.smoothTip.z;
              this.retractStableSince = 0;
              this.stillForwardSince  = 0;
              this.pokeFlashUntil     = now + 500;
              this.lastPokeMeter      = 1.0;
              this.cb.onWandCast?.(aimNdc);
            }
          } else {
            // STATE = 'fired' (HARD LOCKED! ZERO REPEAT FIRING POSSIBLE!)
            // Track furthest forward follow-through peak without ever re-triggering
            if (this.smoothScale > this.peakScale) this.peakScale = this.smoothScale;
            if (this.smoothTip.z < this.peakZ)     this.peakZ     = this.smoothTip.z;

            const retractedFromPeak = (this.peakScale - this.smoothScale) / Math.max(this.peakScale, 0.02);
            const nearRest = this.smoothScale <= this.restScale * 1.055;
            const isCalm   = Math.abs(scaleVel) < 0.012 && Math.abs(zVel) < 0.012;

            // Show receding meter as user pulls hand back
            this.lastPokeMeter = clamp(1 - retractedFromPeak / 0.06, 0, 1);

            // Unlock Path 1 (Normal): User pulls hand back >=5.5% from peak (or back near rest) and settles 120ms
            if (now - this.lastPokeMs >= 420 && (retractedFromPeak >= 0.055 || nearRest) && isCalm) {
              if (!this.retractStableSince) this.retractStableSince = now;
              if (now - this.retractStableSince >= 120) {
                this.rightState = 'ready';
                this.restScale  = this.smoothScale;
                this.restZ      = this.smoothTip.z;
                this.retractStableSince = 0;
                this.stillForwardSince  = 0;
                this.lastPokeMeter      = 0;
              }
            } else {
              this.retractStableSince = 0;
            }

            // Unlock Path 2 (Safety fallback): If user stayed parked completely still closer to webcam for >2.2s,
            // smoothly adopt that new resting position and re-arm WITHOUT firing!
            if (this.rightState === 'fired' && now - this.lastPokeMs >= 2200 && isCalm) {
              if (!this.stillForwardSince) this.stillForwardSince = now;
              if (now - this.stillForwardSince >= 550) {
                this.rightState = 'ready';
                this.restScale  = this.smoothScale;
                this.restZ      = this.smoothTip.z;
                this.stillForwardSince  = 0;
                this.lastPokeMeter      = 0;
              }
            } else if (!isCalm) {
              this.stillForwardSince = 0;
            }
          }
        }

        if (now < this.pokeFlashUntil) tags.push('✨ 施法已触发！');
        else if (this.rightState === 'fired') tags.push('右·收手复位');
        else tags.push(effectivelyHolding ? '右·持杖就绪' : '右·请握笔');
      }

      this._drawOverlay(leftLm, rightLm, rightGrip, now);
      if (tags.length) this.cb.onLabel?.(tags.join(' | '));
    }
  }

  window.GrimoireGestureEngine = GrimoireGestureEngine;
})();
