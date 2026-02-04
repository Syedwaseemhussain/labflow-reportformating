import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { InventoryItem, InventoryItemSchema } from './schemas/inventory-item.schema';
import { StockService } from './stock/stock.service';
import { StockController } from './stock/stock.controller';
import { StockModule } from './stock/stock.module';
import { StockIssueModule } from './stock-issue/stock-issue.module';
import { LabActiveStockController } from './lab-active-stock/lab-active-stock.controller';
import { LabActiveStockService } from './lab-active-stock/lab-active-stock.service';
import { LabActiveStock, LabActiveStockSchema } from './lab-active-stock/schemas/lab-active-stock.schema';
import { StockIssue, StockIssueSchema } from './stock-issue/schemas/stock-issue.schema';
import { labflow_InventoryItems, LabflowInventoryItemsSchema } from '@labflow-admin/labflow-inventoryitems/schemas/labflow-inventoryitems.schema';
import { Counter, CounterSchema } from '@/shared/common/schema/counter.schema';
import { TenantModule } from '@/shared/common/tenant/tenant.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: InventoryItem.name, schema: InventoryItemSchema },
      { name: LabActiveStock.name, schema: LabActiveStockSchema },
      { name: StockIssue.name, schema: StockIssueSchema },
      { name: labflow_InventoryItems.name, schema: LabflowInventoryItemsSchema },
      { name: Counter.name, schema: CounterSchema }
    ]),
    StockModule,
    StockIssueModule, TenantModule,
  ],
  controllers: [
    InventoryController,
    StockController,
    LabActiveStockController,
  ],
  providers: [
    InventoryService,
    StockService,
    LabActiveStockService,
  ],
  exports: [InventoryService, LabActiveStockService],
})
export class InventoryModule { }

