import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { PORTFOLIO_PROFILE } from '../data/portfolioData';
import {
  gsap,
  ScrollTrigger,
  SplitText,
  EASE,
  isAtPageTop,
  markIntroChromeReady,
} from '../lib/motion';
import { HeroGlassBackground } from './HeroGlassBackground';
import { RotatingText } from './RotatingText';

// Tunable constants for interactive name physics + round particle sphere -> letter-by-letter text morph
const PHRASE_ONE_LINES = ['Autonomous AI', 'built to scale.'];
const PHRASE_TWO_LINES = ['Zero friction,', 'pure leverage.'];
const PHRASE_ONE_KEYWORDS = new Set(['scale']);
const PHRASE_TWO_KEYWORDS = new Set(['leverage']);
const FONT_FAMILY = '"Geist", system-ui, -apple-system, sans-serif';
// The hero sits on dark reeded glass, so particles and type are cream; full stops wear the brand green
const INK_COLOR = '#F9F7F2';
const ACCENT_COLOR = '#3C554E';
// Highlighted keywords use mineral sage-silver (#B8C8C0 — blended from #3C554E + #F9F7F2) during particle flight
const KEYWORD_COLOR = '#B8C8C0';
// The "Sivanandh." full stop grows into the cream sphere, so its colour blends across this many sprite steps
const SPHERE_TINT_STEPS = 16;

function mixHex(from: string, to: string, t: number): string {
  const a = parseInt(from.slice(1), 16);
  const b = parseInt(to.slice(1), 16);
  const ch = (shift: number) => {
    const ca = (a >> shift) & 255;
    const cb = (b >> shift) & 255;
    return Math.round(ca + (cb - ca) * t);
  };
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
}
const TAU = Math.PI * 2;
const GOLDEN_ANGLE = 2.399963229728653;

// Timeline boundaries (global scroll progress 0 -> 1)
const STAGE = {
  NAME_FADE_END: 0.12,    // 0.00 -> 0.12: "Sivanandh" particles disperse on curl wind
  GROW_END: 0.21,         // 0.00 -> 0.21: Full stop expands as a 3D round particle sphere to center
  P1_START: 0.21,         // 0.21 -> 0.58: Particles peel from the round sphere letter-by-letter into Phrase 1
  P1_END: 0.58,
  P1_HOLD_END: 0.62,      // 0.58 -> 0.62: Hold crisp Phrase 1
  GATHER_START: 0.62,     // 0.62 -> 0.71: Phrase 1 dissolves into a round spinning sphere
  GATHER_END: 0.71,
  P2_START: 0.70,         // 0.70 -> 0.95: Particles peel from the round sphere letter-by-letter into Phrase 2
  P2_END: 0.95,
};

// Load intro (normalised 0 -> 1 over the stream phase): the full stop pops in first, then
// particles stream out of it into "Sivanandh", letters nearest the dot leaving first.
const INTRO = {
  DELAY_SPAN: 0.36,      // stagger from the dot to the first letter
  JITTER: 0.08,          // per-particle launch jitter
  FLIGHT: 0.46,          // flight time of one particle
  GLYPH_FADE_START: 0.9, // crossfade dotted particles into the crisp glyphs
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function createRng(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleCurlField(x: number, y: number, timeSec: number): [number, number] {
  const s = 0.015;
  const px = x * s;
  const py = y * s;
  const t = timeSec * 1.6;
  const dPsiDy =
    -Math.sin(px + t) * Math.sin(py - t * 0.8) -
    0.7 * Math.cos(px * 1.9 - py * 1.4 + t * 1.2);
  const dPsiDx =
    Math.cos(px + t) * Math.cos(py - t * 0.8) +
    0.95 * Math.cos(px * 1.9 - py * 1.4 + t * 1.2);
  return [dPsiDy, -dPsiDx];
}

interface SampledName {
  pts: Float32Array;
  count: number;
  dotRadius: number;
  sampleStep: number;
  fontSize: number;
  letterSpacing: string;
  leftX: number;
  baselineY: number;
  boxLeft: number;
  boxTop: number;
  boxW: number;
  boxH: number;
  staticCanvas: HTMLCanvasElement;
  maskCanvas: HTMLCanvasElement;
  maskCtx: CanvasRenderingContext2D | null;
}

interface LetterMeta {
  letterIndex: number;
  char: string;
  isAccentDot: boolean;
  isKeyword: boolean;
  x: number;
  y: number;
  dotX?: number;
  dotY?: number;
  dotR?: number;
  startNorm: number;
  endNorm: number;
}

interface SampledPhrase {
  pts: Float32Array;
  letterIdx: Uint16Array;
  isAccent: Uint8Array;
  isKeyword: Uint8Array;
  letters: LetterMeta[];
  totalLetters: number;
  count: number;
  font: string;
  fontSize: number;
  sampleStep: number;
}

function setCanvasLetterSpacing(
  ctx: CanvasRenderingContext2D,
  letterSpacing: string
) {
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
      letterSpacing === 'normal' ? '0px' : letterSpacing;
  }
}

function sampleNameParticles(
  W: number,
  H: number,
  dpr: number,
  text: string,
  fontSize: number,
  letterSpacing: string,
  leftX: number,
  baselineY: number
): SampledName {
  const oc = document.createElement('canvas');
  oc.width = Math.max(1, Math.floor(W));
  oc.height = Math.max(1, Math.floor(H));
  const o = oc.getContext('2d', { willReadFrequently: true });

  const staticCanvas = document.createElement('canvas');
  const maskCanvas = document.createElement('canvas');

  if (!o) {
    return {
      pts: new Float32Array(0),
      count: 0,
      dotRadius: 1.5,
      sampleStep: 2,
      fontSize,
      letterSpacing,
      leftX,
      baselineY,
      boxLeft: 0,
      boxTop: 0,
      boxW: 1,
      boxH: 1,
      staticCanvas,
      maskCanvas,
      maskCtx: null,
    };
  }

  o.font = `700 ${fontSize}px ${FONT_FAMILY}`;
  setCanvasLetterSpacing(o, letterSpacing);
  o.textBaseline = 'alphabetic';
  o.textAlign = 'left';
  o.fillStyle = '#000';
  o.fillText(text, leftX, baselineY);

  const textW = o.measureText(text).width;
  const minX = Math.max(0, Math.floor(leftX - 8));
  const maxX = Math.min(W - 1, Math.ceil(leftX + textW + 10));
  const minY = Math.max(0, Math.floor(baselineY - fontSize * 0.98));
  const maxY = Math.min(H - 1, Math.ceil(baselineY + fontSize * 0.28));

  const boxLeft = minX;
  const boxTop = minY;
  const boxW = Math.max(1, maxX - minX);
  const boxH = Math.max(1, maxY - minY);

  staticCanvas.width = Math.round(boxW * dpr);
  staticCanvas.height = Math.round(boxH * dpr);
  const sCtx = staticCanvas.getContext('2d');
  if (sCtx) {
    sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sCtx.font = `700 ${fontSize}px ${FONT_FAMILY}`;
    setCanvasLetterSpacing(sCtx, letterSpacing);
    sCtx.textBaseline = 'alphabetic';
    sCtx.textAlign = 'left';
    sCtx.fillStyle = INK_COLOR;
    sCtx.fillText(text, leftX - boxLeft, baselineY - boxTop);
  }

  maskCanvas.width = staticCanvas.width;
  maskCanvas.height = staticCanvas.height;
  const maskCtx = maskCanvas.getContext('2d');
  if (maskCtx) {
    maskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const sampleStep = fontSize >= 96 ? 3 : 2;
  const dotRadius = sampleStep >= 3 ? 1.85 : 1.3;
  const rawX: number[] = [];
  const rawY: number[] = [];

  if (maxX > minX && maxY > minY) {
    const img = o.getImageData(minX, minY, boxW, boxH).data;
    for (let py = minY; py < maxY; py += sampleStep) {
      for (let px = minX; px < maxX; px += sampleStep) {
        const idx = ((py - minY) * boxW + (px - minX)) * 4 + 3;
        if (img[idx] > 105) {
          rawX.push(px);
          rawY.push(py);
        }
      }
    }
  }

  const count = rawX.length;
  const pts = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    pts[i * 2] = rawX[i];
    pts[i * 2 + 1] = rawY[i];
  }

  return {
    pts,
    count,
    dotRadius,
    sampleStep,
    fontSize,
    letterSpacing,
    leftX,
    baselineY,
    boxLeft,
    boxTop,
    boxW,
    boxH,
    staticCanvas,
    maskCanvas,
    maskCtx,
  };
}

function samplePhraseLetters(
  W: number,
  H: number,
  lines: string[],
  keywords: ReadonlySet<string>
): SampledPhrase {
  const oc = document.createElement('canvas');
  oc.width = Math.max(1, Math.floor(W));
  oc.height = Math.max(1, Math.floor(H));
  const o = oc.getContext('2d', { willReadFrequently: true });

  const fallback: SampledPhrase = {
    pts: new Float32Array(0),
    letterIdx: new Uint16Array(0),
    isAccent: new Uint8Array(0),
    isKeyword: new Uint8Array(0),
    letters: [],
    totalLetters: 0,
    count: 0,
    font: `700 48px ${FONT_FAMILY}`,
    fontSize: 48,
    sampleStep: 2,
  };

  if (!o) return fallback;

  o.font = `700 100px ${FONT_FAMILY}`;
  const maxLineW = Math.max(...lines.map((l) => o.measureText(l).width), 1);
  const fs = clamp(Math.min((100 * W * 0.84) / maxLineW, H * 0.2), 28, 128);
  const font = `700 ${fs}px ${FONT_FAMILY}`;
  const lineY = (i: number) => H / 2 + (i - (lines.length - 1) / 2) * fs * 1.08;

  o.font = font;
  o.textBaseline = 'middle';
  o.textAlign = 'left';

  const totalLetters = lines.reduce(
    (acc, line) => acc + line.replace(/\s+/g, '').length,
    0
  );

  const rawX: number[] = [];
  const rawY: number[] = [];
  const rawLetterIdx: number[] = [];
  const rawAccent: number[] = [];
  const rawKeyword: number[] = [];
  const lettersMeta: LetterMeta[] = [];

  const sampleStep = fs >= 96 ? 3 : 2;
  let globalLetterIdx = 0;

  // Normalized timing within phrase [0..1]: each letter flies & completes sequentially
  const letterFlightNorm = totalLetters > 1 ? 0.22 : 0.9;
  const letterStaggerSpan = 1 - letterFlightNorm;

  lines.forEach((line, li) => {
    const totalLineW = o.measureText(line).width;
    const lineStartX = W / 2 - totalLineW / 2;
    const cy = lineY(li);
    const chars = Array.from(line);
    const charIsKeyword = new Uint8Array(chars.length);
    const wordRegex = /[A-Za-z0-9-]+/g;
    let match: RegExpExecArray | null;
    while ((match = wordRegex.exec(line)) !== null) {
      if (keywords.has(match[0].toLowerCase())) {
        for (let idx = match.index; idx < match.index + match[0].length; idx++) {
          charIsKeyword[idx] = 1;
        }
      }
    }

    chars.forEach((ch, ci) => {
      if (/\s/.test(ch)) return;

      const charW = o.measureText(ch).width;
      const prefixToEndW = o.measureText(chars.slice(0, ci + 1).join('')).width;
      const charX = lineStartX + (prefixToEndW - charW);
      const isAccentDot =
        li === lines.length - 1 && ci === chars.length - 1 && ch === '.';
      const isKeyword = !isAccentDot && charIsKeyword[ci] === 1;

      const startNorm =
        totalLetters > 1
          ? (globalLetterIdx / (totalLetters - 1)) * letterStaggerSpan
          : 0;
      const endNorm = startNorm + letterFlightNorm;

      o.clearRect(0, 0, W, H);
      o.fillStyle = '#000';
      o.fillText(ch, charX, cy);

      const minX = Math.max(0, Math.floor(charX - 4));
      const maxX = Math.min(W - 1, Math.ceil(charX + charW + 4));
      const minY = Math.max(0, Math.floor(cy - fs * 0.72));
      const maxY = Math.min(H - 1, Math.ceil(cy + fs * 0.72));

      let dotX: number | undefined;
      let dotY: number | undefined;
      let dotR: number | undefined;

      if (isAccentDot && maxX > minX && maxY > minY) {
        const glyphImg = o.getImageData(minX, minY, maxX - minX, maxY - minY).data;
        const wSpan = maxX - minX;
        let bMinX = maxX;
        let bMaxX = minX;
        let bMinY = maxY;
        let bMaxY = minY;
        for (let py = minY; py < maxY; py++) {
          for (let px = minX; px < maxX; px++) {
            const idx = ((py - minY) * wSpan + (px - minX)) * 4 + 3;
            if (glyphImg[idx] > 100) {
              if (px < bMinX) bMinX = px;
              if (px > bMaxX) bMaxX = px;
              if (py < bMinY) bMinY = py;
              if (py > bMaxY) bMaxY = py;
            }
          }
        }
        if (bMaxX >= bMinX && bMaxY >= bMinY) {
          dotX = (bMinX + bMaxX + 1) / 2;
          dotY = (bMinY + bMaxY + 1) / 2;
          dotR = Math.max(2, Math.max(bMaxX - bMinX + 1, bMaxY - bMinY + 1) * 0.54);
          o.clearRect(0, 0, W, H);
          o.beginPath();
          o.arc(dotX, dotY, dotR, 0, TAU);
          o.fill();
        }
      }

      lettersMeta.push({
        letterIndex: globalLetterIdx,
        char: ch,
        isAccentDot,
        isKeyword,
        x: charX,
        y: cy,
        dotX,
        dotY,
        dotR,
        startNorm,
        endNorm,
      });

      if (maxX > minX && maxY > minY) {
        const img = o.getImageData(minX, minY, maxX - minX, maxY - minY).data;
        const wSpan = maxX - minX;

        for (let py = minY; py < maxY; py += sampleStep) {
          for (let px = minX; px < maxX; px += sampleStep) {
            const idx = ((py - minY) * wSpan + (px - minX)) * 4 + 3;
            if (img[idx] > 100) {
              rawX.push(px);
              rawY.push(py);
              rawLetterIdx.push(globalLetterIdx);
              rawAccent.push(isAccentDot ? 1 : 0);
              rawKeyword.push(isKeyword ? 1 : 0);
            }
          }
        }
      }

      globalLetterIdx += 1;
    });
  });

  const count = rawX.length;
  const pts = new Float32Array(count * 2);
  const letterIdx = new Uint16Array(count);
  const isAccent = new Uint8Array(count);
  const isKeyword = new Uint8Array(count);

  for (let i = 0; i < count; i++) {
    pts[i * 2] = rawX[i];
    pts[i * 2 + 1] = rawY[i];
    letterIdx[i] = rawLetterIdx[i];
    isAccent[i] = rawAccent[i];
    isKeyword[i] = rawKeyword[i];
  }

  return {
    pts,
    letterIdx,
    isAccent,
    isKeyword,
    letters: lettersMeta,
    totalLetters,
    count,
    font,
    fontSize: fs,
    sampleStep,
  };
}

const SPRITE_SIZE = 32;
const SPRITE_RADIUS = 13;
const SPRITE_DRAW_SCALE = SPRITE_SIZE / (SPRITE_RADIUS * 2);

function createDotSprite(color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = SPRITE_SIZE;
  c.height = SPRITE_SIZE;
  const sCtx = c.getContext('2d');
  if (sCtx) {
    sCtx.fillStyle = color;
    sCtx.beginPath();
    sCtx.arc(SPRITE_SIZE / 2, SPRITE_SIZE / 2, SPRITE_RADIUS, 0, TAU);
    sCtx.fill();
  }
  return c;
}

interface ParticleSystem {
  W: number;
  H: number;
  cx: number;
  cy: number;
  r0: number;
  R1: number;
  N: number;
  landedR1: number;
  landedR2: number;
  nameSample: SampledName;
  nameN: number;
  nameR: number;
  nx: Float32Array;
  ny: Float32Array;
  nox: Float32Array;
  noy: Float32Array;
  nvx: Float32Array;
  nvy: Float32Array;
  nmass: Float32Array;
  nsd: Float32Array;
  anyNameMoving: boolean;
  // 3D Fibonacci particle sphere unit vectors + direct word targets
  ux: Float32Array;
  uy: Float32Array;
  uz: Float32Array;
  t1x: Float32Array;
  t1y: Float32Array;
  w1: Uint16Array;
  j1: Float32Array;
  a1: Uint8Array;
  k1: Uint8Array;
  t2x: Float32Array;
  t2y: Float32Array;
  w2: Uint16Array;
  j2: Float32Array;
  a2: Uint8Array;
  k2: Uint8Array;
  arc: Float32Array;
  sd: Float32Array;
  phrase1: SampledPhrase;
  phrase2: SampledPhrase;
  p1Crisp: Float32Array;
  p2Crisp: Float32Array;
  bx: Float32Array[];
  by: Float32Array[];
  br: Float32Array[];
}

export function HeroDotMorph() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const h1Ref = useRef<HTMLHeadingElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const rotatorRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const heroProgressRef = useRef(0);
  const [heroUiActive, setHeroUiActive] = useState(() =>
    typeof window !== 'undefined' ? !isAtPageTop() : true
  );
  const lastUiActiveRef = useRef(heroUiActive);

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

  useLayoutEffect(() => {
    if (reducedMotion) return;

    const section = sectionRef.current;
    const stage = stageRef.current;
    const h1 = h1Ref.current;
    const dot = dotRef.current;
    const cv = canvasRef.current;
    if (!section || !stage || !h1 || !dot || !cv) return;

    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const inkSprite = createDotSprite(INK_COLOR);
    const accentSprite = createDotSprite(ACCENT_COLOR);
    const keywordSprite = createDotSprite(KEYWORD_COLOR);
    const sphereSprites = Array.from({ length: SPHERE_TINT_STEPS + 1 }, (_, k) =>
      createDotSprite(mixHex(ACCENT_COLOR, INK_COLOR, k / SPHERE_TINT_STEPS))
    );

    let sys: ParticleSystem | null = null;
    let cur = 0;
    let tgt = 0;
    let tickerActive = false;
    let lastTime = performance.now();
    let disposed = false;
    let stageRectLeft = 0;
    let stageRectTop = 0;

    // Intro choreography state, tweened by GSAP and read by apply() every frame.
    // dot: full-stop scale, t: name stream progress, ui: subtitle/hint visibility.
    const playIntro = isAtPageTop();
    const intro = playIntro ? { dot: 0, t: 0, ui: 0 } : { dot: 1, t: 1, ui: 1 };
    let introRunning = playIntro;
    let introTl: gsap.core.Timeline | null = null;
    let introStartTimer: number | null = null;
    let subtitleSplit: SplitText | null = null;

    // If the visitor starts scrolling mid-intro, fast-forward it so the sphere story isn't held up
    const hurryIntro = () => {
      if (!introRunning || !introTl) return;
      if (introTl.paused()) introTl.play();
      introTl.timeScale(3);
    };

    const syncStageRect = () => {
      const r = stage.getBoundingClientRect();
      stageRectLeft = r.left;
      stageRectTop = r.top;
    };

    const pointer = {
      x: -9999,
      y: -9999,
      vx: 0,
      vy: 0,
      lastMoveAt: 0,
      inside: false,
    };

    const buildSystem = () => {
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (!W || !H) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const stageRect = stage.getBoundingClientRect();
      stageRectLeft = stageRect.left;
      stageRectTop = stageRect.top;
      const h1Rect = h1.getBoundingClientRect();
      const dotRect = dot.getBoundingClientRect();
      const h1Style = getComputedStyle(h1);
      const h1Fs = parseFloat(h1Style.fontSize) || 72;
      const h1Tracking = h1Style.letterSpacing || '-0.045em';

      const cx = dotRect.left - stageRect.left + dotRect.width / 2;
      const cy = dotRect.top - stageRect.top + dotRect.height / 2;
      const r0 = Math.max(3, dotRect.width / 2);
      const R1 = Math.min(W, H) * 0.24;

      const nameLeft = h1Rect.left - stageRect.left;
      const nameBaselineY = dotRect.bottom - stageRect.top;
      const nameSample = sampleNameParticles(
        W,
        H,
        dpr,
        PORTFOLIO_PROFILE.name,
        h1Fs,
        h1Tracking,
        nameLeft,
        nameBaselineY
      );

      const nameRand = createRng(42);
      const nameN = nameSample.count;
      const nx = new Float32Array(nameN);
      const ny = new Float32Array(nameN);
      const nox = new Float32Array(nameN);
      const noy = new Float32Array(nameN);
      const nvx = new Float32Array(nameN);
      const nvy = new Float32Array(nameN);
      const nmass = new Float32Array(nameN);
      const nsd = new Float32Array(nameN);
      for (let i = 0; i < nameN; i++) {
        nx[i] = nameSample.pts[i * 2];
        ny[i] = nameSample.pts[i * 2 + 1];
        const r = nameRand();
        nsd[i] = r;
        nmass[i] = 0.78 + r * 0.48;
      }

      const phrase1 = samplePhraseLetters(W, H, PHRASE_ONE_LINES, PHRASE_ONE_KEYWORDS);
      const phrase2 = samplePhraseLetters(W, H, PHRASE_TWO_LINES, PHRASE_TWO_KEYWORDS);

      const maxSampled = Math.max(phrase1.count, phrase2.count);
      const N = Math.round(clamp(Math.max(W * 2.8, maxSampled), 2400, 4800));

      const landedR1 = phrase1.sampleStep >= 3 ? 2.15 : 1.55;
      const landedR2 = phrase2.sampleStep >= 3 ? 2.15 : 1.55;

      const rand = createRng(17);
      const makeIndices = (m: number) => {
        const arr = Array.from({ length: m }, (_, i) => i);
        for (let i = 0; i < m; i++) {
          const j = i + Math.floor(rand() * (m - i));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
      };

      const idx1 = phrase1.count > 0 ? makeIndices(phrase1.count) : [];
      const idx2 = phrase2.count > 0 ? makeIndices(phrase2.count) : [];

      const ux = new Float32Array(N);
      const uy = new Float32Array(N);
      const uz = new Float32Array(N);

      const t1x = new Float32Array(N);
      const t1y = new Float32Array(N);
      const w1 = new Uint16Array(N);
      const j1 = new Float32Array(N);
      const a1 = new Uint8Array(N);
      const k1 = new Uint8Array(N);

      const t2x = new Float32Array(N);
      const t2y = new Float32Array(N);
      const w2 = new Uint16Array(N);
      const j2 = new Float32Array(N);
      const a2 = new Uint8Array(N);
      const k2 = new Uint8Array(N);

      const arc = new Float32Array(N);
      const sd = new Float32Array(N);

      for (let i = 0; i < N; i++) {
        // 3D Fibonacci sphere coordinates (strictly round, never stretched oval)
        const yNorm = 1 - (2 * (i + 0.5)) / N;
        const ringR = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
        const theta = i * GOLDEN_ANGLE;

        ux[i] = Math.cos(theta) * ringR;
        uy[i] = yNorm;
        uz[i] = Math.sin(theta) * ringR;

        if (phrase1.count > 0) {
          const k1Idx = idx1[i % phrase1.count];
          const jitter = i < phrase1.count ? 0 : 0.7;
          t1x[i] = phrase1.pts[k1Idx * 2] + (rand() - 0.5) * jitter;
          t1y[i] = phrase1.pts[k1Idx * 2 + 1] + (rand() - 0.5) * jitter;
          w1[i] = phrase1.letterIdx[k1Idx];
          j1[i] = rand();
          a1[i] = phrase1.isAccent[k1Idx];
          k1[i] = phrase1.isKeyword[k1Idx];
        } else {
          t1x[i] = W / 2;
          t1y[i] = H / 2;
        }

        if (phrase2.count > 0) {
          const k2Idx = idx2[i % phrase2.count];
          const jitter = i < phrase2.count ? 0 : 0.7;
          t2x[i] = phrase2.pts[k2Idx * 2] + (rand() - 0.5) * jitter;
          t2y[i] = phrase2.pts[k2Idx * 2 + 1] + (rand() - 0.5) * jitter;
          w2[i] = phrase2.letterIdx[k2Idx];
          j2[i] = rand();
          a2[i] = phrase2.isAccent[k2Idx];
          k2[i] = phrase2.isKeyword[k2Idx];
        } else {
          t2x[i] = W / 2;
          t2y[i] = H / 2;
        }

        arc[i] = (rand() - 0.5) * 42;
        sd[i] = rand();
      }

      sys = {
        W,
        H,
        cx,
        cy,
        r0,
        R1,
        N,
        landedR1,
        landedR2,
        nameSample,
        nameN,
        nameR: nameSample.dotRadius,
        nx,
        ny,
        nox,
        noy,
        nvx,
        nvy,
        nmass,
        nsd,
        anyNameMoving: false,
        ux,
        uy,
        uz,
        t1x,
        t1y,
        w1,
        j1,
        a1,
        k1,
        t2x,
        t2y,
        w2,
        j2,
        a2,
        k2,
        arc,
        sd,
        phrase1,
        phrase2,
        p1Crisp: new Float32Array(phrase1.letters.length),
        p2Crisp: new Float32Array(phrase2.letters.length),
        bx: [new Float32Array(N), new Float32Array(N), new Float32Array(N), new Float32Array(N), new Float32Array(N), new Float32Array(N)],
        by: [new Float32Array(N), new Float32Array(N), new Float32Array(N), new Float32Array(N), new Float32Array(N), new Float32Array(N)],
        br: [new Float32Array(N), new Float32Array(N), new Float32Array(N), new Float32Array(N), new Float32Array(N), new Float32Array(N)],
      };
    };

    const stepNameHoverPhysics = (
      p: number,
      dtSec: number,
      nowMs: number
    ): boolean => {
      if (!sys) return false;
      // The intro draws the name analytically; pointer physics resumes once it has landed
      if (p >= STAGE.NAME_FADE_END || intro.t < 1) {
        sys.anyNameMoving = false;
        return false;
      }

      const { nameN, nx, ny, nox, noy, nvx, nvy, nmass, nsd } = sys;
      const timeSec = nowMs * 0.001;
      const pointerActive = pointer.inside && nowMs - pointer.lastMoveAt < 380;

      const repelRadius = sys.W < 640 ? 88 : 124;
      const repelRadiusSq = repelRadius * repelRadius;

      const omega = 5.6;
      const omegaSq = omega * omega;
      const zeta = 0.88;
      const twoZetaOmega = 2 * zeta * omega;

      const subSteps = dtSec > 0.011 ? 2 : 1;
      const h = dtSec / subSteps;

      const pSpeed = Math.hypot(pointer.vx, pointer.vy);
      const pBoost = 1 + clamp(pSpeed / 950, 0, 1.4);

      let moving = false;
      let hitAny = false;

      for (let s = 0; s < subSteps; s++) {
        const isLastSub = s === subSteps - 1;
        for (let i = 0; i < nameN; i++) {
          const mass = nmass[i];
          const invMass = 1 / mass;

          let fx = 0;
          let fy = 0;

          if (pointerActive) {
            const px = nx[i] + nox[i];
            const py = ny[i] + noy[i];
            const dx = px - pointer.x;
            const dy = py - pointer.y;
            const distSq = dx * dx + dy * dy;

            if (distSq < repelRadiusSq && distSq > 0.25) {
              hitAny = true;
              const dist = Math.sqrt(distSq);
              const q = 1 - dist / repelRadius;
              const w = q * q * (3 - 2 * q);
              const uxDir = dx / dist;
              const uyDir = dy / dist;

              const radialMag = w * 4600 * pBoost;
              fx += uxDir * radialMag;
              fy += uyDir * radialMag;

              const torque = (pointer.vx * dy - pointer.vy * dx) / (dist + 18);
              const swirlMag = w * torque * 2.1;
              fx += -uyDir * swirlMag;
              fy += uxDir * swirlMag;

              fx += pointer.vx * w * 3.8;
              fy += pointer.vy * w * 3.8;
            }
          }

          const ox = nox[i];
          const oy = noy[i];
          const dispSq = ox * ox + oy * oy;
          if (dispSq > 1) {
            const [cxFlow, cyFlow] = sampleCurlField(
              nx[i] + ox,
              ny[i] + oy,
              timeSec + nsd[i] * 0.6
            );
            const flowWeight = clamp(Math.sqrt(dispSq) / 22, 0, 1) * 520;
            fx += cxFlow * flowWeight;
            fy += cyFlow * flowWeight;
          }

          const ax = (-omegaSq * ox - twoZetaOmega * nvx[i]) * invMass + fx * invMass;
          const ay = (-omegaSq * oy - twoZetaOmega * nvy[i]) * invMass + fy * invMass;

          const nextVx = nvx[i] + ax * h;
          const nextVy = nvy[i] + ay * h;
          const nextOx = ox + nextVx * h;
          const nextOy = oy + nextVy * h;

          nvx[i] = nextVx;
          nvy[i] = nextVy;
          nox[i] = nextOx;
          noy[i] = nextOy;

          if (isLastSub) {
            const finalDispSq = nextOx * nextOx + nextOy * nextOy;
            const finalVelSq = nextVx * nextVx + nextVy * nextVy;
            if (finalDispSq > 0.04 || finalVelSq > 1.5) {
              moving = true;
            } else {
              nox[i] = 0;
              noy[i] = 0;
              nvx[i] = 0;
              nvy[i] = 0;
            }
          }
        }
      }

      const velDecay = Math.exp(-14 * dtSec);
      pointer.vx *= velDecay;
      pointer.vy *= velDecay;

      sys.anyNameMoving = moving;
      return moving || hitAny;
    };

    // Draw completed letters as crisp solid typography as soon as their particles land
    const drawCrispPhrase = (phrase: SampledPhrase, crispAlphas: Float32Array) => {
      if (phrase.letters.length === 0) return;
      ctx.save();
      ctx.font = phrase.font;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let li = 0; li < phrase.letters.length; li++) {
        const alpha = crispAlphas[li];
        if (alpha <= 0.005) continue;
        const letter = phrase.letters[li];
        ctx.globalAlpha = alpha;
        if (
          letter.isAccentDot &&
          letter.dotX !== undefined &&
          letter.dotY !== undefined &&
          letter.dotR !== undefined
        ) {
          ctx.fillStyle = ACCENT_COLOR;
          ctx.beginPath();
          ctx.arc(letter.dotX, letter.dotY, letter.dotR, 0, TAU);
          ctx.fill();
        } else if (letter.isKeyword) {
          // Hollow frosted cream-outline typography matching the site's dark reeded glass palette
          ctx.fillStyle = 'rgba(184, 200, 192, 0.1)';
          ctx.fillText(letter.char, letter.x, letter.y);
          ctx.lineJoin = 'round';
          ctx.lineWidth = Math.max(1.4, phrase.fontSize * 0.022);
          ctx.strokeStyle = INK_COLOR;
          ctx.strokeText(letter.char, letter.x, letter.y);
        } else {
          ctx.fillStyle = INK_COLOR;
          ctx.fillText(letter.char, letter.x, letter.y);
        }
      }
      ctx.restore();
    };

    const apply = (p: number, nowMs: number) => {
      if (!sys) return;
      const {
        W,
        H,
        cx,
        cy,
        r0,
        R1,
        N,
        landedR1,
        landedR2,
        nameSample,
        nameN,
        nameR,
        nx,
        ny,
        nox,
        noy,
        nvx,
        nvy,
        nsd,
        anyNameMoving,
        ux,
        uy,
        uz,
        t1x,
        t1y,
        w1,
        j1,
        a1,
        k1,
        t2x,
        t2y,
        w2,
        j2,
        a2,
        k2,
        arc,
        sd,
        phrase1,
        phrase2,
        p1Crisp,
        p2Crisp,
      } = sys;

      ctx.clearRect(0, 0, W, H);
      heroProgressRef.current = p;

      if (subtitleRef.current) {
        subtitleRef.current.style.opacity = String(1 - clamp(p / 0.1));
      }
      if (rotatorRef.current) {
        const rotOpacity = (1 - clamp(p / 0.1)) * intro.ui;
        rotatorRef.current.style.opacity = String(rotOpacity);
        rotatorRef.current.style.transform = `translateY(${(1 - intro.ui) * 14}px)`;
        rotatorRef.current.style.pointerEvents = rotOpacity > 0.25 ? 'auto' : 'none';
        const nextActive = rotOpacity > 0.35;
        if (nextActive !== lastUiActiveRef.current) {
          lastUiActiveRef.current = nextActive;
          setHeroUiActive(nextActive);
        }
      }
      if (hintRef.current) {
        hintRef.current.style.opacity = String(0.65 * (1 - clamp(p * 10)) * intro.ui);
      }
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${clamp(p)})`;
      }

      // Stage 0: "Sivanandh" interactive hover typography
      if (p < STAGE.NAME_FADE_END && nameN > 0) {
        const nameScrollT = clamp(p / STAGE.NAME_FADE_END);
        const nameAlpha = 1 - easeOutCubic(nameScrollT);
        const scrollDrift = easeOutCubic(nameScrollT);
        const isScrollingName = p > 0.005;

        if (intro.t < 1) {
          // Load intro: particles stream out of the full stop and arc into their letters
          const it = intro.t;
          const timeSec = nowMs * 0.001;
          const spanW = Math.max(1, cx - nameSample.boxLeft);
          const glyphFade = isScrollingName
            ? 0
            : clamp((it - INTRO.GLYPH_FADE_START) / (1 - INTRO.GLYPH_FADE_START));

          ctx.save();
          ctx.globalAlpha = nameAlpha * (1 - glyphFade);
          for (let i = 0; i < nameN; i++) {
            const hx = nx[i];
            const hy = ny[i];
            const delay = clamp((cx - hx) / spanW) * INTRO.DELAY_SPAN + nsd[i] * INTRO.JITTER;
            const local = clamp((it - delay) / INTRO.FLIGHT);
            if (local <= 0) continue; // still inside the dot

            const e = 1 - Math.pow(1 - local, 4);
            const air = Math.sin(local * Math.PI);
            const [fx, fy] = sampleCurlField(hx, hy, timeSec + nsd[i]);
            let x = cx + (hx - cx) * e + fx * air * 14;
            let y = cy + (hy - cy) * e - air * (18 + nsd[i] * 46) + fy * air * 10;

            if (scrollDrift > 0) {
              x += ((nsd[i] - 0.5) * 48 + fx * 26) * scrollDrift;
              y += (-42 - nsd[i] * 54 + fy * 20) * scrollDrift;
            }

            const half = nameR * (0.5 + 0.5 * Math.min(1, local * 1.8)) * SPRITE_DRAW_SCALE;
            ctx.drawImage(inkSprite, x - half, y - half, half * 2, half * 2);
          }
          ctx.restore();

          if (glyphFade > 0) {
            ctx.save();
            ctx.globalAlpha = nameAlpha * glyphFade;
            ctx.drawImage(
              nameSample.staticCanvas,
              0,
              0,
              nameSample.staticCanvas.width,
              nameSample.staticCanvas.height,
              nameSample.boxLeft,
              nameSample.boxTop,
              nameSample.boxW,
              nameSample.boxH
            );
            ctx.restore();
          }
        } else if (!isScrollingName && !anyNameMoving) {
          ctx.save();
          ctx.globalAlpha = nameAlpha;
          ctx.drawImage(
            nameSample.staticCanvas,
            0,
            0,
            nameSample.staticCanvas.width,
            nameSample.staticCanvas.height,
            nameSample.boxLeft,
            nameSample.boxTop,
            nameSample.boxW,
            nameSample.boxH
          );
          ctx.restore();
        } else if (!isScrollingName && anyNameMoving && nameSample.maskCtx) {
          const mCtx = nameSample.maskCtx;
          const { boxLeft, boxTop, boxW, boxH } = nameSample;
          const keepR = nameSample.sampleStep >= 3 ? 4.65 : 3.15;
          const eraseR = nameSample.sampleStep >= 3 ? 2.85 : 2.15;

          // Only preserve static typography around stationary particles so
          // anti-aliased glyph edges never linger as an outline when scattered.
          mCtx.globalCompositeOperation = 'source-over';
          mCtx.clearRect(0, 0, boxW + 2, boxH + 2);
          mCtx.fillStyle = '#000';
          mCtx.beginPath();
          let hasStationary = false;
          for (let i = 0; i < nameN; i++) {
            const dSq = nox[i] * nox[i] + noy[i] * noy[i];
            if (dSq <= 0.55) {
              hasStationary = true;
              const lx = nx[i] - boxLeft;
              const ly = ny[i] - boxTop;
              mCtx.moveTo(lx + keepR, ly);
              mCtx.arc(lx, ly, keepR, 0, TAU);
            }
          }

          ctx.save();
          ctx.globalAlpha = nameAlpha;

          if (hasStationary) {
            mCtx.fill();
            mCtx.globalCompositeOperation = 'source-in';
            mCtx.drawImage(
              nameSample.staticCanvas,
              0,
              0,
              nameSample.staticCanvas.width,
              nameSample.staticCanvas.height,
              0,
              0,
              boxW,
              boxH
            );

            mCtx.globalCompositeOperation = 'destination-out';
            mCtx.beginPath();
            for (let i = 0; i < nameN; i++) {
              const dSq = nox[i] * nox[i] + noy[i] * noy[i];
              if (dSq > 0.55) {
                const lx = nx[i] - boxLeft;
                const ly = ny[i] - boxTop;
                mCtx.moveTo(lx + eraseR, ly);
                mCtx.arc(lx, ly, eraseR, 0, TAU);
              }
            }
            mCtx.fill();

            ctx.drawImage(
              nameSample.maskCanvas,
              0,
              0,
              nameSample.maskCanvas.width,
              nameSample.maskCanvas.height,
              boxLeft,
              boxTop,
              boxW,
              boxH
            );
          }

          for (let i = 0; i < nameN; i++) {
            const ox = nox[i];
            const oy = noy[i];
            const dSq = ox * ox + oy * oy;
            if (dSq > 0.16) {
              const speed = Math.hypot(nvx[i], nvy[i]);
              const r = nameR * (0.94 + clamp(speed / 720, 0, 0.45));
              const half = r * SPRITE_DRAW_SCALE;
              const size = half * 2;
              ctx.drawImage(inkSprite, nx[i] + ox - half, ny[i] + oy - half, size, size);
            }
          }
          ctx.restore();
        } else {
          const timeSec = nowMs * 0.001;
          const half = nameR * SPRITE_DRAW_SCALE;
          const size = half * 2;
          ctx.save();
          ctx.globalAlpha = nameAlpha;
          for (let i = 0; i < nameN; i++) {
            const [cxFlow, cyFlow] = sampleCurlField(nx[i], ny[i], timeSec);
            const liftX =
              ((nsd[i] - 0.5) * 48 + cxFlow * 26) * scrollDrift;
            const liftY =
              (-42 - nsd[i] * 54 + cyFlow * 20) * scrollDrift;
            const px = nx[i] + nox[i] + liftX;
            const py = ny[i] + noy[i] + liftY;
            ctx.drawImage(inkSprite, px - half, py - half, size, size);
          }
          ctx.restore();
        }
      }

      // Stage 1 -> 4: Always-round 3D particle sphere -> particles stream directly word-by-word to text
      const timeSec = nowMs * 0.001;
      const qGrow = clamp(p / STAGE.GROW_END);
      const eGrow = easeOutCubic(qGrow);
      const startR = Math.max(2, r0 * 0.86);

      // Keep sphere strictly round (never oval!). During Phrase 2 gather, re-center a round sphere.
      const isSecondPhase = p >= STAGE.GATHER_START;
      const gatherNorm = clamp(
        (p - STAGE.GATHER_START) / (STAGE.GATHER_END - STAGE.GATHER_START)
      );
      const gatherE = easeInOutCubic(gatherNorm);

      let sphereR = startR * Math.pow(R1 / startR, qGrow);
      if (isSecondPhase) {
        sphereR = R1 * 0.82;
      }
      // Intro: the full stop (the collapsed sphere) pops in with a spring
      sphereR *= intro.dot;

      const sphereCx = cx + (W / 2 - cx) * eGrow;
      const sphereCy = cy + (H / 2 - cy) * eGrow;

      // Non-stop 360° continuous rotation whenever the sphere or airborne particles are present
      const spinActive = p > 0.003 && p < STAGE.P2_END;
      const rotY = qGrow * 1.4 + (spinActive ? timeSec * 0.58 : 0);
      const rotX = 0.14 + qGrow * 0.2 + (spinActive ? Math.sin(timeSec * 0.45) * 0.14 : 0);
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const p1Span = STAGE.P1_END - STAGE.P1_START;
      const p2Span = STAGE.P2_END - STAGE.P2_START;
      const p1Norm = clamp((p - STAGE.P1_START) / p1Span);
      const p2Norm = clamp((p - STAGE.P2_START) / p2Span);

      const maxSphereDotR = W < 640 ? 1.55 : 1.95;
      const sphereDotBase =
        clamp(
          r0 * 0.2 + (maxSphereDotR - r0 * 0.2) * clamp(qGrow / 0.65),
          1.1,
          maxSphereDotR
        ) * Math.min(1, intro.dot);

      // Compute per-letter crisp text reveal alphas (each letter turns into crisp text right as it lands)
      for (let li = 0; li < phrase1.letters.length; li++) {
        if (p < STAGE.P1_START) {
          p1Crisp[li] = 0;
          continue;
        }
        const localEnd = STAGE.P1_START + phrase1.letters[li].endNorm * p1Span;
        const fadeIn = clamp((p - (localEnd - 0.014)) / 0.024);
        const fadeOut =
          p >= STAGE.GATHER_START
            ? 1 - clamp((p - STAGE.GATHER_START) / 0.035)
            : 1;
        p1Crisp[li] = Math.min(fadeIn, fadeOut);
      }

      for (let li = 0; li < phrase2.letters.length; li++) {
        if (p < STAGE.P2_START) {
          p2Crisp[li] = 0;
          continue;
        }
        const localEnd = STAGE.P2_START + phrase2.letters[li].endNorm * p2Span;
        p2Crisp[li] = clamp((p - (localEnd - 0.014)) / 0.024);
      }

      // Sphere particles are cream shaded by depth; travelling particles draw at full strength on their way to the words
      const toSphereColor = clamp(qGrow / 0.5);

      const c0a = (1 - toSphereColor) * 1.0 + toSphereColor * 0.24;
      const c1a = (1 - toSphereColor) * 1.0 + toSphereColor * 0.62;
      const c2a = (1 - toSphereColor) * 1.0 + toSphereColor * 0.94;

      // Passes 0-2: sphere by depth; 3: travelling particles; 4: full-stop particles (brand sage); 5: highlighted keyword mist particles
      const passAlphas = [c0a, c1a, c2a, 0.95, 1, 0.85];
      const { bx, by, br } = sys;
      const bLen = [0, 0, 0, 0, 0, 0];
      // While collapsed it *is* the "Sivanandh." full stop (green); it turns cream as it grows into the sphere
      const sphereSprite = sphereSprites[Math.round(toSphereColor * SPHERE_TINT_STEPS)];

      for (let i = 0; i < N; i++) {
        const vx = ux[i];
        const vy = uy[i];
        const vz = uz[i];
        const rx = vx * cosY - vz * sinY;
        const rz1 = vx * sinY + vz * cosY;
        const ry = vy * cosX - rz1 * sinX;
        const rz = vy * sinX + rz1 * cosX;

        // Round 3D sphere position (always circular, rotating 360°)
        const sx = sphereCx + rx * sphereR;
        const sy = sphereCy + ry * sphereR;
        const sr = sphereDotBase * (0.7 + (rz + 1) * 0.26);

        let x = sx;
        let y = sy;
        let radius = sr;
        let visible = true;
        let isTravelling = false;
        let hasLanded = false;

        if (!isSecondPhase) {
          // Phase 1: Particles peel directly off the rotating 3D round sphere, letter by letter
          const letterMeta = phrase1.letters[w1[i]];
          const lStart = letterMeta ? letterMeta.startNorm : 0;
          const lEnd = letterMeta ? letterMeta.endNorm : 1;
          const lLen = Math.max(0.04, lEnd - lStart);
          const pStart = lStart + j1[i] * (lLen * 0.22);
          const tFly = clamp((p1Norm - pStart) / Math.max(0.03, lEnd - pStart));
          const eFly = easeInOutCubic(tFly);

          if (eFly > 0) {
            const dx = t1x[i] - sx;
            const dy = t1y[i] - sy;
            const len = Math.hypot(dx, dy) || 1;
            const arcOffset = Math.sin(eFly * Math.PI) * arc[i];
            x = sx + dx * eFly - (dy / len) * arcOffset;
            y = sy + dy * eFly + (dx / len) * arcOffset;
            radius = sr + (landedR1 - sr) * eFly;

            if (eFly < 1) {
              const [cfX, cfY] = sampleCurlField(x, y, timeSec + sd[i] * 2);
              const air = Math.sin(eFly * Math.PI);
              x += cfX * air * 10;
              y += cfY * air * 10;
            }

            if (eFly > 0.03 && eFly < 0.97) {
              isTravelling = true;
            } else if (eFly >= 0.97) {
              hasLanded = true;
            }
          }

          // Once this particle's letter finishes fusing into crisp solid text, hide the dot
          const letterCrisp = p1Crisp[w1[i]] ?? 0;
          if (letterCrisp >= 0.96) visible = false;
          else if (letterCrisp > 0.02) radius *= 1 - letterCrisp * 0.45;
        } else {
          // Phase 2: Phrase 1 gathers back into the rotating round sphere,
          // then peels off letter-by-letter into Phrase 2
          const gx = t1x[i] + (sx - t1x[i]) * gatherE;
          const gy = t1y[i] + (sy - t1y[i]) * gatherE;
          const gr = landedR1 + (sr - landedR1) * gatherE;

          if (gatherE > 0 && gatherE < 1) {
            const [cfX, cfY] = sampleCurlField(gx, gy, timeSec + sd[i]);
            const air = Math.sin(gatherE * Math.PI);
            x = gx + cfX * air * 12;
            y = gy + cfY * air * 12;
            if (gatherE > 0.05 && gatherE < 0.95) {
              isTravelling = true;
            }
          } else {
            x = gx;
            y = gy;
          }
          radius = gr;

          if (p >= STAGE.P2_START) {
            const letterMeta = phrase2.letters[w2[i]];
            const lStart = letterMeta ? letterMeta.startNorm : 0;
            const lEnd = letterMeta ? letterMeta.endNorm : 1;
            const lLen = Math.max(0.04, lEnd - lStart);
            const pStart = lStart + j2[i] * (lLen * 0.22);
            const tFly = clamp((p2Norm - pStart) / Math.max(0.03, lEnd - pStart));
            const eFly = easeInOutCubic(tFly);

            if (eFly > 0) {
              const dx = t2x[i] - x;
              const dy = t2y[i] - y;
              const len = Math.hypot(dx, dy) || 1;
              const arcOffset = Math.sin(eFly * Math.PI) * arc[i];
              x = x + dx * eFly - (dy / len) * arcOffset;
              y = y + dy * eFly + (dx / len) * arcOffset;
              radius = radius + (landedR2 - radius) * eFly;

              if (eFly < 1) {
                const [cfX, cfY] = sampleCurlField(x, y, timeSec + sd[i] * 2);
                const air = Math.sin(eFly * Math.PI);
                x += cfX * air * 10;
                y += cfY * air * 10;
              }

              if (eFly > 0.03 && eFly < 0.97) {
                isTravelling = true;
              } else if (eFly >= 0.97) {
                hasLanded = true;
              }
            }

            const letterCrisp = p2Crisp[w2[i]] ?? 0;
            if (letterCrisp >= 0.96) visible = false;
            else if (letterCrisp > 0.02) radius *= 1 - letterCrisp * 0.45;
          }
        }

        if (!visible) continue;

        // Until phrase 2 starts peeling, the particles in flight are phrase 1's (gathering back), so use its accent/keyword map
        const isAccentTarget =
          isSecondPhase && p >= STAGE.P2_START ? a2[i] === 1 : a1[i] === 1;
        const isKeywordTarget =
          isSecondPhase && p >= STAGE.P2_START ? k2[i] === 1 : k1[i] === 1;
        // Full-stop particles go brand sage (pass 4), keyword particles go mineral sage-silver (pass 5), other travellers stay cream (pass 3);
        // sphere particles shade by depth
        const targetPass =
          isAccentTarget && (isTravelling || hasLanded)
            ? 4
            : isKeywordTarget && (isTravelling || hasLanded)
              ? 5
              : isTravelling
                ? 3
                : rz < -0.15
                  ? 0
                  : rz < 0.35
                    ? 1
                    : 2;

        const k = bLen[targetPass]++;
        bx[targetPass][k] = x;
        by[targetPass][k] = y;
        br[targetPass][k] = radius;
      }

      ctx.save();
      for (let pass = 0; pass < 6; pass++) {
        const len = bLen[pass];
        if (len === 0) continue;
        ctx.globalAlpha = passAlphas[pass];
        const sprite =
          pass === 5
            ? keywordSprite
            : pass === 4
              ? accentSprite
              : pass === 3
                ? inkSprite
                : sphereSprite;
        const pxArr = bx[pass];
        const pyArr = by[pass];
        const prArr = br[pass];
        for (let k = 0; k < len; k++) {
          const half = prArr[k] * SPRITE_DRAW_SCALE;
          const size = half * 2;
          ctx.drawImage(sprite, pxArr[k] - half, pyArr[k] - half, size, size);
        }
      }
      ctx.restore();

      // Render each completed letter as crisp solid typography as soon as its particles land
      if (p >= STAGE.P1_START && p < STAGE.GATHER_START + 0.04) {
        drawCrispPhrase(phrase1, p1Crisp);
      }

      if (p >= STAGE.P2_START) {
        drawCrispPhrase(phrase2, p2Crisp);
      }
    };

    const stopTick = () => {
      if (tickerActive) {
        gsap.ticker.remove(tick);
        tickerActive = false;
      }
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dtMs = Math.max(1, Math.min(now - lastTime, 34));
      lastTime = now;
      const dtSec = dtMs / 1000;

      const diff = Math.abs(tgt - cur);
      const smoothRate = 1 - Math.exp(-28 * dtSec);
      cur += (tgt - cur) * smoothRate;
      if (diff < 0.0003) {
        cur = tgt;
      }

      const hoverMoving = stepNameHoverPhysics(cur, dtSec, now);
      apply(cur, now);

      // Keep 360° rotation running continuously while any round particle sphere is active
      const sphereSpinning =
        (cur > 0.003 && cur < 0.605) ||
        (cur >= STAGE.GATHER_START && cur < STAGE.P2_END);
      if (cur === tgt && !hoverMoving && !sphereSpinning && !introRunning) {
        stopTick();
      }
    };

    const ensureTick = () => {
      if (!tickerActive && !disposed) {
        lastTime = performance.now();
        tickerActive = true;
        gsap.ticker.add(tick);
      }
    };

    const requestTick = (nextProgress: number) => {
      tgt = clamp(nextProgress);
      ensureTick();
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      const nextX = e.clientX - stageRectLeft;
      const nextY = e.clientY - stageRectTop;

      if (pointer.inside) {
        const dtMove = Math.max(0.004, Math.min((now - pointer.lastMoveAt) / 1000, 0.05));
        const instVx = clamp((nextX - pointer.x) / dtMove, -1800, 1800);
        const instVy = clamp((nextY - pointer.y) / dtMove, -1800, 1800);
        pointer.vx = pointer.vx * 0.35 + instVx * 0.65;
        pointer.vy = pointer.vy * 0.35 + instVy * 0.65;
      }

      pointer.x = nextX;
      pointer.y = nextY;
      pointer.inside = true;
      pointer.lastMoveAt = now;
      ensureTick();
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      pointer.vx = 0;
      pointer.vy = 0;
      ensureTick();
    };

    stage.addEventListener('pointermove', onPointerMove, { passive: true });
    stage.addEventListener('pointerleave', onPointerLeave, { passive: true });

    const ctxGsap = gsap.context(() => {
      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: '+=150%',
        pin: stage,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        refreshPriority: 10,
        onUpdate: (self) => {
          if (self.progress > 0.01) hurryIntro();
          requestTick(self.progress);
        },
        onEnter: syncStageRect,
        onEnterBack: syncStageRect,
        onLeaveBack: syncStageRect,
        onRefresh: (self) => {
          buildSystem();
          cur = tgt = self.progress;
          apply(cur, performance.now());
          if (cur > 0.003 && cur < STAGE.P2_END) {
            ensureTick();
          }
        },
      });
    }, section);

    const init = () => {
      if (disposed) return;
      buildSystem();
      apply(cur, performance.now());
    };

    init();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!disposed) {
          buildSystem();
          apply(cur, performance.now());
        }
      });
    }

    // Intro choreography: dot pops -> name streams out of it -> subtitle words rise -> chrome arrives
    if (playIntro) {
      const subtitleEl = subtitleRef.current;
      if (subtitleEl) {
        subtitleSplit = SplitText.create(subtitleEl, {
          type: 'words',
          mask: 'words',
          wordsClass: 'split-word',
        });
        gsap.set(subtitleSplit.words, { yPercent: 120 });
      }

      const tl = gsap.timeline({
        paused: true,
        onUpdate: ensureTick,
        onComplete: () => {
          introRunning = false;
          ensureTick();
        },
      });
      tl.to(intro, { dot: 1, duration: 0.9, ease: 'elastic.out(1, 0.5)' }, 0)
        .to(intro, { t: 1, duration: 1.9, ease: 'none' }, 0.3)
        .call(markIntroChromeReady, [], 1.15)
        .to(intro, { ui: 1, duration: 0.9, ease: EASE.out }, 1.3);
      if (subtitleSplit) {
        tl.to(
          subtitleSplit.words,
          { yPercent: 0, duration: 1.1, stagger: 0.035, ease: EASE.text },
          1.1
        );
      }
      introTl = tl;

      // Start once the web font is in (so the name samples the right glyphs), but never stall
      let started = false;
      const startIntro = () => {
        if (started || disposed) return;
        started = true;
        if (introStartTimer !== null) window.clearTimeout(introStartTimer);
        tl.play();
      };
      introStartTimer = window.setTimeout(startIntro, 900);
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => requestAnimationFrame(startIntro));
      } else {
        startIntro();
      }
    } else {
      markIntroChromeReady();
    }

    let resizeTimer: number | null = null;
    let lastStageW = stage.clientWidth;
    let lastStageH = stage.clientHeight;

    const onResize = () => {
      syncStageRect();
      const nextW = stage.clientWidth;
      const nextH = stage.clientHeight;
      if (nextW === lastStageW && Math.abs(nextH - lastStageH) < 80) {
        return;
      }
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        if (disposed) return;
        lastStageW = stage.clientWidth;
        lastStageH = stage.clientHeight;
        buildSystem();
        apply(cur, performance.now());
      }, 120);
    };
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      disposed = true;
      introTl?.kill();
      if (introStartTimer !== null) window.clearTimeout(introStartTimer);
      subtitleSplit?.revert();
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
      stopTick();
      ctxGsap.revert();
    };
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <section
        id="hero"
        ref={sectionRef}
        className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#000000] px-6 py-28 text-center text-[#F9F7F2]"
      >
        <HeroGlassBackground animate={false} />
        <div className="relative z-10 flex flex-col items-center">
          <p className="font-mono-label mb-5 text-xs uppercase tracking-[0.24em] text-[#F9F7F2]/70">
            Automation &amp; Workflow Systems
          </p>
          <h1 className="font-display text-[clamp(3.2rem,10vw,8rem)] font-bold leading-[0.95] tracking-[-0.04em]">
            {PORTFOLIO_PROFILE.name}
            <span
              aria-hidden="true"
              className="ml-[0.06em] inline-block h-[0.16em] w-[0.16em] rounded-full bg-[#3C554E] align-baseline"
            />
            <span className="sr-only">.</span>
          </h1>
          <div className="mt-7 flex items-center justify-center">
            <RotatingText
              texts={PORTFOLIO_PROFILE.hero.rotatingTasks}
              prefixLabel={PORTFOLIO_PROFILE.hero.rotatingPrefix}
            />
          </div>
          <div className="mt-10 max-w-3xl space-y-4">
            <p className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
              Autonomous AI built to{' '}
              <span className="text-outline [--outline-color:#F9F7F2] [-webkit-text-fill-color:rgba(184,200,192,0.1)]">
                scale
              </span>
              <span className="text-[#3C554E]">.</span>
            </p>
            <p className="font-display text-2xl font-medium tracking-tight text-[#F9F7F2]/75 sm:text-4xl">
              Zero friction, pure{' '}
              <span className="text-outline [--outline-color:#F9F7F2] [-webkit-text-fill-color:rgba(184,200,192,0.1)]">
                leverage
              </span>
              <span className="text-[#3C554E]">.</span>
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative w-full bg-[#000000]"
      aria-label="Hero Dot-to-Particles-to-Text Transformation"
    >
      <div
        ref={stageRef}
        className="relative h-[100svh] w-full overflow-hidden bg-[#000000] text-[#F9F7F2]"
      >
        <HeroGlassBackground />

        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-6 text-center">
          <h1
            ref={h1Ref}
            className="font-display pointer-events-none select-none opacity-0 text-[clamp(3.1rem,11.5vw,9.5rem)] font-bold leading-[0.95] tracking-[-0.045em] text-[#F9F7F2]"
          >
            {PORTFOLIO_PROFILE.name}
            <span
              ref={dotRef}
              aria-hidden="true"
              className="invisible ml-[0.04em] inline-block h-[0.15em] w-[0.15em] rounded-full align-baseline"
            />
          </h1>

          <p
            ref={subtitleRef}
            className="pointer-events-none mt-6 max-w-md text-sm font-normal tracking-tight text-[#F9F7F2]/75 sm:text-base"
          >
            {PORTFOLIO_PROFILE.centralIdea}
          </p>

          <div
            ref={rotatorRef}
            className="mt-6 flex items-center justify-center will-change-transform"
          >
            <RotatingText
              active={heroUiActive}
              texts={PORTFOLIO_PROFILE.hero.rotatingTasks}
              prefixLabel={PORTFOLIO_PROFILE.hero.rotatingPrefix}
              initialDelay={1500}
            />
          </div>
        </div>

        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        />

        <div
          ref={hintRef}
          className="pointer-events-none absolute bottom-10 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-1.5 rounded-2xl border border-[#F9F7F2]/15 bg-[#000000]/40 px-4 py-2 text-[#F9F7F2] backdrop-blur-md"
        >
          <span className="font-mono-label whitespace-nowrap text-[10px] uppercase tracking-[0.26em]">
            Scroll to see my work.
          </span>
          <ArrowDown className="h-3.5 w-3.5 animate-bounce text-[#F9F7F2]" />
        </div>

        <div className="pointer-events-none absolute bottom-6 left-1/2 z-30 w-36 -translate-x-1/2">
          <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#000000]/30">
            <div
              ref={progressBarRef}
              className="h-full w-full origin-left scale-x-0 bg-[#F9F7F2] will-change-transform"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
