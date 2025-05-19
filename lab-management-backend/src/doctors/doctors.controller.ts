import { Controller, Post, Get, Delete, Patch, Param, Body, Req, UseGuards, Query } from '@nestjs/common';import { DoctorsService } from './doctors.service';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { Doctor } from './schemas/doctor.schema';
import { Injectable, NotFoundException } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AddDoctorPaymentDto } from './dto/add-doctor-payment.dto';
import { FinancialOverviewDto } from './dto/financial-overview.dto';



@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async createDoctor(@Body() dto: CreateDoctorDto, @Req() req) {
    return this.doctorsService.create(dto, req.user);
  }


  @UseGuards(JwtAuthGuard)
  @Get()
  findAll(@Req() req) {
    const labId = req.user.labId; // ✅ Properly extract labId
    return this.doctorsService.findAll(labId); // ✅ Now pass it cleanly
  }



  @UseGuards(JwtAuthGuard)
  @Get('by-id/:doctorId')
  async findOne(
    @Param('doctorId') doctorId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const doctor = await this.doctorsService.findOne(doctorId, startDate, endDate);
    if (!doctor) {
      throw new NotFoundException('Doctor not found');
    }
    return doctor;
  }





  @Delete(':id')
  @UseGuards(JwtAuthGuard)
    delete(@Param('id') id: string) {
      return this.doctorsService.deleteById(id);
    }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
    update(
      @Param('id') id: string,
      @Body() updateDoctorDto: Partial<CreateDoctorDto>
    ): Promise<Doctor> {
      return this.doctorsService.update(id, updateDoctorDto);
    }

  @Post('payments')
  @UseGuards(JwtAuthGuard)
  async addPayment(@Body() paymentDto: AddDoctorPaymentDto) {
    return this.doctorsService.addPayment(paymentDto);
  }

  @Get('referrals')
  @UseGuards(JwtAuthGuard)
  async getDoctorReferrals(@Req() req) {
    const labId = req.user.labId; // 🏥 Lab ka filter
    return this.doctorsService.getDoctorReferrals(labId);
  }






}
