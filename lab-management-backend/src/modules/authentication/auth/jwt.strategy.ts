// src/modules/authentication/auth/jwt.strategy.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy, StrategyOptions } from 'passport-jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '@modules/user-management/users/schemas/user.schema';
import { AuthenticatedUser } from '@shared/common/authenticated-user.interface';
import { Request } from 'express';
import { SessionService } from './session.service';


export interface JwtSessionPayload {
  sub: string;
  sessionType: "superadmin" | "lab" | "patient";
  sessionId?: string;
  labId?: string | null;
  aud: string;
  iat?: number;
  exp?: number;
}


@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    private readonly sessionService: SessionService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) =>
          req.cookies?.admin_accessToken ||
          req.cookies?.accessToken ||
          null,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET,
    } as StrategyOptions);
  }

  async validate(payload: JwtSessionPayload): Promise<AuthenticatedUser> {
    if (!payload.sub || !payload.sessionType) {
      throw new UnauthorizedException('Invalid token payload');
    }

    // ✅ SUPERADMIN: skip User model completely
    if (payload.sessionType === 'superadmin') {
      return {
        _id: payload.sub,
        id: payload.sub,
        sessionType: 'superadmin',
        labId: null,
        labName: null,
        labShortCode: null,
      };
    }

    // ✅ CRITICAL: Validate session for lab users
    if (payload.sessionType === 'lab') {
      if (!payload.sessionId) {
        throw new UnauthorizedException('Session ID missing in token');
      }

      const session = await this.sessionService.verifySession(payload.sessionId);
      if (!session) {
        throw new UnauthorizedException('Session revoked or expired');
      }

      // ✅ Update last used timestamp
      await this.sessionService.updateLastUsed(payload.sessionId);
    }

    const user = await this.userModel
      .findOne({
        _id: payload.sub,
        status: { $regex: /^active$/i }
      })
      .select('_id email lab')
      .populate('lab', 'name shortCode') // ✅ Populate lab details
      .lean();

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (payload.sessionType === 'lab' && !user.lab) {
      throw new UnauthorizedException('User not assigned to lab');
    }

    // ✅ Extract lab details
    const lab = user.lab as any;
    return {
      _id: user._id.toString(),
      id: user._id.toString(),
      email: user.email,
      sessionType: payload.sessionType,
      labId: lab?._id?.toString() || null,
      labName: lab?.name || null,
      labShortCode: lab?.shortCode || null,
    };
  }
}

