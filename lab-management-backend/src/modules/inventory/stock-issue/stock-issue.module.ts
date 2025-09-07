import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { StockIssue, StockIssueSchema } from './schemas/stock-issue.schema';
import { InventoryItem, InventoryItemSchema } from '@modules/inventory/schemas/inventory-item.schema';
import { InventoryStock, InventoryStockSchema } from '../stock/schemas/stock.schema';
import { StockConsumption, StockConsumptionSchema } from '@/modules/laboratories/sample-collection/schemas/stock-consumption.schema';
import { StockIssueService } from './stock-issue.service';
import { StockIssueController } from './stock-issue.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: StockIssue.name, schema: StockIssueSchema },
      { name: InventoryStock.name, schema: InventoryStockSchema },
      { name: InventoryItem.name, schema: InventoryItemSchema },
      { name: StockConsumption.name, schema: StockConsumptionSchema },

    ]),
  ],
  providers: [StockIssueService],
  controllers: [StockIssueController],
  exports: [StockIssueService],
})
export class StockIssueModule {}
