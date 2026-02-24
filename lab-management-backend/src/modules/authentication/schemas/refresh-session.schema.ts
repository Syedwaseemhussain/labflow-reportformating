// src/modules/authentication/auth/schemas/refresh-session.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type RefreshSessionDocument = RefreshSession & Document;

@Schema({ timestamps: true })
export class RefreshSession {
    @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
    userId: Types.ObjectId;

    @Prop({ type: String, required: true, unique: true })
    sessionId: string; // UUID for this session/device

    @Prop({ type: String, required: true })
    tokenFamily: string; // UUID for token rotation chain

    @Prop({ type: String, required: true })
    refreshTokenHash: string; // Bcrypt hash of current refresh token

    @Prop({ type: String })
    lastRefreshTokenHash: string; // Bcrypt hash of previous refresh token for grace period

    @Prop({ type: Date })
    lastRotatedAt: Date; // Timestamp of last rotation

    @Prop({ type: Number, default: 1 })
    rotationCount: number; // How many times rotated in this session

    @Prop({ type: Date, required: true })
    expiresAt: Date;

    // Device fingerprint
    @Prop({ type: String })
    deviceId: string; // Browser fingerprint or device ID

    @Prop({ type: String })
    deviceName: string; // "Chrome on Windows", "Safari on iPhone"

    @Prop({ type: String })
    ipAddress: string;

    @Prop({ type: String })
    userAgent: string;

    // Metadata
    @Prop({ type: Date, default: Date.now })
    lastUsedAt: Date;

    @Prop({ type: Boolean, default: false })
    isRevoked: boolean; // Manual logout or security breach

    @Prop({ type: String })
    revokedReason: string; // "user_logout", "token_reuse", "admin_action"

    createdAt: Date;
    updatedAt: Date;
}

export const RefreshSessionSchema = SchemaFactory.createForClass(RefreshSession);

// Indexes for performance
RefreshSessionSchema.index({ sessionId: 1, isRevoked: 1 });
RefreshSessionSchema.index({ userId: 1, isRevoked: 1, expiresAt: 1 });
RefreshSessionSchema.index({ tokenFamily: 1 });
RefreshSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // Auto-delete expired