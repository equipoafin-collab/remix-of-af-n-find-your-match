import logo from "@/assets/afin-logo-conexion.asset.json";

const AfinLogo = ({ className = "" }: { className?: string }) => (
  <span className={`inline-flex items-center gap-2.5 text-primary ${className}`}>
    <img src={logo.url} alt="" className="h-[1.25em] w-[1.4em] object-contain" />
    <span className="font-display tracking-tight">Afín</span>
  </span>
);

export default AfinLogo;