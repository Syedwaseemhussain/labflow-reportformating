import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document, Types } from "mongoose";

@Schema({ timestamps: true })
export class LabStaffDoctor extends Document {
  @Prop({ required: true })
  name: string;

  @Prop({ type: [String], default: [] })
  qualification: string[];

  @Prop()
  pmdcNumber: string;

  @Prop()
  phone: string;

  @Prop()
  email: string;

  @Prop({ default: true })
  showOnReport: boolean;

  @Prop({ type: Types.ObjectId, ref: "Lab", required: true })
  labId: Types.ObjectId;
}


export const LabStaffDoctorSchema = SchemaFactory.createForClass(LabStaffDoctor);

LabStaffDoctorSchema.index(
  { name: 1, phone: 1, labId: 1 }, 
  { unique: true, name: "unique_doctor_per_lab" }
);
