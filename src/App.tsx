import { useEffect, useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLenisScroll } from './hooks/useLenisScroll';
import { Navbar } from './components/Navbar';
import { HeroDotMorph } from './components/HeroDotMorph';
import { AboutSection } from './components/AboutSection';
import { ServicesSection } from './components/ServicesSection';
import { SelectedWorkSection } from './components/SelectedWorkSection';
import { ApproachSection } from './components/ApproachSection';
import { TechStackSection } from './components/TechStackSection';
import { ContactSection } from './components/ContactSection';
import { NeuralTransitionSeam } from './components/NeuralTransitionSeam';
import { ScrollLightStream } from './components/ScrollLightStream';
import { InteractionLayer } from './components/InteractionLayer';

export default function App() {
  const rootRef = useRef<HTMLDivElement>(null);
  const { lenisRef, scrollToSection } = useLenisScroll();

  useEffect(() => {
    ScrollTrigger.config({ ignoreMobileResize: true });

    // Ensure ScrollTrigger order respects Hero pin priority after all sections mount
    const sortAndRefresh = () => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
      lenisRef.current?.resize();
    };

    const raf = requestAnimationFrame(sortAndRefresh);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(sortAndRefresh);
    }

    return () => {
      cancelAnimationFrame(raf);
    };
  }, [lenisRef]);

  return (
    <div ref={rootRef} className="relative min-h-screen bg-[#F9F7F2] text-[#0C2B22]">
      <ScrollLightStream containerRef={rootRef} />
      <Navbar onNavigate={scrollToSection} />
      <main>
        <HeroDotMorph />
        <AboutSection />
        <ServicesSection />
        <NeuralTransitionSeam direction="to-dark" />
        <SelectedWorkSection />
        <NeuralTransitionSeam direction="to-light" />
        <ApproachSection />
        <TechStackSection />
      </main>
      <NeuralTransitionSeam direction="to-dark" darkTone="black" />
      <ContactSection />
      <InteractionLayer />
    </div>
  );
}
