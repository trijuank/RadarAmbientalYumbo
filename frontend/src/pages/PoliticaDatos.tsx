import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { siteConfig } from '../config/site';

export function PoliticaDatos() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-river-700 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Volver al inicio
      </Link>

      <h1 className="mt-4 text-3xl font-bold text-slate-900">
        Política de tratamiento de datos personales
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        Versión {siteConfig.politicaVersion} · Ley 1581 de 2012 (Colombia)
      </p>

      <div className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-sm sm:p-8">
        <section>
          <h2 className="text-base font-semibold text-slate-900">1. Responsable del tratamiento</h2>
          <p className="mt-2">
            {siteConfig.contact.organization}, ubicada en {siteConfig.contact.address}.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-slate-900">2. Finalidad</h2>
          <p className="mt-2">
            Los datos personales suministrados en el formulario de reporte (nombre, celular, correo
            electrónico, documento de identidad y ubicación del hecho) se utilizan únicamente para
            registrar, gestionar y dar seguimiento a la alerta ambiental reportada, así como para
            enviar la confirmación con el número de radicado.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-slate-900">3. Derechos del titular</h2>
          <p className="mt-2">
            Como titular de los datos puedes conocer, actualizar, rectificar y solicitar la
            supresión de tu información personal, o revocar la autorización otorgada, de acuerdo
            con lo establecido en la Ley 1581 de 2012.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-slate-900">
            4. Canal de consultas y reclamos (Habeas Data)
          </h2>
          <p className="mt-2">
            Para ejercer tus derechos o presentar consultas y reclamos sobre el tratamiento de tus
            datos personales, escríbenos a{' '}
            <a
              href={`mailto:${siteConfig.contact.habeasDataEmail}`}
              className="font-semibold text-river-700 underline underline-offset-2"
            >
              {siteConfig.contact.habeasDataEmail}
            </a>
            .
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-slate-900">5. Vigencia y retención</h2>
          <p className="mt-2">
            Los reportes se conservan mientras dure la iniciativa. Las solicitudes de consulta o
            supresión se atienden de forma manual a través del correo de contacto indicado arriba.
          </p>
        </section>
      </div>
    </article>
  );
}

