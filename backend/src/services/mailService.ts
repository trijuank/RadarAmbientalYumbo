import { Report, TipoAlerta, Duracion } from '@prisma/client';

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const REQUEST_TIMEOUT_MS = 8000;

export type SendEmailResult = {
  success: boolean;
  error?: string;
};

interface BrevoEmailPayload {
  sender: { email: string; name: string };
  to: Array<{ email: string; name?: string }>;
  replyTo?: { email: string; name?: string };
  subject: string;
  htmlContent: string;
}

const TIPO_ALERTA_LABELS: Record<TipoAlerta, string> = {
  QUEMA: 'Quema',
  VERTIMIENTO: 'Vertimiento',
  RUIDO: 'Ruido',
  OLORES: 'Olores',
  RESIDUOS: 'Residuos',
  TALA: 'Tala',
  OTRO: 'Otro',
};

const DURACION_LABELS: Record<Duracion, string> = {
  MENOS_1_HORA: 'Menos de 1 hora',
  HOY: 'Hoy',
  VARIOS_DIAS: 'Varios días',
  SEMANAS: 'Semanas',
  MAS_1_MES: 'Más de 1 mes',
};

// Escapa caracteres HTML especiales para prevenir inyección en las plantillas
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBogotaDateTime(date: Date): string {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function buildAdminEmailHtml(report: Report): string {
  const fecha = formatBogotaDateTime(report.createdAt);
  const consentimiento = formatBogotaDateTime(report.consentimientoAt);
  const tipoAlerta = TIPO_ALERTA_LABELS[report.tipoAlerta] ?? report.tipoAlerta;
  const duracion = DURACION_LABELS[report.duracion] ?? report.duracion;
  const duracionDetalle = report.duracionDetalle ? escapeHtml(report.duracionDetalle) : 'No especificado';

  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8" /></head>
<body style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.5; max-width: 640px; margin: 0 auto;">
  <h2 style="color: #065f46; border-bottom: 2px solid #065f46; padding-bottom: 8px;">
    Nueva alerta ambiental: ${escapeHtml(report.code)}
  </h2>
  <p>Se ha registrado un nuevo reporte en <strong>Alertas Ambientales Yumbo</strong>.</p>
  <table style="width: 100%; border-collapse: collapse; margin-top: 12px;">
    <tr><td style="padding: 6px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Radicado</td><td style="padding: 6px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(report.code)}</td></tr>
    <tr><td style="padding: 6px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Fecha y hora (Bogotá)</td><td style="padding: 6px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(fecha)}</td></tr>
    <tr><td style="padding: 6px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Tipo de alerta</td><td style="padding: 6px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(tipoAlerta)}</td></tr>
    <tr><td style="padding: 6px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Descripción</td><td style="padding: 6px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(report.descripcion)}</td></tr>
    <tr><td style="padding: 6px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Dirección</td><td style="padding: 6px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(report.direccion)}</td></tr>
    <tr><td style="padding: 6px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Barrio</td><td style="padding: 6px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(report.barrio)}</td></tr>
    <tr><td style="padding: 6px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Duración</td><td style="padding: 6px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(duracion)}</td></tr>
    <tr><td style="padding: 6px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Detalle de tiempo</td><td style="padding: 6px; border-bottom: 1px solid #e5e7eb;">${duracionDetalle}</td></tr>
    <tr><td style="padding: 6px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Nombre</td><td style="padding: 6px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(report.nombre)}</td></tr>
    <tr><td style="padding: 6px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Celular (WhatsApp)</td><td style="padding: 6px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(report.celular)}</td></tr>
    <tr><td style="padding: 6px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Correo electrónico</td><td style="padding: 6px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(report.correo)}</td></tr>
    <tr><td style="padding: 6px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Documento</td><td style="padding: 6px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(report.tipoDocumento)} ${escapeHtml(report.numeroDocumento)}</td></tr>
    <tr><td style="padding: 6px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Estado inicial</td><td style="padding: 6px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(report.estado)}</td></tr>
    <tr><td style="padding: 6px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Consentimiento datos</td><td style="padding: 6px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(consentimiento)} (v${escapeHtml(report.politicaVersion)})</td></tr>
  </table>
  <p style="font-size: 12px; color: #6b7280; margin-top: 16px;">
    Puedes responder directamente a este correo para escribirle al ciudadano.
  </p>
</body>
</html>`;
}

function buildCitizenEmailHtml(report: Report): string {
  const fecha = formatBogotaDateTime(report.createdAt);
  const tipoAlerta = TIPO_ALERTA_LABELS[report.tipoAlerta] ?? report.tipoAlerta;

  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8" /></head>
<body style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.5; max-width: 640px; margin: 0 auto;">
  <h2 style="color: #065f46; border-bottom: 2px solid #065f46; padding-bottom: 8px;">
    ¡Gracias por reportar!
  </h2>
  <p>Hola <strong>${escapeHtml(report.nombre)}</strong>,</p>
  <p>
    Hemos recibido tu reporte ambiental en <strong>Alertas Ambientales Yumbo</strong>.
    Tu número de radicado es:
  </p>
  <p style="font-size: 20px; font-weight: bold; color: #065f46; background: #ecfdf5; padding: 12px; border-radius: 6px; text-align: center;">
    ${escapeHtml(report.code)}
  </p>
  <p><strong>Resumen del reporte:</strong></p>
  <ul>
    <li><strong>Fecha:</strong> ${escapeHtml(fecha)}</li>
    <li><strong>Tipo de alerta:</strong> ${escapeHtml(tipoAlerta)}</li>
    <li><strong>Barrio:</strong> ${escapeHtml(report.barrio)}</li>
    <li><strong>Dirección:</strong> ${escapeHtml(report.direccion)}</li>
    <li><strong>Descripción:</strong> ${escapeHtml(report.descripcion)}</li>
  </ul>
  <p>
    Nuestro equipo revisará la información registrada. Si necesitas agregar detalles o
    hacer seguimiento, puedes responder directamente a este correo.
  </p>
  <p style="font-size: 12px; color: #6b7280; margin-top: 16px;">
    Este mensaje es una confirmación automática de recepción de tu reporte.
  </p>
</body>
</html>`;
}

async function sendViaBrevo(payload: BrevoEmailPayload, context: { code: string; recipient: 'admin' | 'citizen' }): Promise<SendEmailResult> {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  if (!apiKey) {
    console.error(`[mailService] BREVO_API_KEY no configurada (${context.recipient}, radicado ${context.code})`);
    return { success: false, error: 'BREVO_API_KEY no configurada' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(BREVO_API_URL, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorMsg = `Brevo respondió HTTP ${response.status}`;
      console.error(`[mailService] Error enviando correo ${context.recipient} (radicado ${context.code}): ${errorMsg}`);
      return { success: false, error: errorMsg };
    }

    return { success: true };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    const errorMsg = isTimeout ? 'Timeout de 8 s al conectar con Brevo' : 'Error de red al conectar con Brevo';
    console.error(`[mailService] Fallo enviando correo ${context.recipient} (radicado ${context.code}): ${errorMsg}`);
    return { success: false, error: errorMsg };
  } finally {
    clearTimeout(timeout);
  }
}

export function isMailDisabled(): boolean {
  return process.env.MAIL_DISABLED?.trim().toLowerCase() === 'true';
}

export async function sendAdminAlertEmail(report: Report): Promise<SendEmailResult> {
  const fromEmail = process.env.MAIL_FROM_EMAIL?.trim();
  const fromName = process.env.MAIL_FROM_NAME?.trim() || 'Alertas Ambientales Yumbo';
  const adminEmail = process.env.ADMIN_NOTIFY_EMAIL?.trim();

  if (!fromEmail || !adminEmail) {
    console.error(`[mailService] Faltan MAIL_FROM_EMAIL o ADMIN_NOTIFY_EMAIL (admin, radicado ${report.code})`);
    return { success: false, error: 'Configuración de correo incompleta' };
  }

  return sendViaBrevo(
    {
      sender: { email: fromEmail, name: fromName },
      to: [{ email: adminEmail }],
      replyTo: { email: report.correo, name: report.nombre },
      subject: `Nueva alerta ambiental ${report.code} - ${TIPO_ALERTA_LABELS[report.tipoAlerta] ?? report.tipoAlerta}`,
      htmlContent: buildAdminEmailHtml(report),
    },
    { code: report.code, recipient: 'admin' }
  );
}

export async function sendCitizenConfirmationEmail(report: Report): Promise<SendEmailResult> {
  const fromEmail = process.env.MAIL_FROM_EMAIL?.trim();
  const fromName = process.env.MAIL_FROM_NAME?.trim() || 'Alertas Ambientales Yumbo';
  const adminEmail = process.env.ADMIN_NOTIFY_EMAIL?.trim();

  if (!fromEmail) {
    console.error(`[mailService] Falta MAIL_FROM_EMAIL (citizen, radicado ${report.code})`);
    return { success: false, error: 'Configuración de correo incompleta' };
  }

  return sendViaBrevo(
    {
      sender: { email: fromEmail, name: fromName },
      to: [{ email: report.correo, name: report.nombre }],
      replyTo: adminEmail ? { email: adminEmail, name: fromName } : undefined,
      subject: `Confirmación de reporte ambiental ${report.code}`,
      htmlContent: buildCitizenEmailHtml(report),
    },
    { code: report.code, recipient: 'citizen' }
  );
}

