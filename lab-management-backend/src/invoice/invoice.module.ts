import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { InvoiceController } from './invoice.controller';
import { InvoiceService } from './invoice.service';

import { Invoice, InvoiceSchema } from './schemas/invoice.schema';
import { PatientTest, PatientTestSchema } from '../patient-test/schemas/patient-test.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Invoice.name, schema: InvoiceSchema },
      { name: PatientTest.name, schema: PatientTestSchema }, // ✅ required!
    ]),
  ],
  controllers: [InvoiceController],
  providers: [InvoiceService],
  exports: [InvoiceService], // optional
})
export class InvoiceModule {}
