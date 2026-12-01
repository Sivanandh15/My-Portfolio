import { createContext, useContext, type RefObject } from 'react';
import type Lenis from 'lenis';
import type { ScrollToOptions } from 'lenis';

export interface LenisContextValue {
  lenisRef: RefObject<Lenis | null>;
  scrollTo: (
    target: number | string | Element,
    options?: ScrollToOptions
  ) => void;
  scrollToSection: (target: string, options?: ScrollToOptions) => void;
  acquireScrollLock: (key: string) => void;
  releaseScrollLock: (key: string) => void;
}

export const LenisContext = createContext<LenisContextValue | null>(null);

export function useLenisScroll(): LenisContextValue {
  const ctx = useContext(LenisContext);
  if (!ctx) {
    throw new Error('useLenisScroll must be used within a LenisProvider');
  }
  return ctx;
}
