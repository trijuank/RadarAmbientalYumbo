import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  FilterX,
  Loader2,
  LogOut,
  Search,
} from 'lucide-react';
import {
  AdminReport,
  AdminReportsFilters,
  ApiError,
  ESTADO_REPORTE_LABELS,
  ESTADOS_REPORTE,
  EstadoReporte,
  exportAdminReportsCsv,
  getAdminReports,
} from '../lib/api';
import {
  clearAdminSession,
  formatBogotaDateTime,
  getAdminEmail,
} from '../lib/adminAuth';
import { TIPO_ALERTA_LABELS, TIPOS_ALERTA, TipoAlerta } from '../lib/schemas';
import { BARRIOS_YUMBO } from '../config/barrios';

const PAGE_SIZE = 20;

const ESTADO_BADGE_CLASSES: Record<EstadoReporte, string> = {
  NUEVO: 'bg-river-100 text-river-800 border-river-200',
  EN_REVISION: 'bg-amber-100 text-amber-800 border-amber-200',
  ATENDIDO: 'bg-brand-100 text-brand-800 border-brand-200',
};

function parseFiltersFromParams(searchParams: URLSearchParams): AdminReportsFilters {
  const q = searchParams.get('q')?.trim() || undefined;
  const barrio = searchParams.get('barrio')?.trim() || undefined;
  const rawTipo = searchParams.get('tipoAlerta');
  const tipoAlerta = TIPOS_ALERTA.includes(rawTipo as TipoAlerta)
    ? (rawTipo as TipoAlerta)
    : undefined;
  const rawEstado = searchParams.get('estado');
  const estado = ESTADOS_REPORTE.includes(rawEstado as EstadoReporte)
    ? (rawEstado as EstadoReporte)
    : undefined;
  const desde = searchParams.get('desde') || undefined;
  const hasta = searchParams.get('hasta') || undefined;
  const rawPage = Number(searchParams.get('page') || '1');
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  return { q, barrio, tipoAlerta, estado, desde, hasta, page, pageSize: PAGE_SIZE };
}

export function AdminReportes() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const adminEmail = getAdminEmail();

  const filters = parseFiltersFromParams(searchParams);

  // Estado local del formulario de filtros (sincronizado con la URL al navegar/recargar)
  const [qInput, setQInput] = useState(filters.q ?? '');
  const [barrioInput, setBarrioInput] = useState(filters.barrio ?? '');
  const [tipoAlertaInput, setTipoAlertaInput] = useState(filters.tipoAlerta ?? '');
  const [estadoInput, setEstadoInput] = useState(filters.estado ?? '');
  const [desdeInput, setDesdeInput] = useState(filters.desde ?? '');
  const [hastaInput, setHastaInput] = useState(filters.hasta ?? '');

  const [reports, setReports] = useState<AdminReport[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  // Sincronizar campos del formulario cuando cambian los query params (atrás/adelante/recarga)
  const searchKey = searchParams.toString();
  useEffect(() => {
    const parsed = parseFiltersFromParams(new URLSearchParams(searchKey));
    setQInput(parsed.q ?? '');
    setBarrioInput(parsed.barrio ?? '');
    setTipoAlertaInput(parsed.tipoAlerta ?? '');
    setEstadoInput(parsed.estado ?? '');
    setDesdeInput(parsed.desde ?? '');
    setHastaInput(parsed.hasta ?? '');
  }, [searchKey]);

  // Cargar reportes desde el API cuando cambian los query params
  useEffect(() => {
    let active = true;
    const currentFilters = parseFiltersFromParams(new URLSearchParams(searchKey));

    setIsLoading(true);
    setError(null);

    getAdminReports(currentFilters)
      .then((data) => {
        if (!active) return;
        setReports(data.items);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : 'Ocurrió un error al cargar los reportes.'
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [searchKey]);

  const applyFilters = (e: FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (qInput.trim()) next.set('q', qInput.trim());
    if (barrioInput.trim()) next.set('barrio', barrioInput.trim());
    if (tipoAlertaInput) next.set('tipoAlerta', tipoAlertaInput);
    if (estadoInput) next.set('estado', estadoInput);
    if (desdeInput) next.set('desde', desdeInput);
    if (hastaInput) next.set('hasta', hastaInput);
    next.set('page', '1');
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  const goToPage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(nextPage));
    setSearchParams(next);
  };

  const handleExportCsv = async () => {
    setExportError(null);
    setIsExporting(true);
    try {
      await exportAdminReportsCsv(filters);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return;
      }
      setExportError(
        err instanceof Error
          ? err.message
          : 'No fue posible exportar el archivo CSV.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleLogout = () => {
    clearAdminSession();
    navigate('/admin/login', { replace: true });
  };

  const hasActiveFilters = Boolean(
    filters.q ||
      filters.barrio ||
      filters.tipoAlerta ||
      filters.estado ||
      filters.desde ||
      filters.hasta
  );

  const currentPage = filters.page ?? 1;

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Panel de reportes</h1>
          <p className="mt-1 text-sm text-slate-600">
            {adminEmail ? `Sesión iniciada como ${adminEmail}` : 'Gestión de alertas ambientales'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={isExporting}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            Exportar CSV
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-red-50 hover:border-red-200 hover:text-red-700 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
      </div>

      {exportError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{exportError}</span>
        </div>
      )}

      {/* Filtros */}
      <form
        onSubmit={applyFilters}
        className="mt-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="filtro-q" className="block text-xs font-semibold text-slate-700">
              Buscar
            </label>
            <div className="relative mt-1">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="filtro-q"
                type="text"
                value={qInput}
                onChange={(e) => setQInput(e.target.value)}
                placeholder="Radicado, nombre, documento, correo..."
                className="block w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filtro-barrio" className="block text-xs font-semibold text-slate-700">
              Barrio
            </label>
            <select
              id="filtro-barrio"
              value={barrioInput}
              onChange={(e) => setBarrioInput(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            >
              <option value="">Todos</option>
              {barrioInput && !(BARRIOS_YUMBO as readonly string[]).includes(barrioInput) && (
                <option value={barrioInput}>{barrioInput}</option>
              )}
              {BARRIOS_YUMBO.map((barrio) => (
                <option key={barrio} value={barrio}>
                  {barrio}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filtro-tipo" className="block text-xs font-semibold text-slate-700">
              Tipo de alerta
            </label>
            <select
              id="filtro-tipo"
              value={tipoAlertaInput}
              onChange={(e) => setTipoAlertaInput(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            >
              <option value="">Todos</option>
              {TIPOS_ALERTA.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {TIPO_ALERTA_LABELS[tipo]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filtro-estado" className="block text-xs font-semibold text-slate-700">
              Estado
            </label>
            <select
              id="filtro-estado"
              value={estadoInput}
              onChange={(e) => setEstadoInput(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            >
              <option value="">Todos</option>
              {ESTADOS_REPORTE.map((estado) => (
                <option key={estado} value={estado}>
                  {ESTADO_REPORTE_LABELS[estado]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filtro-desde" className="block text-xs font-semibold text-slate-700">
              Desde
            </label>
            <input
              id="filtro-desde"
              type="date"
              value={desdeInput}
              onChange={(e) => setDesdeInput(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            />
          </div>

          <div>
            <label htmlFor="filtro-hasta" className="block text-xs font-semibold text-slate-700">
              Hasta
            </label>
            <input
              id="filtro-hasta"
              type="date"
              value={hastaInput}
              onChange={(e) => setHastaInput(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-800 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Aplicar filtros
          </button>

          <button
            type="button"
            onClick={clearFilters}
            disabled={!hasActiveFilters}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FilterX className="h-4 w-4" aria-hidden="true" />
            Limpiar filtros
          </button>
        </div>
      </form>

      {/* Resultados */}
      <div className="mt-6">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16 text-slate-600 shadow-sm">
            <Loader2 className="h-8 w-8 animate-spin text-brand-700" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium">Cargando reportes...</p>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            <div>
              <p className="font-semibold">No pudimos cargar los reportes</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        ) : reports.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-16 text-center shadow-sm">
            <FileText className="h-10 w-10 text-slate-300" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No hay reportes para mostrar
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-600">
              {hasActiveFilters
                ? 'No se encontraron reportes con los filtros aplicados. Prueba limpiando o ajustando los criterios.'
                : 'Aún no se han registrado alertas ambientales.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Tabla para escritorio */}
            <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:block">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-slate-700">
                        Radicado
                      </th>
                      <th className="px-4 py-3 text-left font-semibold text-slate-700">
                        Fecha
                      </th>
                      <th className="px-4 py-3 text-left font-semibold text-slate-700">
                        Nombre
                      </th>
                      <th className="px-4 py-3 text-left font-semibold text-slate-700">
                        Tipo de alerta
                      </th>
                      <th className="px-4 py-3 text-left font-semibold text-slate-700">
                        Barrio
                      </th>
                      <th className="px-4 py-3 text-left font-semibold text-slate-700">
                        Estado
                      </th>
                      <th className="px-4 py-3 text-right font-semibold text-slate-700">
                        Acción
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reports.map((report) => (
                      <tr key={report.id} className="hover:bg-slate-50/80">
                        <td className="whitespace-nowrap px-4 py-3 font-mono font-semibold text-slate-900">
                          {report.code}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {formatBogotaDateTime(report.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-slate-800">{report.nombre}</td>
                        <td className="px-4 py-3 text-slate-700">
                          {TIPO_ALERTA_LABELS[report.tipoAlerta] ?? report.tipoAlerta}
                        </td>
                        <td className="px-4 py-3 text-slate-700">{report.barrio}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ESTADO_BADGE_CLASSES[report.estado]}`}
                          >
                            {ESTADO_REPORTE_LABELS[report.estado] ?? report.estado}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <Link
                            to={`/admin/reportes/${report.id}`}
                            className="font-semibold text-river-700 underline-offset-2 hover:underline"
                          >
                            Ver detalle
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Tarjetas para móvil */}
            <div className="space-y-3 md:hidden">
              {reports.map((report) => (
                <Link
                  key={report.id}
                  to={`/admin/reportes/${report.id}`}
                  className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-river-300"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {report.code}
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ESTADO_BADGE_CLASSES[report.estado]}`}
                    >
                      {ESTADO_REPORTE_LABELS[report.estado] ?? report.estado}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatBogotaDateTime(report.createdAt)}
                  </p>
                  <dl className="mt-3 space-y-1 text-sm">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Reportante:</dt>
                      <dd className="text-right font-medium text-slate-800">{report.nombre}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Tipo:</dt>
                      <dd className="text-right text-slate-700">
                        {TIPO_ALERTA_LABELS[report.tipoAlerta] ?? report.tipoAlerta}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Barrio:</dt>
                      <dd className="text-right text-slate-700">{report.barrio}</dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-right text-xs font-semibold text-river-700">
                    Ver detalle →
                  </p>
                </Link>
              ))}
            </div>

            {/* Paginación */}
            <div className="mt-4 flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm sm:flex-row">
              <p>
                Página <span className="font-semibold text-slate-900">{currentPage}</span> de{' '}
                <span className="font-semibold text-slate-900">{Math.max(totalPages, 1)}</span> ·{' '}
                <span className="font-semibold text-slate-900">{total}</span>{' '}
                {total === 1 ? 'reporte' : 'reportes'}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage <= 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Anterior
                </button>
                <button
                  type="button"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={totalPages === 0 || currentPage >= totalPages}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Siguiente
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

