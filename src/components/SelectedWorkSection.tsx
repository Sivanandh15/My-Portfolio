import {
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { SplitText } from 'gsap/SplitText';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Play,
  RotateCcw,
} from 'lucide-react';
import { PROJECT_CONCEPTS, type ProjectConcept } from '../data/portfolioData';
import { useScrollReveal } from '../utils/useScrollReveal';
import { useLenisScroll } from '../hooks/useLenisScroll';
import { ProjectDetailModal } from './ProjectDetailModal';
import { ProjectNeuralAccent } from './ProjectNeuralAccent';

gsap.registerPlugin(
  ScrollTrigger,
  DrawSVGPlugin,
  MotionPathPlugin,
  ScrambleTextPlugin,
  SplitText
);

export function SelectedWorkSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const bgGridRef = useRef<HTMLDivElement>(null);

  const simulatorRef = useRef<HTMLDivElement>(null);
  const pillsWrapRef = useRef<HTMLDivElement>(null);
  const pillIndicatorRef = useRef<HTMLSpanElement>(null);
  const pillBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const checkIconRef = useRef<SVGSVGElement>(null);
  const simTlRef = useRef<gsap.core.Timeline | null>(null);

  const deckPinRef = useRef<HTMLDivElement>(null);
  const deckStageRef = useRef<HTMLDivElement>(null);
  const deckProgressRef = useRef<HTMLDivElement>(null);
  const deckCounterRef = useRef<HTMLSpanElement>(null);
  const mobileDeckProgressRef = useRef<HTMLDivElement>(null);
  const mobileDeckCounterRef = useRef<HTMLSpanElement>(null);
  const deckStRef = useRef<ScrollTrigger | null>(null);

  const cardQuickToRef = useRef<
    WeakMap<
      HTMLElement,
      {
        glowX: gsap.QuickToFunc;
        glowY: gsap.QuickToFunc;
      }
    >
  >(new WeakMap());
  const ctaQuickToRef = useRef<
    WeakMap<HTMLElement, { x: gsap.QuickToFunc; y: gsap.QuickToFunc }>
  >(new WeakMap());

  const [activePipelineId, setActivePipelineId] = useState<string>(
    PROJECT_CONCEPTS[0].id
  );
  const [activeDeckIndex, setActiveDeckIndex] = useState<number>(0);
  const [simStage, setSimStage] = useState<number>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 2
      : 3
  ); // 0: manual, 1: automating, 2: complete, 3: ready
  const [selectedProject, setSelectedProject] = useState<ProjectConcept | null>(
    null
  );
  const { scrollTo } = useLenisScroll();

  useScrollReveal(sectionRef);

  const activeConcept =
    PROJECT_CONCEPTS.find((c) => c.id === activePipelineId) ??
    PROJECT_CONCEPTS[0];

  const killSimulation = useCallback(() => {
    if (simTlRef.current) {
      simTlRef.current.kill();
      simTlRef.current = null;
    }
  }, []);

  const runSimulation = useCallback(
    (conceptOverride?: ProjectConcept) => {
      killSimulation();

      const targetConcept = conceptOverride ?? activeConcept;
      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      const simEl = simulatorRef.current;

      if (prefersReducedMotion || !simEl) {
        setSimStage(2);
        return;
      }

      const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
      const modeAttr = isDesktop ? 'desktop' : 'mobile';

      const path1 = simEl.querySelector<SVGPathElement>(
        `[data-conn="1"][data-mode="${modeAttr}"] [data-circuit-trace]`
      );
      const orb1 = simEl.querySelector<SVGGElement>(
        `[data-conn="1"][data-mode="${modeAttr}"] [data-circuit-orb]`
      );
      const path2 = simEl.querySelector<SVGPathElement>(
        `[data-conn="2"][data-mode="${modeAttr}"] [data-circuit-trace]`
      );
      const orb2 = simEl.querySelector<SVGGElement>(
        `[data-conn="2"][data-mode="${modeAttr}"] [data-circuit-orb]`
      );

      const manualSteps = simEl.querySelectorAll<HTMLElement>(
        '[data-sim-manual-step]'
      );
      const engineLabel = simEl.querySelector<HTMLElement>('[data-sim-engine]');
      const autoSteps = simEl.querySelectorAll<HTMLElement>(
        '[data-sim-auto-step]'
      );
      const autoDots = simEl.querySelectorAll<HTMLElement>(
        '[data-sim-auto-dot]'
      );
      const scanline = simEl.querySelector<HTMLElement>('[data-sim-scanline]');
      const resultSheen = simEl.querySelector<HTMLElement>(
        '[data-sim-result-sheen]'
      );
      const resultSteps = simEl.querySelectorAll<HTMLElement>(
        '[data-sim-result-step]'
      );

      if (path1) gsap.set(path1, { drawSVG: '0% 0%' });
      if (path2) gsap.set(path2, { drawSVG: '0% 0%' });
      if (orb1) gsap.set(orb1, { opacity: 0, scale: 0.6 });
      if (orb2) gsap.set(orb2, { opacity: 0, scale: 0.6 });
      if (checkIconRef.current) gsap.set(checkIconRef.current, { scale: 1 });
      if (scanline) gsap.set(scanline, { xPercent: -120, opacity: 0 });
      if (resultSheen) gsap.set(resultSheen, { xPercent: -120, opacity: 0 });

      setSimStage(0);

      const tl = gsap.timeline({
        defaults: { ease: 'power2.out' },
      });

      // Stage 0: Manual Task steps highlight sequentially
      if (manualSteps.length > 0) {
        tl.fromTo(
          manualSteps,
          { opacity: 0.35, x: -8 },
          {
            opacity: 1,
            x: 0,
            duration: 0.28,
            stagger: 0.08,
            clearProps: 'transform,opacity',
          }
        );
      }

      // DrawSVG circuit conduit 1 + MotionPath energy orb 1 -> 2
      if (path1 && orb1) {
        tl.to(orb1, { opacity: 1, scale: 1, duration: 0.12 }, '+=0.05')
          .to(
            path1,
            { drawSVG: '0% 100%', duration: 0.48, ease: 'power2.inOut' },
            '<'
          )
          .to(
            orb1,
            {
              motionPath: {
                path: path1,
                align: path1,
                alignOrigin: [0.5, 0.5],
              },
              duration: 0.48,
              ease: 'power2.inOut',
            },
            '<'
          )
          .to(orb1, { opacity: 0, scale: 0.5, duration: 0.14 }, '-=0.08');
      }

      tl.call(() => setSimStage(1), [], '-=0.04');

      // Stage 1: Automation engine ScrambleText decode + scanline + dot cascade
      if (scanline) {
        tl.fromTo(
          scanline,
          { xPercent: -120, opacity: 0.95 },
          { xPercent: 220, opacity: 0, duration: 0.72, ease: 'power2.inOut' }
        );
      }
      if (engineLabel) {
        tl.to(
          engineLabel,
          {
            duration: 0.58,
            scrambleText: {
              text: targetConcept.workflow.automation.engine,
              chars: '01_/>→#',
              speed: 0.55,
            },
          },
          '<'
        );
      }
      if (autoSteps.length > 0) {
        tl.fromTo(
          autoSteps,
          { opacity: 0.3, x: -8 },
          {
            opacity: 1,
            x: 0,
            duration: 0.28,
            stagger: 0.08,
            clearProps: 'transform,opacity',
          },
          '<'
        );
      }
      if (autoDots.length > 0) {
        tl.fromTo(
          autoDots,
          { scale: 1 },
          {
            scale: 1.85,
            duration: 0.18,
            stagger: 0.08,
            yoyo: true,
            repeat: 1,
            clearProps: 'transform',
          },
          '<'
        );
      }

      // DrawSVG circuit conduit 2 + MotionPath energy orb 2 -> 3
      if (path2 && orb2) {
        tl.to(orb2, { opacity: 1, scale: 1, duration: 0.12 }, '+=0.06')
          .to(
            path2,
            { drawSVG: '0% 100%', duration: 0.48, ease: 'power2.inOut' },
            '<'
          )
          .to(
            orb2,
            {
              motionPath: {
                path: path2,
                align: path2,
                alignOrigin: [0.5, 0.5],
              },
              duration: 0.48,
              ease: 'power2.inOut',
            },
            '<'
          )
          .to(orb2, { opacity: 0, scale: 0.5, duration: 0.14 }, '-=0.08');
      }

      tl.call(() => setSimStage(2), [], '-=0.04');

      // Stage 2: Completed Result sheen + check pop + outcome stagger
      if (resultSheen) {
        tl.fromTo(
          resultSheen,
          { xPercent: -120, opacity: 0.7 },
          { xPercent: 220, opacity: 0, duration: 0.68, ease: 'power2.out' }
        );
      }
      if (checkIconRef.current) {
        tl.fromTo(
          checkIconRef.current,
          { scale: 0.45, rotate: -18 },
          {
            scale: 1,
            rotate: 0,
            duration: 0.48,
            ease: 'back.out(2.3)',
            clearProps: 'transform',
          },
          '<'
        );
      }
      if (resultSteps.length > 0) {
        tl.fromTo(
          resultSteps,
          { opacity: 0.25, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.3,
            stagger: 0.08,
            clearProps: 'transform,opacity',
          },
          '<0.05'
        );
      }

      simTlRef.current = tl;
    },
    [activeConcept, killSimulation]
  );

  // SplitText masked character entrance on "Automation Showcase" heading
  useEffect(() => {
    const titleEl = titleRef.current;
    if (!titleEl) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let split: SplitText | null = null;
    let played = false;
    let reverted = false;

    const shimmerClearProps =
      'backgroundImage,backgroundSize,backgroundPositionX,backgroundClip,webkitBackgroundClip,webkitTextFillColor';

    const ctx = gsap.context(() => {
      split = SplitText.create(titleEl, {
        type: 'chars,words',
        mask: 'chars',
      });

      const playTitle = () => {
        if (played || !split || reverted) return;
        played = true;
        gsap.fromTo(
          split.chars,
          { yPercent: 115, rotateZ: 5, opacity: 0 },
          {
            yPercent: 0,
            rotateZ: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.022,
            ease: 'expo.out',
            clearProps: 'transform,opacity',
            onComplete: () => {
              if (reverted) return;
              split?.revert();
              split = null;
              gsap.set(titleEl, {
                backgroundImage:
                  'linear-gradient(110deg, #F9F7F2 42%, #3C554E 50%, #F9F7F2 58%)',
                backgroundSize: '250% 100%',
                backgroundPositionX: '100%',
                backgroundClip: 'text',
                webkitBackgroundClip: 'text',
                webkitTextFillColor: 'transparent',
              });
              gsap.to(titleEl, {
                backgroundPositionX: '0%',
                duration: 0.75,
                ease: 'power2.inOut',
                clearProps: shimmerClearProps,
              });
            },
          }
        );
      };

      const rect = titleEl.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        playTitle();
      } else {
        gsap.set(split.chars, { yPercent: 115, rotateZ: 5, opacity: 0 });
        ScrollTrigger.create({
          trigger: titleEl,
          start: 'top 90%',
          once: true,
          onEnter: playTitle,
        });
      }
    }, titleEl);

    return () => {
      reverted = true;
      if (split?.chars.length) gsap.killTweensOf(split.chars);
      gsap.killTweensOf(titleEl);
      gsap.set(titleEl, { clearProps: shimmerClearProps });
      ctx.revert();
      split?.revert();
    };
  }, []);

  // Auto-trigger a live GSAP flow the first time the simulator enters view
  useEffect(() => {
    const el = simulatorRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let triggered = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (!triggered && entries[0]?.isIntersecting) {
          triggered = true;
          runSimulation();
          io.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    io.observe(el);

    return () => {
      io.disconnect();
      killSimulation();
    };
  }, [killSimulation, runSimulation]);

  // Sliding active pill indicator for concept selector
  useEffect(() => {
    const indicator = pillIndicatorRef.current;
    const btn = pillBtnRefs.current[activeConcept.id];
    if (!indicator || !btn) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const updateIndicator = (immediate = false) => {
      const target = {
        x: btn.offsetLeft,
        y: btn.offsetTop,
        width: btn.offsetWidth,
        height: btn.offsetHeight,
        opacity: 1,
      };
      if (immediate || prefersReducedMotion) {
        gsap.set(indicator, target);
      } else {
        gsap.to(indicator, {
          ...target,
          duration: 0.5,
          ease: 'elastic.out(1,0.6)',
          overwrite: 'auto',
        });
      }
    };

    updateIndicator(false);
    const onResize = () => updateIndicator(true);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      gsap.killTweensOf(indicator);
    };
  }, [activeConcept.id]);

  // Subtle editorial-grid parallax on scroll
  useEffect(() => {
    const section = sectionRef.current;
    const bgGrid = bgGridRef.current;
    if (!section || !bgGrid) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        bgGrid,
        { y: -40 },
        {
          y: 40,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }, section);

    return () => ctx.revert();
  }, []);

  // Pinned 3D Stacked Blueprint Deck across both Desktop and Mobile devices
  useEffect(() => {
    const deckPin = deckPinRef.current;
    const deckStage = deckStageRef.current;
    if (!deckPin || !deckStage) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const cards = Array.from(
      deckStage.querySelectorAll<HTMLElement>('[data-work-card]')
    );
    if (cards.length === 0) return;

    const setupPinnedDeck = ({
      start,
      scrollPerCard,
      depthOffset,
      scrub,
      yPercentStart,
    }: {
      start: string;
      scrollPerCard: number;
      depthOffset: number;
      scrub: number;
      yPercentStart: number;
    }) => {
      const total = cards.length;
      let lastIdx = 0;

      gsap.set(cards, {
        transformPerspective: 1400,
        transformOrigin: 'center top',
      });

      gsap.set(cards[0], {
        yPercent: 0,
        y: 0,
        scale: 1,
        rotateX: 0,
        opacity: 1,
        zIndex: 1,
      });

      cards.slice(1).forEach((card, i) => {
        gsap.set(card, {
          yPercent: yPercentStart,
          y: 0,
          scale: 0.96,
          rotateX: -8,
          opacity: 0,
          zIndex: i + 2,
        });
      });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: deckPin,
          start,
          end: () => `+=${(total - 1) * scrollPerCard}`,
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          scrub,
          invalidateOnRefresh: true,
          refreshPriority: 5,
          onUpdate: (self) => {
            const scaleVal = `scaleX(${self.progress})`;
            if (deckProgressRef.current) {
              deckProgressRef.current.style.transform = scaleVal;
            }
            if (mobileDeckProgressRef.current) {
              mobileDeckProgressRef.current.style.transform = scaleVal;
            }
            const nextIdx = Math.min(
              total - 1,
              Math.max(0, Math.round(self.progress * (total - 1)))
            );
            if (nextIdx !== lastIdx) {
              lastIdx = nextIdx;
              setActiveDeckIndex(nextIdx);
            }
          },
        },
      });

      deckStRef.current = tl.scrollTrigger ?? null;

      for (let step = 0; step < total - 1; step++) {
        // Incoming card glides up and locks onto the front of the deck
        tl.to(
          cards[step + 1],
          {
            yPercent: 0,
            y: 0,
            scale: 1,
            rotateX: 0,
            opacity: 1,
            duration: 1,
            ease: 'power2.out',
          },
          step
        );

        // Previous cards step back into layered 3D stack depth
        for (let prev = 0; prev <= step; prev++) {
          const depth = step - prev + 1;
          tl.to(
            cards[prev],
            {
              y: -depth * depthOffset,
              scale: Math.max(0.82, 1 - depth * 0.055),
              rotateX: 3,
              opacity: depth === 1 ? 0.56 : depth === 2 ? 0.24 : 0,
              duration: 1,
              ease: 'power2.inOut',
            },
            step
          );
        }
      }

      return () => {
        deckStRef.current = null;
        gsap.set(cards, { clearProps: 'all' });
      };
    };

    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px)', () =>
      setupPinnedDeck({
        start: 'top 104px',
        scrollPerCard: 480,
        depthOffset: 20,
        scrub: 0.65,
        yPercentStart: 112,
      })
    );

    mm.add('(max-width: 1023px)', () =>
      setupPinnedDeck({
        start: 'top 76px',
        scrollPerCard: 380,
        depthOffset: 12,
        scrub: 0.55,
        yPercentStart: 106,
      })
    );

    return () => {
      mm.revert();
    };
  }, []);

  // ScrambleText counter update when switching cards in the pinned deck
  useEffect(() => {
    const label = PROJECT_CONCEPTS[activeDeckIndex]?.index ?? '01';
    const counterEls = [
      deckCounterRef.current,
      mobileDeckCounterRef.current,
    ].filter((el): el is HTMLSpanElement => el !== null);
    if (counterEls.length === 0) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      counterEls.forEach((el) => {
        el.textContent = label;
      });
      return;
    }

    counterEls.forEach((el) => {
      gsap.to(el, {
        duration: 0.35,
        scrambleText: {
          text: label,
          chars: '0123456789',
          speed: 0.8,
        },
      });
      gsap.fromTo(
        el,
        { scale: 1.3, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.35,
          ease: 'back.out(2)',
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        }
      );
    });

    return () => {
      counterEls.forEach((el) => gsap.killTweensOf(el));
    };
  }, [activeDeckIndex]);

  const jumpToDeckCard = (index: number) => {
    const st = deckStRef.current;
    if (!st) return;
    const total = PROJECT_CONCEPTS.length;
    const targetScroll =
      st.start + (st.end - st.start) * (index / Math.max(1, total - 1));
    scrollTo(targetScroll, { duration: 1.05 });
  };

  const handleNodeMouseEnter = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.to(e.currentTarget, {
      boxShadow: '0 0 0 4px rgba(249,247,242,0.28)',
      duration: 0.3,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handleNodeMouseLeave = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.to(e.currentTarget, {
      boxShadow: '0 0 0 0px rgba(249,247,242,0)',
      duration: 0.25,
      ease: 'power2.in',
      overwrite: 'auto',
      clearProps: 'boxShadow',
    });
  };

  const handleCardPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const card = e.currentTarget;
    const glow = card.querySelector<HTMLElement>('[data-card-glow]');
    if (!glow) return;

    let quick = cardQuickToRef.current.get(card);
    if (!quick) {
      quick = {
        glowX: gsap.quickTo(glow, 'x', { duration: 0.35, ease: 'power3.out' }),
        glowY: gsap.quickTo(glow, 'y', { duration: 0.35, ease: 'power3.out' }),
      };
      cardQuickToRef.current.set(card, quick);
    }

    const rect = card.getBoundingClientRect();
    quick.glowX(e.clientX - rect.left);
    quick.glowY(e.clientY - rect.top);
  };

  const handleCtaPointerEnter = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const spanEl = e.currentTarget.querySelector('span');
    if (!spanEl) return;
    gsap.to(spanEl, {
      duration: 0.4,
      overwrite: 'auto',
      scrambleText: {
        text: 'View Project Details',
        chars: '01_/→',
        speed: 0.7,
      },
    });
  };

  const handleCtaPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const btn = e.currentTarget;
    let quick = ctaQuickToRef.current.get(btn);
    if (!quick) {
      quick = {
        x: gsap.quickTo(btn, 'x', { duration: 0.3, ease: 'power3.out' }),
        y: gsap.quickTo(btn, 'y', { duration: 0.3, ease: 'power3.out' }),
      };
      ctaQuickToRef.current.set(btn, quick);
    }
    const rect = btn.getBoundingClientRect();
    quick.x((e.clientX - rect.left - rect.width / 2) * 0.22);
    quick.y((e.clientY - rect.top - rect.height / 2) * 0.22);
  };

  const handleCtaPointerLeave = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const quick = ctaQuickToRef.current.get(e.currentTarget);
    if (!quick) return;
    quick.x(0);
    quick.y(0);
  };

  return (
    <section
      id="work"
      ref={sectionRef}
      className="relative overflow-x-clip bg-[#0C2B22] px-6 py-24 text-[#F9F7F2] sm:px-10 sm:py-32"
    >
      <div
        ref={bgGridRef}
        aria-hidden="true"
        className="editorial-grid-dark pointer-events-none absolute -inset-y-12 inset-x-0 opacity-60"
      />
      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Header */}
        <div
          data-reveal
          className="flex flex-col justify-between gap-6 border-t border-[#F9F7F2]/12 pt-12 md:flex-row md:items-end"
        >
          <div>
            <div className="mb-3 flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-[#F9F7F2]" />
              <span className="font-mono-label text-xs uppercase tracking-[0.22em] text-[#F9F7F2]/65">
                03 / Selected Work
              </span>
            </div>
            <h2
              ref={titleRef}
              className="font-display text-[clamp(2rem,4.5vw,3.5rem)] font-bold leading-[1.04] tracking-[-0.03em]"
            >
              Workflows I build
            </h2>
          </div>
        </div>

        {/* Interactive Workflow Visualizer: Manual Task -> Automation Workflow -> Completed Result */}
        <div
          ref={simulatorRef}
          data-reveal
          data-reveal-delay="0.06"
          className="mt-12 rounded-3xl border border-[#F9F7F2]/12 bg-[#1A382F]/95 p-6 sm:p-8"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-[#F9F7F2]/12 pb-6 lg:flex-row lg:items-center">
            <div>
              <span className="font-mono-label text-[11px] uppercase tracking-[0.2em] text-[#F9F7F2]">
                Interactive Workflow Simulator
              </span>
              <h3 className="mt-1 font-display text-xl font-semibold tracking-tight text-[#F9F7F2]">
                Manual Task → Automation Workflow → Completed Result
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-magnetic="0.3"
                onClick={() => runSimulation()}
                className="inline-flex items-center gap-2 rounded-full bg-[#F9F7F2] px-4 py-2 text-xs font-semibold text-[#0C2B22] transition-colors hover:bg-[#3C554E] hover:text-[#F9F7F2] active:scale-[0.98]"
              >
                {simStage === 2 ? (
                  <>
                    <RotateCcw className="h-3.5 w-3.5" />
                    Replay Flow
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    Simulate Flow
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Concept Selector Pills with GSAP sliding active indicator */}
          <div ref={pillsWrapRef} className="relative mt-5 flex flex-wrap gap-2">
            <span
              ref={pillIndicatorRef}
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 rounded-full bg-[#F9F7F2] opacity-0 shadow-sm"
            />
            {PROJECT_CONCEPTS.map((concept) => {
              const isActive = concept.id === activeConcept.id;
              return (
                <button
                  key={concept.id}
                  ref={(el) => {
                    pillBtnRefs.current[concept.id] = el;
                  }}
                  type="button"
                  onClick={() => {
                    setActivePipelineId(concept.id);
                    requestAnimationFrame(() => runSimulation(concept));
                  }}
                  className={`relative z-10 rounded-full px-3.5 py-1.5 font-mono-label text-xs transition-colors ${
                    isActive
                      ? 'font-medium text-[#0C2B22]'
                      : 'border border-[#F9F7F2]/12 bg-[#F9F7F2]/5 text-[#F9F7F2]/65 hover:border-[#F9F7F2]/30 hover:text-[#F9F7F2]'
                  }`}
                >
                  {concept.index} · {concept.title}
                </button>
              );
            })}
          </div>

          {/* 3-Node Pipeline Visualization with DrawSVG + MotionPath Circuit Conduits */}
          <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_auto_1fr_auto_1fr] lg:items-center">
            {/* Node 1: Manual Task */}
            <div
              onMouseEnter={handleNodeMouseEnter}
              onMouseLeave={handleNodeMouseLeave}
              className={`rounded-2xl border p-5 transition-colors duration-500 ${
                simStage === 0
                  ? 'border-[#F9F7F2]/50 bg-[#F9F7F2]/10 shadow-lg shadow-black/20'
                  : 'border-[#F9F7F2]/12 bg-[#071A14]/70'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-label text-[10px] uppercase tracking-[0.2em] text-[#F9F7F2]/65">
                  01 · {activeConcept.workflow.manual.label}
                </span>
                <span
                  className={`h-2 w-2 rounded-full transition-colors ${
                    simStage === 0 ? 'bg-[#F9F7F2]' : 'bg-[#F9F7F2]/30'
                  }`}
                />
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-[#F9F7F2]/85">
                {activeConcept.workflow.manual.steps.map((step) => (
                  <li
                    key={step}
                    data-sim-manual-step
                    className="flex items-center gap-2.5"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#F9F7F2]/45" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Connector 1 -> 2 */}
            <div className="flex items-center justify-center py-0.5 lg:px-0.5">
              {/* Mobile vertical SVG circuit */}
              <svg
                data-conn="1"
                data-mode="mobile"
                viewBox="0 0 36 48"
                className="h-12 w-9 overflow-visible lg:hidden"
                aria-hidden="true"
              >
                <path
                  d="M 18 2 C 6 16, 30 32, 18 46"
                  fill="none"
                  stroke="rgba(249,247,242,0.16)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  data-circuit-trace
                  d="M 18 2 C 6 16, 30 32, 18 46"
                  fill="none"
                  stroke="#F9F7F2"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <g data-circuit-orb opacity="0">
                  <circle r="7" fill="rgba(249,247,242,0.32)" />
                  <circle r="3.2" fill="#F9F7F2" />
                </g>
              </svg>

              {/* Desktop horizontal SVG circuit */}
              <svg
                data-conn="1"
                data-mode="desktop"
                viewBox="0 0 68 36"
                className="hidden h-9 w-16 overflow-visible lg:block"
                aria-hidden="true"
              >
                <path
                  d="M 2 18 C 20 3, 48 33, 66 18"
                  fill="none"
                  stroke="rgba(249,247,242,0.16)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  data-circuit-trace
                  d="M 2 18 C 20 3, 48 33, 66 18"
                  fill="none"
                  stroke="#F9F7F2"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <g data-circuit-orb opacity="0">
                  <circle r="7" fill="rgba(249,247,242,0.32)" />
                  <circle r="3.2" fill="#F9F7F2" />
                </g>
              </svg>
            </div>

            {/* Node 2: Automation Workflow */}
            <div
              onMouseEnter={handleNodeMouseEnter}
              onMouseLeave={handleNodeMouseLeave}
              className={`relative overflow-hidden rounded-2xl border p-5 transition-colors duration-500 ${
                simStage === 1
                  ? 'border-[#F9F7F2] bg-[#F9F7F2]/15 shadow-lg shadow-[#F9F7F2]/15'
                  : 'border-[#F9F7F2]/35 bg-[#F9F7F2]/[0.06]'
              }`}
            >
              <div
                data-sim-scanline
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[#F9F7F2]/25 to-transparent opacity-0"
              />
              <div className="relative z-10 flex items-center justify-between">
                <span className="font-mono-label text-[10px] uppercase tracking-[0.2em] text-[#F9F7F2]">
                  02 · {activeConcept.workflow.automation.label}
                </span>
                <span
                  className={`h-2 w-2 rounded-full transition-all ${
                    simStage === 1
                      ? 'scale-125 bg-[#F9F7F2] ring-4 ring-[#F9F7F2]/30'
                      : 'bg-[#F9F7F2]/60'
                  }`}
                />
              </div>
              <p
                data-sim-engine
                className="relative z-10 mt-2 font-mono-label text-xs text-[#F9F7F2]"
              >
                {activeConcept.workflow.automation.engine}
              </p>
              <ul className="relative z-10 mt-3 space-y-2 text-sm text-[#F9F7F2]/90">
                {activeConcept.workflow.automation.steps.map((step) => (
                  <li
                    key={step}
                    data-sim-auto-step
                    className="flex items-center gap-2.5"
                  >
                    <span
                      data-sim-auto-dot
                      className="h-1.5 w-1.5 rounded-full bg-[#F9F7F2]"
                    />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Connector 2 -> 3 */}
            <div className="flex items-center justify-center py-0.5 lg:px-0.5">
              {/* Mobile vertical SVG circuit */}
              <svg
                data-conn="2"
                data-mode="mobile"
                viewBox="0 0 36 48"
                className="h-12 w-9 overflow-visible lg:hidden"
                aria-hidden="true"
              >
                <path
                  d="M 18 2 C 30 16, 6 32, 18 46"
                  fill="none"
                  stroke="rgba(249,247,242,0.16)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  data-circuit-trace
                  d="M 18 2 C 30 16, 6 32, 18 46"
                  fill="none"
                  stroke="#F9F7F2"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <g data-circuit-orb opacity="0">
                  <circle r="7" fill="rgba(249,247,242,0.32)" />
                  <circle r="3.2" fill="#F9F7F2" />
                </g>
              </svg>

              {/* Desktop horizontal SVG circuit */}
              <svg
                data-conn="2"
                data-mode="desktop"
                viewBox="0 0 68 36"
                className="hidden h-9 w-16 overflow-visible lg:block"
                aria-hidden="true"
              >
                <path
                  d="M 2 18 C 20 33, 48 3, 66 18"
                  fill="none"
                  stroke="rgba(249,247,242,0.16)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  data-circuit-trace
                  d="M 2 18 C 20 33, 48 3, 66 18"
                  fill="none"
                  stroke="#F9F7F2"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <g data-circuit-orb opacity="0">
                  <circle r="7" fill="rgba(249,247,242,0.32)" />
                  <circle r="3.2" fill="#F9F7F2" />
                </g>
              </svg>
            </div>

            {/* Node 3: Completed Result */}
            <div
              onMouseEnter={handleNodeMouseEnter}
              onMouseLeave={handleNodeMouseLeave}
              className={`relative overflow-hidden rounded-2xl border p-5 transition-colors duration-500 ${
                simStage === 2
                  ? 'border-[#F9F7F2] bg-[#F9F7F2] text-[#0C2B22] shadow-xl'
                  : 'border-[#F9F7F2]/15 bg-[#F9F7F2]/[0.04] text-[#F9F7F2]'
              }`}
            >
              <div
                data-sim-result-sheen
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[#F9F7F2]/30 to-transparent opacity-0"
              />
              <div className="relative z-10 flex items-center justify-between">
                <span
                  className={`font-mono-label text-[10px] uppercase tracking-[0.2em] ${
                    simStage === 2 ? 'text-[#0C2B22]/65' : 'text-[#F9F7F2]/65'
                  }`}
                >
                  03 · {activeConcept.workflow.result.label}
                </span>
                <CheckCircle2
                  ref={checkIconRef}
                  className={`h-4 w-4 transition-colors ${
                    simStage === 2 ? 'text-[#0C2B22]' : 'text-[#F9F7F2]/45'
                  }`}
                />
              </div>
              <ul className="relative z-10 mt-4 space-y-2.5 text-sm font-medium">
                {activeConcept.workflow.result.outcomes.map((outcome) => (
                  <li
                    key={outcome}
                    data-sim-result-step
                    className="flex items-center gap-2.5"
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        simStage === 2
                          ? 'bg-[#3C554E] ring-1 ring-[#0C2B22]/30'
                          : 'bg-[#F9F7F2]'
                      }`}
                    />
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Pinned 3D Stacked Blueprint Deck (Desktop & Mobile) */}
        <div
          ref={deckPinRef}
          className="mt-12 lg:mt-16 lg:grid lg:grid-cols-[300px_1fr] lg:items-start lg:gap-10"
        >
          {/* Mobile Compact Blueprint Deck HUD */}
          <div className="mb-3 lg:hidden">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-mono-label text-[11px] uppercase tracking-[0.22em] text-[#F9F7F2]/65">
                  Blueprint Deck
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  {PROJECT_CONCEPTS.map((concept, idx) => {
                    const isCurrent = idx === activeDeckIndex;
                    return (
                      <button
                        key={concept.id}
                        type="button"
                        onClick={() => jumpToDeckCard(idx)}
                        aria-label={`Jump to ${concept.title}`}
                        className={`rounded-full px-2 py-0.5 font-mono-label text-[10px] transition-colors ${
                          isCurrent
                            ? 'bg-[#F9F7F2] font-semibold text-[#0C2B22]'
                            : 'bg-[#F9F7F2]/[0.06] text-[#F9F7F2]/65 hover:text-[#F9F7F2]'
                        }`}
                      >
                        {concept.index}
                      </button>
                    );
                  })}
                </div>
                <div className="font-mono-label text-xs text-[#F9F7F2]/55">
                  <span
                    ref={mobileDeckCounterRef}
                    className="inline-block text-base font-bold text-[#F9F7F2]"
                  >
                    {PROJECT_CONCEPTS[activeDeckIndex]?.index ?? '01'}
                  </span>
                  <span className="ml-0.5">
                    /{String(PROJECT_CONCEPTS.length).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-2.5 h-[2px] w-full overflow-hidden rounded-full bg-[#F9F7F2]/12">
              <div
                ref={mobileDeckProgressRef}
                className="h-full w-full origin-left scale-x-0 bg-[#F9F7F2]"
              />
            </div>
          </div>

          {/* Desktop Pinned Blueprint Navigation Rail */}
          <aside className="hidden lg:flex lg:flex-col lg:justify-between lg:pt-10">
            <div>
              <div className="flex items-baseline justify-between">
                <span className="font-mono-label text-[11px] uppercase tracking-[0.22em] text-[#F9F7F2]/65">
                  Blueprint Deck
                </span>
                <div className="font-mono-label text-sm text-[#F9F7F2]/55">
                  <span
                    ref={deckCounterRef}
                    className="inline-block text-2xl font-bold text-[#F9F7F2]"
                  >
                    {PROJECT_CONCEPTS[activeDeckIndex]?.index ?? '01'}
                  </span>
                  <span className="ml-1">
                    / {String(PROJECT_CONCEPTS.length).padStart(2, '0')}
                  </span>
                </div>
              </div>

              <div className="mt-4 h-[2px] w-full overflow-hidden rounded-full bg-[#F9F7F2]/12">
                <div
                  ref={deckProgressRef}
                  className="h-full w-full origin-left scale-x-0 bg-[#F9F7F2]"
                />
              </div>

              <ul className="mt-6 space-y-1.5">
                {PROJECT_CONCEPTS.map((concept, idx) => {
                  const isCurrent = idx === activeDeckIndex;
                  return (
                    <li key={concept.id}>
                      <button
                        type="button"
                        onClick={() => jumpToDeckCard(idx)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-all ${
                          isCurrent
                            ? 'bg-[#F9F7F2]/[0.08] text-[#F9F7F2]'
                            : 'text-[#F9F7F2]/55 hover:bg-[#F9F7F2]/[0.04] hover:text-[#F9F7F2]/85'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`font-mono-label text-xs ${
                              isCurrent ? 'text-[#F9F7F2]' : 'text-[#F9F7F2]/45'
                            }`}
                          >
                            {concept.index}
                          </span>
                          <span className="font-display text-sm font-medium tracking-tight">
                            {concept.title}
                          </span>
                        </div>
                        <span
                          className={`h-1.5 w-1.5 rounded-full transition-transform ${
                            isCurrent
                              ? 'scale-125 bg-[#F9F7F2]'
                              : 'scale-0 bg-transparent'
                          }`}
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <p className="mt-8 font-mono-label text-[10px] uppercase tracking-[0.2em] text-[#F9F7F2]/55">
              Scroll to cycle cards · Click to inspect
            </p>
          </aside>

          {/* Stacked 3D Card Stage */}
          <div
            ref={deckStageRef}
            className="grid grid-cols-1 pt-5 lg:relative lg:block lg:h-[540px] lg:pt-0"
          >
            {PROJECT_CONCEPTS.map((project, idx) => {
              const isFront = idx === activeDeckIndex;
              return (
                <article
                  key={project.id}
                  data-work-card
                  data-cursor-label={isFront ? 'Open' : undefined}
                  onClick={() => {
                    if (isFront) setSelectedProject(project);
                  }}
                  onPointerDown={handleCardPointerMove}
                  onPointerMove={handleCardPointerMove}
                  className={`group relative col-start-1 row-start-1 flex flex-col justify-between overflow-hidden rounded-3xl border border-[#F9F7F2]/15 bg-[#1A382F] p-5 shadow-2xl shadow-black/50 transition-colors duration-500 will-change-transform hover:border-[#F9F7F2]/30 sm:p-7 lg:absolute lg:inset-x-0 lg:top-10 lg:p-8 ${
                    isFront ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
                  }`}
                >
                  <div
                    data-card-glow
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-0 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F9F7F2]/14 opacity-0 blur-3xl transition-opacity duration-300 group-hover:opacity-100 group-active:opacity-100"
                  />

                  <div className="relative z-10">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono-label text-xs text-[#F9F7F2]">
                          {project.index}
                        </span>
                        <span className="h-1 w-1 rounded-full bg-[#F9F7F2]/30" />
                        <span className="font-mono-label text-[11px] uppercase tracking-[0.18em] text-[#F9F7F2]/65">
                          {project.category}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3 sm:mt-4">
                      <h3 className="font-display text-xl font-bold tracking-tight text-[#F9F7F2] sm:text-2xl lg:text-3xl">
                        {project.title}
                      </h3>
                      <ProjectNeuralAccent projectId={project.id} isActive={isFront} />
                    </div>

                    <div className="mt-3.5 grid gap-3 sm:mt-5 sm:grid-cols-2 sm:gap-4">
                      <div>
                        <p className="font-mono-label text-[10px] uppercase tracking-[0.18em] text-[#F9F7F2]/55">
                          Problem
                        </p>
                        <p className="mt-1 text-[13px] leading-snug text-[#F9F7F2]/70 sm:mt-1.5 sm:text-sm sm:leading-relaxed">
                          {project.problem}
                        </p>
                      </div>

                      <div>
                        <p className="font-mono-label text-[10px] uppercase tracking-[0.18em] text-[#F9F7F2]">
                          Automation Solution
                        </p>
                        <p className="mt-1 text-[13px] leading-snug text-[#F9F7F2]/90 sm:mt-1.5 sm:text-sm sm:leading-relaxed">
                          {project.solution}
                        </p>
                      </div>
                    </div>

                    {/* Compact Before vs After Strip */}
                    <div className="relative mt-4 overflow-hidden rounded-2xl border border-[#F9F7F2]/12 bg-[#071A14]/85 p-3 sm:mt-6 sm:p-4">
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#F9F7F2]/25 via-[#F9F7F2] to-[#F9F7F2]/45"
                      />
                      <div className="grid gap-2.5 sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-3">
                        <div>
                          <span className="font-mono-label text-[10px] uppercase tracking-wider text-[#F9F7F2]/55">
                            Before (Manual)
                          </span>
                          <p className="mt-0.5 text-xs text-[#F9F7F2]/70 sm:mt-1">
                            {project.workflow.manual.steps.join(' → ')}
                          </p>
                        </div>

                        <ArrowRight
                          data-card-arrow
                          className="hidden h-4 w-4 text-[#F9F7F2] sm:block"
                        />

                        <div>
                          <span className="font-mono-label text-[10px] uppercase tracking-wider text-[#F9F7F2]">
                            After (Automated)
                          </span>
                          <p className="mt-0.5 text-xs font-medium text-[#F9F7F2] sm:mt-1">
                            {project.workflow.result.outcomes.join(' · ')}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F9F7F2]/12 pt-3.5 sm:mt-6 sm:gap-4 sm:pt-5">
                    <div className="flex flex-wrap gap-1.5">
                      {project.tools.map((tool) => (
                        <span
                          key={tool}
                          data-card-tool
                          className="rounded-full border border-[#F9F7F2]/12 bg-[#F9F7F2]/[0.04] px-2.5 py-1 font-mono-label text-[10px] text-[#F9F7F2]/70 sm:text-[11px]"
                        >
                          {tool}
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      onPointerEnter={handleCtaPointerEnter}
                      onPointerMove={handleCtaPointerMove}
                      onPointerLeave={handleCtaPointerLeave}
                      className="inline-flex items-center gap-2 rounded-full border border-[#F9F7F2]/20 bg-[#F9F7F2] px-4 py-2 text-xs font-semibold text-[#0C2B22] transition-colors hover:border-[#3C554E] hover:bg-[#3C554E] hover:text-[#F9F7F2]"
                    >
                      <span>View Project Details</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      <ProjectDetailModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </section>
  );
}
