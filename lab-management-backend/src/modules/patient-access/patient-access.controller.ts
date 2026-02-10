import {
  Controller, Post, Get, Param, UseGuards, Body, BadRequestException, NotFoundException,
  UnauthorizedException,
  Req,
  Res,
  UseInterceptors,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Throttle } from '@nestjs/throttler';

import { PatientAccessService } from './patient-access.service';
import { LoginPatientDto } from './dto/login-patient.dto';
import { GeneratePinDto, BatchAccessPinsDto } from './dto/generate-pin.dto';
import { PatientAccess } from './schemas/patient-access.schema';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard'; // Assuming this is LAB STAFF guard
import { PatientJwtAuthGuard } from '@/shared/common/guards/patient-jwt-auth.guard';
import { Public } from '@/shared/common/decorators/public.decorator';

@Controller('patient-access')
@UseInterceptors(ClassSerializerInterceptor) // Optional: hide sensitive fields
export class PatientAccessController {
  constructor(
    private readonly patientAccessService: PatientAccessService,
    @InjectModel(PatientAccess.name)
    private readonly patientAccessModel: Model<PatientAccess>,
  ) { }

  // ==================== PUBLIC ROUTES (PATIENT ACCESS) ====================

  // 🟢 Patient slip login (Public - no authentication needed)
  @Throttle({ default: { limit: 5, ttl: 60 } }) // Prevent brute force
  @Post('login-slip')
  @Public()
  async loginSlip(@Body() dto: LoginPatientDto, @Res() res) {
    const { token, patientId, name } =
      await this.patientAccessService.loginViaSlip(dto.patientId, dto.pin);

    // Set secure cookie for patient portal
    res.cookie('patient_access', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      path: '/', // Available on all routes
    });

    return res.json({
      message: 'Access granted',
      patientId,
      name,
      token, // header fallback for environments where cookies are blocked
    });
  }

  // ==================== PROTECTED ROUTES (LAB STAFF ONLY) ====================

  // 🟢 Get access pin by patient ID (Lab staff only)
  @Get('by-patient/:patientId')
  @UseGuards(JwtAuthGuard) // Lab staff guard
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

  // 🟢 Generate a new PIN (Lab staff only)
  @Post('generate-pin')
  @UseGuards(JwtAuthGuard) // Lab staff guard
  async generateAccessPin(@Body() dto: GeneratePinDto, @Req() req) {
    const labId = req.user.labId;

    return this.patientAccessService.generateAccessPin(
      dto.patientId,
      labId,
      dto.invoiceId
    );
  }

  // 🟢 Get access pin by invoice ID (Lab staff only)
  @Get('by-invoice/:invoiceId')
  @UseGuards(JwtAuthGuard) // Lab staff guard
  async getAccessPinByInvoice(@Param('invoiceId') invoiceId: string) {
    const record = await this.patientAccessModel.findOne({
      createdByInvoiceId: invoiceId
    }).select('accessPin patientId'); // Only return needed fields

    if (!record) {
      throw new NotFoundException('Access Pin not found');
    }

    return {
      accessPin: record.accessPin,
      patientId: record.patientId // Include patientId for reference
    };
  }

  // 🟢 Batch access pins (Lab staff only)
  @Post('batch-access-pins')
  @UseGuards(JwtAuthGuard) // Lab staff guard
  async getBatchAccessPins(
    @Body() dto: BatchAccessPinsDto,
    @Req() req: any
  ) {
    const labId = req.user.labId;
    return await this.patientAccessService.getBatchAccessPins(dto.patientIds, labId);
  }

  // ==================== PROTECTED ROUTES (PATIENT ONLY) ====================
  // Optional: Add patient-specific routes if needed

  // 🟢 Patient gets their own access info
  @Get('my-access')
  @UseGuards(PatientJwtAuthGuard) // Patient guard you created
  async getMyAccessInfo(@Req() req) {
    const patientId = req.user.id;
    const labId = req.user.labId;

    return this.patientAccessService.getAccessPinByPatientId(patientId, labId);
  }

  // 🟢 Patient logout (clear cookie)
  @Post('logout')
  @UseGuards(PatientJwtAuthGuard)
  async logout(@Res() res) {
    res.clearCookie('patient_access', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      path: '/',
    });

    return res.json({ message: 'Logged out successfully' });
  }
}
