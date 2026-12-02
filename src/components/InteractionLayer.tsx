import { useEffect, useRef } from 'react';
import { gsap, EASE } from '../lib/motion';

const HOVER_SELECTOR = 'a, button, [role="button"], label, summary, [data-cursor="hover"]';
const TEXT_SELECTOR = 'input, textarea, select, [contenteditable="true"]';
// Only for a real mouse/trackpad, and only when the visitor is fine with motion
const ENABLE_QUERY =
  '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

type CursorMode = 'default' | 'hover' | 'label' | 'text';

const MODE_RING_SCALE: Record<CursorMode, number> = {
  default: 1,
  hover: 1.8,
  label: 0.3,
  text: 0.3,
};

/**
 * One delegated pointer system for the whole page:
 * - custom cursor (instant dot + lagging ring, label pill over [data-cursor-label])
 * - magnetic pull on [data-magnetic] (value = strength, default 0.3)
 * - 3D tilt on [data-tilt] (value = max degrees, default 6)
 * Touch devices and reduced-motion users get none of it and keep the native cursor.
 */
export function InteractionLayer() {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const labelTextRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const ring = ringRef.current;
    const dot = dotRef.current;
    const label = labelRef.current;
    const labelText = labelTextRef.current;
    if (!ring || !dot || !label || !labelText) return;

    const mm = gsap.matchMedia();

    mm.add(ENABLE_QUERY, () => {
      const root = document.documentElement;

      gsap.set([ring, dot, label], { xPercent: -50, yPercent: -50, x: -200, y: -200 });
      gsap.set([ring, dot], { opacity: 0 });
      gsap.set(label, { scale: 0, opacity: 0 });

      const dotX = gsap.quickSetter(dot, 'x', 'px');
      const dotY = gsap.quickSetter(dot, 'y', 'px');
      const ringX = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' });
      const ringY = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
      const labelX = gsap.quickTo(label, 'x', { duration: 0.3, ease: 'power3' });
      const labelY = gsap.quickTo(label, 'y', { duration: 0.3, ease: 'power3' });

      let visible = false;
      let mode: CursorMode = 'default';
      let currentLabel = '';
      let magnetEl: HTMLElement | null = null;
      let tiltEl: HTMLElement | null = null;

      const setMode = (next: CursorMode, text = '') => {
        if (next === mode && text === currentLabel) return;
        mode = next;
        currentLabel = text;
        const ringScale = MODE_RING_SCALE[next];
        gsap.to(ring, {
          scale: ringScale,
          opacity: next === 'default' || next === 'hover' ? 1 : 0,
          duration: 0.45,
          ease: EASE.out,
          overwrite: 'auto',
        });
        gsap.to(dot, {
          scale: next === 'default' ? 1 : 0,
          duration: 0.3,
          ease: EASE.out,
          overwrite: 'auto',
        });
        if (next === 'label') {
          labelText.textContent = text;
          gsap.to(label, { scale: 1, opacity: 1, duration: 0.45, ease: EASE.pop, overwrite: 'auto' });
        } else {
          gsap.to(label, { scale: 0, opacity: 0, duration: 0.25, ease: EASE.out, overwrite: 'auto' });
        }
      };

      const releaseMagnet = (el: HTMLElement) => {
        gsap.to(el, { x: 0, y: 0, duration: 1, ease: EASE.spring, overwrite: 'auto' });
      };

      const releaseTilt = (el: HTMLElement) => {
        gsap.to(el, { rotationX: 0, rotationY: 0, duration: 0.9, ease: EASE.out, overwrite: 'auto' });
      };

      const show = () => {
        if (visible) return;
        visible = true;
        root.classList.add('has-custom-cursor');
        gsap.to([ring, dot], { opacity: 1, duration: 0.3, overwrite: 'auto' });
      };

      const hide = () => {
        if (!visible) return;
        visible = false;
        gsap.to([ring, dot, label], { opacity: 0, duration: 0.25, overwrite: 'auto' });
        if (magnetEl) releaseMagnet(magnetEl);
        if (tiltEl) releaseTilt(tiltEl);
        magnetEl = null;
        tiltEl = null;
        mode = 'default';
        currentLabel = '';
      };

      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        const x = e.clientX;
        const y = e.clientY;
        dotX(x);
        dotY(y);
        ringX(x);
        ringY(y);
        labelX(x);
        labelY(y);
        show();

        if (magnetEl) {
          // Centre from the live rect minus our own offset, so scrolling while hovering stays exact
          const r = magnetEl.getBoundingClientRect();
          const ox = Number(gsap.getProperty(magnetEl, 'x')) || 0;
          const oy = Number(gsap.getProperty(magnetEl, 'y')) || 0;
          const strength = Number(magnetEl.dataset.magnetic) || 0.3;
          gsap.to(magnetEl, {
            x: (x - (r.left - ox + r.width / 2)) * strength,
            y: (y - (r.top - oy + r.height / 2)) * strength,
            duration: 0.5,
            ease: 'power3.out',
            overwrite: 'auto',
          });
        }

        if (tiltEl) {
          const r = tiltEl.getBoundingClientRect();
          const px = (x - r.left) / r.width - 0.5;
          const py = (y - r.top) / r.height - 0.5;
          const maxDeg = Number(tiltEl.dataset.tilt) || 6;
          gsap.to(tiltEl, {
            rotationY: px * maxDeg * 2,
            rotationX: -py * maxDeg * 2,
            transformPerspective: 1100,
            duration: 0.6,
            ease: 'power3.out',
            overwrite: 'auto',
          });
        }
      };

      const onOver = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        const target = e.target as Element | null;
        if (!target || !target.closest) return;

        const nextMagnet = target.closest<HTMLElement>('[data-magnetic]');
        if (nextMagnet !== magnetEl) {
          if (magnetEl) releaseMagnet(magnetEl);
          magnetEl = nextMagnet;
        }

        const nextTilt = target.closest<HTMLElement>('[data-tilt]');
        if (nextTilt !== tiltEl) {
          if (tiltEl) releaseTilt(tiltEl);
          tiltEl = nextTilt;
        }

        if (target.closest(TEXT_SELECTOR)) {
          setMode('text');
          return;
        }
        const labelled = target.closest<HTMLElement>('[data-cursor-label]');
        if (labelled?.dataset.cursorLabel) {
          setMode('label', labelled.dataset.cursorLabel);
        } else if (target.closest(HOVER_SELECTOR)) {
          setMode('hover');
        } else {
          setMode('default');
        }
      };

      const onDown = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        gsap.to(ring, { scale: MODE_RING_SCALE[mode] * 0.78, duration: 0.18, ease: 'power2.out', overwrite: 'auto' });
        gsap.to(label, { scale: mode === 'label' ? 0.9 : 0, duration: 0.18, ease: 'power2.out', overwrite: 'auto' });
      };

      const onUp = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        gsap.to(ring, { scale: MODE_RING_SCALE[mode], duration: 0.6, ease: EASE.spring, overwrite: 'auto' });
        if (mode === 'label') {
          gsap.to(label, { scale: 1, duration: 0.6, ease: EASE.spring, overwrite: 'auto' });
        }
      };

      window.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerover', onOver, { passive: true });
      window.addEventListener('pointerdown', onDown, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });
      document.documentElement.addEventListener('pointerleave', hide);
      window.addEventListener('blur', hide);

      return () => {
        window.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerover', onOver);
        window.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
        document.documentElement.removeEventListener('pointerleave', hide);
        window.removeEventListener('blur', hide);
        root.classList.remove('has-custom-cursor');
        if (magnetEl) gsap.set(magnetEl, { x: 0, y: 0 });
        if (tiltEl) gsap.set(tiltEl, { rotationX: 0, rotationY: 0 });
      };
    });

    return () => mm.revert();
  }, []);

  // No wrapper: a positioned/z-indexed parent would form a stacking context and isolate
  // the difference blend from the page underneath.
  return (
    <>
      {/* Difference blending keeps the ring readable on cream, forest and black alike */}
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[100] h-9 w-9 rounded-full border border-[#F9F7F2] opacity-0 mix-blend-difference will-change-transform"
      />
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[100] h-1.5 w-1.5 rounded-full bg-[#F9F7F2] opacity-0 mix-blend-difference will-change-transform"
      />
      <div
        ref={labelRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[101] flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#F9F7F2] px-4 py-2.5 font-mono-label text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0C2B22] opacity-0 shadow-xl shadow-black/25 will-change-transform"
      >
        <span ref={labelTextRef} />
        <span aria-hidden="true">↗</span>
      </div>
    </>
  );
}
