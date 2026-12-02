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
  heroPinEnd: number;
  /** Where the scroll-paced "drawing" of the stream lands (just inside the contact section) */
  flowEndY: number;
  /** Where the strands actually end: past the footer, below the bottom of the page */
  endY: number;
  maxScroll: number;
  darkBands: DarkBand[];
}

const STRAND_COUNT = 640;
// Segments span only the visible slice (~viewport height), so 64 keeps every bend a smooth curve (~18px chords)
const SEGMENTS_PER_STRAND = 64;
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
uniform float uScrollY;
uniform float uTime;
uniform float uMasterP;
uniform float uScrollVel;
uniform float uSpeedEnergy;
uniform vec4 uPointer;        // x, y, vx, vy
uniform float uPointerActive;
uniform float uReducedMotion;
uniform float uFlowEndT;      // stream t where the contact section begins (the footer run-out starts here)
uniform vec4 uNodeWaves[16];  // 64 physics nodes

out float vAlpha;
out float vWorldY;
out float vSeed1;
out float vSeed2;
out float vHotMix;
out float vSide;

float nodeAt(int i) {
  int k = clamp(i, 0, 63);
  vec4 v = uNodeWaves[k >> 2];
  int c = k & 3;
  return c == 0 ? v.x : (c == 1 ? v.y : (c == 2 ? v.z : v.w));
}

// Catmull-Rom through the physics nodes: a continuous curve instead of straight runs with corners at every node
float sampleNodeWave(float t) {
  float idxF = clamp(t, 0.0, 1.0) * 63.0;
  int i1 = int(floor(idxF));
  float f = idxF - float(i1);
  float p0 = nodeAt(i1 - 1);
  float p1 = nodeAt(i1);
  float p2 = nodeAt(i1 + 1);
  float p3 = nodeAt(i1 + 2);
  float f2 = f * f;
  return 0.5 * (
    2.0 * p1 +
    (p2 - p0) * f +
    (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * f2 +
    (3.0 * p1 - p0 - 3.0 * p2 + p3) * f2 * f
  );
}

void main() {
  float segT = aSeg.x;
  float side = aSeg.y;
  float seed1 = aStrand.y;
  float seed2 = aStrand.z;
  float seed3 = aStrand.w;

  float isMobile = uViewport.x < 640.0 ? 1.0 : 0.0;
  float headSpread = smoothstep(0.0, 0.03, uMasterP);
  float mass = 0.65 + seed2 * 0.72;
  float lag = uScrollVel * (mass - 0.85) * 0.04 * headSpread;
  float strandHeadT = clamp(uMasterP - lag + (seed1 - 0.5) * 0.032 * headSpread, 0.0, 1.04);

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

  if ((isMobile > 0.5 && aStrand.x > 0.56) || (uReducedMotion < 0.5 && uMasterP <= 0.0005) || sliceMax <= sliceMin + 0.0001 || strandHeadT <= 0.002) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    vAlpha = 0.0;
    vWorldY = 0.0;
    vSeed1 = seed1;
    vSeed2 = seed2;
    vHotMix = 0.0;
    vSide = 0.0;
    return;
  }

  float t = mix(sliceMin, sliceMax, segT);
  float wy = mix(uStreamSpan.x, uStreamSpan.y, t);
  float sy = wy - uScrollY;

  float centerX = uViewport.x * 0.5;
  float baseAmp = min(uViewport.x * 0.37, 460.0);

  float tWarp = pow(clamp(t, 0.0, 1.0), 0.86);
  float envArg = tWarp * 3.14159265;
  float envelope = sin(envArg);
  float dEnvDt = cos(envArg) * 3.14159265 * 0.86 * pow(max(0.02, t), -0.14);

  float gaussianSpread = (seed1 + seed2 + seed3 - 1.5) * 1.4;
  float stray = seed3 > 0.9 ? (seed1 - 0.5) * 2.1 : 0.0;
  float bundleSpread = (gaussianSpread + stray) * mix(74.0, 44.0, isMobile);
  float spreadEnv = mix(0.42, 1.0, envelope);

  float waveShift = (seed1 - 0.5) * 1.15;
  float freqScale = 0.88 + seed2 * 0.26;
  float ampScale = 0.82 + seed3 * 0.34;

  float w1 = t * 16.336 * freqScale + waveShift;
  float w2 = t * 36.442 * freqScale - waveShift * 1.35;
  float s1 = sin(w1);
  float c1 = cos(w1);
  float s2 = sin(w2);
  float c2 = cos(w2);

  float amp1 = baseAmp * ampScale;
  float amp2 = baseAmp * 0.14 * ampScale;
  float primaryWave = s1 * amp1 * envelope;
  float secondaryRipple = c2 * amp2 * envelope;

  // Analytical screen-space derivative dx/dt for single-eval normal calculation
  float dWaveDt =
    (c1 * 16.336 * freqScale * amp1 - s2 * 36.442 * freqScale * amp2) * envelope +
    (s1 * amp1 + c2 * amp2 + bundleSpread * 0.58) * dEnvDt;

  float nodeImpulse = sampleNodeWave(t) * (0.7 + 0.6 * seed2) * envelope;
  float flutter =
    sin(uTime * (1.7 + seed2 * 2.1) + t * 40.0 + seed1 * 18.0) *
    (2.0 + seed3 * 4.0) *
    (1.0 + uSpeedEnergy * 0.8) *
    (1.0 - uReducedMotion);

  float wx = centerX + primaryWave + secondaryRipple + bundleSpread * spreadEnv + nodeImpulse + flutter;
  float slopeX = dWaveDt; // d(screen x)/dt, so the ribbon's width follows the bent strand

  if (uPointerActive > 0.01 && uReducedMotion < 0.5) {
    // Fibres part around the cursor like hair around a fingertip: a smooth Gaussian "lens" that widens the gap
    // near the pointer and fades out along the strand. Its slope never drops below -1, so neighbouring fibres
    // are pushed apart without folding over each other into a kinked diamond.
    float sigmaX = mix(78.0, 54.0, isMobile);
    float sigmaY = sigmaX * 1.65;           // disturbance travels further along the fibre than across it
    float peakPush = mix(40.0, 26.0, isMobile) * inversesqrt(mass);
    float lens = (peakPush / (sigmaX * 0.6065)) * uPointerActive;

    float dx = wx - uPointer.x;
    float dy = sy - uPointer.y;
    float ux = dx / sigmaX;
    float uy = dy / sigmaY;
    float gx = exp(-0.5 * ux * ux);
    float gy = exp(-0.5 * uy * uy);
    float g = gx * gy;

    float push = lens * dx * g;
    // A gentle sideways drag in the direction the cursor is sweeping
    float drag = clamp(uPointer.z, -900.0, 900.0) * 0.022 * g * uPointerActive;
    wx += push + drag;

    // Chain rule for the new slope: d(push)/dt = dPush/ddx * dx/dt + dPush/ddy * dy/dt (dy/dt = spanPx)
    float dPushDdx = lens * g * (1.0 - ux * ux);
    float dPushDdy = -lens * dx * g * uy / sigmaY;
    float dDragDdx = -drag * ux / sigmaX;
    float dDragDdy = -drag * uy / sigmaY;
    slopeX += (dPushDdx + dDragDdx) * dWaveDt + (dPushDdy + dDragDdy) * spanPx;
  }

  wx = clamp(wx, 4.0, uViewport.x - 4.0);

  vec2 tangent = normalize(vec2(slopeX, spanPx));
  vec2 normal = vec2(-tangent.y, tangent.x);

  float isHeroFilament = step(0.92, seed3);
  float halfWidth = (mix(1.05, 1.85, seed2) + isHeroFilament * 0.75) * mix(1.0, 0.78, isMobile);
  vec2 finalScreen = vec2(wx, sy) + normal * (side * halfWidth);

  float baseAlpha = (mix(0.13, 0.31, seed1 * seed2) + isHeroFilament * 0.45) * mix(1.0, 0.76, isMobile);
  float persistAlpha = baseAlpha * 0.25;

  float alpha = persistAlpha;
  if (uReducedMotion < 0.5 && t >= strandTailT) {
    float localT = clamp((t - strandTailT) / max(0.0001, strandHeadT - strandTailT), 0.0, 1.0);
    float headFade = smoothstep(1.0, 0.96, localT);
    float tailRamp = pow(localT, 1.35);
    float packetAlpha = baseAlpha * tailRamp * (1.0 + uSpeedEnergy * 0.45) * (0.78 + 0.22 * headFade);
    alpha = max(persistAlpha, packetAlpha);
  }

  // Fade filaments in smoothly at the start instead of a blunt horizontal cutoff
  float entrySpanT = clamp(260.0 / spanPx, 0.015, 0.085);
  float strandEntryStart = seed1 * entrySpanT * 0.45;
  float entryFade = smoothstep(strandEntryStart, strandEntryStart + entrySpanT, t);
  alpha *= entryFade;

  if (isMobile > 0.5) {
    // On mobile, fade filaments out smoothly before the footer so contact links stay unobstructed
    float exitSpanT = clamp(240.0 / spanPx, 0.015, 0.085);
    float strandExitEnd = 1.0 - seed2 * exitSpanT * 0.45;
    float exitFade = 1.0 - smoothstep(strandExitEnd - exitSpanT, strandExitEnd, t);
    alpha *= exitFade;
  } else {
    // Past the contact section the head has already run off the page, so keep that last stretch lit:
    // the strands read as flowing on through the footer rather than fading to a ghost
    float footerGlow = smoothstep(uFlowEndT - 0.05, uFlowEndT + 0.03, t);
    alpha = max(alpha, baseAlpha * 0.8 * footerGlow);
  }

  float ndcX = (finalScreen.x / uViewport.x) * 2.0 - 1.0;
  float ndcY = 1.0 - (finalScreen.y / uViewport.y) * 2.0;

  gl_Position = vec4(ndcX, ndcY, 0.0, 1.0);
  vAlpha = clamp(alpha, 0.0, 0.92);
  vWorldY = wy;
  vSeed1 = seed1;
  vSeed2 = seed2;
  vHotMix = isHeroFilament;
  vSide = side;
}
`;

const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;

in float vAlpha;
in float vWorldY;
in float vSeed1;
in float vSeed2;
in float vHotMix;
in float vSide;

uniform vec4 uDarkBands[3];

out vec4 outColor;

void main() {
  float dist = abs(vSide);
  float edgeAA = 1.0 - smoothstep(0.18, 1.0, dist);
  float coreBoost = 1.0 - smoothstep(0.0, 0.5, dist);
  float finalAlpha = vAlpha * edgeAA;
  if (finalAlpha <= 0.003) discard;

  bool onDark =
    (uDarkBands[0].z > 0.5 && vWorldY >= uDarkBands[0].x && vWorldY <= uDarkBands[0].y) ||
    (uDarkBands[1].z > 0.5 && vWorldY >= uDarkBands[1].x && vWorldY <= uDarkBands[1].y) ||
    (uDarkBands[2].z > 0.5 && vWorldY >= uDarkBands[2].x && vWorldY <= uDarkBands[2].y);

  vec3 paper = vec3(0.976, 0.969, 0.949);      // #F9F7F2
  vec3 sage = vec3(0.235, 0.333, 0.306);       // #3C554E
  vec3 forest = vec3(0.047, 0.169, 0.133);     // #0C2B22
  vec3 darkAccent = mix(sage, paper, 0.45);    // sage-tinted cream, readable on #0C2B22 / #000000
  vec3 darkPaper = paper;
  vec3 lightAccent = sage;                     // sage fiber on #F9F7F2
  vec3 lightInk = forest;                      // forest contrast fiber on #F9F7F2

  vec3 color;
  if (onDark) {
    float whiteMix = vHotMix * 0.72 + step(0.84, vSeed2) * 0.26 + coreBoost * 0.14;
    color = mix(darkAccent, darkPaper, clamp(whiteMix, 0.0, 1.0));
  } else {
    float inkMix = step(0.78, vSeed1) * 0.52 + vHotMix * 0.35;
    color = mix(lightAccent, lightInk, clamp(inkMix, 0.0, 1.0));
    finalAlpha = min(0.95, finalAlpha * 1.1);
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

    // Disable hardware MSAA since fragment shader already computes sub-pixel SDF edge AA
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
    const uFlowEndT = gl.getUniformLocation(program, 'uFlowEndT');

    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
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
    const darkPacked = new Float32Array(12);

    const pointer = {
      x: -9999,
      y: -9999,
      // Eased copy of the pointer that the fibres actually follow, so the parting glides instead of jumping
      sx: -9999,
      sy: -9999,
      vx: 0,
      vy: 0,
      inside: false,
      active: 0,
      lastMoveAt: 0,
    };

    const resizeCanvas = () => {
      viewW = cv.clientWidth || window.innerWidth;
      viewH = cv.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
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
      const heroStageEl =
        heroEl?.querySelector('.pin-spacer > *') ?? heroEl?.firstElementChild;
      const heroStageH = heroStageEl
        ? heroStageEl.getBoundingClientRect().height
        : viewH;
      const heroPinEnd = Math.max(0, heroBottom - heroStageH);

      const aboutEl = document.getElementById('about');
      const aboutTop = aboutEl
        ? aboutEl.getBoundingClientRect().top - containerRect.top
        : heroBottom;

      const anchors: number[] = [];
      for (const id of TARGET_SECTION_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        anchors.push(el.getBoundingClientRect().top - containerRect.top + 72);
      }
      if (anchors.length === 0) return;

      const darkBands: DarkBand[] = [];
      for (const darkId of ['hero', 'work', 'contact'] as const) {
        const el = document.getElementById(darkId);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        darkBands.push({
          top: r.top - containerRect.top,
          bottom: r.bottom - containerRect.top,
        });
      }

      const contactEl = document.getElementById('contact');
      const contactTop = contactEl
        ? contactEl.getBoundingClientRect().top - containerRect.top
        : containerRect.height;

      const isMobileLayout = viewW < 640;
      const startY = Math.max(120, aboutTop - 48);
      const docBottom = containerRect.height;
      // On mobile alone, end the stream cleanly before the footer so its links remain unobstructed
      const flowEndY = isMobileLayout
        ? Math.max(startY + 400, contactTop - 20)
        : anchors[anchors.length - 1] + 100;
      // On desktop, carry strands through the footer and off the bottom of the page
      const endY = isMobileLayout
        ? flowEndY
        : Math.max(flowEndY + 400, docBottom + viewH * 1.1);
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      boundsRef.current = { docW, startY, heroPinEnd, flowEndY, endY, maxScroll, darkBands };

      darkPacked.fill(0);
      for (let i = 0; i < Math.min(3, darkBands.length); i++) {
        darkPacked[i * 4] = darkBands[i].top;
        darkPacked[i * 4 + 1] = darkBands[i].bottom;
        darkPacked[i * 4 + 2] = 1;
      }
    };

    const scheduleBounds = () => {
      if (measureRaf) return;
      measureRaf = requestAnimationFrame(rebuildBounds);
    };

    // Two-stage pacing: through the sections the head draws on just ahead of the reader (as before);
    // over the last stretch of scroll it runs on through the footer and out past the bottom of the page
    const computeScrollTarget = (b: StreamBounds, scrollY: number) => {
      const span = Math.max(400, b.endY - b.startY);
      const trigStart = Math.max(b.heroPinEnd, b.startY - viewH * 0.8);
      const kneeScroll = Math.max(
        trigStart + 300,
        Math.min(b.flowEndY - viewH * 0.28, b.maxScroll - 160)
      );
      const kneeT = clamp((b.flowEndY - b.startY) / span);
      if (scrollY <= kneeScroll) {
        return clamp((scrollY - trigStart) / (kneeScroll - trigStart)) * kneeT;
      }
      const tailScroll = Math.max(kneeScroll + 1, b.maxScroll);
      return kneeT + (1 - kneeT) * clamp((scrollY - kneeScroll) / (tailScroll - kneeScroll));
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
        const targetP = computeScrollTarget(b, scrollY);
        const omega = 22.0;
        const zeta = 0.78;
        const acc =
          omega * omega * (targetP - masterP) - 2 * zeta * omega * masterVel;
        masterVel += acc * dtSec;
        masterP = clamp(masterP + masterVel * dtSec);

        const scrollDelta = scrollY - lastRawScrollY;
        lastRawScrollY = scrollY;
        const scrollImpulse = clamp(scrollDelta / 60, -1.6, 1.6);
        const headNodeIdx = Math.round(masterP * 63);

        pointer.active += ((pointer.inside ? 1 : 0) - pointer.active) * (1 - Math.exp(-6 * dtSec));
        // Snap while the effect is faded out (no sweep across the screen on re-entry), otherwise ease toward the cursor
        const follow = pointer.active < 0.04 ? 1 : 1 - Math.exp(-14 * dtSec);
        pointer.sx += (pointer.x - pointer.sx) * follow;
        pointer.sy += (pointer.y - pointer.sy) * follow;
        const pDocT = clamp((scrollY + pointer.y - b.startY) / span);
        const pNodeIdx = Math.round(pDocT * 63);

        for (let i = 0; i < 64; i++) {
          let extForce = 0;

          const distHead = Math.abs(i - headNodeIdx);
          if (distHead < 8) {
            extForce += scrollImpulse * (1 - distHead / 8) * 180;
          }

          if (pointer.active > 0.02) {
            const distPtr = Math.abs(i - pNodeIdx);
            if (distPtr < 6) {
              extForce += clamp(pointer.vx, -900, 900) * (1 - distPtr / 6) * 0.14 * pointer.active;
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

        const velDecay = Math.exp(-12 * dtSec);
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
      gl.uniform1f(uFlowEndT, clamp((b.flowEndY - b.startY) / span));

      gl.drawArraysInstanced(gl.TRIANGLES, 0, vertsPerInstance, STRAND_COUNT);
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

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      const dtMove = Math.max(0.004, Math.min((now - pointer.lastMoveAt) / 1000, 0.05));
      if (pointer.inside && pointer.lastMoveAt > 0) {
        const ivx = (e.clientX - pointer.x) / dtMove;
        const ivy = (e.clientY - pointer.y) / dtMove;
        pointer.vx = pointer.vx * 0.35 + ivx * 0.65;
        pointer.vy = pointer.vy * 0.35 + ivy * 0.65;
      }
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.inside = true;
      pointer.lastMoveAt = now;
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      pointer.vx = 0;
      pointer.vy = 0;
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

    const ro = new ResizeObserver(() => {
      if (cv.clientWidth !== viewW || cv.clientHeight !== viewH) {
        resizeCanvas();
        hasClearedEmpty = false;
      }
      scheduleBounds();
    });
    ro.observe(container);
    ro.observe(cv);
    ScrollTrigger.addEventListener('refresh', scheduleBounds);
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });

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
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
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
