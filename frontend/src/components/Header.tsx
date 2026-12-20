import { Link, NavLink } from 'react-router-dom';
import { siteConfig } from '../config/site';

export function Header() {
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-river-600 ${
      isActive
        ? 'bg-brand-100 text-brand-800'
        : 'text-slate-700 hover:bg-slate-100 hover:text-brand-800'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-river-600"
          aria-label={`Ir al inicio de ${siteConfig.name}`}
        >
          <img
            src={siteConfig.logos.principal.src}
            alt={siteConfig.logos.principal.alt}
            className="h-9 w-auto sm:h-10"
          />
          <img
            src={siteConfig.logos.aliado.src}
            alt={siteConfig.logos.aliado.alt}
            className="hidden h-8 w-auto sm:block"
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

