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
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
import { LabTestService } from './lab-tests.service';
import { CreateLabTestDto } from './dto/create-lab-test.dto';
import { UpdateLabTestDto } from './dto/update-lab-test.dto';
import { QueryLabTestDto } from './dto/query-lab-test.dto';
import { ImportGlobalTestDto } from './dto/import-global-test.dto';
import { CreateHealthPackageDto } from './dto/create-health-package.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { LabTest, LabTestDocument } from './schemas/lab-test.schema';

@Controller('lab-tests')
@UseGuards(JwtAuthGuard)
export class LabTestController {
  constructor(
    private readonly labTestService: LabTestService,
    @InjectModel(LabTest.name) private labTestModel: Model<LabTestDocument>,
  ) { }

  @Post('copy-from-global')
  async copyFromGlobal(@Body() body: any, @Req() req) {
    const labId = req.user.labId;
    return this.labTestService.copyGlobalTestsToLab(labId);
  }

  @Post('import-global')
  async importSingleGlobalTest(@Body() body: ImportGlobalTestDto, @Req() req) {
    const labId = req.user.labId;
    const { globalTestId } = body;
    return this.labTestService.importSingleGlobalTest(globalTestId, labId);
  }

  @Post('import-global/bulk')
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
  @UseGuards(JwtAuthGuard)
  async getStatsByCategory(@Req() req) {
    return this.labTestService.getTestStatsByCategory(req.user.labId);
  }

  @Get()
  async getAllLabTests(@Req() req, @Query() query: QueryLabTestDto) {
    const labId = req.user.labId;
    return this.labTestService.getLabTestsWithPagination(labId, query);
  }

  //------------------- Health Packages------------

  @Post('health-packages')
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
  async toggleStatus(
    @Param('id') id: string,
    @Body('isActive') isActive: boolean,
  ) {
    return this.labTestService.HealthPackageStatus(id, isActive);
  }

  @Delete('health-packages/:id')
  async deletePackage(@Param('id') id: string) {
    return this.labTestService.deletePackage(id);
  }




  // --------------Active tests----------------
  @Get("active-tests")
  async getAllLabTestsForOptions(@Req() req) {
    const labId = req.user.labId;
    return this.labTestService.getAllLabTests(labId);
  }


  //------------ Add test---------------
  @Post()
  async addCustomTest(@Req() req, @Body() body: CreateLabTestDto) {
    const labId = req.user.labId;
    return this.labTestService.addCustomTest(labId, body);
  }

  @Patch(':id')
  async updateTest(@Req() req, @Param('id') id: string, @Body() body: UpdateLabTestDto) {
    const labId = req.user.labId;
    return this.labTestService.updateLabTest(labId, id, body);
  }

  @Delete(':id')
  async deleteTest(@Req() req, @Param('id') id: string) {
    const labId = req.user.labId;
    return this.labTestService.deleteLabTest(labId, id);
  }

  @Get(':id')
  async getLabTestById(@Req() req, @Param('id') id: string) {
    const labId = req.user.labId;
    return this.labTestService.getLabTestById(id, labId);
  }





}
