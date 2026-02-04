import { Body, Controller, Post, Patch, Get, UseGuards, Req, BadRequestException, Query, Param, NotFoundException } from '@nestjs/common';
import { PatientService } from './patients.service';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { PatientJwtAuthGuard } from '@shared/common/guards/patient-jwt-auth.guard';

import { generateSmartShortCode } from '@shared/common/utils/generateShortCode';
import { CurrentUser } from '@modules/authentication/auth/current-user.decorator';
import { PermissionsGuard } from '@/shared/common/guards/permissions.guard';
import { RequirePermissions } from '@/shared/common/decorators/require-permission.decorator';
import { Types } from 'mongoose';


@Controller('patients')
export class PatientController {
  constructor(private readonly patientService: PatientService) { }

  // --------------- Patient Portal -------------
  @UseGuards(PatientJwtAuthGuard)
  @Get('self')
  async getSelfPatientProfile(@Req() req) {
    return this.patientService.findByPatientId(req.user.id, req.user.labId);
  }




  @Post()
  @UseGuards(JwtAuthGuard, PermissionsGuard) // ✅ ADD PermissionsGuard
  @RequirePermissions(['add_patient']) // ✅ ADD this
  async registerPatient(@Body() body: CreatePatientDto, @CurrentUser() user: any) {
    const { labId, labShortCode } = user;

    if (!labId) {
      throw new Error('Missing labId from JWT!');
    }

    // const patientId = `${labShortCode}-PAT-${Math.floor(1000 + Math.random() * 9000)}`;
    // const { patientId: _patientId, ...safeBody } = body;

    // LabFlow SaaS convention: field name should be labId
    const finalPayload = {
      ...body,
      labId: user.labId, // ✅ (not "lab")
      //patientId,         // ✅ generated
    };

    // Service me sari duplicate checking ho rahi hai
    return this.patientService.create(finalPayload);
  }

  @Post('quick-test')
  @UseGuards(JwtAuthGuard, PermissionsGuard) // ✅ ADD PermissionsGuard
  @RequirePermissions(['add_patient']) // ✅ ADD this
  async registerFull(
    @Body() body: { patient: any; tests: any[]; invoice: any },
    @CurrentUser() user: any,
  ) {

    const { labId, labShortCode } = user;
    return this.patientService.quickTest(body, labId, labShortCode, user);
  }


  @Get('by-lab/:labId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(['view_patients'])
  async getPatients(
    @Req() req,
    @Query('page') page = '1',
    @Query('pageSize') pageSize = '25',
    @Query('search') search = '',
    @Query('sort') sort = 'fullName',
    @Query('order') order: 'asc' | 'desc' = 'asc',
  ) {
    return this.patientService.getByLabPaginated(
      req.user.labId,
      Number(page),
      Number(pageSize),
      search,
      sort,
      order,
    );
  }

  @Get('search')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(['view_patients'])
  async searchPatient(@Query('query') query: string, @Req() req) {
    return this.patientService.searchPatientByAny(query, req.user.labId);
  }
  @Get('suggestions')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(['view_patients'])
  async suggestPatients(@Query('q') query: string, @Req() req) {
    return this.patientService.suggestPatients(query, req.user.labId);
  }

  @Get('by-patient-id/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(['view_patients'])
  async findByPatientId(@Param('id') id: string, @Req() req) {
    const patient = await this.patientService.findByPatientId(id, req.user.labId);
    if (!patient) {
      throw new NotFoundException("Patient not found");
    }
    return patient;
  }


  // --------------- Update Patient Dialog -------------
  @Patch(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(['edit_patient'])
  async updatePatient(
    @Param('id') id: string,
    @Body() updatePatientDto: UpdatePatientDto,
    @Req() req,
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid patient id');
    }

    return this.patientService.updatePatient(id, updatePatientDto, req.user.labId);
  }



}
