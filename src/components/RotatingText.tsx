import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { EASE, gsap, MEDIA } from '../lib/motion';

export interface RotatingTextProps {
  /** Ordered list of phrases to cycle on the 3D cylinder. */
  texts: readonly string[];
  /** Dwell duration on each item in milliseconds after the first rotation. */
  rotationInterval?: number;
  /** Initial dwell duration in milliseconds after entering the viewport. */
  initialDelay?: number;
  /** Pause automatic rotation while hovered. */
  pauseOnHover?: boolean;
  /** External active gate (e.g. pause when hero UI fades on scroll). */
  active?: boolean;
  /** Micro telemetry prefix label above the 3D drum. */
  prefixLabel?: string;
  className?: string;
}

const SLOT_OFFSETS = [-1, 0, 1, 2] as const;

/**
 * Futuristic 3D spatial cylinder text rotator.
 * Renders a weightless holographic vertical drum framed by optical laser focus
 * rails, smoothly rotating phrases through 3D perspective space on GSAP.
 */
export function RotatingText({
  texts,
  rotationInterval = 2600,
  initialDelay = 1400,
  pauseOnHover = true,
  active = true,
  prefixLabel,
  className = '',
}: RotatingTextProps) {
  const rootRef = useRef<HTMLButtonElement>(null);
  const sweepRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const rollTweenRef = useRef<gsap.core.Tween | null>(null);
  const sweepTweenRef = useRef<gsap.core.Tween | null>(null);
  const dwellCallRef = useRef<gsap.core.Tween | null>(null);
  const queuedRollRef = useRef(false);
  const isVisibleRef = useRef(false);
  const isHoveredRef = useRef(false);
  const activeRef = useRef(active);
  const hasRotatedOnceRef = useRef(false);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(MEDIA.reduced).matches : false
  );

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const mq = window.matchMedia(MEDIA.reduced);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const total = texts.length;
  const safeIdx = total > 0 ? currentIdx % total : 0;

  const applyDrumPose = useCallback((progress: number) => {
    SLOT_OFFSETS.forEach((offset, slotIdx) => {
      const el = slotRefs.current[slotIdx];
      if (!el) return;

      const pos = offset - progress;
      const absP = Math.abs(pos);
      const y = pos * (26 - absP * 2);
      const rotateX = -pos * 44;
      const scale = Math.max(0.7, 1 - absP * 0.14);
      const opacity =
        absP <= 1
          ? 1 - absP * 0.74
          : Math.max(0, 0.26 * (2 - absP));

      gsap.set(el, {
        y,
        rotateX,
        scale,
        opacity,
        transformPerspective: 760,
        transformOrigin: '50% 50%',
      });
    });
  }, []);

  useLayoutEffect(() => {
    applyDrumPose(0);
  }, [applyDrumPose, safeIdx]);

  useEffect(() => {
    return () => {
      rollTweenRef.current?.kill();
      sweepTweenRef.current?.kill();
      dwellCallRef.current?.kill();
    };
  }, []);

  const clearDwell = useCallback(() => {
    dwellCallRef.current?.kill();
    dwellCallRef.current = null;
  }, []);

  const triggerRoll = useCallback(() => {
    const runRoll = () => {
      if (total <= 1) return;

      if (reducedMotion) {
        setCurrentIdx((prev) => (prev + 1) % total);
        return;
      }

      if (rollTweenRef.current?.isActive()) {
        queuedRollRef.current = true;
        rollTweenRef.current.timeScale(3.2);
        return;
      }

      const proxy = { p: 0 };

      if (sweepRef.current) {
        sweepTweenRef.current?.kill();
        sweepTweenRef.current = gsap.fromTo(
          sweepRef.current,
          { xPercent: -120, opacity: 0.9 },
          { xPercent: 340, opacity: 0, duration: 0.72, ease: 'power2.inOut' }
        );
      }

      rollTweenRef.current = gsap.to(proxy, {
        p: 1,
        duration: 0.74,
        ease: EASE.out,
        onUpdate: () => applyDrumPose(proxy.p),
        onComplete: () => {
          rollTweenRef.current = null;
          setCurrentIdx((prev) => (prev + 1) % total);
          if (queuedRollRef.current) {
            queuedRollRef.current = false;
            requestAnimationFrame(runRoll);
          }
        },
      });
    };
    runRoll();
  }, [applyDrumPose, reducedMotion, total]);

  const scheduleDwell = useCallback(() => {
    const queue = () => {
      clearDwell();
      if (
        total <= 1 ||
        reducedMotion ||
        !activeRef.current ||
        !isVisibleRef.current ||
        (pauseOnHover && isHoveredRef.current) ||
        document.hidden
      ) {
        return;
      }
      const waitSec = (hasRotatedOnceRef.current ? rotationInterval : initialDelay) / 1000;
      dwellCallRef.current = gsap.delayedCall(waitSec, () => {
        hasRotatedOnceRef.current = true;
        triggerRoll();
        queue();
      });
    };
    queue();
  }, [clearDwell, initialDelay, pauseOnHover, reducedMotion, rotationInterval, total, triggerRoll]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || total <= 1 || reducedMotion || !active) {
      clearDwell();
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        isVisibleRef.current = entries.some((entry) => entry.isIntersecting);
        if (isVisibleRef.current && activeRef.current) {
          scheduleDwell();
        } else {
          clearDwell();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(root);

    const onVisibility = () => {
      if (document.hidden) {
        clearDwell();
      } else if (isVisibleRef.current && activeRef.current) {
        scheduleDwell();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      clearDwell();
    };
  }, [active, clearDwell, reducedMotion, scheduleDwell, total]);

  if (total === 0) return null;

  const currentText = texts[safeIdx];
  const accessibleLabel = prefixLabel
    ? `${prefixLabel}: ${texts.join(', ')}. Currently showing ${currentText}. Click to cycle.`
    : `${currentText}. Click to cycle.`;

  const handleClick = () => {
    hasRotatedOnceRef.current = true;
    clearDwell();
    triggerRoll();
    scheduleDwell();
  };

  const handlePointerEnter = () => {
    if (!pauseOnHover) return;
    isHoveredRef.current = true;
    clearDwell();
  };

  const handlePointerLeave = () => {
    if (!pauseOnHover) return;
    isHoveredRef.current = false;
    scheduleDwell();
  };

  return (
    <button
      ref={rootRef}
      type="button"
      data-magnetic="0.12"
      onClick={handleClick}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      aria-label={accessibleLabel}
      className={`group relative flex flex-col items-center focus:outline-none ${className}`}
    >
      {/* Micro telemetry eyebrow */}
      <div className="mb-1 flex items-center justify-center gap-2">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-[#F9F7F2] ring-2 ring-[#3C554E]/75 dot-breathe"
        />
        {prefixLabel && (
          <span className="font-mono-label text-[9px] uppercase tracking-[0.28em] text-[#F9F7F2]/55 sm:text-[10px]">
            {prefixLabel}
          </span>
        )}
        <span
          aria-hidden="true"
          className="font-mono-label text-[9px] tabular-nums tracking-[0.18em] text-[#F9F7F2]/40 sm:text-[10px]"
        >
          {String(safeIdx + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
        </span>
      </div>

      {/* Weightless 3D perspective cylinder with top/bottom atmospheric mist fade */}
      <div
        style={{
          maskImage:
            'linear-gradient(to bottom, transparent 0%, black 26%, black 74%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, black 26%, black 74%, transparent 100%)',
          perspective: '760px',
        }}
        className="relative flex h-[78px] w-[min(90vw,340px)] items-center justify-center sm:h-[88px] sm:w-[400px]"
      >
        {/* Subtle emerald-cream radial aura behind locked center text */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-1/2 h-9 -translate-y-1/2 rounded-full bg-[#3C554E]/30 blur-xl transition-all duration-300 group-hover:bg-[#3C554E]/45"
        />

        {/* Optical laser focus rails framing only the active center plane */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 h-[30px] -translate-y-1/2 overflow-hidden sm:h-[34px]"
        >
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#F9F7F2]/30 to-transparent transition-opacity duration-300 group-hover:via-[#F9F7F2]/60" />
          <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#F9F7F2]/30 to-transparent transition-opacity duration-300 group-hover:via-[#F9F7F2]/60" />

          {/* Sweeping optical beam on lock */}
          <div
            ref={sweepRef}
            className="absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-[#F9F7F2]/25 to-transparent opacity-0"
          />

          {/* Micro laser edge reticles */}
          <span className="absolute left-3 top-1/2 h-1.5 w-[2px] -translate-y-1/2 rounded-full bg-[#F9F7F2]/45 transition-all duration-300 group-hover:h-2.5 group-hover:bg-[#F9F7F2]" />
          <span className="absolute right-3 top-1/2 h-1.5 w-[2px] -translate-y-1/2 rounded-full bg-[#F9F7F2]/45 transition-all duration-300 group-hover:h-2.5 group-hover:bg-[#F9F7F2]" />
        </div>

        {/* 4 rotating 3D drum slots (-1, 0, +1, +2) */}
        {SLOT_OFFSETS.map((offset, slotIdx) => {
          const itemIdx = (safeIdx + offset + total * 2) % total;
          return (
            <span
              key={slotIdx}
              ref={(el) => {
                slotRefs.current[slotIdx] = el;
              }}
              aria-hidden="true"
              className="font-display pointer-events-none absolute inset-x-6 flex items-center justify-center whitespace-nowrap text-center text-sm font-semibold tracking-tight text-[#F9F7F2] will-change-transform sm:text-base"
            >
              {texts[itemIdx]}
            </span>
          );
        })}
      </div>

      <span className="sr-only">{currentText}</span>
    </button>
  );
}
