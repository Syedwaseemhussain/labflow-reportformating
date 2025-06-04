import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '@modules/user-management/users/schemas/user.schema'; // ✅ double check this path
import { AuthenticatedUser } from '@shared/common/authenticated-user.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: 'superSecretKey',
    });
  }


  async validate(payload: any) {
      // Fetch fresh lab data to ensure we have latest shortCode
        const user = await this.userModel.findById(payload._id).populate('lab').populate('role');;

        if (!user) {
          throw new UnauthorizedException('User not found');
        }
    return {
      _id: payload._id,
      email: payload.email,
      role: payload.role,
      permissions: payload.permissions,
      labId: payload.labId,  // 👈 this must be included
      labName: payload.labName,
      labShortCode: payload.labShortCode,  //Lab Short Code

    };
  }


}
