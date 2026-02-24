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
  sessionType: "superadmin" | "lab";
  sessionId?: string;
  labId?: string | null;
  labName?: string | null;
  labShortCode?: string | null;
  role?: string;
  typ: "access" | "refresh";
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
      secretOrKeyProvider: (request, rawJwtToken, done) => {
        try {
          const decoded: any = JSON.parse(
            Buffer.from(rawJwtToken.split('.')[1], 'base64').toString()
          );

          if (decoded.sessionType === 'superadmin') {
            done(null, process.env.ADMIN_JWT_SECRET);
          } else {
            done(null, process.env.JWT_SECRET);
          }
        } catch (err) {
          done(err, null);
        }
      },
    } as StrategyOptions);

  }

  async validate(payload: JwtSessionPayload): Promise<AuthenticatedUser> {
    if (!payload.sub || !payload.sessionType) {
      throw new UnauthorizedException('Invalid token payload');
    }

    if (payload.typ !== 'access') {
      throw new UnauthorizedException('Invalid access token type');
    }

    if (payload.sessionType === 'superadmin' && payload.aud !== 'labflow_admin') {
      throw new UnauthorizedException('Invalid audience for admin');
    }
    if (payload.sessionType === 'lab' && payload.aud !== 'labflow_app') {
      throw new UnauthorizedException('Invalid audience for lab user');
    }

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

    if (payload.sessionType === 'lab') {

      
      return {
        _id: payload.sub,
        id: payload.sub,
        sessionType: 'lab',
        labId: payload.labId || null,
        labName: payload.labName || null,
        labShortCode: payload.labShortCode || null,
      };
    }

    throw new UnauthorizedException('Invalid session type');
  }

}

