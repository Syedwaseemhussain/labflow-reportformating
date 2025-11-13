import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { OwnerDashboardService } from './owner_dashboard.service';
import { PDFService } from './pdf.service';
import { MailerService } from '@modules/notifications/mailer/mailer.service';
import { InjectModel } from '@nestjs/mongoose';
import { LabSettings, LabSettingsDocument } from '@modules/laboratories/lab-settings/schemas/lab-settings.schema';
import { Lab, LabDocument } from '@modules/laboratories/labs/schemas/labs.schema';
import { User, UserDocument } from '@/modules/user-management/users/schemas/user.schema';
import { Model } from 'mongoose';


@Injectable()
export class OwnerDashboardScheduler {
  private readonly logger = new Logger(OwnerDashboardScheduler.name);

  constructor(
    private readonly dashboard: OwnerDashboardService,
    private readonly summaryService: PDFService,
    private readonly mailer: MailerService,
    @InjectModel(LabSettings.name) private readonly labSettings: Model<LabSettingsDocument>,
    @InjectModel(Lab.name) private readonly labModel: Model<LabDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,

  ) { }

  // 🔥 TESTING KE LIYE - Har minute
  //@Cron(CronExpression.EVERY_MINUTE)
  // 🚀 PRODUCTION KE LIYE - Comment above and uncomment below
  // for debugin every 2 minute mail
//  @Cron('*/2 * * * *', { timeZone: 'Asia/Karachi' })
// 24 hour mail
  @Cron('59 23 * * *', { timeZone: 'Asia/Karachi' })
  async sendAllLabsDailySummary() {
    this.logger.debug('⏰ Cron job triggered...');

    // Testing ke liye limit lagayein
    const labs = await this.labModel.find(
      { owner: { $exists: true } },
      { owner: 1, name: 1, tagline: 1, address: 1 }
    ).lean();

    if (!labs.length) {
      this.logger.warn('⚠️ No labs with email found');
      return;
    }

    const concurrency = 2;
    for (let i = 0; i < labs.length; i += concurrency) {
      const chunk = labs.slice(i, i + concurrency);
      await Promise.allSettled(
        chunk.map(async (ls: any) => {
          try {
            const labId = String(ls._id);
            const owner = await this.userModel.findById(ls.owner, { email: 1 });
            const recipients: string[] = owner?.email ? [owner.email] : [];


            if (!recipients.length) {
              this.logger.warn(`No recipients for lab ${labId}`);
              return;
            }

            // 2) summary + branding
            const summary = await this.dashboard.getDailySummary(labId);
            const branding = {
              name: ls.name || 'LabFlow',
              tagline: ls.tagline || 'LabFlow  Management System',
              address: ls.address || '',
              website: 'www.labflow.nurrix.com',
              phone: '+92 (345) 436-9532',
            };

            // 3) HTML generate karo
            const html = this.summaryService.generateDailySummaryHTML(summary, branding);

            // 4) Send email - ✅ NAYA METHOD USE KAREIN
            await Promise.all(
              recipients.map((to) =>
                this.mailer.sendDailySummaryHTMLEmail(  // ✅ YEH CHANGE KAREIN
                  to,
                  '📊 Daily Summary Report',
                  html
                )
              )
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