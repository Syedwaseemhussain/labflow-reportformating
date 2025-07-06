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
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';

@Controller('expenses')
@UseGuards(JwtAuthGuard)
export class ExpenseController {
  constructor(private readonly expenseService: ExpenseService) {}

  @Post()
  async create(@Body() dto: CreateExpenseDto, @Req() req) {
    return this.expenseService.createExpense({
      ...dto,
      labId: req.user.labId,
      labShortCode: req.user.labShortCode,
    });
  }

  @Get('by-lab')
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
