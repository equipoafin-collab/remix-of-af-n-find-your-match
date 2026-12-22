import logoSvg from "@/assets/afin-logo-manuscrito.svg?raw";

type AfinLogoProps = {
  className?: string;
};

/** Palabra «Afín» manuscrita. El tamaño sigue al font-size del contenedor. */
const AfinLogo = ({ className = "" }: AfinLogoProps) => (
  <span
    role="img"
    aria-label="Afín"
    className={`afin-logo-symbol block aspect-[2038/933] h-[1.3em] shrink-0 text-brand-navy transition-opacity duration-200 ${className}`}
    dangerouslySetInnerHTML={{ __html: logoSvg }}
  />
);

export default AfinLogo;
