import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { Role } from '../../roles/schemas/role.schema';

export type UserDocument = User & Document<Types.ObjectId>;;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  email: string;

  @Prop()
  password: string;

  @Prop({ required: true })
  mobile: string;

  @Prop({ type: Types.ObjectId, ref: Role.name }) // ✅ Role linked by reference
  role: Types.ObjectId;
  @Prop()
  jobTitle?: string;

  @Prop()
  department?: string;

  @Prop({
    type: String,
    enum: ['light', 'dark', 'system'],
    default: 'system',
  })
  themePreference?: string;

  @Prop({
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active',
    lowercase: true,
    trim: true,
  })
  status: 'active' | 'inactive' | 'suspended';


  @Prop({ default: false })
  isPrimary: boolean;

  @Prop({ type: Types.ObjectId, ref: 'Lab' })
  lab: Types.ObjectId;

  // ✅ Email verification fields
  @Prop({ default: false })
  emailVerified: boolean;

  @Prop()
  emailVerificationOtp?: string;

  @Prop()
  otpExpiry?: Date;

  //Password reset

  @Prop()
  resetPasswordOtp?: string;

  @Prop()
  resetPasswordOtpExpiry?: Date;

  @Prop()
  refreshToken?: string;

  @Prop()
  patientId?: string;

  @Prop({ type: Types.ObjectId, ref: 'Patient' })
  linkedPatient?: Types.ObjectId;

  @Prop()
  lastLoginAt?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
// ✅ Compound index: (email + lab must be unique together)
UserSchema.index({ email: 1, lab: 1 }, { unique: true });
UserSchema.index(
  { patientId: 1, lab: 1 },
  {
    unique: true,
    sparse: true,
    partialFilterExpression: { patientId: { $exists: true, $type: "string", $ne: "" } }
  }
);


