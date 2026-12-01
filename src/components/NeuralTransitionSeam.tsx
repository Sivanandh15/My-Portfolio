import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface NeuralTransitionSeamProps {
  direction: 'to-dark' | 'to-light';
}

export function NeuralTransitionSeam({ direction }: NeuralTransitionSeamProps) {
  const seamRef = useRef<HTMLDivElement>(null);
  const accentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const seam = seamRef.current;
    const accent = accentRef.current;
    if (!seam || !accent) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        accent,
        { scaleX: 0.25, opacity: 0.5 },
        {
          scaleX: 1,
          opacity: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: seam,
            start: 'top 90%',
            end: 'bottom 35%',
            scrub: 0.4,
          },
        }
      );
    }, seam);

    return () => ctx.revert();
  }, []);

  const isToDark = direction === 'to-dark';
  const topBg = isToDark ? 'bg-[#F2F3EC]' : 'bg-[#171D1A]';
  const bottomBg = isToDark ? 'bg-[#171D1A]' : 'bg-[#F2F3EC]';
  const tickColor = isToDark ? 'bg-[#171D1A]/20' : 'bg-[#F2F3EC]/20';
  const bottomTickColor = isToDark ? 'bg-[#F2F3EC]/20' : 'bg-[#171D1A]/20';

  return (
    <div
      ref={seamRef}
      aria-hidden="true"
      className="relative w-full select-none overflow-hidden"
    >
      {/* Clean solid upper half matching outgoing section */}
      <div className={`h-5 w-full sm:h-6 ${topBg}`}>
        <div className="mx-auto flex h-full max-w-6xl items-end justify-between px-6 sm:px-10">
          <span className={`h-2 w-px ${tickColor}`} />
          <span className={`h-2 w-px ${tickColor}`} />
          <span className={`h-2 w-px ${tickColor}`} />
        </div>
      </div>

      {/* Crisp 1px architectural boundary with centered #B5D83D accent bar */}
      <div className={`relative h-px w-full ${isToDark ? 'bg-[#171D1A]/15' : 'bg-[#F2F3EC]/15'}`}>
        <div className="mx-auto flex h-full max-w-6xl items-center justify-center px-6 sm:px-10">
          <div
            ref={accentRef}
            className="h-[2px] w-24 origin-center bg-[#B5D83D] sm:w-36"
          />
        </div>
      </div>

      {/* Clean solid lower half matching incoming section */}
      <div className={`h-5 w-full sm:h-6 ${bottomBg}`}>
        <div className="mx-auto flex h-full max-w-6xl items-start justify-between px-6 sm:px-10">
          <span className={`h-2 w-px ${bottomTickColor}`} />
          <span className={`h-2 w-px ${bottomTickColor}`} />
          <span className={`h-2 w-px ${bottomTickColor}`} />
        </div>
      </div>
    </div>
  );
}
