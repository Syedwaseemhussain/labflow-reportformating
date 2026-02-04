// src/modules/inventory/stock-issue/stock-issue.controller.ts

import { Controller, Post, Query, Param, Patch, Body, UseGuards, Req, Get, ParseUUIDPipe, ValidationPipe, UsePipes, BadRequestException } from '@nestjs/common';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';
import { StockIssueService } from './stock-issue.service';
import { CreateStockIssueDto, AddIssuedStockCorrectionDto } from './dto/create-stock-issue.dto';
import { RejectStockIssueDto } from './dto/reject-stock-issue.dto';

import { CurrentUser } from '@modules/authentication/auth/current-user.decorator';
import { Types } from 'mongoose';
import { PermissionsGuard } from '@/shared/common/guards/permissions.guard';
import { RequirePermissions } from '@/shared/common/decorators/require-permission.decorator';

@Controller('stock-issue')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class StockIssueController {
  constructor(private readonly service: StockIssueService) { }

  @Post()
  @RequirePermissions(['issue_fromstock'])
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
    @CurrentUser() user: any,
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid stock-issue ID');
    }
    const labId = new Types.ObjectId(user.labId);
    const userId = user._id || user.id;
    return this.service.addCorrection(
      id,
      { ...dto, correctedBy: userId },
      labId
    );

  }

  @Patch(':id/approve')
  @RequirePermissions(['approve_stock_issue'])
  async approve(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    const labId = new Types.ObjectId(user.labId);

    return this.service.approveStockIssue(id, user._id || user.id, labId);
  }

  @Patch(':id/reject')
  @RequirePermissions(['reject_stock_issue'])
  @UsePipes(new ValidationPipe({ transform: true }))
  async reject(
    @Param('id') id: string,
    @Body() body: RejectStockIssueDto,
    @CurrentUser() user: any,
  ) {
    const labId = new Types.ObjectId(user.labId);
    return this.service.rejectStockIssue(id, user._id || user.id, labId, body,);
  }

  //----------------Stock Consumption View-----------------
  @UsePipes(new ValidationPipe({ transform: true }))
  @Get('issuance/:issuanceId/consumption-trace')
  async getIssuedConsumptionTrace(
    @Param('issuanceId') issuanceId: string,
    @Req() req
  ) {
    const labId = req.user.labId;
    return this.service.getIssuedConsumptionTrace(issuanceId, labId);
  }


}
