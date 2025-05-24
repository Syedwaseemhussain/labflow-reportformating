import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserDocument } from '../users/schemas/user.schema';
import { generateSmartShortCode } from '../common/utils/generateShortCode';
import { InjectModel } from '@nestjs/mongoose'; // Add this import
import { Lab, LabDocument } from '../lab/schemas/labs.schema'; // Add this import
import { Model, Types } from 'mongoose'; // ✅ For ObjectId typing
import { LabsModule } from '../lab/labs.module';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,  // 🔁 Service to access user DB
    private jwtService: JwtService,       // 🔐 Used to sign JWT tokens
    @InjectModel(Lab.name) private labModel: Model<LabDocument>, // ✅ Inject Lab model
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
        throw new UnauthorizedException("Please verify your email to login.");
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

    // 🧪 Debug — verify shortCode is present
    console.log('🔎 lab.shortCode:', lab.shortCode);

    if (!shortCode) {
      console.warn(`⚠️ Lab "${lab.name}" is missing shortCode. Generating now...`);
      console.log('🏥  lab Shortcode info:', shortCode);
    }

    // ✅ Create token payload with embedded lab info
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

    // 🔐 Debug: final payload before signing
    console.log('✅ Final JWT Payload:', payload);

    // ✅ Return signed token + public profile
    return {
      access_token: this.jwtService.sign(payload),  // 🔐 JWT with embedded info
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
}
