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
      className="relative overflow-x-clip bg-[#F2F3EC] px-6 py-24 text-[#171D1A] sm:px-10 sm:py-32"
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
        <div className="border-t border-[#171D1A]/12 pt-12">
          <div data-reveal className="mb-4 flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-[#B5D83D] ring-1 ring-[#171D1A]/20" />
            <span className="font-mono-label text-xs uppercase tracking-[0.22em] text-[#171D1A]/65">
              04 / My Approach
            </span>
          </div>

          <h2
            ref={titleRef}
            className="max-w-4xl font-display text-[clamp(2rem,4.8vw,3.9rem)] font-bold leading-[1.04] tracking-[-0.035em] text-[#171D1A]"
          >
            How I work
            <span
              aria-hidden="true"
              className="ml-[0.08em] inline-block h-[0.18em] w-[0.18em] rounded-full bg-[#B5D83D] align-baseline"
            />
            <span className="sr-only">.</span>
          </h2>
        </div>

        {/* Animated Diagram & Transformation Grid */}
        <div ref={diagramRef} className="relative mt-14">
          {/* Desktop Scroll-Scrubbed Connecting SVG Lines */}
          <svg
            className="pointer-events-none absolute inset-0 z-0 hidden h-full w-full lg:block"
            viewBox="0 0 1000 440"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Base subtle circuit tracks */}
            {CURVE_Y.map((y, idx) => (
              <g key={`track-${y}`}>
                <path
                  d={`M 240 ${y} C 385 ${y}, 420 220, 495 220`}
                  fill="none"
                  stroke="rgba(23,29,26,0.08)"
                  strokeWidth="1.5"
                />
                <path
                  d={`M 505 220 C 580 220, 615 ${y}, 760 ${y}`}
                  fill="none"
                  stroke="rgba(181,216,61,0.28)"
                  strokeWidth="2"
                />

                {/* Active DrawSVG left input curves */}
                <path
                  data-approach-left={idx}
                  d={`M 240 ${y} C 385 ${y}, 420 220, 495 220`}
                  fill="none"
                  stroke={
                    hoveredRow === idx ? '#171D1A' : 'rgba(23,29,26,0.28)'
                  }
                  strokeWidth={hoveredRow === idx ? '2' : '1.5'}
                  className="transition-colors duration-300"
                />

                {/* Active DrawSVG right output curves */}
                <path
                  data-approach-right={idx}
                  d={`M 505 220 C 580 220, 615 ${y}, 760 ${y}`}
                  fill="none"
                  stroke="#B5D83D"
                  strokeWidth={hoveredRow === idx ? '3' : '2.2'}
                  strokeOpacity={
                    hoveredRow === null
                      ? '0.9'
                      : hoveredRow === idx
                        ? '1'
                        : '0.35'
                  }
                  className="transition-[stroke,stroke-width,stroke-opacity] duration-300"
                />

                {/* Scroll-scrubbed traveling orb */}
                <g data-approach-orb opacity="0">
                  <circle r="6" fill="rgba(181,216,61,0.35)" />
                  <circle r="2.8" fill="#171D1A" />
                </g>
              </g>
            ))}

            {/* Hover-triggered signal orb */}
            <g data-hover-orb opacity="0">
              <circle r="8" fill="rgba(181,216,61,0.4)" />
              <circle r="3.6" fill="#171D1A" />
            </g>
          </svg>

          {/* Central Hub Badge on Desktop */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 z-20 hidden -translate-x-1/2 -translate-y-1/2 lg:block"
            aria-hidden="true"
          >
            <div
              ref={hubRef}
              className={`relative flex h-16 w-16 items-center justify-center rounded-full border bg-[#171D1A] shadow-xl transition-[border-color,box-shadow] duration-300 ${
                hoveredRow !== null
                  ? 'scale-105 border-[#B5D83D] shadow-[#B5D83D]/25'
                  : 'border-[#B5D83D]/55 shadow-[#171D1A]/15'
              }`}
            >
              <div
                ref={orbitRef}
                className="pointer-events-none absolute -inset-2 rounded-full border border-dashed border-[#171D1A]/35"
              />
              <div className="h-4 w-4 rounded-full bg-[#B5D83D] dot-breathe" />
              <span className="absolute left-1/2 top-full mt-2.5 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#171D1A]/15 bg-[#171D1A] px-2.5 py-0.5 font-mono-label text-[9px] uppercase tracking-[0.2em] text-[#F2F3EC] shadow-xs">
                <span>System</span>
                <span className="text-[#F2F3EC]/35">·</span>
                <span
                  ref={hubCounterRef}
                  data-hub-counter
                  className="font-semibold tabular-nums text-[#B5D83D]"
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
                  className="grid items-center gap-0 rounded-2xl border border-[#171D1A]/12 bg-white p-4 transition-colors sm:p-5 lg:grid-cols-[1fr_140px_1fr] lg:gap-4 lg:border-transparent lg:bg-transparent lg:p-3"
                >
                  {/* Before node */}
                  <div
                    data-friction-card
                    data-row-index={idx}
                    onMouseEnter={() => triggerHoverSignal(idx)}
                    onClick={() => triggerHoverSignal(idx)}
                    className={`flex cursor-pointer items-center justify-between rounded-2xl border bg-white px-5 py-4 transition-[border-color,box-shadow] duration-300 lg:max-w-[320px] lg:cursor-default ${
                      isRowHovered
                        ? 'border-[#171D1A]/40 shadow-md shadow-[#171D1A]/8'
                        : 'border-[#171D1A]/12 shadow-xs hover:border-[#171D1A]/25'
                    }`}
                  >
                    <div>
                      <span className="font-mono-label text-[10px] uppercase tracking-[0.18em] text-[#171D1A]/55">
                        Step {item.index}
                      </span>
                      <p className="mt-1 font-display text-lg font-medium text-[#171D1A]">
                        {item.before}
                      </p>
                    </div>
                    <span
                      className={`h-2.5 w-2.5 rounded-full transition-colors ${
                        isRowHovered ? 'bg-[#B5D83D] ring-1 ring-[#171D1A]/30' : 'bg-[#171D1A]/20'
                      }`}
                    />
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
                        d="M 60 0 C 36 12, 84 22, 60 34"
                        fill="none"
                        stroke="rgba(23,29,26,0.1)"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M 60 42 C 36 54, 84 64, 60 76"
                        fill="none"
                        stroke="rgba(181,216,61,0.3)"
                        strokeWidth="2"
                      />

                      {/* Active DrawSVG top input curve */}
                      <path
                        data-approach-mobile-left={idx}
                        d="M 60 0 C 36 12, 84 22, 60 34"
                        fill="none"
                        stroke={
                          isRowHovered ? '#171D1A' : 'rgba(23,29,26,0.3)'
                        }
                        strokeWidth={isRowHovered ? '2' : '1.5'}
                        className="transition-colors duration-300"
                      />

                      {/* Active DrawSVG bottom output curve */}
                      <path
                        data-approach-mobile-right={idx}
                        d="M 60 42 C 36 54, 84 64, 60 76"
                        fill="none"
                        stroke="#B5D83D"
                        strokeWidth={isRowHovered ? '2.8' : '2.2'}
                        strokeOpacity={isRowHovered ? '1' : '0.88'}
                        className="transition-[stroke,stroke-width,stroke-opacity] duration-300"
                      />

                      {/* Scroll-scrubbed traveling orb */}
                      <g data-approach-mobile-orb={idx} opacity="0">
                        <circle r="5.5" fill="rgba(181,216,61,0.35)" />
                        <circle r="2.6" fill="#171D1A" />
                      </g>

                      {/* Tap/hover-triggered signal orb */}
                      <g data-mobile-hover-orb={idx} opacity="0">
                        <circle r="7" fill="rgba(181,216,61,0.4)" />
                        <circle r="3.2" fill="#171D1A" />
                      </g>
                    </svg>

                    {/* Mobile Center System Hub Badge */}
                    <div
                      data-mobile-hub={idx}
                      className={`pointer-events-none absolute left-1/2 top-1/2 z-10 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-[#171D1A] shadow-md transition-[border-color,box-shadow] duration-300 ${
                        isRowHovered
                          ? 'scale-110 border-[#B5D83D] shadow-[#B5D83D]/25'
                          : 'border-[#B5D83D]/55 shadow-[#171D1A]/15'
                      }`}
                    >
                      <div
                        data-mobile-orbit={idx}
                        className="pointer-events-none absolute -inset-1 rounded-full border border-dashed border-[#171D1A]/35"
                      />
                      <div className="h-2.5 w-2.5 rounded-full bg-[#B5D83D] dot-breathe" />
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
                    className={`relative flex cursor-pointer items-center justify-between overflow-hidden rounded-2xl border bg-[#171D1A] px-5 py-4 text-[#F2F3EC] transition-[border-color,box-shadow] duration-300 lg:ml-auto lg:w-full lg:max-w-[340px] lg:cursor-default ${
                      isRowHovered
                        ? 'border-[#B5D83D]/70 shadow-lg shadow-[#171D1A]/20'
                        : 'border-[#171D1A]/20 shadow-sm'
                    }`}
                  >
                    <div
                      data-outcome-bar
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 w-[3px] bg-[#B5D83D] transition-opacity duration-300 ${
                        isRowHovered ? 'opacity-100' : 'opacity-65'
                      }`}
                    />
                    <div>
                      <span className="font-mono-label text-[10px] uppercase tracking-[0.18em] text-[#B5D83D]">
                        {item.index} · In practice
                      </span>
                      <p className="mt-1 font-display text-lg font-semibold text-[#F2F3EC]">
                        {item.statement}
                      </p>
                    </div>
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full bg-[#B5D83D] transition-transform duration-300 ${
                        isRowHovered ? 'scale-125' : ''
                      }`}
                    />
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
