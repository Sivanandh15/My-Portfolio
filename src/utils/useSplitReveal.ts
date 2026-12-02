import { useEffect, type RefObject } from 'react';
import { gsap, SplitText, EASE, prefersReducedMotion } from '../lib/motion';

interface SplitRevealOptions {
  /** ScrollTrigger start for the reveal */
  start?: string;
  stagger?: number;
  duration?: number;
  delay?: number;
}

/**
 * Masked word-by-word headline reveal. Uses SplitText's autoSplit so the split is redone
 * (keeping the animation's progress) whenever the heading reflows on resize or font load,
 * which keeps line breaks correct on every screen size.
 */
export function useSplitReveal(
  ref: RefObject<HTMLElement | null>,
  { start = 'top 88%', stagger = 0.06, duration = 1.05, delay = 0 }: SplitRevealOptions = {}
) {
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    let split: SplitText | null = null;
    const ctx = gsap.context(() => {
      split = SplitText.create(el, {
        type: 'words',
        mask: 'words',
        // masks become "split-word-mask"; index.css pads them so descenders aren't clipped
        wordsClass: 'split-word',
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.words, {
            yPercent: 118,
            rotate: 4,
            transformOrigin: '0% 100%',
            duration,
            delay,
            stagger,
            ease: EASE.text,
            scrollTrigger: {
              trigger: el,
              start,
              toggleActions: 'play none none none',
            },
          }),
      });
    });

    return () => {
      ctx.revert();
      split?.revert();
    };
  }, [ref, start, stagger, duration, delay]);
}
