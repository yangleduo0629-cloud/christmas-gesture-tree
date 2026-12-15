import { ChristmasTreeScene } from './scene.js';
import { HandGestureTracker, SENSITIVITY_PRESETS } from './handTracker.js';
import { HolidayAudio } from './audio.js';

const GESTURE_TO_STATE = {
  fist: 'tree',
  open: 'explode',
  ok: 'photos',
  peace: 'snowfall',
  point: 'fireworks',
  love: 'heart',
  thumbsUp: 'galaxy',
};

const GESTURE_ICONS = {
  fist: '✊',
  open: '🖐',
  ok: '👌',
  peace: '✌️',
  point: '☝️',
  love: '🫶',
  thumbsUp: '👍',
};

const STATE_TOASTS = {
  tree: '✊ 粒子流光凝聚金色圣诞树',
  explode: '🖐 圣诞树绽放 11 张拍立得记忆',
  photos: '👌 拍立得画廊 · 👋 竖掌左右扒拉切图 · ✊ 握拳返回',
  snowfall: '✌️ 六角晶雪 · 暖金极光与流星雨',
  fireworks: '☝️ 圣诞流金烟花 · 指尖仙女棒',
  heart: '🫶 3D 曲面晶雕心跳爱心',
  galaxy: '👍 卡西尼缝鎏金星环奇境',
};

const container = document.getElementById('canvas-container');
const heroHeader = document.querySelector('.hero-header');
const controlDock = document.getElementById('control-dock');
const photoControls = document.getElementById('photo-controls');
const photoDotsEl = document.getElementById('photo-dots');
const handTrackBar = document.getElementById('hand-track-bar');
const handTrackDot = document.getElementById('hand-track-dot');

const gestureButtons = Array.from(document.querySelectorAll('.gesture-btn'));
const btnPrevPhoto = document.getElementById('btn-prev-photo');
const btnNextPhoto = document.getElementById('btn-next-photo');
const btnAutoLoop = document.getElementById('btn-auto-loop');
const btnCamera = document.getElementById('btn-camera');
const cameraBtnLabel = document.getElementById('camera-btn-label');
const photoUploadInput = document.getElementById('photo-upload-input');
const btnGuide = document.getElementById('btn-guide');
const gestureGuide = document.getElementById('gesture-guide');
const btnCloseGuide = document.getElementById('btn-close-guide');
const btnSound = document.getElementById('btn-sound');
const iconSoundOff = document.getElementById('icon-sound-off');
const iconSoundOn = document.getElementById('icon-sound-on');
const btnFullscreen = document.getElementById('btn-fullscreen');

// Minimal corner controls (always accessible quietly even in immersive mode)
const cornerEntry = document.getElementById('corner-entry');
const btnCornerMusic = document.getElementById('btn-corner-music');
const cornerSoundOff = document.getElementById('corner-sound-off');
const cornerSoundOn = document.getElementById('corner-sound-on');
const btnCornerCamera = document.getElementById('btn-corner-camera');
const btnCornerDock = document.getElementById('btn-corner-dock');

// Tactile SVG Gesture Confirmation Halo
const confirmRingEl = document.getElementById('gesture-confirm-ring');
const confirmArcEl = document.getElementById('confirm-arc');
const confirmIconEl = document.getElementById('confirm-icon');
const RING_CIRCUMFERENCE = 2 * Math.PI * 26;

const cameraPip = document.getElementById('camera-pip');
const btnCloseCamera = document.getElementById('btn-close-camera');
const webcamVideo = document.getElementById('webcam-video');
const handOverlayCanvas = document.getElementById('hand-overlay-canvas');
const pipLoading = document.getElementById('pip-loading');
const pipLoadingText = document.getElementById('pip-loading-text');
const pipLiveDot = document.getElementById('pip-live-dot');
const pipGestureText = document.getElementById('pip-gesture-text');
const sensPills = Array.from(document.querySelectorAll('.sens-pill'));
const toastEl = document.getElementById('toast');

let toastTimer = null;
function showToast(msg, duration = 2100) {
  if (!msg) return;
  toastEl.textContent = msg;
  toastEl.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('visible');
  }, duration);
}

// ==================== 3-Second Auto-Hide Immersive UI Controller ====================
let dockHideTimer = null;
let pointerInsideDock = false;
let dockPinned = false;

function enterImmersiveMode() {
  if (pointerInsideDock || dockPinned || !gestureGuide.classList.contains('hidden')) return;
  document.body.classList.add('ui-immersive');
  btnCornerDock.classList.remove('active');
}

function wakeDockTemporarily() {
  document.body.classList.remove('ui-immersive');
  btnCornerDock.classList.add('active');
  clearTimeout(dockHideTimer);
  if (!pointerInsideDock && !dockPinned) {
    dockHideTimer = setTimeout(enterImmersiveMode, 3000);
  }
}

controlDock.addEventListener('pointerenter', () => {
  pointerInsideDock = true;
  clearTimeout(dockHideTimer);
  document.body.classList.remove('ui-immersive');
});

controlDock.addEventListener('pointerleave', () => {
  pointerInsideDock = false;
  clearTimeout(dockHideTimer);
  if (!dockPinned) {
    dockHideTimer = setTimeout(enterImmersiveMode, 3000);
  }
});

// Gentle wake when moving mouse across screen; softly fades back out after 3s of stillness
let lastMoveWake = 0;
window.addEventListener('pointermove', () => {
  const now = performance.now();
  if (now - lastMoveWake < 140) return;
  lastMoveWake = now;
  wakeDockTemporarily();
});

document.addEventListener('mouseleave', () => {
  pointerInsideDock = false;
  clearTimeout(dockHideTimer);
  if (!dockPinned) {
    dockHideTimer = setTimeout(enterImmersiveMode, 3000);
  }
});

btnCornerDock.addEventListener('click', () => {
  if (document.body.classList.contains('ui-immersive')) {
    dockPinned = false;
    wakeDockTemporarily();
  } else {
    dockPinned = false;
    pointerInsideDock = false;
    clearTimeout(dockHideTimer);
    document.body.classList.add('ui-immersive');
    btnCornerDock.classList.remove('active');
  }
});

// ==================== Audio, Scene & Minimal Dots ====================
const audio = new HolidayAudio();

function renderPhotoDots(activeIndex, total) {
  if (!photoDotsEl) return;
  if (photoDotsEl.childElementCount !== total) {
    photoDotsEl.innerHTML = '';
    for (let i = 0; i < total; i++) {
      const dot = document.createElement('button');
      dot.className = 'photo-dot';
      dot.type = 'button';
      dot.setAttribute('aria-label', `切换到第 ${i + 1} 张照片`);
      dot.addEventListener('click', () => {
        stopAutoLoopSilently();
        treeScene.selectPhoto(i);
      });
      photoDotsEl.appendChild(dot);
    }
  }
  Array.from(photoDotsEl.children).forEach((el, idx) => {
    el.classList.toggle('active', idx === activeIndex);
  });
}

let lastFireworkSoundTs = 0;
let lastPhotoDir = 1;
const treeScene = new ChristmasTreeScene(container, {
  onPhotoSelect: (index, item, total) => {
    renderPhotoDots(index, total);
    audio.playPhotoSwitch(lastPhotoDir);
  },
  onPhotoFocusRequest: () => {
    stopAutoLoopSilently();
    applyAppState('photos');
  },
  onFireworkBurst: () => {
    const now = performance.now();
    if (now - lastFireworkSoundTs > 550) {
      lastFireworkSoundTs = now;
      audio.playFireworkSparkle();
    }
  },
});

const initInfo = treeScene.getActivePhotoInfo();
renderPhotoDots(initInfo.index, initInfo.total);

let handTracker = null;

function applyAppState(nextState, { silent = false, showTip = true } = {}) {
  treeScene.setState(nextState);
  handTracker?.setAppMode(nextState);

  gestureButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.state === nextState);
  });

  const isPhotos = nextState === 'photos';
  document.body.classList.toggle('mode-photos', isPhotos);
  heroHeader.classList.toggle('compact', isPhotos);
  photoControls.classList.toggle('visible', isPhotos);
  photoControls.setAttribute('aria-hidden', String(!isPhotos));

  if (showTip && STATE_TOASTS[nextState]) {
    showToast(STATE_TOASTS[nextState], 1900);
  }
  if (!silent) {
    audio.playStateSound(nextState);
  }
}

let pulseTimer = null;
function pulseEdgeGuide(dir) {
  const btn = dir > 0 ? btnNextPhoto : btnPrevPhoto;
  btnPrevPhoto.classList.remove('gesture-pulse');
  btnNextPhoto.classList.remove('gesture-pulse');
  btn.classList.add('gesture-pulse');
  clearTimeout(pulseTimer);
  pulseTimer = setTimeout(() => {
    btn.classList.remove('gesture-pulse');
  }, 420);
}

// ==================== Tactile Gesture Confirmation Halo Renderer ====================
let confirmFadeTimer = null;
function updateConfirmHalo({ gesture, progress, completed }) {
  if (!confirmRingEl || !confirmArcEl || !confirmIconEl) return;

  if (completed && gesture !== 'none') {
    confirmIconEl.textContent = GESTURE_ICONS[gesture] || '✦';
    confirmArcEl.style.strokeDashoffset = '0';
    confirmRingEl.classList.add('active', 'completed');
    audio.playGestureConfirm();
    clearTimeout(confirmFadeTimer);
    confirmFadeTimer = setTimeout(() => {
      confirmRingEl.classList.remove('active', 'completed');
      confirmArcEl.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
    }, 340);
    return;
  }

  if (progress > 0.24 && gesture !== 'none') {
    clearTimeout(confirmFadeTimer);
    confirmIconEl.textContent = GESTURE_ICONS[gesture] || '✦';
    const visualProgress = Math.min(1, (progress - 0.24) / 0.76);
    const offset = RING_CIRCUMFERENCE * (1 - visualProgress);
    confirmArcEl.style.strokeDashoffset = offset.toFixed(2);
    confirmRingEl.classList.remove('completed');
    confirmRingEl.classList.add('active');
  } else if (!confirmRingEl.classList.contains('completed')) {
    confirmRingEl.classList.remove('active');
    confirmArcEl.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
  }
}

// ==================== Full Auto Demo Loop ====================
let autoLoopActive = false;
let autoLoopTimer = null;
let autoLoopStep = 0;

const DEMO_SEQUENCE = [
  { type: 'state', value: 'tree', duration: 3200 },
  { type: 'state', value: 'snowfall', duration: 3800 },
  { type: 'state', value: 'explode', duration: 3600 },
  { type: 'state', value: 'photos', duration: 2800 },
  { type: 'nextPhoto', duration: 2400 },
  { type: 'nextPhoto', duration: 2400 },
  { type: 'state', value: 'heart', duration: 3600 },
  { type: 'state', value: 'fireworks', duration: 4200 },
  { type: 'state', value: 'galaxy', duration: 3600 },
  { type: 'state', value: 'tree', duration: 3400 },
];

function scheduleNextDemoStep() {
  if (!autoLoopActive) return;
  const step = DEMO_SEQUENCE[autoLoopStep % DEMO_SEQUENCE.length];
  autoLoopStep++;

  if (step.type === 'state') {
    applyAppState(step.value, { showTip: false });
  } else if (step.type === 'nextPhoto') {
    lastPhotoDir = 1;
    treeScene.stepPhoto(1);
    pulseEdgeGuide(1);
  }

  autoLoopTimer = setTimeout(scheduleNextDemoStep, step.duration);
}

function setAutoLoop(enabled) {
  autoLoopActive = enabled;
  btnAutoLoop.classList.toggle('active', enabled);
  clearTimeout(autoLoopTimer);

  if (enabled) {
    autoLoopStep = 1;
    applyAppState('tree', { silent: true, showTip: false });
    showToast('已开启全特效沉浸循环演示');
    autoLoopTimer = setTimeout(scheduleNextDemoStep, 2200);
  } else {
    showToast('已暂停循环演示');
  }
}

function stopAutoLoopSilently() {
  if (!autoLoopActive) return;
  autoLoopActive = false;
  btnAutoLoop.classList.remove('active');
  clearTimeout(autoLoopTimer);
}

// ==================== Real-Time Webcam Hand Tracker ====================
let cameraActive = false;
const SENS_STORAGE_KEY = 'christmas-tree-gesture-sensitivity';
const savedSensitivity = (() => {
  try {
    const v = localStorage.getItem(SENS_STORAGE_KEY);
    return v && SENSITIVITY_PRESETS[v] ? v : 'steady';
  } catch {
    return 'steady';
  }
})();

handTracker = new HandGestureTracker({
  videoEl: webcamVideo,
  canvasEl: handOverlayCanvas,
  sensitivity: savedSensitivity,
  onStatus: ({ loading, detected, text }) => {
    pipLoading.classList.toggle('hidden', !loading);
    if (loading && text) pipLoadingText.textContent = text;
    if (!loading && text) pipGestureText.textContent = text;
    pipLiveDot.classList.toggle('detected', Boolean(detected));
  },
  onGesture: (gesture) => {
    stopAutoLoopSilently();
    const mapped = GESTURE_TO_STATE[gesture];
    if (mapped) {
      applyAppState(mapped);
    }
  },
  onGestureProgress: updateConfirmHalo,
  onHandMove: (pos) => {
    treeScene.updateHandTracking(pos);
  },
  onPhotoNav: (dir) => {
    if (treeScene.state !== 'photos') return;
    stopAutoLoopSilently();
    lastPhotoDir = dir;
    treeScene.stepPhoto(dir);
    pulseEdgeGuide(dir);
  },
  onPhotoZone: ({ active, nx, dir, progress }) => {
    btnPrevPhoto.classList.toggle('zone-charging', dir < 0 && progress > 0.05);
    btnNextPhoto.classList.toggle('zone-charging', dir > 0 && progress > 0.05);
    btnPrevPhoto.style.setProperty('--zone-p', dir < 0 ? progress.toFixed(2) : '0');
    btnNextPhoto.style.setProperty('--zone-p', dir > 0 ? progress.toFixed(2) : '0');

    if (handTrackBar && handTrackDot) {
      const showTrack = Boolean(active) && treeScene.state === 'photos';
      handTrackBar.classList.toggle('hidden', !showTrack);
      if (showTrack) {
        const pct = Math.max(4, Math.min(96, (nx * 0.5 + 0.5) * 100));
        handTrackDot.style.left = `${pct.toFixed(1)}%`;
      }
    }
  },
  onSwipe: (dir) => {
    if (treeScene.state === 'fireworks') {
      treeScene.launchFirework(dir * 4.5, 3.8 + Math.random() * 1.5, -1.0, true);
    }
  },
});

async function toggleCamera() {
  if (cameraActive) {
    handTracker.stop();
    cameraActive = false;
    cameraPip.classList.add('hidden');
    btnCamera.classList.remove('active');
    btnCornerCamera.classList.remove('active');
    cameraBtnLabel.textContent = '开启手势';
    showToast('已关闭摄像头手势识别');
    return;
  }

  gestureGuide.classList.add('hidden');
  btnGuide.classList.remove('active');

  cameraPip.classList.remove('hidden');
  btnCamera.classList.add('active');
  btnCornerCamera.classList.add('active');
  cameraBtnLabel.textContent = '识别中...';

  try {
    await handTracker.start();
    handTracker.setAppMode(treeScene.state);
    cameraActive = true;
    cameraBtnLabel.textContent = '关闭手势';
    showToast('手势识别已开启 · 握拳/张掌/OK/比心/比耶/食指/点赞', 2800);
  } catch (err) {
    cameraActive = false;
    cameraPip.classList.add('hidden');
    btnCamera.classList.remove('active');
    btnCornerCamera.classList.remove('active');
    cameraBtnLabel.textContent = '开启手势';
    const msg = err?.name === 'NotAllowedError'
      ? '摄像头权限被拒绝，可用数字键 1-7 或底部控制栏体验'
      : '未检测到可用摄像头，可用数字键 1-7 或底部控制栏体验';
    showToast(msg, 3200);
  }
}

function toggleAudio() {
  const on = audio.toggle();
  btnSound.classList.toggle('active', on);
  btnCornerMusic.classList.toggle('active', on);
  iconSoundOn.classList.toggle('hidden', !on);
  iconSoundOff.classList.toggle('hidden', on);
  cornerSoundOn.classList.toggle('hidden', !on);
  cornerSoundOff.classList.toggle('hidden', on);
  showToast(on ? '🎵 圣诞八音盒旋律与微光音效已开启' : '已静音');
}

// ==================== UI Event Bindings ====================
gestureButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    stopAutoLoopSilently();
    applyAppState(btn.dataset.state);
  });
});

btnPrevPhoto.addEventListener('click', () => {
  lastPhotoDir = -1;
  treeScene.stepPhoto(-1);
  pulseEdgeGuide(-1);
});

btnNextPhoto.addEventListener('click', () => {
  lastPhotoDir = 1;
  treeScene.stepPhoto(1);
  pulseEdgeGuide(1);
});

btnAutoLoop.addEventListener('click', () => setAutoLoop(!autoLoopActive));
btnCamera.addEventListener('click', toggleCamera);
btnCornerCamera.addEventListener('click', toggleCamera);
btnCloseCamera.addEventListener('click', () => {
  if (cameraActive) toggleCamera();
});

function applySensitivityUI(level, notify = false) {
  const preset = SENSITIVITY_PRESETS[level] || SENSITIVITY_PRESETS.steady;
  handTracker.setSensitivity(preset.id);
  sensPills.forEach((pill) => {
    pill.classList.toggle('active', pill.dataset.sens === preset.id);
  });
  try {
    localStorage.setItem(SENS_STORAGE_KEY, preset.id);
  } catch {
    // ignore storage quota / private mode
  }
  if (notify) {
    const desc =
      preset.id === 'calm'
        ? '极稳模式（长停稳约 0.7s 触发，最大防误触）'
        : preset.id === 'balanced'
          ? '标准模式（停稳约 0.34s 触发，响应稍快）'
          : '稳重模式（停稳约 0.5s 触发，平稳防误触）';
    showToast(`手势手感已切换：${desc}`, 2400);
  }
}

applySensitivityUI(savedSensitivity, false);
sensPills.forEach((pill) => {
  pill.addEventListener('click', () => {
    applySensitivityUI(pill.dataset.sens, true);
  });
});

btnSound.addEventListener('click', toggleAudio);
btnCornerMusic.addEventListener('click', toggleAudio);

function toggleGuide() {
  const willShow = gestureGuide.classList.contains('hidden');
  gestureGuide.classList.toggle('hidden', !willShow);
  btnGuide.classList.toggle('active', willShow);
  if (willShow) wakeDockTemporarily();
}

btnGuide.addEventListener('click', toggleGuide);
btnCloseGuide.addEventListener('click', () => {
  gestureGuide.classList.add('hidden');
  btnGuide.classList.remove('active');
});

photoUploadInput.addEventListener('change', (e) => {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;
  const count = treeScene.addCustomPhotos(files);
  if (count > 0) {
    showToast(`已生成 ${count} 张暖金拍立得记忆卡片`);
    applyAppState('photos', { showTip: false });
  }
  photoUploadInput.value = '';
});

btnFullscreen.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

// Keyboard shortcuts: 1-7, Space, Arrows, H (guide), M (music), F (fullscreen)
const KEY_TO_STATE = {
  1: 'tree',
  2: 'explode',
  3: 'photos',
  4: 'snowfall',
  5: 'fireworks',
  6: 'heart',
  7: 'galaxy',
};

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (KEY_TO_STATE[e.key]) {
    stopAutoLoopSilently();
    applyAppState(KEY_TO_STATE[e.key]);
  } else if (e.key === ' ') {
    e.preventDefault();
    setAutoLoop(!autoLoopActive);
  } else if (e.key === 'ArrowRight') {
    if (treeScene.state === 'photos') {
      lastPhotoDir = 1;
      treeScene.stepPhoto(1);
      pulseEdgeGuide(1);
    }
  } else if (e.key === 'ArrowLeft') {
    if (treeScene.state === 'photos') {
      lastPhotoDir = -1;
      treeScene.stepPhoto(-1);
      pulseEdgeGuide(-1);
    }
  } else if (e.key.toLowerCase() === 'm') {
    toggleAudio();
  } else if (e.key.toLowerCase() === 'h') {
    toggleGuide();
  } else if (e.key.toLowerCase() === 'f') {
    btnFullscreen.click();
  }
});

window.__christmasDemo = {
  setState: (s, opts) => applyAppState(s, opts),
  nextPhoto: () => {
    lastPhotoDir = 1;
    treeScene.stepPhoto(1);
    pulseEdgeGuide(1);
  },
  prevPhoto: () => {
    lastPhotoDir = -1;
    treeScene.stepPhoto(-1);
    pulseEdgeGuide(-1);
  },
  toggleAudio,
  wakeDock: wakeDockTemporarily,
  enterImmersive: () => {
    dockPinned = false;
    pointerInsideDock = false;
    clearTimeout(dockHideTimer);
    document.body.classList.add('ui-immersive');
    btnCornerDock.classList.remove('active');
  },
  previewConfirmRing: (gesture, progress, completed = false) =>
    updateConfirmHalo({ gesture, progress, completed }),
  setAutoLoop,
};
