// Precision Zero-Overlap Dual-Hand Magic Gesture Engine
// LEFT HAND: 5-Finger Element Selector with strict margin & stability lock (zero adjacent-finger jitter!)
// RIGHT HAND: Strictly disjoint poses + 3-frame stability debounce + global cast lockout + fistBlockedUntilOpen guard (ZERO overlapping casts!)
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
    throw new Error('手势识别模型加载超时，请按 V 重试');
  }

  function dist2D(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function dist3D(a, b) { return Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) * 0.85); }
  function fingerStraightness(lm, mcp, pip, tip) {
    const v1x = lm[pip].x - lm[mcp].x, v1y = lm[pip].y - lm[mcp].y, v1z = (lm[pip].z - lm[mcp].z) * 0.85;
    const v2x = lm[tip].x - lm[pip].x, v2y = lm[tip].y - lm[pip].y, v2z = (lm[tip].z - lm[pip].z) * 0.85;
    const l1 = Math.hypot(v1x, v1y, v1z) + 1e-6;
    const l2 = Math.hypot(v2x, v2y, v2z) + 1e-6;
    return (v1x * v2x + v1y * v2y + v1z * v2z) / (l1 * l2);
  }
  // Strict thresholds with a clear deadband between extended (>0.58) and curled (<0.28) to prevent false transitions!
  function isStrictlyExtended(lm, mcp, pip, tip) {
    const str = fingerStraightness(lm, mcp, pip, tip);
    const ratio = dist3D(lm[tip], lm[0]) / (dist3D(lm[pip], lm[0]) + 1e-6);
    return str > 0.56 && ratio > 1.09;
  }
  function isStrictlyCurled(lm, mcp, pip, tip) {
    const str = fingerStraightness(lm, mcp, pip, tip);
    const ratio = dist3D(lm[tip], lm[0]) / (dist3D(lm[pip], lm[0]) + 1e-6);
    return str < 0.28 || ratio < 0.99;
  }

  // LEFT HAND -> 5-Finger Element Selector with strict margin separation!
  function classifyLeftHandElement(lm) {
    const sc = dist2D(lm[0], lm[9]) + 1e-6;
    const dIdx = dist2D(lm[4], lm[8]) / sc;
    const dMid = dist2D(lm[4], lm[12]) / sc;
    const dRng = dist2D(lm[4], lm[16]) / sc;
    const dPnk = dist2D(lm[4], lm[20]) / sc;

    const allPinches = [
      { el: 'lightning', d: dIdx, thresh: 0.36, label: '👈 雷' },
      { el: 'ice',       d: dMid, thresh: 0.39, label: '👈 冰' },
      { el: 'cosmos',    d: dRng, thresh: 0.41, label: '👈 空' },
      { el: 'nature',    d: dPnk, thresh: 0.44, label: '👈 风' },
    ];
    const sorted = allPinches.slice().sort((a, b) => a.d - b.d);
    const best = sorted[0];
    const second = sorted[1];

    // Require clear winner AND separation margin so adjacent fingers never flicker!
    if (best.d < best.thresh && (second.d - best.d > 0.07 || best.d < best.thresh * 0.72)) {
      return { element: best.el, label: best.label };
    }

    // Fire (🔥): All 4 other fingers open, NO accidental pinch near any fingertip, and thumb clearly tucked inward!
    const idxE = isStrictlyExtended(lm, 5, 6, 8);
    const midE = isStrictlyExtended(lm, 9, 10, 12);
    const rngE = isStrictlyExtended(lm, 13, 14, 16);
    const pnkE = isStrictlyExtended(lm, 17, 18, 20);
    const minTipDist = Math.min(dIdx, dMid, dRng, dPnk);
    const thumbToPalm = Math.min(dist2D(lm[4], lm[9]), dist2D(lm[4], lm[13])) / sc;
    const thumbBent = fingerStraightness(lm, 1, 2, 4) < 0.45 && thumbToPalm < 0.56;

    if (idxE && midE && rngE && pnkE && minTipDist > 0.50 && thumbBent) {
      return { element: 'fire', label: '👈 炎' };
    }

    return { element: null, label: '🖐 左手待机' };
  }

  // RIGHT HAND -> Strictly disjoint poses (zero overlap between Point / Palm / Fist / Peace / Pinch!)
  function classifyRightHandPose(lm) {
    const sc = dist2D(lm[0], lm[9]) + 1e-6;
    const idxE = isStrictlyExtended(lm, 5, 6, 8);
    const midE = isStrictlyExtended(lm, 9, 10, 12);
    const rngE = isStrictlyExtended(lm, 13, 14, 16);
    const pnkE = isStrictlyExtended(lm, 17, 18, 20);

    const idxC = isStrictlyCurled(lm, 5, 6, 8);
    const midC = isStrictlyCurled(lm, 9, 10, 12);
    const rngC = isStrictlyCurled(lm, 13, 14, 16);
    const pnkC = isStrictlyCurled(lm, 17, 18, 20);

    const dPinch = dist2D(lm[4], lm[8]) / sc;

    // 1) Open Palm (🖐): ALL 4 fingers clearly straight & not pinching!
    if (idxE && midE && rngE && pnkE && dPinch > 0.46) {
      return { pose: 'palm', label: '🖐 蓄势' };
    }
    // 2) Closed Fist (✊): ALL 4 fingers clearly curled!
    if (idxC && midC && rngC && pnkC) {
      return { pose: 'fist', label: '✊ 握拳' };
    }
    // 3) Peace Sign (✌️): Index + Middle straight, Ring + Pinky curled
    if (idxE && midE && rngC && pnkC && dPinch > 0.44) {
      return { pose: 'peace', label: '✌️ 转向' };
    }
    // 4) Trigger Pinch (🤏): Thumb+Index pinched cleanly while Middle/Ring/Pinky curled
    if (dPinch < 0.36 && midC && rngC && pnkC) {
      return { pose: 'pinch', label: '🤏 确认' };
    }
    // 5) Single Point (👆): ONLY Index clearly straight, Middle/Ring/Pinky curled, not pinching
    if (idxE && midC && rngC && pnkC && dPinch > 0.48) {
      return { pose: 'point', label: '👆 蓄势' };
    }
    return { pose: 'idle', label: '🤚 待命' };
  }

  class MagicGestureEngine {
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

      // Left-hand selection stability lock (220ms prevents accidental flicker)
      this.pendingEl = null;
      this.pendingElSince = 0;

      // Right-hand stability filter (requires consistent frames before changing pose!)
      this.stablePose = 'idle';
      this.candidatePose = 'idle';
      this.candidateCount = 0;

      // Right-hand Two-Stage Prime -> Confirm Release + Global Lockout (ZERO overlapping skills!)
      this.armedAction = null;
      this.armedSince = 0;
      this.armedCharge = 0;
      this.armedGraceUntil = 0;
      this.globalLockUntil = 0;      // Prevents ANY second skill firing right after a cast!
      this.fistBlockedUntilOpen = false; // If fist was used to confirm Palm or already fired once, MUST open hand first!

      // Smoothed right-hand kinematics
      this.smoothPalm = null;
      this.smoothScale = null;
      this.smoothSpeed = 0;
      this.prevSmoothX = null;

      this.selectActive = false;
      this.rightFistHolding = false;
      this.pendingFistSince = 0;
      this.fistReleaseSpeed = 0;
    }

    async start() {
      if (this.active || this._starting) return;
      this._starting = true;
      this.cb.onStatus?.('loading', '正在请求摄像头权限...');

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
        this.cb.onStatus?.('loading', '正在加载手势识别模型...');
        this.cb.onLabel?.('⏳ 加载中...');

        const primaryBase = await ensureMediaPipeLoaded();
        const bases = [primaryBase, ...MP_CDNS.filter((b) => b !== primaryBase)];
        let ok = false;
        for (const base of bases) {
          try {
            const inst = new window.Hands({ locateFile: (file) => `${base}/${file}` });
            inst.setOptions({
              maxNumHands: 2,
              modelComplexity: 1, // Higher accuracy landmark tracking!
              minDetectionConfidence: 0.70,
              minTrackingConfidence: 0.65,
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
        if (!ok) throw new Error('手势 AI 初始化失败，请按 V 重试');

        this.active = true;
        this.cb.onStatus?.('live', '双手魔法操控已启动');
        this.cb.onLabel?.('左手切元素 · 右手施法');

        const loop = async () => {
          if (!this.active) return;
          const now = performance.now();
          if (!this.busy && this.video.readyState >= 2 && now - this.lastInfer >= 34) {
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
      this._resetRightState();
      this.cb.onHands?.([]);
      this.cb.onStatus?.('off', '摄像头已关闭');
    }

    _resetRightState() {
      if (this.armedAction) {
        this.armedAction = null;
        this.armedCharge = 0;
        this.cb.onRightCharge?.(null, 0);
      }
      if (this.selectActive) {
        this.selectActive = false;
        this.cb.onSelectMode?.(false, 0, 0);
      }
      if (this.rightFistHolding) {
        this.rightFistHolding = false;
        this.cb.onRightFistRelease?.(false);
      }
      this.stablePose = 'idle';
      this.candidatePose = 'idle';
      this.candidateCount = 0;
      this.fistBlockedUntilOpen = false;
      this.smoothPalm = null;
      this.smoothScale = null;
      this.prevSmoothX = null;
      this.pendingFistSince = 0;
    }

    _drawOverlay(leftLm, rightLm) {
      const ctx = this.ctx;
      const w = this.canvas.width, h = this.canvas.height;
      ctx.clearRect(0, 0, w, h);

      const drawHand = (lm, strokeCol, tipCol, tag) => {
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
          ctx.arc(lm[idx].x * w, lm[idx].y * h, idx === 4 || idx === 8 ? 4.2 : 2.8, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(tag, lm[0].x * w - 12, lm[0].y * h + 14);
      };

      drawHand(leftLm, 'rgba(255, 188, 72, 0.92)', '#ffe680', '左·切');
      drawHand(rightLm, 'rgba(84, 245, 255, 0.92)', '#68f6ff', '右·控');
    }

    _onResults(results) {
      const rawHands = results.multiHandLandmarks || [];
      const handedness = results.multiHandedness || [];

      if (rawHands.length === 0) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.cb.onHands?.([]);
        this._resetRightState();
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

      this._drawOverlay(leftLm, rightLm);
      const outHands = [];
      if (leftLm) outHands.push({ side: 'left', lm: leftLm });
      if (rightLm) outHands.push({ side: 'right', lm: rightLm });
      this.cb.onHands?.(outHands);

      const now = performance.now();
      const statusParts = [];

      // 1) LEFT HAND -> Strict 5-Finger Element Selector (220ms stability lock!)
      if (leftLm) {
        const leftRes = classifyLeftHandElement(leftLm);
        statusParts.push(leftRes.label);
        if (leftRes.element) {
          if (leftRes.element !== this.pendingEl) {
            this.pendingEl = leftRes.element;
            this.pendingElSince = now;
          } else if (now - this.pendingElSince > 220) {
            this.cb.onElementSelect?.(leftRes.element);
          }
        } else {
          this.pendingEl = null;
        }
      } else {
        this.pendingEl = null;
      }

      // 2) RIGHT HAND -> Precision Debounced Zero-Overlap Casting
      if (!rightLm) {
        this._resetRightState();
        if (statusParts.length) this.cb.onLabel?.(statusParts.join(' | '));
        return;
      }

      const palmRaw = { x: rightLm[9].x, y: rightLm[9].y };
      const handScale = dist2D(rightLm[0], rightLm[9]);
      const tip = rightLm[8];
      const aimNdc = { x: (tip.x - 0.5) * 1.75, y: -(tip.y - 0.5) * 1.55 };
      this.cb.onRightAim?.(aimNdc);

      let rawDeltaX = 0, instSpeed = 0, scaleSurge = 0;
      if (!this.smoothPalm) {
        this.smoothPalm = { x: palmRaw.x, y: palmRaw.y };
        this.smoothScale = handScale;
        this.prevSmoothX = palmRaw.x;
      } else {
        const prevX = this.smoothPalm.x, prevY = this.smoothPalm.y;
        this.smoothPalm.x += (palmRaw.x - this.smoothPalm.x) * 0.34;
        this.smoothPalm.y += (palmRaw.y - this.smoothPalm.y) * 0.34;
        instSpeed = Math.hypot(this.smoothPalm.x - prevX, this.smoothPalm.y - prevY);
        this.smoothSpeed = this.smoothSpeed * 0.55 + instSpeed * 0.45;
        scaleSurge = handScale - this.smoothScale;
        this.smoothScale += (handScale - this.smoothScale) * 0.24;
        rawDeltaX = this.smoothPalm.x - this.prevSmoothX;
        this.prevSmoothX = this.smoothPalm.x;
      }

      // 3-Frame Pose Stability Filter (eliminates single-frame misclassification!)
      const rawRes = classifyRightHandPose(rightLm);
      if (rawRes.pose === this.candidatePose) {
        this.candidateCount++;
      } else {
        this.candidatePose = rawRes.pose;
        this.candidateCount = 1;
      }
      // Fast accept for confirm triggers (pinch/fist) after 2 frames, normal poses after 3 frames
      const needFrames = (rawRes.pose === 'pinch' || rawRes.pose === 'fist') ? 2 : 3;
      if (this.candidateCount >= needFrames) {
        this.stablePose = this.candidatePose;
      }
      const pose = this.stablePose;

      // Clear fistBlock once user opens hand cleanly (not fist)
      if (pose !== 'fist') {
        this.fistBlockedUntilOpen = false;
      }

      // Global Cast Lockout Window (prevents two skills EVER overlapping back-to-back!)
      if (now < this.globalLockUntil && !this.rightFistHolding) {
        if (this.armedAction) {
          this.armedAction = null;
          this.armedCharge = 0;
          this.cb.onRightCharge?.(null, 0);
        }
        statusParts.push(rawRes.label);
        this.cb.onLabel?.(statusParts.join(' | '));
        return;
      }

      // A) PEACE SIGN (✌️) -> Camera Steer Mode
      if (pose === 'peace' && !this.rightFistHolding) {
        if (this.armedAction) {
          this.armedAction = null; this.armedCharge = 0;
          this.cb.onRightCharge?.(null, 0);
        }
        this.selectActive = true;
        const sx = this.smoothPalm.x - 0.52;
        const sy = this.smoothPalm.y - 0.50;
        const steerX = Math.abs(sx) > 0.085 ? (sx - Math.sign(sx) * 0.085) * 2.1 : 0;
        const steerY = Math.abs(sy) > 0.085 ? (sy - Math.sign(sy) * 0.085) * 1.6 : 0;
        this.cb.onSelectMode?.(true, steerX, steerY);
        statusParts.push('✌️ 视角转向');
        this.cb.onLabel?.(statusParts.join(' | '));
        return;
      } else if (this.selectActive && pose !== 'fist') {
        this.selectActive = false;
        this.cb.onSelectMode?.(false, 0, 0);
      }

      // B) PALM ULTIMATE CONFIRMATION BY CLENCHING FIST (🖐蓄满 -> ✊引爆，并锁定 fist 防止重叠触发 ✊ 技能！)
      if (this.armedAction === 'palm' && this.armedCharge >= 0.60 && pose === 'fist') {
        this.armedAction = null;
        this.armedCharge = 0;
        this.globalLockUntil = now + 900;
        this.fistBlockedUntilOpen = true; // CRITICAL: prevents holding this fist from ALSO triggering Fist skill!
        this.cb.onRightCharge?.(null, 0);
        this.cb.onRightRelease?.('palm', aimNdc);
        statusParts.push('💥 领域释放');
        this.cb.onLabel?.(statusParts.join(' | '));
        return;
      }

      // C) POINT SKILL CONFIRMATION BY PINCH TRIGGER (👆蓄满 -> 🤏扣扳机)
      if (this.armedAction === 'point' && this.armedCharge >= 0.50 && pose === 'pinch') {
        this.armedAction = null;
        this.armedCharge = 0;
        this.globalLockUntil = now + 850;
        this.cb.onRightCharge?.(null, 0);
        this.cb.onRightRelease?.('point', aimNdc);
        statusParts.push('⚡ 神技释放');
        this.cb.onLabel?.(statusParts.join(' | '));
        return;
      }

      // D) CLOSED FIST (✊) -> Doctor Strange Horizontal Time Slide (Wind) OR Unique Fist Skill!
      if (pose === 'fist') {
        if (this.armedAction) {
          this.armedAction = null; this.armedCharge = 0;
          this.cb.onRightCharge?.(null, 0);
        }
        if (this.fistBlockedUntilOpen) {
          statusParts.push('✊ 松开手掌复位');
          this.cb.onLabel?.(statusParts.join(' | '));
          return;
        }
        if (!this.rightFistHolding) {
          if (!this.pendingFistSince) this.pendingFistSince = now;
          if (now - this.pendingFistSince > 190 && now >= this.globalLockUntil) {
            this.rightFistHolding = true;
            this.pendingFistSince = 0;
            if (this.selectActive) {
              this.selectActive = false;
              this.cb.onSelectMode?.(false, 0, 0);
            }
            this.cb.onRightFistStart?.(aimNdc);
          }
        } else {
          // Responsive, jitter-filtered horizontal slide for short-travel Doctor Strange Time Rewind!
          if (Math.abs(rawDeltaX) > 0.0026 && Math.abs(rawDeltaX) < 0.16) {
            this.cb.onRightFistSlide?.(rawDeltaX);
          }
          this.fistReleaseSpeed = this.smoothSpeed;
          this.cb.onRightFistHold?.(aimNdc);
        }
        statusParts.push(this.rightFistHolding ? '✊ 握拳掌控（左右短距平移）' : '✊ 确认握拳');
        this.cb.onLabel?.(statusParts.join(' | '));
        return;
      } else {
        this.pendingFistSince = 0;
        if (this.rightFistHolding) {
          const isThrow = Math.max(this.smoothSpeed, this.fistReleaseSpeed) > 0.036 || scaleSurge > 0.032;
          this.rightFistHolding = false;
          this.globalLockUntil = now + 450;
          this.cb.onRightFistRelease?.(isThrow);
          statusParts.push('🤚 松手复位');
          this.cb.onLabel?.(statusParts.join(' | '));
          return;
        }
      }

      // E) TWO-STAGE PRIME & CHARGE FOR POINT (👆) & PALM (🖐)!
      if (pose === 'point' || pose === 'palm') {
        const chargeTime = pose === 'palm' ? 620 : 440;
        if (this.armedAction !== pose) {
          this.armedAction = pose;
          this.armedSince = now;
          this.armedCharge = 0;
        }
        this.armedGraceUntil = now + 200;
        this.armedCharge = Math.min(1, (now - this.armedSince) / chargeTime);
        this.cb.onRightCharge?.(pose, this.armedCharge, aimNdc);

        const readyThresh = pose === 'palm' ? 0.60 : 0.50;
        const speedThresh = pose === 'palm' ? 0.062 : 0.052;
        const pushThresh = pose === 'palm' ? 0.032 : 0.026;

        if (this.armedCharge >= readyThresh && now >= this.globalLockUntil && (instSpeed > speedThresh || scaleSurge > pushThresh)) {
          const act = this.armedAction;
          this.armedAction = null;
          this.armedCharge = 0;
          this.globalLockUntil = now + 900;
          this.cb.onRightCharge?.(null, 0);
          this.cb.onRightRelease?.(act, aimNdc);
          statusParts.push(act === 'palm' ? '💥 推掌引爆' : '⚡ 甩指释放');
        } else {
          const pct = Math.round(this.armedCharge * 100);
          statusParts.push(pose === 'palm' ? `🖐 蓄势 ${pct}%` : `👆 蓄势 ${pct}%`);
        }
      } else {
        if (this.armedAction && now > this.armedGraceUntil) {
          this.armedAction = null;
          this.armedCharge = 0;
          this.cb.onRightCharge?.(null, 0);
        }
        statusParts.push(rawRes.label);
      }

      if (statusParts.length) this.cb.onLabel?.(statusParts.join(' | '));
    }
  }

  window.MagicGestureEngine = MagicGestureEngine;
})();
