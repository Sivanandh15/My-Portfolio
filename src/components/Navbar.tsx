import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useLenisScroll } from '../hooks/useLenisScroll';
import { triggerCtaTextFeedback } from '../utils/ctaTextFeedback';
import {
  gsap,
  ScrollTrigger,
  EASE,
  onIntroChromeReady,
  prefersReducedMotion,
} from '../lib/motion';

interface NavbarProps {
  onNavigate: (target: string) => void;
}

// `sections` are the page sections during which a link reads as active
const NAV_ITEMS = [
  { label: 'About', hint: 'Architecture', href: '#about', sections: ['about', 'services'] },
  { label: 'Work', hint: 'Blueprints', href: '#work', sections: ['work'] },
  { label: 'Automation', hint: 'Methodology', href: '#automation', sections: ['automation', 'tools'] },
  { label: 'Contact', hint: 'Start a build', href: '#contact', sections: ['contact'] },
];

export function Navbar({ onNavigate }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [onDarkHero, setOnDarkHero] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const linkRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const mobileListRef = useRef<HTMLUListElement>(null);
  const menuIconRef = useRef<HTMLSpanElement>(null);
  const mobileOpenRef = useRef(false);
  const showNavRef = useRef<() => void>(() => {});
  const pillPlacedRef = useRef(false);
  const { acquireScrollLock, releaseScrollLock } = useLenisScroll();

  useEffect(() => {
    mobileOpenRef.current = mobileOpen;
  }, [mobileOpen]);

  // Entrance: hold the bar back until the hero intro hands over, then drop it in and stagger its items
  useLayoutEffect(() => {
    const el = navRef.current;
    if (!el || prefersReducedMotion()) return;

    const items = el.querySelectorAll<HTMLElement>('[data-nav-item]');
    const ctx = gsap.context(() => {
      gsap.set(el, { y: -40, opacity: 0 });
      gsap.set(items, { y: -14, opacity: 0 });
    });

    const cancel = onIntroChromeReady(() => {
      ctx.add(() => {
        gsap
          .timeline()
          .to(el, { y: 0, opacity: 1, duration: 1.1, ease: EASE.out })
          .to(
            items,
            {
              y: 0,
              opacity: 1,
              duration: 0.8,
              stagger: 0.06,
              ease: EASE.out,
              clearProps: 'transform,opacity',
            },
            0.12
          );
      });
    });

    return () => {
      cancel();
      ctx.revert();
    };
  }, []);

  // Hide on scroll down, reveal on scroll up; plus the page progress hairline
  useEffect(() => {
    const el = navRef.current;
    const progress = progressRef.current;
    if (!el || !progress) return;

    const reduced = prefersReducedMotion();
    let hidden = false;
    const setHidden = (next: boolean) => {
      if (next === hidden) return;
      hidden = next;
      gsap.to(el, {
        yPercent: next ? -160 : 0,
        duration: reduced ? 0 : next ? 0.55 : 0.8,
        ease: next ? EASE.inOut : EASE.out,
        overwrite: 'auto',
      });
    };
    showNavRef.current = () => setHidden(false);

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: (self) => {
          if (mobileOpenRef.current || self.scroll() < 140) {
            setHidden(false);
            return;
          }
          const v = self.getVelocity();
          if (self.direction === 1 && v > 30) setHidden(true);
          else if (self.direction === -1 && v < -60) setHidden(false);
        },
      });

      gsap.fromTo(
        progress,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: { start: 0, end: 'max', scrub: reduced ? true : 0.4 },
        }
      );
    });

    return () => {
      showNavRef.current = () => {};
      ctx.revert();
    };
  }, []);

  useEffect(() => {
    const darkSections = [
      document.getElementById('hero'),
      document.getElementById('work'),
      document.getElementById('contact'),
    ].filter(Boolean) as HTMLElement[];

    const navSections = NAV_ITEMS.flatMap((item) =>
      item.sections.map((id) => ({ href: item.href, el: document.getElementById(id) }))
    ).filter(
      (entry): entry is { href: string; el: HTMLElement } => entry.el !== null
    );

    let darkBounds: Array<{ top: number; bottom: number }> = [];
    let navBounds: Array<{ href: string; top: number; bottom: number }> = [];
    let rafId = 0;
    let boundsRaf = 0;

    const measureBounds = () => {
      boundsRaf = 0;
      const sy = window.scrollY;
      darkBounds = darkSections.map((el) => {
        const rect = el.getBoundingClientRect();
        return { top: rect.top + sy, bottom: rect.bottom + sy };
      });
      navBounds = navSections.map(({ href, el }) => {
        const rect = el.getBoundingClientRect();
        return { href, top: rect.top + sy, bottom: rect.bottom + sy };
      });
    };

    const scheduleBounds = () => {
      if (boundsRaf) return;
      boundsRaf = requestAnimationFrame(() => {
        measureBounds();
        updateNav();
      });
    };

    const updateNav = () => {
      rafId = 0;
      const y = window.scrollY;
      setScrolled(y > 32);

      // Adapt navbar contrast when positioned over dark sections (#hero, #work or #contact)
      const probeNav = y + 48;
      const isOverDark = darkBounds.some(
        (b) => probeNav >= b.top && probeNav < b.bottom
      );
      setOnDarkHero(isOverDark);

      const probeActive = y + 160;
      let current = '';
      for (const item of navBounds) {
        if (probeActive >= item.top && probeActive < item.bottom) {
          current = item.href;
          break;
        }
      }
      setActiveSection(current);
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateNav);
      }
    };

    measureBounds();
    updateNav();

    const ro = new ResizeObserver(scheduleBounds);
    ro.observe(document.body);
    ScrollTrigger.addEventListener('refresh', scheduleBounds);
    window.addEventListener('resize', scheduleBounds, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (boundsRaf) cancelAnimationFrame(boundsRaf);
      ro.disconnect();
      ScrollTrigger.removeEventListener('refresh', scheduleBounds);
      window.removeEventListener('resize', scheduleBounds);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Sliding pill behind the active desktop link
  useEffect(() => {
    const pill = pillRef.current;
    if (!pill) return;

    const place = (immediate: boolean) => {
      const btn = activeSection ? linkRefs.current[activeSection] : null;
      if (!btn || btn.offsetWidth === 0) {
        gsap.to(pill, { opacity: 0, scale: 0.85, duration: 0.35, ease: EASE.out, overwrite: 'auto' });
        return;
      }
      const target = { x: btn.offsetLeft, width: btn.offsetWidth, opacity: 1, scale: 1 };
      if (immediate || !pillPlacedRef.current || prefersReducedMotion()) {
        // First appearance: settle in place without sliding in from the left edge
        gsap.set(pill, { x: target.x, width: target.width });
        gsap.to(pill, { opacity: 1, scale: 1, duration: 0.45, ease: EASE.out, overwrite: 'auto' });
      } else {
        gsap.to(pill, { ...target, duration: 0.75, ease: EASE.out, overwrite: 'auto' });
      }
      pillPlacedRef.current = true;
    };

    place(false);
    const onResize = () => place(true);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [activeSection]);

  useEffect(() => {
    if (!mobileOpen) return;
    acquireScrollLock('mobile-menu');
    showNavRef.current();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      releaseScrollLock('mobile-menu');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen, acquireScrollLock, releaseScrollLock]);

  // Mobile menu choreography: icon morph + items cascading in
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const icon = menuIconRef.current;
    const tweens: gsap.core.Tween[] = [];
    if (icon) {
      tweens.push(
        gsap.fromTo(
          icon,
          { rotate: mobileOpen ? -90 : 90, scale: 0.6 },
          { rotate: 0, scale: 1, duration: 0.55, ease: EASE.pop }
        )
      );
    }
    const list = mobileListRef.current;
    if (mobileOpen && list) {
      const rows = list.querySelectorAll<HTMLElement>('li');
      tweens.push(
        gsap.fromTo(
          rows,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            stagger: 0.06,
            delay: 0.12,
            ease: EASE.out,
            clearProps: 'transform,opacity',
          }
        )
      );
    }
    return () => tweens.forEach((t) => t.kill());
  }, [mobileOpen]);

  const handleLinkClick = (href: string) => {
    setMobileOpen(false);
    releaseScrollLock('mobile-menu');
    requestAnimationFrame(() => {
      onNavigate(href);
    });
  };

  const navSurfaceClass = mobileOpen
    ? onDarkHero
      ? 'border border-[#F9F7F2]/15 bg-[#0C2B22] text-[#F9F7F2] shadow-lg shadow-black/25'
      : 'border border-[#0C2B22]/12 bg-[#F9F7F2] text-[#0C2B22] shadow-sm shadow-[#0C2B22]/10'
    : scrolled
      ? onDarkHero
        ? 'border border-[#F9F7F2]/15 bg-[#0C2B22]/90 text-[#F9F7F2] backdrop-blur-md shadow-lg shadow-black/20'
        : 'border border-[#0C2B22]/12 bg-[#F9F7F2]/90 text-[#0C2B22] backdrop-blur-md shadow-sm shadow-[#0C2B22]/5'
      : onDarkHero
        ? 'border border-transparent bg-transparent text-[#F9F7F2]'
        : 'border border-transparent bg-transparent text-[#0C2B22]';

  // Accent adapts to the surface: sage on cream, cream on forest
  const accentBgClass = onDarkHero ? 'bg-[#F9F7F2]' : 'bg-[#3C554E]';
  const focusRingClass = onDarkHero ? 'focus-visible:ring-[#F9F7F2]/60' : 'focus-visible:ring-[#3C554E]/60';

  return (
    <>
      {/* Page progress hairline; difference blending keeps it visible on every surface */}
      <div
        ref={progressRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] origin-left scale-x-0 bg-[#F9F7F2] mix-blend-difference"
      />

      {/* Mobile tap-outside scrim (outside header to avoid backdrop-filter/compositor mirroring) */}
      <div
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-[#0C2B22]/35 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:hidden ${
          mobileOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
      />

      <header
        ref={navRef}
        onFocusCapture={() => showNavRef.current()}
        className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-8 sm:pt-5 pointer-events-none"
      >

      <nav
        aria-label="Primary Navigation"
        className={`mx-auto max-w-6xl overflow-hidden transition-[background-color,border-color,box-shadow,border-radius,color] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-auto md:overflow-visible md:rounded-full md:duration-500 ${
          mobileOpen ? 'rounded-3xl' : 'rounded-[30px]'
        } ${navSurfaceClass}`}
      >
        {/* Top bar row */}
        <div className="flex w-full items-center justify-between px-5 py-3">
          <button
            type="button"
            data-nav-item
            data-magnetic="0.3"
            onClick={() => handleLinkClick('#hero')}
            className={`group flex items-baseline text-left font-display text-base font-semibold tracking-tight focus:outline-none focus-visible:ring-2 ${focusRingClass} focus-visible:rounded-md`}
          >
            <span>Sivanandh</span>
            {/* Full stop, echoing the hero's "Sivanandh." — sits on the baseline in the brand green */}
            <span
              className="ml-[0.06em] inline-block size-[0.26em] origin-bottom rounded-full bg-[#3C554E] transition-transform duration-300 group-hover:scale-150"
              aria-hidden="true"
            />
          </button>

          {/* Desktop links with a GSAP-driven active pill */}
          <ul className="relative hidden items-center gap-1 md:flex">
            <span
              ref={pillRef}
              aria-hidden="true"
              className={`pointer-events-none absolute left-0 top-1/2 h-8 -translate-y-1/2 rounded-full opacity-0 transition-[background-color] duration-500 ${
                onDarkHero ? 'bg-[#F9F7F2]/[0.13]' : 'bg-[#0C2B22]/[0.07]'
              }`}
            />
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.href;
              return (
                <li key={item.href} data-nav-item>
                  <button
                    ref={(el) => {
                      linkRefs.current[item.href] = el;
                    }}
                    type="button"
                    onClick={() => handleLinkClick(item.href)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`relative z-10 -my-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium tracking-tight transition-colors duration-300 ${
                      onDarkHero
                        ? isActive
                          ? 'text-[#F9F7F2]'
                          : 'text-[#F9F7F2]/70 hover:text-[#F9F7F2]'
                        : isActive
                          ? 'text-[#0C2B22]'
                          : 'text-[#0C2B22]/65 hover:text-[#0C2B22]'
                    }`}
                  >
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Mobile menu trigger */}
          <button
            type="button"
            data-nav-item
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition-[background-color,border-color,color] duration-200 active:scale-95 focus:outline-none focus-visible:ring-2 ${focusRingClass} md:hidden ${
              mobileOpen
                ? onDarkHero
                  ? 'border-[#F9F7F2]/40 bg-[#F9F7F2]/15 text-[#F9F7F2]'
                  : 'border-[#0C2B22]/25 bg-[#3C554E] text-[#F9F7F2]'
                : onDarkHero
                  ? 'border-[#F9F7F2]/15 bg-[#F9F7F2]/5 text-[#F9F7F2] hover:bg-[#F9F7F2]/10'
                  : 'border-[#0C2B22]/15 bg-[#F9F7F2]/70 text-[#0C2B22] hover:bg-[#0C2B22]/5'
            }`}
          >
            <span ref={menuIconRef} className="flex">
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </span>
          </button>
        </div>

        {/* Expandable Mobile Section inside the same top container */}
        <div
          aria-hidden={!mobileOpen}
          className={`grid transition-[grid-template-rows,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] md:hidden ${
            mobileOpen
              ? 'grid-rows-[1fr] opacity-100'
              : 'pointer-events-none grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <ul
              ref={mobileListRef}
              className={`divide-y border-t px-2.5 py-1.5 ${
                onDarkHero
                  ? 'divide-[#F9F7F2]/[0.08] border-[#F9F7F2]/10'
                  : 'divide-[#0C2B22]/[0.07] border-[#0C2B22]/[0.08]'
              }`}
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.href;
                return (
                  <li key={item.href}>
                    <button
                      type="button"
                      tabIndex={mobileOpen ? 0 : -1}
                      onClick={() => handleLinkClick(item.href)}
                      className={`group flex w-full items-center justify-between rounded-2xl px-3.5 py-3 text-left transition-colors focus:outline-none focus-visible:ring-2 ${focusRingClass} ${
                        isActive
                          ? onDarkHero
                            ? 'bg-[#F9F7F2]/[0.08]'
                            : 'bg-[#3C554E]/25'
                          : onDarkHero
                            ? 'active:bg-[#F9F7F2]/[0.06]'
                            : 'active:bg-[#0C2B22]/[0.04]'
                      }`}
                    >
                      <div className="flex items-baseline gap-3">
                        <span
                          className={`font-display text-[17px] font-medium tracking-tight ${
                            onDarkHero ? 'text-[#F9F7F2]' : 'text-[#0C2B22]'
                          }`}
                        >
                          {item.label}
                        </span>
                        <span
                          className={`text-xs ${
                            onDarkHero ? 'text-[#F9F7F2]/55' : 'text-[#0C2B22]/55'
                          }`}
                        >
                          {item.hint}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        {isActive && (
                          <span className={`h-1.5 w-1.5 rounded-full ${accentBgClass}`} />
                        )}
                        <ArrowUpRight
                          className={`h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                            isActive
                              ? onDarkHero
                                ? 'text-[#F9F7F2]'
                                : 'text-[#0C2B22]'
                              : onDarkHero
                                ? 'text-[#F9F7F2]/50'
                                : 'text-[#0C2B22]/50'
                          }`}
                        />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div
              className={`flex items-center justify-between border-t px-5 py-3 ${
                onDarkHero
                  ? 'border-[#F9F7F2]/10 bg-[#F9F7F2]/[0.03]'
                  : 'border-[#0C2B22]/[0.08] bg-[#0C2B22]/[0.03]'
              }`}
            >
              <span
                className={`text-xs ${
                  onDarkHero ? 'text-[#F9F7F2]/70' : 'text-[#0C2B22]/65'
                }`}
              >
                Autonomous AI &amp; systems engineering
              </span>
              <button
                type="button"
                tabIndex={mobileOpen ? 0 : -1}
                onPointerUp={(e) =>
                  triggerCtaTextFeedback(e, {
                    activeLabel: 'Opening',
                    doneLabel: 'Ready!',
                    restLabel: "Let's talk",
                  })
                }
                onClick={() => handleLinkClick('#contact')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-sm transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 ${focusRingClass} ${onDarkHero ? 'bg-[#F9F7F2] text-[#0C2B22]' : 'bg-[#3C554E] text-[#F9F7F2]'}`}
              >
                <span data-cta-text>Let&apos;s talk</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </nav>
    </header>
    </>
  );
}
