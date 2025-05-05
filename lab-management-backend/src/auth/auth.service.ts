import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserDocument } from '../users/schemas/user.schema';
import { generateSmartShortCode } from '../common/utils/generateShortCode';
import { InjectModel } from '@nestjs/mongoose'; // Add this import
import { Lab, LabDocument } from '../lab/schemas/labs.schema'; // Add this import
import { Model } from 'mongoose';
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

    // ✅ Populate lab reference (for labId, shortCode, labName)
    await user.populate('lab');

    // ✅ Compare hashed password with entered password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new UnauthorizedException('Invalid credentials');

    // ✅ Return user if valid
    return user;
  }

  // 🚀 Login function to return JWT + user profile
  async login(email: string, password: string) {
    // ✅ Validate and get populated user
    const user = await this.validateUser(email, password) as UserDocument;


    // ✅ Extract lab info from populated reference
    const lab = user.lab as any;
   // const shortCode = await generateSmartShortCode(lab.name, labModel);
    // 🔍 Debug: log full lab info
      console.log('🏥 Populated lab info:', lab);


    // ❌ Make sure lab details exist
    if (!lab ) {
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
    const payload = {
      _id: user._id.toString(),      // User ID
      email: user.email,            // Email
      role: user.role,              // Role: admin / owner / receptionist
      labId: lab._id.toString(),    // Inject lab ID (used in patient queries)
      labName: lab.name,            // Used in UI or patient labels
      labShortCode: lab.shortCode,    // Used for generating patient IDs (e.g. SHL-1234)
    };
    // 🔐 Debug: final payload before signing
      console.log('✅ Final JWT Payload:', payload);

    // ✅ Return signed token + public profile
    return {
      access_token: this.jwtService.sign(payload),  // 🔐 JWT with embedded info
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        labId: lab._id,
        labName: lab.name,
        labShortCode: lab.shortCode,
      },
    };
  }
}
