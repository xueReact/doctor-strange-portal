// MediaPipe Hands Webcam Tracker & Non-Conflicting Multi-Gesture State Machine
// Supports 12 mutually exclusive gestures with strict global Action-Lock so every triggered skill finishes smoothly!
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
        // try next source
      }
    }
    throw new Error('无法加载 MediaPipe Hands 手势模型库（可使用鼠标或手势库演示）');
  }

  function dist2D(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function dist3D(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) * 0.85);
  }

  // Orientation-invariant 3D joint straightness (-1 folded .. +1 straight)
  function fingerStraightness(lm, mcp, pip, tip) {
    const v1x = lm[pip].x - lm[mcp].x;
    const v1y = lm[pip].y - lm[mcp].y;
    const v1z = (lm[pip].z - lm[mcp].z) * 0.85;
    const v2x = lm[tip].x - lm[pip].x;
    const v2y = lm[tip].y - lm[pip].y;
    const v2z = (lm[tip].z - lm[pip].z) * 0.85;
    const l1 = Math.hypot(v1x, v1y, v1z) + 1e-6;
    const l2 = Math.hypot(v2x, v2y, v2z) + 1e-6;
    return (v1x * v2x + v1y * v2y + v1z * v2z) / (l1 * l2);
  }

  function isFingerExtended(lm, mcp, pip, tip) {
    const straight = fingerStraightness(lm, mcp, pip, tip);
    const reachRatio = dist3D(lm[tip], lm[0]) / (dist3D(lm[pip], lm[0]) + 1e-6);
    return straight > 0.48 && reachRatio > 1.06;
  }

  function isFingerCurled(lm, mcp, pip, tip) {
    const straight = fingerStraightness(lm, mcp, pip, tip);
    const reachRatio = dist3D(lm[tip], lm[0]) / (dist3D(lm[pip], lm[0]) + 1e-6);
    return straight < 0.38 || reachRatio < 1.05;
  }

  // Thumb extended out away from palm (distinct from tucked thumb in a closed fist!)
  function isThumbExtended(lm) {
    const palmScale = dist2D(lm[0], lm[9]) + 1e-6;
    const tipToIndexMcp = dist2D(lm[4], lm[5]);
    const tipToPinkyMcp = dist2D(lm[4], lm[17]);
    const straight = fingerStraightness(lm, 1, 2, 4);
    return straight > 0.42 && tipToIndexMcp > palmScale * 0.45 && tipToPinkyMcp > palmScale * 0.65;
  }

  function analyzeHand(lm) {
    const thumb = isThumbExtended(lm);
    const index = isFingerExtended(lm, 5, 6, 8);
    const middle = isFingerExtended(lm, 9, 10, 12);
    const ring = isFingerExtended(lm, 13, 14, 16);
    const pinky = isFingerExtended(lm, 17, 18, 20);

    const indexCurled = isFingerCurled(lm, 5, 6, 8);
    const middleCurled = isFingerCurled(lm, 9, 10, 12);
    const ringCurled = isFingerCurled(lm, 13, 14, 16);
    const pinkyCurled = isFingerCurled(lm, 17, 18, 20);

    const fourCount = (index ? 1 : 0) + (middle ? 1 : 0) + (ring ? 1 : 0) + (pinky ? 1 : 0);

    // Palm axis (wrist -> middle MCP) normalized
    const pdx = lm[9].x - lm[0].x;
    const pdy = lm[9].y - lm[0].y;
    const plen = Math.hypot(pdx, pdy) + 1e-6;
    const palmDirX = pdx / plen;
    const palmDirY = pdy / plen; // < 0 means pointing UP, > 0 means pointing DOWN

    // Index finger axis (MCP -> TIP) normalized
    const idxDx = lm[8].x - lm[5].x;
    const idxDy = lm[8].y - lm[5].y;
    const idxLen = Math.hypot(idxDx, idxDy) + 1e-6;
    const idxDirX = idxDx / idxLen;
    const idxDirY = idxDy / idxLen;

    // Distinct single-hand canonical shapes (mutually exclusive bitmasks!)
    const isTwoFingerSword = index && middle && ringCurled && pinkyCurled;
    const isOnlyIndex = index && middleCurled && ringCurled && pinkyCurled;
    const isOkSign = dist2D(lm[4], lm[8]) < plen * 0.44 && middle && ring && pinky;
    const isSpider = thumb && index && middleCurled && ringCurled && pinky;
    const isShaka6 = thumb && indexCurled && middleCurled && ringCurled && pinky;
    const isThumbsUp =
      thumb &&
      indexCurled &&
      middleCurled &&
      ringCurled &&
      pinkyCurled &&
      lm[4].y < lm[2].y - 0.038 &&
      lm[4].y < lm[5].y - 0.025;
    const isThumbsDown =
      thumb &&
      indexCurled &&
      middleCurled &&
      ringCurled &&
      pinkyCurled &&
      lm[4].y > lm[2].y + 0.038 &&
      lm[4].y > lm[5].y + 0.025;
    const isFingerGun = thumb && index && middleCurled && ringCurled && pinkyCurled;
    const isPeaceV =
      index &&
      middle &&
      ringCurled &&
      pinkyCurled &&
      !thumb &&
      dist2D(lm[8], lm[12]) > plen * 0.28 &&
      idxDirY < -0.35;
    const isShush = !thumb && index && middleCurled && ringCurled && pinkyCurled && idxDirY < -0.62;
    const isOpenPalm = fourCount >= 4 && !isOkSign;
    const isClosedFist = fourCount === 0 && !isThumbsUp && !isThumbsDown && !isShaka6;

    return {
      lm,
      thumb,
      index,
      middle,
      ring,
      pinky,
      fourCount,
      scale: plen,
      palmDirX,
      palmDirY,
      idxDirX,
      idxDirY,
      isTwoFingerSword,
      isOnlyIndex,
      isOkSign,
      isSpider,
      isShaka6,
      isThumbsUp,
      isThumbsDown,
      isFingerGun,
      isPeaceV,
      isShush,
      isOpenPalm,
      isClosedFist,
    };
  }

  // Distance between two 2D line segments AB and CD (for exact crossed-index XX detection!)
  function segmentsDistance2D(a, b, c, d) {
    // Check intersection first
    function ccw(p1, p2, p3) {
      return (p3.y - p1.y) * (p2.x - p1.x) > (p2.y - p1.y) * (p3.x - p1.x);
    }
    if (ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d)) {
      return 0;
    }
    function ptSegDist(p, s1, s2) {
      const dx = s2.x - s1.x;
      const dy = s2.y - s1.y;
      const l2 = dx * dx + dy * dy + 1e-8;
      const t = Math.max(0, Math.min(1, ((p.x - s1.x) * dx + (p.y - s1.y) * dy) / l2));
      return Math.hypot(p.x - (s1.x + t * dx), p.y - (s1.y + t * dy));
    }
    return Math.min(
      ptSegDist(a, c, d),
      ptSegDist(b, c, d),
      ptSegDist(c, a, b),
      ptSegDist(d, a, b)
    );
  }

  const POSE_META = {
    kangkang:   { hold: 0.22, lock: 6600, label: '⚡ 康康「以下犯上」终极核爆' },
    crossx:     { hold: 0.22, lock: 1950, label: '❌ 不要再打啦，给你叉叉！' },
    heart:      { hold: 0.26, lock: 2150, label: '🫶 疯狂星期四，V我50！' },
    namaste:    { hold: 0.28, lock: 2550, label: '🙏 功德 +999，佛祖原谅你！' },
    spiritbomb: { hold: 0.30, lock: 3150, label: '🙌 元气弹 · 借我点赞！' },
    kamehameha: { hold: 0.28, lock: 2850, label: '👐 龟——派——气——功！' },
    elbow:      { hold: 0.24, lock: 3700, label: '❄️ 黑龙江省重肘出击！' },
    tiga:       { hold: 0.25, lock: 2750, label: '✨ 哉佩利敖射线！' },
    six_double: { hold: 0.24, lock: 2450, label: '🤙🤙 双倍 666！这波操作太秀啦！' },
    shield:     { hold: 0.28, lock: 3250, label: '🛡️ 想打我？绝对防御弹反！' },
    spider:     { hold: 0.24, lock: 2150, label: '🤟 你的好邻居来咯，粘住你！' },
    ok:         { hold: 0.24, lock: 1950, label: '👌 尊嘟假嘟？小小拿捏！' },
    six:        { hold: 0.26, lock: 1950, label: '🤙 哈哈哈哈可以呀 666 呀！' },
    thumbsup:   { hold: 0.26, lock: 2050, label: '👍 收藏加关注后台私信' },
    thumbsdown: { hold: 0.26, lock: 2050, label: '👎 菜就多练，给你差评！' },
    gun:        { hold: 0.24, lock: 1850, label: '🔫 biubiubiu打你打你' },
    peace:      { hold: 0.25, lock: 2050, label: '✌️ 汗流浃背了吧老弟！' },
    shush:      { hold: 0.28, lock: 2250, label: '🤫 全员闭嘴，听我指挥！' },
    repulsor:   { hold: 0.38, lock: 2350, label: '💥 贾维斯，给我轰他丫的！' },
  };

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

      // Circle drawing state
      this.trail = [];
      this.smoothPos = null;
      this.prevSmoothPos = null;
      this.lastFrameTime = 0;
      this.accumulatedSweep = 0;

      // Portal & unified action-lock state
      this.portalOpen = false;
      this.fistHoldTime = 0;
      this.pushHoldTime = 0;
      this.rightScaleHistory = [];
      this.lastSwipeTime = 0;
      this.lastMandalaAngle = 0;
      this.lastInferTime = 0;

      // Unified non-conflicting pose hold & lock machine
      this.pendingPose = null;
      this.pendingHoldTime = 0;
      this.actionLockUntil = 0;
      this.activeActionLabel = '';
    }

    setPortalOpen(isOpen) {
      this.portalOpen = isOpen;
      this.rightScaleHistory = [];
      if (!isOpen) {
        this.fistHoldTime = 0;
        this.pushHoldTime = 0;
      }
    }

    // External lock (e.g. when user triggers a skill via button/hotkey so webcam never clashes!)
    lockActions(durationMs, label) {
      const now = performance.now();
      this.actionLockUntil = Math.max(this.actionLockUntil, now + durationMs);
      this.activeActionLabel = label || '技能释放中';
      this.pendingPose = null;
      this.pendingHoldTime = 0;
      this.resetCircle();
    }

    resetCircle() {
      this.trail = [];
      this.accumulatedSweep = 0;
    }

    async start() {
      if (this.active) return;
      this.cb.onStatus?.('loading', '正在启动摄像头与高精度手势模型...');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('当前浏览器环境不支持摄像头（请使用 HTTPS / localhost 打开）');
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
        modelComplexity: 1,
        minDetectionConfidence: 0.68,
        minTrackingConfidence: 0.62,
      });
      this.hands.onResults((results) => this._onResults(results));

      this.active = true;
      this.lastFrameTime = performance.now();
      this.cb.onStatus?.('live', '摄像头手势已开启 · 23 种手势全部就绪（按 G 打开手势库）');

      const loop = async () => {
        if (!this.active) return;
        const nowTs = performance.now();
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
      this.pendingPose = null;
      this.pendingHoldTime = 0;
      this.cb.onHandsLandmarks?.([]);
      this.cb.onStatus?.('off', '摄像头已关闭 · 可用鼠标或按键/手势库体验');
    }

    // Strict priority classifier returning AT MOST ONE mutually exclusive skill pose!
    _classifySkillPose(analyzed, speed) {
      // ==================== TWO-HAND GESTURES (Highest Priority!) ====================
      if (analyzed.length >= 2) {
        const a = analyzed[0];
        const b = analyzed[1];
        const wristDist = dist2D(a.lm[0], b.lm[0]);
        const palmDist = dist2D(a.lm[9], b.lm[9]);
        const midTipDist = dist2D(a.lm[12], b.lm[12]);

        // 1) 康康「以下犯上」: Both two-finger sword, one UP + one DOWN, close together
        if (a.isTwoFingerSword && b.isTwoFingerSword) {
          const oppVert = (a.idxDirY < -0.45 && b.idxDirY > 0.45) || (b.idxDirY < -0.45 && a.idxDirY > 0.45);
          const close = palmDist < 0.44 || dist2D(a.lm[4], b.lm[4]) < 0.32;
          if (oppVert && close) return 'kangkang';
        }

        // 2) XX攻击: Both ONLY index finger extended + segments cross or touch at an X angle (>25 deg)!
        if (a.isOnlyIndex && b.isOnlyIndex) {
          const segDist = segmentsDistance2D(a.lm[5], a.lm[8], b.lm[5], b.lm[8]);
          const dot = Math.abs(a.idxDirX * b.idxDirX + a.idxDirY * b.idxDirY);
          if (segDist < 0.085 && dot < 0.90) return 'crossx';
        }

        // 2.5) 黑龙江肘击 ❄️: BOTH hands clenched into tight fists close together at chest (boxing/elbow guard clash!)
        if (a.isClosedFist && b.isClosedFist && palmDist < 0.38) {
          return 'elbow';
        }

        // 3) 双手比心 🫶 (疯狂星期四，V我50！): Index tips meet at top, thumb tips meet below, wrists arched apart
        const idxTipDist = dist2D(a.lm[8], b.lm[8]);
        const thumbTipDist = dist2D(a.lm[4], b.lm[4]);
        const thumbsBelowIndex = (a.lm[4].y + b.lm[4].y) * 0.5 > (a.lm[8].y + b.lm[8].y) * 0.5 + 0.028;
        if (idxTipDist < 0.145 && thumbTipDist < 0.165 && thumbsBelowIndex && wristDist > 0.105) {
          return 'heart';
        }

        // 4) 双手合十 🙏 (赛博木鱼功德+999): Both hands upright & pressed tightly together (wrists, palms & fingertips)
        if (
          a.fourCount >= 3 &&
          b.fourCount >= 3 &&
          a.palmDirY < -0.42 &&
          b.palmDirY < -0.42 &&
          palmDist < 0.14 &&
          wristDist < 0.16 &&
          midTipDist < 0.145
        ) {
          return 'namaste';
        }

        // 5) 双手高举过头顶 🙌 (元气弹): Both open palms raised high near top of frame & apart!
        if (
          a.fourCount >= 3 &&
          b.fourCount >= 3 &&
          a.lm[9].y < 0.34 &&
          b.lm[9].y < 0.34 &&
          palmDist > 0.22 &&
          a.palmDirY < -0.22 &&
          b.palmDirY < -0.22
        ) {
          return 'spiritbomb';
        }

        // 6) 龟派气功 👐: Wrists/heels pressed together while fingers cup open around energy sphere (not Namaste!)
        if (
          a.fourCount >= 3 &&
          b.fourCount >= 3 &&
          wristDist < 0.19 &&
          midTipDist > 0.145 &&
          palmDist < 0.26
        ) {
          return 'kamehameha';
        }

        // 7) 迪迦光波 (L-Cross): Both hands open/flat (>=3 fingers), ONE vertical + ONE horizontal forming L/+!
        if (a.fourCount >= 3 && b.fourCount >= 3) {
          const aVert = Math.abs(a.palmDirY) > 0.68 && Math.abs(a.palmDirX) < 0.52;
          const aHoriz = Math.abs(a.palmDirX) > 0.68 && Math.abs(a.palmDirY) < 0.52;
          const bVert = Math.abs(b.palmDirY) > 0.68 && Math.abs(b.palmDirX) < 0.52;
          const bHoriz = Math.abs(b.palmDirX) > 0.68 && Math.abs(b.palmDirY) < 0.52;
          const perpendicular = (aVert && bHoriz) || (bVert && aHoriz);
          const handsNear =
            dist2D(a.lm[0], b.lm[9]) < 0.34 ||
            dist2D(b.lm[0], a.lm[9]) < 0.34 ||
            palmDist < 0.36;
          if (perpendicular && handsNear) return 'tiga';
        }

        // 8) 双手 666 强化攻击: BOTH hands making Shaka 6!
        if (a.isShaka6 && b.isShaka6) return 'six_double';

        // 9) 双手能量护盾: BOTH hands open palms upright at chest height, clearly separated & steady!
        if (
          a.isOpenPalm &&
          b.isOpenPalm &&
          a.palmDirY < -0.32 &&
          b.palmDirY < -0.32 &&
          palmDist > 0.19 &&
          (a.lm[9].y + b.lm[9].y) * 0.5 >= 0.34 &&
          speed < 0.38
        ) {
          return 'shield';
        }

        // Single-hand iconic shapes when second hand is idle & primary hand is held steady (NOT circling!)
        if (speed < 0.30) {
          for (const h of analyzed) {
            if (h.isSpider) return 'spider';
            if (h.isOkSign) return 'ok';
            if (h.isShaka6) return 'six';
            if (h.isThumbsUp) return 'thumbsup';
            if (h.isThumbsDown) return 'thumbsdown';
            if (h.isFingerGun) return 'gun';
            if (h.isPeaceV) return 'peace';
            if (h.isShush) return 'shush';
          }
        }
        return null;
      }

      // ==================== SINGLE-HAND STATIC GESTURES ====================
      // Require steady hand (speed < 0.34) so sweeping your finger/hand in a circle to open a portal
      // NEVER gets hijacked by Shush / FingerGun / PeaceV / Repulsor!
      if (speed >= 0.34) return null;

      const h = analyzed[0];
      if (h.isSpider) return 'spider';
      if (h.isOkSign) return 'ok';
      if (h.isShaka6) return 'six';
      if (h.isThumbsUp) return 'thumbsup';
      if (h.isThumbsDown) return 'thumbsdown';
      if (h.isFingerGun) return 'gun';
      if (h.isPeaceV) return 'peace';
      if (h.isShush) return 'shush';

      // Iron Man Repulsor: 1 open palm upright & held VERY STEADY facing forward while portal is CLOSED
      if (!this.portalOpen && h.isOpenPalm && h.palmDirY < -0.28 && speed < 0.16) {
        return 'repulsor';
      }

      return null;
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
        this.trail = this.trail.filter((p) => now - p.t < 420);
        this.accumulatedSweep *= Math.max(0, 1 - dt * 3.0);
        this.fistHoldTime = 0;
        this.pushHoldTime = Math.max(0, this.pushHoldTime - dt * 2.0);
        this.pendingPose = null;
        this.pendingHoldTime = 0;
        this.cb.onGestureLabel?.(
          now < this.actionLockUntil ? `🔥 释放中：${this.activeActionLabel}` : '等待手部入镜...'
        );
        return;
      }

      // Mirror landmarks + preserve real handedness
      const rawHandedness = results.multiHandedness || [];
      const handsMirrored = multi.map((lm) =>
        lm.map((pt) => ({ x: 1 - pt.x, y: pt.y, z: pt.z }))
      );
      const handsTyped = handsMirrored.map((lm, idx) => {
        const rawLabel = rawHandedness[idx]?.label || '';
        const side = rawLabel === 'Right' ? 'left' : rawLabel === 'Left' ? 'right' : lm[9].x < 0.5 ? 'left' : 'right';
        return { lm, side };
      });

      this.cb.onHandsLandmarks?.(handsTyped);
      handsMirrored.forEach((lm) => this._drawHandSkeleton(lm, false));

      // STRICT GLOBAL ACTION LOCK: Never interrupt a skill mid-execution!
      if (now < this.actionLockUntil) {
        const remain = ((this.actionLockUntil - now) / 1000).toFixed(1);
        this.cb.onGestureLabel?.(`🔥 释放中：${this.activeActionLabel} (${remain}s)`);
        return;
      }

      // Analyze all visible hands once
      const analyzed = handsMirrored.map((lm) => analyzeHand(lm));

      // Track primary hand position & speed for circle/swipe/steady gating
      let primaryHand = handsMirrored[0];
      let anchorHand = null;
      if (handsMirrored.length >= 2) {
        const h0 = handsMirrored[0], h1 = handsMirrored[1];
        if (this.smoothPos) {
          const d0 = dist2D(h0[8], this.smoothPos);
          const d1 = dist2D(h1[8], this.smoothPos);
          primaryHand = d1 < d0 ? h1 : h0;
          anchorHand = d1 < d0 ? h0 : h1;
        } else {
          primaryHand = h1[9].x > h0[9].x ? h1 : h0;
          anchorHand = h1[9].x > h0[9].x ? h0 : h1;
        }
      }

      const primaryInfo = analyzed[handsMirrored.indexOf(primaryHand)];
      const rawX = primaryInfo.fourCount >= 1 ? primaryHand[8].x : primaryHand[9].x;
      const rawY = primaryInfo.fourCount >= 1 ? primaryHand[8].y : primaryHand[9].y;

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

      // Always record motion trail first so circle-drawing tracks smoothly from frame 1!
      this.trail.push({ x: this.smoothPos.x, y: this.smoothPos.y, t: now });
      while (this.trail.length > 0 && now - this.trail[0].t > 1050) {
        this.trail.shift();
      }

      // Determine if user is actively in a 2D circular portal-casting motion!
      // Once circle-drawing has started (accumulatedSweep > 0.75 rad) OR hand is sweeping briskly (speed > 0.36),
      // lock out static combat poses so drawing a circle NEVER accidentally triggers Shush / Gun / Peace / Repulsor!
      const isActivelyCircling = !this.portalOpen && (Math.abs(this.accumulatedSweep) > 0.75 || speed > 0.36);

      // ==========================================================
      // 0) PORTAL OPEN FAST-PATH: Right-Hand Forward Palm Swing -> INSTANT ENTER NEXT WORLD!
      // ==========================================================
      if (this.portalOpen) {
        // Prioritize right hand (fallback to single visible hand)
        const rightIdx = handsTyped.findIndex((ht) => ht.side === 'right');
        const enterIdx = rightIdx >= 0 ? rightIdx : 0;
        const enterInfo = analyzed[enterIdx];

        if (enterInfo && enterInfo.fourCount >= 3) {
          this.rightScaleHistory.push({ s: enterInfo.scale, t: now });
          while (this.rightScaleHistory.length > 0 && now - this.rightScaleHistory[0].t > 420) {
            this.rightScaleHistory.shift();
          }
          let minRecent = enterInfo.scale;
          for (const rec of this.rightScaleHistory) {
            if (rec.s < minRecent) minRecent = rec.s;
          }
          const scaleGrowth = enterInfo.scale - minRecent;

          // Brisk forward palm swing / thrust toward camera -> IMMEDIATELY step into the next world!
          if (scaleGrowth > 0.045 && enterInfo.scale > 0.145) {
            this.pushHoldTime = 0;
            this.rightScaleHistory = [];
            this.lockActions(1500, '穿越任意门');
            this.cb.onGestureLabel?.('🖐 右手掌往前一挥 · 进入下一个场景！');
            this.cb.onPushEnterComplete?.();
            return;
          }
        } else {
          this.rightScaleHistory = [];
        }
      }

      // ==========================================================
      // 1) CHECK STATIC COMBAT & HERO SKILL GESTURES (ONLY when NOT actively circling!)
      // ==========================================================
      if (!isActivelyCircling) {
        const pose = this._classifySkillPose(analyzed, speed);
        if (pose) {
          if (this.pendingPose === pose) {
            this.pendingHoldTime += dt;
          } else {
            this.pendingPose = pose;
            this.pendingHoldTime = 0;
          }
          // Quickly drain any stale trail sweep while holding a static pose
          this.accumulatedSweep *= Math.max(0, 1 - dt * 6.0);

          const meta = POSE_META[pose];
          const pct = Math.min(100, Math.round((this.pendingHoldTime / meta.hold) * 100));
          this.cb.onGestureLabel?.(`${meta.label} ${pct}%`);

          if (this.pendingHoldTime >= meta.hold) {
            this.lockActions(meta.lock, meta.label);
            if (pose === 'kangkang') {
              this.cb.onKangkangGesture?.();
            } else {
              this.cb.onSkillGesture?.(pose);
            }
          }
          return;
        } else {
          this.pendingPose = null;
          this.pendingHoldTime = 0;
        }
      } else {
        this.pendingPose = null;
        this.pendingHoldTime = 0;
      }

      // Draw anchor palm mandala when 2 hands are raised for Sling Ring
      if (anchorHand) {
        this._drawPalmMandala(anchorHand[9].x * w, anchorHand[9].y * h, 26);
      }

      this._drawSparkTrail();

      // ==========================================================
      // 2) PORTAL OPEN CONTROLS (Close Fist / Swipe Swap / Push Enter)
      // ==========================================================
      if (this.portalOpen) {
        if (primaryInfo.isClosedFist) {
          this.fistHoldTime += dt;
          this.pushHoldTime = Math.max(0, this.pushHoldTime - dt * 2);
          const pct = Math.min(100, Math.round((this.fistHoldTime / 0.48) * 100));
          this.cb.onGestureLabel?.(`✊ 握拳关闭传送门 ${pct}%`);
          if (this.fistHoldTime >= 0.48) {
            this.fistHoldTime = 0;
            this.lockActions(650, '关闭传送门');
            this.cb.onFistClose?.();
          }
          return;
        } else {
          this.fistHoldTime = Math.max(0, this.fistHoldTime - dt * 2.5);
        }

        // Pure sideways wave (constant depth, NOT lunging forward) -> reroll destination scene
        let minRecentScale = primaryInfo.scale;
        for (const rec of this.rightScaleHistory) {
          if (rec.s < minRecentScale) minRecentScale = rec.s;
        }
        const recentGrowth = primaryInfo.scale - minRecentScale;

        if (
          primaryInfo.fourCount >= 3 &&
          recentGrowth < 0.030 &&
          Math.abs(vx) > 1.55 &&
          Math.abs(vx) > Math.abs(vy) * 1.9 &&
          now - this.lastSwipeTime > 1250
        ) {
          this.lastSwipeTime = now;
          this.pushHoldTime = 0;
          this.rightScaleHistory = [];
          this.lockActions(650, '切换随机场景');
          this.cb.onGestureLabel?.('👋 挥手切换随机场景！');
          this.cb.onSwipeSwapScene?.();
          return;
        }

        // Steady forward palm hold fallback (0.36s) if user slowly moves palm close instead of a quick swing
        const rightIdx2 = handsTyped.findIndex((ht) => ht.side === 'right');
        const enterInfo2 = analyzed[rightIdx2 >= 0 ? rightIdx2 : 0];
        if (enterInfo2 && enterInfo2.isOpenPalm && enterInfo2.scale > 0.20) {
          this.pushHoldTime += dt;
          const progress = Math.min(1, this.pushHoldTime / 0.36);
          this.cb.onGestureLabel?.(`🖐 右手推掌步入传送门 ${Math.round(progress * 100)}%`);
          this.cb.onPushEnterProgress?.(progress);
          if (progress >= 1) {
            this.pushHoldTime = 0;
            this.rightScaleHistory = [];
            this.lockActions(1500, '穿越任意门');
            this.cb.onPushEnterComplete?.();
          }
          return;
        } else {
          if (this.pushHoldTime > 0) {
            this.pushHoldTime = Math.max(0, this.pushHoldTime - dt * 1.8);
            this.cb.onPushEnterProgress?.(Math.min(1, this.pushHoldTime / 0.36));
          }
          this.cb.onGestureLabel?.('🖐 右手掌往前一挥进入 · 👋 横挥换景 · ✊ 握拳关闭');
        }
        return;
      }

      // ==========================================================
      // 3) DOCTOR STRANGE CIRCLE DRAW (Strict 2D Circularity — Zero False Triggers!)
      // ==========================================================
      if (this.trail.length >= 7 && speed > 0.24 && !primaryInfo.isClosedFist) {
        let cx = 0, cy = 0;
        let minX = 1, maxX = 0, minY = 1, maxY = 0;
        for (const p of this.trail) {
          cx += p.x;
          cy += p.y;
          if (p.x < minX) minX = p.x;
          if (p.x > maxX) maxX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.y > maxY) maxY = p.y;
        }
        cx /= this.trail.length;
        cy /= this.trail.length;

        let avgR = 0;
        for (const p of this.trail) {
          avgR += Math.hypot(p.x - cx, p.y - cy);
        }
        avgR /= this.trail.length;

        // Require true 2D loop extent in BOTH X and Y (> 0.085) and real circle radius (> 0.055)
        // so horizontal waving, raising a hand, or vertical chops NEVER falsely open a portal!
        const spanX = maxX - minX;
        const spanY = maxY - minY;
        const isTrue2DLoop = avgR > 0.055 && spanX > 0.085 && spanY > 0.085;

        if (isTrue2DLoop) {
          const prevA = Math.atan2(this.prevSmoothPos.y - cy, this.prevSmoothPos.x - cx);
          const currA = Math.atan2(this.smoothPos.y - cy, this.smoothPos.x - cx);
          let dA = currA - prevA;
          while (dA > Math.PI) dA -= Math.PI * 2;
          while (dA < -Math.PI) dA += Math.PI * 2;

          const twoHandBoost = anchorHand ? 1.45 : 1.0;
          if (Math.abs(dA) > 0.03 && Math.abs(dA) < 1.05) {
            if (this.accumulatedSweep !== 0 && Math.sign(dA) !== Math.sign(this.accumulatedSweep)) {
              // Strong penalty on direction reversal so back-and-forth waving never accumulates!
              this.accumulatedSweep *= 0.65;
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

          this.cb.onGestureLabel?.(
            anchorHand
              ? `✨ 双手悬戒画圈蓄力 ${Math.round(charge * 100)}%`
              : `🔥 画圈召唤传送门 ${Math.round(charge * 100)}%`
          );

          if (charge >= 1) {
            this.lockActions(950, '开启悬戒任意门');
            this.cb.onCircleComplete?.();
          }
          return;
        }
      }

      this.accumulatedSweep *= Math.max(0, 1 - dt * 1.6);
      const decayCharge = Math.min(1, Math.abs(this.accumulatedSweep) / (Math.PI * 2.45));
      if (decayCharge > 0.02) {
        this.cb.onCircleDecay?.(decayCharge);
      }
      this.cb.onGestureLabel?.('✨ 空中画圈开传送门 · 或比出 17 大热梗招牌手势');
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
        const isTip = i === 8 || i === 12 || i === 4 || i === 20;
        ctx.fillStyle = isTip ? '#fff6cc' : '#ffaa2b';
        ctx.beginPath();
        ctx.arc(lm[i].x * w, lm[i].y * h, isTip ? 3.4 : 2.0, 0, Math.PI * 2);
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
