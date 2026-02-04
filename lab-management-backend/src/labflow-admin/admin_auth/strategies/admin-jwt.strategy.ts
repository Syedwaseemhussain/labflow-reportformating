import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AdminUserDocument } from '../schemas/admin-user.schema';
import { AdminRoleDocument } from '../schemas/admin-role.schema';

@Injectable()
export class AdminJwtStrategy extends PassportStrategy(Strategy, 'admin-jwt') {
    constructor(
        @InjectModel('AdminUser', 'labflow_admin')
        private adminModel: Model<AdminUserDocument>,

        @InjectModel('AdminRole', 'labflow_admin')
        private adminRoleModel: Model<AdminRoleDocument>,
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromExtractors([
                (req) => req?.cookies?.admin_accessToken, // ✅ cookie
                ExtractJwt.fromAuthHeaderAsBearerToken(), // optional fallback
            ]),
            ignoreExpiration: false,
            secretOrKey: process.env.ADMIN_JWT_SECRET,
        });

    }

    async validate(payload: any) {
        const adminId = payload.sub || payload._id;
        if (!adminId) {
            throw new UnauthorizedException('Invalid admin token');
        }

        // ✅ Without populate - manually get role
        const admin = await this.adminModel
            .findById(adminId)
            .lean();

        if (!admin) throw new UnauthorizedException('Admin not found');
        if (admin.status !== 'active') throw new UnauthorizedException('Admin disabled');
        if (payload.aud && payload.aud !== 'labflow_admin') {
            throw new UnauthorizedException('Invalid admin token audience');
        }


        // ✅ Manually get role data
        const roleData = await this.adminRoleModel
            .findById(admin.role)
            .lean();

        if (!roleData) throw new UnauthorizedException('Admin role invalid');

        return {
            _id: admin._id.toString(),
            email: admin.email,
            name: admin.name,
            roleName: roleData.name,
            roleId: roleData._id.toString(),
            permissions: roleData.permissions || [], // ✅ Safe access
        };
    }
}
