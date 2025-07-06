// src/modules/access/access.controller.ts

import { Controller, Get, Query, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '@/modules/user-management/users/schemas/user.schema';

@Controller('access')
export class AccessController {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  @Get()
  async accessPatient(@Query('uid') uid: string, @Query('pin') pin: string) {
    if (!uid || !pin) {
      throw new BadRequestException('Missing parameters');
    }

    const user = await this.userModel.findOne({
      _id: new Types.ObjectId(uid),
      accessPin: pin,
    }).populate('linkedPatient');

    if (!user) {
      throw new BadRequestException('Invalid credentials');
    }

    // ✅ Tum yahan JWT bhi generate kar sakte ho (if needed)
    // const token = await this.authService.generateToken(user);

    return {
      message: 'Access granted',
      patientId: user.patientId,
      linkedPatient: user.linkedPatient,
      name: user.name,
      // token,  // uncomment if you add token
    };
  }
}
