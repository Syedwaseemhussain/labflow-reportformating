import {
  Body,
  Controller,
  Post,
  Get,
  Req,
  UseGuards,
  Query,
} from '@nestjs/common';
import { ExpenseService } from './expense.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@/shared/common/guards/permissions.guard';
import { RequirePermissions } from '@/shared/common/decorators/require-permission.decorator';

@Controller('expenses')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ExpenseController {
  constructor(private readonly expenseService: ExpenseService) { }

  @Post()
  @RequirePermissions(['add_expenses'])
  async create(@Body() dto: CreateExpenseDto, @Req() req) {
    return this.expenseService.createExpense(
      dto,
      req.user.labId,
      req.user.labShortCode,
    );
  }


  @Get('by-lab')
  @RequirePermissions(['view_expenses'])
  async getExpenses(
    @Req() req,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,

  ) {
    //console.log("💡 req.user:", req.user);
    // console.log("📅 Filters:", { startDate, endDate });
    return this.expenseService.getExpensesByLab(
      req.user.labId,
      startDate,
      endDate,

    );
  }

}
