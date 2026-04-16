import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ReferralPartnersService } from '../referral-partners.service';

@Injectable()
export class CommissionCalculationCron {
  private readonly logger = new Logger(CommissionCalculationCron.name);

  constructor(private readonly service: ReferralPartnersService) {}

  @Cron('0 3 1 * *') // 1st of every month at 3 AM
  async handleMonthlyCommission() {
    this.logger.log('Starting monthly commission calculation...');

    try {
      const result = await this.service.calculateCommissions();
      this.logger.log(
        `Monthly commission done: ${result.created} records, ${result.errors} errors`,
      );
    } catch (error: any) {
      this.logger.error(`Monthly commission failed: ${error.message}`);
    }
  }
}
