// src/roles/schemas/role.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, SchemaTypes, Types } from 'mongoose';

export type RoleDocument = Role & Document;

@Schema({ timestamps: true })
export class Role {
  @Prop({ required: true })
  name: string;

  @Prop({ type: [String], default: [] })
  permissions: string[];

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Lab', default: null })
  lab?: Types.ObjectId | null;

  @Prop({ default: false })
  isSystem?: boolean;
}

export const RoleSchema = SchemaFactory.createForClass(Role);

// ✅ Define index properly here
RoleSchema.index({ name: 1, lab: 1 }, { unique: true });




