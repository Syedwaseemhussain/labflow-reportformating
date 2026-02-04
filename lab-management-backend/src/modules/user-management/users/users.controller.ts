import {
  Body,
  Controller,
  Post,
  UseGuards,
  Get,
  Patch,
  Req,
  Delete,
  BadRequestException,
  NotFoundException,
  Param,
  Inject,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose'; // ✅ Added Types
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';
import { CurrentUser } from '@modules/authentication/auth/current-user.decorator';
import { UserDocument } from './schemas/user.schema';
import { AuthenticatedUser } from '@shared/common/authenticated-user.interface';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { Throttle } from '@nestjs/throttler';
import { Lab, LabDocument } from 'src/modules/laboratories/labs/schemas/labs.schema';
import { PermissionsGuard } from '@/shared/common/guards/permissions.guard';
import { RequirePermissions } from '@/shared/common/decorators/require-permission.decorator';

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    @InjectModel(Lab.name) private labModel: Model<LabDocument>
  ) { }

  // ===== 🟢 PUBLIC ROUTES =====

  @Throttle({ default: { limit: 3, ttl: 60 } })
  @Post('signup')
  async signup(@Body() createUserDto: CreateUserDto) {
    const user = await this.usersService.create(createUserDto);
    const userObj = (user as UserDocument).toObject();
    await this.usersService.sendEmailVerificationOtp(userObj._id.toString(), userObj.email);

    const { password, ...rest } = userObj;
    return {
      message: 'Signup successful',
      user: rest,
      labId: (user.lab as Types.ObjectId).toString() // ✅ Type casting
    };
  }

  @Throttle({ default: { limit: 3, ttl: 60 } })
  @Post('send-otp')
  async sendOtp(@Body() body: { email: string; labId?: string }) { // ✅ labId optional bana dein
    try {
      const user = await this.usersService.findByEmail(body.email);

      // ✅ User enumeration prevention - always return success message
      if (!user) {
        return { message: "If this email is registered, you'll receive an OTP." };
      }

      // ✅ If labId provided, verify it matches
      if (body.labId) {
        const userLabId = (user.lab as any)._id.toString();
        if (userLabId !== body.labId) {
          return { message: "If this email is registered, you'll receive an OTP." };
        }
      }

      // ✅ Send OTP if everything is valid
      return this.usersService.sendEmailVerificationOtp(user._id.toString(), user.email);

    } catch (error) {
      // ✅ Fail silently to prevent user enumeration
      return { message: "If this email is registered, you'll receive an OTP." };
    }
  }

  @Post('verify-otp')
  @Throttle({ default: { limit: 3, ttl: 60 } })
  async verifyOtp(@Body() body: { email: string; otp: string }, @Req() req) {
    // ✅ Server-side mein hi email se labId find karein
    const user = await this.usersService.findByEmail(body.email);
    if (!user) throw new BadRequestException("Invalid OTP");

    const labId = (user.lab as any)._id.toString();
    return this.usersService.verifyEmailOtp(body.email, body.otp, labId);
  }

  @Throttle({ default: { limit: 3, ttl: 60 } })
  @Post('request-password-reset')
  async requestPasswordReset(@Body() body: { email: string }) {
    return this.usersService.sendPasswordResetOtp(
      body.email,
      //(lab._id as Types.ObjectId).toString() // ✅ Type casting
    );
  }

  @Throttle({ default: { limit: 3, ttl: 60 } })
  @Post('verify-password-reset-otp')
  async verifyPasswordResetOtp(@Body() body: { email: string; otp: string }) {
    // const lab = await this.labModel.findOne({ shortCode: body.labShortCode });
    // if (!lab) throw new NotFoundException('Lab not found');

    return this.usersService.verifyPasswordResetOtp(
      body.email,
      body.otp,
      // (lab._id as Types.ObjectId).toString() // ✅ Type casting
    );
  }

  @Throttle({ default: { limit: 3, ttl: 60 } })
  @Post('reset-password')
  async resetPassword(@Body() body: ResetPasswordDto) {
    const { email, otp, newPassword } = body;

    // const lab = await this.labModel.findOne({ shortCode: labShortCode });
    // if (!lab) throw new NotFoundException('Lab not found');

    return this.usersService.resetPassword(
      email,
      otp,
      newPassword,
      //(lab._id as Types.ObjectId).toString() // ✅ Type casting
    );
  }

  // ===== 🔒 AUTHENTICATED ROUTES =====

  @Post('/create-staff')
  @UseGuards(JwtAuthGuard, PermissionsGuard) // ✅ ADD PermissionsGuard
  @RequirePermissions(['create_user'])        // ✅ ADD this decorator
  async createStaff(@Body() dto: CreateStaffDto, @CurrentUser() user: any) {
    return this.usersService.createStaff(dto, user as AuthenticatedUser);
  }

  @Get('current-lab-users')
  @UseGuards(JwtAuthGuard, PermissionsGuard) // ✅ FIXED: Added PermissionsGuard
  @RequirePermissions(['view_users_management']) // ✅ FIXED: Added permission
  async getLabUsers(@Req() req) {
    const labId = req.user?.labId;
    if (!labId) throw new BadRequestException('Lab ID is missing from token');
    const users = await this.usersService.getUsersByLab(labId);
    return { users };
  }

  @UseGuards(JwtAuthGuard)
  @Patch('me')
  async updateMyProfile(@Req() req, @Body() updateDto: UpdateUserDto) {
    return this.usersService.updateUserProfile(req.user._id, req.user.labId, updateDto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(['update_user'])
  async updateUser(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid user id');
    }

    return this.usersService.updateUser(id, dto, currentUser);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(['delete_user'])
  async deleteUser(@Param('id') id: string, @CurrentUser() user: UserDocument) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid user id');
    }
    return this.usersService.deleteUser(id, user, user.lab.toString());
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMyProfile(@Req() req) {
    //console.log("REQ.USER IN CONTROLLER:", req.user); 
    return this.usersService.findById(req.user._id, req.user.labId);
  }
}