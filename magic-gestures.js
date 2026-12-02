// Fast Camera-First MediaPipe Hands Magic Gesture Tracker for 《神明指尖 · 魔法秘境》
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
      s.onload = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(url);
      };
      s.onerror = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        s.remove();
        reject(new Error('Failed to load ' + url));
      };
      document.head.appendChild(s);
    });
  }

  function withTimeout(promise, ms, label) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(label || '加载超时')), ms);
      promise.then(
        (v) => { clearTimeout(t); resolve(v); },
        (e) => { clearTimeout(t); reject(e); }
      );
    });
  }

  async function ensureMediaPipeLoaded() {
    if (window.Hands) return window._mpCdnBase || MP_CDNS[0];
    for (const base of MP_CDNS) {
      try {
        await loadScript(`${base}/hands.js`, 12000);
        if (window.Hands) {
          window._mpCdnBase = base;
          return base;
        }
      } catch (_) {}
    }
    throw new Error('手势识别模型加载超时，请刷新后按 V 重试');
  }

  function dist2D(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function dist3D(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) * 0.85);
  }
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
  function isExt(lm, mcp, pip, tip) {
    return fingerStraightness(lm, mcp, pip, tip) > 0.48 && dist3D(lm[tip], lm[0]) / (dist3D(lm[pip], lm[0]) + 1e-6) > 1.06;
  }
  function isCurl(lm, mcp, pip, tip) {
    return fingerStraightness(lm, mcp, pip, tip) < 0.38 || dist3D(lm[tip], lm[0]) / (dist3D(lm[pip], lm[0]) + 1e-6) < 1.05;
  }
  function isThumbExt(lm) {
    const sc = dist2D(lm[0], lm[9]) + 1e-6;
    return fingerStraightness(lm, 1, 2, 4) > 0.42 && dist2D(lm[4], lm[5]) > sc * 0.45 && dist2D(lm[4], lm[17]) > sc * 0.65;
  }

  function analyzeHand(lm) {
    const thumb = isThumbExt(lm);
    const index = isExt(lm, 5, 6, 8);
    const middle = isExt(lm, 9, 10, 12);
    const ring = isExt(lm, 13, 14, 16);
    const pinky = isExt(lm, 17, 18, 20);

    const idxC = isCurl(lm, 5, 6, 8);
    const midC = isCurl(lm, 9, 10, 12);
    const rngC = isCurl(lm, 13, 14, 16);
    const pnkC = isCurl(lm, 17, 18, 20);

    const sc = dist2D(lm[0], lm[9]) + 1e-6;
    const pinchDist = dist2D(lm[4], lm[8]);

    const isPinch = pinchDist < sc * 0.34 && midC && rngC;
    const isOk = pinchDist < sc * 0.44 && middle && ring && pinky;
    const isPoint = index && midC && rngC && pnkC && !thumb;
    const isFire = (thumb && index && midC && rngC && pinky) || (thumb && index && midC && rngC && pnkC);
    const isPeace = index && middle && rngC && pnkC;
    const isThumbsUp = thumb && idxC && midC && rngC && pnkC && lm[4].y < lm[2].y - 0.036;
    const isThumbsDown = thumb && idxC && midC && rngC && pnkC && lm[4].y > lm[2].y + 0.036;
    const isPalm = index && middle && ring && pinky && !isOk;
    const isFist = idxC && midC && rngC && pnkC && !isThumbsUp && !isThumbsDown;

    return { lm, isPinch, isOk, isPoint, isFire, isPeace, isThumbsUp, isThumbsDown, isPalm, isFist };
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

      this.lastTriggerAt = 0;
      this.pendingPose = null;
      this.pendingSince = 0;
      this.pinchActive = false;
      this.trail = [];
      this.sweep = 0;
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
              minDetectionConfidence: 0.65,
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
        this.cb.onStatus?.('live', '✨ 魔法手势追踪已开启！举起手指即可施法！');
        this.cb.onLabel?.('✨ 举手施法：指/捏/拳/画圈/掌');

        const loop = async () => {
          if (!this.active) return;
          const now = performance.now();
          if (!this.busy && this.video.readyState >= 2 && now - this.lastInfer >= 36) {
            this.busy = true;
            this.lastInfer = now;
            try {
              await this.hands.send({ image: this.video });
            } catch (_) {}
            finally {
              this.busy = false;
            }
          }
          this.rafId = requestAnimationFrame(loop);
        };
        this.rafId = requestAnimationFrame(loop);
      } catch (err) {
        if (this.stream) {
          this.stream.getTracks().forEach((t) => t.stop());
          this.stream = null;
        }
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
      if (this.stream) {
        this.stream.getTracks().forEach((t) => t.stop());
        this.stream = null;
      }
      this.video.srcObject = null;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.cb.onHands?.([]);
      this.cb.onStatus?.('off', '摄像头已关闭（随时按 V 开启）');
    }

    _drawOverlay(handsList) {
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
      ctx.clearRect(0, 0, w, h);
      handsList.forEach((lm) => {
        ctx.strokeStyle = 'rgba(84, 245, 255, 0.85)';
        ctx.lineWidth = 2;
        HAND_CONNECTIONS.forEach(([a, b]) => {
          ctx.beginPath();
          ctx.moveTo(lm[a].x * w, lm[a].y * h);
          ctx.lineTo(lm[b].x * w, lm[b].y * h);
          ctx.stroke();
        });
        // Highlight magical fingertip!
        ctx.fillStyle = '#ffe57a';
        ctx.beginPath();
        ctx.arc(lm[8].x * w, lm[8].y * h, 5, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    _onResults(results) {
      const rawHands = results.multiHandLandmarks || [];
      if (rawHands.length === 0) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.cb.onHands?.([]);
        if (this.pinchActive) {
          this.pinchActive = false;
          this.cb.onPinchEnd?.();
        }
        this.pendingPose = null;
        this.trail = [];
        this.sweep = 0;
        return;
      }

      // Mirror X so webcam feels like a mirror!
      const mirrored = rawHands.map((hand) =>
        hand.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z }))
      );
      this._drawOverlay(mirrored);
      this.cb.onHands?.(mirrored);

      const analyzed = mirrored.map(analyzeHand);
      const primary = analyzed[0];
      const tip = primary.lm[8];
      const aimNdc = { x: (tip.x - 0.5) * 1.7, y: -(tip.y - 0.5) * 1.5 };
      this.cb.onFingerAim?.(aimNdc);

      const now = performance.now();

      // Continuous Telekinesis Pinch (hold pinch -> grab & move; open -> throw!)
      const pinching = analyzed.some((a) => a.isPinch);
      if (pinching) {
        if (!this.pinchActive) {
          this.pinchActive = true;
          this.cb.onPinchStart?.(aimNdc);
        } else {
          this.cb.onPinchMove?.(aimNdc);
        }
        this.cb.onLabel?.('🌀 念力抓取中 · 松手甩飞！');
        this.trail = [];
        this.sweep = 0;
        return;
      } else if (this.pinchActive) {
        this.pinchActive = false;
        this.cb.onPinchEnd?.();
        this.lastTriggerAt = now;
        return;
      }

      // Air Circle Detection -> Summon 28m Tornado!
      if (primary.isPoint || primary.isPalm) {
        const pt = { x: tip.x, y: tip.y };
        if (this.trail.length > 0) {
          const prev = this.trail[this.trail.length - 1];
          if (Math.hypot(pt.x - prev.x, pt.y - prev.y) > 0.012) {
            this.trail.push(pt);
            if (this.trail.length > 26) this.trail.shift();
          }
        } else {
          this.trail.push(pt);
        }
        if (this.trail.length >= 10) {
          let cx = 0, cy = 0, minX = 1, maxX = 0, minY = 1, maxY = 0;
          for (const p of this.trail) {
            cx += p.x; cy += p.y;
            if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
            if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
          }
          cx /= this.trail.length; cy /= this.trail.length;
          if (maxX - minX > 0.11 && maxY - minY > 0.11) {
            let sw = 0;
            for (let i = 1; i < this.trail.length; i++) {
              let da = Math.atan2(this.trail[i].y - cy, this.trail[i].x - cx) -
                       Math.atan2(this.trail[i - 1].y - cy, this.trail[i - 1].x - cx);
              while (da > Math.PI) da -= Math.PI * 2;
              while (da < -Math.PI) da += Math.PI * 2;
              sw += da;
            }
            if (Math.abs(sw) > Math.PI * 1.65 && now - this.lastTriggerAt > 1200) {
              this.trail = [];
              this.lastTriggerAt = now;
              this.cb.onLabel?.('🌪 召唤风暴龙卷风！');
              this.cb.onSpell?.('tornado', aimNdc);
              return;
            }
          }
        }
      } else {
        this.trail = [];
      }

      // Discrete Magic Pose Classifier (requires brief 260ms hold + cooldown so zero misfires!)
      let pose = null;
      let label = '✨ 魔法感应中...';
      if (analyzed.length >= 2) {
        const a = analyzed[0], b = analyzed[1];
        if (a.isPalm && b.isPalm) {
          pose = 'antigrav';
          label = '🙌 反重力神域！';
        } else if (a.isFist && b.isFist) {
          pose = 'earth';
          label = '🌍 地裂神柱！';
        }
      }
      if (!pose) {
        if (primary.isOk) { pose = 'timestop'; label = '⏳ 时间静止！'; }
        else if (primary.isPeace) { pose = 'rewind'; label = '🔄 时间倒流复原！'; }
        else if (primary.isThumbsUp) { pose = 'weather_next'; label = '🌦 切换下一天象！'; }
        else if (primary.isThumbsDown) { pose = 'weather_storm'; label = '⛈ 召唤雷暴末日！'; }
        else if (primary.isFire) { pose = 'fire'; label = '🔥 龙息烈焰火球！'; }
        else if (primary.isFist) { pose = 'meteor'; label = '☄️ 天碍震星 · 陨石！'; }
        else if (primary.isPalm) { pose = 'ice'; label = '❄️ 冰封千里！'; }
        else if (primary.isPoint) { pose = 'lightning'; label = '⚡ 指尖落雷！'; }
      }

      this.cb.onLabel?.(label);
      if (!pose) {
        this.pendingPose = null;
        return;
      }

      if (pose !== this.pendingPose) {
        this.pendingPose = pose;
        this.pendingSince = now;
      } else if (now - this.pendingSince > 280 && now - this.lastTriggerAt > (pose === 'fire' ? 420 : 1050)) {
        this.lastTriggerAt = now;
        this.pendingPose = null;
        this.cb.onSpell?.(pose, aimNdc);
      }
    }
  }

  window.MagicGestureEngine = MagicGestureEngine;
})();
