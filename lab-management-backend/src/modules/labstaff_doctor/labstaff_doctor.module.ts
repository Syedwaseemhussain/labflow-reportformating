import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { LabStaffDoctor, LabStaffDoctorSchema } from "./schema/labstaff_doctor.schema";
import { LabStaffDoctorService } from "./labstaff_doctor.service";
import { LabStaffDoctorController } from "./labstaff_doctor.controller";
import { TenantModule } from "@/shared/common/tenant/tenant.module";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LabStaffDoctor.name, schema: LabStaffDoctorSchema }
    ]),
    TenantModule,
  ],
  controllers: [LabStaffDoctorController],
  providers: [LabStaffDoctorService],
  exports: [LabStaffDoctorService], // Agar kisi aur module ko chahiye ho
})
export class LabStaffDoctorModule {}
