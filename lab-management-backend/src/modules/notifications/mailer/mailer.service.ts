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

  // Sirf HTML email ke liye
  async sendDailySummaryHTMLEmail(to: string, subject: string, html: string) {
    try {
      await this.transporter.sendMail({
        from: `"LabFlow" <${process.env.SMTP_EMAIL}>`,
        to,
        subject: subject || '📊 Daily Summary Report',
        html: html,
        text: 'Your daily summary report is available.',
      });
      console.log(`✅ HTML Mail sent to ${to}`);
    } catch (error) {
      console.error(`❌ HTML Mail sending failed to ${to}`, error);
    }
  }

  // HTML + PDF attachment ke liye
  async sendDailySummaryWithPDF(to: string, subject: string, html: string, pdfBuffer: Buffer) {
    try {
      await this.transporter.sendMail({
        from: `"LabFlow" <${process.env.SMTP_EMAIL}>`,
        to,
        subject: subject || '📊 Daily Summary Report',
        html: html,
        text: 'Attached is your daily summary report.',
        attachments: [
          {
            filename: 'daily-summary.pdf',
            content: pdfBuffer,
          },
        ],
      });
      console.log(`✅ PDF Mail sent to ${to}`);
    } catch (error) {
      console.error(`❌ PDF Mail sending failed to ${to}`, error);
    }
  }

}
