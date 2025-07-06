// src/modules/authentication/auth/jwt.strategy.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy, StrategyOptions } from 'passport-jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '@modules/user-management/users/schemas/user.schema';
import { AuthenticatedUser } from '@shared/common/authenticated-user.interface';

export interface StaffJwtPayload {
  _id: string;
  email: string;
  role: string;
  permissions: string[];
  labId: string;
  labName: string;
  labShortCode: string;
  iat?: number;
  exp?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET,
    } as StrategyOptions);
  }

  async validate(payload: StaffJwtPayload): Promise<AuthenticatedUser> {
    // 1) Ensure payload carries a user ID
    if (!payload._id) {
      throw new UnauthorizedException('JWT payload missing user identifier');
    }

    // 2) Fetch fresh user + lab + role
    const user = await this.userModel
      .findById(payload._id)
      .populate('lab')
      .populate('role')
      .exec();

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // 3) Cast them safely
    const roleDoc = user.role as any;
    const labDoc = user.lab as any;

    return {
      _id: user._id.toString(),
      email: user.email,
      role: roleDoc.name,
      permissions: roleDoc.permissions,
      labId: labDoc._id.toString(),
      labName: labDoc.name,
      labShortCode: labDoc.shortCode,
    };

  }
}
