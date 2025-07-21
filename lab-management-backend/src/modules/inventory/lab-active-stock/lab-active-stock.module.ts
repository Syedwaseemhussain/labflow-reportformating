import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LabActiveStock, LabActiveStockSchema } from './schemas/lab-active-stock.schema';
import { LabActiveStockService } from './lab-active-stock.service';
import { LabActiveStockController } from './lab-active-stock.controller';
import { StockIssue, StockIssueSchema } from '../stock-issue/schemas/stock-issue.schema'; // adjust path as needed

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LabActiveStock.name, schema: LabActiveStockSchema },
      { name: StockIssue.name, schema: StockIssueSchema },
    ]),
  ],
  controllers: [LabActiveStockController],
  providers: [LabActiveStockService],
  exports: [LabActiveStockService], // optional, only if other modules need it
})
export class LabActiveStockModule {}
