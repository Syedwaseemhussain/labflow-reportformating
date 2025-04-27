import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module'; // ✅ Import this
import { TestsModule } from './tests/tests.module';
import { PatientsModule } from './patients/patients.module';
import { PatientTestModule } from './patient-test/patient-test.module';
import { InvoiceModule } from './invoice/invoice.module';
import { ExpenseModule } from './expense/expense.module';
import { DoctorsModule } from './doctors/doctors.module';


@Module({
  imports: [
    MongooseModule.forRoot('mongodb://localhost:27017/labflow'),
    UsersModule,
    AuthModule,
    TestsModule,
    PatientsModule,
    PatientTestModule,
    InvoiceModule,
    ExpenseModule,
    DoctorsModule, // ✅ Register it here, not inside itself
  ],
})
export class AppModule {}
