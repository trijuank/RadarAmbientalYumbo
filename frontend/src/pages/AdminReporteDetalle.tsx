import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  LogOut,
  Mail,
  Save,
} from 'lucide-react';
import {
  AdminReport,
  ApiError,
  ESTADO_CORREO_LABELS,
  ESTADO_REPORTE_LABELS,
  EstadoCorreo,
  ESTADOS_REPORTE,
  EstadoReporte,
  getAdminReportById,
  updateAdminReportStatus,
} from '../lib/api';
import { clearAdminSession, formatBogotaDateTime } from '../lib/adminAuth';
import {
  DURACION_LABELS,
  TIPO_ALERTA_LABELS,
  TIPO_DOCUMENTO_LABELS,
} from '../lib/schemas';

const ESTADO_BADGE_CLASSES: Record<EstadoReporte, string> = {
  NUEVO: 'bg-river-100 text-river-800 border-river-200',
  EN_REVISION: 'bg-amber-100 text-amber-800 border-amber-200',
  ATENDIDO: 'bg-brand-100 text-brand-800 border-brand-200',
};

const CORREO_BADGE_CLASSES: Record<EstadoCorreo, string> = {
  ENVIADO: 'bg-brand-100 text-brand-800 border-brand-200',
  FALLIDO: 'bg-red-100 text-red-800 border-red-200',
  PENDIENTE: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function AdminReporteDetalle() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [report, setReport] = useState<AdminReport | null>(null);
  const [selectedEstado, setSelectedEstado] = useState<EstadoReporte>('NUEVO');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!id) {
      setError('ID de reporte inválido.');
      setIsLoading(false);
      return;
    }

    let active = true;
    setIsLoading(true);
    setError(null);

    getAdminReportById(id)
      .then((data) => {
        if (!active) return;
        setReport(data);
        setSelectedEstado(data.estado);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          return;
        }
        if (err instanceof ApiError && err.status === 404) {
          setError('No encontramos el reporte solicitado.');
        } else {
          setError(
            err instanceof Error
              ? err.message
              : 'Ocurrió un error al cargar el detalle del reporte.'
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleSaveStatus = async () => {
    if (!report) return;
    setSaveMessage(null);
    setIsSaving(true);
    try {
      const updated = await updateAdminReportStatus(report.id, selectedEstado);
      setReport(updated);
      setSelectedEstado(updated.estado);
      setSaveMessage({
        type: 'success',
        text: `Estado actualizado correctamente a "${ESTADO_REPORTE_LABELS[updated.estado]}".`,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return;
      }
      setSaveMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'No fue posible actualizar el estado del reporte.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    clearAdminSession();
    navigate('/admin/login', { replace: true });
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/reportes"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-river-700 underline-offset-2 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a reportes
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Cerrar sesión
        </button>
      </div>

      {isLoading ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16 text-slate-600 shadow-sm">
          <Loader2 className="h-8 w-8 animate-spin text-brand-700" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium">Cargando detalle del reporte...</p>
        </div>
      ) : error || !report ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
          <div>
            <p className="font-semibold">No se pudo mostrar el reporte</p>
            <p className="mt-1">{error ?? 'Reporte no disponible.'}</p>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {/* Encabezado y cambio de estado */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Radicado
                </p>
                <h1 className="mt-0.5 font-mono text-2xl font-bold text-slate-900">
                  {report.code}
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Registrado el {formatBogotaDateTime(report.createdAt)} (hora Colombia)
                </p>
              </div>
              <span
                className={`inline-flex w-fit items-center rounded-full border px-3 py-1 text-xs font-semibold ${ESTADO_BADGE_CLASSES[report.estado]}`}
              >
                {ESTADO_REPORTE_LABELS[report.estado] ?? report.estado}
              </span>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-5">
              <label
                htmlFor="estado-reporte"
                className="block text-sm font-semibold text-slate-800"
              >
                Actualizar estado del reporte
              </label>
              <div className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <select
                  id="estado-reporte"
                  value={selectedEstado}
                  onChange={(e) => {
                    setSelectedEstado(e.target.value as EstadoReporte);
                    setSaveMessage(null);
                  }}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20 sm:max-w-xs"
                >
                  {ESTADOS_REPORTE.map((estado) => (
                    <option key={estado} value={estado}>
                      {ESTADO_REPORTE_LABELS[estado]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleSaveStatus}
                  disabled={isSaving || selectedEstado === report.estado}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-800 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  Guardar estado
                </button>
              </div>

              {saveMessage && (
                <div
                  role={saveMessage.type === 'error' ? 'alert' : 'status'}
                  className={`mt-3 flex items-start gap-2 rounded-lg border p-3 text-sm ${
                    saveMessage.type === 'success'
                      ? 'border-brand-200 bg-brand-50 text-brand-800'
                      : 'border-red-200 bg-red-50 text-red-800'
                  }`}
                >
                  {saveMessage.type === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{saveMessage.text}</span>
                </div>
              )}
            </div>
          </div>

          {/* Estado de notificaciones por correo */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Mail className="h-4 w-4 text-river-700" aria-hidden="true" />
              Estado de los correos
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-4 py-3">
                <span className="text-sm font-medium text-slate-700">Correo al equipo</span>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${CORREO_BADGE_CLASSES[report.correoAdminEstado]}`}
                >
                  {ESTADO_CORREO_LABELS[report.correoAdminEstado] ?? report.correoAdminEstado}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-4 py-3">
                <span className="text-sm font-medium text-slate-700">Correo al ciudadano</span>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${CORREO_BADGE_CLASSES[report.correoUsuarioEstado]}`}
                >
                  {ESTADO_CORREO_LABELS[report.correoUsuarioEstado] ?? report.correoUsuarioEstado}
                </span>
              </div>
            </div>
          </div>

          {/* Datos de la alerta */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-bold text-slate-900">Información de la alerta</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-medium text-slate-500">Tipo de alerta</dt>
                <dd className="mt-0.5 text-slate-900">
                  {TIPO_ALERTA_LABELS[report.tipoAlerta] ?? report.tipoAlerta}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Barrio</dt>
                <dd className="mt-0.5 text-slate-900">{report.barrio}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Dirección</dt>
                <dd className="mt-0.5 text-slate-900">{report.direccion}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Duración</dt>
                <dd className="mt-0.5 text-slate-900">
                  {DURACION_LABELS[report.duracion] ?? report.duracion}
                </dd>
              </div>
              {report.duracionDetalle && (
                <div className="sm:col-span-2">
                  <dt className="font-medium text-slate-500">Detalle de tiempo</dt>
                  <dd className="mt-0.5 text-slate-900">{report.duracionDetalle}</dd>
                </div>
              )}
              <div className="sm:col-span-2">
                <dt className="font-medium text-slate-500">Descripción</dt>
                <dd className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-slate-800">
                  {report.descripcion}
                </dd>
              </div>
            </dl>
          </div>

          {/* Datos del reportante */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-bold text-slate-900">Datos del reportante</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-medium text-slate-500">Nombre completo</dt>
                <dd className="mt-0.5 text-slate-900">{report.nombre}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Documento</dt>
                <dd className="mt-0.5 text-slate-900">
                  {TIPO_DOCUMENTO_LABELS[report.tipoDocumento] ?? report.tipoDocumento} ·{' '}
                  {report.numeroDocumento}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Celular</dt>
                <dd className="mt-0.5 text-slate-900">{report.celular}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Correo electrónico</dt>
                <dd className="mt-0.5 text-slate-900">{report.correo}</dd>
              </div>
            </dl>
          </div>

          {/* Consentimiento */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-bold text-slate-900">
              Consentimiento de tratamiento de datos (Ley 1581 de 2012)
            </h2>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-medium text-slate-500">Autorización</dt>
                <dd className="mt-0.5 text-slate-900">
                  {report.consentimiento ? 'Aceptado' : 'No aceptado'}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Versión de la política</dt>
                <dd className="mt-0.5 text-slate-900">{report.politicaVersion}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Fecha de aceptación</dt>
                <dd className="mt-0.5 text-slate-900">
                  {formatBogotaDateTime(report.consentimientoFecha)}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Última actualización</dt>
                <dd className="mt-0.5 text-slate-900">
                  {formatBogotaDateTime(report.updatedAt)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </section>
  );
}

