import { Controller, Post, Body, Get, Param, Query, Patch, UseGuards, Req } from '@nestjs/common';
import { PatientTestService } from './patient-test.service';
import { CreatePatientTestDto, UpdateStatusDto } from './dto/create-patient-test.dto';
import { PatientTest } from './schemas/patient-test.schema';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';


@Controller('patient-test')
export class PatientTestController {
  constructor(private readonly testService: PatientTestService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Body() test: CreatePatientTestDto, @Req() req): Promise<PatientTest> {
    return this.testService.create(test, req.user);
  }


  @Get('by-patient/:patientId')
  @UseGuards(JwtAuthGuard)
  async getByPatient(@Param('patientId') patientId: string, @Req() req) {
    return this.testService.getTestsByPatient(patientId, req.user.labId);
  }


  @Get("/by-lab")
  @UseGuards(JwtAuthGuard)
  async getTestsByLab(
    @Req() req,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.testService.getTestsByLab(req.user.labId, startDate, endDate);
  }



  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateStatusDto,
    @Req() req
  ) {
    return this.testService.updateStatus(id, dto.status, req.user.labId);
  }



}
