import {
  Injectable,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';
import { User, UserDocument } from './schemas/user.schema';
import { Lab, LabDocument } from 'src/lab/schemas/labs.schema';
import { InjectModel as InjectLabModel } from '@nestjs/mongoose';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { generateSmartShortCode } from '../common/utils/generateShortCode';
import { Role, RoleDocument } from 'src/roles/schemas/role.schema'; // ✅ needed for create()
import { LabSettings, LabSettingsDocument } from 'src/lab-settings/schemas/lab-settings.schema';


interface AuthenticatedUser extends UserDocument {
  labId: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Role.name) private roleModel: Model<RoleDocument>,
    @InjectLabModel(Lab.name) private labModel: Model<LabDocument>,
    @InjectModel(LabSettings.name) private labSettingsModel: Model<LabSettingsDocument>,

  ) {}

  // Owner signup with lab creation
  async create(createUserDto: CreateUserDto): Promise<User> {

      // Check user exists
    const existing = await this.userModel.findOne({ email: createUserDto.email });
    if (existing) throw new ConflictException('Email already registered');

    // Generate Lab details
    const shortCode = await generateSmartShortCode(createUserDto.labName, this.labModel);
    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);
    const uniqueId = `LAB-${Date.now().toString(36).toUpperCase()}`;

    // 1. Create Lab
    const lab = await this.labModel.create({
      name: createUserDto.labName,
      uniqueId,
      logoUrl: null,
      shortCode,
      departments: createUserDto.departments,
    });

    // 2. Create LabSettings (with settingsCompleted: false)
      await this.labSettingsModel.create({
        labId: lab._id,
        currency: 'PKR', // Default or use from dto if present
        dateFormat: 'DD/MM/YYYY',
        timeFormat: '12hr',
        language: 'en',
        timezone: 'Asia/Karachi',
        themePreference: 'system',
        settingsCompleted: false,   // This is the KEY for wizard gating
        // Add more defaults as needed
      });

    // ✅ Lookup 'owner' role ID
    const ownerRole = await this.roleModel.findOne({ name: 'owner' });
    if (!ownerRole) throw new NotFoundException("Owner role not found");

    // 4. Create User
    const createdUser = new this.userModel({
      name: createUserDto.name,
      email: createUserDto.email,
      password: hashedPassword,
      mobile: createUserDto.mobile,
      role: ownerRole._id,
      lab: lab._id,
      isPrimary: true,
      status: 'active',
    });

    return createdUser.save();
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userModel.findOne({ email }).populate('lab').exec();
  }

  async getUsersByLab(labId: string): Promise<User[]> {
    if (!Types.ObjectId.isValid(labId)) {
      throw new Error('Invalid lab ID');
    }

    const objectLabId = new Types.ObjectId(labId);
    console.log("🧪 Fetching users for lab:", objectLabId);
    const users = await this.userModel
      .find({ lab: objectLabId })
      .populate('role', 'name')
      .lean()
      .exec();

    return users;
  }

  async createStaff(createStaffDto: CreateStaffDto, owner: AuthenticatedUser): Promise<User> {
    const existing = await this.userModel.findOne({ email: createStaffDto.email });
    if (existing) throw new ConflictException('Email already in use');

    const hashedPassword = await bcrypt.hash(createStaffDto.password, 10);

    const staffUser = new this.userModel({
      name: createStaffDto.name,
      email: createStaffDto.email,
      password: hashedPassword,
      mobile: createStaffDto.mobile,
      role: new Types.ObjectId(createStaffDto.role),
      lab: new Types.ObjectId(owner.labId),
      status: 'active',
    });

    return staffUser.save();
  }

  async findByLab(labId: string): Promise<User[]> {
    return this.userModel.find({ lab: labId });
  }

  async updateUser(id: string, dto: UpdateUserDto): Promise<User> {
    console.log("🛠 updateUser()", id);

    const updateData: any = {};

    // Only include non-empty values
    if (dto.name) updateData.name = dto.name;
    if (dto.email) updateData.email = dto.email;
    if (dto.mobile) updateData.mobile = dto.mobile;
    if (dto.status) updateData.status = dto.status;
    if (dto.themePreference) updateData.themePreference = dto.themePreference;

    if (dto.role) {
      updateData.role = new Types.ObjectId(dto.role);
    }

    if (dto.password) {
      updateData.password = await bcrypt.hash(dto.password, 10);
    }

    console.log("🚀 Final update payload:", updateData);

    const updated = await this.userModel.findByIdAndUpdate(id, updateData, {
      new: true,
    });

    if (!updated) throw new NotFoundException('User not found');
    return updated;
  }


  async updateUserProfile(id: string, dto: UpdateUserDto): Promise<User> {
    const { name, email, mobile, password } = dto;

    const updateData: any = {
      ...(name && { name }),
      ...(email && { email }),
      ...(mobile && { mobile }),
    };

    if (password) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    // ❌ Explicitly prevent unauthorized updates
    delete dto.role;
    //delete dto.lab;
    delete dto.status;

    const updated = await this.userModel
      .findByIdAndUpdate(id, updateData, { new: true })
      .select('-password');

    if (!updated) throw new NotFoundException('User not found');
    return updated;
  }


  async deleteUser(id: string, currentUser: UserDocument) {
    const user = await this.userModel.findById(id);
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

  async findById(id: string): Promise<User> {
    const user = await this.userModel
      .findById(id)
      .select('-password')
      .populate('role'); // ✅ THIS
    if (!user) throw new NotFoundException('User not found');
    return user;
  }
}
