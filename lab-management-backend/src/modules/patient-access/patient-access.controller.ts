import {
  Controller, Post, Get, Param, UseGuards, Body, BadRequestException, NotFoundException,
  UnauthorizedException,
  Req,
  Query,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { PatientAccessService } from './patient-access.service';
import { LoginPatientDto } from './dto/login-patient.dto';
import { GeneratePinDto, BatchAccessPinsDto } from './dto/generate-pin.dto';
import { PatientAccess } from './schemas/patient-access.schema';
import { JwtAuthGuard } from '../../shared/common/guards/jwt-auth.guard';
import { Throttle } from '@nestjs/throttler';
import { Public } from '@/shared/common/decorators/public.decorator';

@Controller('patient-access')
export class PatientAccessController {
  constructor(
    private readonly patientAccessService: PatientAccessService,

    @InjectModel(PatientAccess.name)
    private readonly patientAccessModel: Model<PatientAccess>,
  ) { }

  // 🟢 For patient slip login\
  @Throttle({ default: { limit: 5, ttl: 60 } })
  @Public()
  @Post('login-slip')
  async loginSlip(@Body() dto: LoginPatientDto) {
    const { patientId, pin } = dto;
    if (!patientId || !pin) {
      throw new BadRequestException('Patient ID and PIN are required');
    } //  console.log("🔐 Login DTO", dto);

    return this.patientAccessService.loginViaSlip(patientId, pin);
  }

  // 🟢 Generate a new PIN (e.g., from invoice creation or manual admin trigger)
  @Public()
  @Post('generate-pin')
  async generateAccessPin(@Body() dto: GeneratePinDto) {
    const { patientId, labId, invoiceId } = dto;

    if (!patientId || !labId) {
      throw new BadRequestException('patientId and labId are required');
    }

    return this.patientAccessService.generateAccessPin(patientId, labId, invoiceId);
  }

  // 🟢 Get access pin by invoice ID
  @Public()
  @Get('by-invoice/:invoiceId')
  async getAccessPinByInvoice(@Param('invoiceId') invoiceId: string) {
    const record = await this.patientAccessModel.findOne({ createdByInvoiceId: invoiceId });
    if (!record) throw new NotFoundException('Access Pin not found');
    return { accessPin: record.accessPin };
  }

  // ---- Login via Patient report   / Access Patient on Report
  //@Public()
  @Get('by-patient/:patientId')
  @UseGuards(JwtAuthGuard)
  async getAccessPinByPatient(
    @Param('patientId') patientId: string,
    @Req() req
  ) {
    const labId = req.user.labId;

    if (!labId) {
      throw new UnauthorizedException('Lab context missing');
    }

    return this.patientAccessService.getAccessPinByPatientId(patientId, labId);
  }


  // Batch access pins endpoint
  @UseGuards(JwtAuthGuard)
  @Post('batch-access-pins')
  async getBatchAccessPins(
    @Body() dto: BatchAccessPinsDto,
    @Req() req: any
  ) {
    const labId = req.user.labId;
    return await this.patientAccessService.getBatchAccessPins(dto.patientIds, labId);
  }
}
