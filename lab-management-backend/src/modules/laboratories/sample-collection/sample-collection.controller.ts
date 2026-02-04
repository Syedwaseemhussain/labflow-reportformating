import {
  UsePipes, ValidationPipe, Controller, Post, Get, Param,
  Body, Req, UseGuards, Query, BadRequestException, ParseIntPipe
} from '@nestjs/common';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';
import { SampleCollectionService } from './sample-collection.service';
import { CreateSampleCollectionDto } from './dto/create-sample-collection.dto';
import { ConsumeTestPerformDto } from './dto/consume-test-perform.dto';
import { CreateStockConsumptionDto } from './dto/stock-consumption.dto';
import { Request } from 'express';
import { Types } from 'mongoose';
import { PermissionsGuard } from '@/shared/common/guards/permissions.guard';
import { RequirePermissions } from '@/shared/common/decorators/require-permission.decorator';

interface AuthenticatedRequest extends Request {
  user: {
    labId: string;
    _id?: string;
    name?: string;
    // Add other expected user properties
  };
}

interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

@Controller('sample-collections')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class SampleCollectionController {
  constructor(
    private readonly sampleCollectionService: SampleCollectionService
  ) { }

  private validateLabId(labId: string): void {
    if (!labId) {
      throw new BadRequestException('labId is required');
    }
    if (!Types.ObjectId.isValid(labId)) {
      throw new BadRequestException('Invalid labId format');
    }
  }

  @Post()
  @UsePipes(new ValidationPipe({ whitelist: true }))
  @RequirePermissions(['collect_samples'])
  async create(
    @Body() dto: CreateSampleCollectionDto,
    @Req() req: AuthenticatedRequest
  ) {
    // console.log("Received token user:", req.user);
    const labId = req.user?.labId;
    //console.log("Received LabId:", labId);
    this.validateLabId(labId);
    return this.sampleCollectionService.createSampleCollection(dto, labId);
  }

  @Post('consume-test-perform')
  @UsePipes(new ValidationPipe({ whitelist: true }))
  @RequirePermissions(['collect_samples'])
  async consumeForTestPerform(@Body() dto: ConsumeTestPerformDto, @Req() req: AuthenticatedRequest) {
    // const labId = req.user?.labId;
    //console.log('LabId controller', req.user?.labId);
    this.validateLabId(req.user?.labId);

    return this.sampleCollectionService.consumeForTestPerform(dto, req.user);
  }
  //---------------Quick Stock Consumption--------------
  @Post('quick-consume')
  @UsePipes(new ValidationPipe({ whitelist: true }))
  @RequirePermissions(['collect_samples'])
  async quickConsume(@Body() dto: CreateStockConsumptionDto, @Req() req: AuthenticatedRequest) {

    const user = req.user;
    return this.sampleCollectionService.quickConsume(dto, user);

  }


  @Get('pending')
  async getPendingPatientsPaginated(
    @Req() req: AuthenticatedRequest,
    @Query('page', new ParseIntPipe({ optional: true })) page: number = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 20,
    @Query('search') search?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string
  ) {
    const labId = req.user?.labId;
    this.validateLabId(labId);

    return this.sampleCollectionService.getPendingPatientsPaginated(
      labId,
      page,
      limit,
      { search, fromDate, toDate }
    );
  }

  @Get("available-items")
  async getAvailableSampleItems(
    @Req() req: AuthenticatedRequest,
    @Query("testIds") testIdsRaw: string | string[]
  ) {
    const labId = req.user?.labId;
    this.validateLabId(labId);
    //console.log('labId', labId);

    const testIds = Array.isArray(testIdsRaw)
      ? testIdsRaw
      : typeof testIdsRaw === 'string'
        ? testIdsRaw.split(',')
        : [];

    return this.sampleCollectionService.getSampleInventoryForTests(labId, testIds);
  }

  //--------- Test Perform Items Fetching----------
  @Get('test-perform-items')
  async getTestPerformItems(
    @Req() req: AuthenticatedRequest,
    @Query('testIds') testIdsRaw: string | string[]
  ) {
    const labId = req.user?.labId;
    this.validateLabId(labId);

    // testIdsRaw can sometimes be string or string[] (array if multiple query params are sent)
    const testIds = Array.isArray(testIdsRaw)
      ? testIdsRaw.flatMap(val => val.split(','))
      : testIdsRaw.split(',');

    return this.sampleCollectionService.getTestPerformInventoryForTests(labId, testIds);
  }





  @Get()
  @RequirePermissions(['view_sample_collections'])
  async findAll(@Req() req: AuthenticatedRequest) {
    const labId = req.user?.labId;
    this.validateLabId(labId);
    return this.sampleCollectionService.getSampleCollections(labId);
  }



}