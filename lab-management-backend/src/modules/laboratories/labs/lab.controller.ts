// lab.controller.ts
import { Controller, Patch, Body, Req, UseGuards, Get } from '@nestjs/common';
import { UpdateLabDto } from './dto/update-lab.dto';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
import { LabService } from './lab.service';

@Controller('lab')
@UseGuards(JwtAuthGuard)
export class LabController {
  constructor(private readonly labService: LabService) {} // ✅ Inject LabService here

  @Get('profile')
  async getLabProfile(@Req() req: any) {
    const labId = req.user.labId;
    return this.labService.getProfile(labId);
  }

  @Patch('profile')
  async updateProfile(@Body() dto: UpdateLabDto, @Req() req: any) {
    const labId = req.user.labId;
    return this.labService.updateProfile(labId, dto);
  }

}
