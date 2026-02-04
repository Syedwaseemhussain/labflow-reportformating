// src/inventory/stock/stock.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, FilterQuery, PipelineStage } from 'mongoose';
import { InventoryStock, InventoryStockDocument } from './schemas/stock.schema';
import { CreateStockDto } from './dto/create-stock.dto';
import { InventoryItem, InventoryItemDocument } from '@modules/inventory/schemas/inventory-item.schema';
import { StockConsumption, StockConsumptionDocument } from '@modules/laboratories/sample-collection/schemas/stock-consumption.schema';



interface PaginatedStockResponse {
  data: any[]; // Replace with proper type interface
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

@Injectable()
export class StockService {
  constructor(
    @InjectModel(InventoryStock.name) private stockModel: Model<InventoryStockDocument>,
    @InjectModel(InventoryItem.name) private inventoryItemModel: Model<InventoryItemDocument>,
    @InjectModel(StockConsumption.name) private consumptionModel: Model<StockConsumptionDocument>,

  ) { }

  // stock.service.ts (only showing changed/important parts)
  async create(dto: CreateStockDto, labId: Types.ObjectId): Promise<InventoryStock> {
    // 0) Load the linked InventoryItem
    const invItem = await this.inventoryItemModel.findOne(
      { _id: dto.itemId, labId, deleted: { $ne: true } },
      { unit: 1, purchasedAs: 1 }
    ).lean();
    if (!invItem) throw new BadRequestException('Invalid itemId or inaccessible item');

    // 1) Compute perContainerBaseUnits and sizeLabel
    //let perContainerBaseUnits = 1;
    let computedSize: number | undefined = dto.size;

    switch (dto.entryMode) {
      case 'bottles':
        if (dto.volumePerBottle == null || dto.numberOfBottles == null) {
          throw new BadRequestException('volumePerBottle and numberOfBottles are required for bottles');
        }
        computedSize = dto.volumePerBottle * dto.numberOfBottles;
        break;

      case 'kits':
        if (dto.numberOfKits == null) {
          throw new BadRequestException('numberOfKits is required for kits');
        }
        // choose how you define size; here we’ll store number of tests if testsPerKit given, otherwise kits
        computedSize = dto.testsPerKit != null ? dto.numberOfKits * dto.testsPerKit : dto.numberOfKits;
        break;

      case 'boxes':
        if (dto.numberOfBoxes == null || dto.unitsPerBox == null) {
          throw new BadRequestException('numberOfBoxes and unitsPerBox are required for boxes');
        }
        computedSize = dto.numberOfBoxes * dto.unitsPerBox;
        break;

      case 'total':
      default:
        // leave computedSize as provided (or undefined)
        break;
    }

    const stockData: Partial<InventoryStock> & { labId: Types.ObjectId; itemId: Types.ObjectId } = {
      labId,
      itemId: new Types.ObjectId(dto.itemId),
      entryMode: dto.entryMode,
      quantity: dto.quantity,               /// containers count (bottles/boxes/kits/total)
      batchNumber: dto.batchNumber,
      unit: invItem.unit,                   // <-- from InventoryItem (not client)
      expiryDate: new Date(dto.expiryDate),
      receivedDate: new Date(dto.receivedDate),
      supplierName: dto.supplierName,
      size: computedSize,                            // human readable
      // keep raw helpers for mode if you like:
      volumePerBottle: dto.volumePerBottle,
      numberOfBottles: dto.numberOfBottles,
      numberOfKits: dto.numberOfKits,
      testsPerKit: dto.testsPerKit,
      numberOfBoxes: dto.numberOfBoxes,
      unitsPerBox: dto.unitsPerBox,
    };

    const stock = new this.stockModel(stockData);
    return stock.save();
  }



  async findAll(labId: Types.ObjectId): Promise<InventoryStock[]> {
    return this.stockModel.find({ labId, deleted: false })
      .sort({ createdAt: -1 })
      .populate('itemId')
      .lean();
  }

  async findOne(id: Types.ObjectId, labId: Types.ObjectId): Promise<InventoryStock> {
    const stock = await this.stockModel.findOne({ _id: id, labId, deleted: false }).lean();
    if (!stock) throw new NotFoundException('Stock not found');
    return stock;
  }

  async update(
    id: Types.ObjectId,
    dto: Partial<CreateStockDto>,
    labId: Types.ObjectId
  ): Promise<InventoryStock> {
    const existing = await this.stockModel
      .findOne({ _id: id, labId, deleted: false })
      .lean();
    if (!existing) throw new NotFoundException('Stock not found or not accessible');

    const updateSet: any = {};
    const updateUnset: any = {};

    // If user changes linked item, enforce unit from InventoryItem
    if (dto.itemId) {
      if (!Types.ObjectId.isValid(dto.itemId)) {
        throw new BadRequestException('Invalid itemId');
      }
      const invItem = await this.inventoryItemModel
        .findOne(
          { _id: dto.itemId, labId, deleted: { $ne: true } },
          { unit: 1 }
        )
        .lean();
      if (!invItem) throw new NotFoundException('Inventory item not found');

      updateSet.itemId = new Types.ObjectId(dto.itemId);
      updateSet.unit = invItem.unit; // server-controlled
    }

    // Compute the "effective" values we’ll validate against
    const entryMode = dto.entryMode ?? existing.entryMode;
    const quantity =
      dto.quantity !== undefined ? dto.quantity : existing.quantity;

    // Pull conditional fields from incoming dto or fallback to existing
    const numberOfBottles =
      dto.numberOfBottles !== undefined
        ? dto.numberOfBottles
        : existing.numberOfBottles;
    const volumePerBottle =
      dto.volumePerBottle !== undefined
        ? dto.volumePerBottle
        : existing.volumePerBottle;

    const numberOfKits =
      dto.numberOfKits !== undefined ? dto.numberOfKits : existing.numberOfKits;
    const testsPerKit =
      dto.testsPerKit !== undefined ? dto.testsPerKit : existing.testsPerKit;

    const numberOfBoxes =
      dto.numberOfBoxes !== undefined
        ? dto.numberOfBoxes
        : existing.numberOfBoxes;
    const unitsPerBox =
      dto.unitsPerBox !== undefined ? dto.unitsPerBox : existing.unitsPerBox;

    // Mode-specific validation + quantity consistency
    if (entryMode === 'bottles') {
      if (volumePerBottle == null || numberOfBottles == null) {
        throw new BadRequestException(
          'volumePerBottle and numberOfBottles are required for bottles'
        );
      }
      if (quantity !== numberOfBottles) {
        throw new BadRequestException(
          'quantity must equal numberOfBottles for bottles mode'
        );
      }
      updateSet.entryMode = 'bottles';
      if (dto.volumePerBottle !== undefined) updateSet.volumePerBottle = volumePerBottle;
      if (dto.numberOfBottles !== undefined) updateSet.numberOfBottles = numberOfBottles;

      // remove other-mode fields
      updateUnset.numberOfKits = '';
      updateUnset.testsPerKit = '';
      updateUnset.numberOfBoxes = '';
      updateUnset.unitsPerBox = '';
    } else if (entryMode === 'kits') {
      if (testsPerKit == null || numberOfKits == null) {
        throw new BadRequestException(
          'testsPerKit and numberOfKits are required for kits'
        );
      }
      if (quantity !== numberOfKits) {
        throw new BadRequestException(
          'quantity must equal numberOfKits for kits mode'
        );
      }
      updateSet.entryMode = 'kits';
      if (dto.testsPerKit !== undefined) updateSet.testsPerKit = testsPerKit;
      if (dto.numberOfKits !== undefined) updateSet.numberOfKits = numberOfKits;

      updateUnset.volumePerBottle = '';
      updateUnset.numberOfBottles = '';
      updateUnset.numberOfBoxes = '';
      updateUnset.unitsPerBox = '';
    } else if (entryMode === 'boxes') {
      if (unitsPerBox == null || numberOfBoxes == null) {
        throw new BadRequestException(
          'unitsPerBox and numberOfBoxes are required for boxes'
        );
      }
      if (quantity !== numberOfBoxes) {
        throw new BadRequestException(
          'quantity must equal numberOfBoxes for boxes mode'
        );
      }
      updateSet.entryMode = 'boxes';
      if (dto.unitsPerBox !== undefined) updateSet.unitsPerBox = unitsPerBox;
      if (dto.numberOfBoxes !== undefined) updateSet.numberOfBoxes = numberOfBoxes;

      updateUnset.volumePerBottle = '';
      updateUnset.numberOfBottles = '';
      updateUnset.numberOfKits = '';
      updateUnset.testsPerKit = '';
    } else {
      // 'total' mode: quantity is the total base units/loose pieces
      updateSet.entryMode = 'total';
      updateUnset.volumePerBottle = '';
      updateUnset.numberOfBottles = '';
      updateUnset.numberOfKits = '';
      updateUnset.testsPerKit = '';
      updateUnset.numberOfBoxes = '';
      updateUnset.unitsPerBox = '';
    }

    // Copy over simple fields if present
    if (dto.quantity !== undefined) updateSet.quantity = dto.quantity;
    if (dto.batchNumber !== undefined) updateSet.batchNumber = dto.batchNumber;
    if (dto.expiryDate !== undefined)
      updateSet.expiryDate = new Date(dto.expiryDate as any);
    if (dto.receivedDate !== undefined)
      updateSet.receivedDate = new Date(dto.receivedDate as any);
    if (dto.supplierName !== undefined) updateSet.supplierName = dto.supplierName;
    // unit is only set from InventoryItem on item change, do not allow free change

    const updated = await this.stockModel
      .findOneAndUpdate(
        { _id: id, labId, deleted: false },
        {
          ...(Object.keys(updateSet).length ? { $set: updateSet } : {}),
          ...(Object.keys(updateUnset).length ? { $unset: updateUnset } : {}),
        },
        { new: true }
      )
      .lean();

    if (!updated) throw new NotFoundException('Stock not found or not accessible');
    return updated;
  }



  async remove(id: Types.ObjectId, labId: Types.ObjectId): Promise<{ success: boolean }> {
    const res = await this.stockModel.findOneAndUpdate(
      { _id: id, labId, deleted: false },
      { deleted: true, deletedAt: new Date() },
      { new: true },
    );

    if (!res) throw new NotFoundException('Stock not found or already deleted');
    return { success: true };
  }


  // stock.service.ts
  async findGroupedStockPaginated(
    labId: Types.ObjectId,
    page: number = 1,
    pageSize: number = 10,
    search = ""
  ): Promise<PaginatedStockResponse> {
    const skip = (page - 1) * pageSize;
    // --- SEARCH LOGIC ADDED ---
    const itemSearch = search.trim()
      ? {
        $or: [
          { 'item.name': { $regex: search, $options: 'i' } },
          { 'item.category': { $regex: search, $options: 'i' } },
          { 'item.type': { $regex: search, $options: 'i' } },
          { batchNumber: { $regex: search, $options: 'i' } },
          { supplierName: { $regex: search, $options: 'i' } },
        ]
      }
      : {};

    // Main aggregation pipeline with explicit PipelineStage typing
    const dataPipeline: PipelineStage[] = [
      { $match: { labId, deleted: false } },
      {
        $lookup: {
          from: 'inventoryitems',
          localField: 'itemId',
          foreignField: '_id',
          as: 'item'
        }
      },
      { $unwind: '$item' },
      {
        $match: {
          'item.deleted': { $ne: true },
          ...itemSearch
        }
      },
      {
        $group: {
          _id: {
            itemId: '$item._id',
            name: '$item.name',
            color: '$item.color',
            type: '$item.type',
            category: '$item.category',
            lowStockThreshold: '$item.lowStockThreshold',
          },
          batches: {
            $push: {
              id: '$_id',
              batchNumber: '$batchNumber',
              quantity: '$quantity',
              unit: '$unit',
              size: '$size',
              expiryDate: '$expiryDate',
              receivedDate: '$receivedDate',
              supplierName: '$supplierName',
              entryMode: '$entryMode',
              numberOfBoxes: '$numberOfBoxes',
              unitsPerBox: '$unitsPerBox',
              numberOfBottles: '$numberOfBottles',
              volumePerBottle: '$volumePerBottle',
              numberOfKits: '$numberOfKits',
              testsPerKit: '$testsPerKit',
              lowStockThreshold: '$lowStockThreshold',
            }
          },
          totalQuantity: { $sum: '$quantity' }
        }
      },
      {
        $project: {
          _id: 0,
          itemId: '$_id.itemId',
          name: '$_id.name',
          color: '$_id.color',
          type: '$_id.type',
          category: '$_id.category',
          lowStockThreshold: '$_id.lowStockThreshold',
          batches: 1,
          totalQuantity: 1
        }
      },
      { $sort: { name: 1 } },
      { $skip: skip },
      { $limit: pageSize }
    ];

    // Count pipeline
    const countPipeline: PipelineStage[] = [
      { $match: { labId, deleted: false } },
      {
        $lookup: {
          from: 'inventoryitems',
          localField: 'itemId',
          foreignField: '_id',
          as: 'item'
        }
      },
      { $unwind: '$item' },
      {
        $match:
        {
          'item.deleted': { $ne: true },
          ...itemSearch
        }
      },
      { $group: { _id: '$item._id' } },
      { $count: 'total' }
    ];

    const [data, countResult] = await Promise.all([
      this.stockModel.aggregate(dataPipeline).exec(),
      this.stockModel.aggregate(countPipeline).exec()
    ]);

    const total = countResult[0]?.total || 0;

    return {
      data: data.map(item => ({
        ...item,
        isLowStock: item.totalQuantity <= (item.lowStockThreshold ?? 5)
      })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    };
  }




  /**
   * Fetch paginated batches for one item, within a lab.
   */
  async findBatchesByItem(
    labId: Types.ObjectId,
    itemId: string,
    limit = 50,
    cursor?: string,
    size?: string,
  ): Promise<{
    batches: InventoryStock[];
    nextCursor?: string;
    hasMore: boolean;
  }> {
    // Validate itemId format early
    if (!Types.ObjectId.isValid(itemId)) {
      throw new BadRequestException('Invalid item ID format');
    }

    const MAX_LIMIT = 100;
    const cappedLimit = Math.min(limit, MAX_LIMIT);
    const actualLimit = cappedLimit + 1; // Fetch one extra to check for more items

    // Parse cursor safely
    let cursorDate: Date | null = null;
    let cursorId: Types.ObjectId | null = null;

    if (cursor) {
      try {
        const [dateStr, idStr] = cursor.split('|');
        cursorDate = new Date(dateStr);
        cursorId = new Types.ObjectId(idStr);

        if (isNaN(cursorDate.getTime())) {
          throw new Error('Invalid cursor date');
        }
      } catch (err) {
        throw new BadRequestException('Invalid cursor format');
      }
    }

    // Build filter
    const filter: FilterQuery<InventoryStock> = {
      labId,
      itemId: new Types.ObjectId(itemId),
      deleted: false,
      ...(size && { size }), // Only add size if provided
    };

    // Add cursor condition if exists
    if (cursorDate && cursorId) {
      filter.$or = [
        { receivedDate: { $lt: cursorDate } },
        {
          receivedDate: cursorDate,
          _id: { $lt: cursorId }
        },
      ];
    }

    // Execute query
    const batches = await this.stockModel
      .find(filter)
      .sort({ receivedDate: -1, _id: -1 })
      .limit(actualLimit)
      .lean();

    // Determine if there are more items
    const hasMore = batches.length === actualLimit;
    const results = hasMore ? batches.slice(0, -1) : batches;

    // Generate next cursor if needed
    let nextCursor: string | undefined;
    if (hasMore && results.length > 0) {
      const last = results[results.length - 1];
      nextCursor = `${last.receivedDate.toISOString()}|${last._id.toString()}`;
    }

    return {
      batches: results,
      nextCursor,
      hasMore,
    };
  }

  /**
       * Fetch re order within a lab.
  */
  async findReorderSuggestions(
    labId: Types.ObjectId,
    buffer: number = 2,
    includeUnits: boolean = false
  ): Promise<any[]> {
    const pipeline: any[] = [
      // 1. Filter stock entries for this lab (and not deleted)
      {
        $match: {
          deleted: false,
          labId,
        },
      },
      // 2. Group by itemId, sum quantities for each item
      {
        $group: {
          _id: "$itemId",
          totalQuantity: { $sum: "$quantity" },
        },
      },
      // 3. Lookup details from inventoryitems collection
      {
        $lookup: {
          from: "inventoryitems",
          localField: "_id",
          foreignField: "_id",
          as: "itemDetails",
        },
      },
      // 4. Unwind details (we expect one per itemId)
      { $unwind: "$itemDetails" },
      // 5. Filter out deleted items (very important)
      { $match: { "itemDetails.deleted": { $ne: true }, "itemDetails.labId": labId } },
      // 6. Add calculated & passthrough fields
      {
        $addFields: {
          lowStockThreshold: { $ifNull: ["$itemDetails.lowStockThreshold", 5] },
          criticalThreshold: { $ifNull: ["$itemDetails.criticalThreshold", 0] },
          name: "$itemDetails.name",
          reorderQuantity: "$itemDetails.reorderQuantity",
          vendor: "$itemDetails.vendor",
          unit: { $ifNull: ["$itemDetails.defaultEntryMode", "pieces"] }, // fallback
          piecesPerUnit: { $ifNull: ["$itemDetails.piecesPerUnit", 1] }, // fallback
        },
      },
      // 7. Only include items whose total is <= (threshold + buffer)
      {
        $match: {
          $expr: {
            $lte: [
              "$totalQuantity",
              { $add: ["$lowStockThreshold", buffer] },
            ],
          },
        },
      },
      // 8. Build fields for frontend (conditionally include display fields)
      {
        $project: {
          _id: 0,
          id: { $toString: "$_id" },
          name: 1,
          totalQuantity: 1,
          lowStockThreshold: 1,
          criticalThreshold: 1,
          reorderQuantity: 1,
          vendor: 1,
          unit: 1,
          piecesPerUnit: 1,
          isCritical: {
            $lte: ["$totalQuantity", "$criticalThreshold"],
          },
          // Frontend "Current: X [unit] / Threshold: Y [unit] (Z pieces)" fields
          ...(includeUnits && {
            displayQuantity: {
              $concat: [
                { $toString: "$totalQuantity" },
                " ",
                "$unit",
                " (",
                { $toString: { $multiply: ["$totalQuantity", "$piecesPerUnit"] } },
                " pieces)",
              ],
            },
            displayThreshold: {
              $concat: [
                { $toString: "$lowStockThreshold" },
                " ",
                "$unit",
                " (",
                { $toString: { $multiply: ["$lowStockThreshold", "$piecesPerUnit"] } },
                " pieces)",
              ],
            },
          }),
        },
      },
    ];

    // Run aggregation
    const results = await this.stockModel.aggregate(pipeline);
   // console.log("Data", results);
    return results;
  }
  //}


  //--------------------------- Display on Dashboard------------------------------------------------------------------------

  async countExpiredItems(labId: Types.ObjectId): Promise<number> {
    return this.stockModel.countDocuments({
      labId,
      deleted: false,
      expiryDate: { $lt: new Date() }
    });
  }

  async countExpiringSoon(labId: Types.ObjectId, days: number): Promise<number> {
    const dateThreshold = new Date();
    dateThreshold.setDate(dateThreshold.getDate() + days);

    return this.stockModel.countDocuments({
      labId,
      deleted: false,
      expiryDate: {
        $gte: new Date(),
        $lte: dateThreshold
      }
    });
  }

  async getCriticalAlerts(labId: Types.ObjectId, limit = 10) {

    //console.log("getCriticalAlerts called with labId", labId);

    // Validate labId is a valid ObjectId
    if (!Types.ObjectId.isValid(labId.toString())) {
      throw new BadRequestException('Invalid labId format');
    }

    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

    return this.stockModel.aggregate([
      {
        $match: {
          labId,
          deleted: false,
          expiryDate: { $lte: sevenDaysFromNow },
          itemId: { $exists: true, $type: "objectId" }
        }
      },
      {
        $lookup: {
          from: 'inventoryitems',
          localField: 'itemId',
          foreignField: '_id',
          as: 'item'
        }
      },
      { $unwind: { path: "$item", preserveNullAndEmptyArrays: true } },

      // Add filter to ensure we only get valid items
      {
        $match: {
          "item.deleted": { $ne: true },
          "item._id": { $exists: true, $type: "objectId" }
        }
      },

      {
        $project: {
          _id: 0,
          id: '$_id',
          itemName: '$item.name',
          batchNumber: 1,
          expiryDate: 1,
          daysRemaining: {
            $ceil: {
              $divide: [
                { $subtract: ['$expiryDate', new Date()] },
                1000 * 60 * 60 * 24
              ]
            }
          },
          remainingQuantity: '$quantity',
          severity: {
            $cond: [
              { $lte: ['$expiryDate', new Date()] },
              'expired',
              {
                $cond: [
                  { $lte: [{ $subtract: ['$expiryDate', new Date()] }, 1000 * 60 * 60 * 24 * 2] },
                  'critical',
                  'warning'
                ]
              }
            ]
          }
        }
      },
      { $limit: limit },
      { $sort: { expiryDate: 1 } }
    ]);
  }

  //---------low stock alert--------------


  async getLowStockItems(labId: Types.ObjectId) {
    // Validate labId
    if (!Types.ObjectId.isValid(labId.toString())) {
      throw new BadRequestException('Invalid labId format');
    }

    return this.stockModel.aggregate([
      // 1. Only active, valid (non-deleted, unexpired) batches
      {
        $match: {
          labId,
          deleted: false,
          expiryDate: { $gte: new Date() },
          itemId: { $exists: true, $type: "objectId" }
        }
      },
      // 2. Group by item, sum quantity
      {
        $group: {
          _id: "$itemId",
          totalQty: { $sum: "$quantity" }
        }
      },
      // 3. Lookup inventoryitems to get threshold, meta
      {
        $lookup: {
          from: "inventoryitems",              // Make sure table name is correct
          localField: "_id",
          foreignField: "_id",
          as: "item"
        }
      },
      { $unwind: { path: "$item", preserveNullAndEmptyArrays: false } },

      // 4. Only show active items with threshold
      {
        $match: {
          "item.deleted": { $ne: true },
          "item.lowStockThreshold": { $exists: true, $ne: null }
        }
      },

      // 5. Low Stock Alert logic
      {
        $match: {
          $expr: { $lte: ["$totalQty", "$item.lowStockThreshold"] }
        }
      },

      // 6. Project fields you want to show
      {
        $project: {
          itemId: "$_id",
          itemName: "$item.name",
          totalQty: 1,
          lowStockThreshold: "$item.lowStockThreshold",
          unit: "$item.unit",
          category: "$item.category",
        }
      },

    ]);
  }

  //------Consume Items-----------

  async getTopConsumedItems
    (labId: Types.ObjectId,
      startDate: Date,
      endDate: Date,
      limit: number = 5,
    ): Promise<any[]> {
    if (!Types.ObjectId.isValid(labId.toString())) {
      throw new BadRequestException('Invalid labId format');
    }

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    return this.consumptionModel.aggregate([
      // 1. Match consumptions for this lab and current month
      {
        $match: {
          labId,
          consumptionDate: { $gte: startDate, $lte: endDate },
          quantity: { $gt: 0 }
        }
      },

      // 2. Group by item and sum quantities
      {
        $group: {
          _id: "$itemId",
          totalConsumed: { $sum: "$quantity" },
          consumptionCount: { $sum: 1 }
        }
      },

      // 3. Lookup item details
      {
        $lookup: {
          from: "inventoryitems",
          localField: "_id",
          foreignField: "_id",
          as: "item"
        }
      },
      { $unwind: "$item" },

      // 4. Filter out deleted items
      {
        $match: {
          "item.deleted": { $ne: true }
        }
      },

      // 5. Project required fields
      {
        $project: {
          itemId: "$_id",
          name: "$item.name",
          qty: "$totalConsumed",
          unit: "$item.unit",
          category: "$item.category",
          price: "$item.unitPrice", // Assuming you have unitPrice field
          consumptionCount: 1
        }
      },

      // 6. Sort by most consumed
      { $sort: { qty: -1 } },

      // 7. Limit results
      { $limit: limit }
    ]);
  }

}
