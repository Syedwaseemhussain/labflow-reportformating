import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FinanceService } from './financial-overview.service';
import { FinanceController } from './financial-overview.controller';
import { Invoice, InvoiceSchema } from '@modules/finances/invoices/schemas/invoice.schema';
import { Expense, ExpenseSchema } from '@modules/finances/expense/schemas/expense.schema';
import { Doctor, DoctorSchema } from '@/modules/panel_doctors/schemas/doctor.schema';
import { TenantModule } from '@/shared/common/tenant/tenant.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Invoice.name, schema: InvoiceSchema },
      { name: Expense.name, schema: ExpenseSchema },
      { name: Doctor.name, schema: DoctorSchema },
    ]), TenantModule,
  ],
  controllers: [FinanceController],
  providers: [FinanceService],
})
export class FinancialOverviewModule {}
