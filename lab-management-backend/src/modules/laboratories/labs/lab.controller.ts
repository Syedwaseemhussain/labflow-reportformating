// lab.controller.ts
import { Controller, Patch, Body, Req, UseGuards, Get, Param, Query, Delete, } from '@nestjs/common';
import { UpdateLabDto } from './dto/update-lab.dto';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
//import {PatientJwtAuthGuard} from '../../shared/common/guards/patient-jwt-auth.guard';
import { LabService } from './lab.service';
import { SuperAdminAuthGuard } from './super-admin-auth.guard';


@Controller('lab')
export class LabController {
  constructor(private readonly labService: LabService) { } // ✅ Inject LabService here

  // GET /labs/:labId/profile (or just /labs/:labId)
  //@UseGuards(PatientJwtAuthGuard) // or make this public if you want patients to access without auth
  @Get(':labId/profile')
  async getLabProfileById(@Param('labId') labId: string) {
    return this.labService.getProfile(labId);
  }



  @Get('profile')
  @UseGuards(JwtAuthGuard)
  async getLabProfileByAuth(@Req() req: any) {
    const labId = req.user.labId;
    return this.labService.getProfile(labId);
  }

  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  async updateProfile(@Body() dto: UpdateLabDto, @Req() req: any) {
    const labId = req.user.labId;
    return this.labService.updateProfile(labId, dto);
  }

}
