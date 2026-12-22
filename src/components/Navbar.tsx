import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import AfinLogo from "@/components/AfinLogo";
import Magnetic from "@/components/motion/Magnetic";
import { PaidPlans } from "@/components/Pricing";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Zap } from "lucide-react";

const Navbar = ({ introHidden = false }: { introHidden?: boolean }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [pricesOpen, setPricesOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotion();

  const handleAnchor = (hash: string) => {
    setIsOpen(false);
    if (location.pathname !== "/") {
      navigate("/" + hash);
    } else {
      const el = document.querySelector(hash);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    }
  };

  const handleCTA = () => {
    setIsOpen(false);
    navigate("/quiz");
  };

  return (
    <motion.nav
      initial={reduceMotion ? false : { y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: reduceMotion ? 0 : 0.6 }}
      className="fixed left-3 right-3 top-3 z-50 rounded-2xl border border-gold/15 bg-background/70 shadow-[0_10px_40px_hsl(var(--background)/0.18)] backdrop-blur-2xl"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" aria-label="Afín · Inicio" data-afin-intro-target className="shrink-0 text-3xl">
          <AfinLogo className={introHidden ? "opacity-0" : "opacity-100"} />
        </Link>

        <div className="hidden items-center gap-8 lg:flex">
          <button onClick={() => { setIsOpen(false); navigate("/quienes-somos"); }} className="font-body text-sm font-semibold text-foreground transition-colors hover:text-primary">
            Quiénes somos
          </button>
          <button onClick={() => { setIsOpen(false); navigate("/encuesta"); }} className="flex items-center gap-2 rounded-full bg-brand-sand px-4 py-2.5 font-body text-sm text-brand-sobre transition-colors hover:bg-brand-sand/85">
            <Zap className="h-4 w-4" aria-hidden="true" />
            Lee la mente
          </button>
          <button onClick={() => handleAnchor("#como-funciona")} className="font-body text-sm text-muted-foreground transition-colors hover:text-foreground">
            Cómo funciona
          </button>
          <button onClick={() => handleAnchor("#diferencia")} className="font-body text-sm text-muted-foreground transition-colors hover:text-foreground">
            Nuestra diferencia
          </button>
          <button onClick={() => handleAnchor("#testimonios")} className="font-body text-sm text-muted-foreground transition-colors hover:text-foreground">
            Testimonios
          </button>
          <Button variant="ghost" onClick={() => setPricesOpen(true)} className="h-auto p-0 font-body text-sm text-muted-foreground hover:text-foreground">
            Precios
          </Button>
          <Magnetic>
            <button onClick={handleCTA} className="afin-shadow-hover rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90">
              Comenzar
            </button>
          </Magnetic>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <button onClick={() => { setIsOpen(false); navigate("/encuesta"); }} className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-brand-sand px-3 py-2 font-body text-xs text-brand-sobre transition-colors hover:bg-brand-sand/85">
            <Zap className="h-4 w-4" aria-hidden="true" />
            Lee la mente
          </button>
          <motion.button
            whileTap={reduceMotion ? undefined : { scale: 0.88, rotate: 8 }}
            onClick={() => setIsOpen(!isOpen)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground"
            aria-label="Menu"
            aria-expanded={isOpen}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {isOpen ? <path d="M18 6L6 18M6 6l12 12" /> : <path d="M3 12h18M3 6h18M3 18h18" />}
            </svg>
          </motion.button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.25 }}
            className="flex flex-col gap-4 border-t border-border px-6 py-5 lg:hidden"
          >
            <button onClick={() => { setIsOpen(false); navigate("/quienes-somos"); }} className="text-left text-sm font-semibold text-foreground">Quiénes somos</button>
            <button onClick={() => handleAnchor("#como-funciona")} className="text-left text-sm text-muted-foreground">Cómo funciona</button>
            <button onClick={() => handleAnchor("#diferencia")} className="text-left text-sm text-muted-foreground">Nuestra diferencia</button>
            <button onClick={() => handleAnchor("#testimonios")} className="text-left text-sm text-muted-foreground">Testimonios</button>
            <Button variant="ghost" onClick={() => { setIsOpen(false); setPricesOpen(true); }} className="h-auto justify-start p-0 text-sm text-muted-foreground">Precios</Button>
            <Magnetic className="w-full">
              <button onClick={handleCTA} className="w-full rounded-full bg-primary px-5 py-3 text-sm font-medium text-primary-foreground">
                Comenzar
              </button>
            </Magnetic>
          </motion.div>
        )}
      </AnimatePresence>
      <Dialog open={pricesOpen} onOpenChange={setPricesOpen}>
        <DialogContent className="max-h-[85dvh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Precios</DialogTitle>
            <DialogDescription>Planes Esencial y Premium</DialogDescription>
          </DialogHeader>
          <PaidPlans />
        </DialogContent>
      </Dialog>
    </motion.nav>
  );
};

export default Navbar;
