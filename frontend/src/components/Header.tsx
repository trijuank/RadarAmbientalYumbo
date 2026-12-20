import { Link, NavLink } from 'react-router-dom';
import { siteConfig } from '../config/site';

export function Header() {
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${isActive
      ? 'bg-white text-[#236A4C]'
      : 'text-white hover:bg-white/15 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-white/20 bg-[#1b4a38] text-white shadow-sm">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          aria-label={`Ir al inicio de ${siteConfig.name}`}
        >
          <img
            src={siteConfig.logos.principal.src}
            alt={siteConfig.logos.principal.alt}
            width={160}
            height={44}
            className="h-10 w-auto rounded bg-white/95 px-1.5 py-0.5 object-contain sm:h-11"
          />
          <img
            src={siteConfig.logos.aliado.src}
            alt={siteConfig.logos.aliado.alt}
            width={120}
            height={36}
            className="hidden h-9 w-auto rounded bg-white/95 px-1.5 py-0.5 object-contain sm:block"
          />
        </Link>

        <nav aria-label="Navegación principal" className="flex items-center gap-1 sm:gap-2">
          <NavLink to="/" end className={navLinkClass}>
            Inicio
          </NavLink>
          <NavLink to="/reportar" className={navLinkClass}>
            Reportar
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

