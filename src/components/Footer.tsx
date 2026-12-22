import AfinLogo from "@/components/AfinLogo";

const Footer = () => {
  return (
    <footer className="afin-tono-noche border-t border-border py-12">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-6 md:flex-row">
        <AfinLogo className="text-2xl" />
        <div className="flex items-center gap-6 font-body text-sm text-muted-foreground">
          <a href="/privacidad" className="transition-colors hover:text-foreground">Privacidad</a>
          <a href="/terminos" className="transition-colors hover:text-foreground">Términos</a>
          <a href="/aviso-legal" className="transition-colors hover:text-foreground">Aviso Legal</a>
        </div>
        <p className="font-body text-sm text-muted-foreground">
          © 2026 Afín. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
