import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface RevealOptions {
  /** CSS selector(s) inside container to animate individually when entering viewport */
  selector?: string;
  y?: number;
  duration?: number;
  start?: string;
}

/**
 * Reliable GSAP ScrollTrigger reveal hook for elements below pinned sections.
 * Triggers per-element at `top 92%` and includes an IntersectionObserver safety net
 * so no section can remain stuck at opacity: 0 during fast scrolls or nav jumps.
 */
export function useScrollReveal(
  containerRef: RefObject<HTMLElement | null>,
  options: RevealOptions = {}
) {
  const {
    selector = '[data-reveal]',
    y = 28,
    duration = 0.75,
    start = 'top 92%',
  } = options;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    const elements = Array.from(
      container.querySelectorAll<HTMLElement>(selector)
    );
    if (elements.length === 0) return;

    const revealed = new WeakSet<HTMLElement>();

    const ctx = gsap.context(() => {
      elements.forEach((el) => {
        const delayAttr = Number(el.dataset.revealDelay || '0');

        // If element is already above or inside the viewport on setup, reveal immediately
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.95) {
          revealed.add(el);
          gsap.fromTo(
            el,
            { y: 18, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.6,
              delay: delayAttr,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            }
          );
          return;
        }

        gsap.set(el, { y, opacity: 0 });

        ScrollTrigger.create({
          trigger: el,
          start,
          once: true,
          invalidateOnRefresh: true,
          onEnter: () => {
            if (revealed.has(el)) return;
            revealed.add(el);
            gsap.to(el, {
              y: 0,
              opacity: 1,
              duration,
              delay: delayAttr,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            });
          },
        });
      });
    }, container);

    // Safety IntersectionObserver in case user jumps rapidly past ScrollTrigger thresholds
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            if (!revealed.has(el)) {
              revealed.add(el);
              gsap.to(el, {
                y: 0,
                opacity: 1,
                duration: 0.65,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
              });
            }
            io.unobserve(el);
          }
        });
      },
      { threshold: 0.02, rootMargin: '0px 0px -4% 0px' }
    );

    elements.forEach((el) => io.observe(el));

    return () => {
      io.disconnect();
      ctx.revert();
    };
  }, [containerRef, selector, y, duration, start]);
}
