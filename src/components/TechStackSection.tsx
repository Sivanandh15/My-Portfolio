import { type PointerEvent as ReactPointerEvent, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { Code2, Layers, Sparkles, Workflow } from 'lucide-react';
import { TECH_CATEGORIES } from '../data/portfolioData';
import { useScrollReveal } from '../utils/useScrollReveal';

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin);

const CATEGORY_ICONS: Record<string, typeof Workflow> = {
  automation: Workflow,
  'ai-tools': Sparkles,
  development: Code2,
  productivity: Layers,
};

export function TechStackSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useScrollReveal(sectionRef);

  useEffect(() => {
    const section = sectionRef.current;
    const titleEl = titleRef.current;
    const gridEl = gridRef.current;
    if (!section || !titleEl || !gridEl) return;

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

      const tl = gsap.timeline({ delay: (idx % 2) * 0.08 });
      tl.to(card, {
        y: 0,
        opacity: 1,
        duration: 0.65,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      if (tracePath) {
        tl.fromTo(
          tracePath,
          { drawSVG: '0% 0%' },
          { drawSVG: '0% 100%', duration: 0.75, ease: 'power2.out' },
          '-=0.45'
        );
      }

      if (items.length > 0) {
        tl.fromTo(
          items,
          { y: 12, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.4,
            stagger: { amount: 0.2, from: 'start' },
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          },
          '-=0.45'
        );
      }
    };

    const ctx = gsap.context(() => {
      if (titleEl.getBoundingClientRect().top < window.innerHeight * 0.92) {
        gsap.fromTo(
          titleEl,
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      } else {
        gsap.set(titleEl, { y: 16, opacity: 0 });
        ScrollTrigger.create({
          trigger: titleEl,
          start: 'top 90%',
          once: true,
          onEnter: () => {
            gsap.to(titleEl, {
              y: 0,
              opacity: 1,
              duration: 0.6,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            });
          },
        });
      }

      cards.forEach((card, idx) => {
        if (card.getBoundingClientRect().top < window.innerHeight * 0.94) {
          gsap.set(card, { y: 20, opacity: 0 });
          animateCard(card, idx);
        } else {
          gsap.set(card, { y: 28, opacity: 0 });
          ScrollTrigger.create({
            trigger: card,
            start: 'top 90%',
            once: true,
            onEnter: () => animateCard(card, idx),
          });
        }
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
      className="relative overflow-hidden bg-[#F2F3EC] px-6 pb-24 pt-6 text-[#171D1A] sm:px-10 sm:pb-32"
    >
      <div className="editorial-grid pointer-events-none absolute inset-0 opacity-40" />

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Section Header */}
        <div className="mb-12 flex flex-col justify-between gap-6 border-t border-[#171D1A]/12 pt-12 md:flex-row md:items-end">
          <div>
            <div data-reveal className="mb-3 flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-[#B5D83D] ring-1 ring-[#171D1A]/20" />
              <span className="font-mono-label text-xs uppercase tracking-[0.22em] text-[#171D1A]/65">
                05 / Technologies &amp; Tools
              </span>
            </div>
            <h2
              ref={titleRef}
              className="font-display text-[clamp(1.9rem,4vw,3.25rem)] font-bold leading-[1.06] tracking-[-0.03em]"
            >
              Tools I work with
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
                className="group/card relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#171D1A]/12 bg-white p-6 shadow-sm transition-[border-color,box-shadow] duration-300 hover:border-[#171D1A]/30 hover:shadow-xl hover:shadow-[#171D1A]/[0.06] sm:p-7"
              >
                {/* DrawSVG architectural top circuit trace */}
                <svg
                  className="pointer-events-none absolute inset-x-0 top-0 h-3 w-full"
                  viewBox="0 0 500 12"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    data-tech-trace
                    d="M 0 1 L 340 1 L 352 7 L 500 7"
                    fill="none"
                    stroke="#B5D83D"
                    strokeWidth="2.5"
                    strokeOpacity="0.95"
                  />
                </svg>

                {/* Card Top Header */}
                <div className="relative z-10 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div
                      data-tech-icon
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#171D1A]/12 bg-[#F2F3EC] text-[#171D1A] transition-colors duration-300 group-hover/card:border-[#B5D83D] group-hover/card:bg-[#B5D83D] group-hover/card:text-[#171D1A]"
                    >
                      <Icon className="h-5 w-5" />
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          data-tech-idx
                          className="rounded-full bg-[#171D1A] px-2 py-0.5 font-mono-label text-[10px] font-semibold tracking-widest text-[#B5D83D]"
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="h-1 w-1 rounded-full bg-[#171D1A]/25" />
                        <span
                          data-tech-count
                          className="font-mono-label inline-block text-[10px] uppercase tracking-[0.18em] text-[#171D1A]/60"
                        >
                          {group.items.length} MODULES
                        </span>
                      </div>
                      <h3 className="mt-1 font-display text-xl font-bold tracking-tight text-[#171D1A] sm:text-2xl">
                        {group.category}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#171D1A]/65 sm:text-sm">
                        {group.subtitle}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Inner 2x2 Static Module Sub-Grid */}
                <ul className="relative z-10 mt-6 grid gap-2.5 border-t border-[#171D1A]/10 pt-5 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <li
                      key={item.name}
                      data-tech-item
                      onPointerEnter={handleItemEnter}
                      onPointerLeave={handleItemLeave}
                      className="group/item relative flex items-center justify-between gap-2 overflow-hidden rounded-2xl border border-[#171D1A]/10 bg-[#F2F3EC] px-4 py-3 transition-[background-color,border-color,color] duration-200 hover:border-[#171D1A] hover:bg-[#171D1A] hover:text-[#F2F3EC]"
                    >
                      <span
                        data-tech-left-bar
                        aria-hidden="true"
                        style={{ transform: 'scaleY(0)' }}
                        className="absolute inset-y-2.5 left-0 w-[3px] origin-center rounded-full bg-[#B5D83D]"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold tracking-tight">
                          {item.name}
                        </p>
                        {item.note && (
                          <p
                            data-tech-note
                            className="font-mono-label mt-0.5 truncate text-[11px] text-[#171D1A]/65 transition-colors group-hover/item:text-[#B5D83D]"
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
