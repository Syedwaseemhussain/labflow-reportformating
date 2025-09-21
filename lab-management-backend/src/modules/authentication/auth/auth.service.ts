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



@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,  // 🔁 Service to access user DB
    private jwtService: JwtService,       // 🔐 Used to sign JWT tokens
    @InjectModel(Lab.name) private labModel: Model<LabDocument>, // ✅ Inject Lab model
    @InjectModel(User.name) private userModel: Model<UserDocument>,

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
    if (user.status !== 'active') {
      throw new UnauthorizedException('User account is inactive');
    }


    // ✅ Return user if valid
    return user;
  }

  // 🚀 Login function to return JWT + user profile
  async login(email: string, password: string) {
    // ✅ Validate and get populated user
    const user = await this.validateUser(email, password) as UserDocument;
    await user.populate(['lab', 'role']);
    const role = user.role as any;
    // ✅ Extract lab info from populated reference
    let lab: LabDocument | null = null;
    if (user.lab && (user.lab as any).shortCode) {
      lab = user.lab as unknown as LabDocument;

    }

    // ❌ Make sure lab details exist
    if (!lab && role?.name !== "superadmin") {
      throw new UnauthorizedException('Lab info incomplete or shortCode missing.');
    }
    /// ✅ Create token payload with embedded lab info

    const payload = {
      _id: String(user._id),              // ✅ FIXED
      email: user.email,
      role: (user.role as any).name,
      permissions: role.permissions,
      labId: lab?._id ? String(lab._id) : null,
      labName: lab?.name || null,
      labShortCode: lab?.shortCode || null,

    };

    // Short-lived access token
    const accessToken = this.jwtService.sign(payload, {

      secret: process.env.JWT_SECRET,
      expiresIn: process.env.JWT_ACCESS_EXPIRES || '1h'
    });
    // Long-lived refresh token
    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET,
      expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d',
    });

    // Store hashed refresh token
    user.refreshToken = await bcrypt.hash(refreshToken, 10);
    await user.save();

    // ✅ Return signed token + public profile
    return {
      accessToken,
      refreshToken,

      user: {
        _id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        labId: lab ? String(lab._id) : null,
        labName: lab ? lab.name : null,
        labShortCode: lab ? lab.shortCode : null,
      },
    };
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
