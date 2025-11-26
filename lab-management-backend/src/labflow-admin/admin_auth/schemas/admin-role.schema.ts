// src/labflow-admin/admin_auth/schemas/admin-role.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type AdminRoleDocument = AdminRole & Document;

@Schema({ timestamps: true, collection: 'admin_roles' })
export class AdminRole {
    @Prop({ required: true, unique: true })
    name: string;

    @Prop({ type: [String], default: [] })
    permissions: string[];
}

export const AdminRoleSchema = SchemaFactory.createForClass(AdminRole);
