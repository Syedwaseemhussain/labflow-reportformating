// src/modules/authentication/auth/auth.cron.ts
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SessionService } from './session.service';

@Injectable()
export class AuthCronService {
    private readonly logger = new Logger(AuthCronService.name);

    constructor(private readonly sessionService: SessionService) { }

    @Cron(CronExpression.EVERY_DAY_AT_3AM)
    async cleanupExpiredSessions() {
        this.logger.log('🧹 Starting session cleanup...');

        const deletedCount = await this.sessionService.cleanupExpiredSessions();

        this.logger.log(`✅ Deleted ${deletedCount} expired sessions`);
    }
}