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
import { PatientJwtAuthGuard } from '@/shared/common/guards/patient-jwt-auth.guard';


@Controller('test-results')
export class TestResultsController {
  constructor(private readonly testResultsService: TestResultsService) {}


  @UseGuards(PatientJwtAuthGuard)
    @Get('by-patient-self')
    async getPatientOwnResults(@Req() req) {
      console.log("Decoded patient user:", req.user);
      return this.testResultsService.getReportsSelfPatient(req.user.id, req.user.labId);
    }

  @UseGuards(PatientJwtAuthGuard)
  @Get('self/:id')
    async getSelfReportById(
      @Param('id') reportId: string,
      @Req() req: any
    ) {
      return this.testResultsService.getSelfReportById(
        reportId,
        req.user.id,
        req.user.labId
      );
    }


  @UseGuards(JwtAuthGuard)
  @Post()
  async create(@Body() dto: CreateTestResultDto, @Req() req: any) {
    const user = req.user;
    return this.testResultsService.create(dto, user);
  }

  @UseGuards(JwtAuthGuard)
  @Get('/reports')
    async getPaginatedReports(
      @Req() req,
      @Query('page') page: number = 1,
      @Query('limit') limit: number = 20,
      @Query('status') status?: string,
      @Query('search') search?: string,
      @Query('startDate') startDate?: string,
      @Query('endDate') endDate?: string,
    ) {
      return this.testResultsService.getReportsPaginated(
        req.user.labId,
        { page, limit, status, search, startDate, endDate }
      );
    }

  @UseGuards(JwtAuthGuard)
  @Get('by-patient-test/:id')
  async getResultsByPatientTest(@Param('id') id: string, @Req() req) {
    return this.testResultsService.getByPatientTest(id, req.user.labId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('by-patient/:patientId')
    async getReportsByPatient(@Param('patientId') patientId: string, @Req() req) {
      return this.testResultsService.getReportsByPatient(patientId, req.user.labId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  async updateTestResult(
    @Param('id') id: string,
    @Body() dto: UpdateTestResultDto,
    @Req() req: any
  ) {
    return this.testResultsService.updateTestResult(id, dto, req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  async getSingleReport(@Param('id') id: string, @Req() req) {
    return this.testResultsService.getReportById(id, req.user.labId);
  }







}
