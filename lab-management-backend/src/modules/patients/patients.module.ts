import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PatientController } from './patients.controller';
import { PatientService } from './patients.service';
import { Patient, PatientSchema } from './schemas/patient.schema';
import { UsersModule } from '@/modules/user-management/users/users.module';
import { SharedAuthModule } from '@shared/common/shared-auth.module';
import { PatientJwtAuthGuard } from '@shared/common/guards/patient-jwt-auth.guard';
import { Invoice, InvoiceSchema } from '@modules/finances/invoices/schemas/invoice.schema';
import { PatientTest, PatientTestSchema } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { Doctor, DoctorSchema } from '@/modules/panel_doctors/schemas/doctor.schema';
import { InvoiceCounterSchema } from '@modules/finances/invoices/schemas/invoice-counter.schema';
import { Lab, LabSchema } from '@modules/laboratories/labs/schemas/labs.schema';
import { LabTest, LabTestSchema } from '../laboratories/lab-tests/schemas/lab-test.schema';
import { PatientAccessModule } from '@/modules/patient-access/patient-access.module';
import { DoctorCommission, DoctorCommissionSchema } from '../panel_doctors/schemas/doctor-commission.schema';



@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Patient.name, schema: PatientSchema },
      { name: PatientTest.name, schema: PatientTestSchema },
      { name: Doctor.name, schema: DoctorSchema },
      { name: Invoice.name, schema: InvoiceSchema },
      { name: 'InvoiceCounter', schema: InvoiceCounterSchema },
      { name: Lab.name, schema: LabSchema },
      { name: LabTest.name, schema: LabTestSchema },
      { name: DoctorCommission.name, schema: DoctorCommissionSchema }

    ]),
    UsersModule, SharedAuthModule, PatientAccessModule,
  ],
  controllers: [PatientController],
  providers: [PatientService],

})
export class PatientsModule { }
