import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import {
  Webhook,
  Bot,
  Cpu,
  Database,
  GitBranch,
  Zap,
  Share2,
  MessageSquare,
  Users,
  Mail,
  BarChart3,
} from 'lucide-react';

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, MotionPathPlugin);

interface ArchitectureStage {
  id: string;
  index: string;
  title: string;
  role: string;
  x: number;
  y: number;
  accent: 'cobalt' | 'slate';
  icon: typeof Webhook;
}

const ARCHITECTURE_STAGES: ArchitectureStage[] = [
  {
    id: 'input',
    index: '01',
    title: 'Input / Webhook',
    role: 'Captures incoming events, form payloads, or messages in real time.',
    x: 100,
    y: 108,
    accent: 'cobalt',
    icon: Webhook,
  },
  {
    id: 'agent',
    index: '02',
    title: 'AI Agent',
    role: 'Orchestrates task planning, tool selection, and execution state.',
    x: 292,
    y: 108,
    accent: 'slate',
    icon: Bot,
  },
  {
    id: 'llm',
    index: '03',
    title: 'LLM Processing',
    role: 'Interprets unstructured context and produces structured reasoning.',
    x: 498,
    y: 92,
    accent: 'cobalt',
    icon: Cpu,
  },
  {
    id: 'vector-db',
    index: '04',
    title: 'Data / Vector Database',
    role: 'Retrieves relevant embeddings, records, and domain knowledge.',
    x: 498,
    y: 258,
    accent: 'slate',
    icon: Database,
  },
  {
    id: 'decision',
    index: '05',
    title: 'Decision Making',
    role: 'Evaluates confidence, schema rules, and conditional routing logic.',
    x: 704,
    y: 108,
    accent: 'cobalt',
    icon: GitBranch,
  },
  {
    id: 'execution',
    index: '06',
    title: 'Execution',
    role: 'Runs validated actions, transformations, and workflow steps.',
    x: 904,
    y: 108,
    accent: 'cobalt',
    icon: Zap,
  },
  {
    id: 'output',
    index: '07',
    title: 'Output / API Integrations',
    role: 'Dispatches final structured payloads across connected external tools.',
    x: 810,
    y: 268,
    accent: 'slate',
    icon: Share2,
  },
];

const OUTPUT_TARGETS = [
  { id: 'whatsapp', label: 'WhatsApp', x: 600, y: 396, icon: MessageSquare },
  { id: 'crm', label: 'CRM', x: 735, y: 396, icon: Users },
  { id: 'email', label: 'Email', x: 870, y: 396, icon: Mail },
  { id: 'analytics', label: 'Analytics', x: 1000, y: 396, icon: BarChart3 },
];

const DESKTOP_CONNECTIONS = [
  { id: 'c0', d: 'M 100 108 C 168 78, 224 138, 292 108', color: '#F9F7F2', stage: 0 },
  { id: 'c1', d: 'M 292 108 C 364 80, 426 80, 498 92', color: '#F9F7F2', stage: 1 },
  { id: 'c2', d: 'M 472 112 C 430 165, 430 205, 472 246', color: 'rgba(249,247,242,0.45)', stage: 2 },
  { id: 'c3', d: 'M 524 246 C 566 205, 566 165, 524 112', color: '#F9F7F2', stage: 3 },
  { id: 'c4', d: 'M 498 92 C 570 78, 632 132, 704 108', color: '#F9F7F2', stage: 4 },
  { id: 'c5', d: 'M 498 258 C 598 252, 652 178, 704 108', color: '#F9F7F2', stage: 4 },
  { id: 'c6', d: 'M 704 108 C 772 78, 836 138, 904 108', color: '#F9F7F2', stage: 5 },
  { id: 'c7', d: 'M 904 108 C 912 184, 868 232, 810 268', color: '#F9F7F2', stage: 6 },
];

const OUTPUT_CONNECTIONS = [
  { id: 'o0', d: 'M 810 268 C 745 318, 655 344, 600 396', color: '#F9F7F2' },
  { id: 'o1', d: 'M 810 268 C 785 322, 755 352, 735 396', color: '#F9F7F2' },
  { id: 'o2', d: 'M 810 268 C 835 322, 855 352, 870 396', color: '#F9F7F2' },
  { id: 'o3', d: 'M 810 268 C 885 318, 955 344, 1000 396', color: '#F9F7F2' },
];

const ACCENT_RING: Record<ArchitectureStage['accent'], string> = {
  cobalt: 'border-[#F9F7F2] shadow-[0_0_16px_rgba(249,247,242,0.22)]',
  slate: 'border-[#F9F7F2]/55 shadow-[0_0_14px_rgba(249,247,242,0.12)]',
};

const ACCENT_BADGE: Record<ArchitectureStage['accent'], string> = {
  cobalt: 'text-[#F9F7F2]',
  slate: 'text-[#F9F7F2]',
};

export function AutomationArchitecturePanel() {
  const panelRef = useRef<HTMLDivElement>(null);
  const pulseTlRef = useRef<gsap.core.Timeline | null>(null);
  const [activeStage, setActiveStage] = useState<number>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? ARCHITECTURE_STAGES.length - 1
      : 0
  );
  const [outputsActive, setOutputsActive] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const animateConnections = (
      tl: gsap.core.Timeline,
      pathEls: SVGPathElement[],
      particleEls: SVGGElement[],
      {
        startOffset,
        step,
        drawDur,
        particleDur,
      }: {
        startOffset: number;
        step: number;
        drawDur: number;
        particleDur: number;
      }
    ) => {
      pathEls.forEach((path, idx) => {
        const at = startOffset + idx * step;
        tl.to(path, { drawSVG: '0% 100%', duration: drawDur, ease: 'none' }, at);

        const particle = particleEls[idx];
        if (!particle) return;
        tl.fromTo(
          particle,
          { opacity: 0, scale: 0.65 },
          {
            opacity: 1,
            scale: 1,
            duration: 0.04,
            motionPath: { path, align: path, alignOrigin: [0.5, 0.5] },
          },
          at
        )
          .to(
            particle,
            {
              motionPath: {
                path,
                align: path,
                alignOrigin: [0.5, 0.5],
                start: 0.1,
                end: 1,
              },
              duration: particleDur,
              ease: 'none',
            },
            at + 0.02
          )
          .to(particle, { opacity: 0, duration: 0.04 }, at + particleDur + 0.01);
      });
    };

    const mm = gsap.matchMedia(panel);

    const createProgressUpdater = (outputThreshold: number) => {
      let lastStage = -1;
      let lastOut = false;
      return (progress: number) => {
        const nextStage = Math.min(
          ARCHITECTURE_STAGES.length - 1,
          Math.max(0, Math.floor(progress * ARCHITECTURE_STAGES.length))
        );
        const nextOut = progress >= outputThreshold;
        if (nextStage !== lastStage) {
          lastStage = nextStage;
          setActiveStage(nextStage);
        }
        if (nextOut !== lastOut) {
          lastOut = nextOut;
          setOutputsActive(nextOut);
        }
      };
    };

    // Desktop: Static until reached, then pin while scrubbing through all 7 stages + 4 outputs
    mm.add('(min-width: 1024px)', () => {
      const paths = gsap.utils.toArray<SVGPathElement>('[data-arch-path]', panel);
      const outPaths = gsap.utils.toArray<SVGPathElement>('[data-arch-out-path]', panel);
      const particles = gsap.utils.toArray<SVGGElement>('[data-arch-particle]', panel);
      const outParticles = gsap.utils.toArray<SVGGElement>(
        '[data-arch-out-particle]',
        panel
      );

      gsap.set([...paths, ...outPaths], { drawSVG: '0% 0%' });
      gsap.set([...particles, ...outParticles], { opacity: 0, scale: 0.7 });

      const onProgress = createProgressUpdater(0.84);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: panel,
          start: () => (window.innerHeight >= 780 ? 'center center' : 'top 80px'),
          end: '+=1100',
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          refreshPriority: 3,
          scrub: 0.55,
          invalidateOnRefresh: true,
          onUpdate: (self) => onProgress(self.progress),
          onLeaveBack: () => onProgress(0),
        },
      });

      animateConnections(tl, paths, particles, {
        startOffset: 0,
        step: 0.1,
        drawDur: 0.18,
        particleDur: 0.16,
      });
      animateConnections(tl, outPaths, outParticles, {
        startOffset: 0.76,
        step: 0.03,
        drawDur: 0.16,
        particleDur: 0.14,
      });
      tl.to({}, { duration: 0.08 });
    });

    // Mobile / Tablet: Pin compact cascade at comfortable viewport position while scrubbing
    mm.add('(max-width: 1023px)', () => {
      const mPaths = gsap.utils.toArray<SVGPathElement>('[data-arch-mob-path]', panel);
      const mParticles = gsap.utils.toArray<SVGGElement>(
        '[data-arch-mob-particle]',
        panel
      );

      gsap.set(mPaths, { drawSVG: '0% 0%' });
      gsap.set(mParticles, { opacity: 0, scale: 0.65 });

      const onProgress = createProgressUpdater(0.84);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: panel,
          start: 'top 92px',
          end: '+=850',
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          refreshPriority: 3,
          scrub: 0.55,
          invalidateOnRefresh: true,
          onUpdate: (self) => onProgress(self.progress),
          onLeaveBack: () => onProgress(0),
        },
      });

      animateConnections(tl, mPaths, mParticles, {
        startOffset: 0,
        step: 0.11,
        drawDur: 0.18,
        particleDur: 0.15,
      });
      tl.to({}, { duration: 0.08 });
    });

    return () => {
      pulseTlRef.current?.kill();
      mm.revert();
    };
  }, []);

  // Interactive click/tap pulse along outgoing connection from selected stage
  const handleSelectStage = (idx: number) => {
    setActiveStage(idx);
    if (idx === ARCHITECTURE_STAGES.length - 1) {
      setOutputsActive(true);
    }

    const panel = panelRef.current;
    if (!panel) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(min-width: 1024px)').matches) return;

    const targetPath = panel.querySelector<SVGPathElement>(
      `[data-arch-path="${idx}"]`
    );
    const burstOrb = panel.querySelector<SVGGElement>('[data-arch-click-orb]');
    if (!targetPath || !burstOrb) return;

    pulseTlRef.current?.kill();
    pulseTlRef.current = gsap
      .timeline()
      .set(burstOrb, { opacity: 1, scale: 0.85 })
      .to(burstOrb, {
        motionPath: {
          path: targetPath,
          align: targetPath,
          alignOrigin: [0.5, 0.5],
        },
        duration: 0.55,
        ease: 'power2.inOut',
      })
      .to(burstOrb, { opacity: 0, scale: 0.4, duration: 0.15 });
  };

  const currentStage = ARCHITECTURE_STAGES[activeStage] ?? ARCHITECTURE_STAGES[0];

  const renderMobileNode = (idx: number, fullWidth = false) => {
    const stage = ARCHITECTURE_STAGES[idx];
    const Icon = stage.icon;
    const isCurrent = activeStage === idx;
    const isActivated = activeStage >= idx;

    return (
      <button
        type="button"
        onClick={() => handleSelectStage(idx)}
        className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-all duration-300 ${
          fullWidth ? 'w-full' : 'min-w-0 flex-1'
        } ${
          isCurrent
            ? `bg-[#1A382F] ${ACCENT_RING[stage.accent]}`
            : isActivated
              ? 'border-[#F9F7F2]/20 bg-[#1A382F]/90'
              : 'border-[#F9F7F2]/10 bg-[#071A14] opacity-80'
        }`}
      >
        <div
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${
            isCurrent
              ? 'border-[#F9F7F2]/70 bg-[#F9F7F2] text-[#0C2B22]'
              : 'border-[#F9F7F2]/12 bg-[#F9F7F2]/[0.04] text-[#F9F7F2]/80'
          }`}
        >
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <span
              className={`font-mono-label text-[9px] uppercase tracking-[0.16em] ${
                isCurrent ? ACCENT_BADGE[stage.accent] : 'text-[#F9F7F2]/60'
              }`}
            >
              {stage.index}
            </span>
            {isCurrent && (
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#F9F7F2] dot-breathe" />
            )}
          </div>
          <p className="mt-0.5 font-display text-[11px] font-semibold leading-tight text-[#F9F7F2]">
            {stage.title}
          </p>
        </div>
      </button>
    );
  };

  return (
    <div className="mt-16">
      <div
        ref={panelRef}
        className="relative overflow-hidden rounded-3xl border border-[#0C2B22]/15 bg-[#0C2B22] p-5 text-[#F9F7F2] shadow-2xl shadow-[#0C2B22]/20 sm:p-8 lg:p-10"
      >
        <div className="editorial-grid-dark pointer-events-none absolute inset-0 opacity-45" />

        {/* Panel Header */}
        <div className="relative z-10 flex flex-col justify-between gap-2.5 border-b border-[#F9F7F2]/12 pb-4 sm:gap-4 sm:pb-6 lg:flex-row lg:items-end">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-[#F9F7F2] dot-breathe" />
              <span className="font-mono-label text-[10px] uppercase tracking-[0.2em] text-[#F9F7F2] sm:text-[11px]">
                Automation workflow
              </span>
            </div>
            <h3 className="mt-1.5 font-display text-xl font-bold tracking-tight text-[#F9F7F2] sm:mt-2 sm:text-3xl">
              How a workflow runs
            </h3>
          </div>

          <p className="max-w-md text-xs leading-relaxed text-[#F9F7F2]/70 sm:text-sm">
            Scroll to trace data from initial webhook capture through processing
            and lookup into connected outputs. Click any stage to inspect.
          </p>
        </div>

      {/* Desktop 7-Stage + 4-Output Architecture Graph */}
      <div className="relative z-10 mt-8 hidden lg:block">
        <div className="relative aspect-[1080/450] w-full">
          <svg
            viewBox="0 0 1080 450"
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            aria-hidden="true"
          >
            {/* Base tracks for 7-stage links */}
            {DESKTOP_CONNECTIONS.map((conn) => (
              <path
                key={`base-${conn.id}`}
                d={conn.d}
                fill="none"
                stroke="rgba(249,247,242,0.12)"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            ))}

            {/* Base tracks for output integrations */}
            {OUTPUT_CONNECTIONS.map((conn) => (
              <path
                key={`base-${conn.id}`}
                d={conn.d}
                fill="none"
                stroke="rgba(249,247,242,0.12)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            ))}

            {/* Scroll-drawn active SVG pathways */}
            {DESKTOP_CONNECTIONS.map((conn, idx) => (
              <g key={conn.id}>
                <path
                  data-arch-path={idx}
                  d={conn.d}
                  fill="none"
                  stroke={conn.color}
                  strokeWidth={activeStage === conn.stage ? '2.6' : '2'}
                  strokeOpacity={activeStage >= conn.stage ? '0.95' : '0.45'}
                  strokeLinecap="round"
                  className="transition-[stroke-width,stroke-opacity] duration-300"
                />
                <g data-arch-particle opacity="0">
                  <circle r="7.5" fill="rgba(249,247,242,0.3)" />
                  <circle r="3" fill="#F9F7F2" />
                </g>
              </g>
            ))}

            {/* Output endpoint curved branches */}
            {OUTPUT_CONNECTIONS.map((conn) => (
              <g key={conn.id}>
                <path
                  data-arch-out-path
                  d={conn.d}
                  fill="none"
                  stroke={conn.color}
                  strokeWidth={outputsActive ? '2.2' : '1.6'}
                  strokeOpacity={outputsActive ? '0.92' : '0.4'}
                  strokeLinecap="round"
                />
                <g data-arch-out-particle opacity="0">
                  <circle r="6" fill="rgba(249,247,242,0.3)" />
                  <circle r="2.6" fill="#F9F7F2" />
                </g>
              </g>
            ))}

            {/* Interactive click signal orb */}
            <g data-arch-click-orb opacity="0">
              <circle r="8.5" fill="rgba(249,247,242,0.35)" />
              <circle r="3.4" fill="#F9F7F2" />
            </g>
          </svg>

          {/* 7 Processing Stage Nodes */}
          {ARCHITECTURE_STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const isCurrent = activeStage === idx;
            const isActivated = activeStage >= idx;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => handleSelectStage(idx)}
                style={{
                  left: `${(stage.x / 1080) * 100}%`,
                  top: `${(stage.y / 450) * 100}%`,
                }}
                className={`group absolute z-10 w-[156px] -translate-x-1/2 -translate-y-1/2 rounded-2xl border px-3.5 py-3 text-left transition-all duration-300 ${
                  isCurrent
                    ? `bg-[#1A382F] ${ACCENT_RING[stage.accent]} scale-[1.03]`
                    : isActivated
                      ? 'border-[#F9F7F2]/25 bg-[#1A382F]/95 hover:border-[#F9F7F2]/60'
                      : 'border-[#F9F7F2]/12 bg-[#071A14]/90 opacity-75 hover:border-[#F9F7F2]/30 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono-label text-[10px] tracking-[0.18em] ${
                      isCurrent
                        ? ACCENT_BADGE[stage.accent]
                        : isActivated
                          ? 'text-[#F9F7F2]/80'
                          : 'text-[#F9F7F2]/55'
                    }`}
                  >
                    {stage.index}
                  </span>
                  <div
                    className={`flex h-6 w-6 items-center justify-center rounded-lg border transition-colors ${
                      isCurrent
                        ? 'border-[#F9F7F2] bg-[#F9F7F2] text-[#0C2B22]'
                        : 'border-[#F9F7F2]/12 bg-[#F9F7F2]/[0.04] text-[#F9F7F2]/80'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                </div>
                <p className="mt-2 font-display text-[13px] font-semibold leading-tight text-[#F9F7F2]">
                  {stage.title}
                </p>
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className="mt-2 block h-[2px] w-8 rounded-full bg-[#F9F7F2]"
                  />
                )}
              </button>
            );
          })}

          {/* 4 Output Endpoints connected to Stage 07 */}
          {OUTPUT_TARGETS.map((out) => {
            const OutIcon = out.icon;
            return (
              <div
                key={out.id}
                style={{
                  left: `${(out.x / 1080) * 100}%`,
                  top: `${(out.y / 450) * 100}%`,
                }}
                className={`absolute z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border px-3.5 py-2 transition-all duration-300 ${
                  outputsActive
                    ? 'border-[#F9F7F2]/70 bg-[#1A382F] text-[#F9F7F2] shadow-[0_0_16px_rgba(249,247,242,0.2)]'
                    : 'border-[#F9F7F2]/15 bg-[#071A14]/90 text-[#F9F7F2]/60'
                }`}
              >
                <OutIcon
                  className={`h-3.5 w-3.5 ${
                    outputsActive ? 'text-[#F9F7F2]' : 'text-[#F9F7F2]/50'
                  }`}
                />
                <span className="font-mono-label text-[11px] font-medium tracking-wide">
                  {out.label}
                </span>
              </div>
            );
          })}

          {/* Active Stage Readout (bottom-left clear quadrant) */}
          <div className="absolute bottom-2 left-0 z-10 w-[470px] rounded-2xl border border-[#F9F7F2]/12 bg-[#0C2B22]/95 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-label text-[10px] uppercase tracking-[0.2em] text-[#F9F7F2]">
                Active Node · {currentStage.index} / 07
              </span>
              <div className="flex items-center gap-1">
                {ARCHITECTURE_STAGES.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    aria-label={`Inspect ${st.title}`}
                    onClick={() => handleSelectStage(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === activeStage
                        ? 'w-5 bg-[#F9F7F2]'
                        : idx < activeStage
                          ? 'w-2 bg-[#F9F7F2]/55'
                          : 'w-2 bg-[#F9F7F2]/20'
                    }`}
                  />
                ))}
              </div>
            </div>
            <p className="mt-1.5 font-display text-sm font-semibold text-[#F9F7F2]">
              {currentStage.title}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#F9F7F2]/70">
              {currentStage.role}
            </p>
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Compact Cascade (fits cleanly within pinned mobile viewport) */}
      <div className="relative z-10 mt-4 lg:hidden">
        {/* Row 1: 01 -> 02 */}
        <div className="flex items-center gap-1.5">
          {renderMobileNode(0)}
          <svg viewBox="0 0 24 16" className="h-4 w-5 shrink-0 overflow-visible" aria-hidden="true">
            <path d="M 0 8 C 8 2, 16 14, 24 8" fill="none" stroke="rgba(249,247,242,0.16)" strokeWidth="1.4" />
            <path data-arch-mob-path d="M 0 8 C 8 2, 16 14, 24 8" fill="none" stroke="#F9F7F2" strokeWidth="1.8" />
            <g data-arch-mob-particle opacity="0">
              <circle r="3.5" fill="rgba(249,247,242,0.35)" />
              <circle r="1.6" fill="#F9F7F2" />
            </g>
          </svg>
          {renderMobileNode(1)}
        </div>

        {/* Connector: 02 -> 03 */}
        <div className="px-4" aria-hidden="true">
          <svg viewBox="0 0 280 18" className="h-[18px] w-full overflow-visible" preserveAspectRatio="none">
            <path d="M 215 0 C 215 11, 65 7, 65 18" fill="none" stroke="rgba(249,247,242,0.16)" strokeWidth="1.4" />
            <path data-arch-mob-path d="M 215 0 C 215 11, 65 7, 65 18" fill="none" stroke="#F9F7F2" strokeOpacity="0.65" strokeWidth="1.8" />
            <g data-arch-mob-particle opacity="0">
              <circle r="4" fill="rgba(249,247,242,0.35)" />
              <circle r="1.8" fill="#F9F7F2" />
            </g>
          </svg>
        </div>

        {/* Row 2: 03 -> 04 */}
        <div className="flex items-center gap-1.5">
          {renderMobileNode(2)}
          <svg viewBox="0 0 24 16" className="h-4 w-5 shrink-0 overflow-visible" aria-hidden="true">
            <path d="M 0 8 C 8 2, 16 14, 24 8" fill="none" stroke="rgba(249,247,242,0.16)" strokeWidth="1.4" />
            <path data-arch-mob-path d="M 0 8 C 8 2, 16 14, 24 8" fill="none" stroke="rgba(249,247,242,0.45)" strokeWidth="1.8" />
            <g data-arch-mob-particle opacity="0">
              <circle r="3.5" fill="rgba(249,247,242,0.35)" />
              <circle r="1.6" fill="#F9F7F2" />
            </g>
          </svg>
          {renderMobileNode(3)}
        </div>

        {/* Connector: 04 -> 05 */}
        <div className="px-4" aria-hidden="true">
          <svg viewBox="0 0 280 18" className="h-[18px] w-full overflow-visible" preserveAspectRatio="none">
            <path d="M 215 0 C 215 11, 65 7, 65 18" fill="none" stroke="rgba(249,247,242,0.16)" strokeWidth="1.4" />
            <path data-arch-mob-path d="M 215 0 C 215 11, 65 7, 65 18" fill="none" stroke="#F9F7F2" strokeWidth="1.8" />
            <g data-arch-mob-particle opacity="0">
              <circle r="4" fill="rgba(249,247,242,0.35)" />
              <circle r="1.8" fill="#F9F7F2" />
            </g>
          </svg>
        </div>

        {/* Row 3: 05 -> 06 */}
        <div className="flex items-center gap-1.5">
          {renderMobileNode(4)}
          <svg viewBox="0 0 24 16" className="h-4 w-5 shrink-0 overflow-visible" aria-hidden="true">
            <path d="M 0 8 C 8 2, 16 14, 24 8" fill="none" stroke="rgba(249,247,242,0.16)" strokeWidth="1.4" />
            <path data-arch-mob-path d="M 0 8 C 8 2, 16 14, 24 8" fill="none" stroke="#F9F7F2" strokeWidth="1.8" />
            <g data-arch-mob-particle opacity="0">
              <circle r="3.5" fill="rgba(249,247,242,0.35)" />
              <circle r="1.6" fill="#F9F7F2" />
            </g>
          </svg>
          {renderMobileNode(5)}
        </div>

        {/* Connector: 06 -> 07 */}
        <div className="px-4" aria-hidden="true">
          <svg viewBox="0 0 280 18" className="h-[18px] w-full overflow-visible" preserveAspectRatio="none">
            <path d="M 215 0 C 215 10, 140 8, 140 18" fill="none" stroke="rgba(249,247,242,0.16)" strokeWidth="1.4" />
            <path data-arch-mob-path d="M 215 0 C 215 10, 140 8, 140 18" fill="none" stroke="#F9F7F2" strokeWidth="1.8" />
            <g data-arch-mob-particle opacity="0">
              <circle r="4" fill="rgba(249,247,242,0.35)" />
              <circle r="1.8" fill="#F9F7F2" />
            </g>
          </svg>
        </div>

        {/* Row 4: 07 Output / API Integrations */}
        {renderMobileNode(6, true)}

        {/* Mobile Outputs connected to Stage 07 */}
        <div className="px-4" aria-hidden="true">
          <svg viewBox="0 0 280 16" className="h-4 w-full overflow-visible" preserveAspectRatio="none">
            <path d="M 140 0 C 120 10, 70 6, 70 16" fill="none" stroke="rgba(249,247,242,0.16)" strokeWidth="1.3" />
            <path d="M 140 0 C 160 10, 210 6, 210 16" fill="none" stroke="rgba(249,247,242,0.16)" strokeWidth="1.3" />
            <path data-arch-mob-path d="M 140 0 C 120 10, 70 6, 70 16" fill="none" stroke="#F9F7F2" strokeOpacity="0.7" strokeWidth="1.7" />
            <path data-arch-mob-path d="M 140 0 C 160 10, 210 6, 210 16" fill="none" stroke="#F9F7F2" strokeWidth="1.7" />
          </svg>
        </div>

        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2">
          {OUTPUT_TARGETS.map((out) => {
            const OutIcon = out.icon;
            return (
              <div
                key={out.id}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 transition-all duration-300 ${
                  outputsActive
                    ? 'border-[#F9F7F2]/65 bg-[#1A382F] text-[#F9F7F2] shadow-[0_0_14px_rgba(249,247,242,0.16)]'
                    : 'border-[#F9F7F2]/12 bg-[#071A14]/90 text-[#F9F7F2]/60'
                }`}
              >
                <OutIcon
                  className={`h-3 w-3 shrink-0 ${
                    outputsActive ? 'text-[#F9F7F2]' : 'text-[#F9F7F2]/50'
                  }`}
                />
                <span className="font-mono-label text-[10px] font-medium">
                  {out.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Compact Active Stage Readout */}
        <div className="mt-3 rounded-xl border border-[#F9F7F2]/12 bg-[#F9F7F2]/[0.04] px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-label text-[9px] uppercase tracking-[0.18em] text-[#F9F7F2]">
              Active Node · {currentStage.index} / 07
            </span>
            <div className="flex items-center gap-1">
              {ARCHITECTURE_STAGES.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  aria-label={`Inspect ${st.title}`}
                  onClick={() => handleSelectStage(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeStage
                      ? 'w-4 bg-[#F9F7F2]'
                      : idx < activeStage
                        ? 'w-1.5 bg-[#F9F7F2]/55'
                        : 'w-1.5 bg-[#F9F7F2]/20'
                  }`}
                />
              ))}
            </div>
          </div>
          <p className="mt-1 font-display text-xs font-semibold text-[#F9F7F2]">
            {currentStage.title}
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-[#F9F7F2]/70">
            {currentStage.role}
          </p>
        </div>
      </div>
      </div>
    </div>
  );
}
