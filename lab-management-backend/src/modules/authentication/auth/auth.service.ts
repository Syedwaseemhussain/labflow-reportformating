import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '@modules/user-management/users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { generateSmartShortCode } from '@shared/common/utils/generateShortCode';
import { InjectModel } from '@nestjs/mongoose'; // Add this import
import { Lab, LabDocument } from '@modules/laboratories/labs/schemas/labs.schema'; // Add this import
import { Model, Types } from 'mongoose'; // ✅ For ObjectId typing
import { LabsModule } from '@modules/laboratories/labs/labs.module';
import { User, UserDocument } from "@modules/user-management/users/schemas/user.schema"; // Adjust path if needed
import { AdminUser, AdminUserDocument } from '@/labflow-admin/admin_auth/schemas/admin-user.schema';
import { AdminAuthService } from '@/labflow-admin/admin_auth/admin_auth.service';


// ✅ Proper interface definition
interface SuperAdmin {
  _id: Types.ObjectId;  // ✅ Correct type for ObjectId
  name: string;
  email: string;
  password: string;
  status: string;
  role: Types.ObjectId; // ✅ ObjectId for role reference
  refreshToken?: string;
  // Add other fields that exist in your admin document
  mobile?: string;
  emailVerified?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}


@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,  // 🔁 Service to access user DB
    private jwtService: JwtService,       // 🔐 Used to sign JWT tokens
    private superAdminAuthService: AdminAuthService,   // Super Admin access
    @InjectModel(Lab.name) private labModel: Model<LabDocument>, // ✅ Inject Lab model
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(AdminUser.name) private superAdminModel: Model<AdminUserDocument>,

  ) { }

  // 🔐 Validate user credentials
  async validateUser(email: string, password: string) {
    // ✅ Find user by email
    const user = await this.usersService.findByEmail(email) as UserDocument;
    // ❌ No user found? Invalid credentials
    if (!user) throw new UnauthorizedException('Invalid credentials');

    // ✅ Populate lab reference (for labId,  labName)
    await user.populate(['lab', 'role']); // ✅ populate both lab and role


    // ✅ Compare hashed password with entered password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new UnauthorizedException('Invalid credentials');

    // ✅ Email verification check
    if (!user.emailVerified) {
      throw new UnauthorizedException({
        message: "Email not verified, Please verify it First.",
        isEmailVerified: false,
        email: user.email,
      });
    }
    // ✅ User status verification check
    if (user.status?.toLowerCase() !== 'active') {
      throw new UnauthorizedException('User account is inactive');
    }


    // ✅ Return user if valid
    return user;
  }

  // 🚀 Login function to return JWT + user profile
  async login(email: string, password: string) {

    try {
      const admin = await this.superAdminAuthService.validateLogin(email, password);

      if (admin) {

        const role = admin.role;

        // Admin payload
        const adminPayload = {
          _id: String(admin._id),
          name: admin.name,
          email: admin.email,
          role:
            typeof role === 'object' && 'name' in role
              ? role.name
              : "superadmin",
          permissions:
            typeof role === 'object' && 'permissions' in role
              ? role.permissions
              : [],
          labId: null,
          labName: null,
          labShortCode: null,
        };

        // Generate tokens using shared function
        const { accessToken, refreshToken } = this.generateTokens(adminPayload, true);

        // Save refresh token
        admin.refreshToken = await bcrypt.hash(refreshToken, 10);
        await admin.save();

        // Return response
        return {
          accessToken,
          refreshToken,
          user: adminPayload
        };
      }

    } catch (error) {
      console.log("Admin login failed, trying regular user...");
    }

    // -------------------------
    // USER LOGIN FLOW
    // -------------------------

    const user = await this.validateUser(email, password);
    await user.populate(["lab", "role"]);

    const role = user.role as any;
    const lab = user.lab ? (user.lab as any) : null;

    if (!lab && role?.name !== "superadmin") {
      throw new UnauthorizedException("Lab info incomplete or shortCode missing.");
    }

    // User payload
    const userPayload = {
      _id: String(user._id),
      name: user.name,
      email: user.email,
      role: role.name,
      permissions: role.permissions,
      labId: lab?._id || null,
      labName: lab?.name || null,
      labShortCode: lab?.shortCode || null,
    };

    // Generate tokens using shared function
    const { accessToken, refreshToken } = this.generateTokens(userPayload);

    // Save hashed refresh token
    user.refreshToken = await bcrypt.hash(refreshToken, 10);
    await user.save();

    return {
      accessToken,
      refreshToken,
      user: userPayload,
    };

  }

  private generateTokens(payload: any, isAdmin = false) {
    const accessToken = this.jwtService.sign(payload, {
      secret: isAdmin
        ? process.env.ADMIN_JWT_SECRET
        : process.env.JWT_SECRET,
      expiresIn: process.env.JWT_ACCESS_EXPIRES || "1h",
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: isAdmin
        ? process.env.ADMIN_JWT_REFRESH_SECRET
        : process.env.JWT_REFRESH_SECRET,
      expiresIn: process.env.JWT_REFRESH_EXPIRES || "7d",
    });

    return { accessToken, refreshToken };
  }


  //Refresh Token

  async refreshToken(refreshToken: string) {
    //console.log("Refresh Token Payload:", refreshToken);
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET,
      });
      //console.log("Decoded JWT Payload:", payload);

      const user = await this.userModel.findOne({
        _id: payload._id || payload.sub,
        ...(payload.labId && Types.ObjectId.isValid(payload.labId)
          ? { lab: new Types.ObjectId(payload.labId) }
          : { lab: null }
        )
      }).exec();
      //  console.log("Fetched User:", user);
      if (!user?.refreshToken) {
        //console.log("User has NO refreshToken in DB!", user?._id);
        throw new UnauthorizedException("No refresh token");
      }

      // ✅ Populate lab and role before accessing their fields
      await user.populate(['role', 'lab']);
      const role = user.role as any;
      const lab = user.lab as any;

      // Validate refresh token (bcrypt compare)
      const isValid = await bcrypt.compare(refreshToken, user.refreshToken);

      if (!isValid) throw new UnauthorizedException("Refresh token mismatch");

      // ✅ New refresh token
      const newRefreshToken = this.jwtService.sign(
        {
          _id: String(user._id),
          email: user.email,
          role: role?.name,
          permissions: role?.permissions,
          labId: lab?._id ? String(lab._id) : null,
          labName: lab?.name || null,
          labShortCode: lab?.shortCode || null,
          type: 'refresh',
        },
        { secret: process.env.JWT_REFRESH_SECRET, expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d' }
      );
      user.refreshToken = await bcrypt.hash(newRefreshToken, 10);
      await user.save();

      // ✅ New access token
      const newAccessToken = this.jwtService.sign(
        {
          _id: String(user._id),
          email: user.email,
          role: role?.name,
          permissions: role?.permissions,
          labId: lab?._id ? String(lab._id) : null,
          labName: lab?.name || null,
          labShortCode: lab?.shortCode || null,
          type: 'access',
        },
        { expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m' }
      );

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      };
    } catch (e) {
      console.log("CATCH BLOCK:", e.message);
      throw new UnauthorizedException("Invalid or expired refresh token");
    }
  }

}
