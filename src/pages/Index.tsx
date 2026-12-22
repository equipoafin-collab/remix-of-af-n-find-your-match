import { useCallback, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import PlaySection from "@/components/PlaySection";
import HowItWorks from "@/components/HowItWorks";
import Differentiators from "@/components/Differentiators";
import Pricing from "@/components/Pricing";
import Testimonials from "@/components/Testimonials";
import CTASection from "@/components/CTASection";
import Footer from "@/components/Footer";
import ScrollReveal from "@/components/ScrollReveal";
import AfinIntro from "@/components/AfinIntro";
import AfinMarquee from "@/components/AfinMarquee";
import ShareAfin from "@/components/ShareAfin";

const INTRO_KEY = "afin-intro-manuscrito-v1";

const shouldShowIntro = () => {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return window.sessionStorage.getItem(INTRO_KEY) !== "1";
  } catch {
    return true;
  }
};

const Index = () => {
  const [showIntro, setShowIntro] = useState(shouldShowIntro);
  const introCompleted = useRef(false);

  const finishIntro = useCallback(() => {
    introCompleted.current = true;
    try {
      window.sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      // La web sigue funcionando si el navegador bloquea el almacenamiento de sesión.
    }
    setShowIntro(false);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <main className="afin-home min-h-screen bg-background text-foreground">
        <Navbar introHidden={showIntro} />
        <HeroSection introHidden={showIntro} introCompleted={introCompleted.current} />
        <PlaySection />
        <AfinMarquee />
        <ScrollReveal>
          <HowItWorks />
        </ScrollReveal>
        <ScrollReveal>
          <Differentiators />
        </ScrollReveal>
        <Pricing />
        <ScrollReveal>
          <Testimonials />
        </ScrollReveal>
        <ScrollReveal>
          <CTASection />
        </ScrollReveal>
        <Footer />
        <ShareAfin />
        {showIntro && <AfinIntro onFinish={finishIntro} />}
      </main>
    </MotionConfig>
  );
};

export default Index;
