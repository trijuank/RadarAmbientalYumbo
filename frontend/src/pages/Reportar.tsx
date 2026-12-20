import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import {
  DURACIONES,
  DURACION_LABELS,
  TIPOS_ALERTA,
  TIPOS_DOCUMENTO,
  TIPO_ALERTA_LABELS,
  TIPO_DOCUMENTO_LABELS,
  reportSchema,
  type ReportFormValues,
  type ReportSubmitPayload,
} from '../lib/schemas';
import { ApiError, createReport } from '../lib/api';
import { BARRIOS_YUMBO } from '../config/barrios';
import { TurnstileWidget } from '../components/TurnstileWidget';

const TURNSTILE_SITE_KEY =
  import.meta.env.VITE_TURNSTILE_SITE_KEY || '1x00000000000000000000AA';

const REDIRECT_SECONDS = 5;

const inputBaseClass =
  'mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-river-600 focus:outline-none focus:ring-2 focus:ring-river-600/20 disabled:bg-slate-100';

const inputErrorClass =
  'border-red-500 focus:border-red-600 focus:ring-red-600/20';

export function Reportar() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);
  const [turnstileResetSignal, setTurnstileResetSignal] = useState(0);
  const [detalleFecha, setDetalleFecha] = useState('');
  const [detalleHora, setDetalleHora] = useState('');

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const nowTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ReportFormValues, unknown, ReportSubmitPayload>({
    resolver: zodResolver(reportSchema),
    mode: 'onBlur',
    defaultValues: {
      nombre: '',
      celular: '',
      correo: '',
      tipoDocumento: 'CC',
      numeroDocumento: '',
      tipoAlerta: 'QUEMA',
      descripcion: '',
      direccion: '',
      barrio: '',
      duracion: 'HOY',
      duracionDetalle: '',
      consentimiento: false,
      turnstileToken: '',
      website: '',
    },
  });

  const descripcionValue = watch('descripcion') || '';

  useEffect(() => {
    if (!createdCode) return;

    if (secondsLeft <= 0) {
      navigate('/', { replace: true });
      return;
    }

    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [createdCode, secondsLeft, navigate]);

  const syncDuracionDetalle = (fecha: string, hora: string) => {
    const parts: string[] = [];
    if (fecha) parts.push(`Fecha: ${fecha}`);
    if (hora) parts.push(`Hora: ${hora}`);
    setValue('duracionDetalle', parts.join(' - '), { shouldValidate: true });
  };

  const resetTurnstile = () => {
    setValue('turnstileToken', '', { shouldValidate: false });
    setTurnstileResetSignal((prev) => prev + 1);
  };

  const onSubmit = async (data: ReportSubmitPayload) => {
    setServerError(null);
    try {
      const response = await createReport(data);
      setCreatedCode(response.code);
      setSecondsLeft(REDIRECT_SECONDS);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.details && err.details.length > 0) {
          err.details.forEach((detail) => {
            setError(detail.field as keyof ReportFormValues, {
              type: 'server',
              message: detail.message,
            });
          });
        }
        setServerError(err.message);
      } else {
        setServerError('Ocurrió un error inesperado al enviar el reporte. Intenta nuevamente.');
      }
      resetTurnstile();
    }
  };

  if (createdCode) {
    return (
      <section className="mx-auto max-w-xl px-4 py-12 sm:px-6 sm:py-16">
        <div
          className="rounded-2xl border border-brand-200 bg-white p-6 text-center shadow-sm sm:p-8"
          role="status"
          aria-live="polite"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">¡Reporte enviado con éxito!</h1>
          <p className="mt-2 text-sm text-slate-600">
            Gracias por contribuir al cuidado ambiental de Yumbo. Tu número de radicado es:
          </p>
          <p className="mt-4 inline-block rounded-xl border border-brand-200 bg-brand-50 px-5 py-3 font-mono text-2xl font-bold tracking-wide text-brand-800">
            {createdCode}
          </p>
          <p className="mt-4 text-sm text-slate-600">
            Serás redirigido al inicio en <span className="font-semibold">{secondsLeft}</span>{' '}
            {secondsLeft === 1 ? 'segundo' : 'segundos'}.
          </p>
          <div className="mt-6">
            <button
              type="button"
              onClick={() => navigate('/', { replace: true })}
              className="inline-flex items-center justify-center rounded-xl bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-river-600"
            >
              Ir al inicio ahora
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Reportar alerta ambiental
        </h1>
        <p className="mt-2 text-sm text-slate-600 sm:text-base">
          Completa el formulario con los datos de la situación. Los campos marcados con{' '}
          <span className="font-semibold text-red-600">*</span> son obligatorios.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
      >
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            <p>{serverError}</p>
          </div>
        )}

        {/* Honeypot oculto para bots */}
        <div
          aria-hidden="true"
          className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden"
        >
          <label htmlFor="website">Sitio web</label>
          <input
            id="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            {...register('website')}
          />
        </div>

        {/* Datos de contacto */}
        <fieldset className="space-y-4">
          <legend className="text-base font-semibold text-slate-900">
            Datos de quien reporta
          </legend>

          <div>
            <label htmlFor="nombre" className="block text-sm font-medium text-slate-800">
              Nombre completo <span className="text-red-600">*</span>
            </label>
            <input
              id="nombre"
              type="text"
              autoComplete="name"
              placeholder="Ej. María José Peña"
              aria-invalid={Boolean(errors.nombre)}
              aria-describedby={errors.nombre ? 'nombre-error' : undefined}
              className={`${inputBaseClass} ${errors.nombre ? inputErrorClass : ''}`}
              {...register('nombre')}
            />
            {errors.nombre && (
              <p id="nombre-error" className="mt-1 text-xs font-medium text-red-600">
                {errors.nombre.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="celular" className="block text-sm font-medium text-slate-800">
                Celular (WhatsApp) <span className="text-red-600">*</span>
              </label>
              <input
                id="celular"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="Ej. 3001234567"
                aria-invalid={Boolean(errors.celular)}
                aria-describedby={errors.celular ? 'celular-error' : undefined}
                className={`${inputBaseClass} ${errors.celular ? inputErrorClass : ''}`}
                {...register('celular')}
              />
              {errors.celular && (
                <p id="celular-error" className="mt-1 text-xs font-medium text-red-600">
                  {errors.celular.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="correo" className="block text-sm font-medium text-slate-800">
                Correo electrónico <span className="text-red-600">*</span>
              </label>
              <input
                id="correo"
                type="email"
                autoComplete="email"
                placeholder="Ej. nombre@correo.com"
                aria-invalid={Boolean(errors.correo)}
                aria-describedby={errors.correo ? 'correo-error' : undefined}
                className={`${inputBaseClass} ${errors.correo ? inputErrorClass : ''}`}
                {...register('correo')}
              />
              {errors.correo && (
                <p id="correo-error" className="mt-1 text-xs font-medium text-red-600">
                  {errors.correo.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tipoDocumento" className="block text-sm font-medium text-slate-800">
                Tipo de documento <span className="text-red-600">*</span>
              </label>
              <select
                id="tipoDocumento"
                aria-invalid={Boolean(errors.tipoDocumento)}
                aria-describedby={errors.tipoDocumento ? 'tipoDocumento-error' : undefined}
                className={`${inputBaseClass} ${errors.tipoDocumento ? inputErrorClass : ''}`}
                {...register('tipoDocumento')}
              >
                {TIPOS_DOCUMENTO.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {TIPO_DOCUMENTO_LABELS[tipo]}
                  </option>
                ))}
              </select>
              {errors.tipoDocumento && (
                <p id="tipoDocumento-error" className="mt-1 text-xs font-medium text-red-600">
                  {errors.tipoDocumento.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="numeroDocumento" className="block text-sm font-medium text-slate-800">
                Número de documento <span className="text-red-600">*</span>
              </label>
              <input
                id="numeroDocumento"
                type="text"
                placeholder="Ej. 1144098765"
                aria-invalid={Boolean(errors.numeroDocumento)}
                aria-describedby={errors.numeroDocumento ? 'numeroDocumento-error' : undefined}
                className={`${inputBaseClass} ${errors.numeroDocumento ? inputErrorClass : ''}`}
                {...register('numeroDocumento')}
              />
              {errors.numeroDocumento && (
                <p id="numeroDocumento-error" className="mt-1 text-xs font-medium text-red-600">
                  {errors.numeroDocumento.message}
                </p>
              )}
            </div>
          </div>
        </fieldset>

        <hr className="border-slate-200" />

        {/* Detalles de la alerta */}
        <fieldset className="space-y-4">
          <legend className="text-base font-semibold text-slate-900">
            Detalles de la alerta ambiental
          </legend>

          <div>
            <label htmlFor="tipoAlerta" className="block text-sm font-medium text-slate-800">
              Tipo de alerta <span className="text-red-600">*</span>
            </label>
            <select
              id="tipoAlerta"
              aria-invalid={Boolean(errors.tipoAlerta)}
              aria-describedby={errors.tipoAlerta ? 'tipoAlerta-error' : undefined}
              className={`${inputBaseClass} ${errors.tipoAlerta ? inputErrorClass : ''}`}
              {...register('tipoAlerta')}
            >
              {TIPOS_ALERTA.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {TIPO_ALERTA_LABELS[tipo]}
                </option>
              ))}
            </select>
            {errors.tipoAlerta && (
              <p id="tipoAlerta-error" className="mt-1 text-xs font-medium text-red-600">
                {errors.tipoAlerta.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="descripcion" className="block text-sm font-medium text-slate-800">
              ¿Qué está pasando? <span className="text-red-600">*</span>
            </label>
            <textarea
              id="descripcion"
              rows={4}
              placeholder="Describe la situación con el mayor detalle posible (mínimo 20 caracteres)."
              aria-invalid={Boolean(errors.descripcion)}
              aria-describedby={errors.descripcion ? 'descripcion-error' : 'descripcion-hint'}
              className={`${inputBaseClass} ${errors.descripcion ? inputErrorClass : ''}`}
              {...register('descripcion')}
            />
            <div className="mt-1 flex items-center justify-between gap-2">
              {errors.descripcion ? (
                <p id="descripcion-error" className="text-xs font-medium text-red-600">
                  {errors.descripcion.message}
                </p>
              ) : (
                <p id="descripcion-hint" className="text-xs text-slate-500">
                  Entre 20 y 1000 caracteres.
                </p>
              )}
              <span className="text-xs text-slate-500">{descripcionValue.length}/1000</span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="direccion" className="block text-sm font-medium text-slate-800">
                Dirección o punto de referencia <span className="text-red-600">*</span>
              </label>
              <input
                id="direccion"
                type="text"
                placeholder="Ej. Calle 15 # 4-23"
                aria-invalid={Boolean(errors.direccion)}
                aria-describedby={errors.direccion ? 'direccion-error' : undefined}
                className={`${inputBaseClass} ${errors.direccion ? inputErrorClass : ''}`}
                {...register('direccion')}
              />
              {errors.direccion && (
                <p id="direccion-error" className="mt-1 text-xs font-medium text-red-600">
                  {errors.direccion.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="barrio" className="block text-sm font-medium text-slate-800">
                Barrio o sector <span className="text-red-600">*</span>
              </label>
              <select
                id="barrio"
                aria-invalid={Boolean(errors.barrio)}
                aria-describedby={errors.barrio ? 'barrio-error' : undefined}
                className={`${inputBaseClass} ${errors.barrio ? inputErrorClass : ''}`}
                {...register('barrio')}
              >
                <option value="">Selecciona un barrio o sector</option>
                {BARRIOS_YUMBO.map((barrio) => (
                  <option key={barrio} value={barrio}>
                    {barrio}
                  </option>
                ))}
              </select>
              {errors.barrio && (
                <p id="barrio-error" className="mt-1 text-xs font-medium text-red-600">
                  {errors.barrio.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="duracion" className="block text-sm font-medium text-slate-800">
                ¿Desde hace cuánto ocurre? <span className="text-red-600">*</span>
              </label>
              <select
                id="duracion"
                aria-invalid={Boolean(errors.duracion)}
                aria-describedby={errors.duracion ? 'duracion-error' : undefined}
                className={`${inputBaseClass} ${errors.duracion ? inputErrorClass : ''}`}
                {...register('duracion')}
              >
                {DURACIONES.map((dur) => (
                  <option key={dur} value={dur}>
                    {DURACION_LABELS[dur]}
                  </option>
                ))}
              </select>
              {errors.duracion && (
                <p id="duracion-error" className="mt-1 text-xs font-medium text-red-600">
                  {errors.duracion.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="duracionFecha" className="block text-sm font-medium text-slate-800">
                Fecha y hora aproximada{' '}
                <span className="text-xs font-normal text-slate-500">(opcional)</span>
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <input
                  id="duracionFecha"
                  type="date"
                  max={todayStr}
                  value={detalleFecha}
                  onChange={(e) => {
                    const nextFecha = e.target.value;
                    setDetalleFecha(nextFecha);
                    syncDuracionDetalle(nextFecha, detalleHora);
                  }}
                  aria-label="Fecha aproximada del incidente"
                  aria-invalid={Boolean(errors.duracionDetalle)}
                  aria-describedby={errors.duracionDetalle ? 'duracionDetalle-error' : undefined}
                  className={`block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:border-river-600 focus:outline-none focus:ring-2 focus:ring-river-600/20 disabled:bg-slate-100 ${
                    errors.duracionDetalle ? inputErrorClass : ''
                  }`}
                />
                <input
                  id="duracionHora"
                  type="time"
                  max={detalleFecha === todayStr ? nowTimeStr : undefined}
                  value={detalleHora}
                  onChange={(e) => {
                    const nextHora = e.target.value;
                    setDetalleHora(nextHora);
                    syncDuracionDetalle(detalleFecha, nextHora);
                  }}
                  aria-label="Hora aproximada del incidente"
                  aria-invalid={Boolean(errors.duracionDetalle)}
                  aria-describedby={errors.duracionDetalle ? 'duracionDetalle-error' : undefined}
                  className={`block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:border-river-600 focus:outline-none focus:ring-2 focus:ring-river-600/20 disabled:bg-slate-100 ${
                    errors.duracionDetalle ? inputErrorClass : ''
                  }`}
                />
              </div>
              {errors.duracionDetalle && (
                <p id="duracionDetalle-error" className="mt-1 text-xs font-medium text-red-600">
                  {errors.duracionDetalle.message}
                </p>
              )}
            </div>
          </div>
        </fieldset>

        <hr className="border-slate-200" />

        {/* Consentimiento */}
        <div>
          <label className="flex items-start gap-3 text-sm text-slate-700">
            <input
              id="consentimiento"
              type="checkbox"
              aria-invalid={Boolean(errors.consentimiento)}
              aria-describedby={errors.consentimiento ? 'consentimiento-error' : undefined}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-river-600"
              {...register('consentimiento')}
            />
            <span>
              Autorizo el tratamiento de mis datos personales de acuerdo con la{' '}
              <Link
                to="/politica-datos"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-river-700 underline underline-offset-2 hover:text-river-600"
              >
                política de tratamiento de datos
              </Link>{' '}
              (Ley 1581 de 2012). <span className="text-red-600">*</span>
            </span>
          </label>
          {errors.consentimiento && (
            <p id="consentimiento-error" className="mt-1 text-xs font-medium text-red-600">
              {errors.consentimiento.message}
            </p>
          )}
        </div>

        {/* Turnstile */}
        <div>
          <TurnstileWidget
            siteKey={TURNSTILE_SITE_KEY}
            resetSignal={turnstileResetSignal}
            onVerify={(token) => {
              setValue('turnstileToken', token, { shouldValidate: true });
            }}
            onExpire={() => {
              setValue('turnstileToken', '', { shouldValidate: true });
            }}
            onError={() => {
              setValue('turnstileToken', '', { shouldValidate: true });
            }}
          />
          {errors.turnstileToken && (
            <p className="mt-1 text-xs font-medium text-red-600">
              {errors.turnstileToken.message}
            </p>
          )}
        </div>

        {/* Enviar */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-river-600 sm:w-auto"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                Enviando reporte...
              </>
            ) : (
              'Enviar reporte'
            )}
          </button>
        </div>
      </form>
    </section>
  );
}

