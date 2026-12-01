import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useLenisScroll } from '../hooks/useLenisScroll';

gsap.registerPlugin(ScrollTrigger);

interface NavbarProps {
  onNavigate: (target: string) => void;
}

const NAV_ITEMS = [
  { label: 'About', hint: 'Overview', href: '#about' },
  { label: 'Work', hint: 'Case studies', href: '#work' },
  { label: 'Automation', hint: 'My approach', href: '#automation' },
  { label: 'Contact', hint: 'Get in touch', href: '#contact' },
];

export function Navbar({ onNavigate }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [onDarkHero, setOnDarkHero] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const { acquireScrollLock, releaseScrollLock } = useLenisScroll();

  // Navbar entrance animation
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { y: -48, opacity: 0, scale: 0.95 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.85,
          ease: 'power4.out',
          delay: 0.08,
          clearProps: 'transform,opacity',
        }
      );
    }, navRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const darkSections = [
      document.getElementById('work'),
      document.getElementById('contact'),
    ].filter(Boolean) as HTMLElement[];

    const navSections = NAV_ITEMS.map((item) => ({
      href: item.href,
      el: document.getElementById(item.href.slice(1)),
    })).filter(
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

      // Adapt navbar contrast when positioned over dark sections (#work or #contact)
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

  useEffect(() => {
    if (!mobileOpen) return;
    acquireScrollLock('mobile-menu');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      releaseScrollLock('mobile-menu');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen, acquireScrollLock, releaseScrollLock]);

  const handleLinkClick = (href: string) => {
    setMobileOpen(false);
    releaseScrollLock('mobile-menu');
    requestAnimationFrame(() => {
      onNavigate(href);
    });
  };

  const navSurfaceClass = mobileOpen
    ? onDarkHero
      ? 'border border-[#F2F3EC]/15 bg-[#171D1A] text-[#F2F3EC] shadow-lg shadow-black/25'
      : 'border border-[#171D1A]/12 bg-[#F2F3EC] text-[#171D1A] shadow-sm shadow-[#171D1A]/10'
    : scrolled
      ? onDarkHero
        ? 'border border-[#F2F3EC]/15 bg-[#171D1A]/90 text-[#F2F3EC] backdrop-blur-md shadow-lg shadow-black/20'
        : 'border border-[#171D1A]/12 bg-[#F2F3EC]/90 text-[#171D1A] backdrop-blur-md shadow-sm shadow-[#171D1A]/5'
      : 'border border-transparent bg-transparent text-[#171D1A]';

  return (
    <>
      {/* Mobile tap-outside scrim (outside header to avoid backdrop-filter/compositor mirroring) */}
      <div
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-[#171D1A]/35 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:hidden ${
          mobileOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
      />

      <header ref={navRef} className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-8 sm:pt-5 pointer-events-none">

      <nav
        aria-label="Primary Navigation"
        className={`mx-auto max-w-6xl overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-auto md:overflow-visible md:rounded-full md:duration-500 ${
          mobileOpen ? 'rounded-3xl' : 'rounded-[30px]'
        } ${navSurfaceClass}`}
      >
        {/* Top bar row */}
        <div className="flex w-full items-center justify-between px-5 py-3">
          <button
            type="button"
            onClick={() => handleLinkClick('#hero')}
            className="group text-left font-display text-base font-semibold tracking-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B5D83D]/60 focus-visible:rounded-md"
          >
            <span>Sivanandh</span>
            <span
              className="ml-[0.06em] inline-block h-[0.25em] w-[0.25em] rounded-full bg-[#B5D83D] align-baseline transition-transform duration-300 group-hover:scale-150"
              aria-hidden="true"
            />
            <span className="sr-only">.</span>
          </button>

          {/* Desktop links */}
          <ul className="hidden items-center gap-7 md:flex">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <button
                  type="button"
                  onClick={() => handleLinkClick(item.href)}
                  className={`group relative text-sm font-medium tracking-tight transition-colors duration-300 ${
                    onDarkHero
                      ? 'text-[#F2F3EC]/75 hover:text-[#F2F3EC]'
                      : 'text-[#171D1A]/70 hover:text-[#171D1A]'
                  }`}
                >
                  <span className="relative">
                    {item.label}
                    <span className="absolute -bottom-0.5 left-0 h-[2px] w-full origin-left scale-x-0 bg-[#B5D83D] transition-transform duration-300 ease-out group-hover:scale-x-100 motion-reduce:transition-none" />
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-200 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B5D83D]/60 md:hidden ${
              mobileOpen
                ? onDarkHero
                  ? 'border-[#B5D83D]/40 bg-[#B5D83D]/15 text-[#B5D83D]'
                  : 'border-[#171D1A]/25 bg-[#B5D83D] text-[#171D1A]'
                : onDarkHero
                  ? 'border-[#F2F3EC]/15 bg-[#F2F3EC]/5 text-[#F2F3EC] hover:bg-[#F2F3EC]/10'
                  : 'border-[#171D1A]/15 bg-white/70 text-[#171D1A] hover:bg-[#171D1A]/5'
            }`}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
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
              className={`divide-y border-t px-2.5 py-1.5 ${
                onDarkHero
                  ? 'divide-[#F2F3EC]/[0.08] border-[#F2F3EC]/10'
                  : 'divide-[#171D1A]/[0.07] border-[#171D1A]/[0.08]'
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
                      className={`group flex w-full items-center justify-between rounded-2xl px-3.5 py-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B5D83D]/60 ${
                        isActive
                          ? onDarkHero
                            ? 'bg-[#F2F3EC]/[0.08]'
                            : 'bg-[#B5D83D]/25'
                          : onDarkHero
                            ? 'active:bg-[#F2F3EC]/[0.06]'
                            : 'active:bg-[#171D1A]/[0.04]'
                      }`}
                    >
                      <div className="flex items-baseline gap-3">
                        <span
                          className={`font-display text-[17px] font-medium tracking-tight ${
                            isActive
                              ? onDarkHero
                                ? 'text-[#B5D83D]'
                                : 'text-[#171D1A]'
                              : onDarkHero
                                ? 'text-[#F2F3EC]'
                                : 'text-[#171D1A]'
                          }`}
                        >
                          {item.label}
                        </span>
                        <span
                          className={`text-xs ${
                            onDarkHero ? 'text-[#F2F3EC]/55' : 'text-[#171D1A]/55'
                          }`}
                        >
                          {item.hint}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        {isActive && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#B5D83D]" />
                        )}
                        <ArrowUpRight
                          className={`h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                            isActive
                              ? onDarkHero
                                ? 'text-[#B5D83D]'
                                : 'text-[#171D1A]'
                              : onDarkHero
                                ? 'text-[#F2F3EC]/50'
                                : 'text-[#171D1A]/50'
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
                  ? 'border-[#F2F3EC]/10 bg-[#F2F3EC]/[0.03]'
                  : 'border-[#171D1A]/[0.08] bg-[#171D1A]/[0.03]'
              }`}
            >
              <span
                className={`text-xs ${
                  onDarkHero ? 'text-[#F2F3EC]/70' : 'text-[#171D1A]/65'
                }`}
              >
                Workflow &amp; automation systems
              </span>
              <button
                type="button"
                tabIndex={mobileOpen ? 0 : -1}
                onClick={() => handleLinkClick('#contact')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#B5D83D] px-3.5 py-1.5 text-xs font-semibold text-[#171D1A] shadow-sm transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B5D83D]/60"
              >
                <span>Let&apos;s talk</span>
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
