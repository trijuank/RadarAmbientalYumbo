import type { ReportSubmitPayload } from './schemas';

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

