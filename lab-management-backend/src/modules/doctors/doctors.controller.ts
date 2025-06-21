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
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';

@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  /**
   * ✅ Create a new doctor securely under the logged-in lab
   * Uses labId and labShortCode from JWT (req.user)
   */
  @Post()
  @UseGuards(JwtAuthGuard)
  async createDoctor(@Body() dto: CreateDoctorDto, @Req() req) {
    return this.doctorsService.create(dto, req.user);
  }

  /**
   * ✅ Get all doctors for the current lab
   * Ensures data is filtered by user.labId
   */
  @Get()
  @UseGuards(JwtAuthGuard)
  findAll(@Req() req) {
    return this.doctorsService.findAll(req.user);
  }

  /**
   * ✅ Get a single doctor by doctorId with optional date filters
   * Checks labId to avoid cross-tenant access
   */
  @Get('by-id/:doctorId')
  @UseGuards(JwtAuthGuard)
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
  @UseGuards(JwtAuthGuard)
  delete(@Param('id') id: string, @Req() req) {
    return this.doctorsService.deleteById(id, req.user);
  }

  /**
   * ✅ Update doctor info securely
   * Only the owning lab can update the doctor
   */
  @Patch(':id')
  @UseGuards(JwtAuthGuard)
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