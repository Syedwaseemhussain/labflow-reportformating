// src/labflow-admin/admin_auth/admin-auth.service.ts
import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { AdminUserDocument } from './schemas/admin-user.schema';
import { AdminRole, AdminRoleDocument } from './schemas/admin-role.schema';

@Injectable()
export class AdminAuthService {
    constructor(
        @InjectModel('AdminUser', 'labflow_admin') private adminModel: Model<AdminUserDocument>,
        @InjectModel('AdminRole', 'labflow_admin') private adminRoleModel: Model<AdminRoleDocument>,
        private readonly jwtService: JwtService,
    ) { }

    async validateLogin(email: string, password: string) {
        console.log('🟡 ADMIN LOGIN ATTEMPT:', email);

        try {
            const admin = await this.adminModel
                .findOne({ email })
                .populate('role')
                .exec();

            if (!admin) {
                console.log('❌ ADMIN NOT FOUND IN DATABASE');
                throw new UnauthorizedException('Invalid credentials');
            }

            // ✅ Password check with debug
            const match = await bcrypt.compare(password, admin.password);
            console.log('🔍 PASSWORD COMPARISON:', {
                providedPassword: password.substring(0, 3) + '...', // First 3 chars only
                storedHash: admin.password.substring(0, 10) + '...', // First 10 chars
                match: match
            });

            if (!match) {
                console.log('❌ PASSWORD MISMATCH');
                throw new UnauthorizedException('Invalid credentials');
            }

            if (admin.status !== 'active') {
                console.log('❌ ADMIN ACCOUNT INACTIVE');
                throw new UnauthorizedException('Admin account is inactive');
            }

            return admin;

        } catch (error) {
            console.log('❌ ADMIN LOGIN ERROR:', error.message);
            throw error;
        }
    }


    async createAdminTokens(admin: AdminUserDocument) {
        let roleDoc: AdminRole | null;

        if (admin.role && typeof admin.role === "object" && "name" in admin.role) {
            // populated role
            roleDoc = admin.role as AdminRole;
        } else {
            // role is ObjectId -> fetch it
            roleDoc = await this.adminRoleModel.findById(admin.role).lean();
        }

        if (!roleDoc) {
            throw new UnauthorizedException("Admin role not found");
        }


        const roleName = roleDoc?.name ?? 'superadmin';
        const permissions = roleDoc?.permissions ?? [];

        const payload = {
            sub: String(admin._id),
            sessionType: "superadmin",
            aud: "labflow_admin",
        };

        const accessToken = this.jwtService.sign(payload, {
            secret: process.env.ADMIN_JWT_SECRET,
            expiresIn: process.env.ADMIN_JWT_ACCESS_EXPIRES || "1h",
        });

        const refreshToken = this.jwtService.sign(payload, {
            secret: process.env.ADMIN_JWT_REFRESH_SECRET,
            expiresIn: process.env.ADMIN_JWT_REFRESH_EXPIRES || "7d",
        });

        return { accessToken, refreshToken };
    }


    //---- Refresh Token---------

    async refreshAdminToken(refreshToken: string) {
        try {
            // Verify admin refresh token signed with admin refresh secret
            const payload = this.jwtService.verify(refreshToken, {
                secret: process.env.ADMIN_JWT_REFRESH_SECRET,
            });

            // Load admin document (we need the document to save the hashed token)
            const adminId = payload.sub;
            if (!adminId) {
                throw new UnauthorizedException("Invalid admin refresh token");
            }

            const admin = await this.adminModel.findOne({
                _id: adminId,
                status: 'active'
            }).populate('role').exec();


            if (!admin?.refreshToken) {
                throw new UnauthorizedException("No refresh token found for admin");
            }

            // Compare hashed refresh token stored in DB
            const isValid = await bcrypt.compare(refreshToken, admin.refreshToken);
            if (!isValid) throw new UnauthorizedException("Refresh token mismatch");

            // Ensure role info is available (populate or fetch)
            let roleDoc: AdminRole | null = null;

            // If role is already populated object
            if (admin.role && typeof admin.role === "object" && "name" in admin.role) {
                roleDoc = admin.role as AdminRole;
            } else {
                // Otherwise fetch from DB
                roleDoc = await this.adminRoleModel.findById(admin.role).lean().exec();
            }

            // After fetching, check null
            if (!roleDoc) {
                throw new UnauthorizedException("Admin role not found");
            }


            // Generate both tokens using the same helper used at login
            const { accessToken: newAccessToken, refreshToken: newRefreshToken } =
                await this.createAdminTokens(admin);

            // Save new hashed refresh token
            admin.refreshToken = await bcrypt.hash(newRefreshToken, 10);
            await admin.save();

            return {
                accessToken: newAccessToken,
                refreshToken: newRefreshToken,
            };

        } catch (e) {
            console.log("Admin refresh token error:", e.message);
            throw new UnauthorizedException("Invalid or expired admin refresh token");
        }
    }


    // ✅ Save Admin Refresh Token helper method
    async saveAdminRefreshToken(adminId: string, refreshToken: string) {
        const hashedToken = await bcrypt.hash(refreshToken, 10);
        await this.adminModel.updateOne(
            { _id: adminId },
            { refreshToken: hashedToken }
        );
    }


    // optional admin creation helper (used by seed)
    async createAdmin(data: { name: string; email: string; password: string; roleId: string; mobile?: string }) {
        const existing = await this.adminModel.findOne({ email: data.email });
        if (existing) throw new BadRequestException('Email already exists');

        const hash = await bcrypt.hash(data.password, 10);
        const created = await this.adminModel.create({
            name: data.name,
            email: data.email,
            password: hash,
            mobile: data.mobile,
            role: new Types.ObjectId(data.roleId),
            status: 'active',
        });
        return created;
    }
}
