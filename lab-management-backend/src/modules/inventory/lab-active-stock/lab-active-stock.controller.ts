import { Controller, Req, Post, Body, UseGuards, Request, Get, Query, Patch, Param, UsePipes, ValidationPipe, BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { LabActiveStockService } from './lab-active-stock.service';
import { CreateLabActiveStockDto } from './dto/create-lab-active-stock.dto';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
import { CurrentUser } from '@modules/authentication/auth/current-user.decorator';

@Controller('lab-active-stock')
@UseGuards(JwtAuthGuard)
export class LabActiveStockController {
  constructor(private readonly service: LabActiveStockService) { }

  // 1. Add new active stock (pending by default)
  @Post()
  async add(
    @Body() dto: CreateLabActiveStockDto,
    @Request() req,
  ) {
    return this.service.add({ ...dto, labId: req.user.labId });
  }

  // 2. List all (active stock, not issued) with status filter
  @Get()
  async list(
    @Request() req,
    @Query('status') status: 'pending' | 'approved' | 'rejected' | 'all' = 'approved',
  ) {
    return this.service.list(req.user.labId, status);
  }

  @Get('sample-ppe-active-stock')
  async getSampleAndPPEActiveStock(@Req() req) {

    const labId = req.user.labId;
    return this.service.listSampleAndPPEApproved(labId);
  }

  @Get('available')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async getGroupedAvailable(@Req() req) {
    const labId = req.user.labId;

    if (!labId) {
      throw new BadRequestException('Lab ID not found in request context');
    }

    return this.service.getGroupedAvailableStock(labId);
  }

  // 5. Fetch "active stock" direct from old issued stock (for pending display, etc)
  @Get('issued')
  async issuedList(
    @Request() req,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('status') status = 'all',
  ) {
    return this.service.listFromIssuedStock(req.user.labId, +page, +limit, status);
  }

  @Get('/batches')
  async getBatchesForItem(
    @CurrentUser() user,
    @Query('itemId') itemId: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string
  ) {
    const labId = new Types.ObjectId(user.labId);
    const n = limit ? parseInt(limit, 10) : 20;
    return this.service.listBatchesForItem(labId, itemId, n, cursor, status);
  }

  @Get('available/batch')
  //@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async getAvailableForBatch(
    @Req() req,
    @Query('issuanceId') issuanceId?: string,
  ) { 
    const labId = req.user.labId;
   
    if (!labId) throw new BadRequestException('Lab ID missing');
    if (!issuanceId) throw new BadRequestException('Issuance ID required');
    return await this.service.getAvailableStockByIssuanceId(labId,issuanceId);
  }

}
