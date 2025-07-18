import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { InventoryItem, InventoryItemSchema } from './schemas/inventory-item.schema';
import { StockService } from './stock/stock.service';
import { StockController } from './stock/stock.controller';
import { StockModule } from './stock/stock.module';
import { StockIssueModule } from './stock-issue/stock-issue.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: InventoryItem.name, schema: InventoryItemSchema }
    ]),
    StockModule,
    StockIssueModule,
  ],
  controllers: [InventoryController, StockController],
  providers: [InventoryService, StockService],
  exports: [InventoryService],
})
export class InventoryModule {}
