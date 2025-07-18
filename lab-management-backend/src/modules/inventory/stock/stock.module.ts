import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { InventoryStock, InventoryStockSchema } from './schemas/stock.schema';
import { StockController } from './stock.controller';
import { StockService } from './stock.service';
import { StockIssueModule } from '../stock-issue/stock-issue.module';


@Module({
  imports: [
    MongooseModule.forFeature([
      { name: InventoryStock.name, schema: InventoryStockSchema }
    ]),
    StockIssueModule,
  ],
  controllers: [StockController],
  providers: [StockService],
  exports: [StockService, MongooseModule],
})
export class StockModule {}
