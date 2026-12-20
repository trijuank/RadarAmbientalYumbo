import { z } from 'zod';

const dateOnlyRegex = /^\d{4}-\d{2}-\d{2}$/;

const optionalTrimmedString = z
  .string()
  .optional()
  .transform((val) => {
    const trimmed = val?.trim();
    return trimmed ? trimmed : undefined;
  });

export const tipoAlertaValues = [
  'QUEMA',
  'VERTIMIENTO',
  'RUIDO',
  'OLORES',
  'RESIDUOS',
  'TALA',
  'OTRO',
] as const;

export const estadoReporteValues = ['NUEVO', 'EN_REVISION', 'ATENDIDO'] as const;

export const adminReportsQuerySchema = z.object({
  q: optionalTrimmedString,
  barrio: optionalTrimmedString,
  tipoAlerta: z.enum(tipoAlertaValues, { errorMap: () => ({ message: 'Tipo de alerta inválido.' }) }).optional(),
  estado: z.enum(estadoReporteValues, { errorMap: () => ({ message: 'Estado de reporte inválido.' }) }).optional(),
  desde: z
    .string()
    .regex(dateOnlyRegex, 'El parámetro "desde" debe tener formato YYYY-MM-DD.')
    .optional(),
  hasta: z
    .string()
    .regex(dateOnlyRegex, 'El parámetro "hasta" debe tener formato YYYY-MM-DD.')
    .optional(),
  page: z.coerce.number().int().min(1, 'page debe ser mayor o igual a 1.').default(1),
  pageSize: z.coerce
    .number()
    .int()
    .min(1, 'pageSize debe ser mayor o igual a 1.')
    .max(50, 'pageSize no puede superar 50.')
    .default(20),
});

export const updateReportStatusSchema = z.object({
  estado: z.preprocess(
    (val) => (val === undefined ? undefined : val),
    z.enum(estadoReporteValues, {
      errorMap: () => ({
        message: 'El estado debe ser NUEVO, EN_REVISION o ATENDIDO.',
      }),
    })
  ),
});

export type AdminReportsQuery = z.infer<typeof adminReportsQuerySchema>;
export type UpdateReportStatusInput = z.infer<typeof updateReportStatusSchema>;

