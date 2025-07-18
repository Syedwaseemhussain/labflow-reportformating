// src/modules/inventory/stock-issue/stock-issue.controller.ts

import { Controller, Post, Query, Param, Body, UseGuards, Req, Get,ParseUUIDPipe, ValidationPipe, UsePipes, BadRequestException } from '@nestjs/common';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
import { StockIssueService } from './stock-issue.service';
import { CreateStockIssueDto, AddIssuedStockCorrectionDto } from './dto/create-stock-issue.dto';
import { CurrentUser } from '@modules/authentication/auth/current-user.decorator';
import { Types } from 'mongoose';

@Controller('stock-issue')
@UseGuards(JwtAuthGuard)
export class StockIssueController {
  constructor(private readonly service: StockIssueService) {}

  @Post()
  async issue(@Body() dto: CreateStockIssueDto, @CurrentUser() user: any) {
    if (!user.labId) throw new Error('Missing labId');
    const labId = new Types.ObjectId(user.labId);
    return this.service.issue(dto, labId);
  }

  @Get()
  async getAll(
    @CurrentUser() user: any,
    @Query('page') page = 1,
    @Query('pageSize') pageSize = 10
  ) {
    if (!user.labId) throw new Error('Missing labId');
    const labId = new Types.ObjectId(user.labId);
    return this.service.findAll(labId, { page: Number(page), limit: Number(pageSize) });
  }


  @Post(':id/corrections')
  @UsePipes(new ValidationPipe({ transform: true }))
  async addCorrection(
        @Param('id') id: string,
        @Body() dto: AddIssuedStockCorrectionDto,
        @CurrentUser('sub') userId: string,
      ) {
        if (!Types.ObjectId.isValid(id)) {
          throw new BadRequestException('Invalid stock-issue ID');
        }
        return this.service.addCorrection(id, { ...dto, correctedBy: userId });
      }
}
