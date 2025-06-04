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
}
