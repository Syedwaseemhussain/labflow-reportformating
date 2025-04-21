import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import { Lab } from 'src/lab/schemas/labs.schema';

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  email: string;

  @Prop({ required: true })
  password: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Lab', required: true })
  lab: MongooseSchema.Types.ObjectId;

  @Prop({ required: true, enum: ['receptionist', 'technician', 'manager', 'owner', 'guest'], default: 'owner' })
  role: string;

  @Prop()
  mobile?: string;

  @Prop({ default: false })
  isPrimary: boolean; // 👈 used to identify the main owner



}

export const UserSchema = SchemaFactory.createForClass(User);
