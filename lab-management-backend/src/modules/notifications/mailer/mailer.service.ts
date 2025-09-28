// src/mailer/mailer.service.ts
import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { generateOtpEmailHtml } from '@shared/common/templates/generateOtpEmailHtml';

@Injectable()
export class MailerService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: process.env.SMTP_EMAIL,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  async sendEmail(to: string, subject: string, text: string, html?: string) {
    await this.transporter.sendMail({
      from: `"LabFlow" <${process.env.SMTP_EMAIL}>`,
      to,
      subject,
      text,
      html,
    });
  }

  async sendOtpEmail(to: string, otp: string) {
    const subject = 'LabFlow Email Verification';
    const text = `Your OTP is ${otp}. It will expire in 10 minutes.`;
    const html = generateOtpEmailHtml(otp); // ✅ Use extracted template

    await this.sendEmail(to, subject, text, html);
  }

  // Send daily Summary 

  // mailer.service.ts mein ye method add karo
  async sendDailySummaryEmail(to: string, pdfBuffer: Buffer) {
    try {
      await this.transporter.sendMail({
        from: `"LabFlow" <${process.env.SMTP_EMAIL}>`,
        to,
        subject: '📊 Daily Summary Report',
        text: 'Attached is your daily summary report.',
        attachments: [
          {
            filename: 'daily-summary.pdf',
            content: pdfBuffer,
          },
        ],
      });
      console.log(`✅ Mail sent to ${to}`);
    } catch (error) {
      console.error(`❌ Mail sending failed to ${to}`, error);
    }
  }

}
