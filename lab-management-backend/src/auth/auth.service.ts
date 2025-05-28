import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { generateSmartShortCode } from '../common/utils/generateShortCode';
import { InjectModel } from '@nestjs/mongoose'; // Add this import
import { Lab, LabDocument } from '../lab/schemas/labs.schema'; // Add this import
import { Model, Types } from 'mongoose'; // ✅ For ObjectId typing
import { LabsModule } from '../lab/labs.module';
import { User, UserDocument } from "../users/schemas/user.schema"; // Adjust path if needed


@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,  // 🔁 Service to access user DB
    private jwtService: JwtService,       // 🔐 Used to sign JWT tokens
    @InjectModel(Lab.name) private labModel: Model<LabDocument>, // ✅ Inject Lab model
    @InjectModel(User.name) private userModel: Model<UserDocument>,

  ) {}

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


    // ✅ Return user if valid
    return user;
  }

  // 🚀 Login function to return JWT + user profile
  async login(email: string, password: string) {
    // ✅ Validate and get populated user
    const user = await this.validateUser(email, password) as UserDocument;

    // ✅ Extract lab info from populated reference
    const lab = (user.lab as unknown) as LabDocument; // ✅ FIXED cast

    // const shortCode = await generateSmartShortCode(lab.name, labModel);
    // 🔍 Debug: log full lab info
    console.log('🏥 Populated lab info:', lab);

    // ❌ Make sure lab details exist
    if (!lab) {
      throw new UnauthorizedException('Lab info incomplete or shortCode missing.');
    }

    let shortCode = lab.shortCode;

    /// ✅ Create token payload with embedded lab info
    const role = user.role as any;
    const payload = {
      _id: String(user._id),              // ✅ FIXED
      email: user.email,
      role: (user.role as any).name,
      permissions: role.permissions,
      labId: String(lab._id),             // ✅ FIXED
      labName: lab.name,
      labShortCode: lab.shortCode,
    };

    // Short-lived access token
    const accessToken = this.jwtService.sign(payload, { expiresIn: '1h' });
    // Long-lived refresh token
    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET,
      expiresIn: '7d',
    });

    // Store hashed refresh token
    user.refreshToken = await bcrypt.hash(refreshToken, 10);
    await user.save();

    // ✅ Return signed token + public profile
    return {
      access_token: accessToken,
      refresh_token: refreshToken,

      user: {
        _id: String(user._id),          // ✅ FIXED
        name: user.name,
        email: user.email,
        role: user.role,
        labId: String(lab._id),         // ✅ FIXED
        labName: lab.name,
        labShortCode: lab.shortCode,
      },
    };
  }

    //Refresh Token

   async refreshToken(refreshToken: string) {
     try {
       const payload = this.jwtService.verify(refreshToken, {
         secret: process.env.JWT_REFRESH_SECRET,
       });

       const user = await this.userModel.findById(payload._id || payload.sub);
       if (!user?.refreshToken) throw new UnauthorizedException("No refresh token");

       // Validate existing refreshToken (hashed compare)
       const isValid = await bcrypt.compare(refreshToken, user.refreshToken);
       if (!isValid) throw new UnauthorizedException("Refresh token mismatch");

       // **Rotate**: create new refresh token & hash it
       const newRefreshToken = this.jwtService.sign(
         { _id: user._id, labId: user.lab, role: user.role, email: user.email },
         { secret: process.env.JWT_REFRESH_SECRET, expiresIn: '7d' }
       );
       user.refreshToken = await bcrypt.hash(newRefreshToken, 10);
       await user.save();

       // Always also create new access token
       const newAccessToken = this.jwtService.sign(
         { _id: String(user._id), labId: String(user.lab), role: user.role, email: user.email },
         { expiresIn: '15m' }
       );
       return { accessToken: newAccessToken, refreshToken: newRefreshToken };
     } catch (e) {
       throw new UnauthorizedException("Invalid or expired refresh token");
     }
   }
}
