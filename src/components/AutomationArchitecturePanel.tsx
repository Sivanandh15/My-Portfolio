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
  tag: string;
  title: string;
  role: string;
  telemetry: string;
  x: number;
  y: number;
  accent: 'signal' | 'cream';
  icon: typeof Webhook;
}

const ARCHITECTURE_STAGES: ArchitectureStage[] = [
  {
    id: 'input',
    index: '01',
    tag: 'INGEST',
    title: 'Input / Webhook',
    role: 'Captures incoming events, form payloads, or messages in real time.',
    telemetry: 'AUTH: HMAC-SHA256 · INGEST: < 12ms',
    x: 95,
    y: 92,
    accent: 'signal',
    icon: Webhook,
  },
  {
    id: 'agent',
    index: '02',
    tag: 'PLAN',
    title: 'AI Agent',
    role: 'Orchestrates task planning, tool selection, and execution state.',
    telemetry: 'LOOP: DETERMINISTIC · TOOLS: TYPED',
    x: 295,
    y: 92,
    accent: 'cream',
    icon: Bot,
  },
  {
    id: 'llm',
    index: '03',
    tag: 'REASON',
    title: 'LLM Processing',
    role: 'Interprets unstructured context and produces structured reasoning.',
    telemetry: 'OUTPUT: STRICT JSON · MODEL: ROUTED',
    x: 505,
    y: 84,
    accent: 'signal',
    icon: Cpu,
  },
  {
    id: 'vector-db',
    index: '04',
    tag: 'RETRIEVE',
    title: 'Vector Database',
    role: 'Retrieves relevant embeddings, records, and domain knowledge.',
    telemetry: 'SEARCH: HYBRID RAG · TOP-K: VERIFIED',
    x: 505,
    y: 262,
    accent: 'cream',
    icon: Database,
  },
  {
    id: 'decision',
    index: '05',
    tag: 'ROUTE',
    title: 'Decision Making',
    role: 'Evaluates confidence, schema rules, and conditional routing logic.',
    telemetry: 'GATE: CONFIDENCE + SCHEMA CHECK',
    x: 715,
    y: 92,
    accent: 'signal',
    icon: GitBranch,
  },
  {
    id: 'execution',
    index: '06',
    tag: 'RUN',
    title: 'Execution',
    role: 'Runs validated actions, transformations, and workflow steps.',
    telemetry: 'RETRY: IDEMPOTENT · QUEUE: ISOLATED',
    x: 925,
    y: 92,
    accent: 'signal',
    icon: Zap,
  },
  {
    id: 'output',
    index: '07',
    tag: 'DISPATCH',
    title: 'API Integrations',
    role: 'Dispatches final structured payloads across connected external tools.',
    telemetry: 'DELIVERY: FAN-OUT · LEDGER: AUDITED',
    x: 815,
    y: 262,
    accent: 'signal',
    icon: Share2,
  },
];

const OUTPUT_TARGETS = [
  { id: 'whatsapp', label: 'WhatsApp', x: 615, y: 408, icon: MessageSquare },
  { id: 'crm', label: 'CRM', x: 748, y: 408, icon: Users },
  { id: 'email', label: 'Email', x: 882, y: 408, icon: Mail },
  { id: 'analytics', label: 'Analytics', x: 1015, y: 408, icon: BarChart3 },
];

// Precision orthogonal PCB-style traces connecting exact port coordinates (node card: 154x84)
const DESKTOP_CONNECTIONS = [
  { id: 'c0', d: 'M 172 92 L 218 92', color: 'var(--color-signal, #B8C8C0)', stage: 0 },
  { id: 'c1', d: 'M 372 92 L 392 92 Q 400 92 405 88 L 410 86 Q 415 84 428 84', color: 'var(--color-signal, #B8C8C0)', stage: 1 },
  { id: 'c2', d: 'M 476 126 L 476 220', color: 'rgba(249,247,242,0.55)', stage: 2 },
  { id: 'c3', d: 'M 534 220 L 534 126', color: 'var(--color-signal, #B8C8C0)', stage: 3 },
  { id: 'c4', d: 'M 582 84 L 600 84 Q 608 84 614 88 L 620 90 Q 626 92 638 92', color: 'var(--color-signal, #B8C8C0)', stage: 4 },
  { id: 'c5', d: 'M 582 262 L 699 262 Q 715 262 715 246 L 715 134', color: 'rgba(184,200,192,0.75)', stage: 4 },
  { id: 'c6', d: 'M 792 92 L 848 92', color: 'var(--color-signal, #B8C8C0)', stage: 5 },
  { id: 'c7', d: 'M 925 134 L 925 166 Q 925 178 913 178 L 827 178 Q 815 178 815 190 L 815 220', color: 'var(--color-signal, #B8C8C0)', stage: 6 },
];

const OUTPUT_CONNECTIONS = [
  { id: 'o0', d: 'M 815 304 L 815 340 Q 815 352 803 352 L 627 352 Q 615 352 615 364 L 615 388', color: 'var(--color-signal, #B8C8C0)' },
  { id: 'o1', d: 'M 815 304 L 815 340 Q 815 352 803 352 L 760 352 Q 748 352 748 364 L 748 388', color: 'var(--color-signal, #B8C8C0)' },
  { id: 'o2', d: 'M 815 304 L 815 340 Q 815 352 827 352 L 870 352 Q 882 352 882 364 L 882 388', color: 'var(--color-signal, #B8C8C0)' },
  { id: 'o3', d: 'M 815 304 L 815 340 Q 815 352 827 352 L 1003 352 Q 1015 352 1015 364 L 1015 388', color: 'var(--color-signal, #B8C8C0)' },
];

// Outgoing path index triggered when clicking a stage node
const STAGE_OUTGOING_PATH_INDEX = [0, 1, 2, 3, 6, 7] as const;

const ACCENT_RING: Record<ArchitectureStage['accent'], string> = {
  signal: 'border-signal/75 shadow-[0_0_28px_-6px_rgba(184,200,192,0.36),inset_0_1px_0_rgba(249,247,242,0.2)]',
  cream: 'border-[#F9F7F2]/65 shadow-[0_0_24px_-6px_rgba(249,247,242,0.24),inset_0_1px_0_rgba(249,247,242,0.2)]',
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

    pulseTlRef.current?.kill();

    // If Stage 07 is clicked, burst luminous pulses across all 4 output branches
    if (idx === ARCHITECTURE_STAGES.length - 1) {
      const outPaths = gsap.utils.toArray<SVGPathElement>('[data-arch-out-path]', panel);
      const outOrbs = gsap.utils.toArray<SVGGElement>('[data-arch-out-particle]', panel);
      const tl = gsap.timeline();
      outPaths.forEach((p, oIdx) => {
        const orb = outOrbs[oIdx];
        if (!orb) return;
        tl.set(orb, { opacity: 1, scale: 0.9 }, 0)
          .to(
            orb,
            {
              motionPath: { path: p, align: p, alignOrigin: [0.5, 0.5] },
              duration: 0.52,
              ease: 'power2.out',
            },
            oIdx * 0.03
          )
          .to(orb, { opacity: 0, scale: 0.4, duration: 0.14 }, oIdx * 0.03 + 0.45);
      });
      pulseTlRef.current = tl;
      return;
    }

    const pathIdx = STAGE_OUTGOING_PATH_INDEX[idx] ?? idx;
    const targetPath = panel.querySelector<SVGPathElement>(
      `[data-arch-path="${pathIdx}"]`
    );
    const burstOrb = panel.querySelector<SVGGElement>('[data-arch-click-orb]');
    if (!targetPath || !burstOrb) return;

    pulseTlRef.current = gsap
      .timeline()
      .set(burstOrb, { opacity: 1, scale: 0.9 })
      .to(burstOrb, {
        motionPath: {
          path: targetPath,
          align: targetPath,
          alignOrigin: [0.5, 0.5],
        },
        duration: 0.5,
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
        className={`relative flex items-center gap-2 overflow-hidden rounded-xl border px-2.5 py-2 text-left backdrop-blur-md transition-all duration-300 ${
          fullWidth ? 'w-full' : 'min-w-0 flex-1'
        } ${
          isCurrent
            ? `bg-[#0B241C]/95 ${ACCENT_RING[stage.accent]}`
            : isActivated
              ? 'border-[#F9F7F2]/20 bg-[#081C16]/90'
              : 'border-[#F9F7F2]/10 bg-[#05120E]/90 opacity-75'
        }`}
      >
        <div
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${
            isCurrent
              ? 'border-signal bg-signal text-[#05120E]'
              : 'border-[#F9F7F2]/12 bg-[#F9F7F2]/[0.04] text-[#F9F7F2]/80'
          }`}
        >
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <span
              className={`font-mono-label text-[9px] uppercase tracking-[0.14em] ${
                isCurrent ? 'text-signal' : 'text-[#F9F7F2]/55'
              }`}
            >
              {stage.index} · {stage.tag}
            </span>
            {isCurrent && (
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#F9F7F2] dot-breathe" />
            )}
          </div>
          <p className="mt-0.5 truncate font-display text-[11px] font-semibold leading-tight text-[#F9F7F2]">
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
        className="relative overflow-hidden rounded-3xl border border-[#F9F7F2]/14 bg-[#05120E] p-5 text-[#F9F7F2] shadow-[inset_0_1px_0_rgba(249,247,242,0.12),0_28px_64px_-24px_rgba(0,0,0,0.65)] sm:p-8 lg:p-10"
      >
        {/* Spatial Grid & Ambient Sage Core Glow */}
        <div className="editorial-grid-dark pointer-events-none absolute inset-0 opacity-45" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_62%_55%_at_55%_42%,rgba(184,200,192,0.11),transparent_72%)]"
        />

        {/* Panel Header */}
        <div className="relative z-10 flex flex-col justify-between gap-3 border-b border-[#F9F7F2]/12 pb-4 sm:gap-4 sm:pb-6 lg:flex-row lg:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="relative flex h-2.5 w-2.5 items-center justify-center">
                <span className="dot-breathe absolute inset-0 rounded-full border border-signal/70 bg-signal/25" />
                <span className="relative h-1 w-1 rounded-full bg-[#F9F7F2]" />
              </span>
              <span className="font-mono-label text-[10px] uppercase tracking-[0.2em] text-signal sm:text-[11px]">
                Runtime Architecture
              </span>
              <span className="hidden rounded-full border border-[#F9F7F2]/14 bg-[#F9F7F2]/[0.04] px-2 py-0.5 font-mono-label text-[9px] uppercase tracking-[0.16em] text-[#F9F7F2]/60 sm:inline-block">
                07 Nodes · Live Trace
              </span>
            </div>
            <h3 className="mt-1.5 font-display text-xl font-bold tracking-tight text-[#F9F7F2] sm:mt-2 sm:text-3xl">
              Inside an agentic pipeline
            </h3>
          </div>

          <p className="max-w-md text-xs leading-relaxed text-[#F9F7F2]/65 sm:text-sm">
            Scroll to trace an event from webhook ingestion through LLM
            reasoning, vector retrieval, and verified API dispatch. Select any
            node to inspect.
          </p>
        </div>

        {/* Desktop 7-Stage + 4-Output Spatial Circuit Schematic */}
        <div className="relative z-10 mt-8 hidden lg:block">
          <div className="relative aspect-[1080/460] w-full">
            <svg
              viewBox="0 0 1080 460"
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <filter id="archGlow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Base precision tracks for 7-stage links */}
              {DESKTOP_CONNECTIONS.map((conn) => (
                <path
                  key={`base-${conn.id}`}
                  d={conn.d}
                  fill="none"
                  stroke="rgba(249,247,242,0.12)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}

              {/* Base precision bus tracks for output integrations */}
              {OUTPUT_CONNECTIONS.map((conn) => (
                <path
                  key={`base-${conn.id}`}
                  d={conn.d}
                  fill="none"
                  stroke="rgba(249,247,242,0.12)"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}

              {/* Bus junction hub node at (815, 352) */}
              <circle
                cx="815"
                cy="352"
                r={outputsActive ? '4' : '2.5'}
                fill={outputsActive ? '#F9F7F2' : 'rgba(249,247,242,0.35)'}
                className="transition-all duration-300"
              />

              {/* Scroll-drawn active SVG pathways */}
              {DESKTOP_CONNECTIONS.map((conn, idx) => {
                const isLit = activeStage >= conn.stage;
                return (
                  <g key={conn.id}>
                    <path
                      data-arch-path={idx}
                      d={conn.d}
                      fill="none"
                      stroke={conn.color}
                      strokeWidth={activeStage === conn.stage ? '2.4' : '1.8'}
                      strokeOpacity={isLit ? '0.95' : '0.45'}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      filter={activeStage === conn.stage ? 'url(#archGlow)' : undefined}
                      className="transition-[stroke-width,stroke-opacity] duration-300"
                    />
                    <g data-arch-particle opacity="0">
                      <circle r="8" fill="rgba(184,200,192,0.32)" />
                      <circle r="3.2" fill="#F9F7F2" />
                    </g>
                  </g>
                );
              })}

              {/* Output endpoint bus branches */}
              {OUTPUT_CONNECTIONS.map((conn) => (
                <g key={conn.id}>
                  <path
                    data-arch-out-path
                    d={conn.d}
                    fill="none"
                    stroke={conn.color}
                    strokeWidth={outputsActive ? '2' : '1.5'}
                    strokeOpacity={outputsActive ? '0.9' : '0.4'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <g data-arch-out-particle opacity="0">
                    <circle r="6.5" fill="rgba(184,200,192,0.35)" />
                    <circle r="2.8" fill="#F9F7F2" />
                  </g>
                </g>
              ))}

              {/* Interactive click signal orb */}
              <g data-arch-click-orb opacity="0">
                <circle r="9.5" fill="rgba(184,200,192,0.38)" />
                <circle r="3.6" fill="#F9F7F2" />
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
                    top: `${(stage.y / 460) * 100}%`,
                  }}
                  className={`group absolute z-10 flex h-[84px] w-[154px] -translate-x-1/2 -translate-y-1/2 flex-col justify-between overflow-hidden rounded-2xl border px-3.5 py-2.5 text-left backdrop-blur-md transition-all duration-300 ${
                    isCurrent
                      ? `bg-[#0B241C]/95 ${ACCENT_RING[stage.accent]} scale-[1.03]`
                      : isActivated
                        ? 'border-[#F9F7F2]/22 bg-[#081C16]/90 hover:border-signal/50'
                        : 'border-[#F9F7F2]/12 bg-[#061510]/85 opacity-75 hover:border-[#F9F7F2]/30 hover:opacity-100'
                  }`}
                >
                  {/* Top specular highlight */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-3 top-0 h-px transition-opacity ${
                      isCurrent
                        ? 'bg-gradient-to-r from-transparent via-[#F9F7F2] to-transparent opacity-100'
                        : 'bg-gradient-to-r from-transparent via-[#F9F7F2]/25 to-transparent opacity-40'
                    }`}
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono-label text-[9px] uppercase tracking-[0.16em] ${
                        isCurrent
                          ? 'text-signal'
                          : isActivated
                            ? 'text-[#F9F7F2]/75'
                            : 'text-[#F9F7F2]/50'
                      }`}
                    >
                      {stage.index} · {stage.tag}
                    </span>
                    <div
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                        isCurrent
                          ? 'border-signal bg-signal text-[#05120E]'
                          : 'border-[#F9F7F2]/12 bg-[#F9F7F2]/[0.05] text-[#F9F7F2]/80'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                  </div>

                  <p className="font-display text-[13px] font-semibold leading-tight text-[#F9F7F2]">
                    {stage.title}
                  </p>

                  {/* Active bottom beam */}
                  <span
                    aria-hidden="true"
                    className={`block h-[2px] rounded-full transition-all duration-300 ${
                      isCurrent
                        ? 'w-10 bg-signal'
                        : isActivated
                          ? 'w-4 bg-[#F9F7F2]/25'
                          : 'w-2 bg-[#F9F7F2]/10'
                    }`}
                  />
                </button>
              );
            })}

            {/* 4 Output Terminal Chips connected to Stage 07 */}
            {OUTPUT_TARGETS.map((out) => {
              const OutIcon = out.icon;
              return (
                <div
                  key={out.id}
                  style={{
                    left: `${(out.x / 1080) * 100}%`,
                    top: `${(out.y / 460) * 100}%`,
                  }}
                  className={`absolute z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-xl border px-3.5 py-2 backdrop-blur-md transition-all duration-300 ${
                    outputsActive
                      ? 'border-signal/65 bg-[#0B241C]/95 text-[#F9F7F2] shadow-[0_0_20px_-4px_rgba(184,200,192,0.34)]'
                      : 'border-[#F9F7F2]/14 bg-[#061510]/90 text-[#F9F7F2]/60'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full transition-colors ${
                      outputsActive ? 'bg-[#F9F7F2] dot-breathe' : 'bg-[#F9F7F2]/25'
                    }`}
                  />
                  <OutIcon
                    className={`h-3.5 w-3.5 ${
                      outputsActive ? 'text-signal' : 'text-[#F9F7F2]/50'
                    }`}
                  />
                  <span className="font-mono-label text-[11px] font-medium tracking-wide">
                    {out.label}
                  </span>
                </div>
              );
            })}

            {/* Active Node Telemetry Inspector (bottom-left quadrant) */}
            <div className="absolute bottom-2 left-0 z-10 w-[416px] overflow-hidden rounded-2xl border border-signal/25 bg-[#061510]/92 p-4 shadow-[inset_0_1px_0_rgba(249,247,242,0.1),0_18px_40px_-16px_rgba(0,0,0,0.65)] backdrop-blur-xl">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-signal/60 to-transparent"
              />

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-signal dot-breathe" />
                  <span className="font-mono-label text-[10px] uppercase tracking-[0.2em] text-[#F9F7F2]/85">
                    Active Node · {currentStage.index} / 07
                  </span>
                  <span className="rounded-md border border-signal/35 bg-signal/12 px-1.5 py-0.5 font-mono-label text-[9px] uppercase tracking-[0.14em] text-signal">
                    {currentStage.tag}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {ARCHITECTURE_STAGES.map((st, idx) => (
                    <button
                      key={st.id}
                      type="button"
                      aria-label={`Inspect ${st.title}`}
                      onClick={() => handleSelectStage(idx)}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === activeStage
                          ? 'w-5 bg-signal'
                          : idx < activeStage
                            ? 'w-2 bg-signal/45'
                            : 'w-2 bg-[#F9F7F2]/20'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <p className="mt-2 font-display text-sm font-semibold text-[#F9F7F2]">
                {currentStage.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#F9F7F2]/70">
                {currentStage.role}
              </p>

              <div className="mt-3 flex items-center justify-between border-t border-[#F9F7F2]/10 pt-2.5 font-mono-label text-[9px] uppercase tracking-[0.16em] text-signal/85">
                <span>{currentStage.telemetry}</span>
                <span className="text-[#F9F7F2]/45">CLICK NODE TO PULSE</span>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile / Tablet Compact Cascade (fits cleanly within pinned mobile viewport) */}
        <div className="relative z-10 mt-4 lg:hidden">
          {/* Row 1: 01 -> 02 */}
          <div className="flex items-center gap-1.5">
            {renderMobileNode(0)}
            <svg viewBox="0 0 24 16" className="h-4 w-5 shrink-0 overflow-visible" aria-hidden="true">
              <path d="M 0 8 L 24 8" fill="none" stroke="rgba(249,247,242,0.16)" strokeWidth="1.4" />
              <path data-arch-mob-path d="M 0 8 L 24 8" fill="none" stroke="var(--color-signal, #B8C8C0)" strokeWidth="1.8" />
              <g data-arch-mob-particle opacity="0">
                <circle r="3.5" fill="rgba(184,200,192,0.35)" />
                <circle r="1.6" fill="#F9F7F2" />
              </g>
            </svg>
            {renderMobileNode(1)}
          </div>

          {/* Connector: 02 -> 03 */}
          <div className="px-4" aria-hidden="true">
            <svg viewBox="0 0 280 18" className="h-[18px] w-full overflow-visible" preserveAspectRatio="none">
              <path d="M 215 0 L 215 9 L 65 9 L 65 18" fill="none" stroke="rgba(249,247,242,0.16)" strokeWidth="1.4" />
              <path data-arch-mob-path d="M 215 0 L 215 9 L 65 9 L 65 18" fill="none" stroke="var(--color-signal, #B8C8C0)" strokeOpacity="0.8" strokeWidth="1.8" />
              <g data-arch-mob-particle opacity="0">
                <circle r="4" fill="rgba(184,200,192,0.35)" />
                <circle r="1.8" fill="#F9F7F2" />
              </g>
            </svg>
          </div>

          {/* Row 2: 03 -> 04 */}
          <div className="flex items-center gap-1.5">
            {renderMobileNode(2)}
            <svg viewBox="0 0 24 16" className="h-4 w-5 shrink-0 overflow-visible" aria-hidden="true">
              <path d="M 0 8 L 24 8" fill="none" stroke="rgba(249,247,242,0.16)" strokeWidth="1.4" />
              <path data-arch-mob-path d="M 0 8 L 24 8" fill="none" stroke="rgba(249,247,242,0.55)" strokeWidth="1.8" />
              <g data-arch-mob-particle opacity="0">
                <circle r="3.5" fill="rgba(184,200,192,0.35)" />
                <circle r="1.6" fill="#F9F7F2" />
              </g>
            </svg>
            {renderMobileNode(3)}
          </div>

          {/* Connector: 04 -> 05 */}
          <div className="px-4" aria-hidden="true">
            <svg viewBox="0 0 280 18" className="h-[18px] w-full overflow-visible" preserveAspectRatio="none">
              <path d="M 215 0 L 215 9 L 65 9 L 65 18" fill="none" stroke="rgba(249,247,242,0.16)" strokeWidth="1.4" />
              <path data-arch-mob-path d="M 215 0 L 215 9 L 65 9 L 65 18" fill="none" stroke="var(--color-signal, #B8C8C0)" strokeWidth="1.8" />
              <g data-arch-mob-particle opacity="0">
                <circle r="4" fill="rgba(184,200,192,0.35)" />
                <circle r="1.8" fill="#F9F7F2" />
              </g>
            </svg>
          </div>

          {/* Row 3: 05 -> 06 */}
          <div className="flex items-center gap-1.5">
            {renderMobileNode(4)}
            <svg viewBox="0 0 24 16" className="h-4 w-5 shrink-0 overflow-visible" aria-hidden="true">
              <path d="M 0 8 L 24 8" fill="none" stroke="rgba(249,247,242,0.16)" strokeWidth="1.4" />
              <path data-arch-mob-path d="M 0 8 L 24 8" fill="none" stroke="var(--color-signal, #B8C8C0)" strokeWidth="1.8" />
              <g data-arch-mob-particle opacity="0">
                <circle r="3.5" fill="rgba(184,200,192,0.35)" />
                <circle r="1.6" fill="#F9F7F2" />
              </g>
            </svg>
            {renderMobileNode(5)}
          </div>

          {/* Connector: 06 -> 07 */}
          <div className="px-4" aria-hidden="true">
            <svg viewBox="0 0 280 18" className="h-[18px] w-full overflow-visible" preserveAspectRatio="none">
              <path d="M 215 0 L 215 9 L 140 9 L 140 18" fill="none" stroke="rgba(249,247,242,0.16)" strokeWidth="1.4" />
              <path data-arch-mob-path d="M 215 0 L 215 9 L 140 9 L 140 18" fill="none" stroke="var(--color-signal, #B8C8C0)" strokeWidth="1.8" />
              <g data-arch-mob-particle opacity="0">
                <circle r="4" fill="rgba(184,200,192,0.35)" />
                <circle r="1.8" fill="#F9F7F2" />
              </g>
            </svg>
          </div>

          {/* Row 4: 07 API Integrations */}
          {renderMobileNode(6, true)}

          {/* Mobile Outputs connected to Stage 07 */}
          <div className="px-4" aria-hidden="true">
            <svg viewBox="0 0 280 16" className="h-4 w-full overflow-visible" preserveAspectRatio="none">
              <path d="M 140 0 L 140 8 L 70 8 L 70 16" fill="none" stroke="rgba(249,247,242,0.16)" strokeWidth="1.3" />
              <path d="M 140 0 L 140 8 L 210 8 L 210 16" fill="none" stroke="rgba(249,247,242,0.16)" strokeWidth="1.3" />
              <path data-arch-mob-path d="M 140 0 L 140 8 L 70 8 L 70 16" fill="none" stroke="var(--color-signal, #B8C8C0)" strokeOpacity="0.8" strokeWidth="1.7" />
              <path data-arch-mob-path d="M 140 0 L 140 8 L 210 8 L 210 16" fill="none" stroke="var(--color-signal, #B8C8C0)" strokeWidth="1.7" />
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2">
            {OUTPUT_TARGETS.map((out) => {
              const OutIcon = out.icon;
              return (
                <div
                  key={out.id}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 transition-all duration-300 ${
                    outputsActive
                      ? 'border-signal/65 bg-[#0B241C] text-[#F9F7F2] shadow-[0_0_14px_rgba(184,200,192,0.2)]'
                      : 'border-[#F9F7F2]/12 bg-[#061510]/90 text-[#F9F7F2]/60'
                  }`}
                >
                  <OutIcon
                    className={`h-3 w-3 shrink-0 ${
                      outputsActive ? 'text-signal' : 'text-[#F9F7F2]/50'
                    }`}
                  />
                  <span className="font-mono-label text-[10px] font-medium">
                    {out.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Compact Active Node Telemetry Readout */}
          <div className="mt-3 rounded-xl border border-signal/25 bg-[#061510]/90 px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-signal dot-breathe" />
                <span className="font-mono-label text-[9px] uppercase tracking-[0.18em] text-[#F9F7F2]">
                  Active · {currentStage.index} / 07
                </span>
                <span className="font-mono-label text-[9px] uppercase tracking-[0.12em] text-signal">
                  {currentStage.tag}
                </span>
              </div>
              <div className="flex items-center gap-1">
                {ARCHITECTURE_STAGES.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    aria-label={`Inspect ${st.title}`}
                    onClick={() => handleSelectStage(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === activeStage
                        ? 'w-4 bg-signal'
                        : idx < activeStage
                          ? 'w-1.5 bg-signal/45'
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
            <p className="mt-1.5 border-t border-[#F9F7F2]/10 pt-1.5 font-mono-label text-[9px] uppercase tracking-[0.14em] text-signal/80">
              {currentStage.telemetry}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
