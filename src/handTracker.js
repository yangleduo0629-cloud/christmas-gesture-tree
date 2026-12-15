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
  ok: '👋 照片模式 · 竖掌左右扒拉切图 · ✊握拳退出',
  peace: '✌️ 比耶 · 飞雪流星极光',
  point: '☝️ 指尖 · 圣诞烟花仙女棒',
  love: '🫶 比心 · 3D 鎏金爱心',
  thumbsUp: '👍 点赞 · 鎏金星环奇境',
  none: '手部追踪中',
};

const MODE_TO_GESTURE = {
  tree: 'fist',
  explode: 'open',
  photos: 'ok',
  snowfall: 'peace',
  fireworks: 'point',
  heart: 'love',
  galaxy: 'thumbsUp',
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

/**
 * Sensitivity presets:
 * - 'calm'     (极稳): maximum anti-mis-triggering, longer deliberate holds & cooldowns
 * - 'steady'   (稳重, default): crisp, calm, intentional feel with zero accidental transition triggers
 * - 'balanced' (标准): moderately quicker response while still preventing transition jitter
 */
export const SENSITIVITY_PRESETS = {
  calm: {
    id: 'calm',
    label: '极稳',
    holdMs: 720,
    loveHoldMs: 620,
    photoExitHoldMs: 760,
    modeCooldownMs: 1450,
    entryGraceMs: 520,
    photoEntryGraceMs: 620,
    maxStaticSpeed: 0.9,
    glitchGraceMs: 130,
    photoNavCooldownMs: 820,
    swipeWindowMs: 520,
    swipeDisp: 0.30,
    swipeMinSpeed: 0.72,
    swipeReturnDisp: 0.72,
    swipeReturnGuardMs: 1020,
    swipeMinSpanMs: 42,
    globalSwipeDisp: 0.56,
    posSmoothAlpha: 0.13,
    posDeadzone: 0.11,
  },
  steady: {
    id: 'steady',
    label: '稳重',
    holdMs: 520,
    loveHoldMs: 450,
    photoExitHoldMs: 580,
    modeCooldownMs: 1050,
    entryGraceMs: 380,
    photoEntryGraceMs: 420,
    maxStaticSpeed: 1.2,
    glitchGraceMs: 115,
    photoNavCooldownMs: 580,
    swipeWindowMs: 500,
    swipeDisp: 0.23,
    swipeMinSpeed: 0.56,
    swipeReturnDisp: 0.62,
    swipeReturnGuardMs: 820,
    swipeMinSpanMs: 36,
    globalSwipeDisp: 0.48,
    posSmoothAlpha: 0.17,
    posDeadzone: 0.09,
  },
  balanced: {
    id: 'balanced',
    label: '标准',
    holdMs: 340,
    loveHoldMs: 300,
    photoExitHoldMs: 440,
    modeCooldownMs: 720,
    entryGraceMs: 240,
    photoEntryGraceMs: 320,
    maxStaticSpeed: 1.55,
    glitchGraceMs: 100,
    photoNavCooldownMs: 460,
    swipeWindowMs: 480,
    swipeDisp: 0.18,
    swipeMinSpeed: 0.44,
    swipeReturnDisp: 0.52,
    swipeReturnGuardMs: 680,
    swipeMinSpanMs: 32,
    globalSwipeDisp: 0.40,
    posSmoothAlpha: 0.24,
    posDeadzone: 0.06,
  },
};

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function dist3D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, ((a.z || 0) - (b.z || 0)) * 0.72);
}

function applyDeadzone(val, dz) {
  const abs = Math.abs(val);
  if (abs <= dz) return 0;
  return Math.sign(val) * ((abs - dz) / (1 - dz));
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

  if (topDist < 1.05 && thumbDist < 1.05 && verticalSpan > 0.1 && wristDist > 0.85) {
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
 * Tighter margins avoid false positives on relaxed/transitional hand shapes.
 */
export function analyzeHand(lm, appMode = 'tree') {
  const wrist = lm[0];
  const palmScale = Math.max(dist2D(wrist, lm[9]), 0.02);

  const palmCenter = {
    x: (lm[0].x + lm[5].x + lm[9].x + lm[13].x + lm[17].x) / 5,
    y: (lm[0].y + lm[5].y + lm[9].y + lm[13].y + lm[17].y) / 5,
  };

  const fingerDefs = [
    { name: 'index', mcp: 5, pip: 6, tip: 8, palmMin: 0.98, wristRatio: 1.12 },
    { name: 'middle', mcp: 9, pip: 10, tip: 12, palmMin: 1.0, wristRatio: 1.12 },
    { name: 'ring', mcp: 13, pip: 14, tip: 16, palmMin: 0.94, wristRatio: 1.1 },
    { name: 'pinky', mcp: 17, pip: 18, tip: 20, palmMin: 0.74, wristRatio: 1.07 },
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
      tipToMcp > pipToMcp * 1.28 &&
      tipToPalm > f.palmMin;

    const lateralStraightExtended =
      straightDot > 0.76 &&
      tipToMcp > pipToMcp * 1.58 &&
      tipToMcp > palmScale * 0.68;

    const extended = uprightExtended || lateralStraightExtended;
    const curled =
      !extended &&
      (tipToWrist < pipToWrist * 1.06 ||
        tipToMcp < pipToMcp * 1.18 ||
        tipToPalm < f.palmMin * 0.88);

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
  const thumbExtendedOut = thumbToIndexMcp > 0.58 && thumbToPinkyMcp > 0.96;
  const thumbPointingUp =
    thumbExtendedOut &&
    lm[4].y < lm[3].y &&
    lm[3].y < lm[2].y &&
    lm[2].y - lm[4].y > 0.28 * palmScale;

  const otherThreeExtended =
    (fState.middle.extended ? 1 : 0) +
    (fState.ring.extended ? 1 : 0) +
    (fState.pinky.extended ? 1 : 0);

  let gesture = 'none';

  // 1. 👌 OK gesture (tighter pinch circle prevents relaxed-hand mis-triggers)
  if (pinchNorm < 0.40 && otherThreeExtended >= 2) {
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
    crossPinchNorm < 0.44 &&
    fState.index.tipToWrist > fState.middle.tipToWrist * 1.12 &&
    fState.index.tipToWrist > fState.index.pipToWrist * 0.92 &&
    dist2D(lm[4], wrist) > fState.middle.tipToWrist * 1.04 &&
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
  // 5. Index extended alone -> ☝️ fireworks
  else if (
    fState.index.extended &&
    !fState.middle.extended &&
    !fState.ring.extended &&
    !fState.pinky.extended &&
    fState.middle.curled &&
    fState.ring.curled &&
    pinchNorm > 0.48
  ) {
    gesture = 'point';
  }
  // 6. 🖐 Open Palm (require all 4 fingers clearly extended to ignore relaxed half-open hands)
  else if (extendedCount >= 4 && pinchNorm > 0.50) {
    gesture = 'open';
  }
  // 7. 👍 Thumbs Up vs ✊ Fist
  else if (extendedCount === 0 && curledCount >= 3) {
    gesture = thumbPointingUp && crossPinchNorm > 0.56 ? 'thumbsUp' : 'fist';
  }

  // Enhanced Multi-Posture Upright-Palm Detector ("竖掌" recognition):
  // Robustly recognizes ALL real-world upright slapping postures:
  // 1) Classic upright / tilted palm-facing or back-of-hand (±65° slap arc, even slightly cupped)
  // 2) Edge-on sideways knife-hand (侧立刀手 — palm width collapses while fingers/knuckles form a vertical blade)
  // 3) Forward-angled foreshortened upright blade (竖掌斜指镜头 — uses 3D Z depth when 2D Y foreshortens!)
  const avgTipX = (lm[8].x + lm[12].x + lm[16].x) / 3;
  const avgTipY = (lm[8].y + lm[12].y + lm[16].y) / 3;
  const avgTipZ = ((lm[8].z || 0) + (lm[12].z || 0) + (lm[16].z || 0)) / 3;
  const bestTipY = Math.min(lm[8].y, lm[12].y, lm[16].y, lm[20].y);
  const avgMcpY = (lm[5].y + lm[9].y + lm[13].y + lm[17].y) / 4;
  const palmWidth = dist2D(lm[5], lm[17]) / palmScale;
  const knucklesVertical = Math.abs(lm[5].y - lm[17].y) > Math.abs(lm[5].x - lm[17].x) * 0.55;

  const bladePoint = {
    x: avgTipX * 0.74 + lm[9].x * 0.26,
    y: avgTipY * 0.74 + lm[9].y * 0.26,
  };
  // Mirrored horizontal lean of fingertips relative to wrist (+ = leaning right, - = leaning left, 0 = vertical upright)
  const handLeanX = (wrist.x - avgTipX) / palmScale;

  let uncurled2D = 0;
  let uncurled3D = 0;
  let maxTipToPipRatio = 0;
  let maxTipToPalm3D = 0;
  const palmCenter3D = {
    x: palmCenter.x,
    y: palmCenter.y,
    z: ((lm[0].z || 0) + (lm[5].z || 0) + (lm[9].z || 0) + (lm[13].z || 0) + (lm[17].z || 0)) / 5,
  };

  for (const f of fingerDefs) {
    const t2w = fState[f.name].tipToWrist;
    const p2w = Math.max(fState[f.name].pipToWrist, 0.005);
    const ratio2D = t2w / p2w;
    if (ratio2D > 0.96 || fState[f.name].tipToMcp > palmScale * 0.52) uncurled2D++;
    if (ratio2D > maxTipToPipRatio) maxTipToPipRatio = ratio2D;

    const t2w3 = dist3D(lm[f.tip], wrist);
    const p2w3 = Math.max(dist3D(lm[f.pip], wrist), 0.005);
    const ratio3D = t2w3 / p2w3;
    if (ratio3D > 1.03 || fState[f.name].extended) uncurled3D++;
    if (ratio3D > maxTipToPipRatio) maxTipToPipRatio = ratio3D;

    const t2p3 = dist3D(lm[f.tip], palmCenter3D) / palmScale;
    if (t2p3 > maxTipToPalm3D) maxTipToPalm3D = t2p3;
  }

  const tipRise = wrist.y - bestTipY;
  const mcpRise = wrist.y - avgMcpY;
  const isTightClenchedFist =
    extendedCount === 0 &&
    curledCount >= 4 &&
    uncurled3D === 0 &&
    maxTipToPipRatio < 0.96 &&
    maxTipToPalm3D < 0.82;

  // Mode A: Upright / tilted palm (±65° slap arc, open or naturally cupped)
  const uprightOpenOrCupped =
    !isTightClenchedFist &&
    mcpRise > 0.10 * palmScale &&
    tipRise > 0.42 * palmScale &&
    (uncurled2D >= 2 || uncurled3D >= 2 || tipRise > 0.85 * palmScale);

  // Mode B: Edge-on knife-hand / sideways blade (侧立刀手 — very common mid-slap!)
  const uprightKnifeHand =
    !isTightClenchedFist &&
    palmWidth < 0.62 &&
    (tipRise > 0.28 * palmScale || knucklesVertical) &&
    (uncurled2D >= 1 || uncurled3D >= 1 || maxTipToPipRatio > 1.0);

  // Mode C: Foreshortened forward-pointing upright blade (竖掌斜朝向镜头左右扒拉)
  const uprightForwardBlade =
    !isTightClenchedFist &&
    avgTipZ < (wrist.z || 0) - 0.014 &&
    tipRise > 0.12 * palmScale &&
    uncurled3D >= 2 &&
    maxTipToPalm3D > 0.86;

  const isUprightHand = uprightOpenOrCupped || uprightKnifeHand || uprightForwardBlade;

  return {
    gesture,
    pinchNorm,
    otherThreeExtended,
    indexTipToPalm: fState.index.tipToPalm,
    palmScale,
    palmCenter,
    bladePoint,
    wristPoint: wrist,
    handLeanX,
    isUprightHand,
    isTightClenchedFist,
  };
}

/**
 * Pure time-based Gesture State Machine (separated so it is deterministic and unit-testable).
 * Provides:
 * - Time-based hold confirmation (frame-rate independent)
 * - Glitch tolerance against single-frame MediaPipe flicker
 * - Hand-entry settle grace period
 * - Post-switch cooldown
 * - Hand-motion speed gate (prevents static triggers while waving/repositioning)
 * - Calm, intentional photo-mode navigation with strong return-stroke guard
 */
export class GestureStabilizer {
  constructor(sensitivity = 'steady') {
    this.preset = SENSITIVITY_PRESETS[sensitivity] || SENSITIVITY_PRESETS.steady;
    this.appMode = 'tree';
    this.confirmedGesture = 'fist';
    this.resetAll();
  }

  setSensitivity(level) {
    if (SENSITIVITY_PRESETS[level]) {
      this.preset = SENSITIVITY_PRESETS[level];
    }
  }

  getSensitivity() {
    return this.preset.id;
  }

  resetAll() {
    this.handPresent = false;
    this.handEnteredAt = 0;
    this.modeCooldownUntil = 0;
    this.photoReadyAt = 0;

    this.candidateGesture = 'none';
    this.holdMs = 0;
    this.missMs = 0;
    this.switchBufferGesture = 'none';
    this.switchBufferMs = 0;

    this.smoothNx = 0;
    this.smoothNy = 0;
    this.prevRawNx = null;
    this.prevRawNy = null;
    this.handSpeed = 0;

    this.swipeHistory = [];
    this.lastSeenHandMs = 0;
    this.uprightStickyUntil = 0;
    this.lastNavTs = 0;
    this.returnLockDir = 0;
    this.returnLaunchX = 0;
    this.returnLockUntil = 0;
    this.returnSettledMs = 0;
  }

  setAppMode(mode, nowMs = performance.now()) {
    const prev = this.appMode;
    this.appMode = mode;
    if (MODE_TO_GESTURE[mode]) {
      this.confirmedGesture = MODE_TO_GESTURE[mode];
    }

    this.candidateGesture = 'none';
    this.holdMs = 0;
    this.missMs = 0;
    this.switchBufferGesture = 'none';
    this.switchBufferMs = 0;

    if (mode !== prev) {
      this.modeCooldownUntil = Math.max(this.modeCooldownUntil, nowMs + 420);
    }

    if (mode === 'photos' && prev !== 'photos') {
      this.swipeHistory = [];
      this.uprightStickyUntil = 0;
      this.returnLockDir = 0;
      this.returnLaunchX = 0;
      this.returnLockUntil = 0;
      this.returnSettledMs = 0;
      this.lastNavTs = nowMs;
      this.photoReadyAt = nowMs + this.preset.photoEntryGraceMs;
    }
  }

  clearCandidate() {
    this.candidateGesture = 'none';
    this.holdMs = 0;
    this.missMs = 0;
    this.switchBufferGesture = 'none';
    this.switchBufferMs = 0;
  }

  updateNoHand(nowMs = performance.now()) {
    // Allow brief 1-2 frame motion-blur drop during fast upright slaps without resetting entry grace or swipe history!
    const lostMs = this.lastSeenHandMs > 0 ? nowMs - this.lastSeenHandMs : 999;
    const briefBlurDrop = this.appMode === 'photos' && lostMs < 180;

    if (!briefBlurDrop) {
      this.handPresent = false;
      this.prevRawNx = null;
      this.prevRawNy = null;
      this.handSpeed = 0;
      this.swipeHistory = [];
      this.uprightStickyUntil = 0;
      this.returnLockDir = 0;
      this.returnSettledMs = 0;
    }
    this.clearCandidate();

    return {
      triggeredGesture: null,
      progress: { gesture: 'none', progress: 0, completed: false },
      photoNav: null,
      photoZone: { active: false, nx: 0, dir: 0, progress: 0 },
      globalSwipeDir: 0,
      smoothNx: 0,
      smoothNy: 0,
      inCooldown: false,
    };
  }

  /**
   * Process one frame of hand observation.
   */
  update({
    rawGesture,
    rawNx,
    rawNy,
    bladeNx = rawNx,
    bladeNy = rawNy,
    wristNx = rawNx,
    handLeanX = 0,
    isUprightHand = true,
    twoHandHeart = false,
    nowMs,
    frameDt,
  }) {
    const p = this.preset;
    const dt = Math.min(Math.max(frameDt, 16), 100);
    this.lastSeenHandMs = nowMs;

    // 1. Hand entry settle grace period
    if (!this.handPresent) {
      this.handPresent = true;
      this.handEnteredAt = nowMs;
      this.smoothNx = rawNx;
      this.smoothNy = rawNy;
      this.prevRawNx = rawNx;
      this.prevRawNy = rawNy;
      this.handSpeed = 0;
      this.swipeHistory = [{ x: bladeNx, y: bladeNy, wx: wristNx, lean: handLeanX, upright: isUprightHand, t: nowMs }];
    }

    // 2. Hand velocity estimation + EMA low-pass filtering for silky parallax
    const dtSec = dt / 1000;
    const instSpeed = Math.hypot(rawNx - this.prevRawNx, rawNy - this.prevRawNy) / dtSec;
    this.prevRawNx = rawNx;
    this.prevRawNy = rawNy;
    this.handSpeed = this.handSpeed * 0.68 + instSpeed * 0.32;

    this.smoothNx += (rawNx - this.smoothNx) * p.posSmoothAlpha;
    this.smoothNy += (rawNy - this.smoothNy) * p.posSmoothAlpha;

    const outNx = applyDeadzone(this.smoothNx, p.posDeadzone);
    const outNy = applyDeadzone(this.smoothNy, p.posDeadzone);

    // Rolling slap/wave window tracking the upper upright hand blade + wrist + lean angle
    const prevPt = this.swipeHistory.length ? this.swipeHistory[this.swipeHistory.length - 1] : null;
    const sampleX = prevPt && nowMs - prevPt.t < 90 ? prevPt.x * 0.22 + bladeNx * 0.78 : bladeNx;
    const sampleY = prevPt && nowMs - prevPt.t < 90 ? prevPt.y * 0.22 + bladeNy * 0.78 : bladeNy;
    const bladeInstSpeed = prevPt && nowMs > prevPt.t ? Math.abs(sampleX - prevPt.x) / ((nowMs - prevPt.t) / 1000) : 0;
    this.swipeHistory.push({ x: sampleX, y: sampleY, wx: wristNx, lean: handLeanX, upright: isUprightHand, t: nowMs });
    while (this.swipeHistory.length > 0 && nowMs - this.swipeHistory[0].t > p.swipeWindowMs) {
      this.swipeHistory.shift();
    }

    const settling = nowMs - this.handEnteredAt < p.entryGraceMs;
    const inModeCooldown = nowMs < this.modeCooldownUntil;

    let triggeredGesture = null;
    let progress = { gesture: 'none', progress: 0, completed: false };
    let photoNav = null;
    let photoZone = { active: false, nx: outNx, dir: 0, progress: 0 };
    let globalSwipeDir = 0;

    if (this.appMode === 'photos') {
      // ==================== Upright-Hand Left/Right Slap / Flick Switching (竖掌左右扒拉) ====================
      // Direct-manipulation slap physics matching the 3D carousel:
      // - 往左扒拉 (Right -> Left, x decreases): slaps center photo LEFT, pulls RIGHT photo in => 下一张 (+1)
      // - 往右扒拉 (Left -> Right, x increases): slaps center photo RIGHT, pulls LEFT photo in => 上一张 (-1)
      // - Dual Return-to-Vertical Protection:
      //   Layer 1: Spatial return-anchor lock (2.6s) absorbs bringing hand back to upright start position (even after pausing!)
      //   Layer 2: Wrist-lean uncock rejection rejects pure return from tilted post-slap posture back to vertical (0°)!
      // - Exit Lock: ONLY a deliberate ✊ Fist exits back to the Christmas tree.
      const photoNavAllowed = !settling && nowMs >= this.photoReadyAt && nowMs - this.lastNavTs >= p.photoNavCooldownMs;

      // Update spatial return-stroke lock: once hand calmly returns upright near launchX, unlock & cleanly re-anchor history!
      if (this.returnLockDir !== 0) {
        if (nowMs >= this.returnLockUntil) {
          this.returnLockDir = 0;
          this.returnSettledMs = 0;
        } else {
          const returnedNearLaunch =
            this.returnLockDir === -1
              ? sampleX >= this.returnLaunchX - 0.11
              : sampleX <= this.returnLaunchX + 0.11;
          const calmAndVertical = Math.abs(handLeanX) < 0.30 && bladeInstSpeed < 0.48;
          if (returnedNearLaunch && calmAndVertical) {
            this.returnSettledMs += dt;
            if (this.returnSettledMs >= 160) {
              this.returnLockDir = 0;
              this.returnSettledMs = 0;
              // Re-anchor cleanly at upright vertical so the absorbed return stroke never leaks into future detection!
              this.swipeHistory = [{ x: sampleX, y: sampleY, wx: wristNx, lean: handLeanX, upright: isUprightHand, t: nowMs }];
            }
          } else {
            this.returnSettledMs = 0;
          }
        }
      }

      let waveHintDir = 0;
      let waveHintProg = 0;

      // Upright-palm sticky hysteresis (240ms) so fast edge-on slap motion never drops posture mid-swing!
      // Stationary clenched fist clears upright lock immediately so ✊ exit stays crisp.
      const stationaryFist = rawGesture === 'fist' && !isUprightHand && this.handSpeed < 0.65;
      if (isUprightHand) {
        this.uprightStickyUntil = nowMs + 240;
      } else if (stationaryFist) {
        this.uprightStickyUntil = 0;
      }
      const uprightLocked = !stationaryFist && (isUprightHand || nowMs < this.uprightStickyUntil);

      if (uprightLocked && this.swipeHistory.length >= 2) {
        // Two-pass peak finder: locate true min/max X, then pick the LATEST point within 0.018 of that peak
        // so resting calmly before a fast slap measures true slap launch time & speed (not stale buffer age!).
        let bestMinX = Infinity;
        let bestMaxX = -Infinity;
        for (const pt of this.swipeHistory) {
          if (pt.x < bestMinX) bestMinX = pt.x;
          if (pt.x > bestMaxX) bestMaxX = pt.x;
        }
        let minPt = this.swipeHistory[0];
        let maxPt = this.swipeHistory[0];
        for (const pt of this.swipeHistory) {
          if (pt.x <= bestMinX + 0.018) minPt = pt;
          if (pt.x >= bestMaxX - 0.018) maxPt = pt;
        }

        // Physical slap directions:
        // slapLeftDisp  (hand moves ← right-to-left) => Next (+1)
        // slapRightDisp (hand moves → left-to-right) => Prev (-1)
        const slapLeftDisp = maxPt.x - sampleX;
        const slapRightDisp = sampleX - minPt.x;
        const slapLeftVert = Math.abs(sampleY - maxPt.y);
        const slapRightVert = Math.abs(sampleY - minPt.y);
        const slapLeftSpan = nowMs - maxPt.t;
        const slapRightSpan = nowMs - minPt.t;

        // Layer 1: Spatial return-stroke lock — returning back toward launchX (without a full extra slap beyond launchX) is blocked!
        const nextSpatialBlocked =
          this.returnLockDir === 1 &&
          nowMs < this.returnLockUntil &&
          sampleX > this.returnLaunchX - p.swipeDisp * 0.92;
        const prevSpatialBlocked =
          this.returnLockDir === -1 &&
          nowMs < this.returnLockUntil &&
          sampleX < this.returnLaunchX + p.swipeDisp * 0.92;

        // Layer 2: Wrist-tilt uncock rejection — pure return from tilted hand back toward upright vertical (0°) is NEVER a slap!
        const leftWristShift = Math.abs(wristNx - maxPt.wx);
        const rightWristShift = Math.abs(wristNx - minPt.wx);
        const nextIsUncockingToVertical =
          maxPt.lean > 0.25 && handLeanX > -0.24 && leftWristShift < 0.16;
        const prevIsUncockingToVertical =
          minPt.lean < -0.25 && handLeanX < 0.24 && rightWristShift < 0.16;

        const nextBlocked = nextSpatialBlocked || nextIsUncockingToVertical;
        const prevBlocked = prevSpatialBlocked || prevIsUncockingToVertical;

        const slapLeftSpeed = slapLeftSpan > 0 ? slapLeftDisp / (slapLeftSpan / 1000) : 0;
        const slapRightSpeed = slapRightSpan > 0 ? slapRightDisp / (slapRightSpan / 1000) : 0;

        // Live subtle edge-glow charge feedback (silent during return-to-vertical!)
        if (photoNavAllowed) {
          if (!nextBlocked && slapLeftDisp >= slapRightDisp && slapLeftDisp > 0.07 && slapLeftDisp > slapLeftVert * 0.95) {
            waveHintDir = 1; // charging Next (+1, right edge glows)
            waveHintProg = Math.min(1, (slapLeftDisp - 0.07) / Math.max(0.07, p.swipeDisp - 0.07));
          } else if (!prevBlocked && slapRightDisp > slapLeftDisp && slapRightDisp > 0.07 && slapRightDisp > slapRightVert * 0.95) {
            waveHintDir = -1; // charging Prev (-1, left edge glows)
            waveHintProg = Math.min(1, (slapRightDisp - 0.07) / Math.max(0.07, p.swipeDisp - 0.07));
          }
        }

        if (photoNavAllowed) {
          if (
            !nextBlocked &&
            slapLeftDisp > p.swipeDisp &&
            slapLeftSpan >= p.swipeMinSpanMs &&
            slapLeftSpeed >= p.swipeMinSpeed &&
            slapLeftDisp > slapLeftVert * 1.02 &&
            slapLeftDisp >= slapRightDisp
          ) {
            photoNav = { dir: 1, reason: 'slapLeft', launchX: maxPt.x }; // 往左扒拉 -> 下一张
          } else if (
            !prevBlocked &&
            slapRightDisp > p.swipeDisp &&
            slapRightSpan >= p.swipeMinSpanMs &&
            slapRightSpeed >= p.swipeMinSpeed &&
            slapRightDisp > slapRightVert * 1.02 &&
            slapRightDisp > slapLeftDisp
          ) {
            photoNav = { dir: -1, reason: 'slapRight', launchX: minPt.x }; // 往右扒拉 -> 上一张
          }
        }
      }

      if (photoNav) {
        this.lastNavTs = nowMs;
        this.swipeHistory = [{ x: sampleX, y: sampleY, wx: wristNx, lean: handLeanX, upright: isUprightHand, t: nowMs }];
        this.returnLockDir = -photoNav.dir;
        this.returnLaunchX = photoNav.launchX;
        this.returnLockUntil = nowMs + 2600;
        this.returnSettledMs = 0;
        waveHintProg = 0;
      }

      photoZone = { active: true, nx: this.smoothNx, dir: waveHintDir, progress: waveHintProg };

      // Deliberate ✊ Fist cleanly exits Photos -> Golden Christmas Tree
      if (!settling && !inModeCooldown && rawGesture === 'fist') {
        if (this.candidateGesture !== 'fist') {
          this.candidateGesture = 'fist';
          this.holdMs = 0;
          this.missMs = 0;
        }
        if (this.handSpeed <= p.maxStaticSpeed * 1.15) {
          this.holdMs += dt;
        } else {
          this.holdMs = Math.max(0, this.holdMs - dt * 0.5);
        }
        const prog = Math.min(1, this.holdMs / p.photoExitHoldMs);
        const completed = this.holdMs >= p.photoExitHoldMs;
        progress = { gesture: 'fist', progress: prog, completed };
        if (completed) {
          triggeredGesture = 'fist';
          this.confirmedGesture = 'fist';
          this.modeCooldownUntil = nowMs + p.modeCooldownMs;
          this.clearCandidate();
        }
      } else if (this.candidateGesture === 'fist') {
        this.missMs += dt;
        if (this.missMs > p.glitchGraceMs) {
          this.clearCandidate();
        } else {
          this.holdMs = Math.max(0, this.holdMs - dt * 0.45);
          progress = { gesture: 'fist', progress: Math.min(1, this.holdMs / p.photoExitHoldMs), completed: false };
        }
      }
    } else {
      // ==================== Calm Global 7-Gesture Recognition ====================
      // Deliberate fast swipe in fireworks launches a golden firework burst
      if (!settling && !twoHandHeart && this.swipeHistory.length >= 4 && nowMs - this.lastNavTs > p.photoNavCooldownMs) {
        const oldest = this.swipeHistory[0];
        const span = nowMs - oldest.t;
        const deltaX = sampleX - oldest.x;
        if (span >= 90 && Math.abs(deltaX) > p.globalSwipeDisp) {
          this.lastNavTs = nowMs;
          this.swipeHistory = [];
          globalSwipeDir = deltaX > 0 ? 1 : -1;
        }
      }

      if (settling || inModeCooldown) {
        this.clearCandidate();
      } else {
        // Ignore gestures that match the already-active mode
        const actionableGesture =
          rawGesture !== 'none' && rawGesture !== this.confirmedGesture ? rawGesture : 'none';

        if (actionableGesture === 'none') {
          if (this.candidateGesture !== 'none') {
            this.missMs += dt;
            if (this.missMs > p.glitchGraceMs) {
              this.clearCandidate();
            } else {
              this.holdMs = Math.max(0, this.holdMs - dt * 0.5);
            }
          }
          this.switchBufferGesture = 'none';
          this.switchBufferMs = 0;
        } else if (actionableGesture === this.candidateGesture) {
          this.missMs = 0;
          this.switchBufferGesture = 'none';
          this.switchBufferMs = 0;
          // Motion-stability gate: only charge hold when hand is reasonably steady (two-hand heart is slightly more forgiving)
          const speedLimit = actionableGesture === 'love' ? p.maxStaticSpeed * 1.25 : p.maxStaticSpeed;
          if (this.handSpeed <= speedLimit) {
            this.holdMs += dt;
          } else {
            this.holdMs = Math.max(0, this.holdMs - dt * 0.65);
          }
        } else {
          // A different gesture appeared: buffer briefly (85ms) before switching candidate so 1-frame noise doesn't wipe progress
          if (this.candidateGesture === 'none') {
            this.candidateGesture = actionableGesture;
            this.holdMs = this.handSpeed <= p.maxStaticSpeed ? dt : 0;
            this.missMs = 0;
          } else {
            if (this.switchBufferGesture === actionableGesture) {
              this.switchBufferMs += dt;
            } else {
              this.switchBufferGesture = actionableGesture;
              this.switchBufferMs = dt;
            }
            if (this.switchBufferMs >= 85) {
              this.candidateGesture = actionableGesture;
              this.holdMs = this.handSpeed <= p.maxStaticSpeed ? this.switchBufferMs : 0;
              this.missMs = 0;
              this.switchBufferGesture = 'none';
              this.switchBufferMs = 0;
            }
          }
        }

        if (this.candidateGesture !== 'none') {
          const reqMs = this.candidateGesture === 'love' ? p.loveHoldMs : p.holdMs;
          const prog = Math.min(1, this.holdMs / reqMs);
          const completed = this.holdMs >= reqMs;
          progress = { gesture: this.candidateGesture, progress: prog, completed };
          if (completed) {
            triggeredGesture = this.candidateGesture;
            this.confirmedGesture = this.candidateGesture;
            this.modeCooldownUntil = nowMs + p.modeCooldownMs;
            this.clearCandidate();
          }
        }
      }
    }

    return {
      triggeredGesture,
      progress,
      photoNav,
      photoZone,
      globalSwipeDir,
      smoothNx: outNx,
      smoothNy: outNy,
      inCooldown: inModeCooldown || settling,
    };
  }
}

export class HandGestureTracker {
  constructor({
    videoEl,
    canvasEl,
    sensitivity = 'steady',
    onStatus,
    onGesture,
    onGestureProgress,
    onHandMove,
    onPhotoNav,
    onPhotoZone,
    onSwipe,
  }) {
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

    this.stabilizer = new GestureStabilizer(sensitivity);
    this.appMode = 'tree';
    this.landmarker = null;
    this.stream = null;
    this.running = false;
    this.rafId = null;
    this.lastVideoTime = -1;
    this.lastFrameMs = 0;
    this.pipFeedback = null;
  }

  setSensitivity(level) {
    this.stabilizer.setSensitivity(level);
  }

  getSensitivity() {
    return this.stabilizer.getSensitivity();
  }

  setAppMode(mode) {
    this.appMode = mode;
    this.stabilizer.setAppMode(mode, performance.now());
    if (mode !== 'photos') {
      this.onPhotoZone?.({ active: false, nx: 0, dir: 0, progress: 0 });
    }
  }

  emitPhotoNav(dir, reason, nowMs) {
    const label = dir > 0 ? '👋 往左扒拉 · 下一张' : '👋 往右扒拉 · 上一张';
    this.pipFeedback = { text: label, until: nowMs + 820 };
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
        minHandDetectionConfidence: 0.60,
        minHandPresenceConfidence: 0.54,
        minTrackingConfidence: 0.45,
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
      this.stabilizer.resetAll();
      this.stabilizer.setAppMode(this.appMode, this.lastFrameMs);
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
    this.stabilizer.resetAll();
    this.onPhotoZone?.({ active: false, nx: 0, dir: 0, progress: 0 });
    this.onGestureProgress?.({ gesture: 'none', progress: 0, completed: false });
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

      // In photos mode, if 2 hands are in frame, automatically prioritize whichever hand is raised upright!
      let lm = hands[0];
      let analyzed = analyzeHand(lm, this.appMode);
      if (this.appMode === 'photos' && hands.length >= 2) {
        const secondAnalyzed = analyzeHand(hands[1], this.appMode);
        if (
          (!analyzed.isUprightHand && secondAnalyzed.isUprightHand) ||
          (analyzed.isUprightHand === secondAnalyzed.isUprightHand &&
            secondAnalyzed.palmCenter.y < analyzed.palmCenter.y)
        ) {
          lm = hands[1];
          analyzed = secondAnalyzed;
        }
      }

      let rawGesture = twoHandHeart.detected ? 'love' : analyzed.gesture;
      if (rawGesture === 'none' && hands.length >= 2 && this.appMode !== 'photos') {
        const second = analyzeHand(hands[1], this.appMode);
        if (second.gesture !== 'none') rawGesture = second.gesture;
      }

      const { palmCenter, bladePoint, wristPoint, handLeanX, isUprightHand } = analyzed;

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
      const rawNx = (0.5 - trackX) * 2.0; // mirrored: right => +1, left => -1
      const rawNy = (trackY - 0.5) * 2.0;
      const bladeNx = (0.5 - bladePoint.x) * 2.0;
      const bladeNy = (bladePoint.y - 0.5) * 2.0;
      const wristNx = (0.5 - wristPoint.x) * 2.0;

      const out = this.stabilizer.update({
        rawGesture,
        rawNx,
        rawNy,
        bladeNx,
        bladeNy,
        wristNx,
        handLeanX,
        isUprightHand,
        twoHandHeart: twoHandHeart.detected,
        nowMs,
        frameDt,
      });

      this.onGestureProgress?.(out.progress);

      if (this.appMode === 'photos') {
        this.onPhotoZone?.(out.photoZone);
      }

      if (out.photoNav) {
        this.emitPhotoNav(out.photoNav.dir, out.photoNav.reason, nowMs);
      }

      if (out.globalSwipeDir !== 0) {
        this.onSwipe?.(out.globalSwipeDir);
      }

      if (out.triggeredGesture) {
        this.onGesture?.(out.triggeredGesture);
      }

      const activeGesture =
        this.appMode === 'photos' && rawGesture !== 'fist'
          ? 'ok'
          : rawGesture !== 'none'
            ? rawGesture
            : this.stabilizer.confirmedGesture;

      this.onHandMove?.({ detected: true, nx: out.smoothNx, ny: out.smoothNy, gesture: activeGesture });
      for (const hLm of hands) {
        const isPrimaryUpright = this.appMode === 'photos' && hLm === lm && isUprightHand;
        this.drawSkeleton(hLm, activeGesture, nowMs, isPrimaryUpright);
      }
      if (twoHandHeart.detected) {
        this.drawHeartBadge(twoHandHeart.cx, twoHandHeart.cy);
      }

      const statusText =
        this.pipFeedback && nowMs < this.pipFeedback.until
          ? this.pipFeedback.text
          : this.appMode === 'photos'
            ? rawGesture === 'fist' && !isUprightHand
              ? '✊ 保持握拳 · 返回圣诞树'
              : isUprightHand
                ? '✋ 已识别竖掌 · 左右扒拉切图'
                : '请竖起手掌 · 左右扒拉切图'
            : twoHandHeart.detected
              ? '🫶 双手比心 · 3D 鎏金爱心'
              : GESTURE_LABELS[activeGesture] || '手部追踪中';

      this.onStatus?.({
        loading: false,
        detected: true,
        text: statusText,
      });
    } else {
      const out = this.stabilizer.updateNoHand(nowMs);
      this.onPhotoZone?.(out.photoZone);
      this.onGestureProgress?.(out.progress);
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

  drawSkeleton(lm, activeGesture, nowMs, isPrimaryUpright = false) {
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

    if (this.appMode === 'photos' && isPrimaryUpright) {
      // Crisp glowing vertical palm-blade line + upper blade ring confirming upright palm is locked!
      const tipX = ((lm[8].x + lm[12].x + lm[16].x) / 3) * w;
      const tipY = ((lm[8].y + lm[12].y + lm[16].y) / 3) * h;
      const bx = (tipX * 0.74 + lm[9].x * w * 0.26);
      const by = (tipY * 0.74 + lm[9].y * h * 0.26);

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 168, 52, 0.96)';
      ctx.shadowColor = '#ff7a14';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(lm[0].x * w, lm[0].y * h);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(bx, by, 13, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffbf52';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    } else if (this.appMode !== 'photos' && (activeGesture === 'ok' || activeGesture === 'love')) {
      const cx = ((lm[4].x + lm[8].x) / 2) * w;
      const cy = ((lm[4].y + lm[8].y) / 2) * h;
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.strokeStyle = activeGesture === 'love' ? '#ff5846' : '#ff7312';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (activeGesture === 'point') {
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
