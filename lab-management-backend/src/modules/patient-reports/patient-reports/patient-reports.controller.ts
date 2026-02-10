import {
    Controller, UseGuards, Req, Get, Param
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { TestResultsService } from '@/modules/laboratories/test-results/test-results.service';
import { PatientJwtAuthGuard } from '@/shared/common/guards/patient-jwt-auth.guard';
import { ReportDto } from '@/modules/laboratories/test-results/dto/report.dto';

@Controller('patient-reports')
@UseGuards(PatientJwtAuthGuard)
export class PatientReportsController {
    constructor(private readonly testResultsService: TestResultsService) { }

    @Get('self')
    async getPatientOwnResults(@Req() req) {
        const reports = await this.testResultsService.getReportsSelfPatient(req.user.id, req.user.labId);

        // Transform manually WITHOUT the interceptor
        return plainToInstance(ReportDto, reports, {
            excludeExtraneousValues: true
        });
    }

    @Get('self/:id')
    async getSelfReportById(@Param('id') reportId: string, @Req() req: any) {
        const report = await this.testResultsService.getSelfReportById(reportId, req.user.id, req.user.labId);
        return plainToInstance(ReportDto, report, {
            excludeExtraneousValues: true
        });
    }
}