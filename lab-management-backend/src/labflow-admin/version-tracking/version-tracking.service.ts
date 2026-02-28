import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {compareVersions} from "compare-versions";
import { VersionTracking } from './schema/version-tracking.schema';

@Injectable()
export class VersionTrackingService {
    constructor(
        @InjectModel(VersionTracking.name, 'labflow_admin')
        private readonly versionModel: Model<VersionTracking>,
    ) { }

    // --------------------------------------------------
    // 🔄 Track Version (Login + 60–120 min polling)
    // --------------------------------------------------
    async trackVersion(
        labId: string,
        userId: string,
        version: string,
        metadata?: Record<string, any>,
    ): Promise<void> {
        const now = new Date();

        const updatePayload: any = {
            appVersion: version,
            lastSeenAt: now,
        };

        if (metadata && Object.keys(metadata).length > 0) {
            updatePayload.metadata = metadata;
        }

        await this.versionModel.updateOne(
            {
                labId: new Types.ObjectId(labId),
                userId: new Types.ObjectId(userId),
            },
            { $set: updatePayload },
            { upsert: true },
        );
    }

    // --------------------------------------------------
    // 📊 SuperAdmin – Active Users Version Stats (24h)
    // --------------------------------------------------
    async getVersionStats() {
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

        const versions = await this.versionModel.aggregate([
            { $match: { lastSeenAt: { $gte: since } } },
            {
                $group: {
                    _id: '$appVersion',
                    count: { $sum: 1 },
                },
            },
            { $sort: { count: -1 } },
        ]);

        const totalActiveUsers = versions.reduce(
            (sum, v) => sum + v.count,
            0,
        );

        return {
            totalActiveUsers,
            versions,
            generatedAt: new Date(),
        };
    }

    // --------------------------------------------------
    // 🏢 Lab-Level Version Summary (Important for SaaS)
    // --------------------------------------------------
    async getLabLevelSummary() {
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

        return this.versionModel.aggregate([
            { $match: { lastSeenAt: { $gte: since } } },

            // Latest version per lab (since unique per user)
            {
                $group: {
                    _id: '$labId',
                    versions: { $addToSet: '$appVersion' },
                    users: { $sum: 1 },
                },
            },

            {
                $project: {
                    labId: '$_id',
                    versions: 1,
                    users: 1,
                    versionCount: { $size: '$versions' },
                },
            },

            { $sort: { users: -1 } },
        ]);
    }

    // --------------------------------------------------
    // 🚀 Current Version Per Lab
    // --------------------------------------------------
    async getLabVersionUsage() {
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

        return this.versionModel.aggregate([
            {
                $match: {
                    lastSeenAt: { $gte: since }
                }
            },
            {
                $group: {
                    _id: {
                        labId: "$labId",
                        version: "$appVersion"
                    },
                    users: { $sum: 1 }
                }
            },
            {
                $group: {
                    _id: "$_id.labId",
                    versions: {
                        $push: {
                            version: "$_id.version",
                            users: "$users"
                        }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    labId: "$_id",
                    versions: 1
                }
            }
        ]);
    }

    // --------------------------------------------------
    // Active Users
    // --------------------------------------------------
    async getActiveNowCount() {
        const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);

        const result = await this.versionModel.aggregate([
            {
                $match: {
                    lastSeenAt: { $gte: fifteenMinutesAgo },
                    labId: { $ne: null }
                }
            },
            {
                $group: {
                    _id: "$labId",
                    activeNow: { $sum: 1 }
                }
            }
        ]);

        return result.map(r => ({
            labId: r._id.toString(),
            activeNow: r.activeNow
        }));
    }

    // --------------------------------------------------
    // ⚠️ Get Outdated Users
    // --------------------------------------------------
    async getOutdatedUsers(currentVersion: string) {
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

        const activeUsers = await this.versionModel.find({
            lastSeenAt: { $gte: since },
        }).populate('labId', 'name shortCode')
            .populate('userId', 'email name')
            .lean();

        return activeUsers.filter(user =>
            compareVersions(user.appVersion, currentVersion) < 0
        );
    }
}