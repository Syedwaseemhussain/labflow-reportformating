import { Controller, Post, Body, UseGuards, Request, Get, Query, Patch, Param } from '@nestjs/common';
import { LabActiveStockService } from './lab-active-stock.service';
import { CreateLabActiveStockDto } from './dto/create-lab-active-stock.dto';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';

@Controller('lab-active-stock')
@UseGuards(JwtAuthGuard)
export class LabActiveStockController {
  constructor(private readonly service: LabActiveStockService) {}

  // 1. Add new active stock (pending by default)
  @Post()
  async add(
    @Body() dto: CreateLabActiveStockDto,
    @Request() req,
  ) {
    return this.service.add({ ...dto, labId: req.user.lab });
  }

  // 2. List all (active stock, not issued) with status filter
  @Get()
  async list(
    @Request() req,
    @Query('status') status: 'pending' | 'approved' | 'rejected' | 'all' = 'approved',
  ) {
    return this.service.list(req.user.labId, status);
  }

  /* 3. Approve
  @Patch(':id/approve')
  async approve(
    @Param('id') id: string,
    @Request() req,
  ) {
    return this.service.approve(id, req.user._id);
  }

  // 4. Reject
  @Patch(':id/reject')
  async reject(
    @Param('id') id: string,
    @Request() req,
  ) {
    return this.service.reject(id, req.user._id);
  }*/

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
}
