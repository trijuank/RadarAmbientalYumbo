import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Loader2, Lock } from 'lucide-react';
import { adminLogin, ApiError } from '../lib/api';
import { getAdminToken, setAdminSession } from '../lib/adminAuth';

const loginSchema = z.object({
  email: z
    .string({ required_error: 'El correo electrónico es obligatorio' })
    .trim()
    .email('Ingresa un correo electrónico válido')
    .transform((val) => val.toLowerCase()),
  password: z
    .string({ required_error: 'La contraseña es obligatoria' })
    .min(1, 'La contraseña es obligatoria'),
});

type LoginFormValues = z.input<typeof loginSchema>;

interface LocationState {
  from?: string;
  expired?: boolean;
}

export function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? null;
  const [serverError, setServerError] = useState<string | null>(
    state?.expired ? 'Tu sesión ha expirado. Inicia sesión nuevamente.' : null
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  if (getAdminToken()) {
    return <Navigate to="/admin/reportes" replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const result = await adminLogin(values.email.trim().toLowerCase(), values.password);
      setAdminSession(result.token, result.admin.email);
      const target =
        state?.from && state.from.startsWith('/admin/') && state.from !== '/admin/login'
          ? state.from
          : '/admin/reportes';
      navigate(target, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setServerError('Correo o contraseña inválidos. Verifica tus credenciales.');
        } else if (err.status === 429) {
          setServerError(
            'Demasiados intentos de inicio de sesión. Espera unos minutos e intenta de nuevo.'
          );
        } else if (err.status === 0) {
          setServerError(err.message);
        } else if (err.status >= 500) {
          setServerError(
            'El servidor presentó un error al iniciar sesión. Intenta nuevamente en unos momentos.'
          );
        } else {
          setServerError(err.message);
        }
      } else {
        setServerError('Ocurrió un error inesperado al iniciar sesión. Intenta de nuevo.');
      }
    }
  };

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
          Ingresa con tus credenciales para consultar y gestionar los reportes ciudadanos.
        </p>

        {serverError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              Correo electrónico
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
              placeholder="admin@ejemplo.com"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register('password')}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
              placeholder="••••••••"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-800 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Ingresando...
              </>
            ) : (
              'Iniciar sesión'
            )}
          </button>
        </form>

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
