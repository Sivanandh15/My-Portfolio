import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import Lenis, { type ScrollToOptions } from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { LenisContext } from '../hooks/useLenisScroll';

gsap.registerPlugin(ScrollTrigger);

const SMOOTH_EASE_IN_OUT = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

interface LenisProviderProps {
  children: ReactNode;
}

export function LenisProvider({ children }: LenisProviderProps) {
  const lenisRef = useRef<Lenis | null>(null);
  const locksRef = useRef<Set<string>>(new Set());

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
    if (reducedMotion) {
      return;
    }

    const lenis = new Lenis({
      // Use frame-rate-independent lerp damping for continuous wheel/trackpad scroll
      // (omitting constructor duration/easing prevents resetting ease curves on every wheel tick)
      // 0.085 glides a touch longer than the 0.1 default without feeling floaty
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.4,
      anchors: {
        offset: -24,
        duration: 1.2,
        easing: SMOOTH_EASE_IN_OUT,
      },
      allowNestedScroll: true,
      respectReducedMotion: true,
    });

    lenisRef.current = lenis;

    // Preserve any active scroll locks if Lenis re-initializes
    if (locksRef.current.size > 0) {
      lenis.stop();
    }

    lenis.on('scroll', ScrollTrigger.update);

    // Prioritize Lenis in GSAP's ticker so scroll position & ScrollTrigger.update()
    // resolve before GSAP renders tweens and pinned timelines in the same frame
    const tickerCallback = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerCallback, false, true);
    gsap.ticker.lagSmoothing(0);

    const onScrollTriggerRefresh = () => {
      lenis.resize();
    };
    ScrollTrigger.addEventListener('refresh', onScrollTriggerRefresh);

    return () => {
      ScrollTrigger.removeEventListener('refresh', onScrollTriggerRefresh);
      gsap.ticker.remove(tickerCallback);
      lenis.destroy();
      lenisRef.current = null;
      document.documentElement.style.removeProperty('overflow');
    };
  }, [reducedMotion]);

  const acquireScrollLock = useCallback((key: string) => {
    locksRef.current.add(key);
    if (lenisRef.current) {
      lenisRef.current.stop();
    } else {
      document.documentElement.style.overflow = 'clip';
    }
  }, []);

  const releaseScrollLock = useCallback((key: string) => {
    locksRef.current.delete(key);
    if (locksRef.current.size === 0) {
      if (lenisRef.current) {
        lenisRef.current.start();
      } else {
        document.documentElement.style.removeProperty('overflow');
      }
    }
  }, []);

  const scrollTo = useCallback(
    (target: number | string | Element, options?: ScrollToOptions) => {
      const lenis = lenisRef.current;
      if (lenis) {
        let targetY: number | undefined;
        if (typeof target === 'number') {
          targetY = target + (options?.offset ?? 0);
        } else {
          const el =
            typeof target === 'string' ? document.querySelector(target) : target;
          if (el) {
            targetY =
              el.getBoundingClientRect().top +
              window.scrollY +
              (options?.offset ?? 0);
          }
        }

        const distance =
          targetY !== undefined ? Math.abs(targetY - window.scrollY) : 1200;
        const scaledDuration = Math.min(
          1.75,
          Math.max(0.75, 0.65 + distance / 4200)
        );

        lenis.scrollTo(target, {
          duration: scaledDuration,
          easing: SMOOTH_EASE_IN_OUT,
          force: true,
          ...options,
        });
        return;
      }

      if (typeof target === 'number') {
        window.scrollTo({ top: target, behavior: 'auto' });
        return;
      }

      const el =
        typeof target === 'string' ? document.querySelector(target) : target;
      el?.scrollIntoView({ behavior: 'auto' });
    },
    []
  );

  const scrollToSection = useCallback(
    (target: string, options?: ScrollToOptions) => {
      if (target === '#hero') {
        scrollTo(0, {
          offset: 0,
          ...options,
        });
        return;
      }

      const el = document.querySelector(target);
      if (!el) return;

      const offset = options?.offset ?? -24;
      const targetY = Math.max(
        0,
        el.getBoundingClientRect().top + window.scrollY + offset
      );

      scrollTo(targetY, {
        ...options,
        offset: 0,
      });
    },
    [scrollTo]
  );

  const value = useMemo(
    () => ({
      lenisRef,
      scrollTo,
      scrollToSection,
      acquireScrollLock,
      releaseScrollLock,
    }),
    [scrollTo, scrollToSection, acquireScrollLock, releaseScrollLock]
  );

  return (
    <LenisContext.Provider value={value}>{children}</LenisContext.Provider>
  );
}
