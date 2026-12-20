import { Report } from '@prisma/client';
import {
  isMailDisabled,
  sendAdminAlertEmail,
  sendCitizenConfirmationEmail,
} from './mailService';

export type SendResult = {
  success: boolean;
  error?: string;
};

export interface NotificationChannel {
  // No lanza excepciones: informa el resultado de cada destinatario.
  notifyNewReport(report: Report): Promise<{ admin: SendResult; citizen?: SendResult }>;
}

// Canal de correo electrónico vía API HTTPS de Brevo.
// Futuro: agregar WhatsAppChannel sin modificar la ruta de reportes.
export class EmailChannel implements NotificationChannel {
  async notifyNewReport(report: Report): Promise<{ admin: SendResult; citizen: SendResult }> {
    if (isMailDisabled()) {
      return {
        admin: { success: false, error: 'MAIL_DISABLED' },
        citizen: { success: false, error: 'MAIL_DISABLED' },
      };
    }

    const [adminSettled, citizenSettled] = await Promise.allSettled([
      sendAdminAlertEmail(report),
      sendCitizenConfirmationEmail(report),
    ]);

    const admin: SendResult =
      adminSettled.status === 'fulfilled'
        ? adminSettled.value
        : { success: false, error: 'Error inesperado enviando correo al administrador' };

    const citizen: SendResult =
      citizenSettled.status === 'fulfilled'
        ? citizenSettled.value
        : { success: false, error: 'Error inesperado enviando correo al ciudadano' };

    return { admin, citizen };
  }
}

export const notificationService: NotificationChannel = new EmailChannel();

