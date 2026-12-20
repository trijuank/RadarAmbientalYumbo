import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'El correo electrónico es obligatorio.' })
    .trim()
    .toLowerCase()
    .email('Ingresa un correo electrónico válido.')
    .max(120, 'El correo electrónico no puede superar 120 caracteres.'),
  password: z
    .string({ required_error: 'La contraseña es obligatoria.' })
    .min(1, 'La contraseña es obligatoria.')
    .max(200, 'La contraseña no es válida.'),
});

export type LoginInput = z.infer<typeof loginSchema>;

