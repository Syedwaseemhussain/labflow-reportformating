import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { Role } from '../../roles/schemas/role.schema';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  email: string;

  @Prop()
  password: string;

  @Prop({ required: true })
  mobile: string;

  @Prop({ type: Types.ObjectId, ref: Role.name }) // ✅ Role linked by reference
  role: Types.ObjectId;

  @Prop({ default: 'active' })
  status: 'active' | 'inactive';

  @Prop({ default: false })
  isPrimary: boolean;

  @Prop({ type: Types.ObjectId, ref: 'Lab' })
  lab: Types.ObjectId;
}

export const UserSchema = SchemaFactory.createForClass(User);
