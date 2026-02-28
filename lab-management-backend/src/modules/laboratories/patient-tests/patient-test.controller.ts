import { Controller, Post, Body, Get, Param, Query, Request, Patch, UseGuards, Req, BadRequestException } from '@nestjs/common';
import { PatientTestService } from './patient-test.service';
import { CreatePatientTestDto, UpdateStatusDto } from './dto/create-patient-test.dto';
import { CancelTestDto } from './dto/cancel-test.dto';
import { PatientTest } from './schemas/patient-test.schema';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';


@Controller('patient-test')
export class PatientTestController {
  constructor(private readonly testService: PatientTestService) { }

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

  @Get('by-invoice/:invoiceNumber')
  @UseGuards(JwtAuthGuard)
  async getByInvoice(@Param('invoiceNumber') invoiceNumber: string, @Req() req) {
    return this.testService.getTestsByInvoice(invoiceNumber, req.user.labId);
  }

  @Get('by-patient/:patientId')
  @UseGuards(JwtAuthGuard)
  async getByPatient(@Param('patientId') patientId: string, @Req() req) {
    return this.testService.getTestsByPatient(patientId, req.user.labId);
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

  @Patch(':id/cancel')
  @UseGuards(JwtAuthGuard)
  async cancelTest(
    @Param('id') id: string,
    @Body() body: CancelTestDto,
    @Request() req,
  ) {
    const userId = req.user?._id;
    const labId = req.user?.labId;

    if (!labId || !userId) {
      throw new BadRequestException('Unauthorized: Missing user or lab ID.');
    }

    return this.testService.cancelTest(id, labId, userId, body.reason);
  }

  @Patch('by-patient/:patientId/cancel')
  @UseGuards(JwtAuthGuard)
  async cancelPatientTests(
    @Param('patientId') patientId: string,
    @Body() body: CancelTestDto,
    @Req() req
  ) {
    const userId = req.user?._id;
    const labId = req.user?.labId;

    if (!labId || !userId) {
      throw new BadRequestException('Unauthorized: Missing user or lab ID.');
    }

    // ✅ userId bhi pass karo
    return this.testService.cancelAllPatientTests(patientId, labId, userId, body.reason);
  }






}
