import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Expense, ExpenseSchema } from './schemas/expense.schema';
import { ExpenseController } from './expense.controller';
import { ExpenseService } from './expense.service';
import { LabSettingsModule } from '@modules/laboratories/lab-settings/lab-settings.module';
import { TenantModule } from '@/shared/common/tenant/tenant.module';
import { ExpenseCounterSchema } from './schemas/expense-counter.schema';
import { User, UserSchema } from '@modules/user-management/users/schemas/user.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Expense.name, schema: ExpenseSchema },
      { name: 'ExpenseCounter', schema: ExpenseCounterSchema },
      { name: User.name, schema: UserSchema },
    ]),
    LabSettingsModule, TenantModule,

  ],
  controllers: [ExpenseController],
  providers: [ExpenseService],
  exports: [
    ExpenseService,
    MongooseModule, // ✅ Add this line to export ExpenseModel
  ],
})
export class ExpenseModule { }
