import { Controller, Post, Body, UseGuards, Req, Get, Param, Patch } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TestResultsService } from './test-results.service';
import { CreateTestResultDto } from './dto/create-test-result.dto';
import { UpdateTestResultDto } from './dto/update-test-result.dto';

@Controller('test-results')
@UseGuards(JwtAuthGuard)
export class TestResultsController {
  constructor(private readonly testResultsService: TestResultsService) {}

  @Post()
  async create(
    @Body() dto: CreateTestResultDto,
    @Req() req: any
  ) {
        //console.log("🚀 Incoming TestResult Payload:", dto);

    const user = req.user;
    return this.testResultsService.create(dto, user);
  }

  @Get('by-patient-test/:id')
  @UseGuards(JwtAuthGuard)
  async getResultsByPatientTest(@Param('id') id: string, @Req() req) {
    return this.testResultsService.getByPatientTest(id, req.user.labId);
  }


     @Patch(':id')
    @UseGuards(JwtAuthGuard)
    async updateTestResult(
      @Param('id') id: string,
      @Body() dto: UpdateTestResultDto,
      @Req() req: any  // ya apka @CurrentUser() custom decorator, dono chalega
    ) {
         console.log("HIT PATCH /test-results/", id);
      return this.testResultsService.updateTestResult(id, dto, req.user);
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

    // Get all reports for a single patient
    @Get('by-patient/:patientId')
    @UseGuards(JwtAuthGuard)
    async getReportsByPatient(@Param('patientId') patientId: string, @Req() req) {
      const labId = req.user.labId;
      return this.testResultsService.getReportsByPatient(patientId, labId);
    }





}
