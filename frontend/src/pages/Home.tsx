import { Link } from 'react-router-dom';
import { ArrowRight, Leaf, ShieldCheck, Droplets } from 'lucide-react';
import { siteConfig } from '../config/site';

export function Home() {
  const { home } = siteConfig;
  const isPlaceholderVideo = home.videoUrl.includes('ID_DEL_VIDEO');

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-b from-brand-50 via-river-50/50 to-slate-50 py-10 sm:py-14">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-800">
              <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
              {home.badge}
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              {home.title}
            </h1>
            <p className="mt-4 text-base text-slate-600 sm:text-lg">{home.subtitle}</p>
            <div className="mt-7 flex justify-center">
              <Link
                to="/reportar"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-river-600"
              >
                {home.ctaLabel}
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Video 16:9 responsive */}
          <div className="mx-auto mt-10 max-w-3xl">
            <h2 className="mb-3 text-center text-sm font-semibold uppercase tracking-wide text-slate-600">
              {home.videoTitle}
            </h2>
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-md">
              <iframe
                src={home.videoUrl}
                title={home.videoTitle}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
            {isPlaceholderVideo && (
              <p className="mt-2 text-center text-xs text-slate-500">{home.videoNote}</p>
            )}
          </div>
        </div>
      </section>

      {/* Texto explicativo */}
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid gap-8 md:grid-cols-5 md:items-start">
          <div className="space-y-4 md:col-span-3">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              {home.explanationTitle}
            </h2>
            {home.explanationParagraphs.map((paragraph, idx) => (
              <p key={idx} className="leading-relaxed text-slate-700">
                {paragraph}
              </p>
            ))}
            <div className="pt-2">
              <Link
                to="/reportar"
                className="inline-flex items-center gap-2 rounded-xl bg-river-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-river-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-river-600"
              >
                {home.ctaLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="grid gap-4 md:col-span-2">
            <div className="rounded-xl border border-brand-100 bg-white p-5 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="rounded-lg bg-brand-100 p-2 text-brand-700">
                  <Droplets className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-semibold text-slate-900">Aire, agua y entorno</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Quemas, vertimientos, olores, ruido, residuos y tala no autorizada en Yumbo.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-river-100 bg-white p-5 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="rounded-lg bg-river-100 p-2 text-river-700">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-semibold text-slate-900">Radicado y seguimiento</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Al enviar tu alerta recibes un código único y tus datos se tratan bajo la Ley
                    1581 de 2012.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

