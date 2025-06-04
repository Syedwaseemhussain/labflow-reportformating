import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  Get,
  Param,
  Patch,
  Query
} from '@nestjs/common';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
import { TestResultsService } from './test-results.service';
import { CreateTestResultDto } from './dto/create-test-result.dto';
import { UpdateTestResultDto } from './dto/update-test-result.dto';

@Controller('test-results')
@UseGuards(JwtAuthGuard)
export class TestResultsController {
  constructor(private readonly testResultsService: TestResultsService) {}

  @Post()
  async create(@Body() dto: CreateTestResultDto, @Req() req: any) {
    const user = req.user;
    return this.testResultsService.create(dto, user);
  }

  @Get('by-patient-test/:id')
  async getResultsByPatientTest(@Param('id') id: string, @Req() req) {
    return this.testResultsService.getByPatientTest(id, req.user.labId);
  }

  @Patch(':id')
  async updateTestResult(
    @Param('id') id: string,
    @Body() dto: UpdateTestResultDto,
    @Req() req: any
  ) {
    return this.testResultsService.updateTestResult(id, dto, req.user);
  }

  @Get(':id')
  async getSingleReport(@Param('id') id: string, @Req() req) {
    return this.testResultsService.getReportById(id, req.user.labId);
  }

  @Get('/reports/all')
  async getAllReports(@Req() req) {
    return this.testResultsService.getReportablePatientTests(req.user.labId);
  }

  @Get('by-patient/:patientId')
  async getReportsByPatient(@Param('patientId') patientId: string, @Req() req) {
    return this.testResultsService.getReportsByPatient(patientId, req.user.labId);
  }
}
