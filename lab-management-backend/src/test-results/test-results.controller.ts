import { Controller, Post, Body, UseGuards, Req, Get, Param, Patch } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TestResultsService } from './test-results.service';
import { CreateTestResultDto } from './dto/create-test-result.dto';
import { UpdateDoctorRemarksDto } from './dto/update-doctor-remarks.dto';

@Controller('test-results')
@UseGuards(JwtAuthGuard)
export class TestResultsController {
  constructor(private readonly testResultsService: TestResultsService) {}

  @Post()
  async create(
    @Body() dto: CreateTestResultDto,
    @Req() req: any
  ) {
        console.log("🚀 Incoming TestResult Payload:", dto);

    const user = req.user;
    return this.testResultsService.create(dto, user);
  }

  @Get('by-patient-test/:id')
  @UseGuards(JwtAuthGuard)
  async getResultsByPatientTest(@Param('id') id: string, @Req() req) {
    return this.testResultsService.getByPatientTest(id, req.user.labId);
  }





  @Patch(':patientTestId')
    @UseGuards(JwtAuthGuard)
    async updateDoctorRemarks(
      @Param('patientTestId') patientTestId: string,
      @Body() remarksDto: UpdateDoctorRemarksDto,
      @Req() req: any
    ) {

      return this.testResultsService.updateDoctorRemarks(patientTestId, remarksDto, req.user);
    }



    @Get(':id')
    @UseGuards(JwtAuthGuard)
    async getSingleReport(@Param('id') id: string, @Req() req) {
      const labId = req.user.labId;
      return this.testResultsService.getReportById(id, labId);
    }

    @Get('/reports/all')
    @UseGuards(JwtAuthGuard)
    async getAllReports(@Req() req) {
      return this.testResultsService.getReportablePatientTests(req.user.labId);
    }




}
