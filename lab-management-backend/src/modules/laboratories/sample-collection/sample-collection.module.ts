import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SampleCollection, SampleCollectionSchema } from './schemas/sample-collection.schema';
import { InventoryItem, InventoryItemSchema } from '@modules/inventory/schemas/inventory-item.schema';
import { PatientTest, PatientTestSchema } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { StockIssue, StockIssueSchema } from "@modules/inventory/stock-issue/schemas/stock-issue.schema";
import { LabTest, LabTestSchema } from '@modules/laboratories/lab-tests/schemas/lab-test.schema';
import { SampleCollectionService } from './sample-collection.service';
import { SampleCollectionController } from './sample-collection.controller';
import { StockConsumption, StockConsumptionSchema } from './schemas/stock-consumption.schema';
import { LabActiveStockModule } from '@modules/inventory/lab-active-stock/lab-active-stock.module';
import { Invoice, InvoiceSchema } from '@/modules/finances/invoices/schemas/invoice.schema';
import { TenantModule } from '@/shared/common/tenant/tenant.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SampleCollection.name, schema: SampleCollectionSchema },
      { name: InventoryItem.name, schema: InventoryItemSchema },
      { name: PatientTest.name, schema: PatientTestSchema },
      { name: StockIssue.name, schema: StockIssueSchema },
      { name: LabTest.name, schema: LabTestSchema },
      { name: StockConsumption.name, schema: StockConsumptionSchema },
      { name: Invoice.name, schema: InvoiceSchema },
    ]),
    LabActiveStockModule, TenantModule,

  ],
  controllers: [SampleCollectionController],
  providers: [SampleCollectionService],
  exports: [SampleCollectionService],
})
export class SampleCollectionModule { }
