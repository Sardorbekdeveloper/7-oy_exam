import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });
  }

  async sendMail(to: string, subject: string, html: string): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: process.env.SMTP_FROM,
        to,
        subject,
        html,
      });
      this.logger.log(`Email sent to ${to}: ${subject}`);
    } catch (error: any) {
      // Never throw raw SMTP errors up to the caller with credentials embedded;
      // log server-side and surface a generic failure.
      this.logger.error(`Failed to send email to ${to}: ${error.message}`);
      throw new Error('Failed to send email');
    }
  }

  async sendOtpEmail(to: string, code: string, purpose: string): Promise<void> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto;">
        <h2>Education CRM</h2>
        <p>${purpose} uchun tasdiqlash kodi:</p>
        <p style="font-size: 32px; font-weight: bold; letter-spacing: 6px;">${code}</p>
        <p>Ushbu kod 5 daqiqa davomida amal qiladi. Agar siz so'rov yubormagan bo'lsangiz, xabarni e'tiborsiz qoldiring.</p>
      </div>
    `;
    await this.sendMail(to, `${purpose} - Tasdiqlash kodi`, html);
  }

  async sendNotificationEmail(to: string, title: string, message: string): Promise<void> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto;">
        <h3>${title}</h3>
        <p>${message}</p>
      </div>
    `;
    await this.sendMail(to, title, html);
  }
}
