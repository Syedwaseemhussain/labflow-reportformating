// src/modules/authentication/auth/session.service.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RefreshSession, RefreshSessionDocument } from '../schemas/refresh-session.schema';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { UAParser } from 'ua-parser-js';
import { ConfigService } from '@nestjs/config';


export interface CreateSessionDto {

    sessionId: string;
    userId: string;
    refreshToken: string;
    deviceId?: string;
    userAgent?: string;
    ipAddress?: string;
}

@Injectable()
export class SessionService {
    constructor(
        @InjectModel(RefreshSession.name)
        private sessionModel: Model<RefreshSessionDocument>,
        private configService: ConfigService,
    ) { }

    // ✅ Create new session on login
    async createSession(dto: CreateSessionDto): Promise<RefreshSessionDocument> {
        if (!dto.sessionId) {
            throw new Error('sessionId is required');
        }
        const tokenFamily = uuidv4();
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

        // Parse user agent for device info
        const parser = new UAParser(dto.userAgent);
        const deviceName = `${parser.getBrowser().name} on ${parser.getOS().name}`;

        const session = await this.sessionModel.create({
            userId: dto.userId,
            sessionId: dto.sessionId,
            tokenFamily,
            refreshTokenHash: await bcrypt.hash(dto.refreshToken, 10),
            expiresAt,
            isRevoked: false,
            deviceId: dto.deviceId || dto.sessionId, // Fallback to sessionId
            deviceName,
            userAgent: dto.userAgent,
            ipAddress: dto.ipAddress,
            lastUsedAt: new Date(),
            rotationCount: 1,
        });

        return session;
    }

    // ✅ Rotate token in existing session
    async rotateToken(
        sessionId: string,
        oldRefreshToken: string,
        newRefreshToken: string,
    ): Promise<RefreshSessionDocument> {
        const session = await this.sessionModel.findOne({
            sessionId,
            isRevoked: false,
        });

        if (!session) {
            throw new UnauthorizedException('Session not found or revoked');
        }

        // Check if expired
        if (new Date() > session.expiresAt) {
            await this.revokeSession(session.sessionId, 'expired');
            throw new UnauthorizedException('Session expired');
        }

        const maxRotations = this.configService.get<number>('SESSION_MAX_ROTATIONS', 500,);
        if (session.rotationCount >= maxRotations) {
            await this.revokeSession(session.sessionId, 'rotation_limit');
            throw new Error('Session rotation limit exceeded');
        }


        // Verify old token
        const isValid = await bcrypt.compare(oldRefreshToken, session.refreshTokenHash);
        if (!isValid) {
            // 🚨 TOKEN REUSE DETECTED!
            await this.revokeSessionFamily(session.tokenFamily, 'token_reuse');
            throw new UnauthorizedException('Token reuse detected - all sessions in family revoked');
        }

        // Rotate token
        session.refreshTokenHash = await bcrypt.hash(newRefreshToken, 10);
        session.rotationCount += 1;
        session.lastUsedAt = new Date();

        // Extend expiry on rotation (optional - rolling window)
        const newExpiresAt = new Date();
        newExpiresAt.setDate(newExpiresAt.getDate() + 7);
        session.expiresAt = newExpiresAt;

        await session.save();
        return session;
    }

    // ✅ Verify session exists and valid
    async verifySession(sessionId: string): Promise<RefreshSessionDocument | null> {
        return this.sessionModel.findOne({
            sessionId,
            isRevoked: false,
            expiresAt: { $gt: new Date() },
        });
    }

    // ✅ Revoke single session (logout from one device)
    async revokeSession(sessionId: string, reason: string = 'user_logout') {
        await this.sessionModel.updateOne(
            { sessionId },
            {
                isRevoked: true,
                revokedReason: reason,
            },
        );
    }

    // ✅ Revoke all sessions in token family (security breach)
    async revokeSessionFamily(tokenFamily: string, reason: string) {
        await this.sessionModel.updateMany(
            { tokenFamily },
            {
                isRevoked: true,
                revokedReason: reason,
            },
        );
    }

    // ✅ Revoke all sessions for user (logout all devices)
    async revokeAllUserSessions(userId: string, reason: string = 'user_action') {
        await this.sessionModel.updateMany(
            { userId },
            {
                isRevoked: true,
                revokedReason: reason,
            },
        );
    }

    // ✅ Get active sessions for user (for session management UI)
    async getUserSessions(userId: string): Promise<RefreshSessionDocument[]> {
        return this.sessionModel
            .find({
                userId,
                isRevoked: false,
                expiresAt: { $gt: new Date() },
            })
            .sort({ lastUsedAt: -1 })
            .lean();
    }

    // ✅ Enforce session limit per user (optional)
    async enforceSessionLimit(userId: string, maxSessions: number = 5) {
        const sessions = await this.sessionModel
            .find({
                userId,
                isRevoked: false,
            })
            .sort({ lastUsedAt: -1 })
            .limit(maxSessions + 1);

        if (sessions.length > maxSessions) {
            // Revoke oldest sessions
            const toRevoke = sessions.slice(maxSessions);
            await this.sessionModel.updateMany(
                {
                    sessionId: { $in: toRevoke.map((s) => s.sessionId) },
                },
                {
                    isRevoked: true,
                    revokedReason: 'session_limit_exceeded',
                },
            );
        }
    }

    // ✅ Update session
    async updateLastUsed(sessionId: string): Promise<void> {
        await this.sessionModel.updateOne(
            { sessionId },
            { lastUsedAt: new Date() }
        );
    }

    // ✅ Cleanup expired sessions (run as cron job)
    async cleanupExpiredSessions() {
        const result = await this.sessionModel.deleteMany({
            expiresAt: { $lt: new Date() },
        });
        return result.deletedCount;
    }


}