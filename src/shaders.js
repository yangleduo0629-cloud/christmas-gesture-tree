// ==================== 8. Cinematic Warm Christmas Night Backdrop Shader ====================
// Combines velvety twilight-burgundy sky, drifting golden nebula mist, subtle volumetric god-rays,
// glowing upper-left crescent moon, distant twilight pine-ridge silhouette, & tiny warm village lights.
export const BACKDROP_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const BACKDROP_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uParallax;
  uniform float uHeartMood;
  uniform float uSnowMood;
  uniform float uGalaxyMood;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = p * 2.04 + vec2(17.1, 9.2);
      amp *= 0.5;
    }
    return v;
  }

  // Smooth organic alpine mountain ridge profile (multi-octave fbm, zero jagged cartoon sawtooth!)
  float mountainRidge(float x, float scale, float seed) {
    float h = 0.0;
    h += sin(x * 2.1 + seed) * 0.032;
    h += sin(x * 4.7 - seed * 1.3) * 0.016;
    h += (fbm(vec2(x * scale + seed, seed * 0.37)) - 0.5) * 0.055;
    return h;
  }

  void main() {
    // Subtle 3D hand-tracked parallax shift on sky & distant landscape
    vec2 uv = vUv + uParallax * vec2(-0.02, 0.01);
    float y = clamp(uv.y, 0.0, 1.0);

    // 1. Linear-calibrated luxury velvet holiday night gradient (rich color, deep jewel contrast!)
    vec3 zenithBase = vec3(0.014, 0.011, 0.032);   // deep royal midnight indigo-plum
    vec3 midBase    = vec3(0.044, 0.018, 0.022);   // velvety mulled-wine burgundy
    vec3 horizBase  = vec3(0.115, 0.042, 0.016);   // warm glowing hearth amber dusk

    // Cohesive subtle atmospheric mood shifts per gesture state
    vec3 zenith = mix(zenithBase, vec3(0.036, 0.010, 0.024), uHeartMood * 0.9);
    zenith = mix(zenith, vec3(0.010, 0.020, 0.048), uSnowMood * 0.85);
    zenith = mix(zenith, vec3(0.024, 0.010, 0.054), uGalaxyMood * 0.9);

    vec3 midCol = mix(midBase, vec3(0.082, 0.018, 0.030), uHeartMood * 0.8);
    midCol = mix(midCol, vec3(0.032, 0.028, 0.052), uSnowMood * 0.65);
    midCol = mix(midCol, vec3(0.052, 0.020, 0.062), uGalaxyMood * 0.75);

    vec3 horizCol = mix(horizBase, vec3(0.13, 0.032, 0.036), uHeartMood * 0.6);

    vec3 sky = mix(horizCol, midCol, smoothstep(0.10, 0.48, y));
    sky = mix(sky, zenith, smoothstep(0.42, 0.96, y));

    // 2. Drifting velvety warm nebula clouds & silk cosmic mist
    float n1 = fbm(vec2(uv.x * 3.2 + uTime * 0.015, uv.y * 2.5 - uTime * 0.007));
    float n2 = fbm(vec2(uv.x * 6.0 - uTime * 0.011 + n1 * 0.95, uv.y * 4.0 + uTime * 0.006));
    float cloudBand = smoothstep(0.26, 0.80, n1 * 0.62 + n2 * 0.38) * smoothstep(0.06, 0.40, y) * smoothstep(0.98, 0.50, y);
    vec3 nebulaWarm = mix(vec3(0.14, 0.055, 0.028), vec3(0.19, 0.095, 0.038), n2);
    nebulaWarm = mix(nebulaWarm, vec3(0.18, 0.038, 0.072), uHeartMood * 0.7 + uGalaxyMood * 0.45);
    sky += nebulaWarm * cloudBand * 0.52;

    // 3. Soft sanctuary warmth & delicate volumetric cathedral light rays radiating behind tree
    vec2 center = vec2(0.5, 0.36);
    vec2 dCenter = (uv - center) * vec2(1.38, 1.0);
    float distC = length(dCenter);
    float halo = exp(-distC * distC * 4.2);
    sky += vec3(0.145, 0.062, 0.018) * halo * 0.55;

    float ang = atan(uv.y - 0.16, uv.x - 0.5);
    float ray1 = pow(0.5 + 0.5 * sin(ang * 9.0 + uTime * 0.16), 5.0);
    float ray2 = pow(0.5 + 0.5 * sin(ang * 15.0 - uTime * 0.12 + 1.4), 6.0);
    float rays = (ray1 * 0.6 + ray2 * 0.4) * smoothstep(0.12, 0.45, y) * smoothstep(0.95, 0.42, y) * exp(-abs(uv.x - 0.5) * 2.4);
    sky += vec3(0.18, 0.095, 0.028) * rays * 0.28;

    // 4. Dreamy pale-gold crescent moon veiled in warm twilight halo (upper-left sky)
    vec2 moonPos = vec2(0.16, 0.81);
    vec2 mUv = (uv - moonPos) * vec2(1.42, 1.0);
    float mDist = length(mUv);
    float moonHalo = exp(-mDist * mDist * 42.0) * 0.22 + exp(-mDist * mDist * 8.0) * 0.065;
    float moonDisc = smoothstep(0.031, 0.025, mDist);
    float moonCut = smoothstep(0.028, 0.022, length(mUv - vec2(0.012, 0.008)));
    float crescent = clamp(moonDisc - moonCut * 0.94, 0.0, 1.0);
    sky += vec3(0.85, 0.72, 0.48) * moonHalo;
    sky += vec3(0.92, 0.82, 0.60) * crescent * 0.52;

    // 5. Crisp twinkling winter stars high in the velvet sky
    vec2 starGrid = uv * vec2(128.0, 76.0);
    vec2 sId = floor(starGrid);
    vec2 sLocal = fract(starGrid) - 0.5;
    float sRnd = hash(sId);
    if (sRnd > 0.966 && y > 0.24) {
      float sDist = length(sLocal);
      float sTwinkle = 0.42 + 0.58 * sin(uTime * (1.8 + fract(sRnd * 31.0) * 2.8) + sRnd * 90.0);
      float starDot = exp(-sDist * sDist * 54.0) * sTwinkle * smoothstep(0.24, 0.52, y);
      vec3 starCol = mix(vec3(0.92, 0.78, 0.52), vec3(0.75, 0.82, 0.96), fract(sRnd * 17.0));
      sky += starCol * starDot * 0.55;
    }

    // 6. Smooth painterly snow-dusted alpine mountain ridges veiled in warm golden valley mist
    float farH = 0.205 + mountainRidge(uv.x, 3.6, 1.4);
    float nearH = 0.132 + mountainRidge(uv.x + uParallax.x * 0.016, 4.8, 5.1) * 0.78;

    float farMask = smoothstep(farH + 0.018, farH - 0.008, y);
    float farRim = exp(-pow((y - farH) * 52.0, 2.0)) * 0.16;
    vec3 farRidgeCol = vec3(0.028, 0.015, 0.024) + vec3(0.055, 0.024, 0.012) * exp(-abs(uv.x - 0.5) * 2.1);
    sky = mix(sky, farRidgeCol, farMask * 0.82);
    sky += vec3(0.32, 0.18, 0.08) * farRim * exp(-abs(uv.x - 0.5) * 1.4);

    // Soft glowing golden valley mist drifting gracefully between distant mountains and foreground
    float mist = exp(-pow((y - 0.145) * 15.0, 2.0)) * (0.42 + 0.58 * n2);
    sky += vec3(0.14, 0.068, 0.022) * mist * 0.55;

    float nearMask = smoothstep(nearH + 0.012, nearH - 0.006, y);
    vec3 nearRidgeCol = vec3(0.014, 0.008, 0.011);
    sky = mix(sky, nearRidgeCol, nearMask * 0.94);

    // Delicate warm village candle-lights sparkling quietly in the distant alpine valley
    if (y > 0.07 && y < 0.145) {
      vec2 vGrid = vec2(uv.x * 110.0, (y - 0.07) * 58.0);
      vec2 vId = floor(vGrid);
      vec2 vLoc = fract(vGrid) - 0.5;
      float vRnd = hash(vId + vec2(41.0, 13.0));
      if (vRnd > 0.952 && y < nearH - 0.006) {
        float glow = exp(-dot(vLoc, vLoc) * 32.0) * (0.55 + 0.45 * sin(uTime * 2.2 + vRnd * 60.0));
        sky += vec3(0.95, 0.58, 0.18) * glow * 0.45;
      }
    }

    // Gentle warm velvet framing vignette
    float vig = smoothstep(1.25, 0.32, length((vUv - 0.5) * vec2(1.25, 1.15)));
    sky *= mix(0.62, 1.0, vig);

    gl_FragColor = vec4(sky, 1.0);
  }
`;

// ==================== 9. Dreamy Out-of-Focus Warm Holiday Lens Bokeh Orbs ====================
export const BOKEH_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    p.x += sin(uTime * (0.16 + fract(aPhase) * 0.14) + aPhase * 18.0) * 1.4;
    p.y += cos(uTime * (0.14 + fract(aPhase * 1.9) * 0.12) + aPhase * 13.0) * 1.1;

    float breathe = 0.5 + 0.5 * sin(uTime * (0.65 + fract(aPhase * 2.7) * 0.85) + aPhase * 28.0);
    vColor = aColor;
    vAlpha = (0.048 + 0.068 * breathe);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uPixelRatio * (340.0 / max(1.0, -mv.z)), 12.0, 128.0);
  }
`;

export const BOKEH_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Authentic camera lens bokeh disc: soft creamy interior + gentle optical rim ring!
    float disc = smoothstep(0.5, 0.38, d);
    float rim = exp(-pow((d - 0.39) * 18.0, 2.0)) * 0.42;
    float softCore = smoothstep(0.48, 0.0, d) * 0.55;

    float intensity = (disc * 0.52 + rim + softCore * 0.45);
    gl_FragColor = vec4(vColor, clamp(intensity * vAlpha, 0.0, 0.42));
  }
`;

// ==================== 10. Unified Warm Cinema Film & Highlight-Safe Photo Shader ====================
// Unifies casual real-life snapshots with the 3D golden Christmas world via warm Kodak Portra-inspired
// color grading, lifted espresso shadows, subtle 35mm analog grain, soft lens vignette, and smooth
// highlight roll-off strictly below UnrealBloomPass threshold (0.68).
export const PHOTO_VERTEX_SHADER = /* glsl */ `
  uniform vec2 uUvRepeat;
  uniform vec2 uUvOffset;
  varying vec2 vUv;
  varying vec2 vCardUv;
  void main() {
    vCardUv = uv;
    vUv = uv * uUvRepeat + uUvOffset;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const PHOTO_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uBrightness;
  uniform float uOpacity;
  uniform float uSeed;
  varying vec2 vUv;
  varying vec2 vCardUv;

  float filmHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    vec3 c = tex.rgb;

    // 1. Filmic highlight roll-off (preserves rich midtones while smoothly taming bright whites)
    c = c / (vec3(1.0) + c * 0.72);

    // 2. Harmonize saturation gently & warm holiday split-toning (Kodak Portra warm amber look)
    float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(luma), c, 0.90);
    // Warm golden highlights + soft cozy espresso shadow lift (eliminates harsh digital black borders)
    vec3 warmLift = vec3(0.018, 0.011, 0.007) * (1.0 - smoothstep(0.0, 0.25, luma));
    vec3 goldenTone = mix(vec3(1.03, 0.97, 0.89), vec3(1.05, 0.99, 0.88), smoothstep(0.15, 0.55, luma));
    c = c * goldenTone + warmLift;

    // 3. Soft 50mm f/1.4 optical lens vignette framing the photo gently inward
    vec2 vigPos = (vCardUv - 0.5) * vec2(1.12, 1.12);
    float vig = smoothstep(0.92, 0.24, length(vigPos));
    c *= mix(0.76, 1.0, vig);

    // 4. Delicate 35mm analog film grain (stronger in midtones, whisper-soft in highlights)
    float grain = (filmHash(floor(vCardUv * 420.0) + vec2(uSeed * 19.3, uSeed * 7.1)) - 0.5);
    float midMask = 4.0 * luma * (1.0 - luma);
    c += grain * (0.014 + 0.014 * midMask);

    c *= uBrightness;
    // Hard ceiling strictly below UnrealBloomPass threshold (0.68) => zero blinding white glare!
    c = clamp(c, vec3(0.008, 0.005, 0.004), vec3(0.58));

    gl_FragColor = vec4(c, tex.a * uOpacity);
  }
`;

// ==================== 1. 36,000-Particle Ultra-Fine Micro-Stardust Morph Shaders ====================
export const PARTICLE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uTreeWeight;
  uniform float uExplodeWeight;
  uniform float uPhotoWeight;
  uniform float uHeartWeight;
  uniform float uGalaxyWeight;
  uniform float uSnowFactor;
  uniform float uSwirl;
  uniform float uBurstPulse;
  uniform float uHeartbeat;

  attribute vec3 aTreePos;
  attribute vec3 aExplodePos;
  attribute vec3 aPhotoPos;
  attribute vec3 aHeartPos;
  attribute vec3 aGalaxyPos;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aLayer; // 0: pine bough needles, 1: golden silk ribbon stream, 2: diamond outer sparkle
  attribute float aRibbonT;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vTwinkle;
  varying float vLayer;
  varying float vSparkPeak;

  vec3 rotateY(vec3 p, float angle) {
    float c = cos(angle);
    float s = sin(angle);
    return vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
  }

  void main() {
    // Plump rhythmic lub-dub heartbeat on 3D filigree heart
    vec3 heartPos = aHeartPos * (1.0 + uHeartbeat * 0.062);

    // Differential Keplerian orbital spin on Cassini-division golden galaxy rings
    float gRadius = length(aGalaxyPos.xz) + 0.5;
    float gAngle = uTime * (1.15 / sqrt(gRadius)) * uGalaxyWeight;
    vec3 galaxyPos = rotateY(aGalaxyPos, gAngle);

    vec3 pos =
      aTreePos * uTreeWeight +
      aExplodePos * uExplodeWeight +
      aPhotoPos * uPhotoWeight +
      heartPos * uHeartWeight +
      galaxyPos * uGalaxyWeight;

    // Silky helical vortex swirl during transitions
    float swirlAngle = uSwirl * (2.5 + 1.2 * sin(aPhase * 3.14 + aRibbonT * 5.0));
    pos = rotateY(pos, swirlAngle);
    pos.y += uSwirl * sin(aPhase * 6.2831) * 0.95;

    // Gentle radial shockwave impulse
    vec3 radialDir = normalize(pos + vec3(0.0001, 0.0002, 0.0001));
    pos += radialDir * uBurstPulse * (1.15 + 0.75 * sin(aPhase * 12.0));

    // Delicate micro-shimmer drift (extra tight on tree & heart so intricate silhouettes stay razor-crisp!)
    float driftAmp =
      0.022 * uTreeWeight +
      0.44 * uExplodeWeight +
      0.30 * uPhotoWeight +
      0.032 * uHeartWeight +
      0.045 * uGalaxyWeight;
    pos.x += sin(uTime * (0.72 + fract(aPhase) * 0.55) + aPhase * 19.0) * driftAmp;
    pos.y += cos(uTime * (0.62 + fract(aPhase * 1.7) * 0.45) + aPhase * 15.0) * driftAmp * 0.8;
    pos.z += sin(uTime * (0.66 + fract(aPhase * 2.3) * 0.5) + aPhase * 23.0) * driftAmp;

    // Flowing golden shimmer wave racing up the spiral tree garlands & across heart filigree
    float ribbonPulse = 0.0;
    if (aLayer > 0.5 && aLayer < 1.5) {
      float wave = sin(aRibbonT * 22.0 - uTime * 4.2 + aPhase * 6.2831);
      ribbonPulse = pow(max(0.0, 0.5 + 0.5 * wave), 6.0);
    }

    float twinkle = 0.42 + 0.58 * sin(uTime * (2.4 + fract(aPhase * 4.3) * 3.6) + aPhase * 52.0);
    float peakGlint = pow(max(0.0, sin(uTime * 4.2 + aPhase * 130.0)), 18.0);

    vec3 col = aColor;

    // Mode-specific cohesive luxury palettes
    if (uHeartWeight > 0.01) {
      // Rose-gold filigree contour + ruby-amber inner glow + diamond-champagne edge shimmer
      vec3 rubyRose = vec3(1.0, 0.24, 0.26);
      vec3 champagneRose = vec3(1.0, 0.76, 0.58);
      vec3 warmGold = vec3(1.0, 0.62, 0.22);
      vec3 heartPalette = aLayer > 0.5
        ? mix(champagneRose, vec3(1.0, 0.92, 0.82), peakGlint)
        : mix(rubyRose, warmGold, fract(aPhase * 3.7));
      col = mix(col, heartPalette, uHeartWeight * 0.82);
    }
    if (uGalaxyWeight > 0.01) {
      vec3 innerWhiteGold = vec3(1.0, 0.9, 0.64);
      vec3 amberRing = vec3(0.98, 0.58, 0.14);
      vec3 bronzeEdge = vec3(0.86, 0.34, 0.12);
      vec3 gCol = mix(innerWhiteGold, amberRing, smoothstep(1.2, 5.2, gRadius));
      gCol = mix(gCol, bronzeEdge, smoothstep(5.5, 9.2, gRadius) * 0.65);
      col = mix(col, gCol, uGalaxyWeight * 0.78);
    }
    if (uSnowFactor > 0.01) {
      col = mix(col, vec3(1.0, 0.94, 0.82), uSnowFactor * 0.24 * (0.4 + 0.6 * twinkle));
    }

    float energy = 0.54 + twinkle * 0.26 + peakGlint * (1.25 + 0.9 * uExplodeWeight);
    if (aLayer > 0.5 && aLayer < 1.5) {
      col = mix(col, vec3(1.0, 0.92, 0.68), ribbonPulse * 0.78);
      energy = 0.74 + ribbonPulse * 1.35 + peakGlint * 0.85;
    } else if (aLayer > 1.5) {
      energy = 0.64 + twinkle * 0.36 + peakGlint * 1.45;
    }

    float stateBoost =
      1.0 +
      0.52 * uExplodeWeight +
      0.18 * uPhotoWeight +
      0.20 * uHeartWeight +
      0.24 * uGalaxyWeight;
    vColor = col * energy * stateBoost;
    vTwinkle = twinkle;
    vLayer = aLayer;
    vSparkPeak = peakGlint;

    // Fine calibrated alpha so 36,000 overlapping micro-particles shimmer like gold dust without clipping white!
    float baseAlpha = aLayer < 0.5 ? 0.19 : (aLayer < 1.5 ? 0.46 : 0.38);
    float stateAlpha = baseAlpha * (
      1.0 +
      0.55 * uExplodeWeight +
      0.18 * uPhotoWeight +
      0.22 * uHeartWeight +
      0.28 * uGalaxyWeight
    );
    vAlpha = stateAlpha * (0.58 + 0.42 * twinkle + peakGlint * 0.55);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Razor-fine pinpoint scale (diamond sparkles grow crisp cross-glints only at peak twinkle)
    float sizeScale =
      1.0 +
      uExplodeWeight * 0.46 +
      uPhotoWeight * 0.20 +
      uHeartWeight * 0.14 +
      uGalaxyWeight * 0.18 +
      ribbonPulse * 0.55 +
      peakGlint * 0.95;
    float pointSize = aSize * sizeScale * uPixelRatio * (168.0 / max(1.0, -mvPosition.z));
    gl_PointSize = clamp(pointSize, 1.0, 18.0);
  }
`;

export const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vTwinkle;
  varying float vLayer;
  varying float vSparkPeak;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Ultra-sharp diamond-pinprick core + silky falloff
    float core = exp(-d * d * 48.0);
    float halo = pow(max(0.0, 1.0 - d * 2.0), 3.4);

    // Fine 4-point optical diffraction star-cross on sparkling particles
    float crossX = exp(-abs(uv.y) * 44.0) * exp(-abs(uv.x) * 8.5);
    float crossY = exp(-abs(uv.x) * 44.0) * exp(-abs(uv.y) * 8.5);
    float glintStrength = (vLayer > 0.5 ? 0.65 : 0.12) + vSparkPeak * 0.95;
    float glint = (crossX + crossY) * glintStrength * (0.3 + 0.7 * vTwinkle);

    float intensity = core * 1.18 + halo * 0.28 + glint;
    vec3 finalColor = mix(vColor, vColor * 1.38 + vec3(0.08, 0.05, 0.01), core * 0.58);

    gl_FragColor = vec4(finalColor, clamp(intensity * vAlpha, 0.0, 0.95));
  }
`;

// ==================== 2. Liquid-Gold Silk Garland Ribbon Mesh Shader ====================
export const GARLAND_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const GARLAND_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    if (uOpacity < 0.01) discard;
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - abs(dot(normalize(vNormal), viewDir)), 1.6);

    // Double traveling silk liquid-gold shimmer waves along the entire garland length
    float wave1 = pow(0.5 + 0.5 * sin(vUv.x * 28.0 - uTime * 3.4), 4.0);
    float wave2 = pow(0.5 + 0.5 * sin(vUv.x * 64.0 + uTime * 2.1), 5.0);
    float sparkle = pow(0.5 + 0.5 * sin(vUv.x * 160.0 - uTime * 6.0), 10.0);

    vec3 deepGold = vec3(0.88, 0.52, 0.10);
    vec3 brightGold = vec3(1.45, 1.12, 0.48);
    vec3 whiteGold = vec3(1.85, 1.68, 1.15);

    vec3 col = mix(deepGold, brightGold, wave1 * 0.72 + fresnel * 0.45);
    col = mix(col, whiteGold, (wave2 * 0.45 + sparkle * 0.65));

    float endFade = smoothstep(0.0, 0.05, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
    float alpha = (0.34 + 0.56 * wave1 + 0.35 * fresnel) * endFade * uOpacity;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
  }
`;

// ==================== 3. Animated Caustic Magic Starburst Floor Shader ====================
export const FLOOR_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const FLOOR_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    if (uOpacity < 0.005) discard;
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;
    float a = atan(p.y, p.x);

    // Soft warm core light pool cast by the golden Christmas tree
    float pool = exp(-r * r * 4.4) * 0.42;

    // Fine delicate golden filigree astrolabe rings with subtle rotating tick marks
    float ring1 = exp(-pow((r - 0.46) * 78.0, 2.0)) * 0.42;
    float ring2 = exp(-pow((r - 0.68) * 92.0, 2.0)) * 0.34;
    float ring3 = exp(-pow((r - 0.86) * 110.0, 2.0)) * 0.18;

    // Fine rotating clockwork / starlight dial dashes along ring2
    float ticks = pow(max(0.0, cos((a + uTime * 0.14) * 36.0)), 10.0) * exp(-pow((r - 0.68) * 32.0, 2.0)) * 0.45;
    float fineDots = pow(max(0.0, cos((a - uTime * 0.22) * 12.0)), 24.0) * exp(-pow((r - 0.46) * 26.0, 2.0)) * 0.65;

    // Shimmering caustic light rays radiating softly across the floor
    float rays1 = pow(0.5 + 0.5 * sin(a * 8.0 + uTime * 0.35 + r * 3.0), 4.0);
    float rays2 = pow(0.5 + 0.5 * sin(a * 14.0 - uTime * 0.28 - r * 5.0), 5.0);
    float caustics = (rays1 * 0.55 + rays2 * 0.45) * exp(-r * r * 3.0) * 0.26;

    // Gentle expanding golden pulse wave
    float pulseR = fract(uTime * 0.16);
    float pulseRing = exp(-pow((r - pulseR) * 36.0, 2.0)) * (1.0 - pulseR) * 0.22;

    float edgeMask = smoothstep(1.0, 0.78, r);
    float total = (pool + ring1 + ring2 + ring3 + ticks + fineDots + caustics + pulseRing) * edgeMask;

    vec3 col = mix(vec3(0.95, 0.52, 0.12), vec3(1.25, 0.96, 0.52), clamp(ring1 + fineDots + pool * 1.4, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(total * uOpacity, 0.0, 0.92));
  }
`;

// ==================== 4. Procedural Dendritic 6-Branch Crystal Snowflake Shaders ====================
export const SNOW_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uOpacity;
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  varying float vAlpha;
  varying float vAngle;
  varying float vSeed;

  void main() {
    vec3 p = position;
    float fall = mod(p.y - uTime * aSpeed + 13.0, 26.0) - 13.0;
    p.y = fall;
    // Layered winter wind turbulence
    p.x += sin(uTime * 0.68 + aPhase * 12.0 + p.y * 0.24) * 1.65 + cos(uTime * 0.32 + aPhase * 6.0) * 0.45;
    p.z += cos(uTime * 0.54 + aPhase * 9.0 + p.y * 0.18) * 1.15;

    float edgeFade = smoothstep(-13.0, -8.5, p.y) * smoothstep(13.0, 9.2, p.y);
    float shimmer = 0.62 + 0.38 * sin(uTime * 2.8 + aPhase * 34.0);
    vAlpha = edgeFade * shimmer * uOpacity;
    vAngle = uTime * (0.48 + fract(aPhase) * 0.85) * (aPhase > 0.5 ? 1.0 : -1.0) + aPhase * 6.2831;
    vSeed = fract(aPhase * 7.3);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uPixelRatio * (245.0 / max(1.0, -mv.z)), 3.0, 34.0);
  }
`;

export const SNOW_FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;
  varying float vAngle;
  varying float vSeed;

  // Signed distance to a thin line segment for crisp dendritic snowflake branches
  float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
  }

  void main() {
    if (vAlpha < 0.01) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float c = cos(vAngle);
    float s = sin(vAngle);
    vec2 p = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c);

    float r = length(p);
    if (r > 0.5) discard;

    // Fold into 6-fold hexagonal crystal symmetry (sector [-PI/6, PI/6])
    float a = atan(p.y, p.x);
    float sector = 1.04719755; // PI / 3
    a = abs(mod(a + sector * 0.5, sector) - sector * 0.5);
    vec2 q = vec2(cos(a), sin(a)) * r;

    // Main crystal spine + two pairs of delicate 60° side fern dendrites
    float dMain = sdSegment(q, vec2(0.0, 0.0), vec2(0.44, 0.0));
    float dBranch1 = sdSegment(q, vec2(0.18, 0.0), vec2(0.28, 0.13));
    float dBranch2 = sdSegment(q, vec2(0.31, 0.0), vec2(0.38, 0.095));
    // Tiny hexagonal ice plate around crystal center
    float hexPlate = abs(max(q.x * 0.866 + q.y * 0.5, q.y) - (0.095 + vSeed * 0.03));

    float dCrystal = min(min(dMain, dBranch1), min(dBranch2, hexPlate * 1.15));
    float crystal = smoothstep(0.032, 0.008, dCrystal);
    float core = exp(-r * r * 42.0) * 0.85;
    float softBokeh = pow(max(0.0, 1.0 - r * 2.0), 3.0) * 0.25;

    float shape = clamp(crystal * 0.95 + core + softBokeh, 0.0, 1.0);
    // Warm champagne-ice diamond tint harmonizing with golden tree
    vec3 col = mix(vec3(1.0, 0.88, 0.68), vec3(1.28, 1.24, 1.16), crystal * 0.7 + core * 0.5);
    gl_FragColor = vec4(col, shape * vAlpha);
  }
`;

// ==================== 5. Volumetric Striated Golden-Amber Aurora Curtain Shader ====================
export const AURORA_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPhaseOffset;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.z += sin(uv.x * 7.2 + uTime * 0.65 + uPhaseOffset) * 2.1 + cos(uv.x * 3.5 - uTime * 0.42) * 1.1;
    p.y += sin(uv.x * 4.5 + uTime * 0.48 + uPhaseOffset) * 0.85;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

export const AURORA_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uPhaseOffset;
  varying vec2 vUv;

  void main() {
    if (uOpacity < 0.005) discard;
    // Crisp luminous bottom edge fading gracefully upward into tall silky vertical light pillars
    float vertical = smoothstep(0.0, 0.22, vUv.y) * pow(smoothstep(1.0, 0.08, vUv.y), 1.45);
    float horizontal = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

    // Fine vertical aurora curtains & delicate shimmering striations
    float drift = uTime * 0.42 + uPhaseOffset;
    float fold1 = 0.5 + 0.5 * sin(vUv.x * 16.0 + drift + sin(vUv.x * 5.0 - drift * 0.7) * 1.4);
    float raysFine = 0.5 + 0.5 * sin(vUv.x * 58.0 - drift * 1.8 + sin(vUv.y * 2.5) * 0.4);
    float raysMicro = 0.5 + 0.5 * sin(vUv.x * 115.0 + drift * 2.4);
    float curtain = pow(fold1, 1.8) * (0.45 + 0.35 * pow(raysFine, 2.2) + 0.2 * pow(raysMicro, 3.0));

    vec3 deepAmber = vec3(1.0, 0.46, 0.10);
    vec3 warmGold = vec3(1.08, 0.82, 0.38);
    vec3 peachRose = vec3(0.98, 0.36, 0.34);

    vec3 col = mix(deepAmber, warmGold, smoothstep(0.08, 0.52, vUv.y));
    col = mix(col, peachRose, smoothstep(0.45, 0.92, vUv.y) * 0.65);

    // Bright bottom ribbon rim
    float bottomRim = exp(-pow((vUv.y - 0.16) * 14.0, 2.0)) * fold1 * 0.55;
    col += vec3(1.2, 0.95, 0.55) * bottomRim;

    float alpha = vertical * horizontal * (0.2 + 0.95 * curtain + bottomRim * 0.5) * uOpacity;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.72));
  }
`;

// ==================== 6. Ambient Warm Bokeh Stardust Shaders ====================
export const AMBIENT_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    p.y = mod(p.y - uTime * (0.14 + fract(aPhase) * 0.18) + 14.0, 28.0) - 14.0;
    p.x += sin(uTime * 0.32 + aPhase * 15.0) * 0.6;
    p.z += cos(uTime * 0.28 + aPhase * 11.0) * 0.6;

    float shimmer = 0.38 + 0.62 * sin(uTime * (1.3 + fract(aPhase * 2.1) * 1.6) + aPhase * 20.0);
    vColor = aColor * (0.52 + shimmer * 0.48);
    vAlpha = 0.16 + 0.30 * shimmer;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp(aSize * uPixelRatio * (145.0 / max(1.0, -mvPos.z)), 1.0, 13.0);
  }
`;

export const AMBIENT_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float glow = pow(max(0.0, 1.0 - d * 2.0), 2.6);
    gl_FragColor = vec4(vColor, glow * vAlpha);
  }
`;

// ==================== 7. Firework Spark Head Shaders ====================
export const FIREWORK_VERTEX_SHADER = /* glsl */ `
  uniform float uPixelRatio;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aAlpha;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uPixelRatio * (210.0 / max(1.0, -mv.z)), 1.2, 26.0);
  }
`;

export const FIREWORK_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha < 0.01) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float core = exp(-d * d * 36.0);
    float halo = pow(max(0.0, 1.0 - d * 2.0), 2.8);
    float crossX = exp(-abs(uv.y) * 34.0) * exp(-abs(uv.x) * 7.5);
    float crossY = exp(-abs(uv.x) * 34.0) * exp(-abs(uv.y) * 7.5);
    float intensity = core * 1.25 + halo * 0.36 + (crossX + crossY) * 0.42;
    gl_FragColor = vec4(vColor * (0.9 + core * 0.55), clamp(intensity * vAlpha, 0.0, 1.0));
  }
`;
