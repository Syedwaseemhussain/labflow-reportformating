import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LabflowInventoryItemsController } from './labflow-inventoryitems.controller';
import { LabflowInventoryItemsService } from './labflow-inventoryitems.service';
import { labflow_InventoryItems, LabflowInventoryItemsSchema } from './schemas/labflow-inventoryitems.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: labflow_InventoryItems.name, schema: LabflowInventoryItemsSchema }]),
  ],
  controllers: [LabflowInventoryItemsController],
  providers: [LabflowInventoryItemsService],
  exports: [LabflowInventoryItemsService],
})
export class LabflowInventoryItemsModule {}
