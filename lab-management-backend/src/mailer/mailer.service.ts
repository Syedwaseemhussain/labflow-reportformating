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

  // src/mailer/mailer.service.ts
  async sendOtpEmail(to: string, otp: string) {
    const subject = 'LabFlow Email Verification';
    const text = `Your OTP is ${otp}. It will expire in 10 minutes.`;

    // Your HTML template
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <title>LabFlow Email Verification</title>
        </head>
        <body style="background:#f7f9fa;margin:0;padding:0;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f7f9fa;padding:0 0 24px 0;">
            <tr>
              <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="margin:40px auto;background:#fff;border-radius:10px;box-shadow:0 2px 6px #eee;">
                  <tr>
                    <td style="padding:36px 36px 0 36px;text-align:left;">
                      <h1 style="font-family:sans-serif;font-size:2rem;color:#18aa50;margin-bottom:24px;">LabFlow</h1>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:0 36px 36px 36px;">
                      <p style="font-size:20px;color:#19323c;margin-bottom:16px;font-family:Arial,sans-serif;">
                        Your one-time verification code:
                      </p>
                      <p style="font-size:42px;font-weight:700;color:#19323c;margin:0 0 18px 0;letter-spacing:2px;">
                        ${otp}
                      </p>
                      <p style="font-size:18px;color:#23373b;margin:0 0 8px 0;font-family:Arial,sans-serif;">
                        This code expires after 10 minutes.
                      </p>
                      <p style="font-size:16px;color:#576371;margin:0;font-family:Arial,sans-serif;">
                        If you did not request this, please change your password or contact support.
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td style="text-align:center;color:#9e9e9e;font-size:12px;padding:12px 36px 28px 36px;font-family:Arial,sans-serif;">
                      This message was sent from LabFlow.
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `;
    console.log('🧪 text:', text);   // Debug!
      console.log('🧪 html:', html);
    await this.sendEmail(to, subject, text, html); // <-- Pass a real text version!
  }


}
