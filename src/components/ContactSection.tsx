import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUp, ArrowUpRight, Check, Copy, Mail, Send } from 'lucide-react';
import { PORTFOLIO_PROFILE } from '../data/portfolioData';
import { useLenisScroll } from '../hooks/useLenisScroll';
import { useScrollReveal } from '../utils/useScrollReveal';

gsap.registerPlugin(ScrollTrigger);

const CURRENT_YEAR = new Date().getFullYear();

const FOOTER_NAV = [
  { index: '01', label: 'About', href: '#about' },
  { index: '02', label: 'What I do', href: '#services' },
  { index: '03', label: 'Workflows', href: '#work' },
  { index: '04', label: 'Approach', href: '#automation' },
  { index: '05', label: 'Tools', href: '#tools' },
];

export function ContactSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const wordmarkInnerRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);

  const [copied, setCopied] = useState(false);
  const [draftCopied, setDraftCopied] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [taskIdea, setTaskIdea] = useState('');
  const { scrollToSection } = useLenisScroll();

  useScrollReveal(sectionRef, { start: 'top 96%' });

  useEffect(() => {
    const section = sectionRef.current;
    const titleEl = titleRef.current;
    const wordmarkEl = wordmarkRef.current;
    if (!section || !titleEl) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      if (titleEl.getBoundingClientRect().top < window.innerHeight * 0.96) {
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
          start: 'top 94%',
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

      if (wordmarkEl) {
        gsap.fromTo(
          wordmarkEl,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: wordmarkEl,
              start: 'top 98%',
              once: true,
            },
          }
        );
      }
    }, section);

    return () => {
      ctx.revert();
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

  useEffect(() => {
    if (!composerOpen || !composerRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const tween = gsap.fromTo(
      composerRef.current,
      { y: -10, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.32,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      }
    );

    return () => {
      tween.kill();
    };
  }, [composerOpen]);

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
  const trimmedIdea = taskIdea.trim();
  const emailBody = trimmedIdea
    ? `Hi Sivanandh,\n\nHere is a repetitive workflow I'd like to automate:\n${trimmedIdea}\n`
    : 'Hi Sivanandh,\n\nI would love to connect regarding an automation idea.\n';

  const mailtoHref = `mailto:${PORTFOLIO_PROFILE.contact.email}?subject=${encodeURIComponent(
    emailSubject
  )}&body=${encodeURIComponent(emailBody.replace(/\n/g, '\r\n'))}`;

  const gmailComposeHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    PORTFOLIO_PROFILE.contact.email
  )}&su=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;

  const handleCopyDraft = async () => {
    const draftText = `To: ${PORTFOLIO_PROFILE.contact.email}\nSubject: ${emailSubject}\n\n${emailBody}`;
    try {
      await navigator.clipboard.writeText(draftText);
      setDraftCopied(true);
      window.setTimeout(() => setDraftCopied(false), 2000);
    } catch {
      window.open(gmailComposeHref, '_blank', 'noopener,noreferrer');
    }
  };

  const wordmarkChars = Array.from(PORTFOLIO_PROFILE.name);

  return (
    <footer
      id="contact"
      ref={sectionRef}
      className="relative overflow-hidden bg-[#171D1A] pb-0 pt-20 text-[#F2F3EC] sm:pt-28"
    >
      <div className="relative z-10 mx-auto max-w-6xl px-6 sm:px-10">
        {/* Top Editorial Grid */}
        <div className="grid gap-12 border-t border-[#F2F3EC]/15 pt-12 lg:grid-cols-12 lg:gap-10">
          {/* Left: Headline & Actions */}
          <div className="lg:col-span-7">
            <div data-reveal className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-[#B5D83D]" />
              <span className="font-mono-label text-xs uppercase tracking-[0.22em] text-[#F2F3EC]/65">
                06 / Contact
              </span>
            </div>

            <h2
              ref={titleRef}
              className="mt-6 max-w-2xl font-display text-[clamp(2.1rem,5vw,4rem)] font-bold leading-[0.98] tracking-[-0.04em] text-[#F2F3EC]"
            >
              {PORTFOLIO_PROFILE.contact.headline}
            </h2>

            <p
              data-reveal
              data-reveal-delay="0.08"
              className="mt-5 max-w-lg text-sm leading-relaxed text-[#F2F3EC]/70 sm:text-base"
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
                onClick={() => setComposerOpen((prev) => !prev)}
                className="inline-flex items-center gap-2.5 rounded-full bg-[#B5D83D] px-6 py-3.5 text-sm font-semibold text-[#171D1A] transition-colors hover:bg-[#c5e552] active:scale-[0.98]"
              >
                <Mail className="h-4 w-4" />
                <span>Email me</span>
              </button>

              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-2.5 rounded-full border border-[#F2F3EC]/20 bg-transparent px-5 py-3.5 font-mono-label text-xs text-[#F2F3EC]/85 transition-colors hover:border-[#B5D83D] hover:text-[#B5D83D]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#B5D83D]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#F2F3EC]/55" />
                    <span>{PORTFOLIO_PROFILE.contact.email}</span>
                  </>
                )}
              </button>
            </div>

            {composerOpen && (
              <div
                ref={composerRef}
                className="mt-6 max-w-lg rounded-2xl border border-[#F2F3EC]/15 bg-[#1E2521] p-5"
              >
                <label
                  htmlFor="workflow-brief"
                  className="font-mono-label block text-[11px] uppercase tracking-[0.18em] text-[#F2F3EC]/65"
                >
                  Describe the repetitive workflow (optional)
                </label>
                <textarea
                  id="workflow-brief"
                  rows={3}
                  value={taskIdea}
                  onChange={(e) => setTaskIdea(e.target.value)}
                  placeholder="Every week we copy incoming form rows into a report..."
                  className="mt-3 w-full rounded-xl border border-[#F2F3EC]/15 bg-[#121714] p-3 text-sm text-[#F2F3EC] placeholder:text-[#F2F3EC]/35 focus:border-[#B5D83D] focus:outline-none"
                />
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 font-mono-label text-[11px] text-[#F2F3EC]/60">
                    <a
                      href={mailtoHref}
                      className="underline decoration-[#F2F3EC]/25 underline-offset-4 transition-colors hover:text-[#B5D83D] hover:decoration-[#B5D83D]"
                    >
                      Use mail app
                    </a>
                    <span aria-hidden="true" className="text-[#F2F3EC]/25">·</span>
                    <button
                      type="button"
                      onClick={handleCopyDraft}
                      className="inline-flex items-center gap-1.5 transition-colors hover:text-[#B5D83D]"
                    >
                      {draftCopied ? (
                        <>
                          <Check className="h-3 w-3 text-[#B5D83D]" />
                          <span className="text-[#B5D83D]">Draft copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy draft</span>
                        </>
                      )}
                    </button>
                  </div>
                  <a
                    href={gmailComposeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#B5D83D] px-5 py-2.5 text-xs font-semibold text-[#171D1A] transition-colors hover:bg-[#c5e552]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Open Email Draft</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Right: Stark Editorial Index & Links Columns */}
          <div className="grid grid-cols-2 gap-8 border-t border-[#F2F3EC]/12 pt-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            {/* Sections Index */}
            <div>
              <p className="font-mono-label text-[10px] uppercase tracking-[0.22em] text-[#F2F3EC]/50">
                Index
              </p>
              <ul className="mt-4 space-y-2.5">
                {FOOTER_NAV.map((item) => (
                  <li key={item.href}>
                    <button
                      type="button"
                      onClick={() => scrollToSection(item.href)}
                      className="group flex items-baseline gap-2.5 text-left text-sm text-[#F2F3EC]/80 transition-colors hover:text-[#B5D83D]"
                    >
                      <span className="font-mono-label text-[10px] text-[#F2F3EC]/40 transition-colors group-hover:text-[#B5D83D]">
                        {item.index}
                      </span>
                      <span className="font-medium tracking-tight">{item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Connect Links */}
            <div>
              <p className="font-mono-label text-[10px] uppercase tracking-[0.22em] text-[#F2F3EC]/50">
                Connect
              </p>
              <ul className="mt-4 space-y-3">
                <li>
                  <a
                    href={`mailto:${PORTFOLIO_PROFILE.contact.email}`}
                    className="group flex items-center justify-between gap-2 border-b border-[#F2F3EC]/10 pb-2 text-sm text-[#F2F3EC]/85 transition-colors hover:border-[#B5D83D]/50 hover:text-[#B5D83D]"
                  >
                    <span className="truncate font-medium">Email</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#F2F3EC]/45 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#B5D83D]" />
                  </a>
                </li>
                <li>
                  <a
                    href={PORTFOLIO_PROFILE.contact.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between gap-2 border-b border-[#F2F3EC]/10 pb-2 text-sm text-[#F2F3EC]/85 transition-colors hover:border-[#B5D83D]/50 hover:text-[#B5D83D]"
                  >
                    <span className="truncate font-medium">LinkedIn</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#F2F3EC]/45 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#B5D83D]" />
                  </a>
                </li>
                <li>
                  <a
                    href={PORTFOLIO_PROFILE.contact.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between gap-2 border-b border-[#F2F3EC]/10 pb-2 text-sm text-[#F2F3EC]/85 transition-colors hover:border-[#B5D83D]/50 hover:text-[#B5D83D]"
                  >
                    <span className="truncate font-medium">GitHub</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#F2F3EC]/45 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#B5D83D]" />
                  </a>
                </li>
              </ul>
              <p className="mt-4 truncate font-mono-label text-[11px] text-[#F2F3EC]/45">
                {PORTFOLIO_PROFILE.contact.linkedinLabel}
              </p>
              <p className="mt-1 truncate font-mono-label text-[11px] text-[#F2F3EC]/45">
                {PORTFOLIO_PROFILE.contact.githubLabel}
              </p>
            </div>
          </div>
        </div>

        {/* Middle Metadata Strip */}
        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-y border-[#F2F3EC]/12 py-4 font-mono-label text-[11px] uppercase tracking-[0.16em] text-[#F2F3EC]/55">
          <p>
            © {CURRENT_YEAR} {PORTFOLIO_PROFILE.name}
          </p>
          <p className="hidden sm:block">Automation &amp; Creative Systems</p>
          <button
            type="button"
            onClick={() => scrollToSection('#hero')}
            className="group inline-flex items-center gap-1.5 text-[#F2F3EC]/70 transition-colors hover:text-[#B5D83D]"
          >
            <span>Back to top</span>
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
          className="-ml-[0.025em] inline-flex translate-y-[16%] items-baseline whitespace-nowrap font-display text-[19.8vw] font-bold leading-[0.76] tracking-[-0.055em] text-[#F2F3EC]"
        >
          {wordmarkChars.map((char, idx) => (
            <span
              key={`${char}-${idx}`}
              className="inline-block transition-all duration-200 hover:-translate-y-2 hover:text-[#B5D83D]"
            >
              {char}
            </span>
          ))}
          <span className="ml-[0.04em] inline-block h-[0.155em] w-[0.155em] shrink-0 rounded-full bg-[#B5D83D] align-baseline" />
        </div>
      </div>
    </footer>
  );
}
