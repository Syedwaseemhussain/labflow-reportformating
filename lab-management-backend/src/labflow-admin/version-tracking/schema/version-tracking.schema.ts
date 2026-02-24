import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({
    collection: 'lab_versions',
    timestamps: true
})
export class VersionTracking extends Document {
    @Prop({ type: Types.ObjectId, ref: 'Lab', required: true, index: true })
    labId: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
    userId: Types.ObjectId;

    @Prop({ required: true, index: true })
    appVersion: string;

    @Prop({ type: Date, default: Date.now, index: true })
    lastSeenAt: Date;

    // ✅ Optional - future use ke liye (browser, device etc)
    @Prop({ type: Object })
    metadata?: Record<string, any>;
}

export const VersionTrackingSchema = SchemaFactory.createForClass(VersionTracking);

// ✅ Your indexes - perfect!
VersionTrackingSchema.index({ labId: 1, userId: 1 }, { unique: true });
VersionTrackingSchema.index({ labId: 1, appVersion: 1 });
VersionTrackingSchema.index({ lastSeenAt: -1 });

// ✅ ADD THIS - auto delete after 90 days (no cron job needed!)
VersionTrackingSchema.index(
    { lastSeenAt: 1 },
    { expireAfterSeconds: 7776000 } // 90 days = 90*24*60*60
);