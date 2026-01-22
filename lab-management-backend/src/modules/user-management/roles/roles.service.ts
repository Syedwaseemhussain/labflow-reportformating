// src/roles/roles.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Role, RoleDocument } from './schemas/role.schema';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Injectable()
export class RolesService {
  constructor(
    @InjectModel(Role.name) private roleModel: Model<RoleDocument>,
  ) { }
  async onModuleInit() {
    await this.syncOwnerRoles();
  }

  // Permission constants
  private readonly VALID_PERMISSIONS = new Set([
    'view_dashboard',

    'view_patients',
    'add_patient',
    'edit_patient',
    'profile_patient',

    'view_tests_catalog',
    'add_test',
    'edit_test',
    'delete_test',
    'toggle_test_status',
    'export_tests',

    'view_templates',
    'templates',
    'create_templates', 
    'edit_templates',

    'custom_health_pack',

    'view_sample_collections',
    'collect_samples',

    'view_tests_results',
    'process_test',
    'complete_test',
    'write_report',

    'view_reports',
    'share_report',
    'download_report',
    'print_report',

    'view_finance',
    'view_income',
    'view_expenses',
    'view_commissions',
    'view_unpaid',
    'edit_invoice',
    'view_transactions',
    'manage_pricing',

    'view_lab_analytics',
    'view_lab_referenceIds',
    'export_lab_referenceIds',

    'view_inventory',
    // Inventory Item Actions
    "check_lab_items",
    "add_item",
    "edit_item",
    "delete_item",

    // Inventory Stock Actions
    "check_stock",
    "add_stock",
    "edit_stock",
    "delete_stock",
    "issue_stock",
    "reorder_stock",

    // Inventory Active/Issue Actions
    "check_active_stock",
    "approve_stock_issue",
    "reject_stock_issue",
    "issue_fromstock",

    // Inventory Logs
    "check_log",
    "edit_issue",
    "view_stockconsumption",

    "labflow_inventory",


    'view_settings',
    'edit_lab_details',
    'manage_system_preferences',
    'payments_methods',
    'view_lab_staff_doctors',
    'view_letter_head',


    'view_users_management',
    'view_users',
    'create_user',
    'update_user',
    'delete_user',
    'assign_roles',

    'view_doctor_referrals',
    'add_referral',
    'edit_referral',
    'view_profile',

    'view_roles',
    'create_role',
    'update_role',
    'delete_role',
  ]);



  // Permission hierarchy - defines parent-child relationships
  private readonly PERMISSION_HIERARCHY = {
    view_patients: ['add_patient', 'edit_patient', 'profile_patient'],
    view_tests_catalog: ['add_test', 'edit_test', 'delete_test', 'toggle_test_status'],
    view_sample_collections: ['collect_samples'],
    view_tests_results: ['process_test', 'complete_test', 'write_report'],
    view_reports: ['share_report', 'download_report', 'print_report'],
    view_finance: ['edit_invoice', 'check_transactions', 'manage_pricing'],
    view_inventory: [
      'check_lab_items', 'add_item', 'edit_item', 'delete_item',
      'check_stock', 'add_stock', 'edit_stock', 'delete_stock', 'issue_stock', 'reorder_stock',
      'check_active_stock', 'approve_stock_issue', 'reject_stock_issue', 'issue_fromstock',
      'check_log', 'edit_issue', 'check_stockconsumption',
      'labflow_inventory'
    ],
    view_settings : ['edit_lab_details', 'manage_system_preferences', 'payments_methods','view_lab_staff_doctors', 'view_letter_head'],
    view_users_management: ['create_user', 'update_user', 'delete_user', 'assign_roles'],
    view_doctor_referrals: ['add_referral', 'edit_referral', 'view_profile'],
    view_roles: ['create_role', 'update_role', 'delete_role'],
    view_lab_analytics: [],
  };


  // ✅ Validate permission names
  private validatePermissions(permissions: string[]) {
    const invalidPerms = permissions.filter((p) => !this.VALID_PERMISSIONS.has(p));
    if (invalidPerms.length > 0) {
      throw new BadRequestException(`Invalid permissions: ${invalidPerms.join(', ')}`);
    }
  }

  // ✅ NEW: Validate parent-child permission consistency
  private validatePermissionConsistency(permissions: string[]) {
    const errors: string[] = [];

    // Check all parent-child relationships
    for (const [parent, children] of Object.entries(this.PERMISSION_HIERARCHY)) {
      const hasChildWithoutParent = children.some(child =>
        permissions.includes(child) && !permissions.includes(parent)
      );

      if (hasChildWithoutParent) {
        errors.push(
          `Cannot have ${children.join('/')} without ${parent} permission`
        );
      }
    }

    if (errors.length > 0) {
      throw new BadRequestException(errors.join('\n'));
    }
  }

  // ✅ 1. Create role with lab
  async create(dto: CreateRoleDto, labId: string): Promise<Role> {
    dto.name = dto.name.trim();
    this.validatePermissions(dto.permissions);
    this.validatePermissionConsistency(dto.permissions);

    // Prevent multiple owners
    if (dto.name.toLowerCase() === 'owner') {
      const exists = await this.roleModel.findOne({ name: /owner/i, lab: new Types.ObjectId(labId) });
      if (exists) {
        throw new BadRequestException('Each lab can only have one "Owner" role');
      }
    }

    try {
      const role = new this.roleModel({ ...dto, lab: new Types.ObjectId(labId) });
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
      .find({ lab: new Types.ObjectId(labId) })
      .lean()
      .exec();
  }

  // ✅ 3. By ID (used in update/delete guards)
  async findById(id: string, labId: string): Promise<Role> {
    const role = await this.roleModel.findOne({ _id: new Types.ObjectId(id), lab: new Types.ObjectId(labId) }).lean().exec();
    if (!role) throw new NotFoundException('Role not found or access unauthorized');
    return role;
  }

  // ✅ 4. Update, but protect system roles
  async update(id: string, dto: UpdateRoleDto, labId: string): Promise<Role> {
    const existing = await this.findById(id, labId);

    if (existing.isSystem) {
      throw new ForbiddenException('System roles cannot be updated');
    }

    if (!dto.name) {
      throw new BadRequestException('Role name is required');
    }

    if (!dto.permissions || !Array.isArray(dto.permissions)) {
      throw new BadRequestException('At least one permission is required');
    }

    dto.name = dto.name.trim();
    this.validatePermissions(dto.permissions);
    this.validatePermissionConsistency(dto.permissions); // NEW VALIDATION

    // Prevent multiple owners
    if (dto.name.toLowerCase() === 'owner') {
      const exists = await this.roleModel.findOne({
        name: /owner/i,
        lab: new Types.ObjectId(labId),
        _id: { $ne: new Types.ObjectId(id) },
      });
      if (exists) {
        throw new BadRequestException('Each lab can only have one "Owner" role');
      }
    }

    const updated = await this.roleModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), lab: new Types.ObjectId(labId) },
      dto,
      { new: true },
    ).exec();

    if (!updated) throw new NotFoundException('Role not found');
    return updated;
  }

  // ✅ 5. Delete, but protect system roles
  async remove(id: string, labId: string): Promise<void> {
    const role = await this.findById(id, labId);

    if (role.isSystem || role.name.trim().toLowerCase() === 'owner') {
      throw new BadRequestException('System role cannot be deleted');
    }

    await this.roleModel.deleteOne({ _id: new Types.ObjectId(id), lab: new Types.ObjectId(labId) });

  }

  // By Default ownerRole

  async createDefaultOwnerRole(labId: string): Promise<RoleDocument> {
    const name = 'Owner';
    const permissions = Array.from(this.VALID_PERMISSIONS);

    const existing = await this.roleModel.findOne({ name: /owner/i, lab: new Types.ObjectId(labId) });
    if (existing) return existing;

    const role = new this.roleModel({
      name,
      permissions,
      lab: new Types.ObjectId(labId),
      isSystem: true,
    });

    this.validatePermissions(role.permissions);
    this.validatePermissionConsistency(role.permissions);

    return await role.save();
  }

  // 🔁 Ensure all Owner roles have latest required permissions
  async syncOwnerRoles(): Promise<void> {
    const required = ['view_roles', 'create_role', 'update_role', 'delete_role'];
    const ownerRoles = await this.roleModel.find({ name: /owner/i });

    for (const role of ownerRoles) {
      let changed = false;
      for (const perm of required) {
        if (!role.permissions.includes(perm)) {
          role.permissions.push(perm);
          changed = true;
        }
      }
      if (changed) {
        await role.save();
        console.log?.(`🛠 Synced Owner role (${role._id}) with missing permissions.`);
      }
    }
  }


}