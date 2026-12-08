import { type ComponentType, type PointerEvent as ReactPointerEvent, type SVGProps, useEffect, useMemo, useRef } from 'react';
import { buildAskAiContextPrompt, PORTFOLIO_PROFILE } from '../data/portfolioData';
import { EASE, gsap, prefersReducedMotion, ScrollTrigger } from '../lib/motion';
import { triggerCtaTextFeedback } from '../utils/ctaTextFeedback';

type IconProps = SVGProps<SVGSVGElement>;

function ClaudeIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M4.709 15.955l4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 01-.104-.729L6.283.134 6.696 1l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 1.81 2.006 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006z" />
    </svg>
  );
}

function ChatGptIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z" />
    </svg>
  );
}

interface AiProvider {
  id: string;
  label: string;
  ariaLabel: string;
  buildUrl: (prompt: string) => string;
  Icon: ComponentType<IconProps>;
}

const AI_PROVIDERS: readonly AiProvider[] = [
  {
    id: 'claude',
    label: 'CLAUDE',
    ariaLabel: `Open a new chat in Claude pre-loaded with context about ${PORTFOLIO_PROFILE.name}`,
    buildUrl: (prompt) => `https://claude.ai/new?q=${encodeURIComponent(prompt)}`,
    Icon: ClaudeIcon,
  },
  {
    id: 'chatgpt',
    label: 'CHATGPT',
    ariaLabel: `Open a new chat in ChatGPT pre-loaded with context about ${PORTFOLIO_PROFILE.name}`,
    buildUrl: (prompt) => `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`,
    Icon: ChatGptIcon,
  },
];

/** Frosted glass card letting visitors open Claude or ChatGPT with pre-loaded portfolio context. */
export function AskAICard() {
  const cardRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const quickGlowRef = useRef<{ x: gsap.QuickToFunc; y: gsap.QuickToFunc } | null>(null);

  const contextPrompt = useMemo(() => buildAskAiContextPrompt(), []);

  useEffect(() => {
    const card = cardRef.current;
    if (!card || prefersReducedMotion()) return;

    const pills = Array.from(card.querySelectorAll<HTMLElement>('[data-ask-pill]'));
    let played = false;

    const play = () => {
      if (played) return;
      played = true;

      const tl = gsap.timeline();
      tl.fromTo(
        card,
        { y: 26, opacity: 0, scale: 0.985 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.85,
          ease: EASE.out,
          clearProps: 'transform,opacity',
        }
      );

      if (pills.length > 0) {
        tl.fromTo(
          pills,
          { y: 12, opacity: 0, scale: 0.96 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.55,
            stagger: 0.08,
            ease: EASE.out,
            clearProps: 'transform,opacity',
          },
          '-=0.52'
        );
      }
    };

    const ctx = gsap.context(() => {
      if (card.getBoundingClientRect().top < window.innerHeight * 0.92) {
        play();
        return;
      }

      gsap.set(card, { y: 26, opacity: 0, scale: 0.985 });
      if (pills.length > 0) {
        gsap.set(pills, { y: 12, opacity: 0, scale: 0.96 });
      }

      ScrollTrigger.create({
        trigger: card,
        start: 'top 90%',
        once: true,
        onEnter: play,
      });
    }, card);

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          ctx.add(play);
          io.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    io.observe(card);

    return () => {
      io.disconnect();
      ctx.revert();
    };
  }, []);

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const glow = glowRef.current;
    if (!glow) return;

    if (!quickGlowRef.current) {
      quickGlowRef.current = {
        x: gsap.quickTo(glow, 'x', { duration: 0.35, ease: 'power3.out' }),
        y: gsap.quickTo(glow, 'y', { duration: 0.35, ease: 'power3.out' }),
      };
    }

    const rect = e.currentTarget.getBoundingClientRect();
    quickGlowRef.current.x(e.clientX - rect.left);
    quickGlowRef.current.y(e.clientY - rect.top);
  };

  return (
    <div className="relative mt-10 max-w-2xl">
      {/* Subtle atmospheric sage & cream wash behind the frosted glass */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 -z-10 overflow-hidden rounded-[34px]"
      >
        <div className="absolute -right-8 -top-10 h-44 w-44 rounded-full bg-[#3C554E]/[0.18] blur-3xl" />
        <div className="absolute -bottom-12 right-12 h-48 w-56 rounded-full bg-[#3C554E]/[0.14] blur-3xl" />
        <div className="absolute -left-6 top-0 h-40 w-48 rounded-full bg-white/80 blur-2xl" />
      </div>

      <div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        className="group relative overflow-hidden rounded-[26px] border border-[#0C2B22]/[0.11] bg-gradient-to-br from-white/75 via-[#F9F7F2]/65 to-[#3C554E]/[0.12] p-6 shadow-[0_22px_50px_-24px_rgba(12,43,34,0.14),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-xl transition-[border-color,box-shadow] duration-300 hover:border-[#0C2B22]/20 sm:rounded-[28px] sm:p-8"
      >
        {/* Interactive light sheen on mouse hover */}
        <div
          ref={glowRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/55 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
        />

        <div className="relative z-10">
          <h3 className="font-display text-[1.45rem] font-medium leading-tight tracking-[-0.025em] text-[#0C2B22] sm:text-[1.75rem]">
            Interrogate my stack with AI
          </h3>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {AI_PROVIDERS.map(({ id, label, ariaLabel, buildUrl, Icon }) => (
              <a
                key={id}
                data-ask-pill
                data-magnetic="0.18"
                href={buildUrl(contextPrompt)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={ariaLabel}
                onPointerUp={(e) =>
                  triggerCtaTextFeedback(e, {
                    activeLabel: 'Opening',
                    doneLabel: 'Opened!',
                    restLabel: label,
                  })
                }
                className="group/pill inline-flex items-center gap-2.5 rounded-full border border-[#0C2B22]/[0.09] bg-white px-5 py-2.5 text-[#0C2B22] shadow-[0_2px_10px_-2px_rgba(12,43,34,0.08),0_1px_2px_rgba(12,43,34,0.04)] transition-[transform,border-color,box-shadow,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#0C2B22]/25 hover:bg-white hover:shadow-[0_10px_24px_-8px_rgba(12,43,34,0.16)] active:scale-[0.98] sm:py-3"
              >
                <Icon className="h-[18px] w-[18px] shrink-0 text-[#0C2B22] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/pill:scale-110" />
                <span
                  data-cta-text
                  className="font-mono-label text-[11px] font-medium uppercase tracking-[0.14em] text-[#0C2B22] sm:text-xs"
                >
                  {label}
                </span>
              </a>
            ))}
          </div>

          <p className="mt-5 max-w-[30rem] text-sm leading-relaxed text-[#0C2B22]/65 sm:text-[15px]">
            Launch a pre-briefed session in Claude or ChatGPT loaded with {PORTFOLIO_PROFILE.name}&apos;s system blueprints, stack, and architecture notes.
          </p>
        </div>
      </div>
    </div>
  );
}
