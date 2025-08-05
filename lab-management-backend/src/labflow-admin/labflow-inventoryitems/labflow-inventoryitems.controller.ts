import { Controller, Get, Post, Body, Param, Put, Delete, Query } from '@nestjs/common';
import { LabflowInventoryItemsService } from './labflow-inventoryitems.service';
import { CreateLabflowInventoryItemDto } from './dto/create-labflow-inventoryitems.dto';
import { UpdateLabflowInventoryItemDto } from './dto/update-labflow-inventoryitem.dto';

@Controller('labflow-admin/inventory-items')
export class LabflowInventoryItemsController {
  constructor(private readonly inventoryItemsService: LabflowInventoryItemsService) {}

  // Get all built-in inventory items (with optional search)
  @Get()
  async findAll(@Query('search') search?: string) {
    return this.inventoryItemsService.findAll({ search });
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
