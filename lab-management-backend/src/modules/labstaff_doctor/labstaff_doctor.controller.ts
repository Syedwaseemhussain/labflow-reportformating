import { Controller, Get, Post, Patch, Delete, Body, Param, Req, UseGuards } from "@nestjs/common";
import { LabStaffDoctorService } from "./labstaff_doctor.service";
import { CreateLabStaffDoctorDto, UpdateLabStaffDoctorDto } from "./dto/labstaff_doctor.dto";
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';

import { CurrentUser } from '@modules/authentication/auth/current-user.decorator';


function extractLabId(user: any): string {
  return user.labId || user.lab?._id;
}

@UseGuards(JwtAuthGuard)
@Controller("labstaff-doctors")
export class LabStaffDoctorController {
  constructor(private readonly doctorService: LabStaffDoctorService) { }

  @Get()
  async getAll(@CurrentUser() user: any) {
    const labId = extractLabId(user);
    if (!labId) throw new Error('Missing labId from JWT!');
    return this.doctorService.findAllByLab(labId);
  }

  @Post()
  async create(@CurrentUser() user: any, @Body() dto: CreateLabStaffDoctorDto) {
    const labId = extractLabId(user);
    return this.doctorService.create(labId, dto);
  }

  @Patch(":id")
  async update(
    @CurrentUser() user: any,
    @Param("id") id: string,
    @Body() dto: UpdateLabStaffDoctorDto
  ) {
    const labId = extractLabId(user);
    return this.doctorService.update(labId, id, dto);
  }

  @Delete(":id")
  async remove(@CurrentUser() user: any, @Param("id") id: string) {
    const labId = extractLabId(user);
    return this.doctorService.remove(labId, id);
  }
}
