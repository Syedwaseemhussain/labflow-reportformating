import { Controller, Get, Post, Patch, Delete, Body, Param, Req, UseGuards, UnauthorizedException } from "@nestjs/common";
import { LabStaffDoctorService } from "./labstaff_doctor.service";
import { CreateLabStaffDoctorDto, UpdateLabStaffDoctorDto } from "./dto/labstaff_doctor.dto";
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';

import { CurrentUser } from '@modules/authentication/auth/current-user.decorator';
import { RequirePermissions } from "@/shared/common/decorators/require-permission.decorator";
import { PermissionsGuard } from "@/shared/common/guards/permissions.guard";

function extractLabId(user: any): string {
  if (!user?.labId) {
    throw new UnauthorizedException('labId missing in JWT');
  }
  return user.labId;
}

@UseGuards(JwtAuthGuard, PermissionsGuard)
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
  @RequirePermissions(['add_staff_doctor'])
  async create(@CurrentUser() user: any, @Body() dto: CreateLabStaffDoctorDto) {
    const labId = extractLabId(user);
    return this.doctorService.create(labId, dto);
  }

  @Patch(":id")
  @RequirePermissions(['edit_staff_doctor'])
  async update(
    @CurrentUser() user: any,
    @Param("id") id: string,
    @Body() dto: UpdateLabStaffDoctorDto
  ) {
    const labId = extractLabId(user);
    return this.doctorService.update(labId, id, dto);
  }

  @Delete(":id")
  @RequirePermissions(['delete_staff_doctor'])
  async remove(@CurrentUser() user: any, @Param("id") id: string) {
    const labId = extractLabId(user);
    return this.doctorService.remove(labId, id);
  }
}
