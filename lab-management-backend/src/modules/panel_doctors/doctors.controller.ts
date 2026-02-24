import {
  Controller,
  Post,
  Get,
  Delete,
  Patch,
  Param,
  Body,
  Req,
  UseGuards,
  Query,
  NotFoundException,
} from '@nestjs/common';

import { DoctorsService } from './doctors.service';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { AddDoctorPaymentDto } from './dto/add-doctor-payment.dto';
import { Doctor } from './schemas/doctor.schema';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@/shared/common/guards/permissions.guard';
import { RequirePermissions } from '@/shared/common/decorators/require-permission.decorator';

@Controller('doctors')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) { }

  /**
   * ✅ Create a new doctor securely under the logged-in lab
   * Uses labId and labShortCode from JWT (req.user)
   */
  @Post()
  @RequirePermissions(['add_referral'])
  async createDoctor(@Body() dto: CreateDoctorDto, @Req() req) {
    return this.doctorsService.create(dto, req.user);
  }

  /**
   * ✅ Get all doctors for the current lab
   * Ensures data is filtered by user.labId
   */
  @Get()
  //@RequirePermissions(['view_doctor_referrals'])
  findAll(
    @Req() req,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.doctorsService.findAll(req.user, startDate, endDate);
  }

  /**
   * ✅ Get a single doctor by doctorId with optional date filters
   * Checks labId to avoid cross-tenant access
   */
  @Get('by-id/:doctorId')
  @RequirePermissions(['view_doctor_referrals'])
  async findOne(
    @Req() req,
    @Param('doctorId') doctorId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const doctor = await this.doctorsService.findOne(doctorId, req.user, startDate, endDate);
    if (!doctor) {
      throw new NotFoundException('Doctor not found');
    }
    return doctor;
  }

  /**
   * ✅ Delete doctor securely within the current lab
   * Uses labId to prevent other labs from deleting this record
   */
  @Delete(':id')
  @RequirePermissions(['delete_referral'])
  delete(@Param('id') id: string, @Req() req) {
    return this.doctorsService.deleteById(id, req.user);
  }

  /**
   * ✅ Update doctor info securely
   * Only the owning lab can update the doctor
   */
  @Patch(':id')
  @RequirePermissions(['edit_referral'])
  update(
    @Param('id') id: string,
    @Body() updateDoctorDto: Partial<CreateDoctorDto>,
    @Req() req
  ): Promise<Doctor> {
    return this.doctorsService.update(id, updateDoctorDto, req.user);
  }

  /**
   * ✅ Add a commission payment for a doctor
   * `doctorId` is scoped to the current lab internally in service
   */
  @Post('payments')
  @UseGuards(JwtAuthGuard)
  async addPayment(@Body() paymentDto: AddDoctorPaymentDto, @Req() req) {
    return this.doctorsService.addPayment(paymentDto, req.user);
  }

  /**
   * ✅ Get summary of all doctor referrals and commissions for the lab
   */
  /**
   * ✅ Get doctor referrals summary with optional date filtering
   * Used for dashboard/analytics summaries
   */
  @Get('referrals/summary')
  @UseGuards(JwtAuthGuard)
  async getReferralSummary(
    @Req() req,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.doctorsService.getDoctorReferrals(req.user, startDate, endDate);
  }

}