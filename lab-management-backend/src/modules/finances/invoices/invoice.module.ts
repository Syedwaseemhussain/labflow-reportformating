import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { InvoiceController } from './invoice.controller';
import { InvoiceService } from './invoice.service';

import { Invoice, InvoiceSchema } from './schemas/invoice.schema';
import { PatientTest, PatientTestSchema } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { Doctor, DoctorSchema } from '@/modules/panel_doctors/schemas/doctor.schema';
import { DoctorCommission, DoctorCommissionSchema } from '@/modules/panel_doctors/schemas/doctor-commission.schema';
import { DoctorCommissionPayment, DoctorCommissionPaymentSchema } from '@/modules/panel_doctors/schemas/doctor-commission-payment.schema';
import { Patient, PatientSchema } from '@modules/patients/schemas/patient.schema';
import { InvoiceCounterSchema } from './schemas/invoice-counter.schema';


// 💳 Payment Method
import { PaymentMethod, PaymentMethodSchema } from './payment-method/schemas/payment-method.schema';
import { PaymentMethodController } from './payment-method/payment-method.controller';
import { PaymentMethodService } from './payment-method/payment-method.service';

// 🏦 Bank Card
import { BankCard, BankCardSchema } from './bank-card/schemas/bank-card.schema';
import { BankCardController } from './bank-card/bank-card.controller';
import { BankCardService } from './bank-card/bank-card.service'; // ❌ previously '../../' — now ✅ '../'

import { PatientAccessModule } from '@/modules/patient-access/patient-access.module';
import { LabTest, LabTestSchema } from '@/modules/laboratories/lab-tests/schemas/lab-test.schema';
import { LabSettings, LabSettingsSchema } from '@/modules/laboratories/lab-settings/schemas/lab-settings.schema';
import { HealthPackage, HealthPackageSchema } from '@/modules/laboratories/lab-tests/schemas/health-package.schema';
import { TenantModule } from '@/shared/common/tenant/tenant.module';
import { ExpenseModule } from '../expense/expense.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Invoice.name, schema: InvoiceSchema },
      { name: PatientTest.name, schema: PatientTestSchema },
      { name: PaymentMethod.name, schema: PaymentMethodSchema },
      { name: BankCard.name, schema: BankCardSchema },
      { name: Doctor.name, schema: DoctorSchema },
      { name: DoctorCommission.name, schema: DoctorCommissionSchema },
      { name: DoctorCommissionPayment.name, schema: DoctorCommissionPaymentSchema },
      { name: Patient.name, schema: PatientSchema },
      { name: LabSettings.name, schema: LabSettingsSchema },
      {name: LabTest.name, schema: LabTestSchema},
      { name: HealthPackage.name, schema: HealthPackageSchema },
      { name: 'InvoiceCounter', schema: InvoiceCounterSchema },
    ]),
    PatientAccessModule, TenantModule, ExpenseModule,
  ],
  controllers: [InvoiceController, PaymentMethodController, BankCardController],
  providers: [InvoiceService, PaymentMethodService, BankCardService],
  exports: [InvoiceService, PaymentMethodService, BankCardService, MongooseModule],
})
export class InvoiceModule { }
