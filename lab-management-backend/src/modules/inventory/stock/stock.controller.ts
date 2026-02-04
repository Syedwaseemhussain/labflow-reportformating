// src/inventory/stock/stock.controller.ts
import {
  Controller, Get, Post, Patch, Delete, Param, Body, UseGuards, Req,
  BadRequestException, Query, ParseUUIDPipe, ValidationPipe, UsePipes,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';
import { StockService } from './stock.service'; // <--- should match service export
import { CreateStockDto, } from './dto/create-stock.dto'; // <--- must match export
import { CurrentUser } from '@modules/authentication/auth/current-user.decorator';
import { StockIssueService } from '../stock-issue/stock-issue.service';
import { PaginatedStockResponse } from './stock.types';
import { PermissionsGuard } from '@/shared/common/guards/permissions.guard';
import { RequirePermissions } from '@/shared/common/decorators/require-permission.decorator';


@Controller('stock')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class StockController { // <--- class name
  constructor(
    private readonly stockService: StockService,
    private readonly stockIssueService: StockIssueService) { }

  @Post()
  @RequirePermissions(['add_stock'])
  async create(@Body() dto: CreateStockDto, @CurrentUser() user: any) {
    if (!user.labId) throw new BadRequestException('Missing labId in user token');
    const labId = toObjectId(user.labId, 'labId');
    return this.stockService.create(dto, labId);
  }

  @Get()
  async findAll(@Req() req) {
    if (!req.user.labId) throw new BadRequestException('Missing labId in user token');
    const labId = toObjectId(req.user.labId, 'labId');
    return this.stockService.findAll(labId);
  }

  @Get('reorder-suggestions')
  @RequirePermissions(['reorder_stock'])
  async getReorderSuggestions(
    @Req() req,
    @Query('buffer') buffer?: string,
    @Query('includeUnits') includeUnits?: string // New flag for unit details
  ) {
    if (!req.user.labId) throw new BadRequestException('Missing labId in user token');
    const labId = toObjectId(req.user.labId, 'labId');
    const buf = buffer ? Number(buffer) : 2;
    const withUnits = includeUnits === 'true'; // Parse units flag

    return await this.stockService.findReorderSuggestions(labId, buf, withUnits);
  }


  // grouped items
  @Get('grouped/items')
  async findGrouped(
    @Req() req,
    @Query('page') page = '1',
    @Query('pageSize') pageSize = '10',
    @Query('search') search?: string
  ): Promise<PaginatedStockResponse> {
    if (!req.user.labId) throw new BadRequestException('Missing labId in user token');
    const labId = toObjectId(req.user.labId, 'labId');
    // Call the new paginated service method
    return this.stockService.findGroupedStockPaginated(
      labId,
      parseInt(page as string, 10),
      parseInt(pageSize as string, 10),
      search || ""
    );
  }


  @Get('items/:itemId/batches')
  async getBatches(
    @CurrentUser() user,
    @Param('itemId') itemId: string,
    @Query('limit') limit = '50',
    @Query('cursor') cursor?: string,
    @Query('size') size?: string,
  ) {
    const labId = new Types.ObjectId(user.labId);
    return this.stockService.findBatchesByItem(
      labId,
      itemId,
      parseInt(limit, 10),
      cursor,
      size,
    );
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() req) {
    if (!req.user.labId) throw new BadRequestException('Missing labId in user token');
    const labId = toObjectId(req.user.labId, 'labId');
    const objId = toObjectId(id, 'stock id');
    return this.stockService.findOne(objId, labId);
  }

  @Patch(':id')
  @RequirePermissions(['edit_stock'])
  async update(@Param('id') id: string, @Body() dto, @Req() req) {
    if (!req.user.labId) throw new BadRequestException('Missing labId in user token');
    const labId = toObjectId(req.user.labId, 'labId');
    const objId = toObjectId(id, 'stock id');
    return this.stockService.update(objId, dto, labId);
  }

  @Delete(':id')
  @RequirePermissions(['delete_stock'])
  async remove(@Param('id') id: string, @Req() req) {
    if (!req.user.labId) throw new BadRequestException('Missing labId in user token');
    const labId = toObjectId(req.user.labId, 'labId');
    const objId = toObjectId(id, 'stock id');
    return this.stockService.remove(objId, labId);
  }
}

function toObjectId(id: string, label: string) {
  if (!Types.ObjectId.isValid(id)) {
    throw new BadRequestException(`${label} is not a valid ObjectId`);
  }
  return new Types.ObjectId(id);
}

