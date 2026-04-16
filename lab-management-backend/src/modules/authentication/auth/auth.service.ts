import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '@modules/user-management/users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { InjectModel } from '@nestjs/mongoose';
import { Lab, LabDocument } from '@modules/laboratories/labs/schemas/labs.schema';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from "@modules/user-management/users/schemas/user.schema";
import { AdminUser, AdminUserDocument } from '@/labflow-admin/admin_auth/schemas/admin-user.schema';
import { AdminAuthService } from '@/labflow-admin/admin_auth/admin_auth.service';
import { SessionService } from './session.service';
import { v4 as uuidv4 } from 'uuid';

// ✅ Add LoginContext interface
export interface LoginContext {
  ipAddress?: string;
  userAgent?: string;
  deviceId?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private sessionService: SessionService,
    private superAdminAuthService: AdminAuthService,
    @InjectModel(Lab.name) private labModel: Model<LabDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(AdminUser.name, 'labflow_admin') private superAdminModel: Model<AdminUserDocument>,
  ) { }

  // Validate user credentials
  async validateUser(email: string, password: string) {
    const user = await this.usersService.findByEmail(email) as UserDocument;
    if (!user) throw new UnauthorizedException('Invalid credentials');

    await user.populate(['lab', 'role']);

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new UnauthorizedException('Invalid credentials');

    if (!user.emailVerified) {
      throw new UnauthorizedException({
        message: "Email not verified, Please verify it First.",
        isEmailVerified: false,
        email: user.email,
      });
    }

    if (user.status !== 'active') {
      if (user.status === 'suspended') {
        throw new UnauthorizedException('Account suspended. Contact support.');
      }
      throw new UnauthorizedException('User account is inactive');
    }
    return user;
  }

  // ✅ CORRECTED: Login function
  async login(email: string, password: string, context: LoginContext = {}) {
    // -------------------------
    // ADMIN LOGIN FLOW
    // -------------------------
    try {
      const admin = await this.superAdminAuthService.validateLogin(email, password);

      if (admin) {
        const role = admin.role;

        const adminPayload = {
          _id: String(admin._id),
          name: admin.name,
          email: admin.email,
          role: typeof role === 'object' && 'name' in role ? role.name : "superadmin",
          permissions: typeof role === 'object' && 'permissions' in role ? role.permissions : [],
          labId: null,
          labName: null,
          labShortCode: null,
        };

        const { accessToken, refreshToken } = this.generateTokens(
          adminPayload,
          true
        );

        admin.refreshToken = await bcrypt.hash(refreshToken, 10);
        await admin.save();

        return {
          accessToken,
          refreshToken,
          user: adminPayload,
          sessionType: 'superadmin',
        };
      }
    } catch (error) {
      // Silent fallback to regular user login
    }

    // -------------------------
    // LAB USER LOGIN FLOW
    // -------------------------
    const user = await this.validateUser(email, password);
    await user.populate(["lab", "role"]);

    const role = user.role as any;
    const lab = user.lab ? (user.lab as any) : null;

    if (!lab && role?.name !== "superadmin") {
      throw new UnauthorizedException("Lab info incomplete or shortCode missing.");
    }

    const userPayload = {
      _id: String(user._id),
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      jobTitle: (user as any).jobTitle || "",
      department: (user as any).department || "",
      role: role.name,
      permissions: role.permissions,
      labId: lab?._id || null,
      labName: lab?.name || null,
      labShortCode: lab?.shortCode || null,

    };

    const sessionId = uuidv4();
    const tokens = this.generateTokens(userPayload, false, sessionId);

    await this.sessionService.createSession({
      sessionId,
      userId: String(user._id),
      refreshToken: tokens.refreshToken,
      deviceId: context.deviceId,
      userAgent: context.userAgent,
      ipAddress: context.ipAddress,
    });


    await this.sessionService.enforceSessionLimit(String(user._id), 5);

    // Update lastLoginAt (fire-and-forget)
    this.userModel.updateOne(
      { _id: user._id },
      { $set: { lastLoginAt: new Date() } },
    ).exec();

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: userPayload,
      sessionType: 'lab',
      sessionId,
    };
  }

  // ✅ IMPROVED: generateTokens with token type
  private generateTokens(payload: any, isAdmin = false, sessionId?: string) {
    const common = {
      sub: payload._id,
      sessionType: isAdmin ? "superadmin" : "lab",
      aud: isAdmin ? "labflow_admin" : "labflow_app",
    };

    const accessPayload = {
      ...common,
      labId: payload.labId || null,
      labName: payload.labName || null,
      labShortCode: payload.labShortCode || null,
      role: payload.role || null,
      typ: "access",
    };

    const refreshPayload = {
      ...common,
      sessionId: isAdmin ? undefined : sessionId,
      labId: isAdmin ? null : (payload.labId || null),
      typ: "refresh",
    };

    const accessToken = this.jwtService.sign(accessPayload, {
      secret: isAdmin ? process.env.ADMIN_JWT_SECRET : process.env.JWT_SECRET,
      expiresIn: process.env.JWT_ACCESS_EXPIRES || "30m",
    });

    const refreshToken = this.jwtService.sign(refreshPayload, {
      secret: isAdmin
        ? process.env.ADMIN_JWT_REFRESH_SECRET
        : process.env.JWT_REFRESH_SECRET,
      expiresIn: process.env.JWT_REFRESH_EXPIRES || "7d",
    });

    return { accessToken, refreshToken };
  }


  // ✅ IMPROVED: Refresh Token with ALL security checks
  async refreshToken(refreshToken: string) {
    // Decode token
    const decoded = this.jwtService.decode(refreshToken) as any;

    // ✅ SUGGESTION 1: Validate basic structure
    if (!decoded?.sessionType || !decoded?.sub) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    const isAdmin = decoded.sessionType === "superadmin";

    // ✅ SUGGESTION 1: Require sessionId for lab users
    if (!isAdmin && !decoded?.sessionId) {
      throw new UnauthorizedException("Invalid refresh token session");
    }

    const refreshSecret = isAdmin
      ? process.env.ADMIN_JWT_REFRESH_SECRET
      : process.env.JWT_REFRESH_SECRET;

    // Verify token cryptographically
    let payload: any;
    try {
      payload = this.jwtService.verify(refreshToken, {
        secret: refreshSecret,
      });
    } catch (err) {
      throw new UnauthorizedException("Expired or invalid refresh token");
    }

    // ✅ SUGGESTION 2: Check token type
    if (payload.typ !== "refresh") {
      throw new UnauthorizedException("Invalid token type - refresh token required");
    }

    // ✅ SUGGESTION 3: Validate audience
    if (isAdmin && payload.aud !== "labflow_admin") {
      throw new UnauthorizedException("Invalid audience for admin");
    }
    if (!isAdmin && payload.aud !== "labflow_app") {
      throw new UnauthorizedException("Invalid audience for lab user");
    }

    // -------------------------
    // ADMIN REFRESH FLOW
    // -------------------------
    if (isAdmin) {
      const admin = await this.superAdminModel.findById(payload.sub);

      if (!admin || !admin.refreshToken) {
        throw new UnauthorizedException("Invalid refresh session");
      }

      const isValid = await bcrypt.compare(refreshToken, admin.refreshToken);
      if (!isValid) {
        throw new UnauthorizedException("Refresh token mismatch");
      }

      const adminPayload = {
        _id: String(admin._id),
        labId: null,
      };

      const tokens = this.generateTokens(adminPayload, true);

      admin.refreshToken = await bcrypt.hash(tokens.refreshToken, 10);
      await admin.save();

      return {
        ...tokens,
        sessionType: 'superadmin',
      };
    }

    // -------------------------
    // LAB USER REFRESH FLOW
    // -------------------------

    // ✅ Extra safety check (already verified in decode but double-check)
    if (!payload.sessionId) {
      throw new UnauthorizedException("Session ID missing");
    }

    const session = await this.sessionService.verifySession(payload.sessionId);
    if (!session) {
      throw new UnauthorizedException("Session not found or expired");
    }

    const user = await this.userModel
      .findOne({
        _id: payload.sub,
        status: { $regex: /^active$/i }
      })
      .populate("lab")
      .populate('role')
      .lean();

    if (!user) {
      throw new UnauthorizedException("User not found");
    }

    // Tenant check
    if (payload.labId && String((user.lab as any)?._id) !== String(payload.labId)) {
      throw new UnauthorizedException("Tenant mismatch");
    }

    const userPayload = {
      _id: String(user._id),
      labId: (user.lab as any)?._id || null,
      labName: (user.lab as any)?.name || null,
      labShortCode: (user.lab as any)?.shortCode || null,
      role: (user.role as any)?.name || null,
      mobile: user.mobile,                 // (optional but useful)
      jobTitle: (user as any).jobTitle || "",      // ✅ ADD
      department: (user as any).department || "",
    };

    const newTokens = this.generateTokens(
      userPayload,
      false,
      session.sessionId
    );

    // ✅ Call rotateToken and handle graceHit
    let graceHit = false;
    try {
      const result = await this.sessionService.rotateToken(
        session.sessionId,
        refreshToken,
        newTokens.refreshToken,
      );
      graceHit = result.graceHit;
    } catch (error) {
      throw new UnauthorizedException(error.message);
    }
    if (graceHit) {
      // Parallel refresh - return ONLY access token
      return {
        accessToken: newTokens.accessToken,
        sessionType: 'lab',
        user: {
          _id: userPayload._id,
          name: user.name,
          email: user.email,
          mobile: user.mobile,
          jobTitle: user.jobTitle || "",
          department: user.department || "",
          role: userPayload.role,
          permissions: (user.role as any)?.permissions || [],
          labId: userPayload.labId,
          labName: userPayload.labName,
          labShortCode: userPayload.labShortCode,
        }
      };
    }

    return {
      ...newTokens,
      sessionType: 'lab',
      user: {
        _id: userPayload._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        jobTitle: user.jobTitle || "",
        department: user.department || "",
        role: userPayload.role,
        permissions: (user.role as any)?.permissions || [],
        labId: userPayload.labId,
        labName: userPayload.labName,
        labShortCode: userPayload.labShortCode,
      }
    };
  }

  // ✅ NEW: Logout methods
  async logout(sessionId: string) {
    await this.sessionService.revokeSession(sessionId, 'user_logout');
  }

  // auth.service.ts

  async logoutByRefreshToken(refreshToken: string) {
    // Decode first to decide admin vs lab
    const decoded = this.jwtService.decode(refreshToken) as any;
    if (!decoded?.sessionType) return;

    const isAdmin = decoded.sessionType === "superadmin";

    const refreshSecret = isAdmin
      ? process.env.ADMIN_JWT_REFRESH_SECRET
      : process.env.JWT_REFRESH_SECRET;

    let payload: any;
    try {
      payload = this.jwtService.verify(refreshToken, { secret: refreshSecret });
    } catch (e) {
      // invalid/expired token => logout idempotent, silently return
      return;
    }

    // token type must be refresh
    if (payload?.typ !== "refresh") return;

    if (isAdmin) {
      // Admin refresh is stored on admin doc
      // Best effort: clear stored hashed refresh so it cannot be used again
      try {
        await this.superAdminModel.updateOne(
          { _id: payload.sub },
          { $unset: { refreshToken: 1 } },
        );
      } catch { }
      return;
    }

    // Lab user must have sessionId
    if (!payload?.sessionId) return;

    // revoke DB session
    await this.sessionService.revokeSession(payload.sessionId, "user_logout");
  }


  async logoutAllDevices(userId: string) {
    await this.sessionService.revokeAllUserSessions(userId, 'user_logout_all');
  }

  async getActiveSessions(userId: string) {
    const sessions = await this.sessionService.getUserSessions(userId);

    return sessions.map(s => ({
      sessionId: s.sessionId,
      deviceName: s.deviceName,
      ipAddress: s.ipAddress,
      lastUsedAt: s.lastUsedAt,
      createdAt: s.createdAt,
      isCurrent: false,
    }));
  }
}