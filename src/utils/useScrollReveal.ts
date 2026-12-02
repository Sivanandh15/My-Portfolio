import { useEffect, type RefObject } from 'react';
import { gsap, ScrollTrigger, EASE, prefersReducedMotion } from '../lib/motion';

interface RevealOptions {
  /** CSS selector(s) inside container to animate individually when entering viewport */
  selector?: string;
  y?: number;
  duration?: number;
  start?: string;
}

/**
 * Batched GSAP ScrollTrigger reveal for elements below pinned sections.
 * Elements that cross the start line together are grouped by ScrollTrigger.batch and
 * cascade with a short stagger, so a row of items flows in rather than popping at once.
 * An IntersectionObserver safety net guarantees nothing stays at opacity: 0 after
 * fast scrolls or nav jumps.
 */
export function useScrollReveal(
  containerRef: RefObject<HTMLElement | null>,
  options: RevealOptions = {}
) {
  const {
    selector = '[data-reveal]',
    y = 34,
    duration = 0.9,
    start = 'top 92%',
  } = options;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (prefersReducedMotion()) return;

    const elements = Array.from(
      container.querySelectorAll<HTMLElement>(selector)
    );
    if (elements.length === 0) return;

    const revealed = new WeakSet<HTMLElement>();
    const delayOf = (el: HTMLElement) => Number(el.dataset.revealDelay || '0');

    const ctx = gsap.context(() => {});

    const reveal = (batch: HTMLElement[], stagger = 0.09) => {
      const fresh = batch.filter((el) => !revealed.has(el));
      if (fresh.length === 0) return;
      fresh.forEach((el) => revealed.add(el));
      ctx.add(() => {
        gsap.to(fresh, {
          y: 0,
          opacity: 1,
          duration,
          ease: EASE.out,
          stagger,
          delay: (i: number) => delayOf(fresh[i]),
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        });
      });
    };

    ctx.add(() => {
      gsap.set(elements, { y, opacity: 0 });

      ScrollTrigger.batch(elements, {
        start,
        once: true,
        interval: 0.08,
        onEnter: (batch) => reveal(batch as HTMLElement[]),
      });
    });

    // Safety IntersectionObserver in case user jumps rapidly past ScrollTrigger thresholds.
    // It deliberately fires later than the batch (tighter margin + grace period) so the
    // batch normally claims elements first and keeps its stagger.
    const timers = new Set<number>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          io.unobserve(el);
          const t = window.setTimeout(() => {
            timers.delete(t);
            reveal([el], 0);
          }, 320);
          timers.add(t);
        });
      },
      { threshold: 0.02, rootMargin: '0px 0px -12% 0px' }
    );

    elements.forEach((el) => io.observe(el));

    return () => {
      io.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
      ctx.revert();
    };
  }, [containerRef, selector, y, duration, start]);
}
