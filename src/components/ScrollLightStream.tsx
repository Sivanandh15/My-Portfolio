import { useEffect, useRef, useState, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLenisScroll } from '../hooks/useLenisScroll';

interface ScrollLightStreamProps {
  containerRef: RefObject<HTMLDivElement | null>;
}

interface DarkBand {
  top: number;
  bottom: number;
}

interface StreamBounds {
  docW: number;
  startY: number;
  endY: number;
  originX: number;
  heroPinEndY: number;
  hasDotOrigin: boolean;
  darkBands: DarkBand[];
  quietBand: DarkBand | null;
}

const STRAND_COUNT = 640;
const SEGMENTS_PER_STRAND = 96;
const TARGET_SECTION_IDS = [
  'about',
  'services',
  'work',
  'automation',
  'tools',
  'contact',
] as const;

const VERTEX_SHADER_SRC = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aSeg;    // x: segT (0..1), y: side (-1 or +1)
layout(location = 1) in vec4 aStrand; // x: strandNorm, y: seed1, z: seed2, w: seed3

uniform vec2 uViewport;       // viewW, viewH
uniform vec2 uStreamSpan;     // startY, endY in doc px
uniform vec2 uVisRangeT;      // visible tMin, tMax along stream (0..1)
uniform float uOriginX;       // horizontal anchor (Phrase 2 #B5D83D dot X)
uniform float uScrollY;
uniform float uTime;
uniform float uMasterP;
uniform float uScrollVel;
uniform float uSpeedEnergy;
uniform vec4 uPointer;        // smoothX, smoothY, vx, vy
uniform float uPointerActive;
uniform float uReducedMotion;
uniform vec4 uNodeWaves[16];  // 64 physics nodes

out float vAlpha;
out float vWorldY;
out float vScreenX;
out float vSeed1;
out float vSeed2;
out float vHotMix;
out float vSide;
out float vHoverGlow;
out float vFlowPulse;
out float vOriginMix;

float getNode(int idx) {
  int cIdx = clamp(idx, 0, 63);
  vec4 v = uNodeWaves[cIdx >> 2];
  int comp = cIdx & 3;
  return comp == 0 ? v.x : (comp == 1 ? v.y : (comp == 2 ? v.z : v.w));
}

// C1-smooth Catmull-Rom interpolation across the 64 physics nodes
float sampleNodeWave(float t) {
  float idxF = clamp(t, 0.0, 1.0) * 63.0;
  int i1 = int(floor(idxF));
  float f = fract(idxF);

  float p0 = getNode(i1 - 1);
  float p1 = getNode(i1);
  float p2 = getNode(i1 + 1);
  float p3 = getNode(i1 + 2);

  float f2 = f * f;
  float f3 = f2 * f;
  return 0.5 * (
    (2.0 * p1) +
    (-p0 + p2) * f +
    (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * f2 +
    (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * f3
  );
}

// Smooth margin cushion avoids flat wall clipping near narrow viewport edges
float softClampX(float wx, float viewW) {
  float margin = clamp(viewW * 0.015, 4.0, 12.0);
  float cushion = clamp(viewW * 0.06, 18.0, 42.0);
  float leftWall = margin + cushion;
  float rightWall = viewW - margin - cushion;
  if (wx < leftWall) {
    float over = (leftWall - wx) / cushion;
    return leftWall - cushion * (over / (1.0 + over));
  }
  if (wx > rightWall) {
    float over = (wx - rightWall) / cushion;
    return rightWall + cushion * (over / (1.0 + over));
  }
  return wx;
}

vec2 evalStreamPos(
  float t,
  float seed1,
  float seed2,
  float seed3,
  float mass,
  float vpNorm,
  float tabletMix,
  out float hoverW
) {
  float wy = mix(uStreamSpan.x, uStreamSpan.y, t);
  float sy = wy - uScrollY;
  float spanPx = max(400.0, uStreamSpan.y - uStreamSpan.x);

  float centerX = uViewport.x * 0.5;
  float safeMaxAmp = max(48.0, uViewport.x * 0.5 - mix(34.0, 68.0, tabletMix));
  float baseAmp = min(mix(uViewport.x * 0.34, min(uViewport.x * 0.38, 520.0), tabletMix), safeMaxAmp);

  float tWarp = pow(max(0.0001, clamp(t, 0.0, 1.0)), 0.86);
  float envelope = sin(tWarp * 3.14159265);

  float gaussianSpread = (seed1 + seed2 + seed3 - 1.5) * 1.4;
  float stray = seed3 > 0.9 ? (seed1 - 0.5) * 2.1 : 0.0;
  float bundleSpread = (gaussianSpread + stray) * mix(46.0, 78.0, tabletMix);

  float waveShift = (seed1 - 0.5) * 1.15;
  float freqScale = 0.88 + seed2 * 0.26;
  float ampScale = 0.82 + seed3 * 0.34;

  // Sweep smoothly from the right-side "matters." dot into the open left channel past About, then weave onward
  float openPhase = mix(2.6, 2.45, tabletMix);
  float baseFreq = mix(19.5, 14.5, tabletMix);
  float w1 = t * baseFreq * freqScale + waveShift + openPhase;
  float w2 = t * (baseFreq * 2.34) * freqScale - waveShift * 1.35 + openPhase * 0.5;
  float amp1 = baseAmp * ampScale;
  float amp2 = baseAmp * 0.14 * ampScale;

  float primaryWave = sin(w1) * amp1 * envelope;
  float secondaryRipple = cos(w2) * amp2 * envelope;

  float nodeImpulse = sampleNodeWave(t) * (0.68 + 0.6 * seed2) * envelope;
  float neckT = clamp(170.0 / spanPx, 0.015, 0.06);
  float originPinch = smoothstep(0.0, neckT, t);
  float flutter =
    sin(uTime * (1.7 + seed2 * 2.1) + t * 40.0 + seed1 * 18.0) *
    (2.0 + seed3 * 4.0) *
    (1.0 + uSpeedEnergy * 0.8) *
    (1.0 - uReducedMotion) *
    originPinch;

  float originReturnT = clamp(mix(520.0, 560.0, tabletMix) / spanPx, 0.06, 0.22);
  float originBlend = 1.0 - smoothstep(0.0, originReturnT, t);
  float streamCenterX = mix(centerX, uOriginX, originBlend);

  float neckEase = smoothstep(0.0, neckT, t);
  float spreadEnv = (0.45 + 0.55 * envelope) * (1.0 - smoothstep(0.88, 1.0, t));
  float wx = streamCenterX + primaryWave + secondaryRipple + (bundleSpread * spreadEnv + nodeImpulse * envelope) * neckEase + flutter;

  // Fan outer silk threads smoothly into horizontal wisps at the end instead of pinching into a blunt wedge
  float endPhase = smoothstep(0.87, 1.0, t);
  if (endPhase > 0.0001) {
    float isWing = 1.0 - step(0.58, seed3);
    float sideDir = seed1 >= 0.5 ? 1.0 : -1.0;
    float wingRand = fract(seed1 * 7.31 + seed2 * 3.17);
    float wingSpan = mix(65.0, 360.0, vpNorm) * (0.24 + 0.76 * wingRand);
    float flareCurve = pow(max(0.0001, endPhase), 1.35);
    wx += sideDir * wingSpan * flareCurve * isWing;
    float syEnd = uStreamSpan.y - uScrollY;
    sy = mix(sy, syEnd, flareCurve * 0.56 * isWing);
  }

  // Keep the origin anchored inside the #B5D83D dot (t = 0) even when hovering right over it
  float anchorT = clamp(160.0 / spanPx, 0.015, 0.055);
  float anchorLock = smoothstep(0.0, anchorT, t) * (1.0 - smoothstep(0.955, 1.0, t));
  hoverW = 0.0;
  if (anchorLock > 0.001 && uPointerActive > 0.005 && uReducedMotion < 0.5) {
    float dx = wx - uPointer.x;
    float dy = sy - uPointer.y;
    float hoverRadius = mix(125.0, 225.0, vpNorm);
    float r2 = (dx * dx + dy * dy) / (hoverRadius * hoverRadius);
    if (r2 < 1.0) {
      float inv = 1.0 - r2;
      // C2 bell falloff eliminates boundary creases
      float w = inv * inv * inv;
      hoverW = w * uPointerActive * anchorLock;

      // Softened parting direction avoids sharp V-cusps when dx crosses 0
      float softCore = hoverRadius * 0.28;
      float dirX = dx / sqrt(dx * dx + dy * dy * 0.22 + softCore * softCore);
      float pushAmp = mix(32.0, 64.0, vpNorm) / mass;
      float radialPush = dirX * w * pushAmp;
      float velWake = clamp(uPointer.z, -1200.0, 1200.0) * w * 0.032 / mass;
      wx += (radialPush + velWake) * uPointerActive * anchorLock;
    }
  }

  return vec2(softClampX(wx, uViewport.x), sy);
}

void main() {
  float segT = aSeg.x;
  float side = aSeg.y;
  float seed1 = aStrand.y;
  float seed2 = aStrand.z;
  float seed3 = aStrand.w;

  float mass = 0.65 + seed2 * 0.72;
  float lag = uScrollVel * (mass - 0.85) * 0.04;
  float startRamp = smoothstep(0.0, 0.05, uMasterP);
  float strandHeadT = clamp(
    uMasterP + (-lag + (seed1 - 0.5) * 0.032) * startRamp,
    0.0,
    1.04
  );

  float spanPx = max(400.0, uStreamSpan.y - uStreamSpan.x);
  float packetPx = mix(420.0, 960.0, seed3) * (1.0 + uSpeedEnergy * 0.85);
  float packetT = packetPx / spanPx;
  float strandTailT = max(0.0, strandHeadT - packetT);

  float sliceMin = max(0.0, uVisRangeT.x);
  float sliceMax = min(strandHeadT, uVisRangeT.y);

  if (uReducedMotion > 0.5) {
    strandHeadT = 1.0;
    strandTailT = 0.0;
    sliceMax = uVisRangeT.y;
  }

  if (sliceMax <= sliceMin + 0.0001 || strandHeadT <= 0.002) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    vAlpha = 0.0;
    vWorldY = 0.0;
    vScreenX = 0.0;
    vSeed1 = seed1;
    vSeed2 = seed2;
    vHotMix = 0.0;
    vSide = 0.0;
    vHoverGlow = 0.0;
    vFlowPulse = 0.0;
    vOriginMix = 0.0;
    return;
  }

  float t = mix(sliceMin, sliceMax, segT);
  float vpNorm = clamp((uViewport.x - 360.0) / 1080.0, 0.0, 1.0);
  float tabletMix = smoothstep(380.0, 1024.0, uViewport.x);

  float hoverW = 0.0;
  vec2 pos = evalStreamPos(t, seed1, seed2, seed3, mass, vpNorm, tabletMix, hoverW);

  // Symmetric 2D finite difference tracks true curved tangent along hover bends and flared ends
  float epsT = clamp(6.0 / spanPx, 0.00025, 0.004);
  float tPrev = max(0.0, t - epsT);
  float tNext = min(1.0, t + epsT);
  float dummyHover = 0.0;
  vec2 posPrev = evalStreamPos(tPrev, seed1, seed2, seed3, mass, vpNorm, tabletMix, dummyHover);
  vec2 posNext = evalStreamPos(tNext, seed1, seed2, seed3, mass, vpNorm, tabletMix, dummyHover);
  vec2 dPos = posNext - posPrev;
  float dLen = length(dPos);
  vec2 tangent = dLen > 0.0001 ? dPos / dLen : vec2(0.0, 1.0);
  vec2 normal = vec2(-tangent.y, tangent.x);

  // Taper both opacity and stroke thickness smoothly at the advancing stream head
  float headFeatherT = clamp(150.0 / spanPx, 0.012, 0.08);
  float headMask = 1.0;
  if (uReducedMotion < 0.5) {
    float tipStart = max(0.0, strandHeadT - headFeatherT);
    headMask = 1.0 - smoothstep(tipStart, strandHeadT, t);
  }

  // Emerge cleanly from the bottom rim of the #B5D83D dot with anti-aliased width and pure #B5D83D start
  float originEntry = smoothstep(0.0, 0.0004, t);
  float originWidthTaper = 0.58 + 0.42 * smoothstep(0.0, 0.025, t);
  float isWing = 1.0 - step(0.58, seed3);
  float terminalStart = mix(0.955, 0.925, isWing);
  float terminalTaper = 1.0 - smoothstep(terminalStart, 1.0, t);

  float isHeroFilament = step(0.90, seed3);
  float halfWidth = (mix(0.84, 1.56, seed2) + isHeroFilament * 0.78) * mix(0.88, 1.04, vpNorm);
  halfWidth *= originWidthTaper * (0.35 + 0.65 * headMask) * (0.30 + 0.70 * terminalTaper);
  vec2 finalScreen = pos + normal * (side * halfWidth);

  float baseAlpha = mix(0.21, 0.45, pow(max(0.0001, seed1 * seed2), 0.74)) + isHeroFilament * 0.42;
  float persistAlpha = baseAlpha * 0.54;

  float alpha = persistAlpha;
  if (uReducedMotion < 0.5 && t >= strandTailT) {
    float localT = clamp((t - strandTailT) / max(0.0001, strandHeadT - strandTailT), 0.0, 1.0);
    float headFade = 1.0 - smoothstep(0.95, 1.0, localT);
    float tailRamp = pow(max(0.0001, localT), 1.25);
    float packetAlpha = baseAlpha * tailRamp * (1.0 + uSpeedEnergy * 0.45) * (0.80 + 0.20 * headFade);
    alpha = max(persistAlpha, packetAlpha);
  } else if (uReducedMotion > 0.5) {
    alpha = baseAlpha * 0.76;
  }

  float pulseWave = 0.5 + 0.5 * sin(t * 28.0 - uTime * 2.1 * (1.0 - uReducedMotion) + seed1 * 19.0 + seed2 * 7.0);
  float flowPulse = pow(max(0.0001, pulseWave), 4.0) * (0.30 + 0.70 * isHeroFilament);
  float originColorT = clamp(190.0 / spanPx, 0.018, 0.05);
  float originMix = 1.0 - smoothstep(originColorT * 0.12, originColorT, t);

  alpha = (alpha + hoverW * (0.10 + isHeroFilament * 0.12) + flowPulse * 0.14 + originMix * 0.12) * originEntry * headMask * terminalTaper;

  float ndcX = (finalScreen.x / uViewport.x) * 2.0 - 1.0;
  float ndcY = 1.0 - (finalScreen.y / uViewport.y) * 2.0;

  gl_Position = vec4(ndcX, ndcY, 0.0, 1.0);
  vAlpha = clamp(alpha, 0.0, 0.96);
  vWorldY = pos.y + uScrollY;
  vScreenX = finalScreen.x;
  vSeed1 = seed1;
  vSeed2 = seed2;
  vHotMix = isHeroFilament;
  vSide = side;
  vHoverGlow = hoverW;
  vFlowPulse = flowPulse;
  vOriginMix = originMix;
}
`;

const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;

in float vAlpha;
in float vWorldY;
in float vScreenX;
in float vSeed1;
in float vSeed2;
in float vHotMix;
in float vSide;
in float vHoverGlow;
in float vFlowPulse;
in float vOriginMix;

uniform vec4 uDarkBands[2];
uniform vec4 uQuietBand;    // top, bottom, active, unused
uniform vec4 uAboutTextBox; // left, top, right, bottom in CSS px

out vec4 outColor;

void main() {
  float dist = abs(vSide);
  // Dual-lobe luxury silk profile: crisp inner thread spine + soft velvet halo
  float core = exp(-dist * dist * 5.6);
  float halo = exp(-dist * dist * 1.45) * 0.34;
  float profile = clamp(core + halo, 0.0, 1.0) * (1.0 - smoothstep(0.76, 1.0, dist));
  float finalAlpha = vAlpha * profile;

  // Keep bare About typography crisp and readable across both mobile and desktop
  if (uAboutTextBox.z > uAboutTextBox.x) {
    float padX = 44.0;
    float padY = 34.0;
    float mx = smoothstep(uAboutTextBox.x - padX, uAboutTextBox.x + 16.0, vScreenX) *
               (1.0 - smoothstep(uAboutTextBox.z - 16.0, uAboutTextBox.z + padX, vScreenX));
    float my = smoothstep(uAboutTextBox.y - padY, uAboutTextBox.y + 16.0, vWorldY) *
               (1.0 - smoothstep(uAboutTextBox.w - 16.0, uAboutTextBox.w + padY, vWorldY));
    finalAlpha *= 1.0 - mx * my;
  }

  // Smoothly clear the streamline across Approach (#automation) so its diagram and heading stay uncluttered
  if (uQuietBand.z > 0.5) {
    float fadeOut = 1.0 - smoothstep(uQuietBand.x - 130.0, uQuietBand.x + 50.0, vWorldY);
    float fadeIn = smoothstep(uQuietBand.y - 90.0, uQuietBand.y + 90.0, vWorldY);
    finalAlpha *= clamp(max(fadeOut, fadeIn), 0.0, 1.0);
  }

  if (finalAlpha <= 0.003) discard;

  bool onDark =
    (uDarkBands[0].z > 0.5 && vWorldY >= uDarkBands[0].x && vWorldY <= uDarkBands[0].y) ||
    (uDarkBands[1].z > 0.5 && vWorldY >= uDarkBands[1].x && vWorldY <= uDarkBands[1].y);

  vec3 color;
  if (onDark) {
    vec3 deepEmerald = vec3(0.240, 0.360, 0.125); // deep atmospheric under-thread
    vec3 darkLime = vec3(0.710, 0.847, 0.239);    // #B5D83D signature lime
    vec3 brightLime = vec3(0.855, 0.945, 0.540);  // luminous champagne-lime highlight
    vec3 darkPaper = vec3(0.949, 0.953, 0.925);   // #F2F3EC crisp ivory spine

    float lumMix = clamp(
      vSeed2 * 0.42 + vHotMix * 0.48 + core * 0.45 + vFlowPulse * 0.38 + vHoverGlow * 0.22,
      0.0,
      1.0
    );
    vec3 tier1 = mix(deepEmerald, darkLime, smoothstep(0.0, 0.48, lumMix));
    vec3 tier2 = mix(tier1, brightLime, smoothstep(0.42, 0.78, lumMix));
    color = mix(tier2, darkPaper, smoothstep(0.72, 1.0, lumMix));
    finalAlpha = min(0.94, finalAlpha * (1.18 + core * 0.32 + vFlowPulse * 0.26));
  } else {
    vec3 lightOlive = vec3(0.280, 0.415, 0.072);  // deep moss-olive fiber on #F2F3EC
    vec3 lightForest = vec3(0.130, 0.195, 0.118); // deep slate-forest mid fiber
    vec3 lightInk = vec3(0.058, 0.078, 0.068);    // rich obsidian ink

    float inkMix = clamp(
      step(0.50, vSeed1) * 0.38 + vSeed2 * 0.24 + vHotMix * 0.44 + core * 0.32 + vFlowPulse * 0.16 + vHoverGlow * 0.18,
      0.0,
      1.0
    );
    vec3 midTone = mix(lightOlive, lightForest, smoothstep(0.0, 0.56, inkMix));
    vec3 fiberInk = mix(midTone, lightInk, smoothstep(0.45, 1.0, inkMix));
    vec3 originLime = vec3(0.710, 0.847, 0.239); // Exact #B5D83D matching the Hero "matters." dot
    color = mix(fiberInk, originLime, vOriginMix);
    finalAlpha = min(0.96, finalAlpha * mix(1.42 + core * 0.28, 1.05, vOriginMix));
  }

  outColor = vec4(color, finalAlpha);
}
`;

function createRng(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

function getActiveStrandCount(viewW: number): number {
  if (viewW < 480) return 380;
  if (viewW < 960) {
    return Math.round(380 + ((viewW - 480) / (960 - 480)) * (STRAND_COUNT - 380));
  }
  return STRAND_COUNT;
}

export function ScrollLightStream({ containerRef }: ScrollLightStreamProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boundsRef = useRef<StreamBounds | null>(null);
  const { lenisRef } = useLenisScroll();

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const cv = canvasRef.current;
    if (!container || !cv) return;

    // Disable hardware MSAA since fragment shader computes sub-pixel Gaussian silk profiles
    const gl = cv.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: 'high-performance',
    });

    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    gl.deleteShader(vs);
    gl.deleteShader(fs);

    const vertsPerInstance = SEGMENTS_PER_STRAND * 6;
    const segData = new Float32Array(vertsPerInstance * 2);
    let sPtr = 0;
    for (let seg = 0; seg < SEGMENTS_PER_STRAND; seg++) {
      const t0 = seg / SEGMENTS_PER_STRAND;
      const t1 = (seg + 1) / SEGMENTS_PER_STRAND;
      segData[sPtr++] = t0; segData[sPtr++] = -1;
      segData[sPtr++] = t1; segData[sPtr++] = -1;
      segData[sPtr++] = t1; segData[sPtr++] = 1;
      segData[sPtr++] = t0; segData[sPtr++] = -1;
      segData[sPtr++] = t1; segData[sPtr++] = 1;
      segData[sPtr++] = t0; segData[sPtr++] = 1;
    }

    const instanceData = new Float32Array(STRAND_COUNT * 4);
    const rand = createRng(2026);
    let iPtr = 0;
    for (let s = 0; s < STRAND_COUNT; s++) {
      instanceData[iPtr++] = s / (STRAND_COUNT - 1);
      instanceData[iPtr++] = rand();
      instanceData[iPtr++] = rand();
      instanceData[iPtr++] = rand();
    }

    const vao = gl.createVertexArray();
    const segVbo = gl.createBuffer();
    const instVbo = gl.createBuffer();

    gl.bindVertexArray(vao);

    gl.bindBuffer(gl.ARRAY_BUFFER, segVbo);
    gl.bufferData(gl.ARRAY_BUFFER, segData, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, instVbo);
    gl.bufferData(gl.ARRAY_BUFFER, instanceData, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 16, 0);
    gl.vertexAttribDivisor(1, 1);

    gl.bindVertexArray(null);

    const uViewport = gl.getUniformLocation(program, 'uViewport');
    const uStreamSpan = gl.getUniformLocation(program, 'uStreamSpan');
    const uVisRangeT = gl.getUniformLocation(program, 'uVisRangeT');
    const uOriginX = gl.getUniformLocation(program, 'uOriginX');
    const uScrollY = gl.getUniformLocation(program, 'uScrollY');
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uMasterP = gl.getUniformLocation(program, 'uMasterP');
    const uScrollVel = gl.getUniformLocation(program, 'uScrollVel');
    const uSpeedEnergy = gl.getUniformLocation(program, 'uSpeedEnergy');
    const uPointer = gl.getUniformLocation(program, 'uPointer');
    const uPointerActive = gl.getUniformLocation(program, 'uPointerActive');
    const uReducedMotion = gl.getUniformLocation(program, 'uReducedMotion');
    const uNodeWaves = gl.getUniformLocation(program, 'uNodeWaves');
    const uDarkBands = gl.getUniformLocation(program, 'uDarkBands');
    const uQuietBand = gl.getUniformLocation(program, 'uQuietBand');
    const uAboutTextBox = gl.getUniformLocation(program, 'uAboutTextBox');

    let viewW = cv.clientWidth || document.documentElement.clientWidth || window.innerWidth;
    let viewH = cv.clientHeight || document.documentElement.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let activeStrandCount = getActiveStrandCount(viewW);
    let disposed = false;
    let measureRaf = 0;
    let hasClearedEmpty = false;

    const getScrollY = () => lenisRef.current?.scroll ?? window.scrollY;

    let masterP = 0;
    let masterVel = 0;
    let lastRawScrollY = getScrollY();
    const nodeDisp = new Float32Array(64);
    const nodeVel = new Float32Array(64);
    const nodePacked = new Float32Array(64);
    const darkPacked = new Float32Array(8);
    const quietPacked = new Float32Array(4);
    const aboutTextPacked = new Float32Array(4);

    const pointer = {
      x: -9999,
      y: -9999,
      sx: -9999,
      sy: -9999,
      vx: 0,
      vy: 0,
      inside: false,
      active: 0,
      lastMoveAt: 0,
    };

    const resizeCanvas = () => {
      // Measure layout viewport excluding scrollbar so WebGL coordinates align 1:1 with Hero canvas
      viewW = cv.clientWidth || document.documentElement.clientWidth || window.innerWidth;
      viewH = cv.clientHeight || document.documentElement.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      activeStrandCount = getActiveStrandCount(viewW);
      cv.width = Math.max(1, Math.round(viewW * dpr));
      cv.height = Math.max(1, Math.round(viewH * dpr));
      gl.viewport(0, 0, cv.width, cv.height);
    };

    const rebuildBounds = () => {
      measureRaf = 0;
      const containerRect = container.getBoundingClientRect();
      const docW = container.clientWidth;
      if (!docW) return;

      const heroEl = document.getElementById('hero');
      const heroBottom = heroEl
        ? heroEl.getBoundingClientRect().bottom - containerRect.top
        : viewH;

      const anchors: number[] = [];
      for (const id of TARGET_SECTION_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        anchors.push(el.getBoundingClientRect().top - containerRect.top + 72);
      }
      if (anchors.length === 0) return;

      const darkBands: DarkBand[] = [];
      for (const darkId of ['work', 'contact'] as const) {
        const el = document.getElementById(darkId);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        // Include the dark half of adjacent NeuralTransitionSeam dividers so color transitions align on the seam bar
        const seamPadTop = 22;
        const seamPadBottom = darkId === 'work' ? 22 : 0;
        darkBands.push({
          top: r.top - containerRect.top - seamPadTop,
          bottom: r.bottom - containerRect.top + seamPadBottom,
        });
      }

      const approachEl = document.getElementById('automation');
      let quietBand: DarkBand | null = null;
      if (approachEl) {
        const r = approachEl.getBoundingClientRect();
        quietBand = {
          top: r.top - containerRect.top,
          bottom: r.bottom - containerRect.top,
        };
      }

      const contactEl = document.getElementById('contact');
      const contactTopPad = viewW >= 640 ? 112 : 80;
      const rawOriginX = heroEl?.dataset.streamOriginX ? parseFloat(heroEl.dataset.streamOriginX) : NaN;
      const rawOriginY = heroEl?.dataset.streamOriginY ? parseFloat(heroEl.dataset.streamOriginY) : NaN;
      const rawOriginR = heroEl?.dataset.streamOriginR ? parseFloat(heroEl.dataset.streamOriginR) : 5;
      const rawStageH = heroEl?.dataset.streamStageH ? parseFloat(heroEl.dataset.streamStageH) : viewH;
      const rawPinEnd = heroEl?.dataset.heroPinEnd ? parseFloat(heroEl.dataset.heroPinEnd) : NaN;
      const stageH = Number.isFinite(rawStageH) && rawStageH > 0 ? rawStageH : viewH;
      const hasDotOrigin = Number.isFinite(rawOriginY);
      const originR = Number.isFinite(rawOriginR) ? rawOriginR : 5;
      const cvRect = cv.getBoundingClientRect();
      const pinReleaseY = Number.isFinite(rawPinEnd)
        ? rawPinEnd
        : Math.max(0, heroBottom - stageH);
      const originX = Number.isFinite(rawOriginX) ? rawOriginX - cvRect.left : viewW * 0.5;
      const startY = hasDotOrigin
        ? Math.max(120, pinReleaseY + rawOriginY + originR * 0.58)
        : Math.max(120, heroBottom - 160);
      const heroPinEndY = hasDotOrigin
        ? pinReleaseY
        : Math.max(0, startY - viewH * 0.76);
      const endY = contactEl
        ? contactEl.getBoundingClientRect().top - containerRect.top + contactTopPad
        : anchors[anchors.length - 1] + 40;
      boundsRef.current = { docW, startY, endY, originX, heroPinEndY, hasDotOrigin, darkBands, quietBand };

      darkPacked.fill(0);
      for (let i = 0; i < Math.min(2, darkBands.length); i++) {
        darkPacked[i * 4] = darkBands[i].top;
        darkPacked[i * 4 + 1] = darkBands[i].bottom;
        darkPacked[i * 4 + 2] = 1;
      }

      quietPacked.fill(0);
      if (quietBand) {
        quietPacked[0] = quietBand.top;
        quietPacked[1] = quietBand.bottom;
        quietPacked[2] = 1;
      }

      const aboutH2 = document.querySelector<HTMLElement>('#about h2');
      const aboutP = document.querySelector<HTMLElement>('#about p');
      aboutTextPacked.fill(0);
      if (aboutH2 && aboutP) {
        const h2R = aboutH2.getBoundingClientRect();
        const pR = aboutP.getBoundingClientRect();
        const left = Math.min(h2R.left, pR.left) - cvRect.left;
        const right = Math.max(h2R.right, pR.right) - cvRect.left;
        const top = h2R.top - containerRect.top;
        const bottom = pR.bottom - containerRect.top;
        if (right - left > 40 && bottom - top > 40) {
          aboutTextPacked[0] = left;
          aboutTextPacked[1] = top;
          aboutTextPacked[2] = right;
          aboutTextPacked[3] = bottom;
        }
      }
    };

    const scheduleBounds = () => {
      if (measureRaf) return;
      measureRaf = requestAnimationFrame(rebuildBounds);
    };

    const computeScrollTarget = (b: StreamBounds, scrollY: number) => {
      const trigStart = b.hasDotOrigin
        ? Math.max(0, b.heroPinEndY + 8)
        : Math.max(0, b.heroPinEndY);
      const trigEnd = Math.max(trigStart + 300, b.endY - viewH * 0.28);
      return clamp((scrollY - trigStart) / (trigEnd - trigStart));
    };

    const renderFrame = (nowMs: number, dtSec: number) => {
      const b = boundsRef.current;
      if (!b) {
        if (!hasClearedEmpty) {
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          hasClearedEmpty = true;
        }
        return;
      }

      const scrollY = getScrollY();
      const span = Math.max(400, b.endY - b.startY);
      const tMin = clamp((scrollY - 120 - b.startY) / span, 0, 1);
      const tMax = clamp((scrollY + viewH + 120 - b.startY) / span, 0, 1);

      if (!reducedMotion) {
        const heroEl = document.getElementById('hero');
        const heroComplete =
          !b.hasDotOrigin ||
          heroEl?.dataset.heroComplete === '1' ||
          scrollY > b.heroPinEndY + 140;
        const targetP = heroComplete ? computeScrollTarget(b, scrollY) : 0;
        if (!heroComplete && masterP <= 0.002) {
          masterP = 0;
          masterVel = 0;
        } else {
          const omega = 26.0;
          const zeta = 0.80;
          const acc =
            omega * omega * (targetP - masterP) - 2 * zeta * omega * masterVel;
          masterVel += acc * dtSec;
          masterP = clamp(masterP + masterVel * dtSec);
        }

        const scrollDelta = scrollY - lastRawScrollY;
        lastRawScrollY = scrollY;
        const scrollImpulse = clamp(scrollDelta / 60, -1.6, 1.6);
        const headNodeIdx = Math.round(masterP * 63);

        const pointerLerp = 1 - Math.exp(-22 * dtSec);
        if (pointer.inside) {
          pointer.sx += (pointer.x - pointer.sx) * pointerLerp;
          pointer.sy += (pointer.y - pointer.sy) * pointerLerp;
        }
        const activeRate = pointer.inside ? 16 : 7.5;
        pointer.active += ((pointer.inside ? 1 : 0) - pointer.active) * (1 - Math.exp(-activeRate * dtSec));

        const pDocT = clamp((scrollY + pointer.sy - b.startY) / span);
        const pNodeIdx = Math.round(pDocT * 63);

        for (let i = 0; i < 64; i++) {
          let extForce = 0;

          const distHead = Math.abs(i - headNodeIdx);
          if (distHead < 8) {
            extForce += scrollImpulse * (1 - distHead / 8) * 180;
          }

          if (pointer.active > 0.02) {
            const distPtr = Math.abs(i - pNodeIdx);
            if (distPtr < 7) {
              const bell = 0.5 + 0.5 * Math.cos((Math.PI * distPtr) / 7);
              extForce += clamp(pointer.vx, -1200, 1200) * bell * 0.18 * pointer.active;
            }
          }

          const left = i > 0 ? nodeDisp[i - 1] : 0;
          const right = i < 63 ? nodeDisp[i + 1] : 0;
          const tension = (left + right - 2 * nodeDisp[i]) * 180;
          const restore = -nodeDisp[i] * 85 - nodeVel[i] * 9.5;
          const nAcc = tension + restore + extForce;

          nodeVel[i] += nAcc * dtSec;
          nodeDisp[i] = clamp(nodeDisp[i] + nodeVel[i] * dtSec, -48, 48);
          nodePacked[i] = nodeDisp[i];
        }

        const velDecay = Math.exp(-10 * dtSec);
        pointer.vx *= velDecay;
        pointer.vy *= velDecay;
      } else {
        masterP = 1;
        masterVel = 0;
        nodePacked.fill(0);
      }

      if (tMax <= tMin) {
        if (!hasClearedEmpty) {
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          hasClearedEmpty = true;
        }
        return;
      }

      hasClearedEmpty = false;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const speedEnergy = clamp(Math.abs(masterVel) * 1.6, 0, 1.8);

      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.uniform2f(uViewport, viewW, viewH);
      gl.uniform2f(uStreamSpan, b.startY, b.endY);
      gl.uniform2f(uVisRangeT, tMin, tMax);
      gl.uniform1f(uOriginX, b.originX);
      gl.uniform1f(uScrollY, scrollY);
      gl.uniform1f(uTime, nowMs * 0.001);
      gl.uniform1f(uMasterP, masterP);
      gl.uniform1f(uScrollVel, masterVel);
      gl.uniform1f(uSpeedEnergy, speedEnergy);
      gl.uniform4f(uPointer, pointer.sx, pointer.sy, pointer.vx, pointer.vy);
      gl.uniform1f(uPointerActive, pointer.active);
      gl.uniform1f(uReducedMotion, reducedMotion ? 1 : 0);
      gl.uniform4fv(uNodeWaves, nodePacked);
      gl.uniform4fv(uDarkBands, darkPacked);
      gl.uniform4fv(uQuietBand, quietPacked);
      gl.uniform4fv(uAboutTextBox, aboutTextPacked);

      gl.drawArraysInstanced(gl.TRIANGLES, 0, vertsPerInstance, activeStrandCount);
      gl.bindVertexArray(null);
    };

    let lastTime = performance.now();
    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dtSec = Math.max(0.001, Math.min((now - lastTime) / 1000, 0.034));
      lastTime = now;

      if (!document.hidden) {
        renderFrame(now, dtSec);
      }
    };

    const updatePointer = (clientX: number, clientY: number) => {
      const now = performance.now();
      if (!pointer.inside) {
        pointer.x = clientX;
        pointer.y = clientY;
        pointer.sx = clientX;
        pointer.sy = clientY;
        pointer.vx = 0;
        pointer.vy = 0;
      } else {
        const dtMove = Math.max(0.004, Math.min((now - pointer.lastMoveAt) / 1000, 0.05));
        const ivx = clamp((clientX - pointer.x) / dtMove, -1800, 1800);
        const ivy = clamp((clientY - pointer.y) / dtMove, -1800, 1800);
        pointer.vx = pointer.vx * 0.45 + ivx * 0.55;
        pointer.vy = pointer.vy * 0.45 + ivy * 0.55;
        pointer.x = clientX;
        pointer.y = clientY;
      }
      pointer.inside = true;
      pointer.lastMoveAt = now;
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        pointer.inside = false;
      }
    };

    const onPointerLeave = () => {
      pointer.inside = false;
    };

    const onResize = () => {
      resizeCanvas();
      hasClearedEmpty = false;
      scheduleBounds();
      if (reducedMotion) {
        requestAnimationFrame((now) => renderFrame(now, 0.016));
      }
    };

    const onScrollReduced = () => {
      if (reducedMotion) {
        renderFrame(performance.now(), 0.016);
      }
    };

    resizeCanvas();
    rebuildBounds();

    if (boundsRef.current) {
      masterP = computeScrollTarget(boundsRef.current, getScrollY());
    }

    const ro = new ResizeObserver(scheduleBounds);
    ro.observe(container);
    ScrollTrigger.addEventListener('refresh', scheduleBounds);
    window.addEventListener('stream-origin-update', scheduleBounds);
    window.addEventListener('resize', onResize, { passive: true });
    window.visualViewport?.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('load', scheduleBounds, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerLeave, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    document.documentElement.addEventListener('mouseleave', onPointerLeave, { passive: true });
    window.addEventListener('blur', onPointerLeave, { passive: true });

    if (reducedMotion) {
      window.addEventListener('scroll', onScrollReduced, { passive: true });
      renderFrame(performance.now(), 0.016);
    } else {
      gsap.ticker.add(tick);
    }

    return () => {
      disposed = true;
      gsap.ticker.remove(tick);
      if (measureRaf) cancelAnimationFrame(measureRaf);
      gl.deleteBuffer(segVbo);
      gl.deleteBuffer(instVbo);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      ro.disconnect();
      ScrollTrigger.removeEventListener('refresh', scheduleBounds);
      window.removeEventListener('stream-origin-update', scheduleBounds);
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      window.removeEventListener('load', scheduleBounds);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerLeave);
      window.removeEventListener('pointerleave', onPointerLeave);
      document.documentElement.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
      window.removeEventListener('scroll', onScrollReduced);
    };
  }, [containerRef, lenisRef, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] h-full w-full"
    />
  );
}
