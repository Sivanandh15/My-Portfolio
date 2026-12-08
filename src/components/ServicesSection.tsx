import { type PointerEvent as ReactPointerEvent, useEffect, useRef } from 'react';
import { Workflow, Sparkles, SlidersHorizontal } from 'lucide-react';
import { PROJECT_CONCEPTS, SERVICES } from '../data/portfolioData';
import { gsap, ScrollTrigger, EASE } from '../lib/motion';
import { useScrollReveal } from '../utils/useScrollReveal';
import { useSplitReveal } from '../utils/useSplitReveal';
import { VelocityMarquee } from './VelocityMarquee';

const MARQUEE_ITEMS = PROJECT_CONCEPTS.map((p) => p.title);

const SERVICE_ICONS: Record<string, typeof Workflow> = {
  'workflow-automation': Workflow,
  'ai-powered-solutions': Sparkles,
  'process-optimization': SlidersHorizontal,
};

export function ServicesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const cardQuickToRef = useRef<
    WeakMap<HTMLElement, { x: gsap.QuickToFunc; y: gsap.QuickToFunc }>
  >(new WeakMap());

  useScrollReveal(sectionRef);
  useSplitReveal(titleRef);

  useEffect(() => {
    const gridEl = gridRef.current;
    if (!gridEl) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const cards = Array.from(
      gridEl.querySelectorAll<HTMLElement>('[data-service-card]')
    );
    const revealed = new WeakSet<HTMLElement>();
    const hiddenPose = {
      y: 70,
      rotationX: -14,
      scale: 0.95,
      opacity: 0,
      transformPerspective: 1200,
      transformOrigin: '50% 0%',
    };

    const animateCard = (card: HTMLElement, idx: number) => {
      if (revealed.has(card)) return;
      revealed.add(card);

      gsap.to(card, {
        y: 0,
        rotationX: 0,
        scale: 1,
        opacity: 1,
        duration: 1.1,
        delay: (idx % 3) * 0.1,
        ease: EASE.out,
        // keep transform so the hover tilt never snaps when the reveal finishes
        clearProps: 'opacity',
      });
    };

    const ctx = gsap.context(() => {
      gsap.set(cards, hiddenPose);
      cards.forEach((card, idx) => {
        ScrollTrigger.create({
          trigger: card,
          start: 'top 92%',
          once: true,
          onEnter: () => animateCard(card, idx),
        });
      });
    }, sectionRef);

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const card = entry.target as HTMLElement;
            const idx = Number(card.dataset.serviceIdxNum ?? 0);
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

  const handleCardPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const card = e.currentTarget;
    const glow = card.querySelector<HTMLElement>('[data-service-glow]');
    if (!glow) return;

    let quick = cardQuickToRef.current.get(card);
    if (!quick) {
      quick = {
        x: gsap.quickTo(glow, 'x', { duration: 0.35, ease: 'power3.out' }),
        y: gsap.quickTo(glow, 'y', { duration: 0.35, ease: 'power3.out' }),
      };
      cardQuickToRef.current.set(card, quick);
    }
    const rect = card.getBoundingClientRect();
    quick.x(e.clientX - rect.left);
    quick.y(e.clientY - rect.top);
  };

  const handleCardPointerEnter = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const hairline = e.currentTarget.querySelector<HTMLElement>('.service-hairline');
    if (hairline) {
      gsap.to(hairline, { scaleX: 1, duration: 0.6, ease: EASE.out, overwrite: true });
    }
    const icon = e.currentTarget.querySelector<SVGElement>('[data-service-icon] svg');
    if (icon) {
      gsap.fromTo(
        icon,
        { rotate: -24, scale: 0.7 },
        { rotate: 0, scale: 1, duration: 0.7, ease: EASE.pop, overwrite: true }
      );
    }
  };

  const handleCardPointerLeave = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const hairline = e.currentTarget.querySelector<HTMLElement>('.service-hairline');
    if (hairline) {
      gsap.to(hairline, { scaleX: 0, duration: 0.35, ease: 'power2.in', overwrite: true });
    }
  };

  return (
    <section
      id="services"
      ref={sectionRef}
      className="bg-[#F9F7F2] px-6 pb-24 pt-6 text-[#0C2B22] sm:px-10 sm:pb-32"
    >
      <div className="relative z-10 mx-auto max-w-6xl">
        <div className="mb-12 flex flex-col justify-between gap-6 border-t border-[#0C2B22]/12 pt-12 md:flex-row md:items-end">
          <div>
            <div data-reveal className="mb-3 flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-[#3C554E] ring-1 ring-[#0C2B22]/20" />
              <span className="font-mono-label text-xs uppercase tracking-[0.22em] text-[#0C2B22]/65">
                02 / Capabilities
              </span>
            </div>
            <h2
              ref={titleRef}
              className="font-display text-[clamp(1.9rem,4vw,3.25rem)] font-bold leading-[1.06] tracking-[-0.03em]"
            >
              Core systems
            </h2>
          </div>
        </div>

        <div ref={gridRef} className="grid gap-6 md:grid-cols-3">
          {SERVICES.map((service, idx) => {
            const Icon = SERVICE_ICONS[service.id] ?? Workflow;
            return (
              <article
                key={service.id}
                data-service-card
                data-service-idx-num={idx}
                data-tilt="5"
                onPointerMove={handleCardPointerMove}
                onPointerEnter={handleCardPointerEnter}
                onPointerLeave={handleCardPointerLeave}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#0C2B22]/12 bg-[#F9F7F2] p-8 transition-[border-color,box-shadow] duration-300 hover:border-[#0C2B22]/30 hover:shadow-xl hover:shadow-[#0C2B22]/[0.06]"
              >
                {/* Cursor spotlight */}
                <div
                  data-service-glow
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#3C554E]/20 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
                />

                {/* Top hairline — GSAP controlled */}
                <div className="service-hairline absolute inset-x-0 top-0 h-[3px] origin-left bg-[#3C554E]" style={{ transform: 'scaleX(0)' }} />

                <div className="relative z-10">
                  <div className="mb-10 flex items-center justify-between">
                    <span
                      data-service-idx
                      className="rounded-full border border-[#0C2B22]/12 bg-[#F9F7F2] px-2.5 py-1 font-mono-label text-[11px] font-medium tracking-widest text-[#0C2B22]/70"
                    >
                      {service.index}
                    </span>
                    <div
                      data-service-icon
                      className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#0C2B22]/12 bg-[#F9F7F2] text-[#0C2B22] transition-colors duration-300 group-hover:border-[#3C554E] group-hover:bg-[#3C554E] group-hover:text-[#F9F7F2]"
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>

                  <h3 className="font-display text-2xl font-semibold tracking-tight text-[#0C2B22]">
                    {service.title}
                  </h3>

                  <p className="mt-4 text-base leading-relaxed text-[#0C2B22]/75">
                    {service.description}
                  </p>
                </div>

                {service.focusTag && (
                  <div className="relative z-10 mt-10 flex items-center justify-between border-t border-[#0C2B22]/12 pt-5">
                    <span
                      data-service-tag
                      className="font-mono-label text-[11px] tracking-wide text-[#0C2B22]/65"
                    >
                      {service.focusTag}
                    </span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>

      {/* Full-bleed velocity marquee leading into the workflows section */}
      <div className="-mx-6 mt-20 sm:-mx-10 sm:mt-24">
        <VelocityMarquee items={MARQUEE_ITEMS} />
      </div>
    </section>
  );
}
