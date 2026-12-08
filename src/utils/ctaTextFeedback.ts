import { type PointerEvent as ReactPointerEvent } from 'react';
import { gsap, prefersReducedMotion } from '../lib/motion';

export interface CtaTextFeedbackOptions {
  /** Progressive verb without trailing dots (e.g. "Sending" -> "Sending..." <-> "Sending"). */
  activeLabel: string;
  /** Final confirmation state (e.g. "Sent!"). */
  doneLabel: string;
  /** Optional explicit resting label restored after confirmation. */
  restLabel?: string;
}

const activeTimelines = new WeakMap<HTMLElement, gsap.core.Timeline>();
const restSnapshots = new WeakMap<HTMLElement, string>();

/** Returns true while a TextPlugin CTA feedback sequence is running on `el`. */
export function isCtaTextFeedbackActive(el: HTMLElement | null): boolean {
  return Boolean(el && activeTimelines.has(el));
}

/**
 * Triggers the GSAP TextPlugin `type: 'diff'` ellipsis pulse and confirmation
 * sequence on a CTA label element when released via primary pointer input, then
 * smoothly returns to its resting label.
 */
export function triggerCtaTextFeedback(
  e: ReactPointerEvent<HTMLElement>,
  { activeLabel, doneLabel, restLabel }: CtaTextFeedbackOptions
) {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (prefersReducedMotion()) return;

  const target = e.currentTarget;
  const labelEl = target.querySelector<HTMLElement>('[data-cta-text]') ?? target;

  const prevTl = activeTimelines.get(labelEl);
  if (prevTl) {
    prevTl.kill();
    activeTimelines.delete(labelEl);
  }

  const capturedRest =
    restSnapshots.get(labelEl) ?? (labelEl.textContent?.trim() || '');
  restSnapshots.set(labelEl, capturedRest);
  const finalLabel = restLabel ?? capturedRest;

  // Snap back to resting label before starting a fresh diff cycle if interrupted
  labelEl.textContent = capturedRest;

  const lockedWidth = labelEl.getBoundingClientRect().width;
  if (lockedWidth > 0) {
    gsap.set(labelEl, {
      minWidth: lockedWidth,
      textAlign: 'center',
    });
  }

  const tl = gsap.timeline({
    onComplete: () => {
      activeTimelines.delete(labelEl);
      gsap.set(labelEl, { clearProps: 'minWidth,textAlign' });
    },
  });

  tl.to(labelEl, {
    duration: 0.7,
    text: {
      value: `${activeLabel}...`,
      type: 'diff',
    },
    ease: 'sine.in',
  })
    .to(labelEl, {
      duration: 0.45,
      text: {
        value: activeLabel,
        type: 'diff',
      },
      ease: 'sine.inOut',
      repeat: 4,
      yoyo: true,
    })
    .to(
      labelEl,
      {
        duration: 0.28,
        text: doneLabel,
        ease: 'none',
      },
      '+=0.35'
    )
    .to(
      labelEl,
      {
        duration: 0.4,
        text: {
          value: finalLabel,
          type: 'diff',
        },
        ease: 'sine.out',
      },
      '+=1.1'
    );

  activeTimelines.set(labelEl, tl);
}
