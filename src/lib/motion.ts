import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import { Draggable } from 'gsap/Draggable';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { TextPlugin } from 'gsap/TextPlugin';

/**
 * Single place where the site's motion language is defined.
 * Imported first from main.tsx so plugins and eases exist before any component runs.
 */
gsap.registerPlugin(
  ScrollTrigger,
  SplitText,
  CustomEase,
  Draggable,
  MorphSVGPlugin,
  TextPlugin
);

// Signature curves. "smooth" matches the cubic-bezier(0.22,1,0.36,1) already used by CSS transitions
// in the navbar, so CSS- and GSAP-driven motion decelerate the same way.
CustomEase.create('smooth', 'M0,0 C0.22,1 0.36,1 1,1');
CustomEase.create('smoothInOut', 'M0,0 C0.65,0 0.35,1 1,1');
// Long, soft landing for headline text: fast start, very gentle settle
CustomEase.create('reveal', 'M0,0 C0.12,0.9 0.24,1 1,1');

gsap.defaults({ ease: 'smooth' });

export const EASE = {
  out: 'smooth',
  inOut: 'smoothInOut',
  text: 'reveal',
  spring: 'elastic.out(1, 0.45)',
  pop: 'back.out(2.2)',
} as const;

/**
 * Hand-off between the hero intro and page chrome (navbar): the hero calls
 * markIntroChromeReady() at the moment the chrome should start arriving, and
 * the navbar waits for it with onIntroChromeReady().
 */
const INTRO_EVENT = 'portfolio:intro-chrome';
let introChromeReady = false;

export function markIntroChromeReady() {
  if (introChromeReady) return;
  introChromeReady = true;
  window.dispatchEvent(new Event(INTRO_EVENT));
}

/** Runs `cb` once the hero says chrome may enter (or after `fallbackMs`). Returns a cancel fn. */
export function onIntroChromeReady(cb: () => void, fallbackMs = 2000) {
  if (introChromeReady) {
    cb();
    return () => {};
  }
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    window.removeEventListener(INTRO_EVENT, run);
    window.clearTimeout(timer);
    cb();
  };
  const timer = window.setTimeout(run, fallbackMs);
  window.addEventListener(INTRO_EVENT, run);
  return () => {
    done = true;
    window.removeEventListener(INTRO_EVENT, run);
    window.clearTimeout(timer);
  };
}

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';
const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia(REDUCED_QUERY).matches;

export const hasFinePointer = () =>
  typeof window !== 'undefined' && window.matchMedia(FINE_POINTER_QUERY).matches;

/** True when the page was opened at the very top, so entrance choreography should play. */
export const isAtPageTop = () => typeof window !== 'undefined' && window.scrollY < 8;

export const MEDIA = {
  reduced: REDUCED_QUERY,
  motionOk: '(prefers-reduced-motion: no-preference)',
  finePointer: FINE_POINTER_QUERY,
} as const;

export { gsap, ScrollTrigger, SplitText, Draggable, MorphSVGPlugin, TextPlugin };
