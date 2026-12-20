import { z } from 'zod';

export const TIPOS_DOCUMENTO = ['CC', 'CE', 'TI', 'PPT', 'PEP', 'PASAPORTE'] as const;
export const TIPOS_ALERTA = ['QUEMA', 'VERTIMIENTO', 'RUIDO', 'OLORES', 'RESIDUOS', 'TALA', 'OTRO'] as const;
export const DURACIONES = ['MENOS_1_HORA', 'HOY', 'VARIOS_DIAS', 'SEMANAS', 'MAS_1_MES'] as const;

const DOC_RULES: Record<(typeof TIPOS_DOCUMENTO)[number], { regex: RegExp; message: string }> = {
  CC: { regex: /^\d{6,10}$/, message: 'La cédula de ciudadanía debe tener entre 6 y 10 dígitos' },
  CE: { regex: /^\d{6,10}$/, message: 'La cédula de extranjería debe tener entre 6 y 10 dígitos' },
  TI: { regex: /^\d{10,11}$/, message: 'La tarjeta de identidad debe tener entre 10 y 11 dígitos' },
  PPT: { regex: /^\d{6,10}$/, message: 'El PPT debe tener entre 6 y 10 dígitos' },
  PEP: { regex: /^\d{6,15}$/, message: 'El PEP debe tener entre 6 y 15 dígitos' },
  PASAPORTE: {
    regex: /^[A-Za-z0-9]{5,15}$/,
    message: 'El pasaporte debe ser alfanumérico de 5 a 15 caracteres',
  },
};

export const reportSchema = z
  .object({
    nombre: z
      .string({ required_error: 'El nombre completo es obligatorio' })
      .trim()
      .min(3, 'El nombre debe tener al menos 3 caracteres')
      .max(100, 'El nombre no puede superar los 100 caracteres')
      .regex(/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s'-]+$/, 'El nombre solo puede contener letras, espacios, apóstrofes y guiones'),

    celular: z
      .string({ required_error: 'El número de celular es obligatorio' })
      .trim()
      .transform((val) => val.replace(/\s+/g, '').replace(/^(\+57|57)/, ''))
      .refine((val) => /^3\d{9}$/.test(val), {
        message: 'El celular debe tener 10 dígitos y empezar por 3 (ej. 3001234567 o +573001234567)',
      }),

    correo: z
      .string({ required_error: 'El correo electrónico es obligatorio' })
      .trim()
      .max(120, 'El correo no puede superar los 120 caracteres')
      .email('Ingresa un correo electrónico válido')
      .transform((val) => val.toLowerCase()),

    tipoDocumento: z.enum(TIPOS_DOCUMENTO, {
      errorMap: () => ({ message: 'Selecciona un tipo de documento válido' }),
    }),

    numeroDocumento: z
      .string({ required_error: 'El número de documento es obligatorio' })
      .trim()
      .min(1, 'El número de documento es obligatorio'),

    tipoAlerta: z.enum(TIPOS_ALERTA, {
      errorMap: () => ({ message: 'Selecciona un tipo de alerta válido' }),
    }),

    descripcion: z
      .string({ required_error: 'La descripción es obligatoria' })
      .trim()
      .min(20, 'Cuéntanos con más detalle qué está pasando (mínimo 20 caracteres)')
      .max(1000, 'La descripción no puede superar los 1000 caracteres'),

    direccion: z
      .string({ required_error: 'La dirección es obligatoria' })
      .trim()
      .min(5, 'La dirección debe tener al menos 5 caracteres')
      .max(150, 'La dirección no puede superar los 150 caracteres'),

    barrio: z
      .string({ required_error: 'El barrio es obligatorio' })
      .trim()
      .min(3, 'El barrio debe tener al menos 3 caracteres')
      .max(80, 'El barrio no puede superar los 80 caracteres'),

    duracion: z.enum(DURACIONES, {
      errorMap: () => ({ message: 'Selecciona desde hace cuánto ocurre la situación' }),
    }),

    duracionDetalle: z
      .string()
      .trim()
      .max(150, 'El detalle de tiempo no puede superar los 150 caracteres')
      .optional()
      .transform((val) => (val === '' ? undefined : val)),

    consentimiento: z.literal(true, {
      errorMap: () => ({ message: 'Debes autorizar el tratamiento de datos personales' }),
    }),

    turnstileToken: z
      .string({ required_error: 'Completa la verificación de seguridad' })
      .trim()
      .min(1, 'Completa la verificación de seguridad'),
  })
  .superRefine((data, ctx) => {
    const rule = DOC_RULES[data.tipoDocumento];
    if (rule && !rule.regex.test(data.numeroDocumento)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['numeroDocumento'],
        message: rule.message,
      });
    }
  });

export type ReportInput = z.infer<typeof reportSchema>;

