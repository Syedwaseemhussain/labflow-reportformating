import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { InventoryItem, InventoryItemDocument } from './schemas/inventory-item.schema';
import { labflow_InventoryItems } from '@labflow-admin/labflow-inventoryitems/schemas/labflow-inventoryitems.schema';
import { CreateInventoryItemDto } from './dto/create-inventory-item.dto';
import { Counter } from '@/shared/common/schema/counter.schema';



@Injectable()
export class InventoryService {
  constructor(
    @InjectModel(InventoryItem.name) private itemModel: Model<InventoryItemDocument>,
    @InjectModel(labflow_InventoryItems.name) private builtinItemModel: Model<labflow_InventoryItems>,
    @InjectModel(Counter.name) private counterModel: Model<typeof Counter>,

  ) { }

  // CREATE
  async create(dto: CreateInventoryItemDto, labId: Types.ObjectId, labShortCode: string): Promise<InventoryItem> {
    // 1. Duplicate check
    const exists = await this.itemModel.findOne({
      labId,
      name: dto.name,
      type: dto.type,
      category: dto.category,
      deleted: { $ne: true }
    });

    if (exists) {
      throw new BadRequestException('Item with same name, type and category already exists');
    }

    // 2. ✅ Generate itemId (dto.itemId check hata den)
    const sequence = await this.getNextInventorySequence(labShortCode);
    const itemId = `${labShortCode}-ITM-${sequence.toString().padStart(4, '0')}`;

    // 3. Create and save item
    const item = new this.itemModel({
      ...dto,
      labId: new Types.ObjectId(labId),
      itemId // ✅ Always generate new itemId
    });

    try {
      return await item.save();
    } catch (error) {
      if (error.code === 11000 && error.keyPattern?.itemId) {
        // Duplicate itemId - retry with new sequence
        const sequence = await this.getNextInventorySequence(labShortCode);
        const newItemId = `${labShortCode}-ITM-${sequence.toString().padStart(4, '0')}`;

        return this.itemModel.create({
          ...dto,
          labId: new Types.ObjectId(labId),
          itemId: newItemId
        });
      }
      throw error;
    }
  }



  // GET ALL (with filtering, deleted:false by default)
  async findAll({ labId }: { labId: Types.ObjectId }): Promise<InventoryItem[]> {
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
        purchasedAs: 1,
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

    const skip = (page - 1) * pageSize;

    // ✅ Skip, limit remove kar do
    const items = await this.itemModel
      .find(filter, {
        _id: 1,
        itemId: 1,
        name: 1,
        type: 1,
        category: 1,
        unit: 1,
        color: 1,
        purchasedAs: 1,
      })
      .sort({ name: 1 })
      .skip(skip)
      .limit(pageSize)
      .lean();
    const total = await this.itemModel.countDocuments(filter);

    return {
      items,
      total,
      page,
      pageSize
    };
  }

  //--------Import from Lab Flow Inventory-----------
  async importFromBuiltin(builtinItemId: string, labId: Types.ObjectId, labShortCode: string) {
    // 1. Built-in item load
    const builtinItem = await this.builtinItemModel.findOne({ _id: builtinItemId, isBuiltin: true }).lean();
    if (!builtinItem) throw new NotFoundException('Built-in item not found');

    // 2. Duplicate check (by builtinItemId OR same name/type/category in this lab)
    const exists = await this.itemModel.findOne({
      labId,
      $or: [
        { builtinItemId: builtinItem._id },
        {
          name: builtinItem.name,
          type: builtinItem.type,
          category: builtinItem.category,
        }
      ],
      deleted: { $ne: true }
    });
    if (exists) throw new BadRequestException('Item already imported');

    // 3. Generate itemId
    const sequence = await this.getNextInventorySequence(labShortCode);
    const itemId = `${labShortCode}-ITM-${sequence.toString().padStart(4, '0')}`;


    // 4. Prepare new item
    try {
      const newItem = {
        name: builtinItem.name,
        type: builtinItem.type,
        category: builtinItem.category,
        purchasedAs: builtinItem.purchasedAs,
        unit: builtinItem.unit,
        color: builtinItem.color,
        labId,
        itemId,
        builtinItemId: builtinItem._id,
        //lowStockThreshold: builtinItem.lowStockThreshold ?? 5,
        //defaultEntryMode: builtinItem.defaultEntryMode ?? 'pieces',
        deleted: false,
      };

      // 5. Save & return
      return this.itemModel.create(newItem);
    } catch (e: any) {
      if (e?.code === 11000) throw new BadRequestException('Item already exists for this lab');
      throw e;
    }
  }

  private async getNextInventorySequence(labShortCode: string): Promise<number> {
    const counterName = `inventory_${labShortCode}`;

    const counter = await this.counterModel.findOneAndUpdate(
      { _id: counterName },
      {
        $inc: { seq: 1 },
        $setOnInsert: {
          description: `Inventory items counter for lab ${labShortCode}`,
          createdAt: new Date()
        }
      },
      {
        new: true,
        upsert: true,
        //returnOriginal: false
      }
    ) as any;

    return counter.seq;
  }


  //------ Imported items---------
  async findImportedBuiltinItemIds(labId: Types.ObjectId) {
    // Sirf builtin se import honay walay items dhoondo, deleted na hon
    const items = await this.itemModel.find(
      { labId, builtinItemId: { $exists: true }, deleted: { $ne: true } },
      { builtinItemId: 1, _id: 0 }
    ).lean();
    return items.map(i => String(i.builtinItemId));
  }

  //------------------ Dashboard Display---------------
  async count(filter: any): Promise<number> {
    return this.itemModel.countDocuments({ ...filter, deleted: { $ne: true } });
  }
  async getLowStockCount(labId: Types.ObjectId): Promise<number> {
    const items = await this.itemModel.find({
      labId,
      deleted: { $ne: true }
    }).lean();

    // Manual filtering for low stock
    return items.filter(item => {
      const threshold = item.lowStockThreshold || 5;
      return (item.quantity || 0) <= threshold;
    }).length;
  }

  async getTotalValue(labId: Types.ObjectId): Promise<number> {
    const result = await this.itemModel.aggregate([
      { $match: { labId, deleted: { $ne: true } } },
      {
        $group: {
          _id: null,
          totalValue: { $sum: { $multiply: ['$quantity', '$unitPrice'] } }
        }
      }
    ]);

    return result[0]?.totalValue || 0;
  }


}
