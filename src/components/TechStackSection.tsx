import { type PointerEvent as ReactPointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { Code2, Layers, Sparkles, Workflow } from 'lucide-react';
import { TECH_CATEGORIES } from '../data/portfolioData';
import { gsap, ScrollTrigger, EASE } from '../lib/motion';
import { useScrollReveal } from '../utils/useScrollReveal';
import { useSplitReveal } from '../utils/useSplitReveal';

gsap.registerPlugin(DrawSVGPlugin);

const CATEGORY_ICONS: Record<string, typeof Workflow> = {
  automation: Workflow,
  'ai-tools': Sparkles,
  development: Code2,
  productivity: Layers,
};

function buildFolderPaths(w: number, h: number) {
  const safeW = Math.max(260, Math.round(w));
  const safeH = Math.max(200, Math.round(h));
  const inset = 0.75;
  const tabDrop = 34;
  const rTab = 14;
  const arcTab = rTab - inset;
  const rBody = 22;
  const arcBody = rBody - inset;
  const rawTabEnd = Math.min(245, Math.max(185, Math.round(safeW * 0.44)));
  const tabEnd = Math.min(rawTabEnd, safeW - rBody - 28);
  const curveEnd = tabEnd + 20;

  // Continuous die-cut folder perimeter (smooth S-curve step from tab to shoulder)
  const outline = [
    `M ${inset} ${rTab}`,
    `A ${arcTab} ${arcTab} 0 0 1 ${rTab} ${inset}`,
    `L ${tabEnd - 18} ${inset}`,
    `C ${tabEnd - 2} ${inset}, ${tabEnd + 4} ${tabDrop + inset}, ${curveEnd} ${tabDrop + inset}`,
    `L ${safeW - rBody} ${tabDrop + inset}`,
    `A ${arcBody} ${arcBody} 0 0 1 ${safeW - inset} ${tabDrop + rBody}`,
    `L ${safeW - inset} ${safeH - rBody}`,
    `A ${arcBody} ${arcBody} 0 0 1 ${safeW - rBody} ${safeH - inset}`,
    `L ${rBody} ${safeH - inset}`,
    `A ${arcBody} ${arcBody} 0 0 1 ${inset} ${safeH - rBody}`,
    'Z',
  ].join(' ');

  // Slightly deeper cream tint on the raised tab flap so the folder tab reads unmistakably
  const tabFlap = [
    `M ${inset} ${tabDrop + inset}`,
    `L ${inset} ${rTab}`,
    `A ${arcTab} ${arcTab} 0 0 1 ${rTab} ${inset}`,
    `L ${tabEnd - 18} ${inset}`,
    `C ${tabEnd - 2} ${inset}, ${tabEnd + 4} ${tabDrop + inset}, ${curveEnd} ${tabDrop + inset}`,
    'Z',
  ].join(' ');

  const tabCrease = `M ${inset} ${tabDrop + inset} L ${curveEnd} ${tabDrop + inset}`;
  // Clean accent bar strictly along the flat top of the tab (no corner overhang)
  const tabAccent = `M ${rTab + 2} ${inset + 0.75} L ${tabEnd - 20} ${inset + 0.75}`;

  return { width: safeW, height: safeH, outline, tabFlap, tabCrease, tabAccent };
}

function FolderCardShell() {
  const hostRef = useRef<SVGSVGElement>(null);
  const [box, setBox] = useState({ w: 540, h: 340 });

  useLayoutEffect(() => {
    const svg = hostRef.current;
    const parent = svg?.parentElement;
    if (!parent) return;

    const update = () => {
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (w > 0 && h > 0) {
        setBox((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(parent);
    return () => ro.disconnect();
  }, []);

  const { width, height, outline, tabFlap, tabCrease, tabAccent } = buildFolderPaths(
    box.w,
    box.h
  );

  return (
    <svg
      ref={hostRef}
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d={outline} fill="#F9F7F2" />
      <path d={tabFlap} fill="#EFECE3" />
      <path
        d={tabCrease}
        fill="none"
        stroke="rgba(12, 43, 34, 0.1)"
        strokeWidth="1"
      />
      <path
        d={outline}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        className="text-[#0C2B22]/16 transition-colors duration-300 group-hover/card:text-[#0C2B22]/32"
      />
      <path
        data-tech-trace
        d={tabAccent}
        fill="none"
        stroke="#3C554E"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeOpacity="0.95"
      />
    </svg>
  );
}

export function TechStackSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useScrollReveal(sectionRef);
  useSplitReveal(titleRef);

  useEffect(() => {
    const section = sectionRef.current;
    const gridEl = gridRef.current;
    if (!section || !gridEl) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    const cards = Array.from(
      gridEl.querySelectorAll<HTMLElement>('[data-tech-card]')
    );
    const revealed = new WeakSet<HTMLElement>();

    const animateCard = (card: HTMLElement, idx: number) => {
      if (revealed.has(card)) return;
      revealed.add(card);

      const items = card.querySelectorAll<HTMLElement>('[data-tech-item]');
      const tracePath = card.querySelector<SVGPathElement>('[data-tech-trace]');

      const tl = gsap.timeline({ delay: (idx % 2) * 0.1 });
      tl.to(card, {
        y: 0,
        rotationX: 0,
        scale: 1,
        opacity: 1,
        duration: 1.05,
        ease: EASE.out,
        // keep transform so the hover tilt never snaps when the reveal finishes
        clearProps: 'opacity',
      });

      if (tracePath) {
        tl.fromTo(
          tracePath,
          { drawSVG: '0% 0%' },
          {
            drawSVG: '0% 100%',
            duration: 0.9,
            ease: EASE.inOut,
            clearProps: 'strokeDasharray,strokeDashoffset',
          },
          '-=0.75'
        );
      }

      if (items.length > 0) {
        tl.fromTo(
          items,
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            stagger: { amount: 0.24, from: 'start' },
            ease: EASE.out,
            clearProps: 'transform,opacity',
          },
          '-=0.8'
        );
      }
    };

    const ctx = gsap.context(() => {
      gsap.set(cards, {
        y: 64,
        rotationX: -12,
        scale: 0.96,
        opacity: 0,
        transformPerspective: 1200,
        transformOrigin: '50% 0%',
      });
      cards.forEach((card, idx) => {
        ScrollTrigger.create({
          trigger: card,
          start: 'top 92%',
          once: true,
          onEnter: () => animateCard(card, idx),
        });
      });
    }, section);

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const card = entry.target as HTMLElement;
            const idx = Number(card.dataset.techColIdx ?? 0);
            ctx.add(() => animateCard(card, idx));
          }
        });
      },
      { threshold: 0.08 }
    );
    cards.forEach((c) => io.observe(c));

    return () => {
      io.disconnect();
      ctx.revert();
    };
  }, []);

  const handleItemEnter = (e: ReactPointerEvent<HTMLLIElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const barEl = e.currentTarget.querySelector<HTMLElement>('[data-tech-left-bar]');
    if (barEl) {
      gsap.to(barEl, {
        scaleY: 1,
        duration: 0.22,
        ease: 'power2.out',
        overwrite: true,
      });
    }
  };

  const handleItemLeave = (e: ReactPointerEvent<HTMLLIElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const barEl = e.currentTarget.querySelector<HTMLElement>('[data-tech-left-bar]');
    if (barEl) {
      gsap.to(barEl, {
        scaleY: 0,
        duration: 0.22,
        ease: 'power2.out',
        overwrite: true,
      });
    }
  };

  return (
    <section
      id="tools"
      ref={sectionRef}
      className="relative overflow-hidden bg-[#F9F7F2] px-6 pb-24 pt-6 text-[#0C2B22] sm:px-10 sm:pb-32"
    >
      <div className="editorial-grid pointer-events-none absolute inset-0 opacity-40" />

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Section Header */}
        <div className="mb-12 flex flex-col justify-between gap-6 border-t border-[#0C2B22]/12 pt-12 md:flex-row md:items-end">
          <div>
            <div data-reveal className="mb-3 flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-[#3C554E] ring-1 ring-[#0C2B22]/20" />
              <span className="font-mono-label text-xs uppercase tracking-[0.22em] text-[#0C2B22]/65">
                05 / Stack &amp; Infrastructure
              </span>
            </div>
            <h2
              ref={titleRef}
              className="font-display text-[clamp(1.9rem,4vw,3.25rem)] font-bold leading-[1.06] tracking-[-0.03em]"
            >
              Production stack
            </h2>
          </div>
        </div>

        {/* 2x2 Architectural Bento Stack Grid */}
        <div ref={gridRef} className="grid gap-6 md:grid-cols-2">
          {TECH_CATEGORIES.map((group, idx) => {
            const Icon = CATEGORY_ICONS[group.id] ?? Layers;
            return (
              <article
                key={group.id}
                data-tech-card
                data-tech-col-idx={idx}
                data-tilt="3.5"
                className="group/card relative flex flex-col justify-between px-6 pb-6 pt-[54px] drop-shadow-[0_4px_14px_rgba(12,43,34,0.05)] transition-[filter] duration-300 hover:drop-shadow-[0_18px_32px_rgba(12,43,34,0.09)] sm:px-7 sm:pb-7 sm:pt-[58px]"
              >
                {/* Die-cut file folder silhouette + DrawSVG top tab accent */}
                <FolderCardShell />

                {/* File Tab Label */}
                <div className="pointer-events-none absolute left-6 top-0 z-10 flex h-[34px] items-center gap-2 sm:left-7">
                  <span
                    data-tech-idx
                    className="rounded-full bg-[#0C2B22] px-2 py-0.5 font-mono-label text-[10px] font-semibold tracking-widest text-[#F9F7F2]"
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="h-1 w-1 rounded-full bg-[#0C2B22]/25" />
                  <span
                    data-tech-count
                    className="font-mono-label inline-block text-[10px] uppercase tracking-[0.18em] text-[#0C2B22]/65"
                  >
                    {group.items.length} MODULES
                  </span>
                </div>

                {/* Card Top Header */}
                <div className="relative z-10 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div
                      data-tech-icon
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#0C2B22]/12 bg-[#F9F7F2] text-[#0C2B22] transition-colors duration-300 group-hover/card:border-[#3C554E] group-hover/card:bg-[#3C554E] group-hover/card:text-[#F9F7F2]"
                    >
                      <Icon className="h-5 w-5" />
                    </div>

                    <div>
                      <h3 className="font-display text-xl font-bold leading-snug tracking-tight text-[#0C2B22] sm:text-2xl">
                        {group.category}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#0C2B22]/65 sm:text-sm">
                        {group.subtitle}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Inner 2x2 Static Module Sub-Grid */}
                <ul className="relative z-10 mt-6 grid gap-2.5 border-t border-[#0C2B22]/10 pt-5 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <li
                      key={item.name}
                      data-tech-item
                      onPointerEnter={handleItemEnter}
                      onPointerLeave={handleItemLeave}
                      className="group/item relative flex items-center justify-between gap-2 overflow-hidden rounded-2xl border border-[#0C2B22]/10 bg-[#F9F7F2] px-4 py-3 transition-[background-color,border-color,color] duration-200 hover:border-[#0C2B22] hover:bg-[#0C2B22] hover:text-[#F9F7F2]"
                    >
                      <span
                        data-tech-left-bar
                        aria-hidden="true"
                        style={{ transform: 'scaleY(0)' }}
                        className="absolute inset-y-2.5 left-0 w-[3px] origin-center rounded-full bg-[#F9F7F2]"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold tracking-tight">
                          {item.name}
                        </p>
                        {item.note && (
                          <p
                            data-tech-note
                            className="font-mono-label mt-0.5 truncate text-[11px] text-[#0C2B22]/65 transition-colors group-hover/item:text-[#F9F7F2]/70"
                          >
                            {item.note}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
