import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AdminAuditLog, AdminAuditLogDocument } from './schemas/admin-audit-log.schema';

export interface AuditLogEntry {
  action: string;
  targetType: string;
  targetId: string | Types.ObjectId;
  targetName: string;
  performedBy: string | Types.ObjectId;
  performedByName?: string;
  details?: Record<string, any>;
  reason?: string;
}

@Injectable()
export class AdminAuditService {
  private readonly logger = new Logger(AdminAuditService.name);

  constructor(
    @InjectModel(AdminAuditLog.name, 'labflow_admin')
    private readonly auditModel: Model<AdminAuditLogDocument>,
  ) {}

  /**
   * Log an audit entry. Fire-and-forget — errors are caught and logged
   * so they never block the calling operation.
   */
  async log(entry: AuditLogEntry): Promise<void> {
    try {
      const performedByStr = String(entry.performedBy);
      const performedById = Types.ObjectId.isValid(performedByStr)
        ? new Types.ObjectId(performedByStr)
        : null;

      await this.auditModel.create({
        action: entry.action,
        targetType: entry.targetType,
        targetId: new Types.ObjectId(String(entry.targetId)),
        targetName: entry.targetName,
        performedBy: performedById,
        performedByName: entry.performedByName || 'Super Admin',
        details: entry.details || {},
        reason: entry.reason || '',
      });
    } catch (error) {
      this.logger.error(`Failed to write audit log: ${error.message}`, error.stack);
    }
  }

  async getAuditLogs(query: {
    page?: number;
    limit?: number;
    labId?: string;
    action?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<{ data: any[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = Math.max(query.page || 1, 1);
    const limit = Math.min(Math.max(query.limit || 20, 1), 100);
    const skip = (page - 1) * limit;

    const filter: any = {};

    if (query.labId) {
      filter.targetId = new Types.ObjectId(query.labId);
    }

    if (query.action) {
      filter.action = query.action;
    }

    if (query.startDate || query.endDate) {
      filter.createdAt = {};
      if (query.startDate) {
        filter.createdAt.$gte = new Date(query.startDate);
      }
      if (query.endDate) {
        const end = new Date(query.endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const [data, total] = await Promise.all([
      this.auditModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.auditModel.countDocuments(filter),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
