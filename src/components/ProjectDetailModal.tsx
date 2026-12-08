import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { X, ArrowRight, CheckCircle2, AlertCircle, Cpu } from 'lucide-react';
import type { ProjectConcept } from '../data/portfolioData';
import { useLenisScroll } from '../hooks/useLenisScroll';
import { gsap, Draggable, EASE, prefersReducedMotion } from '../lib/motion';

interface ProjectDetailModalProps {
  project: ProjectConcept | null;
  onClose: () => void;
}

/** Below this width the dialog becomes a bottom sheet that can be swiped down to dismiss */
const SHEET_QUERY = '(max-width: 639px)';
const FOCUSABLE =
  'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function ProjectDetailModal({
  project,
  onClose,
}: ProjectDetailModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const closingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const { acquireScrollLock, releaseScrollLock } = useLenisScroll();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Animate out, then let the parent unmount us
  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    const backdrop = backdropRef.current;
    const panel = panelRef.current;
    if (!backdrop || !panel || prefersReducedMotion()) {
      onCloseRef.current();
      return;
    }
    closingRef.current = true;
    const isSheet = window.matchMedia(SHEET_QUERY).matches;
    gsap
      .timeline({ onComplete: () => onCloseRef.current() })
      .to(
        panel,
        isSheet
          ? { y: panel.offsetHeight + 32, duration: 0.45, ease: 'power3.in' }
          : { y: 28, scale: 0.95, opacity: 0, duration: 0.34, ease: 'power2.in' },
        0
      )
      .to(backdrop, { opacity: 0, duration: 0.34, ease: 'power2.in' }, isSheet ? 0.1 : 0.06);
  }, []);

  // Scroll lock, keyboard (Escape + focus trap) and focus restore
  useEffect(() => {
    if (!project) return;
    closingRef.current = false;
    acquireScrollLock('project-modal');
    const restoreFocus = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        requestClose();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      releaseScrollLock('project-modal');
      window.removeEventListener('keydown', onKeyDown);
      restoreFocus?.focus?.({ preventScroll: true });
    };
  }, [project, requestClose, acquireScrollLock, releaseScrollLock]);

  // Entrance: centred card on larger screens, bottom sheet sliding up on phones
  useLayoutEffect(() => {
    if (!project || !backdropRef.current || !panelRef.current) return;
    if (prefersReducedMotion()) return;

    const backdrop = backdropRef.current;
    const panel = panelRef.current;
    const stages = panel.querySelectorAll<HTMLElement>('[data-modal-stage]');
    const isSheet = window.matchMedia(SHEET_QUERY).matches;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      tl.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: EASE.out });
      if (isSheet) {
        tl.fromTo(
          panel,
          { y: panel.offsetHeight + 32 },
          { y: 0, duration: 0.75, ease: EASE.out },
          0
        );
      } else {
        tl.fromTo(
          panel,
          { y: 48, scale: 0.94, rotationX: 7, opacity: 0, transformPerspective: 1400, transformOrigin: '50% 100%' },
          { y: 0, scale: 1, rotationX: 0, opacity: 1, duration: 0.8, ease: EASE.out },
          0
        );
      }

      if (stages.length > 0) {
        tl.fromTo(
          stages,
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0.08,
            ease: EASE.out,
            clearProps: 'transform,opacity',
          },
          0.22
        );
      }
    }, panel);

    return () => ctx.revert();
  }, [project]);

  // Swipe-down-to-dismiss for the mobile bottom sheet
  useEffect(() => {
    if (!project) return;
    const panel = panelRef.current;
    const handle = handleRef.current;
    const backdrop = backdropRef.current;
    if (!panel || !handle || !backdrop) return;

    const mm = gsap.matchMedia();
    mm.add(SHEET_QUERY, () => {
      let lastY = 0;
      let lastT = 0;
      let velocity = 0;
      const [drag] = Draggable.create(panel, {
        type: 'y',
        trigger: handle,
        bounds: { minY: 0, maxY: window.innerHeight * 2 },
        onPress() {
          lastY = this.y;
          lastT = performance.now();
          velocity = 0;
          gsap.killTweensOf(panel);
        },
        onDrag() {
          const now = performance.now();
          const dt = Math.max(1, now - lastT);
          velocity = (this.y - lastY) / dt; // px per ms
          lastY = this.y;
          lastT = now;
          gsap.set(backdrop, {
            opacity: 1 - Math.min(1, this.y / panel.offsetHeight) * 0.85,
          });
        },
        onRelease() {
          const pastThreshold = this.y > Math.min(150, panel.offsetHeight * 0.28);
          if (pastThreshold || velocity > 0.6) {
            requestClose();
          } else {
            gsap.to(panel, { y: 0, duration: 0.7, ease: EASE.spring });
            gsap.to(backdrop, { opacity: 1, duration: 0.35, ease: EASE.out });
          }
        },
      });
      return () => drag.kill();
    });

    return () => mm.revert();
  }, [project, requestClose]);

  if (!project) return null;

  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0C2B22]/65 backdrop-blur-md sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={requestClose}
    >
      <div
        ref={panelRef}
        className="relative flex max-h-[88svh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[28px] border border-[#0C2B22]/12 bg-[#F9F7F2] text-[#0C2B22] shadow-2xl will-change-transform sm:max-h-[90vh] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Grab handle (phones): drag down to dismiss */}
        <div
          ref={handleRef}
          className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-3 active:cursor-grabbing sm:hidden"
          aria-hidden="true"
        >
          <span className="h-1.5 w-11 rounded-full bg-[#0C2B22]/20" />
        </div>

        <div
          data-lenis-prevent
          className="no-scrollbar overflow-y-auto overscroll-contain px-6 pb-8 pt-3 sm:p-10"
        >
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-4 border-b border-[#0C2B22]/12 pb-6">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2.5">
              <span className="font-mono-label text-xs text-[#0C2B22]/55">
                {project.index}
              </span>
              <span className="h-1 w-1 rounded-full bg-[#0C2B22]/30" />
              <span className="font-mono-label text-xs uppercase tracking-[0.18em] text-[#0C2B22]/65">
                {project.category}
              </span>
            </div>
            <h3
              id="project-modal-title"
              className="font-display text-2xl font-bold tracking-tight sm:text-3xl"
            >
              {project.title}
            </h3>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={requestClose}
            data-magnetic="0.35"
            aria-label="Close project details"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#0C2B22]/15 bg-[#F9F7F2] text-[#0C2B22] transition-colors hover:border-[#3C554E] hover:bg-[#3C554E] hover:text-[#F9F7F2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Problem & Solution */}
        <div className="mt-7 grid gap-6 sm:grid-cols-2">
          <div data-modal-stage className="rounded-2xl border border-[#0C2B22]/12 bg-[#F9F7F2] p-5">
            <div className="mb-2 flex items-center gap-2 font-mono-label text-[11px] uppercase tracking-[0.18em] text-[#0C2B22]/65">
              <AlertCircle className="h-3.5 w-3.5 text-[#0C2B22]/55" />
              Operational Bottleneck
            </div>
            <p className="text-sm leading-relaxed text-[#0C2B22]/80">
              {project.problem}
            </p>
          </div>

          <div data-modal-stage className="rounded-2xl border border-[#0C2B22]/12 bg-[#F9F7F2] p-5">
            <div className="mb-2 flex items-center gap-2 font-mono-label text-[11px] uppercase tracking-[0.18em] text-[#0C2B22]">
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#0C2B22] text-[#F9F7F2]">
                <Cpu className="h-3 w-3" />
              </span>
              System Architecture
            </div>
            <p className="text-sm leading-relaxed text-[#0C2B22]/80">
              {project.solution}
            </p>
          </div>
        </div>

        {/* Before vs After Flow */}
        <div className="mt-7 rounded-2xl border border-[#0C2B22]/15 bg-[#0C2B22] p-6 text-[#F9F7F2]">
          <p className="font-mono-label mb-5 text-[11px] uppercase tracking-[0.2em] text-[#F9F7F2]/65">
            Legacy vs. Autonomous Pipeline
          </p>

          <div className="grid gap-4 md:grid-cols-3 md:items-stretch">
            <div
              data-modal-stage
              className="rounded-xl border border-[#F9F7F2]/12 bg-[#F9F7F2]/[0.05] p-4"
            >
              <span className="font-mono-label text-[10px] uppercase tracking-wider text-[#F9F7F2]/65">
                Before · {project.workflow.manual.label}
              </span>
              <ul className="mt-3 space-y-2 text-xs text-[#F9F7F2]/80">
                {project.workflow.manual.steps.map((step) => (
                  <li key={step} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#F9F7F2]/45" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              data-modal-stage
              className="relative rounded-xl border border-[#F9F7F2]/45 bg-[#F9F7F2]/12 p-4"
            >
              <span className="font-mono-label text-[10px] uppercase tracking-wider text-[#F9F7F2]">
                {project.workflow.automation.label}
              </span>
              <p className="mt-1 font-mono-label text-[11px] text-[#F9F7F2]">
                {project.workflow.automation.engine}
              </p>
              <ul className="mt-3 space-y-2 text-xs text-[#F9F7F2]/90">
                {project.workflow.automation.steps.map((step) => (
                  <li key={step} className="flex items-start gap-2">
                    <ArrowRight className="mt-0.5 h-3 w-3 shrink-0 text-[#F9F7F2]" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              data-modal-stage
              className="rounded-xl border border-[#3C554E]/35 bg-[#F9F7F2] p-4 text-[#0C2B22]"
            >
              <span className="font-mono-label text-[10px] uppercase tracking-wider text-[#0C2B22]/65">
                After · {project.workflow.result.label}
              </span>
              <ul className="mt-3 space-y-2 text-xs font-medium text-[#0C2B22]">
                {project.workflow.result.outcomes.map((outcome) => (
                  <li key={outcome} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0C2B22]" />
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Parts & Notes */}
        <div data-modal-stage className="mt-7 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="font-mono-label mb-3 text-[11px] uppercase tracking-[0.18em] text-[#0C2B22]/65">
              Architecture Modules
            </p>
            <div className="flex flex-wrap gap-2">
              {project.tools.map((tool) => (
                <span
                  key={tool}
                  className="rounded-full border border-[#0C2B22]/12 bg-[#F9F7F2] px-3 py-1 text-xs font-medium text-[#0C2B22]/85"
                >
                  {tool}
                </span>
              ))}
            </div>
          </div>

          <div>
            <p className="font-mono-label mb-3 text-[11px] uppercase tracking-[0.18em] text-[#0C2B22]/65">
              Engineering Notes
            </p>
            <ul className="space-y-2 text-xs leading-relaxed text-[#0C2B22]/75">
              {project.architectureNotes.map((note) => (
                <li key={note} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#3C554E] ring-1 ring-[#0C2B22]/20" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
