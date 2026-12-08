import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowUpRight, Check, Copy, Mail, Send } from 'lucide-react';
import { PORTFOLIO_PROFILE } from '../data/portfolioData';
import { useLenisScroll } from '../hooks/useLenisScroll';
import { gsap, ScrollTrigger, EASE, MEDIA, hasFinePointer, prefersReducedMotion } from '../lib/motion';
import { useScrollReveal } from '../utils/useScrollReveal';
import { useSplitReveal } from '../utils/useSplitReveal';
import { triggerCtaTextFeedback } from '../utils/ctaTextFeedback';

const CURRENT_YEAR = new Date().getFullYear();

const FOOTER_DOWN_PATH =
  'M0-0.3C0-0.3,464,156,1139,156S2278-0.3,2278-0.3V683H0V-0.3z';
const FOOTER_CENTER_PATH =
  'M0-0.3C0-0.3,464,0,1139,0s1139-0.3,1139-0.3V683H0V-0.3z';

const FOOTER_NAV = [
  { index: '01', label: 'About', href: '#about' },
  { index: '02', label: 'What I do', href: '#services' },
  { index: '03', label: 'Workflows', href: '#work' },
  { index: '04', label: 'Approach', href: '#automation' },
  { index: '05', label: 'Tools', href: '#tools' },
];

export function ContactSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const bouncePathRef = useRef<SVGPathElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const wordmarkInnerRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const copyContentRef = useRef<HTMLSpanElement>(null);

  const [copied, setCopied] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerMounted, setComposerMounted] = useState(false);
  const [taskIdea, setTaskIdea] = useState('');
  const { scrollToSection } = useLenisScroll();

  useScrollReveal(sectionRef, { start: 'top 96%' });
  useSplitReveal(titleRef, { start: 'top 92%' });

  // Footer bounce: MorphSVG elastic curve triggered by scroll velocity on entry
  useEffect(() => {
    const footer = sectionRef.current;
    const pathEl = bouncePathRef.current;
    if (!footer || !pathEl) return;

    const playBounce = (velocityPxPerSec: number) => {
      const variation = gsap.utils.clamp(0, 0.65, Math.abs(velocityPxPerSec) / 10000);
      gsap.fromTo(
        pathEl,
        { morphSVG: FOOTER_DOWN_PATH },
        {
          duration: 2,
          morphSVG: FOOTER_CENTER_PATH,
          ease: `elastic.out(${1 + variation}, ${1 - variation})`,
          overwrite: true,
        }
      );
    };

    const mm = gsap.matchMedia();

    mm.add(MEDIA.motionOk, () => {
      pathEl.setAttribute('d', FOOTER_DOWN_PATH);

      const st = ScrollTrigger.create({
        trigger: footer,
        start: 'top bottom',
        onEnter: (self) => playBounce(self.getVelocity()),
        onLeaveBack: () => {
          gsap.killTweensOf(pathEl);
          pathEl.setAttribute('d', FOOTER_DOWN_PATH);
        },
      });

      return () => {
        st.kill();
        gsap.killTweensOf(pathEl);
        pathEl.setAttribute('d', FOOTER_CENTER_PATH);
      };
    });

    mm.add(MEDIA.reduced, () => {
      pathEl.setAttribute('d', FOOTER_CENTER_PATH);
    });

    return () => {
      mm.revert();
    };
  }, []);

  // Wordmark: Split Text Reveal on scroll into view (masked per-glyph rise + tilt settle)
  useEffect(() => {
    const outer = wordmarkRef.current;
    const inner = wordmarkInnerRef.current;
    if (!outer || !inner || prefersReducedMotion()) return;

    const glyphs = Array.from(inner.querySelectorAll<HTMLElement>('[data-wordmark-glyph]'));
    if (glyphs.length === 0) return;

    let played = false;
    const ctx = gsap.context(() => {});

    const playReveal = () => {
      if (played) return;
      played = true;
      ctx.add(() => {
        gsap.to(glyphs, {
          yPercent: 0,
          rotate: 0,
          opacity: 1,
          duration: 1.05,
          stagger: 0.045,
          ease: EASE.text,
          clearProps: 'yPercent,rotate,opacity',
        });
      });
    };

    ctx.add(() => {
      gsap.set(glyphs, {
        yPercent: 118,
        rotate: 4,
        opacity: 0,
        transformOrigin: '0% 100%',
      });

      if (outer.getBoundingClientRect().top < window.innerHeight * 0.96) {
        playReveal();
      } else {
        ScrollTrigger.create({
          trigger: outer,
          start: 'top 95%',
          once: true,
          onEnter: playReveal,
        });
      }
    });

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          playReveal();
          io.disconnect();
        }
      },
      { threshold: 0.04 }
    );
    io.observe(outer);

    return () => {
      io.disconnect();
      ctx.revert();
    };
  }, []);

  // Wordmark: dock-style wave that lifts the letters nearest the cursor
  useEffect(() => {
    const outer = wordmarkRef.current;
    const inner = wordmarkInnerRef.current;
    if (!outer || !inner || prefersReducedMotion() || !hasFinePointer()) return;

    const glyphs = Array.from(inner.querySelectorAll<HTMLElement>('[data-wordmark-glyph]'));
    const lifts = glyphs.map((g) =>
      gsap.quickTo(g, 'y', { duration: 0.55, ease: 'power3.out' })
    );
    let centres: number[] = [];
    let liftPx = 0;
    let radius = 0;

    const measure = () => {
      centres = glyphs.map((g) => {
        const r = g.getBoundingClientRect();
        return r.left + r.width / 2;
      });
      const fs = parseFloat(getComputedStyle(inner).fontSize) || 200;
      liftPx = fs * 0.11;
      radius = fs * 0.55;
    };

    const onEnter = () => measure();
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (centres.length === 0) measure();
      for (let i = 0; i < glyphs.length; i++) {
        const d = (e.clientX - centres[i]) / radius;
        lifts[i](-liftPx * Math.exp(-d * d));
      }
    };
    const onLeave = () => lifts.forEach((lift) => lift(0));

    outer.addEventListener('pointerenter', onEnter);
    outer.addEventListener('pointermove', onMove);
    outer.addEventListener('pointerleave', onLeave);
    window.addEventListener('resize', measure);

    return () => {
      outer.removeEventListener('pointerenter', onEnter);
      outer.removeEventListener('pointermove', onMove);
      outer.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', measure);
      gsap.killTweensOf(glyphs, 'y');
      gsap.set(glyphs, { y: 0 });
    };
  }, []);

  useEffect(() => {
    const outer = wordmarkRef.current;
    const inner = wordmarkInnerRef.current;
    if (!outer || !inner) return;

    const fitWordmark = () => {
      const targetW = outer.clientWidth;
      if (!targetW) return;
      const currentFs = parseFloat(getComputedStyle(inner).fontSize) || 120;
      const currentW = inner.getBoundingClientRect().width;
      if (!currentW) return;
      const nextFs = currentFs * ((targetW * 1.01) / currentW);
      inner.style.fontSize = `${nextFs}px`;
    };

    fitWordmark();
    const ro = new ResizeObserver(fitWordmark);
    ro.observe(outer);
    document.fonts?.ready.then(fitWordmark);

    return () => {
      ro.disconnect();
    };
  }, []);

  // Composer opens by growing to its natural height, then hands focus to the textarea
  useLayoutEffect(() => {
    if (!composerOpen || !composerMounted) return;
    const el = composerRef.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      textareaRef.current?.focus({ preventScroll: true });
      return;
    }

    const rows = el.querySelectorAll<HTMLElement>('[data-composer-row]');
    const tl = gsap
      .timeline({
        onComplete: () => textareaRef.current?.focus({ preventScroll: true }),
      })
      .fromTo(
        el,
        { height: 0, opacity: 0, marginTop: 0 },
        {
          height: 'auto',
          opacity: 1,
          marginTop: 24,
          duration: 0.7,
          ease: EASE.out,
          clearProps: 'height,marginTop,opacity',
        }
      )
      .fromTo(
        rows,
        { y: 14, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.07,
          ease: EASE.out,
          clearProps: 'transform,opacity',
        },
        0.12
      );

    return () => {
      tl.kill();
    };
  }, [composerOpen, composerMounted]);

  const toggleComposer = () => {
    if (!composerOpen) {
      setComposerMounted(true);
      setComposerOpen(true);
      return;
    }
    setComposerOpen(false);
    const el = composerRef.current;
    if (!el || prefersReducedMotion()) {
      setComposerMounted(false);
      return;
    }
    gsap.to(el, {
      height: 0,
      opacity: 0,
      marginTop: 0,
      duration: 0.5,
      ease: EASE.inOut,
      onComplete: () => setComposerMounted(false),
    });
  };

  // Swap animation for the copy-email button content (skipped on first render)
  const copySwapReadyRef = useRef(false);
  useEffect(() => {
    const el = copyContentRef.current;
    if (!copySwapReadyRef.current) {
      copySwapReadyRef.current = true;
      return;
    }
    if (!el || prefersReducedMotion()) return;
    const tween = gsap.fromTo(
      el,
      { yPercent: 70, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 0.5, ease: EASE.out, clearProps: 'transform,opacity' }
    );
    return () => {
      tween.kill();
    };
  }, [copied]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PORTFOLIO_PROFILE.contact.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${PORTFOLIO_PROFILE.contact.email}`;
    }
  };

  const emailSubject = 'Automation Inquiry';
  const emailBody = taskIdea
    ? `Hi Sivanandh,\n\nHere is a repetitive workflow I'd like to automate:\n${taskIdea}\n`
    : 'Hi Sivanandh,\n\nI would love to connect regarding an automation idea.\n';

  const mailtoHref = `mailto:${PORTFOLIO_PROFILE.contact.email}?subject=${encodeURIComponent(
    emailSubject
  )}&body=${encodeURIComponent(emailBody)}`;

  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    PORTFOLIO_PROFILE.contact.email
  )}&su=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;

  const wordmarkChars = Array.from(PORTFOLIO_PROFILE.name);

  return (
    <footer
      id="contact"
      ref={sectionRef}
      className="relative overflow-x-clip bg-transparent pb-0 pt-28 text-[#F9F7F2] sm:pt-36"
    >
      {/* Elastic MorphSVG top curve transitioning from cream (#F9F7F2) into black (#000000) */}
      <svg
        aria-hidden="true"
        preserveAspectRatio="none"
        viewBox="0 0 2278 683"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[360px] w-full overflow-visible sm:h-[420px]"
      >
        <path
          ref={bouncePathRef}
          id="bouncy-path"
          fill="#000000"
          d={prefersReducedMotion() ? FOOTER_CENTER_PATH : FOOTER_DOWN_PATH}
        />
      </svg>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 top-[260px] z-0 bg-[#000000] sm:top-[300px]"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-6 sm:px-10">
        {/* Top Editorial Grid */}
        <div className="grid gap-12 border-t border-[#F9F7F2]/15 pt-12 lg:grid-cols-12 lg:gap-10">
          {/* Left: Headline & Actions */}
          <div className="lg:col-span-7">
            <div data-reveal className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-[#F9F7F2]" />
              <span className="font-mono-label text-xs uppercase tracking-[0.22em] text-[#F9F7F2]/65">
                06 / Contact
              </span>
            </div>

            <h2
              ref={titleRef}
              className="mt-6 max-w-2xl font-display text-[clamp(2.1rem,5vw,4rem)] font-bold leading-[0.98] tracking-[-0.04em] text-[#F9F7F2]"
            >
              {PORTFOLIO_PROFILE.contact.headline}
            </h2>

            <p
              data-reveal
              data-reveal-delay="0.08"
              className="mt-5 max-w-lg text-sm leading-relaxed text-[#F9F7F2]/70 sm:text-base"
            >
              {PORTFOLIO_PROFILE.contact.subcopy}
            </p>

            <div
              data-reveal
              data-reveal-delay="0.12"
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <button
                type="button"
                data-magnetic="0.35"
                onPointerUp={(e) =>
                  triggerCtaTextFeedback(e, {
                    activeLabel: composerOpen ? 'Closing' : 'Opening',
                    doneLabel: composerOpen ? 'Closed!' : 'Ready!',
                    restLabel: 'Email me',
                  })
                }
                onClick={toggleComposer}
                aria-expanded={composerOpen}
                aria-controls="workflow-composer"
                className="inline-flex items-center gap-2.5 rounded-full bg-[#F9F7F2] px-6 py-3.5 text-sm font-semibold text-[#0C2B22] transition-colors hover:bg-[#3C554E] hover:text-[#F9F7F2] active:scale-[0.98]"
              >
                <Mail className="h-4 w-4" />
                <span data-cta-text>Email me</span>
              </button>

              <button
                type="button"
                data-magnetic="0.2"
                onClick={handleCopyEmail}
                className="inline-flex items-center overflow-hidden rounded-full border border-[#F9F7F2]/20 bg-transparent px-5 py-3.5 font-mono-label text-xs text-[#F9F7F2]/85 transition-colors hover:border-[#F9F7F2] hover:text-[#F9F7F2]"
              >
                <span ref={copyContentRef} className="inline-flex items-center gap-2.5" aria-live="polite">
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#F9F7F2]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#F9F7F2]/55" />
                      <span>{PORTFOLIO_PROFILE.contact.email}</span>
                    </>
                  )}
                </span>
              </button>
            </div>

            {composerMounted && (
              <div
                ref={composerRef}
                id="workflow-composer"
                className="mt-6 max-w-lg overflow-hidden"
              >
                <div className="rounded-2xl border border-[#F9F7F2]/15 bg-[#1A382F] p-5">
                  <label
                    data-composer-row
                    htmlFor="workflow-brief"
                    className="font-mono-label block text-[11px] uppercase tracking-[0.18em] text-[#F9F7F2]/65"
                  >
                    Outline your workflow or bottleneck (optional)
                  </label>
                  <textarea
                    data-composer-row
                    ref={textareaRef}
                    id="workflow-brief"
                    rows={3}
                    value={taskIdea}
                    onChange={(e) => setTaskIdea(e.target.value)}
                    placeholder="Inbound leads sit across email and Slack before manual CRM enrichment..."
                    className="mt-3 w-full rounded-xl border border-[#F9F7F2]/15 bg-[#071A14] p-3 text-sm text-[#F9F7F2] placeholder:text-[#F9F7F2]/35 focus:border-[#F9F7F2] focus:outline-none"
                  />
                  <div data-composer-row className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono-label text-[11px] text-[#F9F7F2]/55">
                      Launch directly in Gmail or your mail client
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={mailtoHref}
                        data-magnetic="0.2"
                        onPointerUp={(e) =>
                          triggerCtaTextFeedback(e, {
                            activeLabel: 'Sending',
                            doneLabel: 'Sent!',
                            restLabel: 'Mail App',
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#F9F7F2]/25 px-4 py-2.5 text-xs font-medium text-[#F9F7F2]/85 transition-colors hover:border-[#F9F7F2] hover:text-[#F9F7F2]"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span data-cta-text>Mail App</span>
                      </a>
                      <a
                        href={gmailHref}
                        target="_blank"
                        rel="noreferrer"
                        data-magnetic="0.3"
                        onPointerUp={(e) =>
                          triggerCtaTextFeedback(e, {
                            activeLabel: 'Sending',
                            doneLabel: 'Sent!',
                            restLabel: 'Open in Gmail',
                          })
                        }
                        className="inline-flex items-center gap-2 rounded-full bg-[#F9F7F2] px-5 py-2.5 text-xs font-semibold text-[#0C2B22] transition-colors hover:bg-[#3C554E] hover:text-[#F9F7F2]"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span data-cta-text>Open in Gmail</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right: Stark Editorial Index & Links Columns */}
          <div className="grid grid-cols-2 gap-8 border-t border-[#F9F7F2]/12 pt-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            {/* Sections Index */}
            <div data-reveal data-reveal-delay="0.1">
              <p className="font-mono-label text-[10px] uppercase tracking-[0.22em] text-[#F9F7F2]/50">
                Index
              </p>
              <ul className="mt-4 space-y-2.5">
                {FOOTER_NAV.map((item) => (
                  <li key={item.href}>
                    <button
                      type="button"
                      onClick={() => scrollToSection(item.href)}
                      className="group flex items-baseline gap-2.5 text-left text-sm text-[#F9F7F2]/80 transition-colors hover:text-[#F9F7F2]"
                    >
                      <span className="font-mono-label text-[10px] text-[#F9F7F2]/40 transition-colors group-hover:text-[#F9F7F2]">
                        {item.index}
                      </span>
                      <span className="font-medium tracking-tight transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1">
                        {item.label}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Connect Links */}
            <div data-reveal data-reveal-delay="0.18">
              <p className="font-mono-label text-[10px] uppercase tracking-[0.22em] text-[#F9F7F2]/50">
                Connect
              </p>
              <ul className="mt-4 space-y-3">
                <li>
                  <a
                    href={gmailHref}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between gap-2 border-b border-[#F9F7F2]/10 pb-2 text-sm text-[#F9F7F2]/85 transition-colors hover:border-[#F9F7F2]/50 hover:text-[#F9F7F2]"
                  >
                    <span className="truncate font-medium">Email</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#F9F7F2]/45 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#F9F7F2]" />
                  </a>
                </li>
                <li>
                  <a
                    href={PORTFOLIO_PROFILE.contact.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between gap-2 border-b border-[#F9F7F2]/10 pb-2 text-sm text-[#F9F7F2]/85 transition-colors hover:border-[#F9F7F2]/50 hover:text-[#F9F7F2]"
                  >
                    <span className="truncate font-medium">LinkedIn</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#F9F7F2]/45 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#F9F7F2]" />
                  </a>
                </li>
                <li>
                  <a
                    href={PORTFOLIO_PROFILE.contact.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between gap-2 border-b border-[#F9F7F2]/10 pb-2 text-sm text-[#F9F7F2]/85 transition-colors hover:border-[#F9F7F2]/50 hover:text-[#F9F7F2]"
                  >
                    <span className="truncate font-medium">GitHub</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#F9F7F2]/45 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#F9F7F2]" />
                  </a>
                </li>
              </ul>
              <p className="mt-4 truncate font-mono-label text-[11px] text-[#F9F7F2]/45">
                {PORTFOLIO_PROFILE.contact.linkedinLabel}
              </p>
              <p className="mt-1 truncate font-mono-label text-[11px] text-[#F9F7F2]/45">
                {PORTFOLIO_PROFILE.contact.githubLabel}
              </p>
            </div>
          </div>
        </div>

        {/* Middle Metadata Strip */}
        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-y border-[#F9F7F2]/12 py-4 font-mono-label text-[11px] uppercase tracking-[0.16em] text-[#F9F7F2]/55">
          <p>
            © {CURRENT_YEAR} {PORTFOLIO_PROFILE.name}
          </p>
          <p className="hidden sm:block">Autonomous AI &amp; Systems Architecture</p>
          <button
            type="button"
            data-magnetic="0.3"
            onPointerUp={(e) =>
              triggerCtaTextFeedback(e, {
                activeLabel: 'Scrolling',
                doneLabel: 'Top!',
                restLabel: 'Back to top',
              })
            }
            onClick={() => scrollToSection('#hero')}
            className="group inline-flex items-center gap-1.5 text-[#F9F7F2]/70 transition-colors hover:text-[#F9F7F2]"
          >
            <span data-cta-text>Back to top</span>
            <ArrowUp className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5" />
          </button>
        </div>
      </div>

      {/* Bottom Edge-to-Edge Wordmark cropped slightly below bottom edge */}
      <div
        ref={wordmarkRef}
        className="relative z-10 mt-10 w-full select-none overflow-hidden pt-4 sm:mt-14"
        aria-hidden="true"
      >
        <div
          ref={wordmarkInnerRef}
          className="-ml-[0.025em] inline-flex translate-y-[16%] items-baseline whitespace-nowrap font-display text-[19.8vw] font-bold leading-[0.76] tracking-[-0.055em] text-[#F9F7F2]"
        >
          {wordmarkChars.map((char, idx) => (
            <span
              key={`${char}-${idx}`}
              className="-mx-[0.04em] -mt-[0.25em] inline-block overflow-clip px-[0.04em] pt-[0.25em]"
            >
              <span
                data-wordmark-glyph
                className="inline-block will-change-transform"
              >
                {char}
              </span>
            </span>
          ))}
          <span className="-mx-[0.04em] -mt-[0.25em] inline-block overflow-clip px-[0.04em] pt-[0.25em]">
            <span
              data-wordmark-glyph
              className="ml-[0.04em] inline-block h-[0.155em] w-[0.155em] shrink-0 rounded-full bg-[#3C554E] align-baseline will-change-transform"
            />
          </span>
        </div>
      </div>
    </footer>
  );
}
