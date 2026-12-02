// Dual-Hand Magic Gesture Engine:
// LEFT HAND (Open Palm): 5 Fingers Select 5 Elements!
//   - Thumb Bent Inward -> 🔥 Fire (炎)
//   - Thumb + Index Pinch -> ⚡ Lightning (雷)
//   - Thumb + Middle Pinch -> ❄️ Ice (冰)
//   - Thumb + Ring Pinch -> 🌌 Cosmos / Gravity & Time (空)
//   - Thumb + Pinky Pinch -> 🌪 Tempest / Weather & Rewind (风)
// RIGHT HAND (Simple High-Accuracy Releases):
//   - 👆 Index Point -> Element Point Ultimate
//   - 🖐 Open Palm -> Element Domain / Weather Ultimate
//   - ✊ Closed Fist -> Telekinesis Grab (hold fist, open to throw!) OR Time-Stop / Rewind!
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
    return fingerStraightness(lm, mcp, pip, tip) < 0.36 || dist3D(lm[tip], lm[0]) / (dist3D(lm[pip], lm[0]) + 1e-6) < 1.04;
  }

  // Classify LEFT HAND 5-Finger Element Selection!
  function classifyLeftHandElement(lm) {
    const sc = dist2D(lm[0], lm[9]) + 1e-6;
    const dIdx = dist2D(lm[4], lm[8]) / sc;
    const dMid = dist2D(lm[4], lm[12]) / sc;
    const dRng = dist2D(lm[4], lm[16]) / sc;
    const dPnk = dist2D(lm[4], lm[20]) / sc;

    // 1) Check Thumb + Other Finger Pinches (pick closest pinch below threshold!)
    const pinches = [
      { el: 'lightning', d: dIdx, thresh: 0.43, label: '👈 拇指+食指捏合 → ⚡ 雷神' },
      { el: 'ice',       d: dMid, thresh: 0.45, label: '👈 拇指+中指捏合 → ❄️ 冰皇' },
      { el: 'cosmos',    d: dRng, thresh: 0.47, label: '👈 拇指+无名指捏合 → 🌌 星界' },
      { el: 'nature',    d: dPnk, thresh: 0.50, label: '👈 拇指+小指捏合 → 🌪 天象' },
    ].filter((p) => p.d < p.thresh);

    if (pinches.length > 0) {
      pinches.sort((a, b) => a.d - b.d);
      return { element: pinches[0].el, label: pinches[0].label };
    }

    // 2) Check Thumb Bent Inward while the other 4 fingers are held straight/flat! -> 🔥 Fire!
    const idxE = isExt(lm, 5, 6, 8);
    const midE = isExt(lm, 9, 10, 12);
    const rngE = isExt(lm, 13, 14, 16);
    const pnkE = isExt(lm, 17, 18, 20);
    const fourOpen = (idxE ? 1 : 0) + (midE ? 1 : 0) + (rngE ? 1 : 0) + (pnkE ? 1 : 0) >= 3;

    const thumbToPalm = Math.min(dist2D(lm[4], lm[9]), dist2D(lm[4], lm[13]), dist2D(lm[4], lm[5])) / sc;
    const thumbBent = fingerStraightness(lm, 1, 2, 4) < 0.52 || thumbToPalm < 0.62;
    if (fourOpen && thumbBent) {
      return { element: 'fire', label: '👈 大拇指弯曲 → 🔥 炎帝' };
    }

    return { element: null, label: '🖐 左手平掌待机（弯拇指/捏四指切换元素）' };
  }

  // Classify RIGHT HAND Simple 3-Gesture Release!
  function classifyRightHandAction(lm) {
    const idxE = isExt(lm, 5, 6, 8);
    const midE = isExt(lm, 9, 10, 12);
    const rngE = isExt(lm, 13, 14, 16);
    const pnkE = isExt(lm, 17, 18, 20);

    const idxC = isCurl(lm, 5, 6, 8);
    const midC = isCurl(lm, 9, 10, 12);
    const rngC = isCurl(lm, 13, 14, 16);
    const pnkC = isCurl(lm, 17, 18, 20);

    const extCount = (idxE ? 1 : 0) + (midE ? 1 : 0) + (rngE ? 1 : 0) + (pnkE ? 1 : 0);

    if (extCount >= 4) return { action: 'palm', label: '🖐 右手张掌 → 领域爆发！' };
    if (idxC && midC && rngC && pnkC) return { action: 'fist', label: '✊ 右手握拳 → 秘法 / 念力！' };
    if (idxE && midC && rngC && pnkC) return { action: 'point', label: '👆 右手单指 → 指尖神技！' };
    return { action: null, label: '🤚 右手待命（单指/张掌/握拳释放）' };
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

      this.pendingEl = null;
      this.pendingElSince = 0;
      this.pendingRight = null;
      this.pendingRightSince = 0;
      this.lastRightCastAt = 0;
      this.rightFistHolding = false;
      this.prevFistRoll = null;
      this.fistAnchor = null;
      this.prevFistOrbit = null;
    }

    async start() {
      if (this.active || this._starting) return;
      this._starting = true;
      this.cb.onStatus?.('loading', '正在请求摄像头权限...');

      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('当前浏览器不支持摄像头（请使用 HTTPS / localhost）');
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
        this.cb.onStatus?.('loading', '摄像头画面已就绪，正在加载轻量化手势 AI...');
        this.cb.onLabel?.('⏳ 正在加载手势 AI...');

        const primaryBase = await ensureMediaPipeLoaded();
        const bases = [primaryBase, ...MP_CDNS.filter((b) => b !== primaryBase)];
        let ok = false;
        for (const base of bases) {
          try {
            const inst = new window.Hands({ locateFile: (file) => `${base}/${file}` });
            inst.setOptions({
              maxNumHands: 2,
              modelComplexity: 0,
              minDetectionConfidence: 0.62,
              minTrackingConfidence: 0.56,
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
        this.cb.onStatus?.('live', '✨ 双手魔法操控已启动！左手五指切元素 · 右手三手势放神技！');
        this.cb.onLabel?.('👈 左手五指选元素 · 👉 右手单指/掌/拳施法');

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
      this.cb.onHands?.([]);
      this.cb.onStatus?.('off', '摄像头已关闭（按 V 随时开启）');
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
          ctx.arc(lm[idx].x * w, lm[idx].y * h, idx === 4 || idx === 8 ? 4.5 : 3, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(tag, lm[0].x * w - 12, lm[0].y * h + 14);
      };

      drawHand(leftLm, 'rgba(255, 188, 72, 0.92)', '#ffe680', '左手·选');
      drawHand(rightLm, 'rgba(84, 245, 255, 0.92)', '#68f6ff', '右手·放');
    }

    _onResults(results) {
      const rawHands = results.multiHandLandmarks || [];
      const handedness = results.multiHandedness || [];

      if (rawHands.length === 0) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.cb.onHands?.([]);
        if (this.rightFistHolding) {
          this.rightFistHolding = false;
          this.cb.onRightFistRelease?.();
        }
        return;
      }

      // Mirror X so webcam feels like a mirror!
      const items = rawHands.map((hand, idx) => {
        const lm = hand.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z }));
        const mpLabel = handedness[idx]?.label || '';
        return { lm, mpLabel, wristX: lm[0].x };
      });

      let leftLm = null;
      let rightLm = null;
      if (items.length >= 2) {
        // Spatial left/right in mirror view is 100% unambiguous when both hands are up!
        items.sort((a, b) => a.wristX - b.wristX);
        leftLm = items[0].lm;
        rightLm = items[1].lm;
      } else {
        const single = items[0];
        // In mirrored webcam, MediaPipe 'Right' corresponds to user's physical LEFT hand!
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
      let statusParts = [];

      // 1) Process LEFT HAND (5-Finger Element Selector!)
      if (leftLm) {
        const leftRes = classifyLeftHandElement(leftLm);
        statusParts.push(leftRes.label);
        if (leftRes.element) {
          if (leftRes.element !== this.pendingEl) {
            this.pendingEl = leftRes.element;
            this.pendingElSince = now;
          } else if (now - this.pendingElSince > 150) {
            this.cb.onElementSelect?.(leftRes.element);
          }
        } else {
          this.pendingEl = null;
        }
      } else {
        this.pendingEl = null;
      }

      // 2) Process RIGHT HAND (Simple 3-Gesture Spell Release!)
      if (rightLm) {
        const tip = rightLm[8];
        const aimNdc = { x: (tip.x - 0.5) * 1.75, y: -(tip.y - 0.5) * 1.55 };
        this.cb.onRightAim?.(aimNdc);

        const rightRes = classifyRightHandAction(rightLm);
        statusParts.push(rightRes.label);

        if (rightRes.action === 'fist') {
          const rollAngle = Math.atan2(rightLm[17].y - rightLm[5].y, rightLm[17].x - rightLm[5].x);
          const fistCenter = { x: rightLm[9].x, y: rightLm[9].y };

          if (!this.rightFistHolding) {
            if (this.pendingRight !== 'fist') {
              this.pendingRight = 'fist';
              this.pendingRightSince = now;
            } else if (now - this.pendingRightSince > 200 && now - this.lastRightCastAt > 650) {
              this.rightFistHolding = true;
              this.lastRightCastAt = now;
              this.prevFistRoll = rollAngle;
              this.fistAnchor = { x: fistCenter.x, y: fistCenter.y };
              this.prevFistOrbit = null;
              this.cb.onRightFistStart?.(aimNdc);
            }
          } else {
            // Measure BOTH wrist-twist rotation AND circular fist orbit!
            // In mirrored screen coords (+X right, +Y down), positive angle delta = CLOCKWISE (顺时针)!
            let deltaRad = 0;

            if (this.prevFistRoll !== null) {
              let dRoll = rollAngle - this.prevFistRoll;
              while (dRoll > Math.PI) dRoll -= Math.PI * 2;
              while (dRoll < -Math.PI) dRoll += Math.PI * 2;
              if (Math.abs(dRoll) > 0.014 && Math.abs(dRoll) < 0.85) {
                deltaRad += dRoll * 1.45;
              }
            }
            this.prevFistRoll = rollAngle;

            if (this.fistAnchor) {
              const ox = fistCenter.x - this.fistAnchor.x;
              const oy = fistCenter.y - this.fistAnchor.y;
              const oDist = Math.hypot(ox, oy);
              if (oDist > 0.032) {
                const orbAng = Math.atan2(oy, ox);
                if (this.prevFistOrbit !== null) {
                  let dOrb = orbAng - this.prevFistOrbit;
                  while (dOrb > Math.PI) dOrb -= Math.PI * 2;
                  while (dOrb < -Math.PI) dOrb += Math.PI * 2;
                  if (Math.abs(dOrb) > 0.012 && Math.abs(dOrb) < 0.75) {
                    deltaRad += dOrb * 0.95;
                  }
                }
                this.prevFistOrbit = orbAng;
              }
              // Slowly drift anchor toward fist center so user can recenter naturally
              this.fistAnchor.x += (fistCenter.x - this.fistAnchor.x) * 0.04;
              this.fistAnchor.y += (fistCenter.y - this.fistAnchor.y) * 0.04;
            }

            if (Math.abs(deltaRad) > 0.008) {
              this.cb.onRightFistRotate?.(deltaRad);
            }
            this.cb.onRightFistHold?.(aimNdc);
          }
        } else {
          if (this.rightFistHolding) {
            this.rightFistHolding = false;
            this.prevFistRoll = null;
            this.fistAnchor = null;
            this.prevFistOrbit = null;
            this.cb.onRightFistRelease?.();
            this.lastRightCastAt = now;
          }
          if (rightRes.action === 'point' || rightRes.action === 'palm') {
            if (rightRes.action !== this.pendingRight) {
              this.pendingRight = rightRes.action;
              this.pendingRightSince = now;
            } else if (now - this.pendingRightSince > 240 && now - this.lastRightCastAt > 950) {
              this.lastRightCastAt = now;
              this.pendingRight = null;
              this.cb.onRightRelease?.(rightRes.action, aimNdc);
            }
          } else {
            this.pendingRight = null;
          }
        }
      } else {
        if (this.rightFistHolding) {
          this.rightFistHolding = false;
          this.cb.onRightFistRelease?.();
        }
        this.pendingRight = null;
      }

      if (statusParts.length > 0) {
        this.cb.onLabel?.(statusParts.join(' | '));
      }
    }
  }

  window.MagicGestureEngine = MagicGestureEngine;
})();
