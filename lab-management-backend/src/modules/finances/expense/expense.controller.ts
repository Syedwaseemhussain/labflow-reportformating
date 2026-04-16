import {
  Body,
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Req,
  UseGuards,
  Query,
} from '@nestjs/common';
import { ExpenseService } from './expense.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { GetExpensesDto } from './dto/get-expenses.dto';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@/shared/common/guards/permissions.guard';
import { RequirePermissions } from '@/shared/common/decorators/require-permission.decorator';
import { InjectModel } from '@nestjs/mongoose';
import { User, UserDocument } from '@modules/user-management/users/schemas/user.schema';
import { Model } from 'mongoose';

@Controller('expenses')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ExpenseController {
  constructor(
    private readonly expenseService: ExpenseService,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) { }

  @Post()
  @RequirePermissions(['add_expenses'])
  async create(@Body() dto: CreateExpenseDto, @Req() req) {
    return this.expenseService.createExpense(
      dto,
      req.user.labId,
      req.user.labShortCode,
    );
  }

  @Get('by-lab/filter')
  @RequirePermissions(['view_expenses'])
  async getExpensesPaginated(@Req() req, @Query() query: GetExpensesDto) {
    return this.expenseService.getExpensesByLabPaginated(req.user.labId, query);
  }

  @Get('by-lab')
  @RequirePermissions(['view_expenses'])
  async getExpenses(
    @Req() req,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.expenseService.getExpensesByLab(
      req.user.labId,
      startDate,
      endDate,
    );
  }

  @Patch(':id')
  @RequirePermissions(['add_expenses'])
  async updateExpense(
    @Param('id') id: string,
    @Body() dto: UpdateExpenseDto,
    @Req() req,
  ) {
    // Fetch actual user name from DB since JWT doesn't carry it
    const user = await this.userModel.findById(req.user._id).select('name').lean();
    const userName = user?.name || 'Unknown';

    return this.expenseService.updateExpense(
      id,
      req.user.labId,
      dto,
      { _id: req.user._id, name: userName },
    );
  }

}
