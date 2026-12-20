import { Report } from '@prisma/client';

export type SendResult = {
  success: boolean;
  error?: string;
};

export interface NotificationChannel {
  // No lanza excepciones: informa el resultado de cada destinatario.
  notifyNewReport(report: Report): Promise<{ admin: SendResult; citizen?: SendResult }>;
}

// Implementación vacía para Fase 1 (en Fase 2 se conecta EmailChannel / Brevo)
export class EmptyNotificationService implements NotificationChannel {
  async notifyNewReport(_report: Report): Promise<{ admin: SendResult; citizen?: SendResult }> {
    return {
      admin: { success: true },
      citizen: { success: true },
    };
  }
}

export const notificationService: NotificationChannel = new EmptyNotificationService();

