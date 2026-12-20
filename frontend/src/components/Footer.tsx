import { Link } from 'react-router-dom';
import { siteConfig } from '../config/site';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-white/20 bg-[#1b4a38] text-white">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2 md:items-start">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-4">
              <img
                src={siteConfig.logos.principal.src}
                alt={siteConfig.logos.principal.alt}
                width={160}
                height={44}
                className="h-10 w-auto rounded bg-white/95 px-1.5 py-0.5 object-contain"
              />
              <img
                src={siteConfig.logos.aliado.src}
                alt={siteConfig.logos.aliado.alt}
                width={120}
                height={36}
                className="h-9 w-auto rounded bg-white/95 px-1.5 py-0.5 object-contain"
              />
            </div>
            <p className="max-w-md text-sm text-emerald-50">{siteConfig.tagline}</p>
          </div>

          <div className="space-y-1.5 text-sm text-emerald-50 md:text-right">
            <p className="font-semibold text-white">{siteConfig.contact.organization}</p>
            <p>{siteConfig.contact.address}</p>
            <p>
              Correo:{' '}
              <a
                href={`mailto:${siteConfig.contact.email}`}
                className="font-medium text-white underline underline-offset-2 hover:text-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded"
              >
                {siteConfig.contact.email}
              </a>
            </p>
            <p>Teléfono: {siteConfig.contact.phone}</p>
            <p className="text-xs text-emerald-100">{siteConfig.contact.schedule}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-white/25 pt-4 text-xs text-emerald-50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {currentYear} {siteConfig.name}. Todos los derechos reservados.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/politica-datos"
              className="rounded font-medium text-white underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Política de tratamiento de datos
            </Link>
            <Link
              to="/admin/login"
              className="rounded text-emerald-100 underline-offset-2 transition-colors hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Administración
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

