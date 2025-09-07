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
      //console.log("🔥 Controller create hit hua:", test, req.user);

    return this.testService.create(test, req.user);
  }

  @Get("by-lab")
  @UseGuards(JwtAuthGuard)
  async getTestsByLab(
    @Req() req,
    @Query("page") page: number = 1,
    @Query("limit") limit: number = 20,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
    @Query("status") status?: string,
    @Query("search") search?: string,

  ) {
      return this.testService.getPaginatedTestsByLab(
      req.user.labId,
       { startDate, endDate, status, search },
        page,
        limit
      );

  }



  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateStatusDto,
    @Req() req
  ) {
    return this.testService.updateStatus(id, dto.status, req.user.labId, dto.printedOnly);
  }

  @Get('by-patient/:patientId')
  @UseGuards(JwtAuthGuard)
  async getByPatient(@Param('patientId') patientId: string, @Req() req) {
       return this.testService.getTestsByPatient(patientId, req.user.labId);
  }

}
