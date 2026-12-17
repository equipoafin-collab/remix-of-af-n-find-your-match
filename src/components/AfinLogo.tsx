import logo from "@/assets/afin-anillos.svg";

type AfinLogoProps = {
  className?: string;
  symbolClassName?: string;
  wordClassName?: string;
};

const AfinLogo = ({ className = "", symbolClassName = "", wordClassName = "" }: AfinLogoProps) => (
  <span className={`inline-flex items-center gap-[0.22em] text-primary ${className}`}>
    <img
      src={logo}
      alt=""
      aria-hidden="true"
      className={`h-[1.25em] w-[1.25em] shrink-0 object-contain ${symbolClassName}`}
    />
    <span className={`font-display leading-none tracking-tight ${wordClassName}`}>Afín</span>
  </span>
);

export default AfinLogo;
