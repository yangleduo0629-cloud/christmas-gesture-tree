import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BACKDROP_VERTEX_SHADER,
  BACKDROP_FRAGMENT_SHADER,
  BOKEH_VERTEX_SHADER,
  BOKEH_FRAGMENT_SHADER,
  PHOTO_VERTEX_SHADER,
  PHOTO_FRAGMENT_SHADER,
  PARTICLE_VERTEX_SHADER,
  PARTICLE_FRAGMENT_SHADER,
  GARLAND_VERTEX_SHADER,
  GARLAND_FRAGMENT_SHADER,
  FLOOR_VERTEX_SHADER,
  FLOOR_FRAGMENT_SHADER,
  SNOW_VERTEX_SHADER,
  SNOW_FRAGMENT_SHADER,
  AURORA_VERTEX_SHADER,
  AURORA_FRAGMENT_SHADER,
  AMBIENT_VERTEX_SHADER,
  AMBIENT_FRAGMENT_SHADER,
  FIREWORK_VERTEX_SHADER,
  FIREWORK_FRAGMENT_SHADER,
} from './shaders.js';

export const DEFAULT_PHOTOS = [
  { url: './photos/memory_04.jpg', label: '暖冬星巴克 · 圣诞红杯', aspect: 4 / 3 },
  { url: './photos/memory_03.jpg', label: '炭火烤肉局 · 烟火人间', aspect: 4 / 3 },
  { url: './photos/memory_02.jpg', label: '铁板牛排大餐 · 好友小聚', aspect: 4 / 3 },
  { url: './photos/memory_08.jpg', label: '冬日鸳鸯火锅 · 热气腾腾', aspect: 4 / 3 },
  { url: './photos/memory_05.jpg', label: '午后甜品与果茶时光', aspect: 4 / 3 },
  { url: './photos/memory_06.jpg', label: '芒果甜品 · 甜蜜时刻', aspect: 4 / 3 },
  { url: './photos/memory_09.jpg', label: '杨枝甘露 · 暖心甜点', aspect: 3 / 4 },
  { url: './photos/memory_07.jpg', label: '微醺暖光 · 好友畅聊', aspect: 4 / 3 },
  { url: './photos/memory_01.jpg', label: '大富翁开黑夜 · 欢乐局', aspect: 4 / 3 },
  { url: './photos/memory_10.jpg', label: '牌桌好运 · 清一色时刻', aspect: 4 / 3 },
  { url: './photos/memory_11.jpg', label: '圣诞雀神局 · 欢聚夜', aspect: 4 / 3 },
];

function createRoundedRectShape(width, height, radius) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

function createRoundedFrameGeometry(outerW, outerH, innerW, innerH, outerR, innerR) {
  const outer = createRoundedRectShape(outerW, outerH, outerR);
  const hole = new THREE.Path();
  const x = -innerW / 2;
  const y = -innerH / 2;
  const r = Math.min(innerR, innerW / 2, innerH / 2);
  hole.moveTo(x + r, y);
  hole.lineTo(x + innerW - r, y);
  hole.quadraticCurveTo(x + innerW, y, x + innerW, y + r);
  hole.lineTo(x + innerW, y + innerH - r);
  hole.quadraticCurveTo(x + innerW, y + innerH, x + innerW - r, y + innerH);
  hole.lineTo(x + r, y + innerH);
  hole.quadraticCurveTo(x, y + innerH, x, y + innerH - r);
  hole.lineTo(x, y + r);
  hole.quadraticCurveTo(x, y, x + r, y);
  outer.holes.push(hole);
  return new THREE.ShapeGeometry(outer, 28);
}

function createPolaroidCardTexture(label, index, total) {
  const w = 640;
  const h = 760;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Rich tactile warm matte vintage-champagne parchment base (deliberately calibrated < 0.56 linear so zero white bloom!)
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0.0, '#c6b08c');
  grad.addColorStop(0.45, '#bca37c');
  grad.addColorStop(1.0, '#ab8f66');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle warm linen paper fiber grain for physical Polaroid print feel
  ctx.fillStyle = 'rgba(72, 46, 20, 0.045)';
  for (let i = 0; i < 1800; i++) {
    const gx = (Math.sin(i * 12.9898 + index * 7.3) * 43758.5453) % 1;
    const gy = (Math.sin(i * 78.233 + index * 3.1) * 43758.5453) % 1;
    const x = Math.abs(gx) * w;
    const y = Math.abs(gy) * h;
    ctx.fillRect(x, y, 2, 1.5);
  }

  // Soft warm gold sheen along the Polaroid bottom chin
  const chinGrad = ctx.createLinearGradient(0, h - 130, 0, h);
  chinGrad.addColorStop(0, 'rgba(255, 224, 168, 0.06)');
  chinGrad.addColorStop(1, 'rgba(92, 54, 18, 0.14)');
  ctx.fillStyle = chinGrad;
  ctx.fillRect(0, h - 130, w, 130);

  // Delicate etched champagne-gold foil divider hairline above Polaroid caption
  ctx.strokeStyle = 'rgba(96, 58, 22, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(46, h - 98);
  ctx.lineTo(w - 46, h - 98);
  ctx.stroke();

  // Warm gold-bronze foil etched caption + festive date stamp
  ctx.fillStyle = '#3d2410';
  ctx.font = '500 28px "Songti SC", "STSong", "PingFang SC", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label || '圣诞暖光记忆', 48, h - 54);

  ctx.fillStyle = 'rgba(84, 50, 18, 0.72)';
  ctx.font = '500 18px "Didot", "Baskerville", Georgia, serif';
  ctx.textAlign = 'right';
  const numStr = String(index + 1).padStart(2, '0');
  const totStr = String(total).padStart(2, '0');
  ctx.fillText(`✦ DEC 2026  ·  ${numStr}/${totStr}`, w - 48, h - 53);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPhotoFallbackTexture(label, index, total) {
  const w = 800;
  const h = 600;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Rich warm festive amber-mahogany backdrop
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.5, w * 0.72);
  bg.addColorStop(0.0, '#4c2c14');
  bg.addColorStop(0.45, '#2b160a');
  bg.addColorStop(1.0, '#130905');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Dreamy golden bokeh lights seeded per card
  for (let i = 0; i < 24; i++) {
    const s1 = Math.abs((Math.sin((i + 1) * 19.31 + index * 11.7) * 43758.5453) % 1);
    const s2 = Math.abs((Math.sin((i + 1) * 73.19 + index * 5.3) * 43758.5453) % 1);
    const s3 = Math.abs((Math.sin((i + 1) * 41.07 + index * 3.9) * 43758.5453) % 1);
    const bx = s1 * w;
    const by = s2 * h;
    const br = 18 + s3 * 52;
    const orb = ctx.createRadialGradient(bx, by, 0, bx, by, br);
    orb.addColorStop(0.0, 'rgba(255, 206, 118, 0.24)');
    orb.addColorStop(0.55, 'rgba(235, 136, 44, 0.08)');
    orb.addColorStop(1.0, 'rgba(200, 96, 16, 0.0)');
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle double filigree inner border
  ctx.strokeStyle = 'rgba(240, 188, 108, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 28, w - 56, h - 56);
  ctx.strokeStyle = 'rgba(240, 188, 108, 0.14)';
  ctx.strokeRect(38, 38, w - 76, h - 76);

  // Delicate 8-point golden star emblem in upper-center
  ctx.save();
  ctx.translate(w / 2, h * 0.37);
  for (let r = 0; r < 4; r++) {
    ctx.rotate(Math.PI / 4);
    const len = r < 2 ? 48 : 28;
    const g = ctx.createLinearGradient(-len, 0, len, 0);
    g.addColorStop(0, 'rgba(255, 206, 110, 0)');
    g.addColorStop(0.5, 'rgba(255, 226, 158, 0.85)');
    g.addColorStop(1, 'rgba(255, 206, 110, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, len, r < 2 ? 2.4 : 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Elegant warm-gold typography
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(248, 210, 146, 0.88)';
  ctx.font = '500 22px "Didot", "Baskerville", Georgia, serif';
  const numStr = String(index + 1).padStart(2, '0');
  const totStr = String(total).padStart(2, '0');
  ctx.fillText(`MERRY CHRISTMAS  ·  MEMORY ${numStr}/${totStr}`, w / 2, h * 0.56);

  ctx.fillStyle = 'rgba(255, 232, 192, 0.92)';
  ctx.font = '500 32px "Songti SC", "STSong", "PingFang SC", Georgia, serif';
  ctx.fillText(label || '圣诞暖光记忆', w / 2, h * 0.67);

  ctx.fillStyle = 'rgba(232, 182, 118, 0.62)';
  ctx.font = '400 18px "PingFang SC", -apple-system, sans-serif';
  ctx.fillText('点击底部「照片」按钮或放入 public/photos/ 替换专属照片', w / 2, h * 0.79);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarGlowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  const rad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size / 2);
  rad.addColorStop(0.0, 'rgba(255, 248, 224, 0.92)');
  rad.addColorStop(0.14, 'rgba(255, 206, 98, 0.52)');
  rad.addColorStop(0.38, 'rgba(235, 134, 24, 0.16)');
  rad.addColorStop(1.0, 'rgba(200, 88, 12, 0.0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, size, size);

  // Ultra-fine optical 8-ray anamorphic star diffraction flare
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 4);
    const isPrimary = i < 2;
    const len = isPrimary ? size * 0.48 : size * 0.30;
    const thick = isPrimary ? 1.7 : 1.1;
    const g = ctx.createLinearGradient(-len, 0, len, 0);
    g.addColorStop(0, 'rgba(255, 192, 82, 0)');
    g.addColorStop(0.42, `rgba(255, 222, 138, ${isPrimary ? 0.42 : 0.25})`);
    g.addColorStop(0.5, `rgba(255, 252, 236, ${isPrimary ? 0.92 : 0.6})`);
    g.addColorStop(0.58, `rgba(255, 222, 138, ${isPrimary ? 0.42 : 0.25})`);
    g.addColorStop(1, 'rgba(255, 192, 82, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, len, thick, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Sample an intricate 3D crystal-filigree volumetric heart:
 * Combines crisp outer outline filigree, sculpted 3D surface ribs across front/back domes,
 * and delicate rising inner golden ember depth.
 */
function sampleFiligreeHeartPoint(index, scale = 0.285) {
  const mode = index % 10;
  const t = Math.random() * Math.PI * 2;
  const sinT = Math.sin(t);
  const hx = 16 * sinT * sinT * sinT;
  const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);

  if (mode < 4) {
    // Razor-crisp double-layered glowing silhouette contour rim
    const rimShell = 0.96 + Math.random() * 0.06;
    const hz = (Math.random() - 0.5) * 1.65;
    return {
      x: hx * scale * rimShell,
      y: (hy + 2.2) * scale * rimShell + 0.45,
      z: hz * scale,
    };
  } else if (mode < 8) {
    // Sculpted 3D domed filigree surface (quantized concentric heart contour rings like carved crystal!)
    const ringLevel = (Math.floor(Math.random() * 7) + 1) / 7.5; // 7 crisp nested heart curves
    const s = 0.28 + ringLevel * 0.7;
    const domeZ = Math.sqrt(Math.max(0.02, 1.0 - s * s * 0.88)) * 5.8;
    const side = Math.random() > 0.5 ? 1 : -1;
    return {
      x: hx * scale * s + (Math.random() - 0.5) * 0.05,
      y: (hy + 2.2) * scale * s + 0.45 + (Math.random() - 0.5) * 0.05,
      z: side * domeZ * scale + (Math.random() - 0.5) * 0.08,
    };
  } else {
    // Delicate translucent interior crystal stardust + subtle surrounding floating heart aura
    const s = Math.pow(Math.random(), 0.55) * 0.95;
    const domeZ = Math.sqrt(Math.max(0.01, 1.0 - s * s * 0.9)) * 5.2;
    const hz = (Math.random() - 0.5) * 2.0 * domeZ;
    return {
      x: hx * scale * s,
      y: (hy + 2.2) * scale * s + 0.45,
      z: hz * scale,
    };
  }
}

/**
 * Sample Cassini-division multi-band Saturnian golden celestial rings + spiral nebula + radiant core
 */
function sampleCassiniGalaxyPoint(index) {
  const mode = index % 20;
  let x, y, z;

  if (mode < 3) {
    // Dense crystalline golden stellar core
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = Math.pow(Math.random(), 0.65) * 1.75;
    x = r * Math.sin(phi) * Math.cos(theta);
    y = r * Math.cos(phi);
    z = r * Math.sin(phi) * Math.sin(theta);
  } else if (mode < 9) {
    // Inner luminous Ring C + B (r = 2.65..4.75) with crisp spiral density waves
    const arm = index % 3;
    const u = Math.random();
    const r = 2.65 + u * 2.1;
    const ang = u * 4.5 + (arm * Math.PI * 2) / 3 + (Math.random() - 0.5) * 0.9;
    x = Math.cos(ang) * r;
    z = Math.sin(ang) * r;
    y = (Math.random() - 0.5) * 0.14;
  } else if (mode < 15) {
    // Outer sweeping Ring A beyond the dark Cassini Division gap (r = 5.35..8.15!)
    const ang = Math.random() * Math.PI * 2;
    const r = 5.35 + Math.pow(Math.random(), 0.85) * 2.8;
    x = Math.cos(ang) * r;
    z = Math.sin(ang) * r;
    y = (Math.random() - 0.5) * 0.12;
  } else if (mode < 18) {
    // Razor-thin shimmering outer F-ring filament (r = 8.65..8.92)
    const ang = Math.random() * Math.PI * 2;
    const r = 8.65 + Math.random() * 0.28;
    x = Math.cos(ang) * r;
    z = Math.sin(ang) * r;
    y = (Math.random() - 0.5) * 0.08;
  } else {
    // Secondary orthogonal inclined halo stream
    const ang = Math.random() * Math.PI * 2;
    const r = 4.2 + Math.random() * 3.8;
    const rawX = Math.cos(ang) * r;
    const rawZ = Math.sin(ang) * r;
    const rawY = (Math.random() - 0.5) * 0.16;
    const c = Math.cos(0.76);
    const s = Math.sin(0.76);
    x = rawX;
    y = rawY * c - rawZ * s;
    z = rawY * s + rawZ * c;
  }

  // Graceful 26° showcase tilt toward camera
  const tilt = 0.45;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  return {
    x,
    y: y * ct - z * st + 0.45,
    z: y * st + z * ct,
  };
}

export class ChristmasTreeScene {
  constructor(container, { onPhotoSelect, onPhotoFocusRequest, onFireworkBurst } = {}) {
    this.container = container;
    this.onPhotoSelect = onPhotoSelect;
    this.onPhotoFocusRequest = onPhotoFocusRequest;
    this.onFireworkBurst = onFireworkBurst;

    this.state = 'tree';
    this.weights = { tree: 1, explode: 0, photo: 0, heart: 0, galaxy: 0 };
    this.targetWeights = { tree: 1, explode: 0, photo: 0, heart: 0, galaxy: 0 };
    this.snowFactor = 0;
    this.fireworksActive = false;
    this.burstPulse = 0;
    this.swirlBoost = 0;

    this.clock = new THREE.Clock();
    this.elapsed = 0;

    // Camera orbit / hand linkage state
    this.targetYaw = 0;
    this.currentYaw = 0;
    this.targetPitch = 0.04;
    this.currentPitch = 0.04;
    this.autoSpinAngle = 0;

    this.handActive = false;
    this.handNDC = new THREE.Vector2(0, 0);
    this.smoothHandWorld = new THREE.Vector3(0, 0, 4);

    // Drag orbit & mouse wheel photo navigation
    this.isDragging = false;
    this.lastPointer = { x: 0, y: 0 };
    this.pointerDownPos = { x: 0, y: 0 };
    this.lastWheelTs = 0;

    // Photos
    this.photoItems = [...DEFAULT_PHOTOS];
    this.photoCards = [];
    this.activePhotoIndex = 0;
    this.photoRevealProgress = 0;
    this.textureLoader = new THREE.TextureLoader();

    // Dynamic FX collections
    this.shockwaves = [];
    this.meteors = [];
    this.nextMeteorTime = 0;
    this.fireworkRockets = [];
    this.fireworkSparks = [];
    this.nextFireworkTime = 0;

    this.raycaster = new THREE.Raycaster();
    this.tempObj = new THREE.Object3D();
    this.tempVec = new THREE.Vector3();

    this.totalParticleCount = 36000;
    this.qualityTier = 2; // 2: Ultra (36k, DPR<=2) | 1: Balanced (24k, DPR<=1.35) | 0: Smooth (15k, DPR=1)
    this.perfFrames = 0;
    this.perfAccum = 0;
    this.perfCooldown = 2.5; // Wait for initial load settle before checking FPS

    this.initRenderer();
    this.initAtmosphericBackdrop();
    this.initWarmBokehLayer();
    this.initLights();
    this.initCausticFloor();
    this.initAuroraCurtains();
    this.initTreeParticles();
    this.initSilkGarlandRibbons();
    this.initOrnamentsCrystalsAndLEDs();
    this.initBethlehemStarTopper();
    this.initAstrolabeRings();
    this.initAmbientStardust();
    this.initSnowfallSystem();
    this.initFireworksSystem();
    this.initHandTrail();
    this.rebuildPhotoCards();
    this.bindEvents();
    this.animate();
  }

  initRenderer() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x070402, 0.0135);

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 160);
    this.camera.position.set(0, 0.5, 21.8);
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // High-precision selective HDR bloom: crisp metallic bevels + micro-diamond sparkle halos!
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.44,
      0.46,
      0.68
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.stageGroup = new THREE.Group();
    this.stageGroup.position.set(0, -0.78, 0);
    this.scene.add(this.stageGroup);

    this.photoGroup = new THREE.Group();
    this.photoGroup.position.set(0, -0.18, 0);
    this.scene.add(this.photoGroup);
  }

  initAtmosphericBackdrop() {
    this.backdropUniforms = {
      uTime: { value: 0 },
      uParallax: { value: new THREE.Vector2(0, 0) },
      uHeartMood: { value: 0 },
      uSnowMood: { value: 0 },
      uGalaxyMood: { value: 0 },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.backdropUniforms,
      vertexShader: BACKDROP_VERTEX_SHADER,
      fragmentShader: BACKDROP_FRAGMENT_SHADER,
      depthWrite: false,
      depthTest: false,
      fog: false,
    });

    this.backdropMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    this.backdropMesh.position.set(0, 0, -68);
    this.backdropMesh.renderOrder = -100;
    this.backdropMesh.frustumCulled = false;
    this.camera.add(this.backdropMesh);
    this.updateBackdropScale();
  }

  updateBackdropScale() {
    if (!this.backdropMesh) return;
    const dist = 68;
    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const height = 2 * Math.tan(vFovRad / 2) * dist * 1.06;
    const width = height * this.camera.aspect;
    this.backdropMesh.scale.set(width, height, 1);
  }

  initWarmBokehLayer() {
    const count = 76;
    const pos = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const bokehPalette = [
      new THREE.Color('#ffbe58'), // warm honey gold
      new THREE.Color('#ff8a34'), // candle orange-amber
      new THREE.Color('#ffdca0'), // creamy champagne
      new THREE.Color('#e24c3e'), // cozy festive crimson bokeh
      new THREE.Color('#d87e30'), // warm bronze glow
    ];

    for (let i = 0; i < count; i++) {
      // Spread gently across deep backdrop planes (avoiding overcrowding exact center)
      const sideBias = (Math.random() - 0.5) * 48;
      pos[i * 3] = sideBias;
      pos[i * 3 + 1] = -9.5 + Math.random() * 21.5;
      pos[i * 3 + 2] = -16 - Math.random() * 18;
      sizes[i] = 1.6 + Math.pow(Math.random(), 1.5) * 4.2;
      phases[i] = Math.random();
      const c = bokehPalette[i % bokehPalette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    this.bokehUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.bokehUniforms,
      vertexShader: BOKEH_VERTEX_SHADER,
      fragmentShader: BOKEH_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });

    this.bokehPoints = new THREE.Points(geo, mat);
    this.bokehPoints.renderOrder = -50;
    this.scene.add(this.bokehPoints);
  }

  initLights() {
    const ambient = new THREE.AmbientLight(0xffd79e, 0.48);
    this.scene.add(ambient);

    const keyLight = new THREE.PointLight(0xffd07e, 78, 50, 1.45);
    keyLight.position.set(8, 10, 14);
    this.scene.add(keyLight);

    const warmFill = new THREE.PointLight(0xff7820, 52, 46, 1.45);
    warmFill.position.set(-10, -2, 10);
    this.scene.add(warmFill);

    const rimLight = new THREE.PointLight(0xffb44c, 45, 42, 1.5);
    rimLight.position.set(0, 7, -12);
    this.scene.add(rimLight);

    const coreTreeLight = new THREE.PointLight(0xffae38, 36, 22, 1.6);
    coreTreeLight.position.set(0, 0.4, 0);
    this.stageGroup.add(coreTreeLight);
    this.coreTreeLight = coreTreeLight;
  }

  initCausticFloor() {
    const geo = new THREE.PlaneGeometry(16.5, 16.5);
    this.floorUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0.85 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.floorUniforms,
      vertexShader: FLOOR_VERTEX_SHADER,
      fragmentShader: FLOOR_FRAGMENT_SHADER,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.floorHalo = new THREE.Mesh(geo, mat);
    this.floorHalo.rotation.x = -Math.PI / 2;
    this.floorHalo.position.y = -5.66;
    this.stageGroup.add(this.floorHalo);
  }

  initAuroraCurtains() {
    this.auroraUniformsA = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPhaseOffset: { value: 0.0 },
    };
    this.auroraUniformsB = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPhaseOffset: { value: 2.35 },
    };

    const makeCurtain = (w, h, uniforms, x, y, z, rotZ) => {
      const geo = new THREE.PlaneGeometry(w, h, 80, 20);
      const mat = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: AURORA_VERTEX_SHADER,
        fragmentShader: AURORA_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.z = rotZ;
      this.scene.add(mesh);
      return mesh;
    };

    this.auroraA = makeCurtain(38, 11, this.auroraUniformsA, -1.2, 4.1, -11.5, -0.09);
    this.auroraB = makeCurtain(42, 12.5, this.auroraUniformsB, 1.8, 5.1, -15.5, 0.07);
  }

  initTreeParticles() {
    // 36,000 ultra-fine GPU micro-particles for sculptural boughs, filigree heart, & Cassini rings!
    const boughCount = 24800;
    const ribbonCount = 7200;
    const sparkleCount = 4000;
    const total = boughCount + ribbonCount + sparkleCount;

    const positions = new Float32Array(total * 3);
    const treePos = new Float32Array(total * 3);
    const explodePos = new Float32Array(total * 3);
    const photoPos = new Float32Array(total * 3);
    const heartPos = new Float32Array(total * 3);
    const galaxyPos = new Float32Array(total * 3);
    const colors = new Float32Array(total * 3);
    const sizes = new Float32Array(total);
    const phases = new Float32Array(total);
    const layers = new Float32Array(total);
    const ribbonT = new Float32Array(total);

    const treeBottom = -5.55;
    const treeHeight = 10.9;
    const baseRadius = 4.55;

    const paletteGold = [
      new THREE.Color('#fff0bd'), // fine diamond champagne tip
      new THREE.Color('#f7be42'), // pure luxury gold
      new THREE.Color('#df8a16'), // deep warm amber gold
      new THREE.Color('#b85b0c'), // rich bronze inner shadow
      new THREE.Color('#ff9226'), // warm sunset gold spark
    ];

    const writeOtherFormations = (idx, biasRadius = 1.0) => {
      // Wide dramatic golden galaxy dispersion
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = (5.2 + Math.pow(Math.random(), 0.56) * 16.0) * biasRadius;
      explodePos[idx * 3] = r * Math.sin(phi) * Math.cos(theta);
      explodePos[idx * 3 + 1] = r * Math.cos(phi) * 0.72;
      explodePos[idx * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) * 0.85;

      // Photo stage backdrop: 100% symmetric left-to-right starry amphitheater strictly behind photo cards (z < -1.8)
      const px = (Math.random() - 0.5) * 34.0;
      const py = (Math.random() - 0.5) * 18.0;
      const pz = -1.8 - Math.pow(Math.random(), 0.75) * 14.0;
      photoPos[idx * 3] = px;
      photoPos[idx * 3 + 1] = py;
      photoPos[idx * 3 + 2] = pz;

      // 3D Crystal-Filigree Volumetric Heart (🫶)
      const hp = sampleFiligreeHeartPoint(idx, 0.29);
      heartPos[idx * 3] = hp.x;
      heartPos[idx * 3 + 1] = hp.y;
      heartPos[idx * 3 + 2] = hp.z;

      // Cassini-Division Multi-Band Golden Galaxy (👍)
      const gp = sampleCassiniGalaxyPoint(idx);
      galaxyPos[idx * 3] = gp.x;
      galaxyPos[idx * 3 + 1] = gp.y;
      galaxyPos[idx * 3 + 2] = gp.z;
    };

    let idx = 0;

    // 1. Sculptural True-Branching Golden Fir Boughs (11 tiers of radiating curved pine branches!)
    const numTiers = 11;
    for (let i = 0; i < boughCount; i++, idx++) {
      // Bias slightly more needles onto the wider lower tiers so density feels lush & balanced
      const hNorm = Math.pow(Math.random(), 0.76);
      const tierFloat = hNorm * numTiers;
      const tierIdx = Math.min(numTiers - 1, Math.floor(tierFloat));
      const tierBaseH = tierIdx / numTiers;

      // Each tier radiates 6..13 individual sculpted pine boughs
      const branchesInTier = Math.max(5, Math.round(13 - tierBaseH * 7.5));
      const branchIdx = Math.floor(Math.random() * branchesInTier);
      const branchAzimuth =
        (branchIdx / branchesInTier) * Math.PI * 2 +
        tierIdx * 0.73 + // golden-angle stagger between tiers!
        (Math.random() - 0.5) * 0.14;

      // Position along the individual bough spine (0 = trunk core -> 1 = delicate outer feathery tip)
      const uBranch = Math.pow(Math.random(), 0.56);
      const maxBranchLen = (1.0 - tierBaseH * 0.94) * baseRadius;
      const rSpine = 0.14 + uBranch * maxBranchLen;

      // Natural conifer droop curve: gently arcs downward then curls slightly up at the very tip!
      const droop = -Math.pow(uBranch, 1.55) * 0.88 * (1.0 - tierBaseH * 0.65) + Math.pow(uBranch, 3.2) * 0.22;
      // Feathery pine needles fanning sideways off each branch spine (wider mid-branch, tapered at tip)
      const needleSpread = (0.14 + Math.sin(uBranch * Math.PI) * 0.42) * (1.0 - tierBaseH * 0.52);
      const lateralAngle = (Math.random() - 0.5) * 2.0 * (needleSpread / Math.max(0.45, rSpine));
      const vertJitter = (Math.random() - 0.5) * (0.28 * (1.0 - uBranch * 0.45));

      const finalAng = branchAzimuth + lateralAngle;
      const tx = Math.cos(finalAng) * rSpine;
      const ty = treeBottom + tierBaseH * treeHeight + droop + vertJitter + (Math.random() * 0.48) * (treeHeight / numTiers);
      const tz = Math.sin(finalAng) * rSpine;

      treePos[idx * 3] = tx;
      treePos[idx * 3 + 1] = ty;
      treePos[idx * 3 + 2] = tz;
      positions[idx * 3] = tx;
      positions[idx * 3 + 1] = ty;
      positions[idx * 3 + 2] = tz;

      writeOtherFormations(idx, 1.0);

      // Authentic lighting gradient: luminous champagne tips on outer fronds, deep bronze-gold inside core!
      let c;
      if (uBranch > 0.82) {
        c = (Math.random() > 0.4 ? paletteGold[0] : paletteGold[1]).clone();
      } else if (uBranch > 0.48) {
        c = (Math.random() > 0.35 ? paletteGold[1] : paletteGold[2]).clone();
      } else {
        c = paletteGold[3].clone();
      }
      c.offsetHSL((Math.random() - 0.5) * 0.02, (Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.04);
      colors[idx * 3] = c.r;
      colors[idx * 3 + 1] = c.g;
      colors[idx * 3 + 2] = c.b;

      // Ultra-fine crisp pine-dust grain!
      sizes[idx] = 0.085 + Math.pow(Math.random(), 2.3) * 0.21;
      phases[idx] = Math.random();
      layers[idx] = 0.0;
      ribbonT[idx] = tierBaseH;
    }

    // 2. Two Scalloped Flowing Golden Filigree Ribbon Streams (fine sparkling stardust wrapping the garlands!)
    const numRibbons = 2;
    for (let i = 0; i < ribbonCount; i++, idx++) {
      const rId = i % numRibbons;
      const t = Math.random();
      const turns = 5.25;
      const theta = t * Math.PI * 2 * turns + rId * Math.PI;
      const swag = Math.sin(theta * 3.0) * 0.14 * (1.0 - t * 0.6);
      const maxR = (1.0 - t * 0.94) * baseRadius * 1.04 + 0.14;
      const r = maxR + (Math.random() - 0.5) * 0.1;

      const tx = Math.cos(theta) * r;
      const ty = treeBottom + t * treeHeight + swag + (Math.random() - 0.5) * 0.11;
      const tz = Math.sin(theta) * r;

      treePos[idx * 3] = tx;
      treePos[idx * 3 + 1] = ty;
      treePos[idx * 3 + 2] = tz;
      positions[idx * 3] = tx;
      positions[idx * 3 + 1] = ty;
      positions[idx * 3 + 2] = tz;

      writeOtherFormations(idx, 1.08);

      const c = new THREE.Color().setHSL(0.102 + Math.random() * 0.022, 0.94, 0.66 + Math.random() * 0.14);
      colors[idx * 3] = c.r;
      colors[idx * 3 + 1] = c.g;
      colors[idx * 3 + 2] = c.b;

      sizes[idx] = 0.11 + Math.random() * 0.19;
      phases[idx] = rId * 0.5 + Math.random() * 0.07;
      layers[idx] = 1.0;
      ribbonT[idx] = t;
    }

    // 3. Delicate Outer Diamond Micro-Sparkles & Shimmering Floor Dust
    for (let i = 0; i < sparkleCount; i++, idx++) {
      const isFloor = i < 1200;
      let tx, ty, tz;
      if (isFloor) {
        const ang = Math.random() * Math.PI * 2;
        const r = 0.6 + Math.pow(Math.random(), 0.62) * 6.4;
        tx = Math.cos(ang) * r;
        ty = treeBottom - 0.12 + (Math.random() - 0.5) * 0.09;
        tz = Math.sin(ang) * r;
      } else {
        const h = Math.random();
        const ang = Math.random() * Math.PI * 2;
        const r = (1.0 - h * 0.92) * baseRadius * (1.04 + Math.random() * 0.42) + 0.25;
        tx = Math.cos(ang) * r;
        ty = treeBottom + h * (treeHeight + 0.6);
        tz = Math.sin(ang) * r;
      }

      treePos[idx * 3] = tx;
      treePos[idx * 3 + 1] = ty;
      treePos[idx * 3 + 2] = tz;
      positions[idx * 3] = tx;
      positions[idx * 3 + 1] = ty;
      positions[idx * 3 + 2] = tz;

      writeOtherFormations(idx, 1.14);

      const c = Math.random() > 0.28 ? paletteGold[0] : paletteGold[4];
      colors[idx * 3] = c.r;
      colors[idx * 3 + 1] = c.g;
      colors[idx * 3 + 2] = c.b;

      sizes[idx] = 0.11 + Math.pow(Math.random(), 2.4) * 0.34;
      phases[idx] = Math.random();
      layers[idx] = 2.0;
      ribbonT[idx] = Math.random();
    }

    const geometry = new THREE.BufferGeometry();
    // Deterministically interleave foliage, garlands & sparkles with prime stride 7919 (coprime to 36000)
    // so adaptive FPS drawRange scaling preserves the entire tree silhouette & ribbons seamlessly!
    const permute3 = (src) => {
      const out = new Float32Array(src.length);
      for (let k = 0; k < total; k++) {
        const dst = (k * 7919) % total;
        out[dst * 3] = src[k * 3];
        out[dst * 3 + 1] = src[k * 3 + 1];
        out[dst * 3 + 2] = src[k * 3 + 2];
      }
      return out;
    };
    const permute1 = (src) => {
      const out = new Float32Array(src.length);
      for (let k = 0; k < total; k++) {
        const dst = (k * 7919) % total;
        out[dst] = src[k];
      }
      return out;
    };

    geometry.setAttribute('position', new THREE.BufferAttribute(permute3(positions), 3));
    geometry.setAttribute('aTreePos', new THREE.BufferAttribute(permute3(treePos), 3));
    geometry.setAttribute('aExplodePos', new THREE.BufferAttribute(permute3(explodePos), 3));
    geometry.setAttribute('aPhotoPos', new THREE.BufferAttribute(permute3(photoPos), 3));
    geometry.setAttribute('aHeartPos', new THREE.BufferAttribute(permute3(heartPos), 3));
    geometry.setAttribute('aGalaxyPos', new THREE.BufferAttribute(permute3(galaxyPos), 3));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(permute3(colors), 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(permute1(sizes), 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(permute1(phases), 1));
    geometry.setAttribute('aLayer', new THREE.BufferAttribute(permute1(layers), 1));
    geometry.setAttribute('aRibbonT', new THREE.BufferAttribute(permute1(ribbonT), 1));
    this.totalParticleCount = total;

    this.particleUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uTreeWeight: { value: 1 },
      uExplodeWeight: { value: 0 },
      uPhotoWeight: { value: 0 },
      uHeartWeight: { value: 0 },
      uGalaxyWeight: { value: 0 },
      uSnowFactor: { value: 0 },
      uSwirl: { value: 0 },
      uBurstPulse: { value: 0 },
      uHeartbeat: { value: 0 },
    };

    const material = new THREE.ShaderMaterial({
      uniforms: this.particleUniforms,
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.treeParticles = new THREE.Points(geometry, material);
    this.stageGroup.add(this.treeParticles);
  }

  initSilkGarlandRibbons() {
    // 2 delicate translucent liquid-gold 3D silk ribbons draping in graceful scalloped spirals around the tree!
    const treeBottom = -5.45;
    const treeHeight = 10.6;
    const baseRadius = 4.62;

    this.garlandUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
    };

    const garlandMat = new THREE.ShaderMaterial({
      uniforms: this.garlandUniforms,
      vertexShader: GARLAND_VERTEX_SHADER,
      fragmentShader: GARLAND_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    this.garlandGroup = new THREE.Group();
    for (let rId = 0; rId < 2; rId++) {
      const pts = [];
      const steps = 220;
      const turns = 5.25;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const theta = t * Math.PI * 2 * turns + rId * Math.PI;
        const swag = Math.sin(theta * 3.0) * 0.14 * (1.0 - t * 0.6);
        const rad = (1.0 - t * 0.94) * baseRadius + 0.14;
        pts.push(new THREE.Vector3(Math.cos(theta) * rad, treeBottom + t * treeHeight + swag, Math.sin(theta) * rad));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, 240, 0.024, 8, false);
      const mesh = new THREE.Mesh(tubeGeo, garlandMat);
      this.garlandGroup.add(mesh);
    }
    this.stageGroup.add(this.garlandGroup);
  }

  initOrnamentsCrystalsAndLEDs() {
    const treeBottom = -5.55;
    const treeHeight = 10.9;
    const baseRadius = 4.55;

    // 1. Refined Pavé Jewel-Scale Metallic Ornaments (delicate & crisp, never bulky!)
    this.baubleCount = 148;
    this.baubleData = [];
    const baubleGeo = new THREE.SphereGeometry(1, 24, 24);
    const baubleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.9,
      roughness: 0.11,
      envMapIntensity: 1.65,
    });
    this.baubleMesh = new THREE.InstancedMesh(baubleGeo, baubleMat, this.baubleCount);

    const baublePalette = [
      new THREE.Color('#ffca48'), // 24k luxury gold
      new THREE.Color('#e02236'), // deep ruby red
      new THREE.Color('#ff7018'), // tangerine amber
      new THREE.Color('#1ea05c'), // royal emerald
      new THREE.Color('#fce2b6'), // champagne pearl
      new THREE.Color('#cf3254'), // velvet crimson
    ];

    for (let i = 0; i < this.baubleCount; i++) {
      const t = 0.04 + (i / this.baubleCount) * 0.87;
      const angle = i * 2.39996 + (Math.random() - 0.5) * 0.24;
      const tierRuffle = Math.sin(t * Math.PI * 11.0) * 0.14 * (1.0 - t * 0.5);
      const r = (1.0 - t * 0.94) * baseRadius * (0.94 + tierRuffle) + 0.16;

      const treePosition = new THREE.Vector3(Math.cos(angle) * r, treeBottom + t * treeHeight, Math.sin(angle) * r);

      const expR = 8.4 + Math.random() * 11.5;
      const expTheta = Math.random() * Math.PI * 2;
      const expPhi = Math.acos(2 * Math.random() - 1);
      const explodePosition = new THREE.Vector3(
        expR * Math.sin(expPhi) * Math.cos(expTheta) * 1.12,
        expR * Math.cos(expPhi) * 0.74,
        -Math.abs(expR * Math.sin(expPhi) * Math.sin(expTheta) * 0.65) - 2.8
      );

      const photoPosition = new THREE.Vector3(
        (Math.random() - 0.5) * 30.0,
        (Math.random() - 0.5) * 15.0,
        -3.2 - Math.random() * 11.5
      );

      // Delicately inlaid pavé jewels tracing the outer silhouette of the 3D Heart
      const ht = (i / this.baubleCount) * Math.PI * 2;
      const sinT = Math.sin(ht);
      const hx = 16 * sinT * sinT * sinT;
      const hy = 13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht);
      const hShell = i % 3 === 0 ? 0.98 : 0.72 + (i % 5) * 0.05;
      const heartPosition = new THREE.Vector3(
        hx * 0.29 * hShell,
        (hy + 2.2) * 0.29 * hShell + 0.45,
        ((i % 2 === 0 ? 1 : -1) * (1.0 - hShell * 0.7) * 1.4)
      );

      // Delicate orbiting planetary jewel moons in Cassini Galaxy
      const gAng = (i / this.baubleCount) * Math.PI * 2 * 3.0;
      const gR = i % 2 === 0 ? 3.2 + (i % 7) * 0.24 : 5.7 + (i % 8) * 0.32;
      const tilt = 0.45;
      const gx = Math.cos(gAng) * gR;
      const gzRaw = Math.sin(gAng) * gR;
      const rawY = (Math.random() - 0.5) * 0.25;
      const galaxyPosition = new THREE.Vector3(
        gx,
        rawY * Math.cos(tilt) - gzRaw * Math.sin(tilt) + 0.45,
        rawY * Math.sin(tilt) + gzRaw * Math.cos(tilt)
      );

      // Jewel-refined proportions (0.085..0.145) so pine boughs & filigree garlands shine cleanly!
      const scale = (0.088 + Math.random() * 0.068) * (1.12 - t * 0.38);
      this.baubleData.push({
        treePosition,
        explodePosition,
        photoPosition,
        heartPosition,
        galaxyPosition,
        scale,
        phase: Math.random() * Math.PI * 2,
      });

      const pick = Math.random();
      const col =
        pick < 0.3 ? baublePalette[0]
          : pick < 0.56 ? baublePalette[1]
            : pick < 0.75 ? baublePalette[2]
              : pick < 0.87 ? baublePalette[3]
                : pick < 0.95 ? baublePalette[4]
                  : baublePalette[5];
      this.baubleMesh.setColorAt(i, col);
    }
    this.baubleMesh.instanceColor.needsUpdate = true;
    this.stageGroup.add(this.baubleMesh);

    // 2. 96 Faceted Diamond-Crystal Drop Pendants (菱形水晶挂坠 spinning delicately off boughs!)
    this.crystalCount = 96;
    this.crystalData = [];
    const crystalGeo = new THREE.OctahedronGeometry(1, 0);
    crystalGeo.scale(0.52, 1.38, 0.52); // elongated faceted crystal icicle drop!
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xffeec4,
      emissive: new THREE.Color(0xffb438),
      emissiveIntensity: 0.48,
      metalness: 0.96,
      roughness: 0.06,
      envMapIntensity: 2.0,
    });
    this.crystalMesh = new THREE.InstancedMesh(crystalGeo, crystalMat, this.crystalCount);

    for (let i = 0; i < this.crystalCount; i++) {
      const t = 0.08 + (i / this.crystalCount) * 0.82;
      const angle = i * 2.39996 + 1.15;
      const r = (1.0 - t * 0.94) * baseRadius * 1.03 + 0.14;
      const treePosition = new THREE.Vector3(Math.cos(angle) * r, treeBottom + t * treeHeight - 0.15, Math.sin(angle) * r);

      const expR = 8.0 + Math.random() * 12.0;
      const expTheta = Math.random() * Math.PI * 2;
      const expPhi = Math.acos(2 * Math.random() - 1);
      const explodePosition = new THREE.Vector3(
        expR * Math.sin(expPhi) * Math.cos(expTheta) * 1.15,
        expR * Math.cos(expPhi) * 0.72,
        -Math.abs(expR * Math.sin(expPhi) * Math.sin(expTheta) * 0.6) - 2.6
      );

      const photoPosition = new THREE.Vector3(
        (Math.random() - 0.5) * 30.0,
        (Math.random() - 0.5) * 15.0,
        -3.0 - Math.random() * 11.5
      );

      const hp = sampleFiligreeHeartPoint(i * 4, 0.295);
      const heartPosition = new THREE.Vector3(hp.x, hp.y, hp.z);

      const gp = sampleCassiniGalaxyPoint(i * 5 + 15);
      const galaxyPosition = new THREE.Vector3(gp.x, gp.y, gp.z);

      this.crystalData.push({
        treePosition,
        explodePosition,
        photoPosition,
        heartPosition,
        galaxyPosition,
        scale: (0.095 + Math.random() * 0.065) * (1.08 - t * 0.35),
        phase: Math.random() * Math.PI * 2,
      });
    }
    this.stageGroup.add(this.crystalMesh);

    // 3. 260 Pinpoint Micro-LED Fairy Lights threaded cleanly along the scalloped spiral garlands!
    this.bulbCount = 260;
    this.bulbData = [];
    const bulbGeo = new THREE.SphereGeometry(1, 10, 10);
    const bulbMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false,
    });
    this.bulbMesh = new THREE.InstancedMesh(bulbGeo, bulbMat, this.bulbCount);

    const bulbBaseColors = [
      new THREE.Color(1.65, 1.12, 0.28), // warm micro-LED gold
      new THREE.Color(1.7, 0.56, 0.1),   // warm tangerine-amber LED
      new THREE.Color(1.65, 0.22, 0.22), // ruby LED
      new THREE.Color(0.28, 1.38, 0.62), // emerald pinpoint accent
      new THREE.Color(1.55, 1.38, 0.92), // warm diamond-white LED
    ];

    for (let i = 0; i < this.bulbCount; i++) {
      // 70% follow exact scalloped garland arcs so the lights drape cleanly like a designer tree!
      let tx, ty, tz;
      if (i < this.bulbCount * 0.72) {
        const gIdx = i % 2;
        const t = 0.02 + (i / (this.bulbCount * 0.72)) * 0.94;
        const theta = t * Math.PI * 2 * 5.25 + gIdx * Math.PI;
        const swag = Math.sin(theta * 3.0) * 0.14 * (1.0 - t * 0.6);
        const r = (1.0 - t * 0.94) * baseRadius * 1.04 + 0.16;
        tx = Math.cos(theta) * r;
        ty = treeBottom + t * treeHeight + swag;
        tz = Math.sin(theta) * r;
      } else {
        const t = 0.05 + Math.pow(Math.random(), 0.8) * 0.88;
        const angle = Math.random() * Math.PI * 2;
        const r = (1.0 - t * 0.94) * baseRadius * (0.88 + Math.random() * 0.14) + 0.12;
        tx = Math.cos(angle) * r;
        ty = treeBottom + t * treeHeight;
        tz = Math.sin(angle) * r;
      }

      const treePosition = new THREE.Vector3(tx, ty, tz);

      const expR = 7.4 + Math.random() * 13.0;
      const expTheta = Math.random() * Math.PI * 2;
      const expPhi = Math.acos(2 * Math.random() - 1);
      const explodePosition = new THREE.Vector3(
        expR * Math.sin(expPhi) * Math.cos(expTheta) * 1.12,
        expR * Math.cos(expPhi) * 0.78,
        -Math.abs(expR * Math.sin(expPhi) * Math.sin(expTheta) * 0.62) - 2.4
      );

      const photoPosition = new THREE.Vector3(
        (Math.random() - 0.5) * 32.0,
        (Math.random() - 0.5) * 16.0,
        -2.6 - Math.random() * 12.0
      );

      const hp = sampleFiligreeHeartPoint(i * 3, 0.295);
      const heartPosition = new THREE.Vector3(hp.x, hp.y, hp.z);

      const gp = sampleCassiniGalaxyPoint(i * 3 + 7);
      const galaxyPosition = new THREE.Vector3(gp.x, gp.y, gp.z);

      const pick = Math.random();
      const baseColor =
        pick < 0.36 ? bulbBaseColors[0]
          : pick < 0.58 ? bulbBaseColors[1]
            : pick < 0.76 ? bulbBaseColors[2]
              : pick < 0.86 ? bulbBaseColors[3]
                : bulbBaseColors[4];

      this.bulbData.push({
        treePosition,
        explodePosition,
        photoPosition,
        heartPosition,
        galaxyPosition,
        baseColor,
        scale: 0.036 + Math.random() * 0.028, // ultra-fine crisp micro-LED pearls!
        phase: Math.random() * Math.PI * 2,
        speed: 2.2 + Math.random() * 3.4,
      });

      this.bulbMesh.setColorAt(i, baseColor);
    }
    this.bulbMesh.instanceColor.needsUpdate = true;
    this.stageGroup.add(this.bulbMesh);
  }

  initBethlehemStarTopper() {
    this.starGroup = new THREE.Group();
    this.starTreeY = 5.74;
    this.starGroup.position.set(0, this.starTreeY, 0);

    // 1. Primary sculpted 8-point faceted Bethlehem star (crisp elongated vertical/horizontal rays + diagonal rays)
    const makeStarGeo = (points, outerR, innerR, depth) => {
      const shape = new THREE.Shape();
      for (let i = 0; i < points * 2; i++) {
        const isOuter = i % 2 === 0;
        const r = isOuter ? (i % 4 === 0 ? outerR * 1.15 : outerR * 0.78) : innerR;
        const a = (i * Math.PI) / points + Math.PI / 2;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.04,
        bevelSegments: 2,
      });
      geo.center();
      return geo;
    };

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffe08a,
      emissive: new THREE.Color(0xff9e1c),
      emissiveIntensity: 1.05, // controlled so sculpted golden facets remain clearly visible!
      metalness: 0.94,
      roughness: 0.1,
    });
    this.starMesh = new THREE.Mesh(makeStarGeo(8, 0.74, 0.18, 0.08), starMat);
    this.starGroup.add(this.starMesh);

    // 2. Delicate rotating metallic golden filigree halo ring encircling the star
    const haloRingGeo = new THREE.TorusGeometry(0.92, 0.016, 12, 64);
    const haloRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.45, 1.02, 0.36),
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    this.starFiligreeRing = new THREE.Mesh(haloRingGeo, haloRingMat);
    this.starGroup.add(this.starFiligreeRing);

    // 3. Ultra-fine optical 8-ray anamorphic star flare
    const spriteMat = new THREE.SpriteMaterial({
      map: createStarGlowTexture(),
      color: new THREE.Color(1.2, 0.88, 0.4),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.starFlare = new THREE.Sprite(spriteMat);
    this.starFlare.scale.set(3.4, 3.4, 1);
    this.starGroup.add(this.starFlare);

    this.stageGroup.add(this.starGroup);
  }

  initAstrolabeRings() {
    // 3 ultra-fine gleaming golden 3D Armillary / Astrolabe rings revealed in 👍 Galaxy Star-Ring mode!
    this.astrolabeGroup = new THREE.Group();
    this.astrolabeGroup.position.set(0, 0.45, 0);

    const ringSpecs = [
      { r: 2.35, tube: 0.016, color: new THREE.Color(1.45, 1.05, 0.42), tiltX: 0.45, tiltZ: 0.25 },
      { r: 5.05, tube: 0.018, color: new THREE.Color(1.35, 0.82, 0.24), tiltX: 0.45 + Math.PI / 2, tiltZ: 0.0 },
      { r: 8.4, tube: 0.014, color: new THREE.Color(1.25, 0.74, 0.2), tiltX: 0.45 + Math.PI / 2, tiltZ: 0.0 },
    ];

    this.astrolabeRings = ringSpecs.map((spec) => {
      const geo = new THREE.TorusGeometry(spec.r, spec.tube, 12, 128);
      const mat = new THREE.MeshBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.set(spec.tiltX, 0, spec.tiltZ);
      this.astrolabeGroup.add(mesh);
      return { mesh, mat, baseTiltX: spec.tiltX };
    });

    this.stageGroup.add(this.astrolabeGroup);
  }

  initAmbientStardust() {
    const count = 920;
    const pos = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const warmColors = [
      new THREE.Color('#ffda8c'),
      new THREE.Color('#f2a83c'),
      new THREE.Color('#ff8828'),
    ];

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 44;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 28;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 32 - 6;
      sizes[i] = 0.14 + Math.pow(Math.random(), 2.3) * 0.42;
      phases[i] = Math.random();
      const c = warmColors[i % warmColors.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    this.ambientUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.ambientUniforms,
      vertexShader: AMBIENT_VERTEX_SHADER,
      fragmentShader: AMBIENT_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.ambientDust = new THREE.Points(geo, mat);
    this.scene.add(this.ambientDust);
  }

  initSnowfallSystem() {
    const count = 1280;
    const pos = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 36;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 26;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 24 + 2;
      sizes[i] = 0.28 + Math.pow(Math.random(), 1.75) * 0.92;
      phases[i] = Math.random();
      speeds[i] = 1.05 + Math.random() * 1.85;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

    this.snowUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uOpacity: { value: 0 },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.snowUniforms,
      vertexShader: SNOW_VERTEX_SHADER,
      fragmentShader: SNOW_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.snowPoints = new THREE.Points(geo, mat);
    this.scene.add(this.snowPoints);
  }

  spawnMeteor() {
    const startX = -15 + Math.random() * 15;
    const startY = 7.4 + Math.random() * 4.2;
    const startZ = -3 - Math.random() * 6;
    const vx = 11.8 + Math.random() * 5.2;
    const vy = -(4.5 + Math.random() * 2.5);
    const vz = (Math.random() - 0.5) * 1.6;

    const tailLen = 26;
    const positions = new Float32Array(tailLen * 3);
    const colors = new Float32Array(tailLen * 3);
    for (let i = 0; i < tailLen; i++) {
      positions[i * 3] = startX;
      positions[i * 3 + 1] = startY;
      positions[i * 3 + 2] = startZ;
      const fade = Math.pow(1 - i / tailLen, 1.5);
      colors[i * 3] = 2.4 * fade;
      colors[i * 3 + 1] = 1.85 * fade;
      colors[i * 3 + 2] = 0.85 * fade;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    const line = new THREE.Line(geo, mat);
    this.scene.add(line);

    if (!this.meteorFlareTex) this.meteorFlareTex = createStarGlowTexture();
    const headMat = new THREE.SpriteMaterial({
      map: this.meteorFlareTex,
      color: new THREE.Color(1.9, 1.52, 0.8),
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const head = new THREE.Sprite(headMat);
    head.position.set(startX, startY, startZ);
    head.scale.set(1.55, 1.55, 1);
    this.scene.add(head);

    this.meteors.push({
      line,
      head,
      positions,
      tailLen,
      x: startX,
      y: startY,
      z: startZ,
      vx,
      vy,
      vz,
      age: 0,
      life: 1.18 + Math.random() * 0.5,
      sparkTimer: 0,
    });
  }

  initFireworksSystem() {
    // 1. Bright pinpoint spark heads
    this.maxFireworkSparks = 4800;
    this.fwPositions = new Float32Array(this.maxFireworkSparks * 3);
    this.fwColors = new Float32Array(this.maxFireworkSparks * 3);
    this.fwSizes = new Float32Array(this.maxFireworkSparks);
    this.fwAlphas = new Float32Array(this.maxFireworkSparks);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.fwPositions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.fwColors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.fwSizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.fwAlphas, 1));

    this.fireworkUniforms = {
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.fireworkUniforms,
      vertexShader: FIREWORK_VERTEX_SHADER,
      fragmentShader: FIREWORK_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.fireworkPoints = new THREE.Points(geo, mat);
    this.fireworkPoints.frustumCulled = false;
    this.scene.add(this.fireworkPoints);

    // 2. Continuous silky velocity-stretched glowing willow-tail ribbons (LineSegments!)
    this.fwStreakPositions = new Float32Array(this.maxFireworkSparks * 6);
    this.fwStreakColors = new Float32Array(this.maxFireworkSparks * 6);
    const streakGeo = new THREE.BufferGeometry();
    streakGeo.setAttribute('position', new THREE.BufferAttribute(this.fwStreakPositions, 3));
    streakGeo.setAttribute('color', new THREE.BufferAttribute(this.fwStreakColors, 3));
    const streakMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.fireworkStreaks = new THREE.LineSegments(streakGeo, streakMat);
    this.fireworkStreaks.frustumCulled = false;
    this.scene.add(this.fireworkStreaks);
  }

  launchFirework(originX, originY, originZ, immediate = false) {
    const side = Math.random() > 0.5 ? 1 : -1;
    const targetX = originX ?? side * (3.8 + Math.random() * 4.8);
    const targetY = originY ?? (2.0 + Math.random() * 3.8);
    const targetZ = originZ ?? (-1.5 + Math.random() * 3.5);

    if (immediate) {
      this.detonateFirework(targetX, targetY, targetZ);
      return;
    }

    // Launch a rising golden comet mortar rocket from the base!
    const startX = targetX * 0.55 + (Math.random() - 0.5) * 1.5;
    const startY = -6.2;
    const flightTime = 0.42 + Math.random() * 0.22;
    this.fireworkRockets.push({
      x: startX,
      y: startY,
      z: targetZ,
      prevX: startX,
      prevY: startY,
      prevZ: targetZ,
      vx: (targetX - startX) / flightTime,
      vy: (targetY - startY) / flightTime + 1.4,
      vz: 0,
      age: 0,
      flightTime,
      targetX,
      targetY,
      targetZ,
    });
  }

  detonateFirework(cx, cy, cz) {
    const palettes = [
      [new THREE.Color(2.4, 1.58, 0.34), new THREE.Color(2.1, 0.72, 0.08)], // Brocade Molten Gold
      [new THREE.Color(2.35, 0.6, 0.08), new THREE.Color(2.25, 1.42, 0.46)], // Tangerine & Champagne
      [new THREE.Color(2.2, 0.32, 0.36), new THREE.Color(2.35, 1.55, 0.58)], // Ruby Crimson & Gold
      [new THREE.Color(2.15, 1.92, 1.25), new THREE.Color(2.2, 1.02, 0.24)], // Diamond Champagne Willow
      [new THREE.Color(0.55, 1.95, 0.98), new THREE.Color(2.25, 1.58, 0.38)], // Emerald Jewel & Gold
    ];
    const [colA, colB] = palettes[Math.floor(Math.random() * palettes.length)];

    // Pick pyrotechnic choreography: 0=Brocade Willow, 1=Double Peony, 2=Heart Burst, 3=Spiral Chrysanthemum
    const shellType = Math.floor(Math.random() * 4);
    const speedBase = 4.9 + Math.random() * 2.2;

    // Brief radiant white-gold core flash
    for (let i = 0; i < 14; i++) {
      this.fireworkSparks.push({
        x: cx, y: cy, z: cz,
        prevX: cx, prevY: cy, prevZ: cz,
        vx: (Math.random() - 0.5) * 1.4,
        vy: (Math.random() - 0.5) * 1.4,
        vz: (Math.random() - 0.5) * 1.4,
        r: 2.5, g: 2.15, b: 1.4,
        size: 0.72,
        age: 0, life: 0.26,
        drag: 0.9, gravity: 0.4,
        streakScale: 0.04,
        twinklePhase: Math.random() * 20,
      });
    }

    if (shellType === 2) {
      // Surprise Golden-Rose Heart Firework Burst in the night sky!
      const count = 140;
      for (let i = 0; i < count; i++) {
        const t = (i / count) * Math.PI * 2;
        const sinT = Math.sin(t);
        const hx = 16 * sinT * sinT * sinT;
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        const s = 0.26 + Math.random() * 0.04;
        this.fireworkSparks.push({
          x: cx, y: cy, z: cz,
          prevX: cx, prevY: cy, prevZ: cz,
          vx: hx * s,
          vy: hy * s + 0.6,
          vz: (Math.random() - 0.5) * 1.1,
          r: 2.35, g: 0.62 + Math.random() * 0.45, b: 0.32,
          size: 0.36 + Math.random() * 0.2,
          age: 0, life: 1.9 + Math.random() * 0.5,
          drag: 0.956, gravity: 1.45,
          streakScale: 0.16,
          twinklePhase: Math.random() * 20,
        });
      }
    } else {
      const count = 190;
      for (let i = 0; i < count; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        const isInner = shellType === 1 && i < 65;
        const spd = speedBase * (isInner ? 0.46 + Math.random() * 0.1 : 0.85 + Math.random() * 0.26);
        const c = isInner ? colB : colA;

        let vx = Math.sin(phi) * Math.cos(theta) * spd;
        let vy = Math.cos(phi) * spd + 0.7;
        let vz = Math.sin(phi) * Math.sin(theta) * spd;

        if (shellType === 3) {
          // Subtle spiral twist impulse
          vx += -Math.sin(theta) * 1.1;
          vz += Math.cos(theta) * 1.1;
        }

        const isWillow = shellType === 0;
        this.fireworkSparks.push({
          x: cx, y: cy, z: cz,
          prevX: cx, prevY: cy, prevZ: cz,
          vx, vy, vz,
          r: c.r, g: c.g, b: c.b,
          size: isInner ? 0.34 + Math.random() * 0.18 : 0.4 + Math.random() * 0.26,
          age: 0,
          life: isWillow ? 2.25 + Math.random() * 0.75 : 1.75 + Math.random() * 0.65,
          drag: isWillow ? 0.958 : 0.962,
          gravity: isWillow ? 2.45 : 1.95,
          streakScale: isWillow ? 0.24 : 0.17,
          twinklePhase: Math.random() * 20,
        });
      }
    }

    if (this.fireworkSparks.length > this.maxFireworkSparks) {
      this.fireworkSparks.splice(0, this.fireworkSparks.length - this.maxFireworkSparks);
    }

    this.onFireworkBurst?.();
  }

  emitWandSpark(wx, wy, wz) {
    for (let i = 0; i < 3; i++) {
      this.fireworkSparks.push({
        x: wx + (Math.random() - 0.5) * 0.12,
        y: wy + (Math.random() - 0.5) * 0.12,
        z: wz,
        prevX: wx, prevY: wy, prevZ: wz,
        vx: (Math.random() - 0.5) * 2.4,
        vy: (Math.random() - 0.15) * 2.4,
        vz: (Math.random() - 0.5) * 1.2,
        r: 2.1, g: 1.25 + Math.random() * 0.4, b: 0.28 + Math.random() * 0.25,
        size: 0.22 + Math.random() * 0.22,
        age: 0, life: 0.55 + Math.random() * 0.3,
        drag: 0.94, gravity: 2.9,
        streakScale: 0.11,
        twinklePhase: Math.random() * 12,
      });
    }
    if (this.fireworkSparks.length > this.maxFireworkSparks) {
      this.fireworkSparks.splice(0, this.fireworkSparks.length - this.maxFireworkSparks);
    }
  }

  initHandTrail() {
    const count = 34;
    this.trailPositions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const alphas = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      sizes[i] = (1 - i / count) * 0.42 + 0.06;
      alphas[i] = Math.pow(1 - i / count, 1.8);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uOpacity: { value: 0 },
      },
      vertexShader: /* glsl */ `
        uniform float uPixelRatio;
        attribute float aSize;
        attribute float aAlpha;
        varying float vAlpha;
        void main() {
          vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(aSize * uPixelRatio * (210.0 / max(1.0, -mv.z)), 1.6, 24.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;
          float glow = exp(-d * d * 24.0);
          vec3 col = mix(vec3(1.3, 0.52, 0.06), vec3(1.85, 1.32, 0.58), glow);
          gl_FragColor = vec4(col, glow * vAlpha * uOpacity);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.handTrailMat = mat;
    this.handTrail = new THREE.Points(geo, mat);
    this.handTrail.frustumCulled = false;
    this.scene.add(this.handTrail);
  }

  emitShockwave(colorHex = 0xff9d2e) {
    const geo = new THREE.RingGeometry(0.982, 1.0, 128);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex).multiplyScalar(1.35),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.rotation.x = Math.PI * 0.44;
    ring.position.set(0, -0.5, 0);
    this.scene.add(ring);
    this.shockwaves.push({ mesh: ring, age: 0, duration: 1.05 });
  }

  computeExplodeSlot(idx, total) {
    if (total === 11) {
      const slots11 = [
        { x: -5.4, y: 2.95, z: 0.9, scale: 0.65 },
        { x: 0.0, y: 3.1, z: -1.4, scale: 0.66 },
        { x: 5.4, y: 2.9, z: 0.7, scale: 0.65 },
        { x: -7.6, y: 0.15, z: -0.9, scale: 0.66 },
        { x: -2.65, y: 0.35, z: 2.8, scale: 0.72 },
        { x: 2.65, y: 0.25, z: 2.5, scale: 0.72 },
        { x: 7.6, y: 0.1, z: -1.1, scale: 0.66 },
        { x: -6.1, y: -2.65, z: 1.2, scale: 0.64 },
        { x: -1.95, y: -2.75, z: -0.5, scale: 0.62 },
        { x: 2.1, y: -2.7, z: 1.7, scale: 0.66 },
        { x: 6.2, y: -2.6, z: -0.3, scale: 0.64 },
      ];
      return slots11[idx];
    }

    const cols = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(total * 1.35))));
    const rows = Math.ceil(total / cols);
    const row = Math.floor(idx / cols);
    const itemsInRow = row === rows - 1 ? total - row * cols : cols;
    const col = idx % cols;
    const xSpread = itemsInRow > 1 ? 12.6 / (itemsInRow - 1) : 0;
    const x = itemsInRow > 1 ? -6.3 + col * xSpread : 0;
    const ySpread = rows > 1 ? 5.6 / (rows - 1) : 0;
    const y = rows > 1 ? 2.8 - row * ySpread : 0.2;
    const z = ((idx % 3) - 1) * 1.45 + (row === 1 ? 1.0 : 0);
    const scale = total <= 6 ? 0.76 : 0.64;
    return { x, y, z, scale };
  }

  rebuildPhotoCards() {
    this.photoCards.forEach((entry) => {
      this.photoGroup.remove(entry.group);
      entry.group.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (obj.userData.ownsTexture && obj.userData.textureRef) obj.userData.textureRef.dispose();
          if (obj.material.map && obj.userData.ownsTexture) obj.material.map.dispose();
          obj.material.dispose();
        }
      });
    });
    this.photoCards = [];

    const starFlareTex = createStarGlowTexture();
    const total = this.photoItems.length;

    this.photoItems.forEach((item, idx) => {
      const group = new THREE.Group();

      const aspect = item.aspect || 4 / 3;
      const baseArea = 11.4;
      const cardW = Math.min(4.2, Math.max(2.75, Math.sqrt(baseArea * aspect)));
      const cardH = Math.min(3.85, Math.max(2.65, cardW / aspect));

      // Luxury Polaroid warm-gold parchment silhouette: crisp margins + wider bottom chin with foil caption!
      const sidePad = 0.22;
      const topPad = 0.22;
      const bottomChin = 0.62;
      const polaroidW = cardW + sidePad * 2;
      const polaroidH = cardH + topPad + bottomChin;
      const photoOffsetY = (bottomChin - topPad) * 0.5;
      const rimThick = 0.085;

      const photoGeo = new THREE.PlaneGeometry(cardW, cardH);
      const polaroidCardGeo = new THREE.PlaneGeometry(polaroidW, polaroidH);
      const backingDarkGeo = new THREE.ShapeGeometry(
        createRoundedRectShape(polaroidW + rimThick * 1.9, polaroidH + rimThick * 1.9, 0.2),
        20
      );
      // Glowing fiery-orange outer rim hugging the entire Polaroid luxury print!
      const outerOrangeFrameGeo = createRoundedFrameGeometry(
        polaroidW + rimThick * 2.0,
        polaroidH + rimThick * 2.0,
        polaroidW - 0.02,
        polaroidH - 0.02,
        0.19,
        0.09
      );
      // Crisp brushed-gold hairline recessed photo aperture border
      const goldPinstripeGeo = createRoundedFrameGeometry(
        cardW + 0.036,
        cardH + 0.036,
        cardW - 0.008,
        cardH - 0.008,
        0.04,
        0.02
      );
      const outerGlowRimGeo = createRoundedFrameGeometry(
        polaroidW + rimThick * 2.6,
        polaroidH + rimThick * 2.6,
        polaroidW + rimThick * 1.85,
        polaroidH + rimThick * 1.85,
        0.24,
        0.18
      );

      // Dark espresso backing behind the Polaroid card for true thickness
      const backingDarkMat = new THREE.MeshBasicMaterial({
        color: 0x160a04,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.96,
      });
      const backingDark = new THREE.Mesh(backingDarkGeo, backingDarkMat);
      backingDark.position.z = -0.035;
      group.add(backingDark);

      // Tactile warm champagne-ivory Polaroid stationery card with foil-etched caption & date stamp!
      const polaroidTex = createPolaroidCardTexture(item.label, idx, total);
      polaroidTex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      const polaroidMat = new THREE.MeshBasicMaterial({
        map: polaroidTex,
        color: new THREE.Color(0.95, 0.92, 0.88),
        transparent: true,
        opacity: 1,
        fog: false,
      });
      const polaroidMesh = new THREE.Mesh(polaroidCardGeo, polaroidMat);
      polaroidMesh.position.z = -0.008;
      polaroidMesh.userData = { photoIndex: idx, ownsTexture: true, textureRef: polaroidTex };
      group.add(polaroidMesh);

      const photoUniforms = {
        uMap: { value: null },
        uUvRepeat: { value: new THREE.Vector2(1, 1) },
        uUvOffset: { value: new THREE.Vector2(0, 0) },
        uBrightness: { value: 1.0 },
        uOpacity: { value: 1.0 },
        uSeed: { value: idx + 1.37 },
      };

      const cardAspect = cardW / cardH;
      let photoMesh = null;
      const tex = this.textureLoader.load(
        item.url,
        (loadedTex) => {
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          loadedTex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
          if (loadedTex.image && loadedTex.image.width && loadedTex.image.height) {
            const imgAspect = loadedTex.image.width / loadedTex.image.height;
            if (Math.abs(imgAspect - cardAspect) > 0.04) {
              if (imgAspect > cardAspect) {
                const repX = cardAspect / imgAspect;
                photoUniforms.uUvRepeat.value.set(repX, 1);
                photoUniforms.uUvOffset.value.set((1 - repX) / 2, 0);
              } else {
                const repY = imgAspect / cardAspect;
                photoUniforms.uUvRepeat.value.set(1, repY);
                photoUniforms.uUvOffset.value.set(0, (1 - repY) / 2);
              }
            }
          }
        },
        undefined,
        () => {
          const fallbackTex = createPhotoFallbackTexture(item.label, idx, total);
          fallbackTex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
          photoUniforms.uMap.value = fallbackTex;
          photoUniforms.uUvRepeat.value.set(1, 1);
          photoUniforms.uUvOffset.value.set(0, 0);
          if (photoMesh) {
            photoMesh.userData.textureRef = fallbackTex;
          }
          tex.dispose();
        }
      );
      tex.colorSpace = THREE.SRGBColorSpace;
      photoUniforms.uMap.value = tex;

      const photoMat = new THREE.ShaderMaterial({
        uniforms: photoUniforms,
        vertexShader: PHOTO_VERTEX_SHADER,
        fragmentShader: PHOTO_FRAGMENT_SHADER,
        transparent: true,
        fog: false,
      });
      photoMesh = new THREE.Mesh(photoGeo, photoMat);
      photoMesh.position.set(0, photoOffsetY, 0.004);
      photoMesh.userData = { photoIndex: idx, ownsTexture: true, textureRef: tex };
      group.add(photoMesh);

      const orangeFrameMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#ff680a'),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.98,
        toneMapped: false,
      });
      const orangeFrame = new THREE.Mesh(outerOrangeFrameGeo, orangeFrameMat);
      orangeFrame.position.z = 0.014;
      orangeFrame.userData = { photoIndex: idx };
      group.add(orangeFrame);

      // Recessed brushed-gold inner aperture frame hugging the Polaroid photo cutout
      const pinstripeMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#c89142'),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        toneMapped: true,
      });
      const pinstripe = new THREE.Mesh(goldPinstripeGeo, pinstripeMat);
      pinstripe.position.set(0, photoOffsetY, 0.014);
      group.add(pinstripe);

      const outerHaloMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.45, 0.42, 0.02),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const outerHalo = new THREE.Mesh(outerGlowRimGeo, outerHaloMat);
      outerHalo.position.z = -0.006;
      group.add(outerHalo);

      const cornerGlintMat = new THREE.SpriteMaterial({
        map: starFlareTex,
        color: new THREE.Color(1.45, 0.78, 0.2),
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const glintTR = new THREE.Sprite(cornerGlintMat);
      glintTR.position.set(polaroidW / 2 + rimThick * 0.85, polaroidH / 2 + rimThick * 0.85, 0.05);
      glintTR.scale.set(0.76, 0.76, 1);
      group.add(glintTR);

      const glintBL = new THREE.Sprite(cornerGlintMat.clone());
      glintBL.position.set(-(polaroidW / 2 + rimThick * 0.85), -(polaroidH / 2 + rimThick * 0.85), 0.05);
      glintBL.scale.set(0.58, 0.58, 1);
      group.add(glintBL);

      const burstAngle = (idx / Math.max(1, total)) * Math.PI * 2;
      const originPos = new THREE.Vector3(
        Math.cos(burstAngle) * 1.4,
        -0.8 + (idx / Math.max(1, total)) * 2.2,
        Math.sin(burstAngle) * 1.2
      );
      const explodeSlot = this.computeExplodeSlot(idx, total);

      group.position.copy(originPos);
      group.scale.setScalar(0.001);
      group.visible = false;

      this.photoGroup.add(group);
      this.photoCards.push({
        group,
        photoMesh,
        photoMat,
        photoUniforms,
        polaroidMat,
        orangeFrameMat,
        outerHaloMat,
        originPos,
        explodeSlot,
        phase: idx * 0.92,
      });
    });

    this.activePhotoIndex = Math.min(this.activePhotoIndex, Math.max(0, this.photoItems.length - 1));
  }

  addCustomPhotos(files) {
    const added = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      const url = URL.createObjectURL(file);
      const baseName = file.name.replace(/\.[^.]+$/, '').slice(0, 14) || '我的照片';
      added.push({ url, label: `${baseName} · 自定义`, aspect: 4 / 3 });
    }
    if (!added.length) return 0;

    this.photoItems = [...added, ...this.photoItems].slice(0, 15);
    this.activePhotoIndex = 0;
    this.rebuildPhotoCards();
    if (this.onPhotoSelect) {
      this.onPhotoSelect(this.activePhotoIndex, this.photoItems[this.activePhotoIndex], this.photoItems.length);
    }
    return added.length;
  }

  setState(nextState) {
    const valid = ['tree', 'explode', 'photos', 'snowfall', 'fireworks', 'heart', 'galaxy'];
    if (!valid.includes(nextState)) return;
    if (this.state === nextState) {
      if (nextState === 'fireworks') {
        this.launchFirework(undefined, undefined, undefined, false);
      }
      return;
    }

    const prevState = this.state;
    this.state = nextState;
    this.fireworksActive = nextState === 'fireworks';
    this.swirlBoost = 1.0;

    const zero = { tree: 0, explode: 0, photo: 0, heart: 0, galaxy: 0 };

    if (nextState === 'tree') {
      this.targetWeights = { ...zero, tree: 1 };
      this.emitShockwave(0xffb838);
    } else if (nextState === 'explode') {
      this.targetWeights = { ...zero, explode: 1 };
      this.burstPulse = prevState === 'tree' ? 0.95 : 0.45;
      // Immediately clamp & smoothly re-center view so accumulated drag spin never flips photos backwards!
      this.currentYaw = THREE.MathUtils.clamp(this.currentYaw, -1.1, 1.1);
      this.targetYaw = 0;
      this.targetPitch = 0.04;
      this.emitShockwave(0xff9628);
    } else if (nextState === 'photos') {
      this.targetWeights = { ...zero, photo: 1 };
      this.burstPulse = prevState === 'tree' ? 0.65 : 0.3;
      this.currentYaw = THREE.MathUtils.clamp(this.currentYaw, -1.1, 1.1);
      this.targetYaw = 0;
      this.targetPitch = 0.04;
      this.emitShockwave(0xff6a10);
    } else if (nextState === 'snowfall') {
      this.targetWeights = { ...zero, tree: 1 };
      this.swirlBoost = 0.45;
      this.emitShockwave(0xffe09c);
      this.spawnMeteor();
      this.nextMeteorTime = this.elapsed + 1.0;
    } else if (nextState === 'fireworks') {
      this.targetWeights = { ...zero, tree: 1 };
      this.swirlBoost = 0.35;
      this.emitShockwave(0xff8e24);
      // Immediate grand triple salvo + rising comet!
      this.launchFirework(-5.6, 3.8, -1.0, true);
      setTimeout(() => {
        if (this.state === 'fireworks') this.launchFirework(5.6, 3.4, 0.2, true);
      }, 240);
      setTimeout(() => {
        if (this.state === 'fireworks') this.launchFirework(0.2, 5.1, -2.2, false);
      }, 420);
      this.nextFireworkTime = this.elapsed + 1.15;
    } else if (nextState === 'heart') {
      this.targetWeights = { ...zero, heart: 1 };
      this.burstPulse = 0.42;
      this.emitShockwave(0xff5e42);
    } else if (nextState === 'galaxy') {
      this.targetWeights = { ...zero, galaxy: 1 };
      this.burstPulse = 0.52;
      this.emitShockwave(0xffb032);
    }
  }

  stepPhoto(delta) {
    if (!this.photoItems.length) return;
    this.activePhotoIndex = (this.activePhotoIndex + delta + this.photoItems.length) % this.photoItems.length;
    if (this.onPhotoSelect) {
      this.onPhotoSelect(this.activePhotoIndex, this.photoItems[this.activePhotoIndex], this.photoItems.length);
    }
  }

  selectPhoto(index) {
    if (index < 0 || index >= this.photoItems.length) return;
    this.activePhotoIndex = index;
    if (this.onPhotoSelect) {
      this.onPhotoSelect(this.activePhotoIndex, this.photoItems[this.activePhotoIndex], this.photoItems.length);
    }
  }

  getActivePhotoInfo() {
    return {
      index: this.activePhotoIndex,
      item: this.photoItems[this.activePhotoIndex],
      total: this.photoItems.length,
    };
  }

  updateHandTracking({ detected, nx, ny, gesture }) {
    this.handActive = detected;
    if (detected) {
      this.handNDC.set(nx, ny);
      const yawGain = this.state === 'photos' ? 0.24 : this.state === 'explode' ? 0.48 : 0.62;
      const pitchGain = this.state === 'photos' ? 0.14 : 0.24;
      this.targetYaw = THREE.MathUtils.clamp(nx * yawGain, -0.85, 0.85);
      this.targetPitch = THREE.MathUtils.clamp(-ny * pitchGain + 0.04, -0.26, 0.30);
      if (this.state === 'fireworks' || gesture === 'point') {
        this.emitWandSpark(this.smoothHandWorld.x, this.smoothHandWorld.y, this.smoothHandWorld.z);
      }
    }
  }

  bindEvents() {
    window.addEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.lastPointer.x = e.clientX;
      this.lastPointer.y = e.clientY;
      this.pointerDownPos.x = e.clientX;
      this.pointerDownPos.y = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      this.lastPointer.x = e.clientX;
      this.lastPointer.y = e.clientY;

      if (this.state === 'photos' || this.state === 'explode') {
        // Gentle bounded parallax when dragging in photo views (never spin photos backwards!)
        this.targetYaw = THREE.MathUtils.clamp(this.targetYaw + dx * 0.0045, -1.0, 1.0);
      } else {
        this.targetYaw += dx * 0.0065;
      }
      this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + dy * 0.0045, -0.45, 0.48);
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      const moveDist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (moveDist < 8) {
        if (this.state === 'photos' || this.state === 'explode') {
          this.handleCanvasClick(e.clientX, e.clientY);
        } else if (this.state === 'fireworks') {
          const rect = dom.getBoundingClientRect();
          const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          this.launchFirework(ndcX * 8.5, ndcY * 4.8 + 1.0, -1.0, true);
        }
      }
    });

    dom.addEventListener(
      'wheel',
      (e) => {
        if (this.state !== 'photos') return;
        const now = performance.now();
        if (now - this.lastWheelTs < 260) return;
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (Math.abs(delta) > 12) {
          this.lastWheelTs = now;
          this.stepPhoto(delta > 0 ? 1 : -1);
        }
      },
      { passive: true }
    );
  }

  handleCanvasClick(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(mouse, this.camera);
    const targets = this.photoCards.map((c) => c.photoMesh);
    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.photoIndex;
      if (typeof idx === 'number') {
        if (this.state === 'explode') {
          this.selectPhoto(idx);
          this.onPhotoFocusRequest?.(idx);
        } else if (idx === this.activePhotoIndex) {
          this.stepPhoto(1);
        } else {
          this.selectPhoto(idx);
        }
      }
    }
  }

  applyQualityTier(tier) {
    this.qualityTier = tier;
    const maxDpr = tier === 2 ? 2.0 : tier === 1 ? 1.35 : 1.0;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.renderer.setPixelRatio(dpr);
    this.composer.setSize(width, height);
    const bloomScale = tier === 0 ? 0.5 : tier === 1 ? 0.75 : 1.0;
    this.bloomPass.resolution.set(Math.max(64, width * bloomScale), Math.max(64, height * bloomScale));

    if (this.particleUniforms) this.particleUniforms.uPixelRatio.value = dpr;
    if (this.ambientUniforms) this.ambientUniforms.uPixelRatio.value = dpr;
    if (this.bokehUniforms) this.bokehUniforms.uPixelRatio.value = dpr;
    if (this.snowUniforms) this.snowUniforms.uPixelRatio.value = dpr;
    if (this.fireworkUniforms) this.fireworkUniforms.uPixelRatio.value = dpr;
    if (this.handTrailMat) this.handTrailMat.uniforms.uPixelRatio.value = dpr;

    if (this.treeParticles) {
      const targetCount =
        tier === 2
          ? this.totalParticleCount
          : tier === 1
            ? Math.round(this.totalParticleCount * 0.68)
            : Math.round(this.totalParticleCount * 0.42);
      this.treeParticles.geometry.setDrawRange(0, targetCount);
    }
  }

  updateAdaptivePerformance(dt) {
    if (document.hidden) return;
    if (this.perfCooldown > 0) {
      this.perfCooldown -= dt;
      return;
    }
    this.perfFrames++;
    this.perfAccum += dt;
    if (this.perfAccum < 1.5) return;

    const avgFps = this.perfFrames / this.perfAccum;
    this.perfFrames = 0;
    this.perfAccum = 0;

    if (avgFps < 34 && this.qualityTier > 0) {
      this.applyQualityTier(this.qualityTier - 1);
      this.perfCooldown = 3.0;
    } else if (avgFps > 54 && this.qualityTier < 2) {
      this.applyQualityTier(this.qualityTier + 1);
      this.perfCooldown = 4.0;
    }
  }

  handleResize = () => {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const maxDpr = this.qualityTier === 2 ? 2.0 : this.qualityTier === 1 ? 1.35 : 1.0;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(dpr);
    this.composer.setSize(width, height);
    const bloomScale = this.qualityTier === 0 ? 0.5 : this.qualityTier === 1 ? 0.75 : 1.0;
    this.bloomPass.resolution.set(Math.max(64, width * bloomScale), Math.max(64, height * bloomScale));

    if (this.particleUniforms) this.particleUniforms.uPixelRatio.value = dpr;
    if (this.ambientUniforms) this.ambientUniforms.uPixelRatio.value = dpr;
    if (this.bokehUniforms) this.bokehUniforms.uPixelRatio.value = dpr;
    if (this.snowUniforms) this.snowUniforms.uPixelRatio.value = dpr;
    if (this.fireworkUniforms) this.fireworkUniforms.uPixelRatio.value = dpr;
    if (this.handTrailMat) this.handTrailMat.uniforms.uPixelRatio.value = dpr;
    this.updateBackdropScale();
  };

  animate = () => {
    requestAnimationFrame(this.animate);

    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;
    this.updateAdaptivePerformance(dt);

    // 1. Smooth morph weights
    const morphSpeed = this.state === 'tree' ? 2.65 : 2.95;
    const lerpFactor = 1 - Math.exp(-morphSpeed * dt);
    this.weights.tree += (this.targetWeights.tree - this.weights.tree) * lerpFactor;
    this.weights.explode += (this.targetWeights.explode - this.weights.explode) * lerpFactor;
    this.weights.photo += (this.targetWeights.photo - this.weights.photo) * lerpFactor;
    this.weights.heart += (this.targetWeights.heart - this.weights.heart) * lerpFactor;
    this.weights.galaxy += (this.targetWeights.galaxy - this.weights.galaxy) * lerpFactor;

    const wSum =
      this.weights.tree +
      this.weights.explode +
      this.weights.photo +
      this.weights.heart +
      this.weights.galaxy || 1;
    const wTree = this.weights.tree / wSum;
    const wExplode = this.weights.explode / wSum;
    const wPhoto = this.weights.photo / wSum;
    const wHeart = this.weights.heart / wSum;
    const wGalaxy = this.weights.galaxy / wSum;

    const maxW = Math.max(wTree, wExplode, wPhoto, wHeart, wGalaxy);
    const shapeTransitionSwirl = 4.0 * maxW * (1.0 - maxW);
    this.swirlBoost *= Math.exp(-3.2 * dt);
    const swirl = Math.min(1.0, shapeTransitionSwirl + this.swirlBoost * 0.25);

    this.burstPulse *= Math.exp(-2.8 * dt);

    const targetSnow = this.state === 'snowfall' ? 1.0 : 0.0;
    this.snowFactor += (targetSnow - this.snowFactor) * (1 - Math.exp(-2.8 * dt));

    const beatCycle = (this.elapsed * 1.25) % 1.0;
    const heartbeat =
      (Math.exp(-Math.pow((beatCycle - 0.14) * 14, 2)) +
        0.55 * Math.exp(-Math.pow((beatCycle - 0.32) * 15, 2))) *
      wHeart;

    // Update GPU shader uniforms
    this.particleUniforms.uTime.value = this.elapsed;
    this.particleUniforms.uTreeWeight.value = wTree;
    this.particleUniforms.uExplodeWeight.value = wExplode;
    this.particleUniforms.uPhotoWeight.value = wPhoto;
    this.particleUniforms.uHeartWeight.value = wHeart;
    this.particleUniforms.uGalaxyWeight.value = wGalaxy;
    this.particleUniforms.uSnowFactor.value = this.snowFactor;
    this.particleUniforms.uSwirl.value = swirl;
    this.particleUniforms.uBurstPulse.value = this.burstPulse;
    this.particleUniforms.uHeartbeat.value = heartbeat;

    this.garlandUniforms.uTime.value = this.elapsed;
    this.garlandUniforms.uOpacity.value = Math.pow(wTree, 2.2) * 0.62;
    this.garlandGroup.visible = wTree > 0.08;

    this.floorUniforms.uTime.value = this.elapsed;
    this.floorUniforms.uOpacity.value = 0.88 * wTree + 0.16 * wGalaxy + 0.06 * wHeart;

    this.ambientUniforms.uTime.value = this.elapsed;
    this.bokehUniforms.uTime.value = this.elapsed;
    this.backdropUniforms.uTime.value = this.elapsed;
    const safeYaw = THREE.MathUtils.clamp(this.currentYaw, -1.15, 1.15);
    this.backdropUniforms.uParallax.value.set(safeYaw, this.currentPitch);
    this.backdropUniforms.uHeartMood.value = wHeart;
    this.backdropUniforms.uSnowMood.value = this.snowFactor;
    this.backdropUniforms.uGalaxyMood.value = wGalaxy;

    this.snowUniforms.uTime.value = this.elapsed;
    this.snowUniforms.uOpacity.value = this.snowFactor * 0.94;

    this.auroraUniformsA.uTime.value = this.elapsed;
    this.auroraUniformsA.uOpacity.value = this.snowFactor * 0.44;
    this.auroraUniformsB.uTime.value = this.elapsed;
    this.auroraUniformsB.uOpacity.value = this.snowFactor * 0.32;

    // 2. Smooth stage rotation & camera linkage
    const camSmooth = 1 - Math.exp(-5.5 * dt);
    this.currentYaw += (this.targetYaw - this.currentYaw) * camSmooth;
    this.currentPitch += (this.targetPitch - this.currentPitch) * camSmooth;

    if (wHeart > 0.35 || wPhoto > 0.35) {
      const desiredAngle = wPhoto > 0.35 ? 0 : Math.sin(this.elapsed * 0.78) * 0.3;
      const curMod = (((this.autoSpinAngle % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      this.autoSpinAngle = curMod + (desiredAngle - curMod) * (1 - Math.exp(-4.2 * dt));
    } else {
      const spinSpeed = 0.22 * wTree + 0.08 * wExplode + 0.2 * wGalaxy;
      this.autoSpinAngle += dt * spinSpeed;
    }

    this.stageGroup.rotation.y = this.autoSpinAngle + (wPhoto > 0.35 ? safeYaw * 0.16 : this.currentYaw);
    this.stageGroup.rotation.x = this.currentPitch * (wPhoto > 0.35 ? 0.14 : 0.44);

    const targetCamZ =
      21.8 * wTree + 22.8 * wExplode + 18.0 * wPhoto + 19.2 * wHeart + 21.4 * wGalaxy;
    this.camera.position.z += (targetCamZ - this.camera.position.z) * (1 - Math.exp(-3.0 * dt));
    this.camera.position.x = Math.sin(this.elapsed * 0.32) * 0.22 + safeYaw * 0.85;
    this.camera.position.y = 0.5 + Math.cos(this.elapsed * 0.28) * 0.14 - this.currentPitch * 1.05;
    this.camera.lookAt(0, -0.2, 0);

    // 3. Warm core light mood
    this.coreTreeLight.intensity = 38 * wTree + 52 * wHeart + 48 * wGalaxy + 18 * wExplode;
    this.coreTreeLight.color.setRGB(
      1.0,
      THREE.MathUtils.lerp(0.68, 0.32, wHeart),
      THREE.MathUtils.lerp(0.21, 0.24, wHeart)
    );

    // 4. Sculpted Bethlehem Starburst Topper & Filigree Halo
    const starTargetY =
      this.starTreeY * wTree +
      5.05 * wExplode +
      4.8 * wPhoto +
      0.5 * wHeart +
      0.45 * wGalaxy;
    this.starGroup.position.y = starTargetY + Math.sin(this.elapsed * 2.0) * 0.09;
    this.starMesh.rotation.y = this.elapsed * (0.95 + 1.3 * wGalaxy);
    this.starFiligreeRing.rotation.x = Math.sin(this.elapsed * 0.7) * 0.65 + 0.4;
    this.starFiligreeRing.rotation.y = -this.elapsed * 0.9;
    const starVisibleScale =
      1.0 * wTree +
      0.32 * wExplode +
      0.03 * wPhoto +
      0.54 * wHeart +
      1.26 * wGalaxy;
    const starScale = Math.max(0.01, starVisibleScale * (1.0 + Math.sin(this.elapsed * 2.8) * 0.04 + heartbeat * 0.18));
    this.starGroup.scale.setScalar(starScale);
    this.starFlare.material.opacity = 0.84 * Math.max(0.0, 1.0 - wPhoto * 1.15 - wExplode * 0.72);
    this.starFlare.material.rotation = Math.sin(this.elapsed * 0.5) * 0.2;

    // 5. Astrolabe / Armillary Filigree Rings (👍 Galaxy mode)
    const showAstro = wGalaxy > 0.04;
    this.astrolabeGroup.visible = showAstro;
    if (showAstro) {
      this.astrolabeRings[0].mat.opacity = wGalaxy * 0.72;
      this.astrolabeRings[0].mesh.rotation.y = this.elapsed * 0.65;
      this.astrolabeRings[0].mesh.rotation.x = 0.45 + Math.sin(this.elapsed * 0.4) * 0.35;

      this.astrolabeRings[1].mat.opacity = wGalaxy * 0.58;
      this.astrolabeRings[1].mesh.rotation.z = -this.elapsed * 0.28;

      this.astrolabeRings[2].mat.opacity = wGalaxy * 0.42;
      this.astrolabeRings[2].mesh.rotation.z = this.elapsed * 0.18;
    }

    // 6. Instanced Pavé Jewel Baubles, Faceted Crystal Pendants, and Micro-LED Fairy Lights
    const updateInstancedSet = (mesh, data, { heartShrink, galaxyScale, spinSpeed, isTwinkle }) => {
      for (let i = 0; i < data.length; i++) {
        const b = data[i];
        const hScale = 1.0 + heartbeat * 0.062;
        this.tempVec.set(
          b.treePosition.x * wTree +
            b.explodePosition.x * wExplode +
            b.photoPosition.x * wPhoto +
            b.heartPosition.x * hScale * wHeart +
            b.galaxyPosition.x * wGalaxy,
          b.treePosition.y * wTree +
            b.explodePosition.y * wExplode +
            b.photoPosition.y * wPhoto +
            b.heartPosition.y * hScale * wHeart +
            b.galaxyPosition.y * wGalaxy,
          b.treePosition.z * wTree +
            b.explodePosition.z * wExplode +
            b.photoPosition.z * wPhoto +
            b.heartPosition.z * hScale * wHeart +
            b.galaxyPosition.z * wGalaxy
        );

        if (swirl > 0.001) {
          const ang = swirl * (1.95 + (i % 7) * 0.14);
          const c = Math.cos(ang);
          const s = Math.sin(ang);
          const x = this.tempVec.x;
          const z = this.tempVec.z;
          this.tempVec.x = x * c + z * s;
          this.tempVec.z = -x * s + z * c;
        }

        const bob = (0.02 * wTree + 0.3 * wExplode + 0.08 * wGalaxy) * Math.sin(this.elapsed * 1.3 + b.phase);
        this.tempVec.y += bob;

        this.tempObj.position.copy(this.tempVec);
        this.tempObj.rotation.set(
          spinSpeed > 0 ? Math.sin(this.elapsed * 0.5 + b.phase) * 0.18 : 0,
          this.elapsed * spinSpeed + b.phase,
          0
        );
        const tw = isTwinkle ? 0.65 + 0.62 * (0.5 + 0.5 * Math.sin(this.elapsed * b.speed + b.phase)) : 1.0;
        const sc =
          b.scale *
          tw *
          (1.0 * wTree + 1.15 * wExplode + 0.85 * wPhoto + heartShrink * wHeart + galaxyScale * wGalaxy);
        this.tempObj.scale.setScalar(sc);
        this.tempObj.updateMatrix();
        mesh.setMatrixAt(i, this.tempObj.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    updateInstancedSet(this.baubleMesh, this.baubleData, {
      heartShrink: 0.45, // delicate Cartier-style pavé pearls on 3D Heart!
      galaxyScale: 0.68,
      spinSpeed: 0.45,
      isTwinkle: false,
    });
    updateInstancedSet(this.crystalMesh, this.crystalData, {
      heartShrink: 0.62,
      galaxyScale: 0.82,
      spinSpeed: 1.35,
      isTwinkle: false,
    });
    updateInstancedSet(this.bulbMesh, this.bulbData, {
      heartShrink: 0.82,
      galaxyScale: 0.88,
      spinSpeed: 0,
      isTwinkle: true,
    });

    // 7. Orange-Bordered 3D Photo Cards (Explode Constellation + OK Hero Spotlight)
    const targetReveal = this.state === 'photos' || this.state === 'explode' ? 1 : 0;
    const revealRate = targetReveal > this.photoRevealProgress ? 3.6 : 5.2;
    this.photoRevealProgress += (targetReveal - this.photoRevealProgress) * (1 - Math.exp(-revealRate * dt));

    const isExplodePhotos = this.state === 'explode';
    const targetPhotoGroupRotY = isExplodePhotos
      ? THREE.MathUtils.clamp(safeYaw * 0.24 + Math.sin(this.elapsed * 0.35) * 0.07, -0.36, 0.36)
      : 0;
    const targetPhotoGroupRotX = isExplodePhotos
      ? THREE.MathUtils.clamp(this.currentPitch * 0.14, -0.18, 0.18)
      : 0;
    this.photoGroup.rotation.y += (targetPhotoGroupRotY - this.photoGroup.rotation.y) * (1 - Math.exp(-5.0 * dt));
    this.photoGroup.rotation.x += (targetPhotoGroupRotX - this.photoGroup.rotation.x) * (1 - Math.exp(-5.0 * dt));

    const nCards = this.photoCards.length;
    const showCards = this.photoRevealProgress > 0.015;

    for (let i = 0; i < nCards; i++) {
      const card = this.photoCards[i];
      card.group.visible = showCards;
      if (!showCards) continue;

      let targetX, targetY, targetZ, targetRotY, targetScale;
      let isHero = false;
      let staggerIndex = 0;

      if (isExplodePhotos) {
        const slot = card.explodeSlot;
        targetX = slot.x + Math.sin(this.elapsed * 0.72 + card.phase) * 0.16;
        targetY = slot.y + Math.cos(this.elapsed * 0.86 + card.phase) * 0.16;
        targetZ = slot.z + Math.sin(this.elapsed * 0.6 + card.phase) * 0.22;
        targetRotY = -slot.x * 0.042 + Math.sin(this.elapsed * 0.55 + card.phase) * 0.055;
        targetScale = slot.scale;
        staggerIndex = i % 5;
      } else {
        let offset = i - this.activePhotoIndex;
        if (offset > nCards / 2) offset -= nCards;
        if (offset < -nCards / 2) offset += nCards;
        const absOff = Math.abs(offset);
        isHero = absOff === 0;
        staggerIndex = Math.min(absOff, 4);

        if (absOff === 0) {
          targetX = 0;
          targetY = 0.34 + Math.sin(this.elapsed * 1.55 + card.phase) * 0.09;
          targetZ = 6.35;
          targetRotY = safeYaw * 0.12;
          targetScale = 1.24;
        } else if (absOff === 1) {
          // Generously spaced left/right neighbors — zero collision with center card's glowing orange border!
          targetX = offset * 6.05;
          targetY = 0.18 + Math.sin(this.elapsed * 1.4 + card.phase) * 0.11;
          targetZ = 1.85;
          targetRotY = -offset * 0.36 + safeYaw * 0.07;
          targetScale = 0.82;
        } else {
          // Cleanly retract off-stage cards behind flanking wings (zero stray tiny thumbnail stamps in gaps!)
          targetX = Math.sign(offset || 1) * 9.2;
          targetY = 0.15;
          targetZ = -4.2;
          targetRotY = -Math.sign(offset || 1) * 0.45;
          targetScale = 0.001;
        }
      }

      const stagger = Math.max(
        0,
        Math.min(1, (this.photoRevealProgress - staggerIndex * 0.045) / (1 - staggerIndex * 0.045 + 0.001))
      );
      const easeOut = 1 - Math.pow(1 - stagger, 3);
      const popBoost = targetReveal === 1 ? Math.sin(stagger * Math.PI) * 0.085 : 0;

      const destX = THREE.MathUtils.lerp(card.originPos.x, targetX, easeOut);
      const destY = THREE.MathUtils.lerp(card.originPos.y, targetY, easeOut);
      const destZ = THREE.MathUtils.lerp(card.originPos.z, targetZ, easeOut);

      const cardLerp = 1 - Math.exp(-7.2 * dt);
      card.group.position.x += (destX - card.group.position.x) * cardLerp;
      card.group.position.y += (destY - card.group.position.y) * cardLerp;
      card.group.position.z += (destZ - card.group.position.z) * cardLerp;

      // Keep entry rotation strictly gentle & front-facing (never flips past ±90° to expose card back!)
      const destRotY = THREE.MathUtils.clamp(
        targetRotY + (1 - easeOut) * (i % 2 === 0 ? 0.36 : -0.36),
        -0.78,
        0.78
      );
      card.group.rotation.y += (destRotY - card.group.rotation.y) * cardLerp;
      card.group.rotation.y = THREE.MathUtils.clamp(card.group.rotation.y, -0.82, 0.82);
      card.group.rotation.x = Math.sin(this.elapsed * 1.05 + card.phase) * 0.025;
      card.group.rotation.z = Math.cos(this.elapsed * 0.9 + card.phase) * 0.018 * (isHero ? 0.35 : 1);

      const desiredScale = Math.max(0.001, targetScale * (easeOut + popBoost));
      const curScale = card.group.scale.x + (desiredScale - card.group.scale.x) * cardLerp;
      card.group.scale.setScalar(curScale);

      // Smooth balanced exposure on both Kodak film photo AND warm-parchment Polaroid frame
      const targetBright = isExplodePhotos ? 0.94 : isHero ? 1.02 : 0.72;
      card.photoUniforms.uBrightness.value += (targetBright - card.photoUniforms.uBrightness.value) * cardLerp;
      if (card.polaroidMat) {
        const paperTint = isExplodePhotos ? 0.88 : isHero ? 0.94 : 0.66;
        card.polaroidMat.color.r += (paperTint - card.polaroidMat.color.r) * cardLerp;
        card.polaroidMat.color.g += (paperTint * 0.97 - card.polaroidMat.color.g) * cardLerp;
        card.polaroidMat.color.b += (paperTint * 0.92 - card.polaroidMat.color.b) * cardLerp;
      }

      const pulse = 0.94 + 0.08 * Math.sin(this.elapsed * 2.4 + card.phase);
      const heroBoost = isHero ? 1.04 : isExplodePhotos ? 0.94 : 0.76;
      card.orangeFrameMat.color.setRGB(
        1.02 * heroBoost * pulse,
        0.155 * heroBoost * pulse,
        0.006 * heroBoost
      );
      card.outerHaloMat.opacity = (isHero ? 0.36 : isExplodePhotos ? 0.30 : 0.16) * easeOut;
    }

    // 8. Shooting Stars with Sparkling Wake Embers (✌️ Snowfall)
    if (this.state === 'snowfall' && this.elapsed >= this.nextMeteorTime) {
      this.spawnMeteor();
      this.nextMeteorTime = this.elapsed + 0.68 + Math.random() * 1.05;
    }
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.age += dt;
      if (m.age >= m.life) {
        this.scene.remove(m.line);
        m.line.geometry.dispose();
        m.line.material.dispose();
        if (m.head) {
          this.scene.remove(m.head);
          m.head.material.dispose();
        }
        this.meteors.splice(i, 1);
        continue;
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.z += m.vz * dt;
      for (let j = m.tailLen - 1; j > 0; j--) {
        m.positions[j * 3] = m.positions[(j - 1) * 3];
        m.positions[j * 3 + 1] = m.positions[(j - 1) * 3 + 1];
        m.positions[j * 3 + 2] = m.positions[(j - 1) * 3 + 2];
      }
      m.positions[0] = m.x;
      m.positions[1] = m.y;
      m.positions[2] = m.z;
      m.line.geometry.attributes.position.needsUpdate = true;
      const p = m.age / m.life;
      const alpha = Math.sin(p * Math.PI);
      m.line.material.opacity = alpha;
      if (m.head) {
        m.head.position.set(m.x, m.y, m.z);
        m.head.material.opacity = alpha;
      }
      // Shed fine golden stardust embers in the meteor's wake!
      m.sparkTimer -= dt;
      if (m.sparkTimer <= 0 && this.fireworkSparks.length < this.maxFireworkSparks - 20) {
        m.sparkTimer = 0.035;
        this.fireworkSparks.push({
          x: m.x, y: m.y, z: m.z,
          prevX: m.x, prevY: m.y, prevZ: m.z,
          vx: -m.vx * 0.05 + (Math.random() - 0.5) * 0.7,
          vy: -m.vy * 0.05 - 0.35,
          vz: (Math.random() - 0.5) * 0.5,
          r: 2.0, g: 1.55, b: 0.72,
          size: 0.16 + Math.random() * 0.14,
          age: 0, life: 0.55,
          drag: 0.95, gravity: 0.45,
          streakScale: 0.06,
          twinklePhase: Math.random() * 15,
        });
      }
    }

    // 9. Rising Firework Rockets + Velocity-Stretched Glowing Willow Streak Trails (☝️ Fireworks)
    if (this.fireworksActive && this.elapsed >= this.nextFireworkTime) {
      this.launchFirework(undefined, undefined, undefined, false);
      this.nextFireworkTime = this.elapsed + 0.65 + Math.random() * 0.62;
    }

    for (let i = this.fireworkRockets.length - 1; i >= 0; i--) {
      const r = this.fireworkRockets[i];
      r.age += dt;
      r.prevX = r.x;
      r.prevY = r.y;
      r.prevZ = r.z;
      r.vy -= 2.8 * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;

      // Leave rising gold comet sparks behind ascending rocket
      if (this.fireworkSparks.length < this.maxFireworkSparks - 30) {
        this.fireworkSparks.push({
          x: r.x, y: r.y, z: r.z,
          prevX: r.prevX, prevY: r.prevY, prevZ: r.prevZ,
          vx: (Math.random() - 0.5) * 0.65,
          vy: -1.4 + Math.random() * 0.4,
          vz: (Math.random() - 0.5) * 0.4,
          r: 2.3, g: 1.55, b: 0.55,
          size: 0.24,
          age: 0, life: 0.32,
          drag: 0.93, gravity: 1.5,
          streakScale: 0.14,
          twinklePhase: Math.random() * 12,
        });
      }

      if (r.age >= r.flightTime) {
        this.detonateFirework(r.x, r.y, r.z);
        this.fireworkRockets.splice(i, 1);
      }
    }

    let fwCount = 0;
    for (let i = this.fireworkSparks.length - 1; i >= 0; i--) {
      const s = this.fireworkSparks[i];
      s.age += dt;
      if (s.age >= s.life) {
        this.fireworkSparks.splice(i, 1);
        continue;
      }
      s.prevX = s.x;
      s.prevY = s.y;
      s.prevZ = s.z;
      const dragFrame = Math.pow(s.drag, dt * 60);
      s.vx *= dragFrame;
      s.vy = s.vy * dragFrame - s.gravity * dt;
      s.vz *= dragFrame;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;

      if (fwCount < this.maxFireworkSparks) {
        const lifeT = s.age / s.life;
        const fade = Math.pow(1 - lifeT, 1.35);
        const strobe = 0.68 + 0.32 * Math.sin(this.elapsed * 28.0 + s.twinklePhase);
        const alpha = fade * strobe;

        // Point spark head
        this.fwPositions[fwCount * 3] = s.x;
        this.fwPositions[fwCount * 3 + 1] = s.y;
        this.fwPositions[fwCount * 3 + 2] = s.z;
        this.fwColors[fwCount * 3] = s.r;
        this.fwColors[fwCount * 3 + 1] = s.g;
        this.fwColors[fwCount * 3 + 2] = s.b;
        this.fwSizes[fwCount] = s.size * (1.0 - lifeT * 0.42);
        this.fwAlphas[fwCount] = alpha;

        // Continuous silky velocity-stretched glowing willow streak segment!
        const tailX = s.x - s.vx * ((s.streakScale || 0.18) * 1.35);
        const tailY = s.y - s.vy * ((s.streakScale || 0.18) * 1.35);
        const tailZ = s.z - s.vz * ((s.streakScale || 0.18) * 1.35);
        const base6 = fwCount * 6;
        this.fwStreakPositions[base6] = s.x;
        this.fwStreakPositions[base6 + 1] = s.y;
        this.fwStreakPositions[base6 + 2] = s.z;
        this.fwStreakPositions[base6 + 3] = tailX;
        this.fwStreakPositions[base6 + 4] = tailY;
        this.fwStreakPositions[base6 + 5] = tailZ;

        // Bright head fading smoothly to warm ember tail
        this.fwStreakColors[base6] = s.r * alpha * 1.35;
        this.fwStreakColors[base6 + 1] = s.g * alpha * 1.35;
        this.fwStreakColors[base6 + 2] = s.b * alpha * 1.35;
        this.fwStreakColors[base6 + 3] = s.r * alpha * 0.2;
        this.fwStreakColors[base6 + 4] = s.g * alpha * 0.1;
        this.fwStreakColors[base6 + 5] = s.b * alpha * 0.04;

        fwCount++;
      }
    }

    this.fireworkPoints.geometry.attributes.position.needsUpdate = true;
    this.fireworkPoints.geometry.attributes.aColor.needsUpdate = true;
    this.fireworkPoints.geometry.attributes.aSize.needsUpdate = true;
    this.fireworkPoints.geometry.attributes.aAlpha.needsUpdate = true;
    this.fireworkPoints.geometry.setDrawRange(0, fwCount);

    this.fireworkStreaks.geometry.attributes.position.needsUpdate = true;
    this.fireworkStreaks.geometry.attributes.color.needsUpdate = true;
    this.fireworkStreaks.geometry.setDrawRange(0, fwCount * 2);

    // 10. Real-Time Hand Magic Trail
    const targetTrailOpacity = this.handActive ? 0.92 : 0.0;
    this.handTrailMat.uniforms.uOpacity.value +=
      (targetTrailOpacity - this.handTrailMat.uniforms.uOpacity.value) * (1 - Math.exp(-6 * dt));

    if (this.handTrailMat.uniforms.uOpacity.value > 0.01) {
      const targetWorldX = this.handNDC.x * 8.2;
      const targetWorldY = -this.handNDC.y * 4.8;
      const targetWorldZ = 4.6;
      this.smoothHandWorld.x += (targetWorldX - this.smoothHandWorld.x) * (1 - Math.exp(-14 * dt));
      this.smoothHandWorld.y += (targetWorldY - this.smoothHandWorld.y) * (1 - Math.exp(-14 * dt));
      this.smoothHandWorld.z += (targetWorldZ - this.smoothHandWorld.z) * (1 - Math.exp(-14 * dt));

      const arr = this.trailPositions;
      for (let i = arr.length / 3 - 1; i > 0; i--) {
        arr[i * 3] = arr[(i - 1) * 3] + (Math.random() - 0.5) * 0.025;
        arr[i * 3 + 1] = arr[(i - 1) * 3 + 1] + 0.012;
        arr[i * 3 + 2] = arr[(i - 1) * 3 + 2];
      }
      arr[0] = this.smoothHandWorld.x;
      arr[1] = this.smoothHandWorld.y;
      arr[2] = this.smoothHandWorld.z;
      this.handTrail.geometry.attributes.position.needsUpdate = true;
    }

    // 11. Delicate Golden Shockwave Rings
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dt;
      const p = sw.age / sw.duration;
      if (p >= 1) {
        this.scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        sw.mesh.material.dispose();
        this.shockwaves.splice(i, 1);
      } else {
        const ease = 1 - Math.pow(1 - p, 3);
        sw.mesh.scale.setScalar(0.8 + ease * 9.5);
        sw.mesh.material.opacity = (1 - p) * (1 - p) * 0.42;
      }
    }

    this.composer.render();
  };
}
