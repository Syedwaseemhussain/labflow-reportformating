import { Controller, Get, Post, Body, Param, Put, Delete, Query } from '@nestjs/common';
import { LabflowInventoryItemsService } from './labflow-inventoryitems.service';
import { CreateLabflowInventoryItemDto } from './dto/create-labflow-inventoryitems.dto';
import { UpdateLabflowInventoryItemDto } from './dto/update-labflow-inventoryitem.dto';

@Controller('labflow-admin/inventory-items')
export class LabflowInventoryItemsController {
  constructor(private readonly inventoryItemsService: LabflowInventoryItemsService) {}

  // Get all built-in inventory items (with optional search)
  @Get()
  async findAll(
    @Query('search') search?: string,
    @Query('type') type?: string,
    @Query('categoryContains') categoryContains?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '25'
  ) {
    const p = Math.max(1, Number(page) || 1);
    const lim = Math.max(1, Math.min(Number(limit) || 25, 200));
    const skip = (p - 1) * lim;
    return this.inventoryItemsService.findAll({ search, type, categoryContains, limit: lim, skip });
  }


  // Get single item by id
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.inventoryItemsService.findOne(id);
  }

  // Add new built-in item
  @Post()
  async create(@Body() dto: CreateLabflowInventoryItemDto) {
    return this.inventoryItemsService.create(dto);
  }

  // Update
  @Put(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateLabflowInventoryItemDto) {
    return this.inventoryItemsService.update(id, dto);
  }

  // Delete
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.inventoryItemsService.remove(id);
  }
}
