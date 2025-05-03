import { Controller, Post, Body, Get, Param, Query, Patch, UseGuards, Req } from '@nestjs/common';
import { PatientTestService } from './patient-test.service';
import { CreatePatientTestDto, UpdateStatusDto } from './dto/create-patient-test.dto';
import { PatientTest } from './schemas/patient-test.schema';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';


@Controller('patient-test')
export class PatientTestController {
  constructor(private readonly testService: PatientTestService) {}

  @Post()
  async create(@Body() test: CreatePatientTestDto): Promise<PatientTest> {
    console.log('💡 Incoming PatientTest Payload:', test);
    return this.testService.create(test);
  }

  @Get('by-patient/:patientId')
  async getByPatient(@Param('patientId') patientId: string) {
    return this.testService.getTestsByPatient(patientId);
  }

  @Get('by-lab')
  async getByLab(@Query('labId') labId: string) {
    return this.testService.getTestsByLab(labId);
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
