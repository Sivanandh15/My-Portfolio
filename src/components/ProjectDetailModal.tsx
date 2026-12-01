import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { X, ArrowRight, CheckCircle2, AlertCircle, Cpu } from 'lucide-react';
import type { ProjectConcept } from '../data/portfolioData';
import { useLenisScroll } from '../hooks/useLenisScroll';

interface ProjectDetailModalProps {
  project: ProjectConcept | null;
  onClose: () => void;
}

export function ProjectDetailModal({
  project,
  onClose,
}: ProjectDetailModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const { acquireScrollLock, releaseScrollLock } = useLenisScroll();

  useEffect(() => {
    if (!project) return;
    acquireScrollLock('project-modal');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      releaseScrollLock('project-modal');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose, acquireScrollLock, releaseScrollLock]);

  useEffect(() => {
    if (!project || !backdropRef.current || !panelRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const backdrop = backdropRef.current;
    const panel = panelRef.current;
    const stages = panel.querySelectorAll<HTMLElement>('[data-modal-stage]');

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      tl.fromTo(
        backdrop,
        { opacity: 0 },
        { opacity: 1, duration: 0.22, ease: 'power2.out', clearProps: 'opacity' }
      ).fromTo(
        panel,
        { y: 22, scale: 0.96, opacity: 0 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.42,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        },
        '<'
      );

      if (stages.length > 0) {
        tl.fromTo(
          stages,
          { y: 12, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.34,
            stagger: 0.06,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          },
          '-=0.22'
        );
      }
    }, panel);

    return () => ctx.revert();
  }, [project]);

  if (!project) return null;

  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171D1A]/65 p-4 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        data-lenis-prevent
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#171D1A]/12 bg-[#F2F3EC] p-6 text-[#171D1A] shadow-2xl sm:p-10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-4 border-b border-[#171D1A]/12 pb-6">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2.5">
              <span className="font-mono-label text-xs text-[#171D1A]/55">
                {project.index}
              </span>
              <span className="h-1 w-1 rounded-full bg-[#171D1A]/30" />
              <span className="font-mono-label text-xs uppercase tracking-[0.18em] text-[#171D1A]/65">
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
            type="button"
            onClick={onClose}
            aria-label="Close project details"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#171D1A]/15 bg-white text-[#171D1A] transition-colors hover:border-[#B5D83D] hover:bg-[#B5D83D] hover:text-[#171D1A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Problem & Solution */}
        <div className="mt-7 grid gap-6 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#171D1A]/12 bg-white p-5">
            <div className="mb-2 flex items-center gap-2 font-mono-label text-[11px] uppercase tracking-[0.18em] text-[#171D1A]/65">
              <AlertCircle className="h-3.5 w-3.5 text-[#171D1A]/55" />
              Problem Statement
            </div>
            <p className="text-sm leading-relaxed text-[#171D1A]/80">
              {project.problem}
            </p>
          </div>

          <div className="rounded-2xl border border-[#171D1A]/12 bg-white p-5">
            <div className="mb-2 flex items-center gap-2 font-mono-label text-[11px] uppercase tracking-[0.18em] text-[#171D1A]">
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#171D1A] text-[#B5D83D]">
                <Cpu className="h-3 w-3" />
              </span>
              Automation Solution
            </div>
            <p className="text-sm leading-relaxed text-[#171D1A]/80">
              {project.solution}
            </p>
          </div>
        </div>

        {/* Before vs After Flow */}
        <div className="mt-7 rounded-2xl border border-[#171D1A]/15 bg-[#171D1A] p-6 text-[#F2F3EC]">
          <p className="font-mono-label mb-5 text-[11px] uppercase tracking-[0.2em] text-[#F2F3EC]/65">
            Before vs. After Workflow
          </p>

          <div className="grid gap-4 md:grid-cols-3 md:items-stretch">
            <div
              data-modal-stage
              className="rounded-xl border border-[#F2F3EC]/12 bg-[#F2F3EC]/[0.05] p-4"
            >
              <span className="font-mono-label text-[10px] uppercase tracking-wider text-[#F2F3EC]/65">
                Before · {project.workflow.manual.label}
              </span>
              <ul className="mt-3 space-y-2 text-xs text-[#F2F3EC]/80">
                {project.workflow.manual.steps.map((step) => (
                  <li key={step} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#F2F3EC]/45" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              data-modal-stage
              className="relative rounded-xl border border-[#B5D83D]/45 bg-[#B5D83D]/12 p-4"
            >
              <span className="font-mono-label text-[10px] uppercase tracking-wider text-[#B5D83D]">
                {project.workflow.automation.label}
              </span>
              <p className="mt-1 font-mono-label text-[11px] text-[#F2F3EC]">
                {project.workflow.automation.engine}
              </p>
              <ul className="mt-3 space-y-2 text-xs text-[#F2F3EC]/90">
                {project.workflow.automation.steps.map((step) => (
                  <li key={step} className="flex items-start gap-2">
                    <ArrowRight className="mt-0.5 h-3 w-3 shrink-0 text-[#B5D83D]" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              data-modal-stage
              className="rounded-xl border border-[#B5D83D]/35 bg-[#F2F3EC] p-4 text-[#171D1A]"
            >
              <span className="font-mono-label text-[10px] uppercase tracking-wider text-[#171D1A]/65">
                After · {project.workflow.result.label}
              </span>
              <ul className="mt-3 space-y-2 text-xs font-medium text-[#171D1A]">
                {project.workflow.result.outcomes.map((outcome) => (
                  <li key={outcome} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#171D1A]" />
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Parts & Notes */}
        <div className="mt-7 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="font-mono-label mb-3 text-[11px] uppercase tracking-[0.18em] text-[#171D1A]/65">
              Workflow Parts
            </p>
            <div className="flex flex-wrap gap-2">
              {project.tools.map((tool) => (
                <span
                  key={tool}
                  className="rounded-full border border-[#171D1A]/12 bg-white px-3 py-1 text-xs font-medium text-[#171D1A]/85"
                >
                  {tool}
                </span>
              ))}
            </div>
          </div>

          <div>
            <p className="font-mono-label mb-3 text-[11px] uppercase tracking-[0.18em] text-[#171D1A]/65">
              Implementation Notes
            </p>
            <ul className="space-y-2 text-xs leading-relaxed text-[#171D1A]/75">
              {project.architectureNotes.map((note) => (
                <li key={note} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B5D83D] ring-1 ring-[#171D1A]/20" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
