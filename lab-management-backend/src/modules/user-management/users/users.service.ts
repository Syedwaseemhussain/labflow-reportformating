import {
  Injectable,
  ConflictException,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import * as nodemailer from 'nodemailer';
import { CreateUserDto } from './dto/create-user.dto';
import { User, UserDocument } from './schemas/user.schema';
import { Lab, LabDocument } from 'src/modules/laboratories/labs/schemas/labs.schema';
import { InjectModel as InjectLabModel } from '@nestjs/mongoose';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { generateSmartShortCode } from '@shared/common/utils/generateShortCode';
import { Role, RoleDocument } from 'src/modules/user-management/roles/schemas/role.schema';
import { LabSettings, LabSettingsDocument } from 'src/modules/laboratories/lab-settings/schemas/lab-settings.schema';
import { MailerService } from '@modules/notifications/mailer/mailer.service';
import { generateOtpEmailHtml } from '@shared/common/templates/generateOtpEmailHtml';
import { RolesService } from 'src/modules/user-management/roles/roles.service';
import { NurrixLogoUrl } from 'src/shared/common/NurrixLogo';
import { ALL_PERMISSIONS } from '../roles/default-roles';
import { AuthenticatedUser } from '@/shared/common/authenticated-user.interface';




@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Role.name) private roleModel: Model<RoleDocument>,
    @InjectLabModel(Lab.name) private labModel: Model<LabDocument>,
    @InjectModel(LabSettings.name) private labSettingsModel: Model<LabSettingsDocument>,
    private readonly mailerService: MailerService,
    private readonly rolesService: RolesService,
  ) { }

  // Owner signup with lab creation
  async create(createUserDto: CreateUserDto): Promise<User> {
    const existing = await this.userModel.findOne({ email: createUserDto.email });
    if (existing) throw new ConflictException('Email already registered');

    const shortCode = await generateSmartShortCode(createUserDto.labName, this.labModel);
    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);
    const uniqueId = `LAB-${Date.now().toString(36).toUpperCase()}`;

    // 1. Create User
    const createdUser = new this.userModel({
      name: createUserDto.name,
      email: createUserDto.email,
      password: hashedPassword,
      mobile: createUserDto.mobile,
      isPrimary: true,
      status: 'active',
    });

    // 2. Create Lab
    const lab = await this.labModel.create({
      name: createUserDto.labName,
      uniqueId,
      logoUrl: null,
      shortCode,
      departments: createUserDto.departments,
      owner: createdUser._id,
    });

    // 3. Create LabSettings
    await this.labSettingsModel.create({
      labId: lab._id,
      currency: 'PKR',
      dateFormat: 'DD/MM/YYYY',
      timeFormat: '12hr',
      language: 'en',
      timezone: 'Asia/Karachi',
      themePreference: 'system',
      settingsCompleted: false,
    });

    // 4. Create Owner Role
    const ownerRole = await this.rolesService.createDefaultOwnerRole(lab.id);

    //  5. User me role & lab set karo, then save
    createdUser.role = ownerRole._id as Types.ObjectId;
    createdUser.lab = lab._id as Types.ObjectId;
    await createdUser.save();

    return createdUser;

  }

  // Email Verification
  async sendEmailVerificationOtp(userId: string, email: string) {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 10 * 60 * 1000);

    await this.userModel.findByIdAndUpdate(userId, {
      emailVerificationOtp: otp,
      otpExpiry: expiry,
    });


    const html = `
    <div style="text-align:center;">
      <img src="${NurrixLogoUrl}" alt="LabFlow Logo" style="width:120px; margin-bottom:16px;" />
      <h2 style="margin:0;">LabFlow Password Reset</h2>
      <p style="font-size:16px;">
        <b>Your OTP:</b> <span style="font-size:20px; letter-spacing:3px;">${otp}</span>
      </p>
      <p style="color: #555; font-size:13px;">
        This OTP will expire in 10 minutes.<br/>
      </p>
    </div>
  `;

    await this.mailerService.sendEmail(
      email,
      'Verify your Email - LabFlow',
      `Your OTP is ${otp}. It will expire in 10 minutes.`,
      html
    );

    return { message: 'Verification OTP sent to email.' };
  }

  // Verification of OTP - FIXED ✅
  async verifyEmailOtp(email: string, otp: string, labId: string) {
    const user = await this.userModel.findOne({
      email,
      lab: new Types.ObjectId(labId)
    });
    if (!user) throw new NotFoundException("User not found");

    const now = new Date();
    const expiry = user.otpExpiry;

    if (user.emailVerificationOtp !== otp || !expiry || expiry < now) {
      throw new BadRequestException("Invalid or expired OTP");
    }

    user.emailVerified = true;
    user.emailVerificationOtp = undefined;
    user.otpExpiry = undefined;
    await user.save();

    return { message: "✅ Email verified successfully" };
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email })
      .populate('lab')
      .populate('role')
      .exec();
  }

  async getUsersByLab(labId: string): Promise<User[]> {
    if (!Types.ObjectId.isValid(labId)) {
      throw new Error('Invalid lab ID');
    }

    const objectLabId = new Types.ObjectId(labId);
    const users = await this.userModel
      .find({ lab: objectLabId })
      .populate('role', 'name')
      .lean()
      .exec();

    return users;
  }

  async createStaff(
    createStaffDto: CreateStaffDto,
    currentUser: AuthenticatedUser,
  ): Promise<User> {
    if (!currentUser?.labId) {
      throw new ForbiddenException('Lab missing in token');
    }

    const labId = new Types.ObjectId(currentUser.labId);

    // ✅ 1. Check email uniqueness FIRST (fast fail)
    const existing = await this.userModel.findOne({
      email: createStaffDto.email,
      lab: labId
    });
    if (existing) throw new ConflictException('Email already in use');

    // ✅ 2. Fetch fresh actor permissions (security)
    const actor = await this.userModel
      .findOne({
        _id: currentUser._id,
        lab: labId,
        status: 'active',
      })
      .populate('role', 'permissions name')
      .lean() as any;

    if (!actor) {
      throw new ForbiddenException('Invalid session');
    }

    const actorPerms: string[] = Array.isArray(actor.role?.permissions)
      ? actor.role.permissions
      : [];

    // ✅ 3. Validate role belongs to lab
    const role = await this.roleModel.findOne({
      _id: createStaffDto.role,
      lab: labId,
    }).lean();

    if (!role) {
      throw new ForbiddenException('Invalid role for this lab');
    }

    const actorRoleName = String(actor.role?.name || '').toLowerCase();

    // 🔐 Permission ceiling enforcement (skip for Owner)
    if (actorRoleName !== 'owner') {
      const exceeds = role.permissions.some(
        (p: string) => !actorPerms.includes(p),
      );

      if (exceeds) {
        throw new ForbiddenException('Cannot assign role with higher permissions');
      }
    }

    // ✅ 5. Create staff
    const hashedPassword = await bcrypt.hash(createStaffDto.password, 10);

    const staffUser = new this.userModel({
      name: createStaffDto.name,
      email: createStaffDto.email,
      password: hashedPassword,
      mobile: createStaffDto.mobile,
      role: role._id,
      lab: labId,
      status: 'active',
    });

    return staffUser.save();
  }
  async findByLab(labId: string): Promise<User[]> {
    return this.userModel.find({ lab: labId });
  }

  async updateUser(id: string, dto: UpdateUserDto, currentUser: AuthenticatedUser): Promise<User> {
    if (!currentUser?.labId) throw new ForbiddenException('Lab missing in token');

    const labId = new Types.ObjectId(currentUser.labId);

    // 1) actor DB load (lab scoped) + role populated
    const actorUser = await this.userModel
      .findOne({ _id: currentUser._id, lab: labId, status: 'active' })
      .populate('role', 'permissions name')
      .lean() as any;

    if (!actorUser) throw new ForbiddenException('Invalid session');

    const actorPerms: string[] = Array.isArray(actorUser.role?.permissions) ? actorUser.role.permissions : [];

    // 2) target user must be in same lab
    const target = await this.userModel.findOne({ _id: id, lab: labId });
    if (!target) throw new NotFoundException('User not found');

    // 3) role assignment ceiling check (only if dto.role)
    const updateData: any = {};
    if (dto.name) updateData.name = dto.name;
    if (dto.email) updateData.email = dto.email;
    if (dto.mobile) updateData.mobile = dto.mobile;
    if (dto.status) updateData.status = dto.status.toLowerCase();
    if (dto.themePreference) updateData.themePreference = dto.themePreference;

    if (dto.role) {
      const role = await this.roleModel.findOne({ _id: dto.role, lab: labId }).lean();
      if (!role) throw new ForbiddenException('Invalid role for this lab');
      const actorRoleName = String(actorUser.role?.name || '').toLowerCase();
      const isOwner = actorRoleName === 'owner';

      // 🔐 Non-owner → permission ceiling
      if (!isOwner) {
        const exceeds = role.permissions.some(
          (p: string) => !actorPerms.includes(p)
        );
        if (exceeds) {
          throw new ForbiddenException('Cannot assign role with higher permissions');
        }
      }
      // ✅ ALWAYS assign if passed checks
      updateData.role = role._id;
    }

    if (dto.password) updateData.password = await bcrypt.hash(dto.password, 10);

    const updated = await this.userModel.findOneAndUpdate(
      { _id: id, lab: labId },
      updateData,
      { new: true }
    );

    if (!updated) throw new NotFoundException('User not found');
    return updated;
  }

  async updateUserProfile(id: string, labId: string, dto: UpdateUserDto): Promise<User> {
    const { name, email, mobile, password, jobTitle, department, themePreference, } = dto;

    const updateData: any = {
      ...(name && { name }),
      ...(email && { email }),
      ...(mobile && { mobile }),
      ...(jobTitle !== undefined && { jobTitle }),
      ...(department !== undefined && { department }),
      ...(themePreference && { themePreference }),
    };

    if (password) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    delete dto.role;
    delete dto.status;

    const labObjId = typeof labId === 'string' ? new Types.ObjectId(labId) : labId;

    const updated = await this.userModel
      .findOneAndUpdate(
        { _id: id, lab: labObjId },
        updateData,
        { new: true }
      )
      .select('-password');

    if (!updated) throw new NotFoundException('User not found');
    return updated;
  }

  async deleteUser(id: string, currentUser: UserDocument, labId: string) {
    const user = await this.userModel.findOne({ _id: id, lab: labId });

    if (!user) throw new NotFoundException('User not found');

    if (String(user._id) === String(currentUser._id)) {
      throw new ForbiddenException('You cannot delete yourself');
    }

    if (user.isPrimary) {
      throw new ForbiddenException('You cannot delete the main owner');
    }

    await this.userModel.findByIdAndDelete(id);
    return { message: 'User deleted successfully' };
  }

  async findById(id: string, labId?: string | null, role?: string) {
    const query: any = { _id: id };

    // 🛡️ Multi-tenancy isolation
    if (role !== 'superadmin') {
      if (labId && Types.ObjectId.isValid(labId)) {
        query.lab = new Types.ObjectId(labId);
      } else {
        query.lab = null;
      }
    }

    const user = await this.userModel
      .findOne(query)
      .select('name email mobile jobTitle department themePreference role lab')
      .populate('role', 'name permissions')
      .lean() as any;

    if (!user) return null;

    const permissions = Array.isArray(user.role?.permissions)
      ? user.role.permissions
        .map((p: any) => typeof p === 'string' ? p : p?.key)
        .filter(Boolean)
      : [];

    return {
      _id: user._id.toString(),
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      jobTitle: user.jobTitle ?? "", 
      department: user.department ?? "",
      themePreference: user.themePreference,
      lab: user.lab,
      role: {
        name: user.role?.name,
        permissions,                  // ✅ FIX (NESTED)
      },
    };
  }



  // 📩 Step 1: Send OTP - FIXED ✅
  async sendPasswordResetOtp(email: string) {
    const user = await this.userModel.findOne({
      email,
      //lab: new Types.ObjectId(labId) 
    });

    // ✅ Prevent user enumeration - always return same message
    if (!user) {
      return { message: "If this email is registered, you'll receive an OTP." };
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 10 * 60 * 1000);

    user.resetPasswordOtp = otp;
    user.resetPasswordOtpExpiry = expiry;
    await user.save();

    // ✅ Email mein lab name bhi include karo for context
    const lab = await this.labModel.findById(user.lab);
    const labName = lab ? lab.name : 'Your Lab';

    const html = `
    <div style="text-align:center;">
      <img src="${NurrixLogoUrl}" alt="LabFlow Logo" style="width:120px; margin-bottom:16px;" />
      <h2 style="margin:0;">LabFlow Password Reset</h2>
      <p style="font-size:16px;">
        <b>Your OTP:</b> <span style="font-size:20px; letter-spacing:3px;">${otp}</span>
      </p>
      <p style="color: #555; font-size:13px;">
        This OTP will expire in 10 minutes.<br/>
        Lab: <b>${labName}</b>
      </p>
    </div>
  `;
    await this.mailerService.sendEmail(
      user.email,
      `LabFlow Password Reset - ${labName}`,
      `Your OTP for ${labName} is ${otp}. It expires in 10 minutes.`,
      html
    );

    return { message: "Password reset OTP sent." };
  }

  // 🔐 Step 2: Verify OTP - FIXED ✅
  async verifyPasswordResetOtp(email: string, otp: string) {
    const user = await this.userModel.findOne({
      email,
      //lab: new Types.ObjectId(labId)
    });

    if (!user || user.resetPasswordOtp !== otp ||
      !user.resetPasswordOtpExpiry || user.resetPasswordOtpExpiry < new Date()) {
      throw new BadRequestException("Invalid or expired OTP");
    }

    return { message: "OTP verified" };
  }

  // Step 3: Reset Password - FIXED ✅
  async resetPassword(email: string, otp: string, newPassword: string, oldPassword?: string) {
    const user = await this.userModel.findOne({
      email,
      //lab: new Types.ObjectId(labId)
    });

    if (!user) throw new NotFoundException("User not found");

    if (oldPassword && !(await bcrypt.compare(oldPassword, user.password))) {
      throw new BadRequestException("Old password is incorrect");
    }

    if (user.resetPasswordOtp !== otp || !user.resetPasswordOtpExpiry ||
      user.resetPasswordOtpExpiry < new Date()) {
      throw new BadRequestException("Invalid or expired OTP");
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.resetPasswordOtp = undefined;
    user.resetPasswordOtpExpiry = undefined;
    await user.save();

    return { message: "Password has been reset successfully." };
  }
}