import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { PORTFOLIO_PROFILE } from '../data/portfolioData';
import { useScrollReveal } from '../utils/useScrollReveal';
import { AskAICard } from './AskAICard';

gsap.registerPlugin(ScrollTrigger, SplitText);

export function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const pillsRef = useRef<HTMLDivElement>(null);
  const eyebrowRef = useRef<HTMLDivElement>(null);

  useScrollReveal(sectionRef);

  useEffect(() => {
    const section = sectionRef.current;
    const headlineEl = headlineRef.current;
    const descEl = descRef.current;
    const pillsEl = pillsRef.current;
    const eyebrowEl = eyebrowRef.current;
    if (!section || !headlineEl || !descEl) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let headSplit: SplitText | null = null;
    let descSplit: SplitText | null = null;
    let cursorTimer: number | null = null;
    let cursorEl: HTMLSpanElement | null = null;
    let blinkTween: gsap.core.Tween | null = null;
    let isUnmounted = false;

    const ctx = gsap.context(() => {
      // 1. Masked kinetic reveal on About headline with typewriter cursor on complete
      headSplit = SplitText.create(headlineEl, {
        type: 'chars,words',
        mask: 'chars',
      });

      let headPlayed = false;
      const playHeadline = () => {
        if (headPlayed || !headSplit) return;
        headPlayed = true;
        gsap.fromTo(
          headSplit.chars,
          { yPercent: 112, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.78,
            stagger: 0.016,
            ease: 'expo.out',
            clearProps: 'transform,opacity',
            onComplete: () => {
              if (isUnmounted) return;
              // Insert blinking cursor after the last char (outside its overflow:clip mask)
              const chars = headSplit?.chars;
              if (!chars || chars.length === 0) return;
              const lastChar = chars[chars.length - 1] as HTMLElement;
              const anchor =
                headSplit?.masks && headSplit.masks.length > 0
                  ? (headSplit.masks[headSplit.masks.length - 1] as HTMLElement)
                  : lastChar;
              const cursor = document.createElement('span');
              cursor.className = 'cursor-blink';
              cursor.setAttribute('aria-hidden', 'true');
              cursor.textContent = '|';
              cursor.style.cssText =
                'color: #3C554E; font-weight: 400; display: inline-block; vertical-align: top; margin-left: 2px;';
              anchor.parentNode?.insertBefore(cursor, anchor.nextSibling);
              cursorEl = cursor;

              blinkTween = gsap.to(cursor, {
                opacity: 0,
                duration: 0.35,
                repeat: -1,
                yoyo: true,
                ease: 'steps(1)',
              });

              cursorTimer = window.setTimeout(() => {
                blinkTween?.kill();
                blinkTween = null;
                cursor.remove();
                cursorEl = null;
                cursorTimer = null;
              }, 1800);
            },
          }
        );
      };

      if (headlineEl.getBoundingClientRect().top < window.innerHeight * 0.92) {
        playHeadline();
      } else {
        gsap.set(headSplit.chars, { yPercent: 112, opacity: 0 });
        ScrollTrigger.create({
          trigger: headlineEl,
          start: 'top 90%',
          once: true,
          onEnter: playHeadline,
        });
      }

      // 2. Scroll-scrubbed word-by-word illumination on description
      descSplit = SplitText.create(descEl, { type: 'words' });
      gsap.fromTo(
        descSplit.words,
        { opacity: 0.2 },
        {
          opacity: 1,
          stagger: 0.05,
          ease: 'none',
          scrollTrigger: {
            trigger: descEl,
            start: 'top 86%',
            end: 'top 44%',
            scrub: 0.5,
          },
        }
      );

      // 2b. Scroll-parallax on eyebrow pill wrapper (isolated from data-reveal transform)
      if (eyebrowEl) {
        gsap.fromTo(
          eyebrowEl,
          { y: 0 },
          {
            y: -18,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top 80%',
              end: 'bottom 20%',
              scrub: true,
            },
          }
        );
      }

      // 3. Staggered reveal on principle pills with 3D rotateX flip-in
      if (pillsEl) {
        const pills = pillsEl.querySelectorAll<HTMLElement>('[data-about-pill]');
        let pillsPlayed = false;
        const playPills = () => {
          if (pillsPlayed) return;
          pillsPlayed = true;
          gsap.fromTo(
            pills,
            { y: 14, opacity: 0, scale: 0.96, rotateX: -12, transformPerspective: 900 },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              rotateX: 0,
              duration: 0.55,
              stagger: 0.1,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            }
          );
        };

        if (pillsEl.getBoundingClientRect().top < window.innerHeight * 0.94) {
          playPills();
        } else {
          gsap.set(pills, { y: 14, opacity: 0, scale: 0.96, rotateX: -12, transformPerspective: 900 });
          ScrollTrigger.create({
            trigger: pillsEl,
            start: 'top 92%',
            once: true,
            onEnter: playPills,
          });
        }
      }
    }, section);

    return () => {
      isUnmounted = true;
      if (cursorTimer !== null) window.clearTimeout(cursorTimer);
      blinkTween?.kill();
      cursorEl?.remove();
      ctx.revert();
      headSplit?.revert();
      descSplit?.revert();
    };
  }, []);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative overflow-hidden bg-[#F9F7F2] px-6 py-20 text-[#0C2B22] sm:px-10 sm:py-28 lg:py-32"
    >
      <div className="editorial-grid pointer-events-none absolute inset-0 opacity-45" />

      <div className="relative z-10 mx-auto max-w-6xl">
        <div className="grid gap-10 border-t border-[#0C2B22]/12 pt-12 md:grid-cols-12 md:gap-12 md:pt-14">
          <div className="md:col-span-4">
            <div ref={eyebrowRef}>
              <div data-reveal className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-[#3C554E] ring-1 ring-[#0C2B22]/20" />
                <span className="font-mono-label text-xs uppercase tracking-[0.22em] text-[#0C2B22]/65">
                  {PORTFOLIO_PROFILE.about.eyebrow}
                </span>
              </div>
            </div>
          </div>

          <div className="md:col-span-8">
            <h2
              ref={headlineRef}
              className="font-display text-[clamp(2.1rem,5vw,4.25rem)] font-bold leading-[1.03] tracking-[-0.035em] text-[#0C2B22]"
            >
              {PORTFOLIO_PROFILE.about.headline}
            </h2>

            <p
              ref={descRef}
              className="mt-8 max-w-2xl text-lg font-normal leading-relaxed text-[#0C2B22]/80 sm:text-xl sm:leading-relaxed"
            >
              {PORTFOLIO_PROFILE.about.description}
            </p>

            <div
              ref={pillsRef}
              className="mt-12 flex flex-wrap items-center gap-3 border-t border-[#0C2B22]/12 pt-8 text-sm text-[#0C2B22]/75"
            >
              <span
                data-about-pill
                className="inline-flex items-center gap-2.5 rounded-full border border-[#0C2B22]/12 bg-[#F9F7F2] px-4 py-2 font-mono-label text-[11px] uppercase tracking-[0.16em] shadow-xs"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#0C2B22]" />
                Architecture: Deterministic + LLM
              </span>
              <span
                data-about-pill
                className="inline-flex items-center gap-2.5 rounded-full border border-[#0C2B22]/15 bg-[#0C2B22] px-4 py-2 font-mono-label text-[11px] uppercase tracking-[0.16em] text-[#F9F7F2] shadow-xs"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#F9F7F2] dot-breathe" />
                Production-Ready &amp; Auditable
              </span>
            </div>

            <AskAICard />
          </div>
        </div>
      </div>
    </section>
  );
}
