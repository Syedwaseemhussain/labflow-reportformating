// src/mailer/mailer.service.ts
import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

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
    const text = `Your OTP is ${otp}. It is valid for 10 minutes.`;
    const html = `<p>Your OTP is <strong>${otp}</strong>. It is valid for 10 minutes.</p>`;

    await this.sendEmail(to, subject, text, html);
  }
}
