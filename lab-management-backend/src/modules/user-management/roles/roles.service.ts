// src/roles/roles.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Role, RoleDocument } from './schemas/role.schema';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Injectable()
export class RolesService {
  constructor(
    @InjectModel(Role.name) private roleModel: Model<RoleDocument>,
  ) {}

  // ✅ 1. Create role with lab
  async create(dto: CreateRoleDto, labId: string): Promise<Role> {
    try {
      const role = new this.roleModel({ ...dto, lab: labId });
      return await role.save();
    } catch (error) {
      if (error.code === 11000) {
        throw new BadRequestException(`Role "${dto.name}" already exists in your lab`);
      }
      throw error;
    }
  }



  // ✅ 2. Only return roles for current lab or global (lab: null)
  async findAll(labId: string): Promise<Role[]> {
    return this.roleModel
      .find({ $or: [{ lab: labId }, { lab: null }] })
      .lean()
      .exec();
  }

  // ✅ 3. By ID (used in update/delete guards)
  async findById(id: string, labId: string): Promise<Role> {
    const role = await this.roleModel.findOne({ _id: id, lab: labId }).lean().exec();
    if (!role) throw new NotFoundException('Role not found or access unauthorized');
    return role;
  }


  // ✅ 4. Update, but protect system roles
  async update(id: string, dto: UpdateRoleDto, labId: string): Promise<Role> {
    const existing = await this.findById(id, labId);
    if (existing.isSystem) {
      throw new ForbiddenException('System roles cannot be updated');
    }
    const updated = await this.roleModel.findOneAndUpdate({ _id: id, lab: labId }, dto, {
      new: true,
    }).exec();
    if (!updated) throw new NotFoundException('Role not found');
    return updated;
  }


  // ✅ 5. Delete, but protect system roles
  // In remove method
  async remove(id: string, labId: string): Promise<void> {
    const role = await this.findById(id, labId);
    if (role.isSystem || role.name.trim().toLowerCase() === 'owner') {
      throw new BadRequestException('System role cannot be deleted');
    }

    await this.roleModel.deleteOne({ _id: id, lab: labId });
  }

}
