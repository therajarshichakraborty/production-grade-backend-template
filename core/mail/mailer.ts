import nodemailer from 'nodemailer';
import { env } from '@/config/env';
import { logger } from '@/config/logger';

class MailerService {
  private transporter: nodemailer.Transporter | null = null;

  private getTransporter(): nodemailer.Transporter {
    if (this.transporter) {
      return this.transporter;
    }

    // Standard SMTP or fallback to Ethereal/mock transport
    const smtpHost = process.env.SMTP_HOST || 'smtp.ethereal.email';
    const smtpPort = Number(process.env.SMTP_PORT || '587');
    const smtpUser = process.env.SMTP_USER || '';
    const smtpPass = process.env.SMTP_PASS || '';

    this.transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465, // true for 465, false for other ports
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    return this.transporter;
  }

  public async sendEmail(options: {
    to: string;
    subject: string;
    text: string;
    html?: string;
  }): Promise<boolean> {
    try {
      const info = await this.getTransporter().sendMail({
        from: `"${env.APP_NAME}" <no-reply@backend-template.com>`,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
      });

      logger.info({ messageId: info.messageId, recipient: options.to }, 'Email sent successfully');
      return true;
    } catch (error) {
      logger.error({ error, recipient: options.to }, 'Failed to send email');
      return false;
    }
  }
}

export const mailerService = new MailerService();
