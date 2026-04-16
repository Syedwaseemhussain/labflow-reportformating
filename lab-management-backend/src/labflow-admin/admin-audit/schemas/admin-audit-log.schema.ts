import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AdminAuditLogDocument = AdminAuditLog & Document;

@Schema({ collection: 'admin_audit_logs', timestamps: true })
export class AdminAuditLog {
  @Prop({
    required: true,
    enum: [
      'LAB_STATUS_CHANGE',
      'BILLING_CHANGE',
      'PLAN_CHANGE',
      'LAB_CREATED',
      'LAB_DELETED',
    ],
  })
  action: string;

  @Prop({ required: true, enum: ['lab', 'billing', 'user'] })
  targetType: string;

  @Prop({ type: Types.ObjectId, required: true, index: true })
  targetId: Types.ObjectId;

  @Prop({ required: true })
  targetName: string;

  @Prop({ type: Types.ObjectId })
  performedBy: Types.ObjectId;

  @Prop()
  performedByName: string;

  @Prop({ type: Object })
  details: Record<string, any>;

  @Prop()
  reason: string;
}

export const AdminAuditLogSchema = SchemaFactory.createForClass(AdminAuditLog);

// Indexes for efficient querying
AdminAuditLogSchema.index({ createdAt: -1 });
AdminAuditLogSchema.index({ action: 1, createdAt: -1 });
AdminAuditLogSchema.index({ targetId: 1, createdAt: -1 });
