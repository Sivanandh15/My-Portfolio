import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { SplitText } from 'gsap/SplitText';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { APPROACH_TRANSFORMS } from '../data/portfolioData';
import { useScrollReveal } from '../utils/useScrollReveal';
import { AutomationArchitecturePanel } from './AutomationArchitecturePanel';

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, MotionPathPlugin, SplitText, ScrambleTextPlugin);

const CURVE_Y = [73, 220, 367];

function getLeftCircuitPath(y: number): string {
  if (y === 220) return 'M 240 220 L 495 220';
  const dir = y < 220 ? 1 : -1;
  return `M 240 ${y} L 364 ${y} Q 382 ${y} 393 ${y + dir * 16} L 461 ${220 - dir * 16} Q 471 220 489 220 L 495 220`;
}

function getRightCircuitPath(y: number): string {
  if (y === 220) return 'M 505 220 L 760 220';
  const dir = y < 220 ? 1 : -1;
  return `M 505 220 L 511 220 Q 529 220 539 ${220 - dir * 16} L 607 ${y + dir * 16} Q 618 ${y} 636 ${y} L 760 ${y}`;
}

const MOBILE_LEFT_PATH =
  'M 60 0 L 60 9 Q 60 14 55 17 L 52 19 Q 48 22 52 25 L 55 27 Q 60 30 60 34';
const MOBILE_RIGHT_PATH =
  'M 60 42 L 60 46 Q 60 50 65 53 L 68 55 Q 72 58 68 61 L 65 63 Q 60 66 60 76';

export function ApproachSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const bgGridRef = useRef<HTMLDivElement>(null);
  const bgGrid2Ref = useRef<HTMLDivElement>(null);
  const diagramRef = useRef<HTMLDivElement>(null);
  const hubRef = useRef<HTMLDivElement>(null);
  const orbitRef = useRef<HTMLDivElement>(null);
  const hubCounterRef = useRef<HTMLSpanElement>(null);
  const cycleIndexRef = useRef(0);
  const hoverPulseTlRef = useRef<gsap.core.Timeline | null>(null);

  const [hoveredRow, setHoveredRow] = useState<number | null>(null);

  useScrollReveal(sectionRef);

  // SplitText kinetic reveal on section heading
  useEffect(() => {
    const titleEl = titleRef.current;
    if (!titleEl) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let split: SplitText | null = null;
    let played = false;

    const ctx = gsap.context(() => {
      split = SplitText.create(titleEl, {
        type: 'words,chars',
        mask: 'words',
      });

      const play = () => {
        if (played || !split) return;
        played = true;
        gsap.fromTo(
          split.words,
          { yPercent: 110, rotateX: -45, opacity: 0, transformPerspective: 900 },
          {
            yPercent: 0,
            rotateX: 0,
            opacity: 1,
            transformPerspective: 900,
            duration: 0.78,
            stagger: 0.055,
            ease: 'expo.out',
            clearProps: 'transform,opacity',
          }
        );
      };

      const rect = titleEl.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        play();
      } else {
        gsap.set(split.words, {
          yPercent: 110,
          rotateX: -45,
          opacity: 0,
          transformPerspective: 900,
        });
        ScrollTrigger.create({
          trigger: titleEl,
          start: 'top 90%',
          once: true,
          onEnter: play,
        });
      }
    }, titleEl);

    return () => {
      ctx.revert();
      split?.revert();
    };
  }, []);

  // Scroll-scrubbed DrawSVG curves + MotionPath orbs + Friction/Outcome card entrances
  useEffect(() => {
    const section = sectionRef.current;
    const diagram = diagramRef.current;
    if (!section || !diagram) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      if (bgGridRef.current) {
        gsap.fromTo(
          bgGridRef.current,
          { y: -32 },
          {
            y: 32,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      if (bgGrid2Ref.current) {
        gsap.fromTo(
          bgGrid2Ref.current,
          { y: 20 },
          {
            y: -20,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      // Staggered Friction (left) & Outcome (right) card entrances + IO fallback
      const frictionCards = gsap.utils.toArray<HTMLElement>('[data-friction-card]');
      const outcomeCards = gsap.utils.toArray<HTMLElement>('[data-outcome-card]');
      const revealedCards = new WeakSet<HTMLElement>();

      const revealPair = (idx: number) => {
        const f = frictionCards[idx];
        const o = outcomeCards[idx];
        if (f && !revealedCards.has(f)) {
          revealedCards.add(f);
          gsap.to(f, {
            x: 0,
            opacity: 1,
            duration: 0.65,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          });
        }
        if (o && !revealedCards.has(o)) {
          revealedCards.add(o);
          gsap.to(o, {
            x: 0,
            opacity: 1,
            duration: 0.65,
            delay: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          });
          const outcomeBar = o.querySelector<HTMLElement>('[data-outcome-bar]');
          if (outcomeBar) {
            gsap.fromTo(
              outcomeBar,
              { scaleY: 0, transformOrigin: 'top' },
              {
                scaleY: 1,
                transformOrigin: 'top',
                duration: 0.5,
                ease: 'power2.out',
                delay: 0.4,
              }
            );
          }
        }
      };

      frictionCards.forEach((f, idx) => {
        const o = outcomeCards[idx];
        const outcomeBar = o?.querySelector<HTMLElement>('[data-outcome-bar]');
        if (outcomeBar) {
          gsap.set(outcomeBar, { scaleY: 0, transformOrigin: 'top' });
        }

        const rect = f.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.94) {
          gsap.set(f, { x: -24, opacity: 0 });
          if (o) gsap.set(o, { x: 24, opacity: 0 });
          revealPair(idx);
        } else {
          gsap.set(f, { x: -28, opacity: 0 });
          if (o) gsap.set(o, { x: 28, opacity: 0 });
          ScrollTrigger.create({
            trigger: f,
            start: 'top 90%',
            once: true,
            onEnter: () => revealPair(idx),
          });
        }
      });

      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const idx = Number((entry.target as HTMLElement).dataset.rowIndex);
              if (!Number.isNaN(idx)) revealPair(idx);
            }
          });
        },
        { threshold: 0.1 }
      );
      frictionCards.forEach((f) => io.observe(f));

      return () => {
        io.disconnect();
      };
    }, diagram);

    const mm = gsap.matchMedia(diagram);

    // Desktop horizontal circuit curves + MotionPath orbs + central System hub
    mm.add('(min-width: 1024px)', () => {
      const leftPaths = gsap.utils.toArray<SVGPathElement>('[data-approach-left]');
      const rightPaths = gsap.utils.toArray<SVGPathElement>('[data-approach-right]');
      const scrollOrbs = gsap.utils.toArray<SVGGElement>('[data-approach-orb]');

      gsap.set([...leftPaths, ...rightPaths], { drawSVG: '0% 0%' });

      const drawTl = gsap.timeline({
        scrollTrigger: {
          trigger: diagram,
          start: 'top 84%',
          end: 'center 52%',
          scrub: 0.65,
          invalidateOnRefresh: true,
        },
      });

      drawTl.to(leftPaths, {
        drawSVG: '0% 100%',
        stagger: 0.06,
        duration: 0.5,
        ease: 'none',
      });

      drawTl.to(
        rightPaths,
        {
          drawSVG: '0% 100%',
          stagger: 0.06,
          duration: 0.5,
          ease: 'none',
        },
        0.38
      );

      // Scrubbed orbs riding along the right output curves as they draw
      rightPaths.forEach((path, i) => {
        const orb = scrollOrbs[i];
        if (!orb) return;
        drawTl.fromTo(
          orb,
          { opacity: 0, scale: 0.5 },
          {
            opacity: 1,
            scale: 1,
            duration: 0.12,
            motionPath: {
              path,
              align: path,
              alignOrigin: [0.5, 0.5],
            },
          },
          0.38 + i * 0.06
        );
        drawTl.to(
          orb,
          {
            motionPath: {
              path,
              align: path,
              alignOrigin: [0.5, 0.5],
              start: 0.15,
              end: 1,
            },
            duration: 0.42,
            ease: 'none',
          },
          0.46 + i * 0.06
        );
        drawTl.to(orb, { opacity: 0, duration: 0.08 }, 0.84 + i * 0.06);
      });

      if (hubRef.current) {
        gsap.fromTo(
          hubRef.current,
          { scale: 0.5, opacity: 0 },
          {
            scale: 1,
            opacity: 1,
            duration: 0.7,
            ease: 'back.out(1.8)',
            scrollTrigger: {
              trigger: diagram,
              start: 'top 82%',
              once: true,
            },
          }
        );
      }

      if (orbitRef.current) {
        const orbitTween = gsap.to(orbitRef.current, {
          rotation: 360,
          duration: 18,
          repeat: -1,
          ease: 'none',
          paused: true,
        });
        ScrollTrigger.create({
          trigger: diagram,
          start: 'top bottom',
          end: 'bottom top',
          onEnter: () => orbitTween.play(),
          onEnterBack: () => orbitTween.play(),
          onLeave: () => orbitTween.pause(),
          onLeaveBack: () => orbitTween.pause(),
        });
      }
    });

    // Mobile vertical circuit curves + MotionPath orbs + System micro-hubs
    mm.add('(max-width: 1023px)', () => {
      const rows = gsap.utils.toArray<HTMLElement>('[data-approach-row]');

      rows.forEach((row, idx) => {
        const leftPath = row.querySelector<SVGPathElement>(
          `[data-approach-mobile-left="${idx}"]`
        );
        const rightPath = row.querySelector<SVGPathElement>(
          `[data-approach-mobile-right="${idx}"]`
        );
        const orb = row.querySelector<SVGGElement>(
          `[data-approach-mobile-orb="${idx}"]`
        );
        const mobileHub = row.querySelector<HTMLElement>(
          `[data-mobile-hub="${idx}"]`
        );
        const mobileOrbit = row.querySelector<HTMLElement>(
          `[data-mobile-orbit="${idx}"]`
        );

        if (leftPath && rightPath) {
          gsap.set([leftPath, rightPath], { drawSVG: '0% 0%' });

          const rowTl = gsap.timeline({
            scrollTrigger: {
              trigger: row,
              start: 'top 86%',
              end: 'center 54%',
              scrub: 0.6,
              invalidateOnRefresh: true,
            },
          });

          rowTl.to(leftPath, {
            drawSVG: '0% 100%',
            duration: 0.45,
            ease: 'none',
          });

          rowTl.to(
            rightPath,
            {
              drawSVG: '0% 100%',
              duration: 0.5,
              ease: 'none',
            },
            0.42
          );

          if (orb) {
            rowTl.fromTo(
              orb,
              { opacity: 0, scale: 0.5 },
              {
                opacity: 1,
                scale: 1,
                duration: 0.1,
                motionPath: {
                  path: rightPath,
                  align: rightPath,
                  alignOrigin: [0.5, 0.5],
                },
              },
              0.42
            );
            rowTl.to(
              orb,
              {
                motionPath: {
                  path: rightPath,
                  align: rightPath,
                  alignOrigin: [0.5, 0.5],
                  start: 0.1,
                  end: 1,
                },
                duration: 0.44,
                ease: 'none',
              },
              0.48
            );
            rowTl.to(orb, { opacity: 0, duration: 0.08 }, 0.88);
          }
        }

        if (mobileHub) {
          gsap.fromTo(
            mobileHub,
            { scale: 0.5, opacity: 0 },
            {
              scale: 1,
              opacity: 1,
              duration: 0.65,
              ease: 'back.out(1.8)',
              scrollTrigger: {
                trigger: row,
                start: 'top 84%',
                once: true,
              },
            }
          );
        }

        if (mobileOrbit) {
          const mOrbitTween = gsap.to(mobileOrbit, {
            rotation: 360,
            duration: 18,
            repeat: -1,
            ease: 'none',
            paused: true,
          });
          ScrollTrigger.create({
            trigger: row,
            start: 'top bottom',
            end: 'bottom top',
            onEnter: () => mOrbitTween.play(),
            onEnterBack: () => mOrbitTween.play(),
            onLeave: () => mOrbitTween.pause(),
            onLeaveBack: () => mOrbitTween.pause(),
          });
        }
      });
    });

    return () => {
      hoverPulseTlRef.current?.kill();
      mm.revert();
      ctx.revert();
    };
  }, []);

  // Central System hub counter — ScrambleText tween on active row signal or idle 01→04 cycle
  useEffect(() => {
    const el = hubCounterRef.current;
    if (!el) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scrambleTo = (idx: number) => {
      const target = String(idx + 1).padStart(2, '0');
      if (reduceMotion) {
        el.textContent = target;
        return;
      }
      gsap.to(el, {
        duration: 0.35,
        overwrite: true,
        scrambleText: {
          text: target,
          chars: '0123456789',
          speed: 0.75,
        },
      });
    };

    if (hoveredRow !== null) {
      cycleIndexRef.current = hoveredRow;
      scrambleTo(hoveredRow);
      return () => {
        gsap.killTweensOf(el);
      };
    }

    if (reduceMotion) {
      el.textContent = '01';
      return;
    }

    // Ensure clean 2-digit text if an earlier hover scramble was killed mid-flight
    el.textContent = String(cycleIndexRef.current + 1).padStart(2, '0');

    let isVisible = false;
    const diagramEl = diagramRef.current;
    const io = diagramEl
      ? new IntersectionObserver(
          (entries) => {
            isVisible = Boolean(entries[0]?.isIntersecting);
          },
          { threshold: 0.05 }
        )
      : null;
    if (diagramEl && io) io.observe(diagramEl);

    const intervalId = window.setInterval(() => {
      if (!isVisible) return;
      cycleIndexRef.current = (cycleIndexRef.current + 1) % APPROACH_TRANSFORMS.length;
      scrambleTo(cycleIndexRef.current);
    }, 2200);

    return () => {
      io?.disconnect();
      window.clearInterval(intervalId);
      gsap.killTweensOf(el);
    };
  }, [hoveredRow]);

  // Hovering or tapping any Friction or Outcome card fires a MotionPath pulse through the System hub
  const triggerHoverSignal = (idx: number) => {
    setHoveredRow(idx);
    const diagram = diagramRef.current;
    if (!diagram) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    hoverPulseTlRef.current?.kill();

    const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
    const leftPath = diagram.querySelector<SVGPathElement>(
      isDesktop
        ? `[data-approach-left="${idx}"]`
        : `[data-approach-mobile-left="${idx}"]`
    );
    const rightPath = diagram.querySelector<SVGPathElement>(
      isDesktop
        ? `[data-approach-right="${idx}"]`
        : `[data-approach-mobile-right="${idx}"]`
    );
    const hoverOrb = diagram.querySelector<SVGGElement>(
      isDesktop ? '[data-hover-orb]' : `[data-mobile-hover-orb="${idx}"]`
    );
    if (!leftPath || !rightPath || !hoverOrb) return;

    const tl = gsap.timeline();
    tl.set(hoverOrb, { opacity: 1, scale: 0.9 })
      .to(hoverOrb, {
        motionPath: {
          path: leftPath,
          align: leftPath,
          alignOrigin: [0.5, 0.5],
        },
        duration: 0.42,
        ease: 'power2.in',
      })
      .to(hoverOrb, {
        motionPath: {
          path: rightPath,
          align: rightPath,
          alignOrigin: [0.5, 0.5],
        },
        duration: 0.48,
        ease: 'power2.out',
      })
      .to(hoverOrb, { opacity: 0, scale: 0.4, duration: 0.16 });

    hoverPulseTlRef.current = tl;
  };

  return (
    <section
      id="automation"
      ref={sectionRef}
      className="relative overflow-x-clip bg-[#F9F7F2] px-6 py-24 text-[#0C2B22] sm:px-10 sm:py-32"
    >
      <div
        ref={bgGridRef}
        aria-hidden="true"
        className="editorial-grid pointer-events-none absolute -inset-y-12 inset-x-0 opacity-60"
      />
      <div
        ref={bgGrid2Ref}
        data-bg-layer-2
        aria-hidden="true"
        className="editorial-grid pointer-events-none absolute -inset-y-12 inset-x-0 opacity-25"
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Header */}
        <div className="border-t border-[#0C2B22]/12 pt-12">
          <div data-reveal className="mb-4 flex items-center gap-2.5">
            <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#0C2B22]/20 bg-[#3C554E]/15">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3C554E]" />
            </span>
            <span className="font-mono-label text-xs uppercase tracking-[0.22em] text-[#0C2B22]/70">
              04 / Methodology
            </span>
          </div>

          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <h2
              ref={titleRef}
              className="max-w-4xl font-display text-[clamp(2rem,4.8vw,3.9rem)] font-bold leading-[1.04] tracking-[-0.035em] text-[#0C2B22]"
            >
              How systems ship
              <span
                aria-hidden="true"
                className="ml-[0.08em] inline-block h-[0.18em] w-[0.18em] rounded-full bg-[#3C554E] align-baseline"
              />
              <span className="sr-only">.</span>
            </h2>

            <p className="max-w-sm text-sm leading-relaxed text-[#0C2B22]/65">
              Hover or tap any phase node to trace the telemetry bus from operational audit into hardened execution.
            </p>
          </div>
        </div>

        {/* Desktop Schematic Lane Telemetry Header */}
        <div
          aria-hidden="true"
          className="mt-12 hidden items-center px-3 font-mono-label text-[10px] uppercase tracking-[0.22em] text-[#0C2B22]/50 lg:grid lg:grid-cols-[1fr_140px_1fr] lg:gap-4"
        >
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0C2B22]/35" />
            <span>Bus // Operational Input</span>
          </div>
          <div className="text-center text-[#0C2B22]/65">Core // System Bus</div>
          <div className="flex items-center justify-end gap-2">
            <span>Output // Verified Execution</span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#0C2B22] ring-1 ring-[#3C554E]/35" />
          </div>
        </div>

        {/* Animated Diagram & Transformation Grid */}
        <div ref={diagramRef} className="relative mt-10 lg:mt-4">
          {/* Desktop Scroll-Scrubbed Connecting SVG Lines */}
          <svg
            className="pointer-events-none absolute inset-0 z-0 hidden h-full w-full lg:block"
            viewBox="0 0 1000 440"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Base subtle circuit tracks + hardware via pads */}
            {CURVE_Y.map((y, idx) => {
              const leftD = getLeftCircuitPath(y);
              const rightD = getRightCircuitPath(y);
              const isRowHovered = hoveredRow === idx;
              return (
                <g key={`track-${y}`}>
                  <path
                    d={leftD}
                    fill="none"
                    stroke="rgba(12,43,34,0.1)"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d={rightD}
                    fill="none"
                    stroke="rgba(12,43,34,0.14)"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />

                  {/* Inflection solder via pads */}
                  <circle
                    cx="364"
                    cy={y}
                    r="2.6"
                    fill="#F9F7F2"
                    stroke={isRowHovered ? '#0C2B22' : 'rgba(12,43,34,0.35)'}
                    strokeWidth="1.2"
                  />
                  <circle
                    cx="636"
                    cy={y}
                    r="2.8"
                    fill="#0C2B22"
                    stroke="var(--color-signal, #B8C8C0)"
                    strokeWidth="1.2"
                    strokeOpacity={isRowHovered ? '1' : '0.5'}
                  />

                  {/* Active DrawSVG left input PCB traces */}
                  <path
                    data-approach-left={idx}
                    d={leftD}
                    fill="none"
                    stroke={isRowHovered ? '#0C2B22' : 'rgba(12,43,34,0.34)'}
                    strokeWidth={isRowHovered ? '2.2' : '1.6'}
                    strokeLinejoin="round"
                    className="transition-colors duration-300"
                  />

                  {/* Active DrawSVG right output PCB traces */}
                  <path
                    data-approach-right={idx}
                    d={rightD}
                    fill="none"
                    stroke={isRowHovered ? '#0C2B22' : '#3C554E'}
                    strokeWidth={isRowHovered ? '3' : '2.2'}
                    strokeOpacity={
                      hoveredRow === null
                        ? '0.9'
                        : isRowHovered
                          ? '1'
                          : '0.32'
                    }
                    strokeLinejoin="round"
                    className="transition-[stroke,stroke-width,stroke-opacity] duration-300"
                  />

                  {/* Scroll-scrubbed traveling signal orb */}
                  <g data-approach-orb opacity="0">
                    <circle r="7.5" fill="rgba(60,85,78,0.32)" />
                    <circle r="4.2" fill="#0C2B22" />
                    <circle r="2" fill="#F9F7F2" />
                  </g>
                </g>
              );
            })}

            {/* Hover-triggered signal orb */}
            <g data-hover-orb opacity="0">
              <circle r="9.5" fill="rgba(60,85,78,0.36)" />
              <circle r="4.8" fill="#0C2B22" />
              <circle r="2.2" fill="#F9F7F2" />
            </g>
          </svg>

          {/* Central Hub Badge on Desktop */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 z-20 hidden -translate-x-1/2 -translate-y-1/2 lg:block"
            aria-hidden="true"
          >
            <div
              ref={hubRef}
              className={`relative flex h-[72px] w-[72px] items-center justify-center rounded-full border bg-gradient-to-b from-[#0D2E23] to-[#05120E] transition-all duration-300 ${
                hoveredRow !== null
                  ? 'scale-105 border-signal shadow-[0_12px_36px_rgba(5,18,14,0.38),0_0_26px_rgba(184,200,192,0.28)]'
                  : 'border-signal/50 shadow-[0_8px_28px_rgba(5,18,14,0.28),0_0_18px_rgba(184,200,192,0.16)]'
              }`}
            >
              <div
                ref={orbitRef}
                className="pointer-events-none absolute -inset-2.5 rounded-full border border-dashed border-[#0C2B22]/35"
              />
              <span className="pointer-events-none absolute inset-2 rounded-full border border-signal/25" />
              <span className="pointer-events-none absolute inset-x-3 h-px bg-signal/15" />
              <span className="pointer-events-none absolute inset-y-3 w-px bg-signal/15" />

              <div className="relative flex h-6 w-6 items-center justify-center rounded-full border border-signal/35 bg-signal/12">
                <div className="h-3 w-3 rounded-full bg-[#F9F7F2] shadow-[0_0_12px_rgba(249,247,242,0.75)] dot-breathe" />
              </div>

              <span className="absolute left-1/2 top-full mt-2.5 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-signal/35 bg-[#05120E] px-2.5 py-0.5 font-mono-label text-[9px] uppercase tracking-[0.2em] text-[#F9F7F2] shadow-md">
                <span className="h-1.5 w-1.5 rounded-full bg-signal" />
                <span>System</span>
                <span className="text-signal/45">·</span>
                <span
                  ref={hubCounterRef}
                  data-hub-counter
                  className="font-semibold tabular-nums text-[#F9F7F2]"
                >
                  01
                </span>
              </span>
            </div>
          </div>

          <div className="relative z-10 space-y-5 lg:space-y-4">
            {APPROACH_TRANSFORMS.map((item, idx) => {
              const isRowHovered = hoveredRow === idx;
              return (
                <div
                  key={item.id}
                  data-approach-row
                  onMouseLeave={() => setHoveredRow(null)}
                  className="grid items-center gap-0 rounded-2xl border border-[#0C2B22]/12 bg-[#F9F7F2]/80 p-4 transition-colors sm:p-5 lg:grid-cols-[1fr_140px_1fr] lg:gap-4 lg:border-transparent lg:bg-transparent lg:p-3"
                >
                  {/* Before node */}
                  <div
                    data-friction-card
                    data-row-index={idx}
                    onMouseEnter={() => triggerHoverSignal(idx)}
                    onClick={() => triggerHoverSignal(idx)}
                    className={`relative flex cursor-pointer items-center justify-between overflow-hidden rounded-2xl border bg-[#F9F7F2]/95 px-5 py-4 backdrop-blur-xs transition-[border-color,box-shadow] duration-300 lg:max-w-[320px] lg:cursor-default ${
                      isRowHovered
                        ? 'border-[#0C2B22]/45 shadow-[0_10px_28px_rgba(12,43,34,0.1)]'
                        : 'border-[#0C2B22]/15 shadow-xs hover:border-[#0C2B22]/30'
                    }`}
                  >
                    <div>
                      <span className="inline-flex items-center gap-1.5 font-mono-label text-[10px] uppercase tracking-[0.18em] text-[#0C2B22]/60">
                        <span className="text-[#3C554E]">IN //</span>
                        <span>Phase {item.index}</span>
                      </span>
                      <p className="mt-1 font-display text-lg font-medium text-[#0C2B22]">
                        {item.before}
                      </p>
                    </div>

                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${
                        isRowHovered
                          ? 'border-[#0C2B22]/35 bg-[#3C554E]/15'
                          : 'border-[#0C2B22]/12 bg-[#0C2B22]/[0.04]'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full transition-colors ${
                          isRowHovered
                            ? 'bg-[#0C2B22] ring-2 ring-[#3C554E]/40'
                            : 'bg-[#0C2B22]/25'
                        }`}
                      />
                    </span>
                  </div>

                  {/* Mobile DrawSVG + MotionPath vertical circuit conduit & System hub */}
                  <div
                    className="relative flex h-[76px] items-center justify-center lg:hidden"
                    aria-hidden="true"
                  >
                    <svg
                      viewBox="0 0 120 76"
                      className="h-[76px] w-[120px] overflow-visible"
                    >
                      {/* Base tracks */}
                      <path
                        d={MOBILE_LEFT_PATH}
                        fill="none"
                        stroke="rgba(12,43,34,0.12)"
                        strokeWidth="1.5"
                      />
                      <path
                        d={MOBILE_RIGHT_PATH}
                        fill="none"
                        stroke="rgba(12,43,34,0.16)"
                        strokeWidth="2"
                      />

                      {/* Active DrawSVG top input bus */}
                      <path
                        data-approach-mobile-left={idx}
                        d={MOBILE_LEFT_PATH}
                        fill="none"
                        stroke={
                          isRowHovered ? '#0C2B22' : 'rgba(12,43,34,0.34)'
                        }
                        strokeWidth={isRowHovered ? '2.2' : '1.6'}
                        className="transition-colors duration-300"
                      />

                      {/* Active DrawSVG bottom output bus */}
                      <path
                        data-approach-mobile-right={idx}
                        d={MOBILE_RIGHT_PATH}
                        fill="none"
                        stroke={isRowHovered ? '#0C2B22' : '#3C554E'}
                        strokeWidth={isRowHovered ? '2.8' : '2.2'}
                        strokeOpacity={isRowHovered ? '1' : '0.88'}
                        className="transition-[stroke,stroke-width,stroke-opacity] duration-300"
                      />

                      {/* Scroll-scrubbed traveling orb */}
                      <g data-approach-mobile-orb={idx} opacity="0">
                        <circle r="6" fill="rgba(60,85,78,0.34)" />
                        <circle r="3.4" fill="#0C2B22" />
                        <circle r="1.5" fill="#F9F7F2" />
                      </g>

                      {/* Tap/hover-triggered signal orb */}
                      <g data-mobile-hover-orb={idx} opacity="0">
                        <circle r="7.5" fill="rgba(60,85,78,0.38)" />
                        <circle r="4" fill="#0C2B22" />
                        <circle r="1.8" fill="#F9F7F2" />
                      </g>
                    </svg>

                    {/* Mobile Center System Hub Badge */}
                    <div
                      data-mobile-hub={idx}
                      className={`pointer-events-none absolute left-1/2 top-1/2 z-10 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-gradient-to-b from-[#0D2E23] to-[#05120E] shadow-md transition-all duration-300 ${
                        isRowHovered
                          ? 'scale-110 border-signal shadow-[0_0_16px_rgba(184,200,192,0.32)]'
                          : 'border-signal/50 shadow-[#0C2B22]/20'
                      }`}
                    >
                      <div
                        data-mobile-orbit={idx}
                        className="pointer-events-none absolute -inset-1 rounded-full border border-dashed border-[#0C2B22]/35"
                      />
                      <div className="h-2.5 w-2.5 rounded-full bg-[#F9F7F2] shadow-[0_0_8px_rgba(249,247,242,0.65)] dot-breathe" />
                    </div>
                  </div>

                  {/* Spacer for desktop SVG curves */}
                  <div className="hidden lg:block" />

                  {/* After node */}
                  <div
                    data-outcome-card
                    data-row-index={idx}
                    onMouseEnter={() => triggerHoverSignal(idx)}
                    onClick={() => triggerHoverSignal(idx)}
                    className={`relative flex cursor-pointer items-center justify-between overflow-hidden rounded-2xl border bg-gradient-to-br from-[#0B241C] via-[#061611] to-[#05120E] px-5 py-4 text-[#F9F7F2] transition-[border-color,box-shadow] duration-300 lg:ml-auto lg:w-full lg:max-w-[340px] lg:cursor-default ${
                      isRowHovered
                        ? 'border-signal/65 shadow-[0_14px_34px_rgba(5,18,14,0.32),0_0_24px_rgba(184,200,192,0.2)]'
                        : 'border-signal/25 shadow-lg shadow-[#0C2B22]/15'
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-signal/50 to-transparent"
                    />
                    <div
                      data-outcome-bar
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 w-[3px] bg-gradient-to-b from-signal/35 via-signal to-signal/35 transition-opacity duration-300 ${
                        isRowHovered ? 'opacity-100' : 'opacity-70'
                      }`}
                    />
                    <div className="pr-3">
                      <span className="font-mono-label text-[10px] uppercase tracking-[0.2em] text-signal">
                        {item.index} · Execution
                      </span>
                      <p className="mt-1 font-display text-lg font-semibold leading-snug text-[#F9F7F2]">
                        {item.statement}
                      </p>
                    </div>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                        isRowHovered
                          ? 'scale-110 border-signal/55 bg-signal/18'
                          : 'border-signal/25 bg-signal/10'
                      }`}
                    >
                      <span className="h-2 w-2 rounded-full bg-[#F9F7F2] shadow-[0_0_8px_rgba(249,247,242,0.65)]" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Interactive 7-Stage Workflow Architecture */}
        <AutomationArchitecturePanel />
      </div>
    </section>
  );
}
