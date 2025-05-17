// src/roles/roles.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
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

  async create(dto: CreateRoleDto): Promise<Role> {
    const created = new this.roleModel(dto);
    return created.save();
  }

  async findAll(): Promise<Role[]> {
    return this.roleModel.find().lean().exec();
  }

  async findById(id: string): Promise<Role> {
    const role = await this.roleModel.findById(id).lean().exec();
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  async update(id: string, dto: UpdateRoleDto): Promise<Role> {
    const updated = await this.roleModel.findByIdAndUpdate(id,dto,{ new: true })
        .lean()
        .exec();
    if (!updated) throw new NotFoundException('Role not found');
    return updated;
  }

  async remove(id: string): Promise<void> {
    const result = await this.roleModel.findByIdAndDelete(id);
    if (!result) throw new NotFoundException('Role not found');
  }
}
