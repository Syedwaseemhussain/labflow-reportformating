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
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
import { CurrentUser } from '@modules/authentication/auth/current-user.decorator';
import { UserDocument } from './schemas/user.schema';
import { AuthenticatedUser } from '@shared/common/authenticated-user.interface';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { Throttle } from '@nestjs/throttler';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ===== 🟢 PUBLIC ROUTES =====

  @Throttle({ default: { limit: 3, ttl: 60 } })
  @Post('signup')
  async signup(@Body() createUserDto: CreateUserDto, @Req() req: any) {
    const user = await this.usersService.create(createUserDto);
    const userObj = (user as UserDocument).toObject();
    await this.usersService.sendEmailVerificationOtp(userObj._id.toString(), userObj.email);
    const { password, ...rest } = userObj;
    return { message: 'Signup successful', user: rest };
  }

  @Throttle({ default: { limit: 3, ttl: 60 } })
  @Post('send-otp')
  async sendOtp(@Body('email') email: string) {
   // const labId = req.user?.lab;
    const user = await this.usersService.findByEmail(email);
    if (!user) throw new NotFoundException('No account found with this email.');
    const userDoc = user as UserDocument;
    return this.usersService.sendEmailVerificationOtp(userDoc._id.toString(), userDoc.email);
  }

  @Post('verify-otp')
  @Throttle({ default: { limit: 3, ttl: 60 } })
    async verifyOtp(@Body() body: { email: string; otp: string  }) {
    //const labId = req.user?.lab;
    return this.usersService.verifyEmailOtp(body.email, body.otp);
  }

  @Throttle({ default: { limit: 3, ttl: 60 } })
  @Post('request-password-reset')
  async requestPasswordReset(@Body('email') email: string) {
    return this.usersService.sendPasswordResetOtp(email);
  }

  @Throttle({ default: { limit: 3, ttl: 60 } })
  @Post('verify-password-reset-otp')
  async verifyPasswordResetOtp(@Body() body: { email: string; otp: string }) {
    return this.usersService.verifyPasswordResetOtp(body.email, body.otp);
  }

  @Throttle({ default: { limit: 3, ttl: 60 } })
  @Post('reset-password')
  async resetPassword(@Body() body: ResetPasswordDto) {
    const { email, otp, newPassword } = body;
    return this.usersService.resetPassword(email, otp, newPassword);
  }

  // ===== 🔒 AUTHENTICATED ROUTES =====

  @Post('/create-staff')
  @UseGuards(JwtAuthGuard)
  async createStaff(@Body() dto: CreateStaffDto, @CurrentUser() user: any) {
    return this.usersService.createStaff(dto, user as AuthenticatedUser);
  }

  @UseGuards(JwtAuthGuard)
  @Get('current-lab-users')
  async getLabUsers(@Req() req) {
    const labId = req.user?.labId;
    if (!labId) throw new BadRequestException('Lab ID is missing from token');
    const users = await this.usersService.getUsersByLab(labId);
    return { users };
  }
    // 1. User's own profile
  @UseGuards(JwtAuthGuard)
    @Patch('me')
    async updateMyProfile(@Req() req, @Body() updateDto: UpdateUserDto) {
        console.log('🧪 JWT user in /me:', req.user);
      return this.usersService.updateUserProfile(req.user._id, req.user.labId, updateDto);
    }

    // 2. Admin/staff updates any user by id

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async updateUser(@Param('id') id: string, @Body() dto: UpdateUserDto, @Req() req) {
       //console.log("Received PATCH for", id);
    return this.usersService.updateUser(id, dto, req.user.labId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async deleteUser(@Param('id') id: string, @CurrentUser() user: UserDocument) {
    return this.usersService.deleteUser(id, user, user.lab.toString());

  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMyProfile(@Req() req) {
      //console.log('🧪 JWT user in /me:', req.user);
    return this.usersService.findById(req.user._id, req.user.labId);
  }


}