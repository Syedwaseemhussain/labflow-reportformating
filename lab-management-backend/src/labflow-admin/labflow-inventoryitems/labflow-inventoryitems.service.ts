import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { labflow_InventoryItems } from './schemas/labflow-inventoryitems.schema';
import { CreateLabflowInventoryItemDto } from './dto/create-labflow-inventoryitems.dto';
import { UpdateLabflowInventoryItemDto } from './dto/update-labflow-inventoryitem.dto';

@Injectable()
export class LabflowInventoryItemsService {
  constructor(
    @InjectModel(labflow_InventoryItems.name) private readonly inventoryItemModel: Model<labflow_InventoryItems>,
  ) {}

  // List all (searchable)
  async findAll({search, type, categoryContains, limit = 50, skip = 0,
      }:{search?: string; type?: string; categoryContains?: string; limit?: number; skip?: number; }) {
    // built-ins only (Sample Item included)
    const filter: any = { isBuiltin: true };
    if (type) filter.type = type;
    if (categoryContains) filter.category = { $regex: categoryContains, $options: 'i' };
    if (search?.trim()) {
      const r = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: r },{ type: r }, { category: r }];
    }
    const [items, total] = await Promise.all([
        this.inventoryItemModel
          .find(filter, {
            name: 1, type: 1, category: 1, unit: 1, purchasedAs: 1, isBuiltin: 1,
          })
          .sort({  name: 1 })
          .skip(skip).limit(limit)
          .lean(),
        this.inventoryItemModel.countDocuments(filter),
      ]);

      return { items, total };
  }


  // Get single item
  async findOne(id: string) {
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      throw new BadRequestException('Invalid ID format');
    }

    const item = await this.inventoryItemModel.findOne({ _id: id, isBuiltin: true }).lean();
    if (!item) throw new NotFoundException('Built-in item not found');
    return item;
  }

  // Add new built-in item
  async create(dto: CreateLabflowInventoryItemDto) {
    try {
      const created = await this.inventoryItemModel.create({ ...dto, isBuiltin: true });
      return created;
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  // Update built-in item
  async update(id: string, dto: UpdateLabflowInventoryItemDto) {
    const updated = await this.inventoryItemModel.findOneAndUpdate(
      { _id: id, isBuiltin: true },
      dto,
      { new: true }
    );

    if (!updated) throw new NotFoundException('Built-in item not found');
    return updated;
  }

  // Delete built-in item
  async remove(id: string) {
    const deleted = await this.inventoryItemModel.findOneAndDelete({ _id: id, isBuiltin: true });
    if (!deleted) throw new NotFoundException('Built-in item not found');
    return { success: true };
  }
}