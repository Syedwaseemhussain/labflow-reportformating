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
  async create(dto: CreateRoleDto): Promise<Role> {
    const role = new this.roleModel(dto);
    return role.save();
  }

  // ✅ 2. Only return roles for current lab or global (lab: null)
  async findAll(labId: string): Promise<Role[]> {
    return this.roleModel
      .find({ $or: [{ lab: labId }, { lab: null }] })
      .lean()
      .exec();
  }

  // ✅ 3. By ID (used in update/delete guards)
  async findById(id: string): Promise<Role> {
    const role = await this.roleModel.findById(id).lean().exec();
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  // ✅ 4. Update, but protect system roles
  async update(id: string, dto: UpdateRoleDto): Promise<Role> {
    const existing = await this.roleModel.findById(id);
    if (!existing) throw new NotFoundException('Role not found');

    if (existing.isSystem) {
      throw new ForbiddenException('System roles cannot be updated');
    }

    const updated = await this.roleModel.findByIdAndUpdate(id, dto, {
      new: true,
    }).lean().exec();

    if (!updated) throw new NotFoundException('Role not found');
    return updated;
  }

  // ✅ 5. Delete, but protect system roles
  async remove(id: string): Promise<void> {
    const role = await this.roleModel.findById(id);
    if (!role) throw new NotFoundException('Role not found');

    if (role.isSystem || role.name.trim().toLowerCase() === 'owner') {
      throw new BadRequestException('System role cannot be deleted');
    }

    await role.deleteOne();
  }
}
