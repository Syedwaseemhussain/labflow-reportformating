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


@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('signup')
  async signup(@Body() createUserDto: CreateUserDto) {
    const user = await this.usersService.create(createUserDto) as UserDocument;
    const { password, ...rest } = user.toObject(); // ✅ Now valid
    return { message: 'Signup successful', user: rest };
  }

  @Post('/create-staff')
  @UseGuards(JwtAuthGuard)
  async createStaff(@Body() dto: CreateStaffDto, @CurrentUser() user: any) {
    return this.usersService.createStaff(dto, user as AuthenticatedUser);
  }

  @UseGuards(JwtAuthGuard)
  @Get('current-lab-users')
   async getLabUsers(@Req() req) {
       console.log("[DEBUG] Authenticated user:", req.user);

    const labId = req.user?.labId; // or user?.labId depending on how you saved it
    console.log('[DEBUG] labId:', labId);

    if (!labId) {
      throw new BadRequestException('Lab ID is missing from token');
    }
   //  return this.usersService.getUsersByLab(labId);

    const users = await this.usersService.getUsersByLab(labId);
      console.log('[DEBUG] Returning users:', users.map(u => u.email));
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
