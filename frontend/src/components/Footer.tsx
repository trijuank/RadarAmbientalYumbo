import { Link } from 'react-router-dom';
import { siteConfig } from '../config/site';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2 md:items-start">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-4">
              <img
                src={siteConfig.logos.principal.src}
                alt={siteConfig.logos.principal.alt}
                className="h-9 w-auto"
              />
              <img
                src={siteConfig.logos.aliado.src}
                alt={siteConfig.logos.aliado.alt}
                className="h-8 w-auto"
              />
            </div>
            <p className="max-w-md text-sm text-slate-600">{siteConfig.tagline}</p>
          </div>

          <div className="space-y-1.5 text-sm text-slate-600 md:text-right">
            <p className="font-semibold text-slate-800">{siteConfig.contact.organization}</p>
            <p>{siteConfig.contact.address}</p>
            <p>
              Correo:{' '}
              <a
                href={`mailto:${siteConfig.contact.email}`}
                className="font-medium text-river-700 underline-offset-2 hover:underline"
              >
                {siteConfig.contact.email}
              </a>
            </p>
            <p>Teléfono: {siteConfig.contact.phone}</p>
            <p className="text-xs text-slate-500">{siteConfig.contact.schedule}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {currentYear} {siteConfig.name}. Todos los derechos reservados.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/politica-datos"
              className="font-medium text-slate-600 underline-offset-2 hover:text-brand-700 hover:underline"
            >
              Política de tratamiento de datos
            </Link>
            <Link
              to="/admin/login"
              className="text-slate-400 underline-offset-2 transition-colors hover:text-slate-600 hover:underline"
            >
              Administración
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

