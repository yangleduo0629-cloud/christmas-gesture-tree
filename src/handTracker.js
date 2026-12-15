import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

const GESTURE_LABELS = {
  fist: '✊ 握拳 · 金色圣诞树',
  open: '🖐 张开手掌 · 炸裂星海',
  ok: '👌 照片模式（挥手/轻捏切图 · ✊退出）',
  peace: '✌️ 比耶 · 飞雪流星极光',
  point: '☝️ 指尖 · 圣诞烟花仙女棒',
  pointLeft: '👈 向左指 · 上一张照片',
  pointRight: '👉 向右指 · 下一张照片',
  love: '🫶 比心 · 3D 鎏金爱心',
  thumbsUp: '👍 点赞 · 鎏金星环奇境',
  none: '手部追踪中',
};

const GESTURE_COLORS = {
  ok: { stroke: 'rgba(255, 118, 22, 0.95)', shadow: '#ff6a08' },
  pointLeft: { stroke: 'rgba(255, 128, 30, 0.96)', shadow: '#ff7312' },
  pointRight: { stroke: 'rgba(255, 128, 30, 0.96)', shadow: '#ff7312' },
  love: { stroke: 'rgba(255, 92, 82, 0.96)', shadow: '#ff473e' },
  peace: { stroke: 'rgba(255, 232, 168, 0.95)', shadow: '#ffe094' },
  point: { stroke: 'rgba(255, 168, 52, 0.96)', shadow: '#ff9618' },
  thumbsUp: { stroke: 'rgba(255, 202, 74, 0.95)', shadow: '#ffb82e' },
  default: { stroke: 'rgba(255, 206, 108, 0.86)', shadow: '#ffbf48' },
};

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Detect classic Two-Hand Heart (🫶 双手比心)
 */
export function detectTwoHandHeart(lmA, lmB) {
  const scaleA = Math.max(dist2D(lmA[0], lmA[9]), 0.02);
  const scaleB = Math.max(dist2D(lmB[0], lmB[9]), 0.02);
  const avgScale = (scaleA + scaleB) * 0.5;

  const topDist = Math.min(
    dist2D(lmA[8], lmB[8]),
    dist2D(lmA[7], lmB[7]),
    dist2D(lmA[12], lmB[12])
  ) / avgScale;

  const thumbDist = Math.min(
    dist2D(lmA[4], lmB[4]),
    dist2D(lmA[3], lmB[3])
  ) / avgScale;

  const avgTopY = (lmA[8].y + lmB[8].y) * 0.5;
  const avgThumbY = (lmA[4].y + lmB[4].y) * 0.5;
  const verticalSpan = (avgThumbY - avgTopY) / avgScale;
  const wristDist = dist2D(lmA[0], lmB[0]) / avgScale;

  if (topDist < 1.1 && thumbDist < 1.1 && verticalSpan > 0.08 && wristDist > 0.85) {
    return {
      detected: true,
      cx: (lmA[8].x + lmB[8].x + lmA[4].x + lmB[4].x) / 4,
      cy: (lmA[8].y + lmB[8].y + lmA[4].y + lmB[4].y) / 4,
    };
  }

  return { detected: false, cx: 0.5, cy: 0.5 };
}

/**
 * Analyze single-hand landmarks with finger-specific anatomy.
 */
export function analyzeHand(lm, appMode = 'tree') {
  const wrist = lm[0];
  const palmScale = Math.max(dist2D(wrist, lm[9]), 0.02);

  const palmCenter = {
    x: (lm[0].x + lm[5].x + lm[9].x + lm[13].x + lm[17].x) / 5,
    y: (lm[0].y + lm[5].y + lm[9].y + lm[13].y + lm[17].y) / 5,
  };

  const fingerDefs = [
    { name: 'index', mcp: 5, pip: 6, tip: 8, palmMin: 0.96, wristRatio: 1.1 },
    { name: 'middle', mcp: 9, pip: 10, tip: 12, palmMin: 0.98, wristRatio: 1.1 },
    { name: 'ring', mcp: 13, pip: 14, tip: 16, palmMin: 0.92, wristRatio: 1.09 },
    { name: 'pinky', mcp: 17, pip: 18, tip: 20, palmMin: 0.72, wristRatio: 1.06 },
  ];

  const fState = {};
  let extendedCount = 0;
  let curledCount = 0;

  for (const f of fingerDefs) {
    const tipToWrist = dist2D(lm[f.tip], wrist);
    const pipToWrist = dist2D(lm[f.pip], wrist);
    const tipToMcp = dist2D(lm[f.tip], lm[f.mcp]);
    const pipToMcp = Math.max(dist2D(lm[f.pip], lm[f.mcp]), 0.005);
    const tipToPalm = dist2D(lm[f.tip], palmCenter) / palmScale;

    const v1x = lm[f.pip].x - lm[f.mcp].x;
    const v1y = lm[f.pip].y - lm[f.mcp].y;
    const v2x = lm[f.tip].x - lm[f.pip].x;
    const v2y = lm[f.tip].y - lm[f.pip].y;
    const mag1 = Math.hypot(v1x, v1y) || 0.001;
    const mag2 = Math.hypot(v2x, v2y) || 0.001;
    const straightDot = (v1x * v2x + v1y * v2y) / (mag1 * mag2);

    const uprightExtended =
      tipToWrist > pipToWrist * f.wristRatio &&
      tipToMcp > pipToMcp * 1.25 &&
      tipToPalm > f.palmMin;

    const lateralStraightExtended =
      straightDot > 0.72 &&
      tipToMcp > pipToMcp * 1.55 &&
      tipToMcp > palmScale * 0.65;

    const extended = uprightExtended || lateralStraightExtended;
    const curled =
      !extended &&
      (tipToWrist < pipToWrist * 1.08 ||
        tipToMcp < pipToMcp * 1.2 ||
        tipToPalm < f.palmMin * 0.9);

    fState[f.name] = { extended, curled, tipToWrist, pipToWrist, tipToPalm, tipToMcp };
    if (extended) extendedCount++;
    if (curled) curledCount++;
  }

  const pinchNorm = dist2D(lm[4], lm[8]) / palmScale;
  const crossPinchNorm = Math.min(
    dist2D(lm[4], lm[8]),
    dist2D(lm[4], lm[7]),
    dist2D(lm[3], lm[8])
  ) / palmScale;

  const thumbToIndexMcp = dist2D(lm[4], lm[5]) / palmScale;
  const thumbToPinkyMcp = dist2D(lm[4], lm[17]) / palmScale;
  const thumbExtendedOut = thumbToIndexMcp > 0.54 && thumbToPinkyMcp > 0.92;
  const thumbPointingUp =
    thumbExtendedOut &&
    lm[4].y < lm[3].y &&
    lm[3].y < lm[2].y &&
    lm[2].y - lm[4].y > 0.24 * palmScale;

  const otherThreeExtended =
    (fState.middle.extended ? 1 : 0) +
    (fState.ring.extended ? 1 : 0) +
    (fState.pinky.extended ? 1 : 0);

  let gesture = 'none';

  // 1. 👌 OK gesture
  if (pinchNorm < 0.46 && otherThreeExtended >= 2) {
    gesture = 'ok';
  }
  // 2. 🤟 I-Love-You / Rock-Love
  else if (
    fState.index.extended &&
    fState.pinky.extended &&
    !fState.middle.extended &&
    !fState.ring.extended
  ) {
    gesture = 'love';
  }
  // 3. 🤏 Single-Hand Korean Finger Heart
  else if (
    otherThreeExtended === 0 &&
    fState.middle.curled &&
    fState.ring.curled &&
    fState.pinky.curled &&
    crossPinchNorm < 0.46 &&
    fState.index.tipToWrist > fState.middle.tipToWrist * 1.1 &&
    fState.index.tipToWrist > fState.index.pipToWrist * 0.92 &&
    dist2D(lm[4], wrist) > fState.middle.tipToWrist * 1.03 &&
    fState.index.tipToPalm > 0.56
  ) {
    gesture = 'love';
  }
  // 4. ✌️ Peace / Victory
  else if (
    fState.index.extended &&
    fState.middle.extended &&
    !fState.ring.extended &&
    !fState.pinky.extended &&
    fState.ring.curled &&
    fState.pinky.curled
  ) {
    gesture = 'peace';
  }
  // 5. Index extended alone: horizontal 👈/👉 in photo mode vs upright ☝️ fireworks
  else if (
    fState.index.extended &&
    !fState.middle.extended &&
    !fState.ring.extended &&
    !fState.pinky.extended &&
    fState.middle.curled &&
    fState.ring.curled &&
    pinchNorm > 0.46
  ) {
    const vx = -(lm[8].x - lm[5].x);
    const vy = lm[8].y - lm[5].y;
    if (appMode === 'photos' && Math.abs(vx) > Math.abs(vy) * 0.95 && Math.abs(vx) > 0.28 * palmScale) {
      gesture = vx > 0 ? 'pointRight' : 'pointLeft';
    } else {
      gesture = 'point';
    }
  }
  // 6. 🖐 Open Palm
  else if (
    (extendedCount >= 4 && pinchNorm > 0.48) ||
    (extendedCount >= 3 && fState.index.extended && fState.middle.extended && fState.ring.extended && pinchNorm > 0.58)
  ) {
    gesture = 'open';
  }
  // 7. 👍 Thumbs Up vs ✊ Fist
  else if (extendedCount === 0 && curledCount >= 3) {
    gesture = thumbPointingUp && crossPinchNorm > 0.52 ? 'thumbsUp' : 'fist';
  }

  return {
    gesture,
    pinchNorm,
    otherThreeExtended,
    indexTipToPalm: fState.index.tipToPalm,
    palmScale,
    palmCenter,
  };
}

export class HandGestureTracker {
  constructor({ videoEl, canvasEl, onStatus, onGesture, onGestureProgress, onHandMove, onPhotoNav, onPhotoZone, onSwipe }) {
    this.video = videoEl;
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.onStatus = onStatus;
    this.onGesture = onGesture;
    this.onGestureProgress = onGestureProgress;
    this.onHandMove = onHandMove;
    this.onPhotoNav = onPhotoNav;
    this.onPhotoZone = onPhotoZone;
    this.onSwipe = onSwipe;

    this.appMode = 'tree';
    this.landmarker = null;
    this.stream = null;
    this.running = false;
    this.rafId = null;
    this.lastVideoTime = -1;
    this.lastFrameMs = 0;

    this.candidateGesture = 'none';
    this.candidateFrames = 0;
    this.confirmedGesture = 'none';

    // Ultra-responsive photo navigation states with return-stroke guard & zero accidental exit
    this.swipeHistory = [];
    this.lastNavTs = 0;
    this.returnGuardDir = 0;
    this.returnGuardUntil = 0;
    this.pinchArmed = false;
    this.zoneHoldMs = 0;
    this.zoneDir = 0;
    this.pointHoldFrames = 0;
    this.pointDir = 0;

    this.pipFeedback = null;
  }

  setAppMode(mode) {
    const prev = this.appMode;
    this.appMode = mode;
    if (mode === 'photos' && prev !== 'photos') {
      this.pinchArmed = false;
      this.zoneHoldMs = 0;
      this.zoneDir = 0;
      this.pointHoldFrames = 0;
      this.pointDir = 0;
      this.swipeHistory = [];
      this.returnGuardDir = 0;
      this.returnGuardUntil = 0;
      this.lastNavTs = performance.now();
    } else if (mode !== 'photos') {
      this.zoneHoldMs = 0;
      this.zoneDir = 0;
      this.onPhotoZone?.({ active: false, nx: 0, dir: 0, progress: 0 });
    }
  }

  triggerPhotoNav(dir, reason, nowMs) {
    this.lastNavTs = nowMs;
    this.swipeHistory = [];
    this.zoneHoldMs = 0;
    if (reason === 'swipe') {
      // Suppress the natural hand return-stroke back toward center for 520ms!
      this.returnGuardDir = -dir;
      this.returnGuardUntil = nowMs + 520;
    }

    const label =
      reason === 'pinch'
        ? '👌 轻捏 · 下一张'
        : reason === 'point'
          ? dir > 0 ? '👉 右指 · 下一张' : '👈 左指 · 上一张'
          : reason === 'hold'
            ? dir > 0 ? '👉 右侧悬停 · 下一张' : '👈 左侧悬停 · 上一张'
            : dir > 0 ? '👋 右挥 · 下一张' : '👋 左挥 · 上一张';

    this.pipFeedback = { text: label, until: nowMs + 720 };
    this.onPhotoNav?.(dir, reason);
  }

  async initLandmarker() {
    if (this.landmarker) return this.landmarker;

    this.onStatus?.({ loading: true, text: '加载本地手势模型...' });

    let vision;
    try {
      vision = await FilesetResolver.forVisionTasks('./mediapipe/wasm');
    } catch {
      vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.34/wasm'
      );
    }

    const createWithModel = async (modelAssetPath, delegate) =>
      HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath, delegate },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.52,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

    try {
      this.landmarker = await createWithModel('./mediapipe/hand_landmarker.task', 'GPU');
    } catch {
      try {
        this.landmarker = await createWithModel('./mediapipe/hand_landmarker.task', 'CPU');
      } catch {
        this.landmarker = await createWithModel(
          'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          'GPU'
        );
      }
    }

    return this.landmarker;
  }

  async start() {
    if (this.running) return true;

    try {
      this.onStatus?.({ loading: true, text: '请求摄像头权限...' });
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      });

      this.video.srcObject = this.stream;
      await new Promise((resolve) => {
        this.video.onloadedmetadata = () => resolve();
      });
      await this.video.play();

      await this.initLandmarker();

      this.canvas.width = this.video.videoWidth || 640;
      this.canvas.height = this.video.videoHeight || 480;

      this.running = true;
      this.lastVideoTime = -1;
      this.lastFrameMs = performance.now();
      this.onStatus?.({ loading: false, detected: false, text: '等待手部入镜' });
      this.loop();
      return true;
    } catch (err) {
      this.stop();
      throw err;
    }
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.video) {
      this.video.srcObject = null;
    }
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    this.candidateGesture = 'none';
    this.candidateFrames = 0;
    this.confirmedGesture = 'none';
    this.swipeHistory = [];
    this.zoneHoldMs = 0;
    this.onPhotoZone?.({ active: false, nx: 0, dir: 0, progress: 0 });
    this.onHandMove?.({ detected: false, nx: 0, ny: 0, gesture: 'none' });
  }

  loop = () => {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this.loop);

    if (!this.video || this.video.readyState < 2 || !this.landmarker) return;

    const nowMs = performance.now();
    if (this.video.currentTime === this.lastVideoTime) return;
    this.lastVideoTime = this.video.currentTime;
    const frameDt = Math.min(Math.max(nowMs - this.lastFrameMs, 16), 100);
    this.lastFrameMs = nowMs;

    const result = this.landmarker.detectForVideo(this.video, nowMs);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    const hands = result.landmarks || [];
    if (hands.length > 0) {
      let twoHandHeart = { detected: false, cx: 0.5, cy: 0.5 };
      if (hands.length >= 2 && this.appMode !== 'photos') {
        twoHandHeart = detectTwoHandHeart(hands[0], hands[1]);
      }

      const lm = hands[0];
      const analyzed = analyzeHand(lm, this.appMode);
      let rawGesture = twoHandHeart.detected ? 'love' : analyzed.gesture;
      if (rawGesture === 'none' && hands.length >= 2 && this.appMode !== 'photos') {
        const second = analyzeHand(hands[1], this.appMode);
        if (second.gesture !== 'none') rawGesture = second.gesture;
      }

      const { pinchNorm, otherThreeExtended, indexTipToPalm, palmCenter } = analyzed;

      const trackX = twoHandHeart.detected
        ? twoHandHeart.cx
        : rawGesture === 'point'
          ? lm[8].x
          : palmCenter.x;
      const trackY = twoHandHeart.detected
        ? twoHandHeart.cy
        : rawGesture === 'point'
          ? lm[8].y
          : palmCenter.y;
      const nx = (0.5 - trackX) * 2.0; // mirrored: right => +1, left => -1
      const ny = (trackY - 0.5) * 2.0;

      // Rolling 420ms peak-to-current horizontal swipe window
      this.swipeHistory.push({ x: nx, t: nowMs });
      while (this.swipeHistory.length > 0 && nowMs - this.swipeHistory[0].t > 420) {
        this.swipeHistory.shift();
      }

      if (this.appMode === 'photos') {
        // ==================== Dedicated Ultra-Responsive Photo-Mode Navigation ====================
        // Exit Lock: inside Photos mode, ONLY a deliberate ✊ Fist exits back to the Christmas tree!
        // That means waving, opening palm, pinching, or pointing NEVER accidentally kicks you out!

        // 1. Effortless peak-to-current Left/Right Wave (works with open palm, OK, or relaxed hand!)
        if (rawGesture !== 'fist' && this.swipeHistory.length >= 3 && nowMs - this.lastNavTs > 420) {
          let minX = Infinity;
          let maxX = -Infinity;
          let minT = nowMs;
          let maxT = nowMs;
          for (const pt of this.swipeHistory) {
            if (pt.x < minX) { minX = pt.x; minT = pt.t; }
            if (pt.x > maxX) { maxX = pt.x; maxT = pt.t; }
          }
          const rightDisp = nx - minX; // moved rightward -> Next (+1)
          const leftDisp = maxX - nx;  // moved leftward  -> Prev (-1)
          const rightThresh = this.returnGuardDir === 1 && nowMs < this.returnGuardUntil ? 0.34 : 0.16;
          const leftThresh = this.returnGuardDir === -1 && nowMs < this.returnGuardUntil ? 0.34 : 0.16;

          if (rightDisp > rightThresh && nowMs - minT >= 45 && rightDisp >= leftDisp) {
            this.triggerPhotoNav(1, 'swipe', nowMs);
          } else if (leftDisp > leftThresh && nowMs - maxT >= 45 && leftDisp > rightDisp) {
            this.triggerPhotoNav(-1, 'swipe', nowMs);
          }
        }

        // 2. Instant Horizontal Pointing 👈 / 👉
        if (rawGesture === 'pointLeft' || rawGesture === 'pointRight') {
          const dir = rawGesture === 'pointRight' ? 1 : -1;
          if (dir === this.pointDir) {
            this.pointHoldFrames++;
          } else {
            this.pointDir = dir;
            this.pointHoldFrames = 1;
          }
          if (this.pointHoldFrames >= 2 && nowMs - this.lastNavTs > 560) {
            this.triggerPhotoNav(dir, 'point', nowMs);
            this.pointHoldFrames = 0;
          }
        } else {
          this.pointHoldFrames = 0;
          this.pointDir = 0;
        }

        // 3. Effortless Vision-Pro Pinch-Tap (open thumb+index slightly, pinch closed -> next photo!)
        if (rawGesture !== 'fist' && (otherThreeExtended >= 1 || indexTipToPalm > 0.65)) {
          if (pinchNorm > 0.48) {
            this.pinchArmed = true;
          } else if (this.pinchArmed && pinchNorm < 0.37 && nowMs - this.lastNavTs > 420) {
            this.pinchArmed = false;
            this.triggerPhotoNav(1, 'pinch', nowMs);
          }
        } else {
          this.pinchArmed = false;
        }

        // 4. Side-Zone Hover Auto-Flip (ANY non-fist hand moved to left/right edge flips smoothly!)
        let zoneProgress = 0;
        let activeZoneDir = 0;
        if (rawGesture !== 'fist' && Math.abs(nx) > 0.38) {
          const dir = nx > 0 ? 1 : -1;
          activeZoneDir = dir;
          if (dir === this.zoneDir) {
            this.zoneHoldMs += frameDt;
          } else {
            this.zoneDir = dir;
            this.zoneHoldMs = frameDt;
          }
          const holdTarget = 380;
          zoneProgress = Math.min(1, this.zoneHoldMs / holdTarget);
          if (this.zoneHoldMs >= holdTarget && nowMs - this.lastNavTs > 620) {
            this.triggerPhotoNav(dir, 'hold', nowMs);
            zoneProgress = 0;
          }
        } else {
          this.zoneHoldMs = 0;
          this.zoneDir = 0;
        }
        this.onPhotoZone?.({ active: true, nx, dir: activeZoneDir, progress: zoneProgress });

        // 5. Deliberate ✊ Fist (6 steady frames ~190ms) cleanly exits Photos -> Golden Christmas Tree!
        if (rawGesture === 'fist') {
          if (this.candidateGesture === 'fist') {
            this.candidateFrames++;
          } else {
            this.candidateGesture = 'fist';
            this.candidateFrames = 1;
          }
          const req = 6;
          const prog = Math.min(1, this.candidateFrames / req);
          this.onGestureProgress?.({ gesture: 'fist', progress: prog, completed: this.candidateFrames === req });
          if (this.candidateFrames >= req && this.confirmedGesture !== 'fist') {
            this.confirmedGesture = 'fist';
            this.onGesture?.('fist');
          }
        } else {
          if (this.candidateGesture === 'fist') {
            this.onGestureProgress?.({ gesture: 'none', progress: 0, completed: false });
          }
          this.candidateGesture = 'none';
          this.candidateFrames = 0;
        }
      } else {
        // ==================== Normal Global 7-Gesture Recognition ====================
        if (!twoHandHeart.detected && this.swipeHistory.length >= 3 && nowMs - this.lastNavTs > 600) {
          const oldest = this.swipeHistory[0];
          const span = nowMs - oldest.t;
          const deltaX = nx - oldest.x;
          if (span >= 80 && Math.abs(deltaX) > 0.3) {
            this.lastNavTs = nowMs;
            this.swipeHistory = [];
            this.onSwipe?.(deltaX > 0 ? 1 : -1);
          }
        }

        if (rawGesture === this.candidateGesture) {
          this.candidateFrames++;
        } else {
          this.candidateGesture = rawGesture;
          this.candidateFrames = 1;
        }

        const requiredFrames = rawGesture === 'love' ? 3 : 4;
        if (rawGesture !== 'none' && rawGesture !== this.confirmedGesture) {
          const prog = Math.min(1, this.candidateFrames / requiredFrames);
          this.onGestureProgress?.({
            gesture: rawGesture,
            progress: prog,
            completed: this.candidateFrames === requiredFrames,
          });
        } else if (rawGesture === 'none') {
          this.onGestureProgress?.({ gesture: 'none', progress: 0, completed: false });
        }

        if (
          this.candidateFrames >= requiredFrames &&
          rawGesture !== 'none' &&
          rawGesture !== this.confirmedGesture
        ) {
          this.confirmedGesture = rawGesture;
          this.onGesture?.(rawGesture);
        }
      }

      const activeGesture =
        this.appMode === 'photos' && rawGesture !== 'fist' && rawGesture !== 'pointLeft' && rawGesture !== 'pointRight'
          ? 'ok'
          : rawGesture !== 'none'
            ? rawGesture
            : this.confirmedGesture;

      this.onHandMove?.({ detected: true, nx, ny, gesture: activeGesture });
      for (const hLm of hands) {
        this.drawSkeleton(hLm, activeGesture, nowMs);
      }
      if (twoHandHeart.detected) {
        this.drawHeartBadge(twoHandHeart.cx, twoHandHeart.cy);
      }

      const statusText =
        this.pipFeedback && nowMs < this.pipFeedback.until
          ? this.pipFeedback.text
          : twoHandHeart.detected
            ? '🫶 双手比心 · 3D 鎏金爱心'
            : GESTURE_LABELS[activeGesture] || '手部追踪中';

      this.onStatus?.({
        loading: false,
        detected: true,
        text: statusText,
      });
    } else {
      this.candidateFrames = 0;
      this.swipeHistory = [];
      this.zoneHoldMs = 0;
      this.zoneDir = 0;
      this.onPhotoZone?.({ active: false, nx: 0, dir: 0, progress: 0 });
      this.onGestureProgress?.({ gesture: 'none', progress: 0, completed: false });
      this.onHandMove?.({ detected: false, nx: 0, ny: 0, gesture: 'none' });
      this.onStatus?.({ loading: false, detected: false, text: '等待手部入镜' });
    }
  };

  drawHeartBadge(normX, normY) {
    const w = this.canvas.width;
    const h = this.canvas.height;
    const ctx = this.ctx;
    const cx = normX * w;
    const cy = normY * h;

    ctx.save();
    ctx.strokeStyle = '#ff6048';
    ctx.fillStyle = 'rgba(255, 92, 72, 0.25)';
    ctx.lineWidth = 2.6;
    ctx.shadowColor = '#ff4838';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawSkeleton(lm, activeGesture, nowMs) {
    const w = this.canvas.width;
    const h = this.canvas.height;
    const ctx = this.ctx;
    const theme = GESTURE_COLORS[activeGesture] || GESTURE_COLORS.default;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = theme.stroke;
    ctx.lineWidth = 2.6;
    ctx.shadowColor = theme.shadow;
    ctx.shadowBlur = 10;

    for (const [a, b] of HAND_CONNECTIONS) {
      ctx.beginPath();
      ctx.moveTo(lm[a].x * w, lm[a].y * h);
      ctx.lineTo(lm[b].x * w, lm[b].y * h);
      ctx.stroke();
    }

    const tips = new Set([4, 8, 12, 16, 20]);
    for (let i = 0; i < lm.length; i++) {
      const p = lm[i];
      const isTip = tips.has(i);
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, isTip ? 4.8 : 2.6, 0, Math.PI * 2);
      ctx.fillStyle = isTip ? '#fff6db' : '#ffb84a';
      ctx.fill();
    }

    if (activeGesture === 'ok' || activeGesture === 'love') {
      const cx = ((lm[4].x + lm[8].x) / 2) * w;
      const cy = ((lm[4].y + lm[8].y) / 2) * h;
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.strokeStyle = activeGesture === 'love' ? '#ff5846' : '#ff7312';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (activeGesture === 'point' || activeGesture === 'pointLeft' || activeGesture === 'pointRight') {
      ctx.beginPath();
      ctx.arc(lm[8].x * w, lm[8].y * h, 11, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffbe42';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    if (this.pipFeedback && nowMs < this.pipFeedback.until) {
      ctx.save();
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
      ctx.fillStyle = 'rgba(255, 118, 22, 0.92)';
      ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 12;
      ctx.fillText(this.pipFeedback.text, w / 2, h - 20);
      ctx.restore();
    }

    ctx.restore();
  }
}
