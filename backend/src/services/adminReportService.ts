import { Prisma, EstadoReporte, Report } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AdminReportsQuery } from '../schemas/adminSchema';

export const CSV_MAX_ROWS = 5000;

/**
 * Convierte YYYY-MM-DD en límites UTC equivalentes a 00:00:00.000 y 23:59:59.999
 * en zona horaria America/Bogota (UTC-5, sin horario de verano).
 */
export function getBogotaDayStart(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000-05:00`);
}

export function getBogotaDayEnd(dateStr: string): Date {
  return new Date(`${dateStr}T23:59:59.999-05:00`);
}

export function buildReportWhere(filters: Partial<AdminReportsQuery>): Prisma.ReportWhereInput {
  const where: Prisma.ReportWhereInput = {};

  if (filters.q) {
    where.OR = [
      { code: { contains: filters.q, mode: 'insensitive' } },
      { nombre: { contains: filters.q, mode: 'insensitive' } },
      { numeroDocumento: { contains: filters.q, mode: 'insensitive' } },
      { correo: { contains: filters.q, mode: 'insensitive' } },
      { descripcion: { contains: filters.q, mode: 'insensitive' } },
    ];
  }

  if (filters.barrio) {
    where.barrio = { contains: filters.barrio, mode: 'insensitive' };
  }

  if (filters.tipoAlerta) {
    where.tipoAlerta = filters.tipoAlerta;
  }

  if (filters.estado) {
    where.estado = filters.estado;
  }

  if (filters.desde || filters.hasta) {
    where.createdAt = {};
    if (filters.desde) {
      where.createdAt.gte = getBogotaDayStart(filters.desde);
    }
    if (filters.hasta) {
      where.createdAt.lte = getBogotaDayEnd(filters.hasta);
    }
  }

  return where;
}

export async function listAdminReports(filters: AdminReportsQuery) {
  const where = buildReportWhere(filters);
  const skip = (filters.page - 1) * filters.pageSize;

  const [items, total] = await Promise.all([
    prisma.report.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: filters.pageSize,
    }),
    prisma.report.count({ where }),
  ]);

  return {
    items,
    page: filters.page,
    pageSize: filters.pageSize,
    total,
    totalPages: Math.ceil(total / filters.pageSize),
  };
}

export async function getAdminReportById(id: string) {
  return prisma.report.findUnique({ where: { id } });
}

export async function updateAdminReportStatus(id: string, estado: EstadoReporte) {
  return prisma.report.update({
    where: { id },
    data: { estado },
  });
}

/**
 * Escapa un valor para CSV y neutraliza la inyección de fórmulas en Excel/Calc.
 * Prefija con ' toda celda que empiece por =, +, -, @, tab o retorno de carro.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  let str = value instanceof Date ? value.toISOString() : String(value);

  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

const CSV_HEADERS = [
  'radicado',
  'fecha_creacion',
  'estado',
  'tipo_alerta',
  'barrio',
  'direccion',
  'duracion',
  'duracion_detalle',
  'descripcion',
  'nombre',
  'celular',
  'correo',
  'tipo_documento',
  'numero_documento',
  'correo_admin_estado',
  'correo_usuario_estado',
  'politica_version',
] as const;

export function formatReportsToCsv(reports: Report[]): string {
  const headerLine = CSV_HEADERS.join(',');
  const rows = reports.map((r) =>
    [
      r.code,
      r.createdAt,
      r.estado,
      r.tipoAlerta,
      r.barrio,
      r.direccion,
      r.duracion,
      r.duracionDetalle ?? '',
      r.descripcion,
      r.nombre,
      r.celular,
      r.correo,
      r.tipoDocumento,
      r.numeroDocumento,
      r.correoAdminEstado,
      r.correoUsuarioEstado,
      r.politicaVersion,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  // UTF-8 con BOM para que Excel abra bien las tildes y ñ
  return `\uFEFF${[headerLine, ...rows].join('\r\n')}`;
}

export async function exportAdminReportsCsv(filters: Partial<AdminReportsQuery>): Promise<string> {
  const where = buildReportWhere(filters);
  const reports = await prisma.report.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: CSV_MAX_ROWS,
  });

  return formatReportsToCsv(reports);
}

