import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { OwnerDashboardService } from './owner_dashboard.service';
import { PDFService } from './pdf.service';
import { MailerService } from '@modules/notifications/mailer/mailer.service';
import { InjectModel } from '@nestjs/mongoose';
import { LabSettings, LabSettingsDocument } from '@modules/laboratories/lab-settings/schemas/lab-settings.schema';
import { Lab, LabDocument } from '@modules/laboratories/labs/schemas/labs.schema';
import { Model } from 'mongoose';

@Injectable()
export class OwnerDashboardScheduler {
  private readonly logger = new Logger(OwnerDashboardScheduler.name);

  constructor(
    private readonly dashboard: OwnerDashboardService,
    private readonly pdf: PDFService,
    private readonly mailer: MailerService,
    @InjectModel(LabSettings.name) private readonly labSettings: Model<LabSettingsDocument>,
    @InjectModel(Lab.name) private readonly labModel: Model<LabDocument>,
  ) {
    //this.logger.warn('🚀 OwnerDashboardScheduler initialized!');
  }


  // run daily 23:59 in Asia/Karachi
  //@Cron('45 21 * * *', { timeZone: 'Asia/Karachi' })
  @Cron('59 23 * * *', { timeZone: 'Asia/Karachi' })
  async sendAllLabsDailySummary() {
    this.logger.debug('⏰ Cron job triggered...');
    // 1) saare labs fetch karo
    const labs = await this.labModel.find({}, { email: 1, name: 1, tagline: 1, address: 1 }).lean();
    console.log(labs);

    const concurrency = 5;
    for (let i = 0; i < labs.length; i += concurrency) {
      const chunk = labs.slice(i, i + concurrency);
      await Promise.allSettled(
        chunk.map(async (ls: any) => {
          try {
            const labId = String(ls._id); // ✅ use _id
            const recipients: string[] = ls.email ? [ls.email] : []; // ✅ use email instead of reportEmails

            if (!recipients.length) {
              this.logger.warn(`No recipients for lab ${labId}`);
              return;
            }

            // 2) summary + branding
            const summary = await this.dashboard.getDailySummary(labId);
            console.log(summary);
            const branding = {
              name: ls.name || 'LabFlow',
              tagline: ls.tagline || 'Diagnostic Management System',
              address: ls.address || '',
              website: 'www.labflow.nurrix.com',
              phone: '+92 (345) 436-9532',
            };
           // console.log(branding);

            // 3) PDF
            const pdf = await this.pdf.generateDailySummaryPDF(summary, branding);
           // console.log(pdf);
            // 4) Send email
            await Promise.all(
              recipients.map((to) => this.mailer.sendDailySummaryEmail(to, pdf))
            );

           // this.logger.log(`✅ Daily summary sent for lab ${labId} → ${recipients.join(', ')}`);
          } catch (e) {
            this.logger.error(`❌ Failed daily summary for lab ${ls?._id}`, e as any);
          }
        })
      );
    }
  }
}
