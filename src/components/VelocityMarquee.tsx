import { useEffect, useRef } from 'react';
import { gsap, ScrollTrigger, prefersReducedMotion } from '../lib/motion';

interface VelocityMarqueeProps {
  items: string[];
  /** Resting drift, in percent of one copy per second */
  baseSpeed?: number;
}

/**
 * Infinite display-type marquee that reacts to scrolling: it drifts on its own,
 * speeds up and leans (skew) with scroll velocity, follows scroll direction,
 * and slows down while hovered. Runs only while on screen.
 */
export function VelocityMarquee({ items, baseSpeed = 1.6 }: VelocityMarqueeProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const track = trackRef.current;
    if (!wrap || !track || prefersReducedMotion()) return;

    const setX = gsap.quickSetter(track, 'xPercent');
    const setSkew = gsap.quickSetter(track, 'skewX', 'deg');
    const hover = { k: 1 };
    let pos = 0;
    let dir = -1; // -1 = drifting left (scrolling down), 1 = drifting right
    let boost = 0;
    let running = false;

    const tick = (_time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs, 50) / 1000;
      boost *= Math.exp(-dt * 3);
      const speed = (baseSpeed + boost) * hover.k;
      pos = gsap.utils.wrap(-50, 0, pos + dir * speed * dt);
      setX(pos);
      setSkew(gsap.utils.clamp(-9, 9, dir * boost * 0.55));
    };

    const start = () => {
      if (running) return;
      running = true;
      gsap.ticker.add(tick);
    };
    const stop = () => {
      if (!running) return;
      running = false;
      gsap.ticker.remove(tick);
    };

    const st = ScrollTrigger.create({
      trigger: wrap,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => (self.isActive ? start() : stop()),
      onUpdate: (self) => {
        dir = self.direction === 1 ? -1 : 1;
        boost = Math.max(boost, gsap.utils.clamp(0, 16, Math.abs(self.getVelocity()) / 170));
      },
    });

    const onEnter = () => gsap.to(hover, { k: 0.2, duration: 0.8, ease: 'power3.out', overwrite: true });
    const onLeave = () => gsap.to(hover, { k: 1, duration: 1.1, ease: 'power2.inOut', overwrite: true });
    wrap.addEventListener('pointerenter', onEnter);
    wrap.addEventListener('pointerleave', onLeave);

    return () => {
      stop();
      st.kill();
      gsap.killTweensOf(hover);
      wrap.removeEventListener('pointerenter', onEnter);
      wrap.removeEventListener('pointerleave', onLeave);
    };
  }, [baseSpeed]);

  const renderCopy = (copy: number) => (
    <div key={copy} className="flex shrink-0 items-center">
      {items.map((item, idx) => (
        <span key={`${copy}-${item}`} className="flex items-center">
          <span
            className={`px-[0.32em] font-display font-bold tracking-[-0.045em] ${
              idx % 2 === 1 ? 'text-outline' : 'text-[#0C2B22]'
            }`}
          >
            {item}
          </span>
          <span className="inline-block h-[0.16em] w-[0.16em] shrink-0 rounded-full bg-[#3C554E]" />
        </span>
      ))}
    </div>
  );

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="relative z-10 select-none overflow-hidden border-y border-[#0C2B22]/12 py-5 text-[clamp(2.6rem,7.5vw,6.25rem)] leading-[1.05] sm:py-7"
    >
      <div ref={trackRef} className="flex w-max will-change-transform">
        {renderCopy(0)}
        {renderCopy(1)}
      </div>
    </div>
  );
}
