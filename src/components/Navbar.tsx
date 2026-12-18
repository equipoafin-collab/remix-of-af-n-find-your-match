import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import AfinLogo from "@/components/AfinLogo";
import { PaidPlans } from "@/components/Pricing";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const Navbar = ({ introHidden = false }: { introHidden?: boolean }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [pricesOpen, setPricesOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleAnchor = (hash: string) => {
    setIsOpen(false);
    if (location.pathname !== "/") {
      navigate("/" + hash);
    } else {
      const el = document.querySelector(hash);
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    }
  };

  const handleCTA = () => {
    setIsOpen(false);
    navigate("/quiz");
  };

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6 }}
      className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/50"
    >
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/" aria-label="Afín · Inicio" data-afin-intro-target className="shrink-0 text-3xl">
          <AfinLogo className={introHidden ? "opacity-0" : "opacity-100"} />
        </Link>

        <div className="hidden md:flex items-center gap-8">
          <button onClick={() => { setIsOpen(false); navigate("/quienes-somos"); }} className="text-sm font-body font-semibold text-foreground hover:text-primary transition-colors">
            Quiénes somos
          </button>
          <button onClick={() => handleAnchor("#como-funciona")} className="text-sm font-body text-muted-foreground hover:text-foreground transition-colors">
            Cómo funciona
          </button>
          <button onClick={() => handleAnchor("#diferencia")} className="text-sm font-body text-muted-foreground hover:text-foreground transition-colors">
            Nuestra diferencia
          </button>
          <button onClick={() => handleAnchor("#testimonios")} className="text-sm font-body text-muted-foreground hover:text-foreground transition-colors">
            Testimonios
          </button>
          <Button variant="ghost" onClick={() => setPricesOpen(true)} className="h-auto p-0 text-sm font-body text-muted-foreground hover:text-foreground">
            Precios
          </Button>
          <button onClick={handleCTA} className="afin-hover-lift rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all duration-300 hover:-translate-y-0.5 hover:opacity-90 afin-shadow-hover active:translate-y-0">
            Comenzar
          </button>
        </div>

        <button
          onClick={() => setIsOpen(!isOpen)}
          className="md:hidden text-foreground"
          aria-label="Menu"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {isOpen ? (
              <path d="M18 6L6 18M6 6l12 12" />
            ) : (
              <path d="M3 12h18M3 6h18M3 18h18" />
            )}
          </svg>
        </button>
      </div>

      {isOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="md:hidden bg-background border-t border-border px-6 py-4 flex flex-col gap-4"
        >
          <button onClick={() => { setIsOpen(false); navigate("/quienes-somos"); }} className="text-sm font-semibold text-foreground text-left">Quiénes somos</button>
          <button onClick={() => handleAnchor("#como-funciona")} className="text-sm text-muted-foreground text-left">Cómo funciona</button>
          <button onClick={() => handleAnchor("#diferencia")} className="text-sm text-muted-foreground text-left">Nuestra diferencia</button>
          <button onClick={() => handleAnchor("#testimonios")} className="text-sm text-muted-foreground text-left">Testimonios</button>
          <Button variant="ghost" onClick={() => { setIsOpen(false); setPricesOpen(true); }} className="h-auto justify-start p-0 text-sm text-muted-foreground">Precios</Button>
          
          <button onClick={handleCTA} className="afin-hover-lift w-full rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all duration-300 hover:-translate-y-0.5 hover:opacity-90 active:translate-y-0">
            Comenzar
          </button>
        </motion.div>
      )}
      <Dialog open={pricesOpen} onOpenChange={setPricesOpen}>
        <DialogContent className="max-w-4xl max-h-[85dvh] overflow-y-auto">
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
