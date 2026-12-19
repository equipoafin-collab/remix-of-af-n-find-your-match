import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

const ShareAfin = () => {
  const [copied, setCopied] = useState(false);
  const reduceMotion = useReducedMotion();

  const share = async () => {
    const url = `${window.location.origin}/`;
    const text = document.querySelector('meta[name="description"]')?.getAttribute("content") ?? "Afín";
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, text, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <motion.button
      type="button"
      onClick={share}
      aria-label={copied ? "Enlace copiado" : "Compartir Afín"}
      title={copied ? "Enlace copiado" : "Compartir Afín"}
      whileTap={reduceMotion ? undefined : { scale: 0.88 }}
      className="fixed bottom-5 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-gold/40 bg-brand-navy/90 text-brand-cream shadow-[var(--shadow-elevated)] backdrop-blur-xl md:hidden"
    >
      {copied ? <Check className="h-5 w-5" /> : <Share2 className="h-5 w-5" />}
    </motion.button>
  );
};

export default ShareAfin;
