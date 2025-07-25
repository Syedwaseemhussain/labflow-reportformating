import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { InventoryItem, InventoryItemDocument } from './schemas/inventory-item.schema';
import { CreateInventoryItemDto } from './dto/create-inventory-item.dto';

@Injectable()
export class InventoryService {
  constructor(
    @InjectModel(InventoryItem.name) private itemModel: Model<InventoryItemDocument>,
  ) {}

  // CREATE
  async create(dto: CreateInventoryItemDto, labId: Types.ObjectId): Promise<InventoryItem> {
    // Always store labId as ObjectId
    const item = new this.itemModel({ ...dto, labId });
    return item.save();
  }

  // GET ALL (with filtering, deleted:false by default)
  async findAll(query: any): Promise<InventoryItem[]> {
    const { labId } = query;
    return this.itemModel.find(
        { labId, deleted: false })
        .sort({ createdAt: -1 })
        .lean();
  }

  // GET ONE
  async findOne(id: Types.ObjectId, labId: Types.ObjectId): Promise<InventoryItem> {
    const item = await this.itemModel.findOne({ _id: id, labId, deleted: false }).lean();
    if (!item) throw new NotFoundException('Inventory item not found');
    return item;
  }

  // UPDATE
  async update(id: Types.ObjectId, dto: Partial<CreateInventoryItemDto>, labId: Types.ObjectId): Promise<InventoryItem> {
    const updated = await this.itemModel.findOneAndUpdate(
      { _id: id, labId, deleted: false },
      dto,
      { new: true },
    ).lean();
    if (!updated) throw new NotFoundException('Inventory item not found or not accessible');
    return updated;
  }

  // SOFT DELETE
  async softDelete(id: Types.ObjectId, labId: Types.ObjectId): Promise<{ success: boolean }> {
    const res = await this.itemModel.findOneAndUpdate(
      { _id: id, labId, deleted: false },
      { deleted: true },
      { new: true },
    );
    if (!res) throw new NotFoundException('Inventory item not found or already deleted');
    return { success: true };
  }

  // inventory.service.ts main:
  async findDropdownItems(labId: Types.ObjectId) {
    // Only non-deleted items, project only needed fields
    return this.itemModel.find(
      { labId, deleted: { $ne: true } },
      {
        _id: 1,
        itemId: 1,
        name: 1,
        type: 1,
        category: 1,
        unit: 1,
        color: 1,
      }
    ).sort({ name: 1 }).lean();
  }

  // inventory.service.ts
  async findPaginatedDropdownItems(
    labId: Types.ObjectId,
    page = 1,
    pageSize = 25,
    search = '',
    category = ''
  ) {
    const filter: any = { labId, deleted: { $ne: true } };
    if (search) filter.name = { $regex: search, $options: "i" };
    if (category && category !== "all") filter.category = category;

    const [items, total] = await Promise.all([
      this.itemModel
        .find(filter)
        .sort({ name: 1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean(),
      this.itemModel.countDocuments(filter)
    ]);
    return { items, total };
  }


}
