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
import { UpdateUserDto } from './dto/update-user.dto'; // ✅ ADD this
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { UserDocument } from './schemas/user.schema';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { ResetPasswordDto } from './dto/reset-password.dto';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ===== 🟢 PUBLIC ROUTES =====

  @Post('signup')
  async signup(@Body() createUserDto: CreateUserDto) {
    const user = await this.usersService.create(createUserDto);
    const userObj = (user as UserDocument).toObject(); // ✅ type-safe
    // Send OTP
    await this.usersService.sendEmailVerificationOtp(userObj._id.toString(), userObj.email);
    const { password, ...rest } = userObj;
    return { message: 'Signup successful', user: rest };
  }
  //OPTP for Email
      @Post('send-otp')
      async sendOtp(@Body("email") email: string) {
       const user = await this.usersService.findByEmail(email);
       if (!user) throw new NotFoundException("No account found with this email.");
       const userDoc = user as UserDocument; // ✅ explicitly cast
       return this.usersService.sendEmailVerificationOtp(userDoc._id.toString(), userDoc.email);

      }
      @Post('verify-otp')
      async verifyOtp(@Body() body: { email: string; otp: string }) {
        const { email, otp } = body;
        return this.usersService.verifyEmailOtp(email, otp);
      }

        // Forget Password

      @Post('request-password-reset')
         async requestPasswordReset(@Body('email') email: string) {
           return this.usersService.sendPasswordResetOtp(email);
         }

      @Post('verify-password-reset-otp')
       async verifyPasswordResetOtp(@Body() body: { email: string; otp: string }) {
         return this.usersService.verifyPasswordResetOtp(body.email, body.otp);
       }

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
    const labId = req.user?.labId; // or user?.labId depending on how you saved it
    if (!labId) {
      throw new BadRequestException('Lab ID is missing from token');
    }
   //  return this.usersService.getUsersByLab(labId);
    const users = await this.usersService.getUsersByLab(labId);
       return { users }; // ✅ required for frontend to work
   }


  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async updateUser(@Param('id') id: string, @Body() dto: UpdateUserDto) {
      console.log("📩 PATCH endpoint hit for", id);
    return this.usersService.updateUser(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async deleteUser(@Param('id') id: string, @CurrentUser() user: UserDocument) {
    return this.usersService.deleteUser(id, user);
  }

  // ✅ NEW: GET /users/me
    @UseGuards(JwtAuthGuard)
    @Get('me')
    async getMyProfile(@Req() req) {
      return this.usersService.findById(req.user._id);
    }

    // ✅ NEW: PATCH /users/me
    @UseGuards(JwtAuthGuard)
    @Patch('me')
    async updateMyProfile(@Req() req, @Body() updateDto: UpdateUserDto) {
      return this.usersService.updateUserProfile(req.user._id, updateDto);
    }





}
