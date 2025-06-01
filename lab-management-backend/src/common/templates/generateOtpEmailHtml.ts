// src/common/templates/generateOtpEmailHtml.ts

/**
 * Generates the HTML content for OTP emails (MongoDB-like layout)
 * @param otp The 6-digit OTP code to embed
 * @returns HTML string to be used in email
 */
export function generateOtpEmailHtml(otp: string): string {
  return `
    <div style="background-color:#f7f7f8;padding:40px 0;font-family:'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
      <div style="max-width:500px;margin:0 auto;background:#fff;padding:40px 30px;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.1);text-align:center;">
        <img src="https://yourdomain.com/logo.png" alt="Lab Flow " style="height:40px;margin-bottom:20px;" />
        <h2 style="font-size:18px;font-weight:500;color:#111;margin-bottom:8px;">Your one-time verification code:</h2>
        <div style="font-size:32px;font-weight:600;color:#1e3a8a;margin:12px 0 24px;">${otp}</div>
        <p style="font-size:14px;color:#444;">This code expires after <strong>10 minutes</strong>. If you did not request this, please ignore or contact support.</p>
      </div>
      <p style="font-size:11px;text-align:center;color:#888;margin-top:30px;">
        This message was sent from LabFlow, powered by Nurix Technologies
      </p>
    </div>
  `;
}
