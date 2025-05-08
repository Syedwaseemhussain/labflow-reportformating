// src/lab-tests/lab-test.controller.ts

import { Controller, Post, Query, Get, Body, Param, Patch, Delete, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { LabTestService } from './lab-tests.service';
import { CreateLabTestDto } from './dto/create-lab-test.dto';
import { UpdateLabTestDto } from './dto/update-lab-test.dto';
import { ImportGlobalTestDto } from './dto/import-global-test.dto';


@Controller('lab-tests')
@UseGuards(JwtAuthGuard)
export class LabTestController {
  constructor(private readonly labTestService: LabTestService) {}


  @Post('copy-from-global')
  @UseGuards(JwtAuthGuard)
  async copyFromGlobal(@Body()body: any, @Req() req) {
    const labId = req.user.labId;
    return this.labTestService.copyGlobalTestsToLab(labId);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  async getAllLabTests(@Req() req) {
    const labId = req.user.labId;
    return this.labTestService.getLabTests(labId);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  async addCustomTest(@Req() req, @Body() body: CreateLabTestDto) {
    const labId = req.user.labId;
    return this.labTestService.addCustomTest(labId, body);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  async updateTest(@Req() req, @Param('id') id: string, @Body() body: UpdateLabTestDto) {
    const labId = req.user.labId;
    return this.labTestService.updateLabTest(labId, id, body);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async deleteTest(@Req() req, @Param('id') id: string) {
    const labId = req.user.labId;
    return this.labTestService.deleteLabTest(labId, id);
  }


 @UseGuards(JwtAuthGuard)
  @Post('import-global')
  async importSingleGlobalTest(@Body() body: ImportGlobalTestDto, @Req() req) {
    const labId = req.user.labId;
    const { globalTestId } = body;
    return this.labTestService.importSingleGlobalTest(globalTestId, labId);
  }

 @Get('imported-global-ids')
 @UseGuards(JwtAuthGuard)
 async getImportedGlobalTestIds(@Req() req) {
   const labId = req.user.labId;
   return this.labTestService.getImportedGlobalTestIds(labId); // ✅ clean service call
 }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  async getLabTestById(@Param('id') id: string) {
    return this.labTestService.getLabTestById(id);
  }



}
