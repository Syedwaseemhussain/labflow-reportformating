import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { InventoryStock, InventoryStockSchema } from './schemas/stock.schema';
import { StockController } from './stock.controller';
import { StockService } from './stock.service';
import { StockIssueModule } from '../stock-issue/stock-issue.module';
import { InventoryItem, InventoryItemSchema } from '@modules/inventory/schemas/inventory-item.schema';
import { StockConsumption, StockConsumptionSchema } from '@modules/laboratories/sample-collection/schemas/stock-consumption.schema';
import { TenantModule } from '@/shared/common/tenant/tenant.module';



@Module({
  imports: [
    MongooseModule.forFeature([
      { name: InventoryStock.name, schema: InventoryStockSchema },
      { name: InventoryItem.name, schema: InventoryItemSchema },
      { name: StockConsumption.name, schema: StockConsumptionSchema },
    ]),
    StockIssueModule,TenantModule,
  ],
  controllers: [StockController],
  providers: [StockService],
  exports: [StockService, MongooseModule],
})
export class StockModule {}
