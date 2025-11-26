import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { AdminRole } from './admin-role.schema';

@Schema({ timestamps: true })
export class AdminUser extends Document {

    @Prop({ required: true })
    name: string;

    @Prop({ required: true, unique: true })
    email: string;

    @Prop({ required: true })
    password: string;

    @Prop()
    mobile: string;

    @Prop({ type: Types.ObjectId, ref: 'AdminRole', required: true })
    role: AdminRole | Types.ObjectId;


    @Prop({ default: 'active' })
    status: string;

    @Prop({ default: false })
    emailVerified: boolean;

    @Prop()
    refreshToken?: string;
}
export type AdminUserDocument = AdminUser & Document;
export const AdminUserSchema = SchemaFactory.createForClass(AdminUser);
