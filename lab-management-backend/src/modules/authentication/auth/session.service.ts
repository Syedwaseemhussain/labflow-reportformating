// src/modules/authentication/auth/session.service.ts
import {
    Injectable,
    UnauthorizedException,
    Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
    RefreshSession,
    RefreshSessionDocument,
} from '../schemas/refresh-session.schema';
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
    private readonly logger = new Logger(SessionService.name);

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

        const parser = new UAParser(dto.userAgent);
        const deviceName = `${parser.getBrowser().name} on ${parser.getOS().name}`;

        const session = await this.sessionModel.create({
            userId: dto.userId,
            sessionId: dto.sessionId,
            tokenFamily,
            refreshTokenHash: await bcrypt.hash(dto.refreshToken, 10),
            expiresAt,
            isRevoked: false,
            deviceId: dto.deviceId || dto.sessionId,
            deviceName,
            userAgent: dto.userAgent,
            ipAddress: dto.ipAddress,
            lastUsedAt: new Date(),
            rotationCount: 1,
        });

        return session;
    }

    /**
     * ✅ PRODUCTION-GRADE Rotate token
     *
     * Goals:
     * - Prevent multi-tab / multi-instance refresh races from revoking session family
     * - Enforce true token-reuse detection (security)
     * - Ensure rotation is atomic (optimistic concurrency)
     */
    async rotateToken(
        sessionId: string,
        oldRefreshToken: string,
        newRefreshToken: string,
    ): Promise<{ session: RefreshSessionDocument; graceHit: boolean }> {
        const now = new Date();

        // Configs (keep tight & explicit)
        const maxRotations = this.configService.get<number>(
            'SESSION_MAX_ROTATIONS',
            500,
        );
        const graceMs = this.configService.get<number>(
            'SESSION_ROTATION_GRACE_MS',
            10_000, // 10 seconds default
        );

        // 1) Read current session snapshot
        const session = await this.sessionModel.findOne({
            sessionId,
            isRevoked: false,
        });

        if (!session) {
            throw new UnauthorizedException('Session not found or revoked');
        }

        // 2) Expiry check
        if (now > session.expiresAt) {
            await this.revokeSession(session.sessionId, 'expired');
            throw new UnauthorizedException('Session expired');
        }

        // 3) Rotation cap
        if (session.rotationCount >= maxRotations) {
            await this.revokeSession(session.sessionId, 'rotation_limit');
            throw new Error('Session rotation limit exceeded');
        }

        // 4) Validate token against current hash
        const matchesCurrent = await bcrypt.compare(
            oldRefreshToken,
            session.refreshTokenHash,
        );

        // 5) Validate token against previous hash in grace window (parallel refresh)
        const withinGrace =
            !!session.lastRotatedAt &&
            now.getTime() - session.lastRotatedAt.getTime() <= graceMs;

        let matchesPrevious = false;
        if (!matchesCurrent && withinGrace && session.lastRefreshTokenHash) {
            matchesPrevious = await bcrypt.compare(
                oldRefreshToken,
                session.lastRefreshTokenHash,
            );
        }

        // 6) If token matches previous hash in grace: allow WITHOUT rotating again
        //    (Important: Don’t rotate again here, warna newRefreshToken mismatch scenario create hota hai)
        if (!matchesCurrent && matchesPrevious) {
            // optional: keep session alive / update lastUsedAt
            await this.sessionModel.updateOne(
                { _id: session._id },
                { $set: { lastUsedAt: now } },
            );

            this.logger.debug(
                `Grace hit: session=${sessionId} parallel refresh accepted`,
            );

            // Return latest session state (not required, but safer)
            const latest = await this.sessionModel.findById(session._id);
            return { session: latest ?? session, graceHit: true };
        }

        // 7) If neither matches => true reuse (attack or stolen token)
        if (!matchesCurrent) {
            await this.revokeSessionFamily(session.tokenFamily, 'token_reuse');
            throw new UnauthorizedException(
                'Token reuse detected - all sessions in family revoked',
            );
        }

        // 8) Atomic rotate (optimistic concurrency):
        //    Only succeed if refreshTokenHash is still the one we validated.
        const newHash = await bcrypt.hash(newRefreshToken, 10);

        const newExpiresAt = new Date(now);
        newExpiresAt.setDate(newExpiresAt.getDate() + 7);

        const updated = await this.sessionModel.findOneAndUpdate(
            {
                _id: session._id,
                isRevoked: false,
                // ✅ Key concurrency guard:
                refreshTokenHash: session.refreshTokenHash,
                rotationCount: session.rotationCount,
                expiresAt: { $gt: now },
            },
            {
                $set: {
                    lastRefreshTokenHash: session.refreshTokenHash,
                    lastRotatedAt: now,
                    refreshTokenHash: newHash,
                    lastUsedAt: now,
                    expiresAt: newExpiresAt,
                },
                $inc: { rotationCount: 1 },
            },
            { new: true },
        );

        // 9) If atomic update failed, someone else rotated between our read & write
        //    Treat as parallel refresh, re-check grace instead of revoking family.
        if (!updated) {
            const latest = await this.sessionModel.findOne({
                sessionId,
                isRevoked: false,
            });

            if (!latest) {
                throw new UnauthorizedException('Session not found or revoked');
            }

            const stillWithinGrace =
                !!latest.lastRotatedAt &&
                now.getTime() - latest.lastRotatedAt.getTime() <= graceMs;

            if (stillWithinGrace && latest.lastRefreshTokenHash) {
                const ok = await bcrypt.compare(
                    oldRefreshToken,
                    latest.lastRefreshTokenHash,
                );
                if (ok) {
                    await this.sessionModel.updateOne(
                        { _id: latest._id },
                        { $set: { lastUsedAt: now } },
                    );

                    this.logger.debug(
                        `Atomic race: session=${sessionId} accepted via grace after concurrent rotation`,
                    );

                    return { session: latest, graceHit: true };
                }
            }

            // If not grace-valid, now it looks like real reuse or invalid token.
            await this.revokeSessionFamily(latest.tokenFamily, 'token_reuse');
            throw new UnauthorizedException(
                'Token reuse detected - all sessions in family revoked',
            );
        }

        return { session: updated, graceHit: false };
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
            { isRevoked: true, revokedReason: reason },
        );
    }

    // ✅ Revoke all sessions in token family (security breach)
    async revokeSessionFamily(tokenFamily: string, reason: string) {
        await this.sessionModel.updateMany(
            { tokenFamily },
            { isRevoked: true, revokedReason: reason },
        );
    }

    // ✅ Revoke all sessions for user (logout all devices)
    async revokeAllUserSessions(userId: string, reason: string = 'user_action') {
        await this.sessionModel.updateMany(
            { userId },
            { isRevoked: true, revokedReason: reason },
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
            const toRevoke = sessions.slice(maxSessions);
            await this.sessionModel.updateMany(
                { sessionId: { $in: toRevoke.map((s) => s.sessionId) } },
                { isRevoked: true, revokedReason: 'session_limit_exceeded' },
            );
        }
    }

    // ✅ Update session
    async updateLastUsed(sessionId: string): Promise<void> {
        await this.sessionModel.updateOne(
            { sessionId },
            { lastUsedAt: new Date() },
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