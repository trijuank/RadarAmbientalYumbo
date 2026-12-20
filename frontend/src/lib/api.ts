import type { Duracion, ReportSubmitPayload, TipoAlerta, TipoDocumento } from './schemas';
import { getAdminToken, notifyAdminUnauthorized } from './adminAuth';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/+$/, '');

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export class ApiError extends Error {
  status: number;
  code: string;
  details?: ApiErrorDetail[];

  constructor(status: number, code: string, message: string, details?: ApiErrorDetail[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface CreateReportResponse {
  code: string;
}

export const ESTADOS_REPORTE = ['NUEVO', 'EN_REVISION', 'ATENDIDO'] as const;
export type EstadoReporte = (typeof ESTADOS_REPORTE)[number];

export const ESTADO_REPORTE_LABELS: Record<EstadoReporte, string> = {
  NUEVO: 'Nuevo',
  EN_REVISION: 'En revisión',
  ATENDIDO: 'Atendido',
};

export type EstadoCorreo = 'PENDIENTE' | 'ENVIADO' | 'FALLIDO';

export const ESTADO_CORREO_LABELS: Record<EstadoCorreo, string> = {
  PENDIENTE: 'Pendiente',
  ENVIADO: 'Enviado',
  FALLIDO: 'Error',
};

export interface AdminReport {
  id: string;
  code: string;
  nombre: string;
  celular: string;
  correo: string;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  tipoAlerta: TipoAlerta;
  descripcion: string;
  direccion: string;
  barrio: string;
  duracion: Duracion;
  duracionDetalle: string | null;
  latitud: number | null;
  longitud: number | null;
  estado: EstadoReporte;
  consentimiento: boolean;
  consentimientoFecha: string;
  politicaVersion: string;
  correoAdminEstado: EstadoCorreo;
  correoUsuarioEstado: EstadoCorreo;
  createdAt: string;
  updatedAt: string;
}

export interface AdminReportsFilters {
  q?: string;
  barrio?: string;
  tipoAlerta?: TipoAlerta;
  estado?: EstadoReporte;
  desde?: string;
  hasta?: string;
  page?: number;
  pageSize?: number;
}

export interface AdminReportsResponse {
  items: AdminReport[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface AdminLoginResponse {
  token: string;
  admin: {
    id: string;
    email: string;
  };
}

function buildQueryString(filters: AdminReportsFilters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.barrio) params.set('barrio', filters.barrio);
  if (filters.tipoAlerta) params.set('tipoAlerta', filters.tipoAlerta);
  if (filters.estado) params.set('estado', filters.estado);
  if (filters.desde) params.set('desde', filters.desde);
  if (filters.hasta) params.set('hasta', filters.hasta);
  if (filters.page) params.set('page', String(filters.page));
  if (filters.pageSize) params.set('pageSize', String(filters.pageSize));
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

async function parseErrorResponse(response: Response, fallbackMessage: string): Promise<ApiError> {
  let body: Record<string, unknown> | null = null;
  try {
    body = (await response.json()) as Record<string, unknown>;
  } catch {
    body = null;
  }

  const rawError = body?.error;
  if (typeof rawError === 'string') {
    return new ApiError(response.status, 'REQUEST_FAILED', rawError);
  }
  const err = rawError as
    | { code?: string; message?: string; details?: ApiErrorDetail[] }
    | undefined;
  return new ApiError(
    response.status,
    err?.code || 'REQUEST_FAILED',
    err?.message || fallbackMessage,
    err?.details
  );
}

async function adminFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = getAdminToken();
  if (!token) {
    notifyAdminUnauthorized();
    throw new ApiError(401, 'UNAUTHORIZED', 'Tu sesión ha expirado. Inicia sesión de nuevo.');
  }

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'No pudimos conectar con el servidor. Verifica tu conexión a internet e intenta de nuevo.'
    );
  }

  if (response.status === 401) {
    notifyAdminUnauthorized();
    throw new ApiError(401, 'UNAUTHORIZED', 'Tu sesión ha expirado. Inicia sesión de nuevo.');
  }

  return response;
}

export async function createReport(payload: ReportSubmitPayload): Promise<CreateReportResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'No pudimos conectar con el servidor. Verifica tu conexión a internet e intenta de nuevo.'
    );
  }

  let body: Record<string, unknown> | null = null;
  try {
    body = (await response.json()) as Record<string, unknown>;
  } catch {
    body = null;
  }

  if (!response.ok) {
    const err = body?.error as
      | { code?: string; message?: string; details?: ApiErrorDetail[] }
      | undefined;
    throw new ApiError(
      response.status,
      err?.code || 'REQUEST_FAILED',
      err?.message || 'Ocurrió un error al enviar el reporte. Intenta de nuevo.',
      err?.details
    );
  }

  return body as unknown as CreateReportResponse;
}

export async function adminLogin(email: string, password: string): Promise<AdminLoginResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'No pudimos conectar con el servidor. Verifica tu conexión a internet e intenta de nuevo.'
    );
  }

  if (!response.ok) {
    throw await parseErrorResponse(response, 'No fue posible iniciar sesión. Intenta de nuevo.');
  }

  return (await response.json()) as AdminLoginResponse;
}

export async function getAdminReports(filters: AdminReportsFilters): Promise<AdminReportsResponse> {
  const qs = buildQueryString(filters);
  const response = await adminFetch(`/api/admin/reports${qs}`, { method: 'GET' });

  if (!response.ok) {
    throw await parseErrorResponse(response, 'No fue posible cargar los reportes.');
  }

  return (await response.json()) as AdminReportsResponse;
}

export async function getAdminReportById(id: string): Promise<AdminReport> {
  const response = await adminFetch(`/api/admin/reports/${encodeURIComponent(id)}`, {
    method: 'GET',
  });

  if (!response.ok) {
    throw await parseErrorResponse(response, 'No fue posible cargar el detalle del reporte.');
  }

  return (await response.json()) as AdminReport;
}

export async function updateAdminReportStatus(
  id: string,
  estado: EstadoReporte
): Promise<AdminReport> {
  const response = await adminFetch(`/api/admin/reports/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ estado }),
  });

  if (!response.ok) {
    throw await parseErrorResponse(response, 'No fue posible actualizar el estado del reporte.');
  }

  return (await response.json()) as AdminReport;
}

export async function exportAdminReportsCsv(filters: AdminReportsFilters): Promise<void> {
  const exportFilters: AdminReportsFilters = { ...filters };
  delete exportFilters.page;
  delete exportFilters.pageSize;

  const qs = buildQueryString(exportFilters);
  const response = await adminFetch(`/api/admin/reports/export${qs}`, { method: 'GET' });

  if (!response.ok) {
    throw await parseErrorResponse(response, 'No fue posible exportar el archivo CSV.');
  }

  const text = await response.text();
  // Asegura UTF-8 BOM para que Excel interprete correctamente tildes y ñ
  const contentWithBom = text.startsWith('\uFEFF') ? text : `\uFEFF${text}`;
  const blob = new Blob([contentWithBom], { type: 'text/csv;charset=utf-8;' });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'reportes-yumbo.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

