import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SampleCollection, SampleCollectionSchema } from './schemas/sample-collection.schema';
import { InventoryItem, InventoryItemSchema } from '@modules/inventory/schemas/inventory-item.schema';
import { PatientTest, PatientTestSchema } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';

import { SampleCollectionService } from './sample-collection.service';
import { SampleCollectionController } from './sample-collection.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SampleCollection.name, schema: SampleCollectionSchema },
      { name: InventoryItem.name, schema: InventoryItemSchema },
      { name: PatientTest.name, schema: PatientTestSchema }, // <-- Add this line!
    ]),
    // ...any other modules needed
  ],
  controllers: [SampleCollectionController],
  providers: [SampleCollectionService],
  exports: [SampleCollectionService],
})
export class SampleCollectionModule {}
