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

  //---------------- Super Admin Access------------------------------------------

  @Get('admin/all')
  @UseGuards(JwtAuthGuard, SuperAdminAuthGuard)
  async getAllLabs(
    @Query('search') search: string = '',
    @Query('status') status: string = ''
  ) {
    return this.labService.getAllLabsForAdmin(search, status);
  }

  // Get lab stats for dashboard
  @Get('admin/stats')
  @UseGuards(JwtAuthGuard, SuperAdminAuthGuard)
  async getLabStats() {
    return this.labService.getLabStatsForAdmin();
  }

  // Update lab status (activate/suspend)
  @Patch('admin/:id')
  @UseGuards(JwtAuthGuard, SuperAdminAuthGuard)
  async updateLab(
    @Param('id') id: string,
    @Body() updates: any
  ) {
    return this.labService.updateLab(id, updates);
  }

  // Delete a lab
  @Delete('admin/:id')
  @UseGuards(JwtAuthGuard, SuperAdminAuthGuard)
  async deleteLab(@Param('id') id: string) {
    return this.labService.deleteLab(id);
  }

}
