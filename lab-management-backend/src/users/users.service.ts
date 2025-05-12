import { Injectable, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';
import { User, UserDocument } from './schemas/user.schema';
import { Lab, LabDocument } from 'src/lab/schemas/labs.schema'; // 👈 import Lab
import { InjectModel as InjectLabModel } from '@nestjs/mongoose'; // reuse with alias
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateUserDto } from './dto/update-user.dto'; // ✅ Fix UpdateUserDto
import { NotFoundException, ForbiddenException } from '@nestjs/common'; // ✅ Fix Exceptions
import { generateSmartShortCode } from '../common/utils/generateShortCode';

interface AuthenticatedUser extends UserDocument {
  labId: string;
}


@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectLabModel(Lab.name) private labModel: Model<LabDocument>, // 👈 inject Lab model
  ) {}


  async create(createUserDto: CreateUserDto): Promise<User> {
    const existing = await this.userModel.findOne({ email: createUserDto.email });
    if (existing) throw new ConflictException('Email already registered');
    // Generate shortCode FIRST before creating lab
      const shortCode = await generateSmartShortCode(createUserDto.labName, this.labModel);

    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

    // ✅ Step 1: Generate unique lab ID
    const uniqueId = `LAB-${Date.now().toString(36).toUpperCase()}`;

    // ✅ Step 2: Create Lab internally
    const lab = await this.labModel.create({
      name: createUserDto.labName, // ensure `labName` is in the DTO
      uniqueId,
      logoUrl: null, // logo can be updated later
      shortCode,  // Used for generating patient IDs (e.g. SHL-1234)
      departments: createUserDto.departments, // pathology/radiology
    });

    // ✅ Step 3: Create user with lab reference & role 'owner'
    const createdUser = new this.userModel({
      ...createUserDto,
      password: hashedPassword,
      role: 'owner',
      lab: lab._id,
      isPrimary: true,
    });

    return createdUser.save();
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userModel.findOne({ email }).populate('lab').exec(); // ✅ Populates lab with shortCode
                                            };

  async getUsersByLab(labId: string): Promise<User[]> {
      if (!Types.ObjectId.isValid(labId)) {
        throw new Error('Invalid lab ID');
      }

      return this.userModel.find({ lab: new Types.ObjectId(labId) });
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
      role: createStaffDto.role, // ✅ dynamic role
      lab: owner.labId,            // ✅ set lab from logged-in owner
    });

    return staffUser.save();
  }

  // Find all users in the same lab
  async findByLab(labId: string): Promise<User[]> {
    return this.userModel.find({ lab: labId });
  }

  // Update a user
  async updateUser(id: string, dto: UpdateUserDto): Promise<User> {
    const updated = await this.userModel.findByIdAndUpdate(id, dto, { new: true });
    if (!updated) throw new NotFoundException('User not found');
    return updated;
  }


  // Delete a user
  async deleteUser(id: string, currentUser: UserDocument) {
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException('User not found');

    if (user._id.equals(currentUser._id)) {
      throw new ForbiddenException('You cannot delete yourself');
    }

    if (user.isPrimary) {
      throw new ForbiddenException('You cannot delete the main owner');
    }

    await this.userModel.findByIdAndDelete(id);
    return { message: 'User deleted successfully' };
  }



}
