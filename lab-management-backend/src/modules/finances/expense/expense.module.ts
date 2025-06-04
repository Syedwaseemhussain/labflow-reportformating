import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Expense, ExpenseSchema } from './schemas/expense.schema';
import { ExpenseController } from './expense.controller';
import { ExpenseService } from './expense.service';
import { LabSettingsModule } from '@modules/laboratories/lab-settings/lab-settings.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Expense.name, schema: ExpenseSchema }]),
    LabSettingsModule,
  ],
  controllers: [ExpenseController],
  providers: [ExpenseService],
  exports: [
      ExpenseService,
      MongooseModule, // ✅ Add this line to export ExpenseModel
    ],
})
export class ExpenseModule {}
