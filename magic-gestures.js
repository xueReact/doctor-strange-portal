// Dual-Hand Tactile Magic Gesture Engine
// LEFT HAND: 5-Finger Element Selector (Thumb bent = Fire, Pinches = Lightning / Ice / Cosmos / Wind)
// RIGHT HAND:
//   - ✌️ Peace / Sword-Fingers -> Select Mode (steer view & lock target object!)
//   - 👆 Single Point -> Prime & Charge -> Flick / Forward Thrust / Pinch-Trigger to CONFIRM release!
//   - 🖐 Open Palm -> Prime & Charge Ultimate -> Clench Fist OR Forward Push to CONFIRM release!
//   - ✊ Closed Fist ->
//       * Wind: Weighted Horizontal Slide (Slide Right -> restore more, Slide Left -> rewind less)
//       * Telekinesis: Grab locked object -> Open calmly to GENTLY PLACE, or Swipe-open fast to HURL!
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
        settled = true;
        s.remove();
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
  function isExt(lm, mcp, pip, tip) {
    return fingerStraightness(lm, mcp, pip, tip) > 0.45 && dist3D(lm[tip], lm[0]) / (dist3D(lm[pip], lm[0]) + 1e-6) > 1.05;
  }
  function isCurl(lm, mcp, pip, tip) {
    return fingerStraightness(lm, mcp, pip, tip) < 0.38 || dist3D(lm[tip], lm[0]) / (dist3D(lm[pip], lm[0]) + 1e-6) < 1.04;
  }

  function classifyLeftHandElement(lm) {
    const sc = dist2D(lm[0], lm[9]) + 1e-6;
    const dIdx = dist2D(lm[4], lm[8]) / sc;
    const dMid = dist2D(lm[4], lm[12]) / sc;
    const dRng = dist2D(lm[4], lm[16]) / sc;
    const dPnk = dist2D(lm[4], lm[20]) / sc;

    const pinches = [
      { el: 'lightning', d: dIdx, thresh: 0.43, label: '👈 雷神' },
      { el: 'ice',       d: dMid, thresh: 0.45, label: '👈 冰皇' },
      { el: 'cosmos',    d: dRng, thresh: 0.47, label: '👈 星界' },
      { el: 'nature',    d: dPnk, thresh: 0.50, label: '👈 天象' },
    ].filter((p) => p.d < p.thresh);

    if (pinches.length > 0) {
      pinches.sort((a, b) => a.d - b.d);
      return { element: pinches[0].el, label: pinches[0].label };
    }

    const idxE = isExt(lm, 5, 6, 8);
    const midE = isExt(lm, 9, 10, 12);
    const rngE = isExt(lm, 13, 14, 16);
    const pnkE = isExt(lm, 17, 18, 20);
    const fourOpen = (idxE ? 1 : 0) + (midE ? 1 : 0) + (rngE ? 1 : 0) + (pnkE ? 1 : 0) >= 3;

    const thumbToPalm = Math.min(dist2D(lm[4], lm[9]), dist2D(lm[4], lm[13]), dist2D(lm[4], lm[5])) / sc;
    const thumbBent = fingerStraightness(lm, 1, 2, 4) < 0.52 || thumbToPalm < 0.62;
    if (fourOpen && thumbBent) {
      return { element: 'fire', label: '👈 炎帝' };
    }

    return { element: null, label: '🖐 左手待机' };
  }

  function classifyRightHandPose(lm) {
    const sc = dist2D(lm[0], lm[9]) + 1e-6;
    const idxE = isExt(lm, 5, 6, 8);
    const midE = isExt(lm, 9, 10, 12);
    const rngE = isExt(lm, 13, 14, 16);
    const pnkE = isExt(lm, 17, 18, 20);

    const idxC = isCurl(lm, 5, 6, 8);
    const midC = isCurl(lm, 9, 10, 12);
    const rngC = isCurl(lm, 13, 14, 16);
    const pnkC = isCurl(lm, 17, 18, 20);

    const pinchIdx = dist2D(lm[4], lm[8]) / sc < 0.42;
    const extCount = (idxE ? 1 : 0) + (midE ? 1 : 0) + (rngE ? 1 : 0) + (pnkE ? 1 : 0);

    if (extCount >= 4) return { pose: 'palm', label: '🖐 领域蓄势' };
    if (idxC && midC && rngC && pnkC) return { pose: 'fist', label: '✊ 握拳掌控' };
    if (idxE && midE && rngC && pnkC) return { pose: 'peace', label: '✌️ 选定转向' };
    if (pinchIdx && midC && rngC && pnkC) return { pose: 'pinch', label: '🤏 扳机确认' };
    if (idxE && midC && rngC && pnkC) return { pose: 'point', label: '👆 神技蓄势' };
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

      // Left-hand selection debounce
      this.pendingEl = null;
      this.pendingElSince = 0;

      // Right-hand two-stage Prime -> Confirm Release state
      this.armedAction = null;     // 'point' | 'palm' | null
      this.armedSince = 0;
      this.armedCharge = 0;        // 0..1
      this.armedGraceUntil = 0;
      this.lastCastAt = 0;

      // Smoothed right-hand kinematics (for deliberate thrust/flick & damped horizontal time-slide)
      this.smoothPalm = null;
      this.smoothScale = null;
      this.smoothSpeed = 0;
      this.prevSmoothX = null;

      // Peace-sign Select & Steer state
      this.selectActive = false;

      // Fist hold (Telekinesis or Wind Horizontal Time-Slide)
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
          } else {
            throw err;
          }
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
        this.cb.onStatus?.('loading', '正在加载轻量化手势 AI...');
        this.cb.onLabel?.('⏳ 加载手势 AI...');

        const primaryBase = await ensureMediaPipeLoaded();
        const bases = [primaryBase, ...MP_CDNS.filter((b) => b !== primaryBase)];
        let ok = false;
        for (const base of bases) {
          try {
            const inst = new window.Hands({ locateFile: (file) => `${base}/${file}` });
            inst.setOptions({
              maxNumHands: 2,
              modelComplexity: 0,
              minDetectionConfidence: 0.64,
              minTrackingConfidence: 0.58,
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
        this.cb.onLabel?.('👆/🖐 蓄力后推/握拳释放 · ✌️ 选定转向');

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
      this.smoothPalm = null;
      this.smoothScale = null;
      this.prevSmoothX = null;
      this.pendingFistSince = 0;
    }

    _drawOverlay(leftLm, rightLm) {
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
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

      let leftLm = null;
      let rightLm = null;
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

      // 1) LEFT HAND -> 5-Finger Element Selector
      if (leftLm) {
        const leftRes = classifyLeftHandElement(leftLm);
        statusParts.push(leftRes.label);
        if (leftRes.element) {
          if (leftRes.element !== this.pendingEl) {
            this.pendingEl = leftRes.element;
            this.pendingElSince = now;
          } else if (now - this.pendingElSince > 160) {
            this.cb.onElementSelect?.(leftRes.element);
          }
        } else {
          this.pendingEl = null;
        }
      } else {
        this.pendingEl = null;
      }

      // 2) RIGHT HAND -> Tactile Two-Stage Control (Prime -> Confirm Release / Peace Select / Weighted Horizontal Slide)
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

      // Low-pass filter palm position & scale to eliminate webcam jitter
      let rawDeltaX = 0;
      let instSpeed = 0;
      let scaleSurge = 0;
      if (!this.smoothPalm) {
        this.smoothPalm = { x: palmRaw.x, y: palmRaw.y };
        this.smoothScale = handScale;
        this.prevSmoothX = palmRaw.x;
      } else {
        const prevX = this.smoothPalm.x;
        const prevY = this.smoothPalm.y;
        this.smoothPalm.x += (palmRaw.x - this.smoothPalm.x) * 0.28;
        this.smoothPalm.y += (palmRaw.y - this.smoothPalm.y) * 0.28;
        instSpeed = Math.hypot(this.smoothPalm.x - prevX, this.smoothPalm.y - prevY);
        this.smoothSpeed = this.smoothSpeed * 0.55 + instSpeed * 0.45;
        scaleSurge = handScale - this.smoothScale;
        this.smoothScale += (handScale - this.smoothScale) * 0.22;
        rawDeltaX = this.smoothPalm.x - this.prevSmoothX;
        this.prevSmoothX = this.smoothPalm.x;
      }

      const rightRes = classifyRightHandPose(rightLm);
      const pose = rightRes.pose;

      // A) PEACE SIGN (✌️) -> Select & Steer Camera Mode!
      if (pose === 'peace' && !this.rightFistHolding) {
        if (this.armedAction) {
          this.armedAction = null;
          this.armedCharge = 0;
          this.cb.onRightCharge?.(null, 0);
        }
        this.selectActive = true;
        // Deadzone around center (0.5, 0.5) so slight hand wobble doesn't drift camera
        const sx = this.smoothPalm.x - 0.52;
        const sy = this.smoothPalm.y - 0.50;
        const steerX = Math.abs(sx) > 0.085 ? (sx - Math.sign(sx) * 0.085) * 2.1 : 0;
        const steerY = Math.abs(sy) > 0.085 ? (sy - Math.sign(sy) * 0.085) * 1.6 : 0;
        this.cb.onSelectMode?.(true, steerX, steerY);
        statusParts.push('✌️ 选定转向（握拳抓取）');
        this.cb.onLabel?.(statusParts.join(' | '));
        return;
      } else if (this.selectActive && pose !== 'fist') {
        this.selectActive = false;
        this.cb.onSelectMode?.(false, 0, 0);
      }

      // B) PALM ULTIMATE CONFIRMATION BY CLENCHING FIST (🖐蓄满 -> ✊引爆!)
      if (this.armedAction === 'palm' && this.armedCharge >= 0.55 && pose === 'fist') {
        this.armedAction = null;
        this.armedCharge = 0;
        this.lastCastAt = now;
        this.cb.onRightCharge?.(null, 0);
        this.cb.onRightRelease?.('palm', aimNdc);
        statusParts.push('💥 握拳收束 · 领域释放！');
        this.cb.onLabel?.(statusParts.join(' | '));
        return;
      }

      // C) POINT SKILL CONFIRMATION BY PINCH TRIGGER (👆蓄满 -> 🤏扣扳机!)
      if (this.armedAction === 'point' && this.armedCharge >= 0.45 && pose === 'pinch') {
        this.armedAction = null;
        this.armedCharge = 0;
        this.lastCastAt = now;
        this.cb.onRightCharge?.(null, 0);
        this.cb.onRightRelease?.('point', aimNdc);
        statusParts.push('⚡ 扣指触发 · 神技释放！');
        this.cb.onLabel?.(statusParts.join(' | '));
        return;
      }

      // D) CLOSED FIST (✊) -> Telekinesis Grab / Weighted Horizontal Time-Slide / Time-Freeze!
      if (pose === 'fist') {
        if (this.armedAction) {
          this.armedAction = null;
          this.armedCharge = 0;
          this.cb.onRightCharge?.(null, 0);
        }
        if (!this.rightFistHolding) {
          if (!this.pendingFistSince) this.pendingFistSince = now;
          if (now - this.pendingFistSince > 190 && now - this.lastCastAt > 500) {
            this.rightFistHolding = true;
            this.pendingFistSince = 0;
            this.lastCastAt = now;
            if (this.selectActive) {
              this.selectActive = false;
              this.cb.onSelectMode?.(false, 0, 0);
            }
            this.cb.onRightFistStart?.(aimNdc);
          }
        } else {
          // Steady Weighted Horizontal Slide (Deadzone 0.0045 filters micro-jitter!)
          if (Math.abs(rawDeltaX) > 0.0045 && Math.abs(rawDeltaX) < 0.14) {
            this.cb.onRightFistSlide?.(rawDeltaX);
          }
          this.fistReleaseSpeed = this.smoothSpeed;
          this.cb.onRightFistHold?.(aimNdc);
        }
        statusParts.push(this.rightFistHolding ? '✊ 握拳掌控（左右平移/松手放下）' : '✊ 确认握拳...');
        this.cb.onLabel?.(statusParts.join(' | '));
        return;
      } else {
        this.pendingFistSince = 0;
        if (this.rightFistHolding) {
          // Determine GENTLE PLACE vs HIGH-SPEED THROW upon releasing fist!
          const isThrow = Math.max(this.smoothSpeed, this.fistReleaseSpeed) > 0.036 || scaleSurge > 0.032;
          this.rightFistHolding = false;
          this.lastCastAt = now;
          this.cb.onRightFistRelease?.(isThrow);
          statusParts.push(isThrow ? '💨 甩手抛掷！' : '🪶 稳重放下');
          this.cb.onLabel?.(statusParts.join(' | '));
          return;
        }
      }

      // E) TWO-STAGE PRIME & CHARGE FOR POINT (👆) & PALM (🖐)!
      if (pose === 'point' || pose === 'palm') {
        const chargeTime = pose === 'palm' ? 680 : 480;
        if (this.armedAction !== pose) {
          this.armedAction = pose;
          this.armedSince = now;
          this.armedCharge = 0;
        }
        this.armedGraceUntil = now + 220;
        this.armedCharge = Math.min(1, (now - this.armedSince) / chargeTime);
        this.cb.onRightCharge?.(pose, this.armedCharge, aimNdc);

        // Deliberate Confirm Release Trigger: brisk forward push (scaleSurge) or crisp flick (instSpeed)!
        const readyThresh = pose === 'palm' ? 0.55 : 0.45;
        const speedThresh = pose === 'palm' ? 0.064 : 0.052;
        const pushThresh = pose === 'palm' ? 0.034 : 0.028;

        if (this.armedCharge >= readyThresh && now - this.lastCastAt > 420 && (instSpeed > speedThresh || scaleSurge > pushThresh)) {
          const act = this.armedAction;
          this.armedAction = null;
          this.armedCharge = 0;
          this.lastCastAt = now;
          this.cb.onRightCharge?.(null, 0);
          this.cb.onRightRelease?.(act, aimNdc);
          statusParts.push(act === 'palm' ? '💥 推掌引爆！' : '⚡ 甩指释放！');
        } else {
          const pct = Math.round(this.armedCharge * 100);
          const hint = pose === 'palm'
            ? (this.armedCharge >= readyThresh ? '🖐 蓄满 · 握拳/前推释放' : `🖐 蓄势 ${pct}%`)
            : (this.armedCharge >= readyThresh ? '👆 蓄满 · 甩指/捏合释放' : `👆 蓄势 ${pct}%`);
          statusParts.push(hint);
        }
      } else {
        // Brief grace window prevents losing charge during a 1-frame pose transition
        if (this.armedAction && now > this.armedGraceUntil) {
          this.armedAction = null;
          this.armedCharge = 0;
          this.cb.onRightCharge?.(null, 0);
        }
        statusParts.push(rightRes.label);
      }

      if (statusParts.length) {
        this.cb.onLabel?.(statusParts.join(' | '));
      }
    }
  }

  window.MagicGestureEngine = MagicGestureEngine;
})();
