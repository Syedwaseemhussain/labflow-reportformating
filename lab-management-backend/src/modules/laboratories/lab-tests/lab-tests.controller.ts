import {
  Controller,
  Post,
  Query,
  Get,
  Body,
  Param,
  Patch,
  Delete,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';
import { LabTestService } from './lab-tests.service';
import { CreateLabTestDto } from './dto/create-lab-test.dto';
import { UpdateLabTestDto } from './dto/update-lab-test.dto';
import { QueryLabTestDto } from './dto/query-lab-test.dto';
import { ImportGlobalTestDto } from './dto/import-global-test.dto';
import { CreateHealthPackageDto } from './dto/create-health-package.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { LabTest, LabTestDocument } from './schemas/lab-test.schema';
import { PermissionsGuard } from '@/shared/common/guards/permissions.guard';
import { RequirePermissions } from '@/shared/common/decorators/require-permission.decorator';

@Controller('lab-tests')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class LabTestController {
  constructor(
    private readonly labTestService: LabTestService,
    @InjectModel(LabTest.name) private labTestModel: Model<LabTestDocument>,
  ) { }

  @Post('copy-from-global')
  @RequirePermissions(['add_test'])
  async copyFromGlobal(@Body() body: any, @Req() req) {
    const labId = req.user.labId;
    return this.labTestService.copyGlobalTestsToLab(labId);
  }

  @Post('import-global')
  @RequirePermissions(['add_test'])
  async importSingleGlobalTest(@Body() body: ImportGlobalTestDto, @Req() req) {
    const labId = req.user.labId;
    const { globalTestId } = body;
    return this.labTestService.importSingleGlobalTest(globalTestId, labId);
  }

  @Post('import-global/bulk')
  @RequirePermissions(['add_test'])
  async importBulkGlobalTests(
    @Body() body: { globalTestIds: string[] },
    @Req() req
  ) {
    const labId = req.user.labId;
    return this.labTestService.importBulkGlobalTests(
      body.globalTestIds,
      labId
    );
  }


  @Get('imported-global-ids')
  @RequirePermissions(['view_tests_catalog'])
  async getImportedGlobalTestIds(@Req() req) {
    const labId = req.user.labId;
    return this.labTestService.getImportedGlobalTestIds(labId);
  }

  @Get('short-names/suggest')
  async suggestShortNames(@Req() req, @Query('search') search: string) {
    const labId = req.user.labId;
    const regex = new RegExp(search, 'i');
    const tests = await this.labTestModel.find({
      labId,
      $or: [
        { testName: regex },
        { shortNames: regex },
      ],
    }).limit(10);

    const names = [
      ...tests.map(t => t.testName),
      ...tests.flatMap(t => t.shortNames || []),
    ];

    return Array.from(new Set(names.map(n => n.trim())));
  }

  @Get('aliases')
  async searchAliases(@Req() req, @Query('search') search: string) {
    const labId = req.user.labId;
    const regex = new RegExp(search, 'i');
    const tests = await this.labTestModel.find({
      labId,
      $or: [
        { aliases: regex },
        { shortNames: regex },
        { testName: regex },
      ],
    }).limit(10);
    //console.log("🔍 Found matches:", tests);


    const aliases = [
      ...tests.flatMap(t => t.aliases || []),
      ...tests.flatMap(t => t.shortNames || []),
      ...tests.map(t => t.testName),
    ];

    return Array.from(new Set(aliases.map(n => n.trim())));
  }

  @Get("stats")
  @RequirePermissions(['view_tests_catalog'])
  async getStatsByCategory(@Req() req) {
    return this.labTestService.getTestStatsByCategory(req.user.labId);
  }

  @Get()
  @RequirePermissions(['view_tests_catalog'])
  async getAllLabTests(@Req() req, @Query() query: QueryLabTestDto) {
    const labId = req.user.labId;
    return this.labTestService.getLabTestsWithPagination(labId, query);
  }

  //------------------- Health Packages------------

  @Post('health-packages')
  @RequirePermissions(['custom_health_pack'])
  async createhealthpackage(
    @Req() req,
    @Body() body: CreateHealthPackageDto,
  ) {
    return this.labTestService.createHealthPackage(
      body,
      req.user.labId,
      req.user._id,
    );
  }

  @Patch('health-packages/:id')
  @RequirePermissions(['edit_health_pack'])
  async updatehealthpackage(
    @Param('id') id: string,
    @Body() dto: CreateHealthPackageDto,
    @Req() req,
  ) {
    return this.labTestService.updateHealthPackage(
      id,
      dto,
      req.user.labId,
      req.user._id,
    );
  }


  @Get('health-packages')
  async getHealthPackages(@Req() req) {
    const labId = req.user.labId;
    return this.labTestService.getHealthPackages(labId);
  }

  @Patch('health-packages/:id/status')
  @RequirePermissions(['toggle_health_pack'])
  async toggleStatus(
    @Param('id') id: string,
    @Body('isActive') isActive: boolean,
    @Req() req,
  ) {
    const labId = req.user.labId;
    return this.labTestService.HealthPackageStatus(id, isActive, labId);
  }

  @Delete('health-packages/ :id')
  @RequirePermissions(['delete_health_pack'])
  async deletePackage(@Param('id') id: string,  @Req() req,) {
    const labId = req.user.labId;
    return this.labTestService.deletePackage(id, labId);
  }




  // --------------Active tests----------------
  @Get("active-tests")
  //@RequirePermissions(['view_tests_catalog'])
  async getAllLabTestsForOptions(@Req() req) {
    const labId = req.user.labId;
    return this.labTestService.getAllLabTests(labId);
  }


  //------------ Add test---------------
  @Post()
  @RequirePermissions(['add_test'])
  async addCustomTest(@Req() req, @Body() body: CreateLabTestDto) {
    const labId = req.user.labId;
    return this.labTestService.addCustomTest(labId, body);
  }

  @Patch(':id')
  @RequirePermissions(['edit_test'])
  async updateTest(@Req() req, @Param('id') id: string, @Body() body: UpdateLabTestDto) {
    const labId = req.user.labId;
    return this.labTestService.updateLabTest(labId, id, body);
  }

  @Delete(':id')
  @RequirePermissions(['delete_test'])
  async deleteTest(@Req() req, @Param('id') id: string) {
    const labId = req.user.labId;
    return this.labTestService.deleteLabTest(labId, id);
  }

  @Get(':id')
  //@RequirePermissions(['view_tests_catalog'])
  async getLabTestById(@Req() req, @Param('id') id: string) {
    const labId = req.user.labId;
    return this.labTestService.getLabTestById(id, labId);
  }





}
