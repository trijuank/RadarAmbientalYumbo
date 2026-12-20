import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';

export function AdminLogin() {
  return (
    <section className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-river-100 text-river-700">
          <Lock className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-center text-2xl font-bold text-slate-900">
          Acceso administrativo
        </h1>
        <p className="mt-2 text-center text-sm text-slate-600">
          El panel completo de administración se implementará en la siguiente fase.
        </p>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="text-sm font-semibold text-river-700 underline-offset-2 hover:underline"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    </section>
  );
}

