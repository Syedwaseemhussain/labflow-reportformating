import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { LabUsageService } from '../lab-usage.service';

@Injectable()
export class LabUsageCron {
    private readonly logger = new Logger(LabUsageCron.name);

    constructor(
        private readonly labUsageService: LabUsageService,
    ) { }

    @Cron('0 2 * * *') // Every day at 2 AM
    async handleDailyUpdate() {
        this.logger.log('Starting daily lab usage update...');

        try {
            const result = await this.labUsageService.updateAllLabsUsage();
            this.logger.log(`Daily update complete: ${result.updated} labs updated`);
        } catch (error: any) {
            this.logger.error(`Daily update failed: ${error.message}`);
        }
    }
}
