// labs.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { Lab, LabSchema } from './schemas/labs.schema';
import { User, UserSchema } from '@modules/user-management/users/schemas/user.schema';
import { Patient, PatientSchema } from '@modules/patients/schemas/patient.schema';
import { PatientTest, PatientTestSchema } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { Invoice, InvoiceSchema } from '@modules/finances/invoices/schemas/invoice.schema';

import { LabService } from './lab.service';       // ✅ add service
import { LabController } from './lab.controller'; // ✅ add controller
import { SuperAdminAuthGuard } from './super-admin-auth.guard';
import { TenantModule } from '@/shared/common/tenant/tenant.module';



@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Lab.name, schema: LabSchema },
      { name: User.name, schema: UserSchema },
      { name: Patient.name, schema: PatientSchema },
      { name: PatientTest.name, schema: PatientTestSchema },
      { name: Invoice.name, schema: InvoiceSchema },
    ]),
    JwtModule,TenantModule,
  ],
  providers: [LabService, SuperAdminAuthGuard],
  controllers: [LabController],
  exports: [MongooseModule, LabService], // ✅ export service if used in other modules
})
export class LabsModule { }

